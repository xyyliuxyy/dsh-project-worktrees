import test from 'node:test'
import assert from 'node:assert/strict'
import { validateJsonSchemaValue } from '@deepseek-ai/dsh-tools'
import { buildTools } from '../lib/tools.js'

const target = { repo: 'demo', branch: '0.7.0' }

async function checkResult(action, expected, text) {
  const service = {
    projectForSession: () => ({ id: 'project' }),
    selectionForRepo: () => ({ repo: { id: 'internal' }, selection: target }),
    [`${action}Worktree`]: async () => ({ repoId: 'internal', ...expected }),
  }
  const tool = buildTools(service).find(item => item.name === `project_worktrees_${action}`)
  const args = action === 'commit' ? { ...target, message: 'save changes' } : target
  const result = await tool.execute(args, { agent: { session: {} } })
  assert.deepEqual(validateJsonSchemaValue(tool.output.schema, result), [])
  assert.deepEqual(result, expected)
  assert.equal(tool.output.render(args, result)[0].text, `demo @ 0.7.0: ${text}`)
}

test('commit returns a valid public receipt with the commit id', async () => {
  await checkResult('commit', { ...target, ok: true, status: 'synced', oid: 'abc1234' },
    'committed abc1234; sync status: synced')
})

test('push reports success without exposing the internal repository id', async () => {
  await checkResult('push', { ...target, ok: true, status: 'synced', message: 'pushed' }, 'pushed')
})

test('a blocked push reports the reason instead of a schema error', async () => {
  const message = 'remote branch has advanced since the last sync; sync again before pushing'
  await checkResult('push', { ...target, ok: false, status: 'unsynced', message }, message)
})

test('sync receipt reports retained backup and warns of accumulation', async () => {
  const service = {
    projectForSession: () => ({ id: 'project' }),
    syncProject: async () => ({ ok: true, results: [{ ...target, ok: true, status: 'synced', files: [], stashOid: 'abc123', stashRetained: true }] }),
  }
  const tool = buildTools(service).find(item => item.name === 'project_worktrees_sync')
  const result = await tool.execute(target, { agent: { session: {} } })
  assert.deepEqual(validateJsonSchemaValue(tool.output.schema, result), [])
  assert.equal(result.results[0].stashOid, 'abc123')
  assert.equal(result.results[0].stashRetained, true)
  assert.match(tool.output.render(target, result)[0].text, /backup.*abc123/i)
})
