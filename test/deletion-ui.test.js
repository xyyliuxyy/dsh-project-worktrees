import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

test('unfinished deletion shows recovery information and only offers retry', async () => {
  let source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  source = source.replace('    function apply(ctx) {', '    globalThis.subject = ProjectDetailWorkbench\n    function apply(ctx) {')
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) }),
    useState: initial => [typeof initial === 'function' ? initial() : initial, () => {}],
    useEffect: () => {}, useRef: value => ({ current: value }), useCallback: fn => fn,
    useId: () => 'id', useMemo: fn => fn(), Fragment: 'fragment',
  }
  const context = { window: { __ModuleLoader__: { load: definition => definition.factory(() => React) } }, AbortController }
  vm.runInNewContext(source, context)
  let retried = false
  const project = { id: 'p', name: 'P', path: '/project', requirementCount: 3, selections: [], deletion: { stage: 'directory', error: 'denied' } }
  const tree = context.subject({ t: (key, values) => values ? `${key}:${JSON.stringify(values)}` : key, project, nav: {}, blocked: false, onDelete: () => { retried = true } })
  const nodes = []
  const walk = node => { if (node && typeof node === 'object') { nodes.push(node); node.children?.forEach(walk) } }
  walk(tree)
  const text = JSON.stringify(tree)
  for (const expected of ['/project', '3', 'deletionStageDirectory', 'denied', 'deletionSessionsPreserved']) assert.ok(text.includes(expected), expected)
  const buttons = nodes.filter(n => n.type === 'button')
  assert.equal(buttons.length, 1)
  assert.match(JSON.stringify(buttons[0]), /deletionRetry/)
  buttons[0].props.onClick()
  assert.equal(retried, true)
})

test('failed deletion refreshes project state and makes recovery accessible from the list', async () => {
  let source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  source = source.replace('    function apply(ctx) {', '    globalThis.subject = ProjectsPage\n    function apply(ctx) {')
  const project = { id: 'p', name: 'P', path: '/project', requirementCount: 3, selections: [] }
  const state = []
  let cursor = 0
  const calls = []
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) }),
    useState: initial => {
      const i = cursor++
      if (!(i in state)) state[i] = i === 1 ? { projects: [project], repos: [] } : i === 2 ? false : typeof initial === 'function' ? initial() : initial
      return [state[i], value => { state[i] = typeof value === 'function' ? value(state[i]) : value }]
    },
    useEffect: () => {}, useRef: value => { const i = cursor++; return state[i] ||= { current: value } },
    useCallback: fn => fn, useId: () => 'id', useMemo: fn => fn(), Fragment: 'fragment',
  }
  const context = {
    window: { confirm: () => true, __ModuleLoader__: { load: definition => definition.factory(() => React) } },
    fetch: async (_, request) => {
      const { action } = JSON.parse(request.body)
      calls.push(action)
      if (action === 'deleteProject') return { ok: false, json: async () => ({ ok: false, error: { message: 'denied' } }) }
      return { ok: true, json: async () => ({ ok: true, value: { projects: [{ ...project, deletion: { stage: 'directory', error: 'denied' } }], repos: [] } }) }
    },
    AbortController,
  }
  vm.runInNewContext(source, context)
  const render = () => { cursor = 0; return context.subject({ t: key => key }) }
  const nodes = tree => { const out = []; const walk = n => { if (n && typeof n === 'object') { out.push(n); n.children?.forEach(walk) } }; walk(tree); return out }
  let tree = render()
  nodes(tree).find(n => n.type === 'button' && n.children.includes('openWorkspace')).props.onClick()
  tree = render()
  nodes(tree).find(n => typeof n.type === 'function' && n.type.name === 'ProjectDetailWorkbench').props.onDelete(project)
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(calls, ['deleteProject', 'state'])
  tree = render()
  const detail = nodes(tree).find(n => typeof n.type === 'function' && n.type.name === 'ProjectDetailWorkbench')
  assert.equal(detail.props.project.deletion.stage, 'directory')
  nodes(tree).find(n => n.type === 'button' && String(n.children[0]).includes('backToProjects')).props.onClick()
  tree = render()
  const buttons = nodes(tree).filter(n => n.type === 'button')
  assert.equal(buttons.find(n => n.children.includes('syncAll')).props.disabled, true)
  assert.equal(buttons.find(n => n.children.includes('editProject')).props.disabled, true)
  assert.equal(buttons.find(n => n.children.includes('openWorkspace')).props.disabled, false)
})
