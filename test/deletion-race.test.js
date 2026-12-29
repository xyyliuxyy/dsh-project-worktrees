import test from 'node:test'
import assert from 'node:assert/strict'
import { RequirementsService, openRequirementsStore } from '../lib/requirements.js'
import { fixture } from '../test-support/fixture.js'

test('project deletion waits for an in-flight session creation', async () => {
  const project = { id: 'p', path: '/test-project', workspaceId: 'w' }
  let release, started
  const blocked = new Promise(resolve => { release = resolve })
  const entered = new Promise(resolve => { started = resolve })
  const bindings = new Map()
  const service = new RequirementsService({
    projects: { getProject: () => project, updatingProjects: new Set() },
    store: { bindings: { async put(key, value) { bindings.set(key, value); started(); await blocked }, async delete(key) { bindings.delete(key) } } },
    controller: { async create({ sessionId }) { return { sessionId } } },
  })
  const creation = service.startTemporarySession(project.id)
  await entered
  service.projects.updatingProjects.add(project.id)
  let drained = false
  const drain = service.waitForProjectOperations(project.id).then(() => { drained = true })
  await Promise.resolve()
  assert.equal(drained, false)
  await assert.rejects(service.startTemporarySession(project.id), /updat/i)
  release()
  await creation
  await drain
  assert.equal(drained, true)
})

test('deletion drains a requirement being published before removing metadata', async t => {
  const { service: projects, project, ctx } = await fixture(t)
  const store = await openRequirementsStore(ctx)
  const put = store.requirements.put
  let release, started
  const blocked = new Promise(resolve => { release = resolve })
  const entered = new Promise(resolve => { started = resolve })
  store.requirements.put = async (...args) => { started(); await blocked; return put(...args) }
  const requirements = new RequirementsService({ projects, store })
  const creation = requirements.createRequirement(project.id, 'Racing requirement')
  await entered
  const deletion = projects.deleteProject(project.id, {
    beforeDelete: () => requirements.waitForProjectOperations(project.id),
    onDeleted: () => requirements.removeProjectData(project.id),
  })
  await new Promise(resolve => setImmediate(resolve))
  assert.ok(projects.updatingProjects.has(project.id))
  release()
  await creation
  await deletion
  assert.equal([...store.requirements.entries()].length, 0)
  assert.equal(projects.getProject(project.id), undefined)
})
