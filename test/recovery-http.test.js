import test from 'node:test'
import assert from 'node:assert/strict'
import { installHttp } from '../lib/http.js'

test('HTTP requires explicit acknowledgement before requesting interrupted sync recovery', async () => {
  let route
  const calls = []
  const service = { async acknowledgeInterruptedSync(...args) { calls.push(args); return { ok: true, status: 'unsynced' } } }
  const ctx = { effect: fn => fn(), connection: { fetch: { register(value) { route = value } } } }
  installHttp(ctx, service, null)
  const invoke = async payload => (await route.fetch(new Request('http://localhost/', { method: 'POST', body: JSON.stringify({ action: 'acknowledgeInterruptedSync', ...payload }) }))).json()
  const payload = { repoId: 'r', branch: 'main', expectedStartedAt: 'stamp', dataRestored: true, preserveStashes: true }
  assert.equal((await invoke(payload)).ok, true)
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0].slice(0, 2), ['r', 'main'])
  assert.deepEqual({ ...calls[0][2], signal: undefined }, { expectedStartedAt: 'stamp', dataRestored: true, preserveStashes: true, signal: undefined })
})
