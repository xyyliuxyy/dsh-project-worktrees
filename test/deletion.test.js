import test from 'node:test'
import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import { fixture } from '../test-support/fixture.js'
import { RequirementsService, openRequirementsStore } from '../lib/requirements.js'
import { installHttp } from '../lib/http.js'

test('workspace failure preserves project and directory and can be retried', async t => {
  const { service, project, ctx } = await fixture(t)
  const remove = ctx.workspaceRegistry.delete
  ctx.workspaceRegistry.delete = async () => { throw new Error('registry unavailable') }
  await assert.rejects(service.deleteProject(project.id), /registry unavailable/)
  assert.equal(service.getProject(project.id).deletion.stage, 'workspace')
  await access(project.path)
  ctx.workspaceRegistry.delete = remove
  await service.deleteProject(project.id)
  assert.equal(service.getProject(project.id), undefined)
  await assert.rejects(access(project.path), { code: 'ENOENT' })
})

test('project metadata cleanup removes only its requirements and bindings', async t => {
  const { ctx, service, project } = await fixture(t)
  const store = await openRequirementsStore(ctx)
  const requirements = new RequirementsService({ projects: service, store })
  await store.requirements.put('a', { id: 'REQ-001', projectId: project.id })
  await store.requirements.put('b', { id: 'REQ-002', projectId: 'other' })
  await store.bindings.put('session-a', { projectId: project.id, requirementId: 'REQ-001' })
  await store.bindings.put('session-b', { projectId: 'other', requirementId: 'REQ-002' })
  await requirements.removeProjectData(project.id)
  assert.equal(store.requirements.get('a'), undefined)
  assert.equal(store.bindings.get('session-a'), undefined)
  assert.ok(store.requirements.get('b'))
  assert.ok(store.bindings.get('session-b'))
})

test('HTTP deletion retries failed metadata cleanup and exposes incomplete state', async t => {
  const { ctx, service, project } = await fixture(t)
  const store = await openRequirementsStore(ctx)
  const requirements = new RequirementsService({ projects: service, store })
  await store.requirements.put('owned', { id: 'REQ-001', projectId: project.id })
  await store.bindings.put('session', { projectId: project.id, requirementId: 'REQ-001' })
  let fail = true
  const ecosystem = { async removeProjectOverrides() { if (fail) throw new Error('override failure') } }
  let route
  ctx.effect = fn => fn()
  ctx.connection = { fetch: { register(config) { route = config.fetch } } }
  installHttp(ctx, service, requirements, ecosystem)
  const call = async body => (await route(new Request('http://localhost/api/project-worktrees', { method: 'POST', body: JSON.stringify(body) }))).json()
  assert.equal((await call({ action: 'deleteProject', projectId: project.id })).ok, false)
  const state = await call({ action: 'state' })
  assert.equal(state.value.projects[0].deletion.stage, 'metadata')
  assert.match(state.value.projects[0].deletion.error, /override failure/)
  assert.equal((await call({ action: 'listRequirements', projectId: project.id })).ok, false)
  assert.equal(store.bindings.get('session'), undefined)
  fail = false
  assert.equal((await call({ action: 'deleteProject', projectId: project.id })).ok, true)
  assert.equal(service.getProject(project.id), undefined)
})
