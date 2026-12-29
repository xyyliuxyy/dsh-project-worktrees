import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import { existsSync } from 'node:fs'
import path from 'node:path'

import * as git from './git.js'
import { worktreeKey } from './state.js'
import { planMounts, safeMount } from './mount-plan.js'

function checkCancelled(signal) {
  signal?.throwIfAborted()
}

function nowIso() {
  return new Date().toISOString()
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

function validateName(value, kind) {
  if (typeof value !== 'string') throw new Error(`${kind} name must be a string`)
  const name = value.trim()
  if (!name) throw new Error(`${kind} name must not be empty`)
  if (name.length > 120) throw new Error(`${kind} name is too long`)
  if (name === '.' || name === '..') throw new Error(`${kind} name is invalid`)
  if (name.includes('/') || name.includes('\\') || name.includes('\0')) {
    throw new Error(`${kind} name must not contain path separators or NUL`)
  }
  return name
}

function slugifyProjectName(name) {
  const slug = name
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return slug && slug !== '.' && slug !== '..' ? slug : 'project'
}

async function findGitAncestor(startPath) {
  let current = path.resolve(startPath)
  for (;;) {
    if (existsSync(path.join(current, '.git'))) return current
    const parent = path.dirname(current)
    if (parent === current) return null
    current = parent
  }
}

async function physicalPath(input) {
  let current = path.resolve(input)
  const suffix = []
  for (;;) {
    try { return path.join(await fs.realpath(current), ...suffix.reverse()) } catch (error) {
      if (error.code !== 'ENOENT') throw error
      try {
        await fs.lstat(current)
        throw new Error(`cannot resolve physical path: ${current}`)
      } catch (statError) {
        if (statError.code !== 'ENOENT') throw statError
      }
      const parent = path.dirname(current)
      if (parent === current) throw error
      suffix.push(path.basename(current))
      current = parent
    }
  }
}

function overlaps(a, b) {
  return git.isPathInside(a, b) || git.isPathInside(b, a)
}

export class ProjectWorktreesService {
  constructor({ ctx, store, projectsRoot, beforeProjectUpdate, afterProjectUpdate, withProjectUpdate }) {
    this.ctx = ctx
    this.store = store
    this.projectsRoot = path.resolve(projectsRoot)
    this.locks = new Map()
    this.updatingProjects = new Set()
    this.beforeProjectUpdate = beforeProjectUpdate
    this.afterProjectUpdate = afterProjectUpdate
    this.withProjectUpdate = withProjectUpdate
  }

  async withLock(key, fn, { signal } = {}) {
    checkCancelled(signal)
    const previous = this.locks.get(key) ?? Promise.resolve()
    let release
    const gate = new Promise(resolve => {
      release = resolve
    })
    const queued = previous.catch(() => {}).then(() => gate)
    this.locks.set(key, queued)
    await previous.catch(() => {})
    try {
      // Cancellation never interrupts a started transaction or detaches Git.
      checkCancelled(signal)
      const result = await fn()
      checkCancelled(signal)
      return result
    } finally {
      release()
      if (this.locks.get(key) === queued) this.locks.delete(key)
    }
  }

  async ensureWorkspaceRoot() {
    const ancestor = await findGitAncestor(this.projectsRoot)
    if (ancestor) {
      throw new Error(`projects root must not be inside a Git repository: ${this.projectsRoot} (found .git at ${ancestor})`)
    }
    await fs.mkdir(this.projectsRoot, { recursive: true })
  }

  listRepos() {
    return this.store.listRepos()
  }

  listProjects() {
    return this.store.listProjects()
  }

  getRepo(repoId) {
    return this.store.repos.get(repoId)
  }

  getProject(projectId) {
    return this.store.projects.get(projectId)
  }

  async repositoryIdentity(repoPath) {
    const result = await git.runGit(repoPath, ['rev-parse', '--git-common-dir'])
    if (result.code !== 0) throw new Error(`cannot identify repository: ${repoPath}`)
    const common = await fs.realpath(path.resolve(repoPath, result.stdout.trim()))
    const stat = await fs.stat(common, { bigint: true })
    return `${stat.dev}:${stat.ino}`
  }

  async assertUniqueRepo(repo) {
    const identity = await this.repositoryIdentity(repo.path)
    for (const other of this.store.listRepos()) {
      if (other.id !== repo.id && await this.repositoryIdentity(other.path) === identity) {
        throw new Error(`duplicate repository identity: ${repo.name} and ${other.name}`)
      }
    }
  }

  async assertNoProtectedOverlap(candidate, { projectId, includeWorktreeRoots = true } = {}) {
    const physical = await physicalPath(candidate)
    const protectedPaths = []
    for (const project of this.store.listProjects()) {
      if (project.id !== projectId) protectedPaths.push(project.path)
    }
    for (const repo of this.store.listRepos()) {
      protectedPaths.push(repo.path)
      if (includeWorktreeRoots) protectedPaths.push(repo.worktreeRoot)
    }
    for (const worktree of this.store.listWorktrees()) protectedPaths.push(worktree.path)
    for (const target of protectedPaths) {
      if (overlaps(physical, await physicalPath(target))) throw new Error(`physical directory overlap: ${candidate} and ${target}`)
    }
  }

  async assertSafeDeletion(project) {
    const root = await fs.realpath(this.projectsRoot)
    const target = path.resolve(project.path)
    if (target === root || path.dirname(target) !== root) throw new Error('unsafe project directory outside projects root')
    await this.assertNoProtectedOverlap(target, { projectId: project.id })
    for (const workspace of this.ctx.workspaceRegistry.list()) {
      if (workspace.id !== project.workspaceId && overlaps(await physicalPath(target), await physicalPath(workspace.path))) {
        throw new Error('project directory overlaps another workspace')
      }
    }
    let stat
    try { stat = await fs.lstat(target, { bigint: true }) } catch (error) {
      if (error.code === 'ENOENT') return
      throw error
    }
    if (!project.directoryId) throw new Error('unsafe project directory: legacy directory identity unavailable; back up project data and consult README recovery instructions')
    if (!stat.isDirectory() || stat.isSymbolicLink() || await fs.realpath(target) !== target || project.directoryId !== `${stat.dev}:${stat.ino}`) {
      throw new Error('unsafe project directory: identity changed; preserve data and consult README recovery instructions')
    }
  }

  async registerRepo(input, { signal } = {}) {
    return this.withLock('catalog', () => this._registerRepoUnlocked(input, { signal }), { signal })
  }

  async _registerRepoUnlocked(input, { signal } = {}) {
    checkCancelled(signal)
    const name = validateName(input?.name, 'repository')
    const repoPath = input?.path
    if (typeof repoPath !== 'string' || !repoPath.trim()) throw new Error('repository path is required')
    const worktreeRootInput = input?.worktreeRoot
    if (typeof worktreeRootInput !== 'string' || !path.isAbsolute(worktreeRootInput)) {
      throw new Error('worktree root must be an absolute path')
    }
    const worktreeRoot = await physicalPath(worktreeRootInput)
    if (this.store.listRepos().some(repo => repo.name === name)) {
      throw new Error(`repository "${name}" already exists`)
    }
    const resolved = await git.resolveRepository(repoPath)
    await this.assertUniqueRepo({ path: resolved.path, name })
    await this.assertNoProtectedOverlap(resolved.path, { includeWorktreeRoots: false })
    await this.assertNoProtectedOverlap(worktreeRoot)
    for (const workspace of this.ctx.workspaceRegistry.list()) {
      const workspacePath = await physicalPath(workspace.path)
      if (overlaps(workspacePath, await physicalPath(resolved.path)) || overlaps(workspacePath, await physicalPath(worktreeRoot))) {
        throw new Error('repository or worktree root overlaps a workspace')
      }
    }
    if (overlaps(await physicalPath(resolved.path), await physicalPath(worktreeRoot))) {
      throw new Error('worktree root must be outside the registered repository directory')
    }
    const requestedRemote = input?.remote == null ? '' : String(input.remote).trim()
    const remote = await git.resolveRemote(resolved.path, requestedRemote)
    if (remote) await git.ensureFetchRefspec(resolved.path, remote)
    const timestamp = nowIso()
    const record = {
      id: randomUUID(),
      name,
      path: resolved.path,
      worktreeRoot,
      remote,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    await this.store.repos.put(record.id, record)
    checkCancelled(signal)
    return record
  }

  async removeRepo(repoId, { signal } = {}) {
    return this.withLock('catalog', () => this._removeRepoUnlocked(repoId, { signal }), { signal })
  }

  async _removeRepoUnlocked(repoId, { signal } = {}) {
    checkCancelled(signal)
    const used = this.store.listProjects().some(project => project.selections.some(selection => selection.repoId === repoId))
    if (used) throw new Error('repository is used by a project')
    await this.store.repos.delete(repoId)
    checkCancelled(signal)
    return true
  }

  async listBranches(repoId, { refresh = false, signal } = {}) {
    checkCancelled(signal)
    const repo = this.store.repos.get(repoId)
    if (!repo) throw new Error('repository not found')
    if (refresh) {
      if (!repo.remote) throw new Error('repository has no configured remote')
      const fetched = await git.fetchRemote(repo.path, repo.remote)
      if (fetched.code !== 0) {
        throw new Error(`failed to fetch ${repo.remote}: ${(fetched.stderr || fetched.stdout).trim()}`)
      }
    }
    const branches = await git.listBranches(repo.path, repo.remote)
    checkCancelled(signal)
    return branches
  }

  async _ensureWorktreeRecordUnlocked(repo, branch) {
    await this.assertUniqueRepo(repo)
    const key = worktreeKey(repo.id, branch)
    const existing = this.store.worktrees.get(key)
    const current = existing && existsSync(existing.path) ? existing : null
    const ensured = await git.ensureBranchWorktree({
      repoPath: repo.path,
      remote: repo.remote,
      worktreeRoot: repo.worktreeRoot,
      branch,
    })
    if (current && current.path === ensured.path) return current
    const timestamp = nowIso()
    const record = existing
      ? { ...existing, path: ensured.path, updatedAt: timestamp }
      : {
          key,
          repoId: repo.id,
          branch,
          path: ensured.path,
          status: 'unsynced',
          operation: null,
          syncedRemoteOid: null,
          lastSyncAt: null,
          lastError: null,
          lastPushAt: null,
          pendingConfirmation: false,
          createdAt: timestamp,
          updatedAt: timestamp,
        }
    await this.store.worktrees.put(key, record)
    return record
  }

  async ensureWorktreeRecord(repo, branch, { signal } = {}) {
    // refs/stash belongs to the repository, not an individual branch worktree.
    // Serialize all plugin worktree mutations across this repository.
    return this.withLock(`repo:${repo.id}`, () => this._ensureWorktreeRecordUnlocked(repo, branch), { signal })
  }

  async _updateWorktree(record, patch) {
    const next = { ...record, ...patch, updatedAt: nowIso() }
    await this.store.worktrees.put(next.key, next)
    return next
  }

  async createProject(input, { signal } = {}) {
    return this.withLock('catalog', () => this._createProjectUnlocked(input, { signal }), { signal })
  }

  planProjectMounts(selections, projectId = null) {
    const project = projectId == null ? null : this.store.projects.get(projectId)
    if (projectId != null && !project) throw new Error('project not found')
    return planMounts(selections, id => this.store.repos.get(id), project?.selections ?? null)
  }

  async _createProjectUnlocked(input, { signal } = {}) {
    checkCancelled(signal)
    const name = validateName(input?.name, 'project')
    if (this.store.listProjects().some(project => project.name === name)) {
      throw new Error(`project "${name}" already exists`)
    }
    const selections = this.planProjectMounts(input?.selections)

    await this.ensureWorkspaceRoot()
    const projectId = randomUUID()
    const slug = slugifyProjectName(name)
    let projectPath = path.join(this.projectsRoot, slug)

    const worktrees = []
    for (const selection of selections) {
      checkCancelled(signal)
      const repo = this.store.repos.get(selection.repoId)
      if (!repo) throw new Error(`repository not found: ${selection.repoId}`)
      const worktree = await this.ensureWorktreeRecord(repo, selection.branch, { signal })
      worktrees.push({ repo, worktree, mountName: selection.mountName })
    }

    let createdDir = false
    let workspace
    let ownedWorkspace = false
    let record
    try {
      // Never adopt an existing directory, even an empty one or a dangling link.
      // The registry can also retain paths whose directories no longer exist.
      for (;;) {
        checkCancelled(signal)
        const registered = this.ctx.workspaceRegistry.list()
        const candidate = path.join(await fs.realpath(this.projectsRoot), path.basename(projectPath))
        let workspaceOverlap = false
        for (const entry of registered) {
          const existingPath = await physicalPath(entry.path)
          if (git.isPathInside(existingPath, path.dirname(candidate))) throw new Error('projects root overlaps an existing workspace')
          if (overlaps(candidate, existingPath)) workspaceOverlap = true
        }
        if (workspaceOverlap) {
          projectPath = path.join(this.projectsRoot, `${slug}-${randomUUID()}`)
          continue
        }
        try {
          await fs.mkdir(projectPath, { recursive: false })
          createdDir = true
          break
        } catch (error) {
          if (error.code !== 'EEXIST') throw error
          projectPath = path.join(this.projectsRoot, `${slug}-${randomUUID()}`)
        }
      }
      const canonicalPath = await fs.realpath(projectPath)
      await this.assertNoProtectedOverlap(canonicalPath)
      for (const existing of this.ctx.workspaceRegistry.list()) {
        if (overlaps(canonicalPath, await physicalPath(existing.path))) {
          createdDir = false
          throw new Error('project path overlaps an existing workspace')
        }
      }
      const directoryStat = await fs.lstat(canonicalPath, { bigint: true })
      const ancestor = await findGitAncestor(canonicalPath)
      if (ancestor) throw new Error(`project directory must not be inside a Git repository: found .git at ${ancestor}`)
      const reposPath = path.join(canonicalPath, 'repos')
      await fs.mkdir(reposPath, { recursive: true })
      for (const { repo, worktree, mountName } of worktrees) {
        const linkPath = path.join(reposPath, mountName)
        const target = path.resolve(worktree.path)
        if (existsSync(linkPath)) {
          const stat = await fs.lstat(linkPath)
          if (!stat.isSymbolicLink()) throw new Error(`project path already contains a non-symlink entry: ${linkPath}`)
          const existingTarget = await fs.readlink(linkPath)
          if (path.resolve(path.dirname(linkPath), existingTarget) !== target) {
            throw new Error(`project path already links ${repo.name} to another worktree: ${linkPath}`)
          }
        } else {
          await fs.symlink(target, linkPath, 'dir')
        }
      }
      const existingWorkspaces = this.ctx.workspaceRegistry.list()
      if (existingWorkspaces.some(entry => entry.path === canonicalPath)) {
        // Do not remove a directory now owned by an independently registered workspace.
        createdDir = false
        throw new Error('project path is already registered as a workspace')
      }
      const existingIds = new Set(existingWorkspaces.map(entry => entry.id))
      workspace = await this.ctx.workspaceRegistry.create(canonicalPath)
      ownedWorkspace = !existingIds.has(workspace.id)
      if (!ownedWorkspace) {
        createdDir = false
        throw new Error('workspace registry returned an existing workspace')
      }
      try {
        await workspace.setTitle(name)
      } catch {
        // The workspace exists; the plugin's own name remains authoritative in its UI.
      }
      const timestamp = nowIso()
      record = {
        id: projectId,
        name,
        path: canonicalPath,
        directoryId: `${directoryStat.dev}:${directoryStat.ino}`,
        workspaceId: workspace.id,
        selections,
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      await this.store.projects.put(projectId, record)
    } catch (error) {
      if (workspace && ownedWorkspace) {
        try {
          await this.ctx.workspaceRegistry.delete(workspace.id)
        } catch {
          // Keep the directory when its workspace registration could not be removed.
          createdDir = false
        }
      }
      if (createdDir) {
        try {
          await fs.rm(projectPath, { recursive: true, force: true })
        } catch {}
      }
      throw error
    }
    checkCancelled(signal)
    return record
  }

  async updateProject(projectId, input, { signal } = {}) {
    return this.withLock('catalog', async () => {
      if (this.store.projects.get(projectId)?.deletion) throw new Error('project deletion is incomplete; retry deletion first')
      if (this.updatingProjects.has(projectId)) throw new Error('project is blocked after an incomplete update; inspect and repair its mounts before restarting')
      this.updatingProjects.add(projectId)
      let rollbackFailed = false
      try {
        const update = () => this._updateProjectUnlocked(projectId, input, { signal })
        return await (this.withProjectUpdate ? this.withProjectUpdate(projectId, update) : update())
      } catch (error) {
        // Fail closed when rollback cannot restore a consistent catalog/mount/
        // permission state. A later edit must not silently clear this gate.
        rollbackFailed = error instanceof AggregateError
        throw error
      } finally {
        if (!rollbackFailed) this.updatingProjects.delete(projectId)
      }
    }, { signal })
  }

  async _updateProjectUnlocked(projectId, input, { signal } = {}) {
    checkCancelled(signal)
    const project = this.store.projects.get(projectId)
    if (!project) throw new Error('project not found')
    if (typeof input?.expectedUpdatedAt !== 'string' || input.expectedUpdatedAt !== project.updatedAt) {
      throw new Error('project changed since it was loaded; refresh before editing')
    }
    if (!Array.isArray(input.selections) || input.selections.length === 0) throw new Error('a project needs at least one repository selection')
    const oldByKey = new Map()
    const oldMounts = new Map()
    for (const selection of project.selections) {
      const repo = this.store.repos.get(selection.repoId)
      const worktree = this._projectWorktree(selection)
      if (!repo || !worktree) throw new Error('existing project repository or worktree is missing')
      const mountName = safeMount(selection.mountName ?? repo.name)
      if (oldMounts.has(mountName)) throw new Error('existing project mount names collide')
      const value = { selection, mountName, target: path.resolve(worktree.path) }
      oldMounts.set(mountName, value)
      oldByKey.set(worktreeKey(selection.repoId, selection.branch), value)
    }
    const selections = this.planProjectMounts(input.selections, projectId)
    const mounts = new Set(selections.map(item => item.mountName))
    const projectPath = path.resolve(project.path)
    const reposPath = path.join(projectPath, 'repos')
    const checkContainer = async () => {
      if (await fs.realpath(projectPath) !== projectPath) throw new Error('project directory was externally replaced')
      const directoryStat = await fs.lstat(projectPath, { bigint: true })
      if (!project.directoryId) throw new Error('legacy project directory identity unavailable; back up project data and consult README recovery instructions')
      if (project.directoryId !== `${directoryStat.dev}:${directoryStat.ino}`) throw new Error('project directory identity changed; preserve data and consult README recovery instructions')
      await this.assertNoProtectedOverlap(projectPath, { projectId: project.id })
      const stat = await fs.lstat(reposPath)
      if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('project repos directory was externally replaced')
    }
    const linkPath = mountName => {
      const target = path.resolve(reposPath, safeMount(mountName))
      if (path.dirname(target) !== reposPath) throw new Error('mount path is outside project repos directory')
      return target
    }
    const inspectLink = async (mountName, expectedTarget) => {
      const file = linkPath(mountName)
      const stat = await fs.lstat(file)
      if (!stat.isSymbolicLink()) throw new Error(`managed project mount was externally modified: ${mountName}`)
      const raw = await fs.readlink(file)
      if (path.resolve(reposPath, raw) !== expectedTarget) throw new Error(`managed project mount target was externally modified: ${mountName}`)
      return raw
    }
    const assertAbsent = async mountName => {
      try { await fs.lstat(linkPath(mountName)) } catch (error) { if (error.code === 'ENOENT') return; throw error }
      throw new Error(`project mount path already exists: ${mountName}`)
    }
    await checkContainer()
    for (const [name, old] of oldMounts) await inspectLink(name, old.target)
    for (const name of mounts) if (!oldMounts.has(name)) await assertAbsent(name)
    await this.beforeProjectUpdate?.(project)
    checkCancelled(signal)
    const nextTargets = new Map()
    for (const selection of selections) {
      const key = worktreeKey(selection.repoId, selection.branch)
      const old = oldByKey.get(key)
      const worktree = old ? this._projectWorktree(selection) : await this.ensureWorktreeRecord(this.store.repos.get(selection.repoId), selection.branch, { signal })
      nextTargets.set(selection.mountName, path.resolve(worktree.path))
    }
    // Worktree creation can take time. Recheck every managed link before mutating.
    await checkContainer()
    for (const [name, old] of oldMounts) await inspectLink(name, old.target)
    for (const name of mounts) if (!oldMounts.has(name)) await assertAbsent(name)
    checkCancelled(signal)
    const removed = []
    const added = []
    let storeAttempted = false
    let hookAttempted = false
    const next = { ...project, selections, updatedAt: new Date(Math.max(Date.now(), Date.parse(project.updatedAt) + 1)).toISOString() }
    try {
      for (const [name, old] of oldMounts) {
        if (nextTargets.get(name) === old.target) continue
        const raw = await inspectLink(name, old.target)
        await fs.unlink(linkPath(name))
        removed.push({ name, raw, target: old.target })
      }
      for (const [name, target] of nextTargets) {
        if (oldMounts.get(name)?.target === target) continue
        await assertAbsent(name)
        await fs.symlink(target, linkPath(name), 'dir')
        added.push({ name, target })
      }
      await this.beforeProjectUpdate?.(project)
      checkCancelled(signal)
      storeAttempted = true
      await this.store.projects.put(projectId, next)
      hookAttempted = true
      await this.afterProjectUpdate?.(next)
    } catch (error) {
      const failures = []
      for (const { name, target } of added.reverse()) {
        try { await checkContainer(); await inspectLink(name, target); await fs.unlink(linkPath(name)) } catch (failure) { failures.push(failure) }
      }
      for (const { name, raw } of removed) {
        try { await checkContainer(); await assertAbsent(name); await fs.symlink(raw, linkPath(name), 'dir') } catch (failure) { failures.push(failure) }
      }
      if (storeAttempted) {
        try { await this.store.projects.put(projectId, project) } catch (failure) { failures.push(failure) }
      }
      if (hookAttempted) {
        try { await this.afterProjectUpdate?.(project) } catch (failure) { failures.push(failure) }
      }
      if (failures.length) throw new AggregateError([error, ...failures], `project update failed and rollback needs attention: ${errorMessage(error)}`)
      throw error
    }
    // A committed update is never rolled back merely because cancellation arrived.
    checkCancelled(signal)
    return next
  }

  _projectWorktree(selection) {
    return this.store.worktrees.get(worktreeKey(selection.repoId, selection.branch)) ?? null
  }

  projectView(project, allProjects = null) {
    const projects = allProjects ?? this.store.listProjects()
    const selections = project.selections.map(selection => {
      const repo = this.store.repos.get(selection.repoId)
      const worktree = this._projectWorktree(selection)
      const sharedWithProjects = projects
        .filter(other => other.id !== project.id && other.selections.some(item => item.repoId === selection.repoId && item.branch === selection.branch))
        .map(other => other.name)
      return {
        repoId: selection.repoId,
        repoName: repo?.name ?? selection.repoId,
        mountName: selection.mountName ?? repo?.name ?? selection.repoId,
        branch: selection.branch,
        worktreePath: worktree?.path ?? null,
        status: worktree?.status ?? 'unknown',
        operation: worktree?.operation ?? null,
        pendingConfirmation: worktree?.pendingConfirmation ?? false,
        lastError: worktree?.lastError ?? null,
        lastSyncAt: worktree?.lastSyncAt ?? null,
        lastPushAt: worktree?.lastPushAt ?? null,
        sharedWithProjects,
      }
    })
    return {
      ...project,
      selections,
      conflictCount: selections.filter(item => item.status === 'conflict').length,
      pendingConfirmCount: selections.filter(item => item.pendingConfirmation).length,
      sharedSelectionCount: selections.filter(item => item.sharedWithProjects.length > 0).length,
    }
  }

  stateView() {
    const allProjects = this.store.listProjects()
    return {
      projectsRoot: this.projectsRoot,
      repos: this.store.listRepos(),
      projects: allProjects.map(project => this.projectView(project, allProjects)),
    }
  }

  async projectState(projectId, { signal } = {}) {
    checkCancelled(signal)
    const project = this.store.projects.get(projectId)
    if (!project) throw new Error('project not found')
    return this.projectView(project)
  }

  projectForCwd(cwd) {
    if (typeof cwd !== 'string' || !cwd) return null
    const target = path.resolve(cwd)
    let best = null
    for (const project of this.store.listProjects()) {
      if (git.isPathInside(project.path, target)) {
        if (!best || project.path.length > best.path.length) best = project
      }
    }
    return best
  }

  projectForSession(session) {
    return this.projectForCwd(session?.header?.cwd)
  }

  allowedRootsForProject(project) {
    const roots = [project.path]
    for (const selection of project.selections) {
      const worktree = this._projectWorktree(selection)
      if (worktree) roots.push(worktree.path)
    }
    return [...new Set(roots.map(root => path.resolve(root)))]
  }

  selectionForRepo(project, repoName, branch) {
    if (typeof repoName !== 'string' || !repoName) throw new Error('repository name is required')
    if (branch !== undefined && (typeof branch !== 'string' || !branch)) throw new Error('branch must be a non-empty string')
    const matches = project.selections.filter(selection => this.store.repos.get(selection.repoId)?.name === repoName)
    if (matches.length === 0) throw new Error(`repository "${repoName}" is not part of project "${project.name}"`)
    if (branch === undefined && matches.length > 1) {
      throw new Error(`repository "${repoName}" has multiple selected branches; specify branch (${matches.map(selection => selection.branch).join(', ')})`)
    }
    const selection = branch === undefined ? matches[0] : matches.find(selection => selection.branch === branch)
    if (!selection) throw new Error(`branch "${branch}" of repository "${repoName}" is not selected in project "${project.name}"`)
    const repo = this.store.repos.get(selection.repoId)
    if (!repo) throw new Error(`repository not found: ${selection.repoId}`)
    return { selection, repo }
  }

  async syncProject(projectId, repoName, { signal, branch } = {}) {
    return this.withLock('catalog', () => {
      if (this.store.projects.get(projectId)?.deletion) throw new Error('project deletion is incomplete; retry deletion first')
      if (this.updatingProjects.has(projectId)) throw new Error('project is blocked after an incomplete update; inspect and repair its mounts before restarting')
      return this._syncProjectUnlocked(projectId, repoName, { signal, branch })
    }, { signal })
  }

  async _syncProjectUnlocked(projectId, repoName, { signal, branch } = {}) {
    checkCancelled(signal)
    if (branch !== undefined && !repoName) throw new Error('repository name is required when branch is specified')
    const project = this.store.projects.get(projectId)
    if (!project) throw new Error('project not found')
    const targets = repoName
      ? [this.selectionForRepo(project, repoName, branch)]
      : project.selections.map(selection => ({ selection, repo: this.store.repos.get(selection.repoId) }))
    const results = []
    for (const target of targets) {
      checkCancelled(signal)
      if (!target.repo) {
        results.push({ ok: false, repoId: target.selection.repoId, repo: target.selection.repoId, branch: target.selection.branch, status: 'error', skipped: false, files: [], error: 'repository not found' })
        continue
      }
      results.push(await this.syncWorktree(target.repo.id, target.selection.branch, { signal }))
    }
    return { ok: results.every(result => result.ok), results }
  }

  async syncWorktree(repoId, branch, { signal } = {}) {
    checkCancelled(signal)
    const repo = this.store.repos.get(repoId)
    if (!repo) throw new Error('repository not found')
    const key = worktreeKey(repoId, branch)
    return this.withLock(`repo:${repo.id}`, async () => {
      await this.assertUniqueRepo(repo)
      let worktree = this.store.worktrees.get(key) ?? await this._ensureWorktreeRecordUnlocked(repo, branch)
      if (worktree.operation || worktree.pendingConfirmation) {
        return {
          ok: false,
          repoId,
          repo: repo.name,
          branch,
          status: worktree.status,
          skipped: false,
          files: worktree.operation?.files ?? [],
          error: 'a conflict resolution or user confirmation is still pending',
        }
      }
      if (!repo.remote) {
        worktree = await this._updateWorktree(worktree, { status: 'unsynced', lastError: 'repository has no remote' })
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, skipped: true, files: [], error: 'repository has no remote' }
      }
      const factsBefore = await git.getBranchFacts(worktree.path)
      if (factsBefore.rebase || factsBefore.merge || factsBefore.cherryPick || factsBefore.revert || factsBefore.conflicts.length > 0) {
        worktree = await this._updateWorktree(worktree, {
          status: 'unsynced',
          operation: null,
          pendingConfirmation: false,
          lastError: 'an external Git operation is in progress',
        })
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, skipped: false, files: factsBefore.conflicts, error: 'an external Git operation is in progress' }
      }

      const fetched = await git.fetchRemote(repo.path, repo.remote)
      if (fetched.code !== 0) {
        const message = `failed to fetch ${repo.remote}: ${(fetched.stderr || fetched.stdout).trim()}`
        worktree = await this._updateWorktree(worktree, { status: 'unsynced', lastError: message })
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, skipped: true, files: [], error: message }
      }
      const remoteOid = await git.revParse(repo.path, `refs/remotes/${repo.remote}/${branch}`)
      if (!remoteOid) {
        const message = `remote branch not found: ${repo.remote}/${branch}`
        worktree = await this._updateWorktree(worktree, { status: 'unsynced', lastError: message })
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, skipped: true, files: [], error: message }
      }
      if (factsBefore.branch !== branch) {
        const message = `worktree is not on branch "${branch}"`
        worktree = await this._updateWorktree(worktree, { status: 'unsynced', lastError: message })
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, skipped: false, files: [], error: message }
      }

      const stashMessage = `dsh-project-worktrees sync ${randomUUID()}`
      let operation = { kind: 'stash', phase: 'stash_creating', stashOid: null, stashMessage, remoteOid, startedAt: nowIso(), files: [] }
      worktree = await this._updateWorktree(worktree, { status: 'unsynced', operation, pendingConfirmation: false })
      let stashOid = null
      try {
        stashOid = await git.stashPush(worktree.path, stashMessage)
      } catch (error) {
        const message = errorMessage(error)
        worktree = await this._updateWorktree(worktree, { status: 'unsynced', lastError: message })
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, skipped: false, files: [], error: message }
      }

      operation = { ...operation, kind: 'rebase', phase: 'rebase_running', stashOid }
      worktree = await this._updateWorktree(worktree, { operation })
      let rebased
      try {
        rebased = await git.rebaseOnto(worktree.path, remoteOid)
      } catch (error) {
        const message = errorMessage(error)
        worktree = await this._updateWorktree(worktree, { status: 'unsynced', lastError: message })
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, skipped: false, files: [], error: message }
      }

      if (!rebased.ok) {
        operation = { ...operation, phase: 'rebase_conflict', files: rebased.files }
        worktree = await this._updateWorktree(worktree, { status: 'conflict', operation, lastError: 'rebase conflict' })
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, skipped: false, files: rebased.files, error: 'rebase conflict' }
      }

      if (stashOid) {
        operation = { ...operation, kind: 'stash', phase: 'restore_running' }
        worktree = await this._updateWorktree(worktree, { operation })
        let restored
        try {
          restored = await git.stashPop(worktree.path, stashOid)
        } catch (error) {
          const message = `stash restore failed: ${errorMessage(error)}`
          operation = { ...operation, phase: 'restore_failed' }
          worktree = await this._updateWorktree(worktree, { status: 'conflict', operation, lastError: message })
          return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, skipped: false, files: [], error: message }
        }
        if (!restored.ok) {
          operation = { ...operation, phase: 'restore_conflict', files: restored.files }
          worktree = await this._updateWorktree(worktree, { status: 'conflict', operation, lastError: 'stash restore conflict' })
          return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, skipped: false, files: restored.files, error: 'stash restore conflict' }
        }
      }

      worktree = await this._updateWorktree(worktree, {
        status: 'synced',
        operation: null,
        syncedRemoteOid: remoteOid,
        lastSyncAt: nowIso(),
        lastError: stashOid ? `Backup stash ${stashOid} was retained; inspect it and clean it up manually when safe` : null,
        pendingConfirmation: false,
      })
      return { ok: true, repoId, repo: repo.name, branch, status: worktree.status, skipped: false, files: [], stashOid, stashRetained: Boolean(stashOid) }
    }, { signal })
  }

  async continueWorktree(repoId, branch, { signal } = {}) {
    checkCancelled(signal)
    const repo = this.store.repos.get(repoId)
    if (!repo) throw new Error('repository not found')
    const key = worktreeKey(repoId, branch)
    return this.withLock(`repo:${repo.id}`, async () => {
      await this.assertUniqueRepo(repo)
      let worktree = this.store.worktrees.get(key)
      if (!worktree) throw new Error('worktree not found')
      const operation = worktree.operation
      if (!operation) {
        if (worktree.pendingConfirmation) {
          return { ok: true, repoId, repo: repo.name, branch, status: worktree.status, files: [], pendingConfirmation: true }
        }
        throw new Error('no conflict resolution is in progress')
      }
      // Older records fabricated an operation for external Git activity.
      // Only a plugin sync has a remote commit to resume toward.
      if (!operation.remoteOid) {
        throw new Error('external Git operations cannot be continued by the plugin; sync again after resolving Git')
      }
      if (operation.phase && !['rebase_conflict', 'restore_conflict'].includes(operation.phase)) {
        throw new Error(`ambiguous interrupted sync (${operation.phase}); recover the retained stash and Git state manually`)
      }
      const currentFacts = await git.getBranchFacts(worktree.path)
      if (currentFacts.merge || currentFacts.cherryPick || currentFacts.revert || (!currentFacts.rebase && currentFacts.branch !== branch)) {
        throw new Error('an external Git operation is in progress; finish it outside the plugin before continuing')
      }
      let files = operation.files
      if (operation.kind === 'rebase') {
        const facts = await git.getBranchFacts(worktree.path)
        if (!facts.rebase) {
          throw new Error('ambiguous rebase outcome; recover the retained stash and Git state manually')
        }
        if (facts.rebase) {
          await git.validateRebaseContinuation(worktree.path, operation.files)
          worktree = await this._updateWorktree(worktree, { operation: { ...operation, phase: 'rebase_continuing' } })
          const continued = await git.continueRebase(worktree.path, operation.files)
          if (!continued.ok) {
            worktree = await this._updateWorktree(worktree, {
              status: 'conflict',
              operation: { ...operation, phase: 'rebase_conflict', files: continued.files },
              lastError: 'rebase conflict remains',
            })
            return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, files: continued.files, pendingConfirmation: false, error: 'rebase conflict remains' }
          }
        }
        if (operation.stashOid) {
          worktree = await this._updateWorktree(worktree, { operation: { ...operation, kind: 'stash', phase: 'restore_running' } })
          let restored
          try {
            restored = await git.stashPop(worktree.path, operation.stashOid)
          } catch (error) {
            await this._updateWorktree(worktree, { operation: { ...operation, kind: 'stash', phase: 'restore_failed' }, lastError: errorMessage(error) })
            throw error
          }
          if (!restored.ok) {
            worktree = await this._updateWorktree(worktree, {
              status: 'conflict',
              operation: { ...operation, kind: 'stash', phase: 'restore_conflict', files: restored.files },
              lastError: 'stash restore conflict',
            })
            return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, files: restored.files, pendingConfirmation: false, error: 'stash restore conflict' }
          }
        }
      } else if (operation.kind === 'stash') {
        if (!operation.stashOid) throw new Error('stash operation has no stash id')
        if (operation.phase === 'restore_failed') throw new Error('stash restore failed; recover the retained stash manually before continuing')
        if (!operation.phase && operation.files.length === 0) throw new Error('ambiguous stash restore; recover the retained stash manually')
        if (currentFacts.conflicts.length) throw new Error('unresolved conflicts remain; use git add or git rm for each resolved path before continuing')
        const unresolved = await git.conflictMarkersRemain(worktree.path, [...new Set([...operation.files, ...currentFacts.conflicts])])
        if (unresolved) throw new Error(`conflict markers remain in ${unresolved}; resolve the file before finishing`)
        await git.validateStashRestore(worktree.path, operation.files)
        worktree = await this._updateWorktree(worktree, { operation: { ...operation, phase: 'restore_finishing' } })
        await git.finishStashRestore(worktree.path, operation.stashOid, operation.files)
      } else {
        throw new Error(`unknown conflict operation: ${operation.kind}`)
      }

      worktree = await this._updateWorktree(worktree, {
        status: 'pending_confirmation',
        operation: null,
        syncedRemoteOid: operation.remoteOid ?? worktree.syncedRemoteOid,
        lastSyncAt: nowIso(),
        lastError: operation.stashOid ? `Backup stash ${operation.stashOid} was retained; inspect it and clean it up manually when safe` : null,
        pendingConfirmation: true,
      })
      return { ok: true, repoId, repo: repo.name, branch, status: worktree.status, files, pendingConfirmation: true, stashOid: operation.stashOid, stashRetained: Boolean(operation.stashOid) }
    }, { signal })
  }

  async acknowledgeInterruptedSync(repoId, branch, { dataRestored, preserveStashes, expectedStartedAt, signal } = {}) {
    if (dataRestored !== true || preserveStashes !== true) throw new Error('confirm data is restored and all stashes will be preserved')
    const repo = this.store.repos.get(repoId)
    if (!repo) throw new Error('repository not found')
    return this.withLock(`repo:${repo.id}`, async () => {
      await this.assertUniqueRepo(repo)
      let worktree = this.store.worktrees.get(worktreeKey(repoId, branch))
      const operation = worktree?.operation
      if (!operation || !operation.phase) throw new Error('no interrupted sync is awaiting manual recovery acknowledgement')
      if (expectedStartedAt !== undefined && operation.startedAt !== expectedStartedAt) throw new Error('sync operation changed; refresh before acknowledging')
      const facts = await git.getBranchFacts(worktree.path)
      if (facts.branch !== branch) throw new Error('worktree is not on the selected branch')
      if (facts.rebase || facts.merge || facts.cherryPick || facts.revert || facts.conflicts.length) throw new Error('resolve the in-progress Git operation before acknowledging recovery')
      const output = await git.git(worktree.path, ['stash', 'list', '--format=%H%x09%gd%x09%gs'])
      const stashes = output.split('\n').filter(Boolean).map(line => {
        const [oid, ref, ...message] = line.split('\t')
        return { oid, ref, message: message.join('\t') }
      }).filter(item => item.oid === operation.stashOid || (operation.stashMessage && item.message.includes(operation.stashMessage)))
      const previousOperation = operation
      worktree = await this._updateWorktree(worktree, { operation: null, status: 'unsynced', syncedRemoteOid: null, pendingConfirmation: false, lastError: 'manual recovery acknowledged; sync again before pushing' })
      return { ok: true, repoId, repo: repo.name, branch, status: worktree.status, operation: previousOperation, stashes }
    }, { signal })
  }

  async confirmWorktree(repoId, branch, { signal } = {}) {
    checkCancelled(signal)
    const repo = this.store.repos.get(repoId)
    if (!repo) throw new Error('repository not found')
    const key = worktreeKey(repoId, branch)
    return this.withLock(`repo:${repo.id}`, async () => {
      await this.assertUniqueRepo(repo)
      let worktree = this.store.worktrees.get(key)
      if (!worktree) throw new Error('worktree not found')
      if (!worktree.pendingConfirmation || worktree.operation) {
        throw new Error('there is no resolved conflict waiting for confirmation')
      }
      const facts = await git.getBranchFacts(worktree.path)
      if (facts.branch !== branch) throw new Error('worktree is not on the selected branch')
      if (facts.rebase || facts.merge || facts.cherryPick || facts.revert || facts.conflicts.length) throw new Error('resolve the in-progress Git operation before confirming')
      if (!worktree.syncedRemoteOid || !(await git.isAncestor(worktree.path, worktree.syncedRemoteOid, 'HEAD'))) throw new Error('worktree no longer contains the synced remote commit')
      worktree = await this._updateWorktree(worktree, { status: 'synced', pendingConfirmation: false })
      return { ok: true, repoId, repo: repo.name, branch, status: worktree.status }
    }, { signal })
  }

  async pushWorktree(repoId, branch, { signal } = {}) {
    checkCancelled(signal)
    const repo = this.store.repos.get(repoId)
    if (!repo) throw new Error('repository not found')
    const key = worktreeKey(repoId, branch)
    return this.withLock(`repo:${repo.id}`, async () => {
      await this.assertUniqueRepo(repo)
      let worktree = this.store.worktrees.get(key)
      if (!worktree) throw new Error('worktree not found')
      if (worktree.pendingConfirmation) {
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, message: 'conflict resolution is waiting for user confirmation' }
      }
      if (worktree.status !== 'synced' || worktree.operation) {
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, message: 'worktree must be synced before push' }
      }
      if (!repo.remote) {
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, message: 'repository has no remote' }
      }
      const facts = await git.getBranchFacts(worktree.path)
      if (facts.rebase || facts.merge || facts.cherryPick || facts.revert || facts.conflicts.length > 0) {
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, message: 'resolve the in-progress Git operation before pushing' }
      }
      if (facts.branch !== branch) {
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, message: 'worktree is not on the selected branch' }
      }
      let remoteOid
      try {
        remoteOid = await git.remoteHeadOid(repo.path, repo.remote, branch)
      } catch (error) {
        const message = `cannot verify remote branch: ${errorMessage(error)}`
        worktree = await this._updateWorktree(worktree, { lastError: message })
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, message }
      }
      if (!remoteOid) {
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, message: `remote branch does not exist: ${repo.remote}/${branch}` }
      }
      if (worktree.syncedRemoteOid !== remoteOid) {
        const message = 'remote branch has advanced since the last sync; sync again before pushing'
        worktree = await this._updateWorktree(worktree, { status: 'unsynced', lastError: message })
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, message }
      }
      if (!(await git.isAncestor(worktree.path, worktree.syncedRemoteOid, 'HEAD'))) {
        const message = 'local branch does not contain the synced remote commit'
        worktree = await this._updateWorktree(worktree, { status: 'unsynced', lastError: message })
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, message }
      }
      try {
        await git.pushHead(worktree.path, repo.remote, branch)
      } catch (error) {
        const message = errorMessage(error)
        worktree = await this._updateWorktree(worktree, { lastError: message })
        return { ok: false, repoId, repo: repo.name, branch, status: worktree.status, message }
      }
      const head = await git.localHead(worktree.path)
      worktree = await this._updateWorktree(worktree, {
        syncedRemoteOid: head,
        lastPushAt: nowIso(),
        lastError: null,
        status: 'synced',
      })
      return { ok: true, repoId, repo: repo.name, branch, status: worktree.status, message: 'pushed' }
    }, { signal })
  }

  async commitWorktree(repoId, branch, message, { signal } = {}) {
    checkCancelled(signal)
    if (typeof message !== 'string' || !message.trim()) throw new Error('commit message is required')
    const repo = this.store.repos.get(repoId)
    if (!repo) throw new Error('repository not found')
    const key = worktreeKey(repoId, branch)
    return this.withLock(`repo:${repo.id}`, async () => {
      await this.assertUniqueRepo(repo)
      let worktree = this.store.worktrees.get(key)
      if (!worktree) throw new Error('worktree not found')
      if (worktree.operation || worktree.pendingConfirmation || worktree.status === 'conflict') {
        throw new Error('resolve and confirm the pending conflict before committing')
      }
      const oid = await git.commitAll(worktree.path, message, branch)
      worktree = await this._updateWorktree(worktree, { lastError: null })
      return { ok: true, repoId, repo: repo.name, branch, oid, status: worktree.status }
    }, { signal })
  }

  async worktreeStatus(repoId, branch, { signal } = {}) {
    checkCancelled(signal)
    const repo = this.store.repos.get(repoId)
    if (!repo) throw new Error('repository not found')
    const worktree = this.store.worktrees.get(worktreeKey(repoId, branch))
    if (!worktree) return { repoId, repo: repo.name, branch, status: 'unknown', files: [], pendingConfirmation: false }
    const facts = await git.getBranchFacts(worktree.path)
    checkCancelled(signal)
    return {
      repoId,
      repo: repo.name,
      branch,
      path: worktree.path,
      status: worktree.status,
      operation: worktree.operation,
      pendingConfirmation: worktree.pendingConfirmation,
      files: worktree.operation?.files ?? facts.conflicts,
      lastError: worktree.lastError,
      currentBranch: facts.branch,
      dirty: facts.dirty,
      changes: facts.changes,
      trackedLineStats: facts.trackedLineStats,
      rebase: facts.rebase,
      conflicts: facts.conflicts,
    }
  }

  async repoWorktrees(repoId = null, { signal, summary = false, branches } = {}) {
    checkCancelled(signal)
    if (branches !== undefined && (!repoId || !Array.isArray(branches) || branches.length > 4)) {
      throw new Error('expected up to four branches for one repository')
    }
    const repos = repoId ? [this.store.repos.get(repoId)].filter(Boolean) : this.store.listRepos()
    if (repoId && repos.length === 0) throw new Error('repository not found')
    const allProjects = this.store.listProjects()
    const items = []
    for (const repo of repos) {
      checkCancelled(signal)
      const root = path.resolve(repo.worktreeRoot)
      let listed = []
      let listError = null
      try {
        await this.assertUniqueRepo(repo)
        listed = await git.listWorktrees(repo.path)
      } catch (error) {
        listError = errorMessage(error)
      }
      const worktrees = []
      for (const entry of listed) {
        checkCancelled(signal)
        if (entry.bare || !entry.branch) continue
        if (branches && !branches.includes(entry.branch)) continue
        let insideRoot = false
        try {
          const physicalRoot = await physicalPath(root)
          insideRoot = physicalRoot === root && git.isPathInside(physicalRoot, await physicalPath(entry.path))
        } catch {}
        const stored = this.store.worktrees.get(worktreeKey(repo.id, entry.branch)) ?? null
        const referringProjects = allProjects
          .filter(project => project.selections.some(sel => sel.repoId === repo.id && sel.branch === entry.branch))
          .map(project => ({ id: project.id, name: project.name }))
        let facts = { dirty: false, rebase: false, merge: false, cherryPick: false, revert: false, conflicts: [], head: entry.head }
        let checked = false
        if (!summary && existsSync(entry.path)) {
          try {
            facts = await git.getBranchFacts(entry.path, entry)
            checked = true
          } catch {}
        }
        const orphan = referringProjects.length === 0
        const hasGitOp = Boolean(facts.rebase || facts.merge || facts.cherryPick || facts.revert || facts.conflicts.length > 0)
        const hasPending = Boolean(stored?.operation || stored?.pendingConfirmation)
        const canPrune = checked && orphan && insideRoot && !facts.dirty && !hasGitOp && !hasPending && existsSync(entry.path)
        let pruneBlockedReason = ''
        if (!orphan) pruneBlockedReason = 'referenced_by_projects'
        else if (!insideRoot) pruneBlockedReason = 'outside_worktree_root'
        else if (facts.dirty) pruneBlockedReason = 'dirty_worktree'
        else if (hasGitOp || hasPending) pruneBlockedReason = 'operation_in_progress'
        worktrees.push({
          repoId: repo.id,
          repoName: repo.name,
          branch: entry.branch,
          path: entry.path,
          insideWorktreeRoot: insideRoot,
          status: stored?.status ?? 'unsynced',
          pendingConfirmation: stored?.pendingConfirmation ?? false,
          lastSyncAt: stored?.lastSyncAt ?? null,
          lastError: stored?.lastError ?? null,
          dirty: checked ? facts.dirty : null,
          conflicts: facts.conflicts,
          hasActiveOperation: hasGitOp || hasPending,
          referringProjects,
          orphan,
          canPrune,
          pruneBlockedReason,
        })
      }
      items.push({
        repoId: repo.id,
        repoName: repo.name,
        path: repo.path,
        worktreeRoot: repo.worktreeRoot,
        remote: repo.remote,
        error: listError,
        worktrees: worktrees.sort((a, b) => a.branch.localeCompare(b.branch)),
      })
    }
    return items
  }

  async pruneWorktree(repoId, branch, { signal } = {}) {
    checkCancelled(signal)
    if (typeof repoId !== 'string' || !repoId) throw new Error('repoId is required')
    if (typeof branch !== 'string' || !branch.trim()) throw new Error('branch is required')
    return this.withLock('catalog', async () => {
      checkCancelled(signal)
      const repo = this.store.repos.get(repoId)
      if (!repo) throw new Error('repository not found')
      await this.assertUniqueRepo(repo)
      const referring = this.store.listProjects().filter(project =>
        project.selections.some(sel => sel.repoId === repoId && sel.branch === branch)
      )
      if (referring.length > 0) {
        throw new Error(`cannot prune worktree: still referenced by ${referring.map(p => p.name).join(', ')}`)
      }
      return this.withLock(`repo:${repo.id}`, async () => {
        const key = worktreeKey(repoId, branch)
        const stored = this.store.worktrees.get(key)
        if (stored?.operation || stored?.pendingConfirmation) {
          throw new Error('cannot prune worktree while a conflict or confirmation is pending')
        }
        const entry = await git.findWorktreeForBranch(repo.path, branch)
        if (!entry) {
          if (stored) await this.store.worktrees.delete(key)
          return { ok: true, repoId, branch, removed: false }
        }
        const root = path.resolve(repo.worktreeRoot)
        const physicalRoot = await physicalPath(root)
        if (physicalRoot !== root || !git.isPathInside(physicalRoot, await physicalPath(entry.path))) {
          throw new Error('cannot prune worktree outside the configured worktree root')
        }
        const facts = await git.getBranchFacts(entry.path)
        if (facts.dirty) throw new Error('cannot prune worktree with uncommitted changes')
        if (facts.rebase || facts.merge || facts.cherryPick || facts.revert || facts.conflicts.length > 0) {
          throw new Error('cannot prune worktree while a Git operation is in progress')
        }
        await git.removeWorktree(repo.path, entry.path)
        if (stored) await this.store.worktrees.delete(key)
        return { ok: true, repoId, branch, path: entry.path, removed: true }
      }, { signal })
    }, { signal })
  }

  async readProjectAgentsMd(projectId) {
    const project = this.store.projects.get(projectId)
    if (!project) throw new Error('project not found')
    const projectPath = path.resolve(project.path)
    if (await fs.realpath(projectPath) !== projectPath) throw new Error('unsafe project directory')
    const filePath = path.join(projectPath, 'AGENTS.md')
    try {
      const stat = await fs.lstat(filePath)
      if (!stat.isFile() || stat.isSymbolicLink() || await fs.realpath(filePath) !== filePath) {
        throw new Error('unsafe AGENTS.md path')
      }
      if (stat.size > 256 * 1024) throw new Error('AGENTS.md exceeds the 256 KiB editor limit')
      const content = await fs.readFile(filePath, 'utf8')
      return { exists: true, path: filePath, content, updatedAt: stat.mtime.toISOString() }
    } catch (error) {
      if (error.code === 'ENOENT') return { exists: false, path: filePath, content: '', updatedAt: null }
      throw error
    }
  }

  async writeProjectAgentsMd(projectId, content) {
    const project = this.store.projects.get(projectId)
    if (!project) throw new Error('project not found')
    if (typeof content !== 'string') throw new Error('content must be a string')
    if (Buffer.byteLength(content, 'utf8') > 256 * 1024) throw new Error('AGENTS.md exceeds the 256 KiB editor limit')
    const projectPath = path.resolve(project.path)
    if (await fs.realpath(projectPath) !== projectPath) throw new Error('unsafe project directory')
    const filePath = path.join(projectPath, 'AGENTS.md')
    try {
      const stat = await fs.lstat(filePath)
      if (!stat.isFile() || stat.isSymbolicLink() || await fs.realpath(filePath) !== filePath) {
        throw new Error('unsafe AGENTS.md path')
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    await fs.writeFile(filePath, content, 'utf8')
    const stat = await fs.lstat(filePath)
    return { exists: true, path: filePath, content, updatedAt: stat.mtime.toISOString() }
  }

  async deleteProject(projectId, { signal, beforeDelete, onDeleted } = {}) {
    return this.withLock('catalog', async () => {
      checkCancelled(signal)
      let project = this.store.projects.get(projectId)
      if (!project) throw new Error('project not found')
      if (this.updatingProjects.has(projectId)) throw new Error('project is currently being updated')
      this.updatingProjects.add(projectId)
      try {
        await beforeDelete?.(project)
        const executeDelete = async () => {
          const setStage = async stage => {
            const next = { ...project, deletion: { stage } }
            await this.store.projects.put(projectId, next)
            project = next
          }
          await this.beforeProjectUpdate?.(project)
          checkCancelled(signal)
          if (!project.deletion) await setStage('workspace')
          try {
            if (project.deletion.stage === 'workspace') {
              await this.assertSafeDeletion(project)
              if (project.workspaceId && this.ctx.workspaceRegistry.list().some(workspace => workspace.id === project.workspaceId)) {
                await this.ctx.workspaceRegistry.delete(project.workspaceId)
                if (this.ctx.workspaceRegistry.list().some(workspace => workspace.id === project.workspaceId)) {
                  throw new Error('workspace remains registered after deletion')
                }
              }
              await setStage('directory')
            }
            if (project.deletion.stage === 'directory') {
              await this.assertSafeDeletion(project)
              await fs.rm(path.resolve(project.path), { recursive: true, force: true })
              await setStage('metadata')
            }
            await onDeleted?.(project)
            await this.store.projects.delete(projectId)
            return { ok: true, id: projectId, name: project.name }
          } catch (error) {
            try {
              await this.store.projects.put(projectId, { ...project, deletion: { ...project.deletion, error: String(error?.message ?? error) } })
            } catch (persistError) {
              throw new AggregateError([error, persistError], `project deletion failed and its error could not be persisted: ${error?.message ?? error}`)
            }
            throw error
          }
        }
        return await (this.withProjectUpdate ? this.withProjectUpdate(projectId, executeDelete) : executeDelete())
      } finally {
        this.updatingProjects.delete(projectId)
      }
    }, { signal })
  }
}
