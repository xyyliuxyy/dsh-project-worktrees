import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

test('interrupted and conflicted sync phases show manual recovery details and acknowledgement', async () => {
  let source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  source = source.replace('    function apply(ctx) {', '    globalThis.subject = ProjectDetailWorkbench\n    function apply(ctx) {')
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) }),
    useState: initial => [typeof initial === 'function' ? initial() : initial, () => {}],
    useEffect: () => {}, useRef: value => ({ current: value }), useCallback: fn => fn, useId: () => 'id', Fragment: 'fragment',
  }
  const context = { window: { __ModuleLoader__: { load: definition => definition.factory(() => React) } }, AbortController }
  vm.runInNewContext(source, context)
  const selection = (branch, phase) => ({ repoId: 'r', repoName: 'repo', branch, mountName: branch, status: 'unsynced', operation: { phase, startedAt: '2026-01-01T00:00:00.000Z', stashOid: null, stashMessage: 'recover-token' } })
  let acknowledged
  const tree = context.subject({ t: key => key, project: { id: 'p', selections: [selection('interrupted', 'stash_creating'), selection('conflict', 'rebase_conflict'), selection('legacy', null)] }, nav: { projectTab: 'branches' }, blocked: false, onAcknowledge: sel => { acknowledged = sel.branch } })
  const nodes = []
  const walk = node => { if (node && typeof node === 'object') { nodes.push(node); node.children?.forEach(walk) } }
  walk(tree)
  const text = JSON.stringify(tree)
  for (const expected of ['stash_creating', 'recover-token', 'interruptedSyncUnknown', 'interruptedSyncInstructions']) assert.ok(text.includes(expected), expected)
  const buttons = nodes.filter(node => node.type === 'button' && node.children.includes('acknowledgeInterruptedSync'))
  assert.equal(buttons.length, 2)
  assert.equal(buttons[0].props.disabled, false)
  buttons[0].props.onClick()
  assert.equal(acknowledged, 'interrupted')
})

test('recovery requires confirmation and failed request refreshes state', async () => {
  let source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  source = source.replace('    function apply(ctx) {', '    globalThis.subject = ProjectsPage\n    function apply(ctx) {')
  const project = { id: 'p', name: 'P', path: '/p', selections: [] }
  const state = []
  let cursor = 0
  let confirmed = false
  const calls = []
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) }),
    useState: initial => { const i = cursor++; if (!(i in state)) state[i] = i === 1 ? { projects: [project], repos: [] } : i === 2 ? false : typeof initial === 'function' ? initial() : initial; return [state[i], value => { state[i] = typeof value === 'function' ? value(state[i]) : value }] },
    useEffect: () => {}, useRef: value => { const i = cursor++; return state[i] ||= { current: value } }, useCallback: fn => fn, useId: () => 'id', Fragment: 'fragment',
  }
  const context = { window: { confirm: () => confirmed, __ModuleLoader__: { load: definition => definition.factory(() => React) } }, AbortController,
    fetch: async (_, request) => { const body = JSON.parse(request.body); calls.push(body); return body.action === 'acknowledgeInterruptedSync' ? { ok: false, json: async () => ({ ok: false, error: { message: 'denied' } }) } : { ok: true, json: async () => ({ ok: true, value: { projects: [project], repos: [] } }) } },
  }
  vm.runInNewContext(source, context)
  const render = () => { cursor = 0; return context.subject({ t: key => key }) }
  const nodes = tree => { const out = []; const walk = n => { if (n && typeof n === 'object') { out.push(n); n.children?.forEach(walk) } }; walk(tree); return out }
  let tree = render()
  nodes(tree).find(n => n.type === 'button' && n.children.includes('openWorkspace')).props.onClick()
  tree = render()
  const detail = nodes(tree).find(n => typeof n.type === 'function' && n.type.name === 'ProjectDetailWorkbench')
  const selection = { repoId: 'repo-id', branch: 'main', operation: { startedAt: '2026-01-01T00:00:00.000Z' } }
  detail.props.onAcknowledge(selection)
  assert.equal(calls.length, 0)
  confirmed = true
  detail.props.onAcknowledge(selection)
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(calls.map(item => item.action), ['acknowledgeInterruptedSync', 'state'])
  assert.equal(calls[0].repoId, 'repo-id')
  assert.equal(calls[0].branch, 'main')
  assert.equal(calls[0].dataRestored, true)
  assert.equal(calls[0].preserveStashes, true)
  assert.equal(calls[0].expectedStartedAt, '2026-01-01T00:00:00.000Z')
  assert.ok(JSON.stringify(render()).includes('denied'))
})
