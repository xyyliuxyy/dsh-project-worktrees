import test from 'node:test'
import assert from 'node:assert/strict'
import { writeFile, mkdir, chmod, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fixture } from '../test-support/fixture.js'

test('a failed stash restore remains recoverable and cannot be completed as a resolved conflict', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'local.txt'), 'local commit\n')
  await f.git(f.worktree, 'add', 'local.txt')
  await f.git(f.worktree, 'commit', '-m', 'local')
  await writeFile(path.join(f.origin, 'remote.txt'), 'remote\n')
  await f.git(f.origin, 'add', 'remote.txt')
  await f.git(f.origin, 'commit', '-m', 'remote')
  await writeFile(path.join(f.worktree, 'untracked.txt'), 'original data\n')
  const hooks = path.join(f.root, 'hooks')
  await mkdir(hooks)
  await writeFile(path.join(hooks, 'pre-rebase'), '#!/bin/sh\nprintf collision > untracked.txt\n')
  await chmod(path.join(hooks, 'pre-rebase'), 0o755)
  await f.git(f.repoPath, 'config', 'core.hooksPath', hooks)

  const result = await f.service.syncWorktree(f.repo.id, 'main')
  assert.equal(result.ok, false)
  const state = await f.service.worktreeStatus(f.repo.id, 'main')
  assert.ok(state.operation?.stashOid)
  await assert.rejects(f.service.continueWorktree(f.repo.id, 'main'), /restore|recover|ambiguous/i)
  assert.equal(await readFile(path.join(f.worktree, 'untracked.txt'), 'utf8'), 'collision')
  assert.match(await f.git(f.worktree, 'stash', 'list'), /dsh-project-worktrees sync/)
})

test('an interrupted rebase is durably blocked before Git starts', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'uncommitted data\n')
  const hooks = path.join(f.root, 'hooks')
  await mkdir(hooks)
  await writeFile(path.join(hooks, 'pre-rebase'), '#!/bin/sh\nexit 1\n')
  await chmod(path.join(hooks, 'pre-rebase'), 0o755)
  await f.git(f.repoPath, 'config', 'core.hooksPath', hooks)
  // Force rebase to invoke the hook.
  await f.git(f.worktree, 'commit', '--allow-empty', '-m', 'local')
  await writeFile(path.join(f.origin, 'remote.txt'), 'remote\n')
  await f.git(f.origin, 'add', 'remote.txt')
  await f.git(f.origin, 'commit', '-m', 'remote')
  const put = f.store.worktrees.put
  let writes = 0
  f.store.worktrees.put = async (...args) => {
    writes++
    if (writes === 2) throw new Error('simulated durable write failure')
    return put(...args)
  }
  await assert.rejects(f.service.syncWorktree(f.repo.id, 'main'), /simulated durable write failure/)
  f.store.worktrees.put = put
  const status = await f.service.worktreeStatus(f.repo.id, 'main')
  assert.ok(status.operation)
  assert.ok(status.operation.stashMessage)
  assert.match(await f.git(f.worktree, 'stash', 'list'), new RegExp(status.operation.stashMessage))
  assert.equal((await f.service.syncWorktree(f.repo.id, 'main')).ok, false)
  await assert.rejects(f.service.acknowledgeInterruptedSync(f.repo.id, 'main', {}), /confirm/i)
  await assert.rejects(f.service.acknowledgeInterruptedSync(f.repo.id, 'main', { dataRestored: true, preserveStashes: true, expectedStartedAt: 'stale' }), /changed/i)
  const recovered = await f.service.acknowledgeInterruptedSync(f.repo.id, 'main', { dataRestored: true, preserveStashes: true, expectedStartedAt: status.operation.startedAt })
  assert.equal(recovered.status, 'unsynced')
  assert.equal(recovered.stashes.length, 1)
  assert.match(await f.git(f.worktree, 'stash', 'list'), new RegExp(status.operation.stashMessage))
})

test('aborting a rebase conflict does not mark the worktree synced or discard its stash', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'local commit\n')
  await f.git(f.worktree, 'add', 'tracked.txt')
  await f.git(f.worktree, 'commit', '-m', 'local')
  await writeFile(path.join(f.worktree, 'untracked.txt'), 'keep me\n')
  await writeFile(path.join(f.origin, 'tracked.txt'), 'remote commit\n')
  await f.git(f.origin, 'add', 'tracked.txt')
  await f.git(f.origin, 'commit', '-m', 'remote')
  assert.equal((await f.service.syncWorktree(f.repo.id, 'main')).status, 'conflict')
  await f.git(f.worktree, 'rebase', '--abort')
  await assert.rejects(f.service.continueWorktree(f.repo.id, 'main'), /ambiguous rebase/i)
  assert.match(await f.git(f.worktree, 'stash', 'list'), /dsh-project-worktrees sync/)
})

test('a stash conflict requires explicit manual recovery before acknowledgement', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'local changes\n')
  await writeFile(path.join(f.origin, 'tracked.txt'), 'remote changes\n')
  await f.git(f.origin, 'add', 'tracked.txt')
  await f.git(f.origin, 'commit', '-m', 'remote')
  assert.equal((await f.service.syncWorktree(f.repo.id, 'main')).status, 'conflict')
  await assert.rejects(f.service.continueWorktree(f.repo.id, 'main'), /recover|ambiguous/i)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'resolved\n')
  await f.git(f.worktree, 'add', 'tracked.txt')
  const result = await f.service.acknowledgeInterruptedSync(f.repo.id, 'main', { dataRestored: true, preserveStashes: true })
  assert.equal(result.status, 'unsynced')
  await f.git(f.worktree, 'checkout', '-b', 'other')
  assert.match(await f.git(f.worktree, 'stash', 'list'), /dsh-project-worktrees sync/)
})

test('sync preserves distinct staged and working versions and retains the backup stash', async t => {
  const f = await fixture(t)
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'staged version\n')
  await f.git(f.worktree, 'add', 'tracked.txt')
  await writeFile(path.join(f.worktree, 'tracked.txt'), 'working version\n')
  const result = await f.service.syncWorktree(f.repo.id, 'main')
  assert.equal(result.ok, true)
  assert.equal(await f.git(f.worktree, 'show', ':tracked.txt'), 'staged version\n')
  assert.equal(await readFile(path.join(f.worktree, 'tracked.txt'), 'utf8'), 'working version\n')
  assert.match(await f.git(f.worktree, 'stash', 'list'), /dsh-project-worktrees sync/)
})
