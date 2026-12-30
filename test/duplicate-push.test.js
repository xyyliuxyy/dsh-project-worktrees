import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from '../test-support/fixture.js'

test('pushing refuses historical duplicate registrations of the same physical repository', async t => {
  const { service, repo, store } = await fixture(t)
  await store.repos.put('historical-duplicate', { ...repo, id: 'historical-duplicate', name: 'duplicate' })
  await assert.rejects(service.pushWorktree(repo.id, 'main'), /duplicate repository identity/i)
})
