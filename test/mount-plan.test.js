import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { fixture } from '../test-support/fixture.js'
import { installHttp } from '../lib/http.js'

function apiFor(service) {
  let route
  const ctx = { effect: fn => fn(), connection: { fetch: { register(value) { route = value; return () => {} } } } }
  installHttp(ctx, service, null)
  return async (action, payload = {}) => {
    const response = await route.fetch(new Request('http://localhost/api/project-worktrees', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, ...payload }),
    }))
    return response.json()
  }
}

test('HTTP mount preview agrees with the created project for multiple branches', async t => {
  const { service, repo, git, repoPath } = await fixture(t)
  await git(repoPath, 'branch', 'feature/one', 'main')
  const api = apiFor(service)
  const selections = [{ repoId: repo.id, branch: 'main' }, { repoId: repo.id, branch: 'feature/one' }]
  const preview = await api('planProjectMounts', { selections })
  assert.equal(preview.ok, true)
  assert.deepEqual(preview.value.map(s => s.mountName), ['demo--main', 'demo--feature%2Fone'])
  const created = await api('createProject', { name: 'Two branches', selections })
  assert.equal(created.ok, true)
  assert.deepEqual(created.value.selections, preview.value)
})

test('HTTP edit preview reserves existing paths regardless of row order and matches the saved project', async t => {
  const { service, repo, project, git, repoPath, store } = await fixture(t)
  await git(repoPath, 'branch', 'feature/one', 'main')
  const api = apiFor(service)
  const selections = [{ repoId: repo.id, branch: 'feature/one' }, { repoId: repo.id, branch: 'main' }]
  const before = structuredClone(store.projects.get(project.id))
  const preview = await api('planProjectMounts', { projectId: project.id, selections })
  assert.equal(preview.ok, true)
  assert.deepEqual(preview.value.map(s => s.mountName), ['demo--feature%2Fone', 'demo'])
  assert.deepEqual(store.projects.get(project.id), before)
  const updated = await api('updateProject', { projectId: project.id, expectedUpdatedAt: project.updatedAt, selections })
  assert.equal(updated.ok, true, updated.error?.message)
  assert.deepEqual(updated.value.selections, preview.value)
})

test('HTTP preview and create reject a generated mount collision without creating a project', async t => {
  const { service, repo, repoPath, root, git } = await fixture(t)
  const otherPath = path.join(root, 'other.git')
  await git(root, 'clone', '--bare', repoPath, otherPath)
  const conflicting = await service.registerRepo({ name: 'demo--main', path: otherPath, worktreeRoot: path.join(root, 'other-branches') })
  const api = apiFor(service)
  const selections = [{ repoId: repo.id, branch: 'main' }, { repoId: repo.id, branch: 'other' }, { repoId: conflicting.id, branch: 'main' }]
  const before = service.listProjects().length
  const preview = await api('planProjectMounts', { selections })
  const created = await api('createProject', { name: 'Collision', selections })
  assert.equal(preview.ok, false)
  assert.match(preview.error.message, /project mount name collision: demo--main/)
  assert.equal(created.ok, false)
  assert.equal(created.error.message, preview.error.message)
  assert.equal(service.listProjects().length, before)
})

test('editing rejects a new branch whose generated path collides with a preserved path', async t => {
  const { service, repo, repoPath, root, git } = await fixture(t)
  const otherPath = path.join(root, 'other.git')
  await git(root, 'clone', '--bare', repoPath, otherPath)
  const other = await service.registerRepo({ name: 'demo--feature', path: otherPath, worktreeRoot: path.join(root, 'other-branches') })
  const api = apiFor(service)
  const created = await api('createProject', { name: 'Edit collision', selections: [{ repoId: repo.id, branch: 'main' }, { repoId: other.id, branch: 'main' }] })
  assert.equal(created.ok, true, created.error?.message)
  const selections = [...created.value.selections, { repoId: repo.id, branch: 'feature' }]
  const preview = await api('planProjectMounts', { projectId: created.value.id, selections })
  const updated = await api('updateProject', { projectId: created.value.id, expectedUpdatedAt: created.value.updatedAt, selections })
  assert.equal(preview.ok, false)
  assert.match(preview.error.message, /project mount name collision: demo--feature/)
  assert.equal(updated.ok, false)
  assert.equal(updated.error.message, preview.error.message)
})
