import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from '../test-support/fixture.js'

test('project update and sync cannot run after an interrupted deletion', async t => {
  const { service, project, store } = await fixture(t)
  await store.projects.put(project.id, { ...store.projects.get(project.id), deletion: { stage: 'metadata' } })
  await assert.rejects(service.syncProject(project.id), /delet/i)
  await assert.rejects(service.updateProject(project.id, { selections: [], expectedUpdatedAt: project.updatedAt }), /delet/i)
})
