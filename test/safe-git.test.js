import test from 'node:test'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fixture } from '../test-support/fixture.js'
import { rebaseOnto, continueRebase, stashPush, finishStashRestore } from '../lib/git.js'
import { buildTools } from '../lib/tools.js'
import { validateJsonSchemaValue } from '@deepseek-ai/dsh-tools'

test('commit rejects a worktree switched away from the selected branch before staging', async t => {
  const f = await fixture(t)
  await f.git(f.worktree, 'checkout', '-b', 'other')
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'changed\n')
  const before = await f.git(f.worktree, 'rev-parse', 'HEAD')
  await assert.rejects(f.service.commitWorktree(f.repo.id, 'main', 'wrong branch'), /branch/i)
  assert.equal(await f.git(f.worktree, 'rev-parse', 'HEAD'), before)
  assert.equal(await f.git(f.worktree, 'diff', '--cached', '--name-only'), '')
})

test('status previews staged, unstaged and untracked changes including unusual paths', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'staged\n')
  await f.git(f.worktree, 'add', 'tracked.txt')
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'unstaged\n')
  await writeFile(path.join(f.worktree, 'new\nfile.txt'), 'new\n')
  const status = await f.service.worktreeStatus(f.repo.id, 'main')
  assert.deepEqual(status.changes, [
    { path: 'tracked.txt', index: 'M', worktree: 'M' },
    { path: 'new\nfile.txt', index: '?', worktree: '?' },
  ])
})

test('continuing a rebase does not commit an unrelated untracked file', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'local\n')
  await f.git(f.worktree, 'add', 'tracked.txt')
  await f.git(f.worktree, 'commit', '-m', 'local')
  await writeFile(path.join(f.origin, 'tracked.txt'), 'remote\n')
  await f.git(f.origin, 'add', 'tracked.txt')
  await f.git(f.origin, 'commit', '-m', 'remote')
  await f.git(f.worktree, 'fetch', f.origin, 'main')
  assert.equal((await rebaseOnto(f.worktree, 'FETCH_HEAD')).conflict, true)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'resolved\n')
  await writeFile(path.join(f.worktree, 'unrelated.txt'), 'unrelated\n')
  await f.git(f.worktree, 'add', 'tracked.txt')
  assert.equal((await continueRebase(f.worktree)).ok, true)
  assert.equal(await f.git(f.worktree, 'ls-files', 'unrelated.txt'), '')
})

test('continuing a rebase rejects unrelated staged changes', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'local\n')
  await f.git(f.worktree, 'add', 'tracked.txt')
  await f.git(f.worktree, 'commit', '-m', 'local')
  await writeFile(path.join(f.origin, 'tracked.txt'), 'remote\n')
  await f.git(f.origin, 'add', 'tracked.txt')
  await f.git(f.origin, 'commit', '-m', 'remote')
  await f.git(f.worktree, 'fetch', f.origin, 'main')
  assert.equal((await rebaseOnto(f.worktree, 'FETCH_HEAD')).conflict, true)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'resolved\n')
  await writeFile(path.join(f.worktree, 'unrelated.txt'), 'unrelated\n')
  await f.git(f.worktree, 'add', 'unrelated.txt')
  const before = await f.git(f.worktree, 'diff', '--cached', '--name-only')
  await assert.rejects(continueRebase(f.worktree), /staged/i)
  assert.equal(await f.git(f.worktree, 'diff', '--cached', '--name-only'), before)
})

test('finishing a stash conflict does not stage unrelated new files', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'stashed\n')
  const oid = await stashPush(f.worktree, 'fixture')
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'committed\n')
  await f.git(f.worktree, 'add', 'tracked.txt')
  await f.git(f.worktree, 'commit', '-m', 'change')
  await assert.rejects(f.git(f.worktree, 'stash', 'apply', oid))
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'resolved\n')
  await writeFile(path.join(f.worktree, 'unrelated.txt'), 'new\n')
  await f.git(f.worktree, 'add', 'tracked.txt')
  await finishStashRestore(f.worktree, oid)
  assert.equal(await f.git(f.worktree, 'ls-files', 'unrelated.txt'), '')
})

test('agent status shows the complete commit scope', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'new.txt'), 'new\n')
  const tool = buildTools(f.service).find(item => item.name === 'project_worktrees_status')
  const result = await tool.execute({}, { agent: { session: { header: { cwd: f.project.path } } } })
  assert.deepEqual(result.repos[0].changes, [{ path: 'new.txt', index: '?', worktree: '?' }])
  assert.deepEqual(validateJsonSchemaValue(tool.output.schema, result), [])
  assert.match(tool.output.render({}, result)[0].text, /new\.txt/)
})

test('agent status identifies the actual branch and sharing projects', async t => {
  const f = await fixture(t)
  await f.service.createProject({ name: 'Shared', selections: [{ repoId: f.repo.id, branch: 'main' }] })
  await f.git(f.worktree, 'checkout', '-b', 'other')
  const tool = buildTools(f.service).find(item => item.name === 'project_worktrees_status')
  const result = await tool.execute({}, { agent: { session: { header: { cwd: f.project.path } } } })
  assert.equal(result.repos[0].currentBranch, 'other')
  assert.deepEqual(result.repos[0].sharedWithProjects, ['Shared'])
})

test('status gives tracked line statistics without claiming untracked files are counted', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'first\nsecond\n')
  await writeFile(path.join(f.worktree, 'new.txt'), 'new\n')
  const status = await f.service.worktreeStatus(f.repo.id, 'main')
  assert.deepEqual(status.trackedLineStats, { added: 2, deleted: 1, binaryFiles: 0 })
  const tool = buildTools(f.service).find(item => item.name === 'project_worktrees_status')
  const result = await tool.execute({}, { agent: { session: { header: { cwd: f.project.path } } } })
  assert.deepEqual(result.repos[0].trackedLineStats, status.trackedLineStats)
  assert.match(tool.output.render({}, result)[0].text, /untracked files excluded/i)
})

test('agent tools reject a project whose deletion is incomplete', async t => {
  const f = await fixture(t)
  await f.store.projects.put(f.project.id, { ...f.project, deletion: { stage: 'directory' } })
  const tool = buildTools(f.service).find(item => item.name === 'project_worktrees_status')
  await assert.rejects(tool.execute({}, { agent: { session: { header: { cwd: f.project.path } } } }), /deletion/i)
})

test('stash resolution rejects markers already staged by the user', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'stashed\n')
  const oid = await stashPush(f.worktree, 'fixture')
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'committed\n')
  await f.git(f.worktree, 'add', 'tracked.txt')
  await f.git(f.worktree, 'commit', '-m', 'change')
  await assert.rejects(f.git(f.worktree, 'stash', 'apply', oid))
  await f.git(f.worktree, 'add', 'tracked.txt')
  await assert.rejects(finishStashRestore(f.worktree, oid, ['tracked.txt']), /markers/)
  assert.match(await f.git(f.worktree, 'stash', 'list'), /fixture/)
})

test('unmerged marker-free stash conflict requires explicit resolution', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'stashed\n')
  const oid = await stashPush(f.worktree, 'fixture')
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'committed\n')
  await f.git(f.worktree, 'add', 'tracked.txt')
  await f.git(f.worktree, 'commit', '-m', 'change')
  await assert.rejects(f.git(f.worktree, 'stash', 'apply', oid))
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'resolved\n')
  await assert.rejects(finishStashRestore(f.worktree, oid, ['tracked.txt']), /stage|unmerged/i)
  assert.match(await f.git(f.worktree, 'stash', 'list'), /fixture/)
})
