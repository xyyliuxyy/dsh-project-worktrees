import test from 'node:test'
import assert from 'node:assert/strict'
import { installPathGuard } from '../lib/isolation.js'

test('a project session cannot use tools while its project deletion is incomplete', () => {
  let guard
  const project = { id: 'p', path: '/project', deletion: { stage: 'metadata' } }
  const ctx = {
    effect: fn => fn(),
    tools: { guard: fn => { guard = fn } },
  }
  installPathGuard(ctx, { projectForSession: () => project, updatingProjects: new Set() })
  const result = guard({ name: 'bash', agent: { session: { header: { cwd: '/project' } } }, arguments: {} })
  assert.match(result?.reason ?? '', /delet/i)
})
