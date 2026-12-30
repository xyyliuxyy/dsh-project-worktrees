import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { promises as fs } from 'node:fs'
import path from 'node:path'

const GIT_ENV = {
  ...process.env,
  LC_ALL: 'C',
  LANG: 'C',
  GIT_TERMINAL_PROMPT: '0',
  GIT_EDITOR: 'true',
  GIT_SEQUENCE_EDITOR: 'true',
  GIT_MERGE_AUTOEDIT: 'no',
}

const MAX_OUTPUT_BYTES = 16 * 1024 * 1024

export class GitError extends Error {
  constructor({ cwd, args, code, signal, stdout, stderr, timedOut }) {
    const detail = (stderr || stdout || '').trim()
    super(`git ${args.join(' ')} failed${timedOut ? ' (timed out)' : ''}${code === null ? '' : ` with code ${code}`}${detail ? `: ${detail}` : ''}`)
    this.name = 'GitError'
    this.cwd = cwd
    this.args = args
    this.code = code
    this.signal = signal
    this.stdout = stdout
    this.stderr = stderr
    this.timedOut = timedOut === true
  }
}

export class StashError extends Error {
  constructor(message, { code, stdout, stderr, oid } = {}) {
    super(message)
    this.name = 'StashError'
    this.code = code
    this.stdout = stdout
    this.stderr = stderr
    this.oid = oid
  }
}

/**
 * Run git without invoking a shell. Non-zero exits resolve; callers decide
 * whether the exit code is an expected conflict, a network failure, etc.
 */
export function runGit(cwd, args, options = {}) {
  const timeoutMs = options.timeoutMs ?? 30_000
  return new Promise((resolve, reject) => {
    const child = spawn('git', args, {
      cwd,
      env: { ...GIT_ENV, ...(options.env ?? {}) },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    const stdout = []
    const stderr = []
    let size = 0
    let timedOut = false
    let settled = false
    const timer = setTimeout(() => {
      timedOut = true
      child.kill('SIGKILL')
    }, timeoutMs)

    const collect = (bucket, chunk) => {
      size += chunk.length
      if (size > MAX_OUTPUT_BYTES) {
        child.kill('SIGKILL')
        return
      }
      bucket.push(chunk)
    }

    child.stdout.on('data', chunk => collect(stdout, chunk))
    child.stderr.on('data', chunk => collect(stderr, chunk))
    child.on('error', error => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(error)
    })
    child.on('close', (code, signal) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (size > MAX_OUTPUT_BYTES) {
        reject(new GitError({
          cwd,
          args,
          code: null,
          signal: 'SIGKILL',
          stdout: Buffer.concat(stdout).toString('utf8'),
          stderr: `${Buffer.concat(stderr).toString('utf8')}\noutput exceeded ${MAX_OUTPUT_BYTES} bytes`,
          timedOut: false,
        }))
        return
      }
      resolve({
        code,
        signal,
        timedOut,
        stdout: Buffer.concat(stdout).toString('utf8'),
        stderr: Buffer.concat(stderr).toString('utf8'),
      })
    })
  })
}

/** Run git and throw a descriptive GitError for an unexpected exit code. */
export async function git(cwd, args, options = {}) {
  const result = await runGit(cwd, args, options)
  if (result.code !== 0) {
    throw new GitError({ cwd, args, ...result })
  }
  return result.stdout
}

export async function resolveRepository(inputPath) {
  const requested = path.resolve(inputPath)
  const repoPath = await fs.realpath(requested)
  const stat = await fs.stat(repoPath)
  if (!stat.isDirectory()) throw new Error(`not a directory: ${repoPath}`)
  const bareResult = await runGit(repoPath, ['rev-parse', '--is-bare-repository'])
  if (bareResult.code !== 0) throw new Error(`not a git repository: ${repoPath}`)
  const bare = bareResult.stdout.trim() === 'true'
  if (!bare) {
    const top = await git(repoPath, ['rev-parse', '--show-toplevel'])
    const topPath = await fs.realpath(top.trim())
    if (topPath !== repoPath) {
      throw new Error(`not a repository root: ${repoPath} (repository root is ${topPath})`)
    }
  }
  const gitDir = (await git(repoPath, ['rev-parse', '--absolute-git-dir'])).trim()
  return { path: repoPath, gitDir, bare }
}

export async function listRemotes(repoPath) {
  const out = await git(repoPath, ['remote'])
  return out.split('\n').map(line => line.trim()).filter(Boolean).sort()
}

export async function resolveRemote(repoPath, requested) {
  const remotes = await listRemotes(repoPath)
  const wanted = (requested || '').trim()
  if (wanted) {
    if (!remotes.includes(wanted)) throw new Error(`remote "${wanted}" not found in ${repoPath}`)
    return wanted
  }
  if (remotes.includes('origin')) return 'origin'
  return remotes[0] ?? null
}

export async function ensureFetchRefspec(repoPath, remote) {
  if (!remote) return false
  const key = `remote.${remote}.fetch`
  const current = await runGit(repoPath, ['config', '--get', key])
  if (current.code === 0 && current.stdout.trim()) return false
  await git(repoPath, ['config', key, `+refs/heads/*:refs/remotes/${remote}/*`])
  return true
}

export async function validateBranchName(repoPath, branch) {
  if (typeof branch !== 'string' || branch.length === 0) throw new Error('branch name must be a non-empty string')
  const result = await runGit(repoPath, ['check-ref-format', '--branch', branch])
  if (result.code !== 0) throw new Error(`invalid branch name: ${branch}`)
}

export function worktreePathForBranch(worktreeRoot, branch) {
  return path.join(path.resolve(worktreeRoot), encodeURIComponent(branch))
}

export function isPathInside(parent, child) {
  const relative = path.relative(path.resolve(parent), path.resolve(child))
  return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))
}

export async function realpathOrResolve(inputPath) {
  try {
    return await fs.realpath(inputPath)
  } catch {
    return path.resolve(inputPath)
  }
}

export function parseWorktreeList(output) {
  const entries = []
  let current = null
  for (const rawLine of output.split('\n')) {
    const line = rawLine.trimEnd()
    if (line === '') {
      if (current !== null) entries.push(current)
      current = null
      continue
    }
    if (current === null) current = { path: '', head: null, branch: null, bare: false, detached: false, locked: null, prunable: null }
    const space = line.indexOf(' ')
    const key = space < 0 ? line : line.slice(0, space)
    const value = space < 0 ? '' : line.slice(space + 1)
    if (key === 'worktree') current.path = value
    else if (key === 'HEAD') current.head = value
    else if (key === 'branch') current.branch = value.startsWith('refs/heads/') ? value.slice('refs/heads/'.length) : value
    else if (key === 'bare') current.bare = true
    else if (key === 'detached') current.detached = true
    else if (key === 'locked') current.locked = value || true
    else if (key === 'prunable') current.prunable = value || true
  }
  if (current !== null) entries.push(current)
  return entries
}

export async function listWorktrees(repoPath) {
  const out = await git(repoPath, ['worktree', 'list', '--porcelain'])
  return parseWorktreeList(out)
}

export async function findWorktreeForBranch(repoPath, branch) {
  return (await listWorktrees(repoPath)).find(entry => entry.branch === branch) ?? null
}

export async function findWorktreeByPath(repoPath, worktreePath) {
  const target = await realpathOrResolve(worktreePath)
  for (const entry of await listWorktrees(repoPath)) {
    if (await realpathOrResolve(entry.path) === target) return entry
  }
  return null
}

export async function revParse(cwd, ref) {
  const result = await runGit(cwd, ['rev-parse', '--verify', '--quiet', ref])
  if (result.code !== 0) return null
  const value = result.stdout.trim()
  return value || null
}

export async function listBranches(repoPath, remote) {
  const args = ['for-each-ref', '--format=%(refname)%09%(objectname)%09%(upstream:short)', 'refs/heads']
  if (remote) args.push(`refs/remotes/${remote}`)
  const out = await git(repoPath, args)
  const byName = new Map()
  const remotePrefix = remote ? `refs/remotes/${remote}/` : null
  for (const line of out.split('\n')) {
    if (!line.trim()) continue
    const [ref, oid, upstream = ''] = line.split('\t')
    if (!ref) continue
    if (ref.startsWith('refs/heads/')) {
      const name = ref.slice('refs/heads/'.length)
      const entry = byName.get(name) ?? { name, local: false, remote: false, oid: null, remoteRef: null, upstream: '' }
      entry.local = true
      entry.oid = oid
      entry.upstream = upstream
      byName.set(name, entry)
    } else if (remotePrefix && ref.startsWith(remotePrefix)) {
      const name = ref.slice(remotePrefix.length)
      if (name === 'HEAD') continue
      const entry = byName.get(name) ?? { name, local: false, remote: false, oid: null, remoteRef: null, upstream: '' }
      entry.remote = true
      entry.remoteRef = `${remote}/${name}`
      if (!entry.oid) entry.oid = oid
      byName.set(name, entry)
    }
  }
  const worktrees = await listWorktrees(repoPath)
  for (const entry of worktrees) {
    if (!entry.branch) continue
    const branch = byName.get(entry.branch)
    if (branch) {
      branch.worktreePath = entry.path
      branch.checkedOut = true
    }
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export async function getUpstream(worktree, branch) {
  const out = await git(worktree, ['for-each-ref', '--format=%(upstream:short)', `refs/heads/${branch}`])
  return out.trim() || null
}

export async function setUpstream(worktree, branch, remote, remoteBranch = branch) {
  const result = await runGit(worktree, ['branch', '--set-upstream-to', `${remote}/${remoteBranch}`, branch])
  return result.code === 0
}

export async function getBranchFacts(worktree, listed) {
  const branchResult = listed ? null : await runGit(worktree, ['symbolic-ref', '--quiet', '--short', 'HEAD'])
  const branch = listed ? listed.branch : branchResult.code === 0 ? branchResult.stdout.trim() || null : null
  const statusResult = await runGit(worktree, ['status', '--porcelain=v1', '-z', '--untracked-files=all'])
  if (statusResult.code !== 0) throw new Error('git status failed')
  const entries = statusResult.stdout.split('\0')
  const changes = []
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]
    if (!entry) continue
    const change = { path: entry.slice(3), index: entry[0], worktree: entry[1] }
    if (change.index === 'R' || change.index === 'C' || change.worktree === 'R' || change.worktree === 'C') change.originalPath = entries[++i]
    changes.push(change)
  }
  const dirty = changes.length > 0
  const statResult = await runGit(worktree, ['diff', 'HEAD', '--numstat', '-z', '--no-renames'])
  let trackedLineStats = null
  if (statResult.code === 0) {
    trackedLineStats = { added: 0, deleted: 0, binaryFiles: 0 }
    for (const item of statResult.stdout.split('\0').filter(Boolean)) {
      const [added, deleted] = item.split('\t', 2)
      if (added === '-' || deleted === '-') trackedLineStats.binaryFiles++
      else { trackedLineStats.added += Number(added); trackedLineStats.deleted += Number(deleted) }
    }
  }
  const conflictResult = await runGit(worktree, ['diff', '--name-only', '--diff-filter=U', '-z'])
  const conflicts = conflictResult.code === 0
    ? conflictResult.stdout.split('\0').filter(Boolean)
    : []
  const head = listed ? listed.head : await revParse(worktree, 'HEAD')
  const names = ['rebase-merge', 'rebase-apply', 'MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD']
  const paths = await runGit(worktree, ['rev-parse', ...names.flatMap(name => ['--git-path', name])])
  const values = paths.stdout.trimEnd().split('\n')
  if (paths.code !== 0 || values.length !== names.length || conflictResult.code !== 0) throw new Error('git state check failed')
  const [rebaseMerge, rebaseApply, mergeHead, cherryPickHead, revertHead] = values.map(value => path.resolve(worktree, value))
  return {
    branch,
    head,
    dirty,
    changes,
    trackedLineStats,
    conflicts,
    rebase: (rebaseMerge !== null && existsSync(rebaseMerge)) || (rebaseApply !== null && existsSync(rebaseApply)),
    merge: mergeHead !== null && existsSync(mergeHead),
    cherryPick: cherryPickHead !== null && existsSync(cherryPickHead),
    revert: revertHead !== null && existsSync(revertHead),
  }
}

export async function ensureBranchWorktree({ repoPath, remote, worktreeRoot, branch }) {
  await validateBranchName(repoPath, branch)
  const root = path.resolve(worktreeRoot)
  await fs.mkdir(root, { recursive: true })

  const worktrees = await listWorktrees(repoPath)
  const existing = worktrees.find(entry => entry.branch === branch)
  if (existing) {
    if (!isPathInside(root, existing.path)) {
      throw new Error(`branch "${branch}" is already checked out at ${existing.path}, outside the configured worktree root ${root}`)
    }
    return { created: false, path: existing.path, branch, reused: true }
  }

  const localOid = await revParse(repoPath, `refs/heads/${branch}`)
  const remoteOid = remote ? await revParse(repoPath, `refs/remotes/${remote}/${branch}`) : null
  if (!localOid && !remoteOid) {
    throw new Error(`branch "${branch}" was not found locally or under remote ${remote ?? '(none)'}`)
  }

  if (remoteOid) await ensureFetchRefspec(repoPath, remote)

  const targetPath = worktreePathForBranch(root, branch)
  if (existsSync(targetPath)) {
    throw new Error(`worktree path already exists but is not a worktree for branch "${branch}": ${targetPath}`)
  }

  if (localOid) {
    await git(repoPath, ['worktree', 'add', targetPath, branch])
  } else {
    await git(repoPath, ['worktree', 'add', '-b', branch, targetPath, `${remote}/${branch}`])
  }

  if (remote) {
    try {
      await ensureFetchRefspec(repoPath, remote)
      if (!(await getUpstream(targetPath, branch))) await setUpstream(targetPath, branch, remote, branch)
    } catch {
      // Branch creation succeeded. A missing upstream only affects convenience
      // status output; explicit sync/push still names the remote and branch.
    }
  }

  return { created: true, path: targetPath, branch, reused: false }
}

export async function fetchRemote(repoPath, remote, timeoutMs = 120_000) {
  return runGit(repoPath, ['fetch', remote, '--prune'], { timeoutMs })
}

export async function remoteHeadOid(repoPath, remote, branch, timeoutMs = 60_000) {
  const result = await runGit(repoPath, ['ls-remote', '--heads', remote, `refs/heads/${branch}`], { timeoutMs })
  if (result.code !== 0) {
    throw new GitError({ cwd: repoPath, args: ['ls-remote', '--heads', remote, `refs/heads/${branch}`], ...result })
  }
  const lines = result.stdout.split('\n').map(line => line.trim()).filter(Boolean)
  const prefix = `refs/heads/${branch}`
  for (const line of lines) {
    const tab = line.indexOf('\t')
    if (tab < 0) continue
    if (line.slice(tab + 1) === prefix) return line.slice(0, tab)
  }
  return null
}

export async function statusShort(worktree) {
  const result = await runGit(worktree, ['status', '--short', '--branch'])
  return result.stdout
}

export async function stashPush(worktree, message) {
  const facts = await getBranchFacts(worktree)
  if (!facts.dirty) return null
  const result = await runGit(worktree, ['stash', 'push', '--include-untracked', '--message', message])
  if (result.code !== 0) throw new GitError({ cwd: worktree, args: ['stash', 'push', '--include-untracked', '--message', message], ...result })
  const out = await git(worktree, ['stash', 'list', '--format=%H%x09%gs'])
  const matches = out.split('\n').filter(Boolean).map(line => line.split('\t')).filter(([, subject]) => subject?.endsWith(`: ${message}`))
  if (matches.length !== 1) throw new StashError('could not uniquely identify the created stash; recover it manually')
  return matches[0][0]
}

export async function findStashRef(worktree, oid) {
  if (!oid) return null
  const out = await git(worktree, ['stash', 'list', '--format=%H%x09%gd'])
  for (const line of out.split('\n')) {
    const [entryOid, ref] = line.split('\t')
    if (entryOid === oid) return ref ?? null
  }
  return null
}

export async function stashPop(worktree, oid) {
  const ref = await findStashRef(worktree, oid)
  if (!ref) throw new StashError(`stash is unavailable: ${oid}`, { oid })
  const result = await runGit(worktree, ['stash', 'apply', '--index', oid])
  if (result.code === 0) return { ok: true, files: [] }
  throw new StashError(`git stash apply failed: ${(result.stderr || result.stdout).trim()}`, { oid, code: result.code, stdout: result.stdout, stderr: result.stderr })
}

export async function stashDrop(worktree, oid) {
  const ref = await findStashRef(worktree, oid)
  if (!ref) return false
  await git(worktree, ['stash', 'drop', ref])
  return true
}

export async function rebaseOnto(worktree, upstreamRef) {
  const result = await runGit(worktree, ['rebase', upstreamRef])
  if (result.code === 0) return { ok: true, files: [] }
  const facts = await getBranchFacts(worktree)
  if (facts.rebase || facts.conflicts.length > 0) {
    return { ok: false, conflict: true, files: facts.conflicts, stderr: result.stderr }
  }
  throw new GitError({ cwd: worktree, args: ['rebase', upstreamRef], ...result })
}

export async function addAll(worktree) {
  await git(worktree, ['add', '--all'])
}

export async function unmergedFiles(worktree) {
  const facts = await getBranchFacts(worktree)
  return facts.conflicts
}

export async function conflictMarkersRemain(worktree, files) {
  const marker = /^(<{7}|={7}|>{7}|\|{7})( |$)/m
  for (const file of files) {
    const target = path.resolve(worktree, file)
    try {
      const content = await fs.readFile(target, 'utf8')
      if (marker.test(content)) return file
    } catch (error) {
      if (error?.code !== 'ENOENT' && error?.code !== 'EISDIR') throw error
    }
  }
  return null
}

async function stagedConflictMarkersRemain(worktree, files) {
  const marker = /^(<{7}|={7}|>{7}|\|{7})( |$)/m
  const listed = (await git(worktree, ['ls-files', '--stage', '-z'])).split('\0').filter(Boolean)
  const targets = new Set(files)
  for (const entry of listed) {
    const tab = entry.indexOf('\t')
    const match = /^(\d+) ([0-9a-f]+) 0$/.exec(entry.slice(0, tab))
    const file = entry.slice(tab + 1)
    if (!match || !targets.has(file) || match[1] === '160000') continue
    const content = await git(worktree, ['cat-file', 'blob', match[2]])
    if (marker.test(content)) return file
  }
  return null
}

export async function validateRebaseContinuation(worktree, recordedFiles = []) {
  const facts = await getBranchFacts(worktree)
  if (!facts.rebase) throw new Error('no rebase is in progress')
  const markerFile = await conflictMarkersRemain(worktree, [...new Set([...facts.conflicts, ...recordedFiles])]) ?? await stagedConflictMarkersRemain(worktree, recordedFiles)
  if (markerFile) throw new Error(`conflict markers remain in ${markerFile}; resolve the file before continuing`)
  const staged = (await git(worktree, ['diff', '--cached', '--name-only', '-z', '--diff-filter=ACDMRT'])).split('\0').filter(Boolean)
  if (staged.length) {
    const original = (await git(worktree, ['diff-tree', '--root', '--no-commit-id', '--name-only', '--no-renames', '-r', '-z', 'REBASE_HEAD'])).split('\0').filter(Boolean)
    const unrelated = staged.filter(file => !original.includes(file))
    if (unrelated.length) throw new Error(`unrelated staged changes would be included in the rebase: ${unrelated.join(', ')}`)
  }
  if (facts.conflicts.length) throw new Error(`unmerged files remain; explicitly stage each resolution before continuing: ${facts.conflicts.join(', ')}`)
}

export async function continueRebase(worktree, recordedFiles = []) {
  await validateRebaseContinuation(worktree, recordedFiles)
  const result = await runGit(worktree, ['rebase', '--continue'])
  if (result.code === 0) return { ok: true, files: [] }
  const after = await getBranchFacts(worktree)
  if (after.rebase || after.conflicts.length > 0) {
    return { ok: false, conflict: true, files: after.conflicts, stderr: result.stderr }
  }
  throw new GitError({ cwd: worktree, args: ['rebase', '--continue'], ...result })
}

export async function validateStashRestore(worktree, recordedFiles = []) {
  const facts = await getBranchFacts(worktree)
  if (facts.rebase || facts.merge || facts.cherryPick || facts.revert) {
    throw new Error('resolve the in-progress Git operation before finishing the stash restore')
  }
  const markerFile = await conflictMarkersRemain(worktree, [...new Set([...facts.conflicts, ...recordedFiles])]) ?? await stagedConflictMarkersRemain(worktree, recordedFiles)
  if (markerFile) throw new Error(`conflict markers remain in ${markerFile}; resolve the file before finishing`)
  if (facts.conflicts.length) throw new Error(`unmerged files remain; explicitly stage each resolution before finishing: ${facts.conflicts.join(', ')}`)
}

export async function finishStashRestore(worktree, oid, recordedFiles = []) {
  await validateStashRestore(worktree, recordedFiles)
  // Retain the backup: refs/stash positions can change concurrently outside this plugin.
  return { ok: true }
}

export async function commitAll(worktree, message, expectedBranch) {
  const facts = await getBranchFacts(worktree)
  if (expectedBranch && facts.branch !== expectedBranch) throw new Error(`worktree is not on branch "${expectedBranch}"`)
  if (facts.rebase || facts.merge || facts.cherryPick || facts.revert) throw new Error('resolve the in-progress Git operation before committing')
  if (facts.conflicts.length > 0) throw new Error(`unresolved conflicts remain: ${facts.conflicts.join(', ')}`)
  if (!facts.dirty) throw new Error('nothing to commit')
  await addAll(worktree)
  const result = await runGit(worktree, ['commit', '-m', message])
  if (result.code !== 0) throw new GitError({ cwd: worktree, args: ['commit', '-m', message], ...result })
  return (await revParse(worktree, 'HEAD')) ?? null
}

export async function pushHead(worktree, remote, branch) {
  const args = ['push', remote, `HEAD:refs/heads/${branch}`]
  const result = await runGit(worktree, args, { timeoutMs: 120_000 })
  if (result.code !== 0) throw new GitError({ cwd: worktree, args, ...result })
  return result.stdout + result.stderr
}

export async function localHead(worktree) {
  return revParse(worktree, 'HEAD')
}

export async function isAncestor(worktree, ancestorRef, descendantRef = 'HEAD') {
  const ancestor = await revParse(worktree, ancestorRef)
  const descendant = await revParse(worktree, descendantRef)
  if (!ancestor || !descendant) return false
  const result = await runGit(worktree, ['merge-base', '--is-ancestor', ancestor, descendant])
  return result.code === 0
}

export async function isRemoteAncestor(worktree, remoteRef) {
  return isAncestor(worktree, remoteRef, 'HEAD')
}

export async function currentBranch(worktree) {
  const result = await runGit(worktree, ['symbolic-ref', '--quiet', '--short', 'HEAD'])
  return result.code === 0 ? result.stdout.trim() || null : null
}

export async function updateRemoteTrackingRef(repoPath, remote, branch, oid) {
  await git(repoPath, ['update-ref', `refs/remotes/${remote}/${branch}`, oid])
}

export async function removeWorktree(repoPath, worktreePath) {
  await git(repoPath, ['worktree', 'remove', path.resolve(worktreePath)])
  return true
}
