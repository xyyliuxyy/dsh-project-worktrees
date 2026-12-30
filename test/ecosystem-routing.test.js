import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { EcosystemService } from '../lib/ecosystem.js'
import { buildPromptPreview } from '../lib/agent-context.js'

const project = { id: 'alpha', name: 'Alpha', selections: [] }
const id = 'code_implementation'
test('项目专属技能仅供该项目自定义，提示预览与生效结果一致', async t => {
  const { service } = fixture()
  const root = mkdtempSync(path.join(tmpdir(), 'routing-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const dir = path.join(root, '.agents/skills/team-check')
  mkdirSync(dir, { recursive: true })
  writeFileSync(path.join(dir, 'SKILL.md'), '---\nname: team-check\ndescription: Team checks\n---\n')
  const current = { ...project, path: root }
  const selection = { preferredPlugin: '', preferredSkills: ['team-check'] }
  const slots = [{ slotId: id, mode: 'custom', ...selection }]
  await service.updateProjectOverrides(project.id, { slots }, current.path)
  const status = await service.status({ project: current })
  assert.deepEqual(status.slots.find(s => s.id === id).matchedSkills, ['team-check'])
  assert.match(buildPromptPreview({ projectView: p => p }, service, current).skillRouting, /skills: team-check/)
  await assert.rejects(service.updateProjectOverrides('other', { slots }), /unavailable/)
  await assert.rejects(service.updateGlobalConfig({ slots: [{ id, ...selection }] }), /unavailable/)
  assert.ok(!(await service.status()).skills.some(s => s.name === 'team-check'))
})
test('项目自定义完整替换全局，选择技能不带插件，改回继承恢复全局配置', async () => {
  const { service, preview } = fixture()
  await service.updateGlobalConfig({ slots: [{ id, preferredPlugin: 'pack', preferredSkills: ['build'], customNote: 'global-note' }] })
  for (const [preferredPlugin, preferredSkills] of [['', ['standalone']], ['pack', []]]) {
    await service.updateProjectOverrides(project.id, { slots: [{ slotId: id, mode: 'custom', preferredPlugin, preferredSkills }] })
    const slot = (await service.status({ project })).slots.find(s => s.id === id)
    assert.equal(slot.overrideMode, 'custom')
    assert.equal(slot.preferredPlugin, preferredPlugin)
    assert.deepEqual(slot.matchedSkills, preferredSkills)
    assert.doesNotMatch(preview(), /global-note|skills: build/)
    if (!preferredPlugin) assert.doesNotMatch(preview(), /plugin: pack/)
  }
  await service.updateProjectOverrides(project.id, { slots: [{ slotId: id, mode: 'inherit' }] })
  assert.match(preview(), /plugin: pack; skills: build\..*global-note/)
})

test('全部无指定时不注入全局要求或兜底，核对仍然只读', async () => {
  const { service, preview } = fixture()
  const { slots } = await service.status()
  await service.updateProjectOverrides(project.id, { slots: slots.map(({ id }) => ({ slotId: id, mode: 'none' })) })
  assert.equal(preview('requirement'), '')
  assert.doesNotMatch(preview('audit'), /fallback|plugin:|skills:/)
  assert.match(preview('audit'), /NEVER modify business repository/)
  assert.ok((await service.status({ project })).slots.every(s => s.activeMode === 'none' && !s.preferredPlugin && !s.preferredSkills.length))
})
function fixture() {
  const plugins = [{ name: 'pack', skills: ['build', 'build-docs'] }, { name: 'tools-only', skills: [] }]
  const skills = ['build', 'build-docs', 'standalone'].map(name => ({ name }))
  const table = () => {
    const data = new Map()
    return { get: key => data.get(key), put: (key, value) => data.set(key, value) }
  }
  const store = { config: table(), overrides: table() }
  const service = new EcosystemService({ store, probeOverride: () => ({ plugins, skills }) })
  const preview = (mode = 'temporary') => buildPromptPreview({ projectView: p => p }, service, project, { mode }).skillRouting
  return { service, plugins, skills, store, preview }
}

test('仅选择插件不会自动指定其全部技能，无技能插件同样生效', async () => {
  const { service, preview } = fixture()
  for (const preferredPlugin of ['pack', 'tools-only']) {
    await service.updateGlobalConfig({ slots: [{ id, preferredPlugin, preferredSkills: [] }] })
    const slot = (await service.status({ project })).slots.find(s => s.id === id)
    assert.equal(slot.activeMode, 'ecosystem')
    assert.deepEqual(slot.matchedSkills, [])
    assert.ok(preview().includes(`[code_implementation] plugin: ${preferredPlugin}.`))
  }
})

test('两级保存都拒绝虚构名称、跨插件技能、空自定义及超限选择', async () => {
  const { service } = fixture()
  for (const [preferredPlugin, preferredSkills] of [['other', []], ['pack', ['standalone']], ['', ['unknown']], ['', []]]) {
    const selection = { preferredPlugin, preferredSkills }
    await assert.rejects(service.updateGlobalConfig({ slots: [{ id, ...selection }] }), /plugin|skill/i)
    await assert.rejects(service.updateProjectOverrides(project.id, { slots: [{ slotId: id, mode: 'custom', ...selection }] }), /plugin|skill/i)
  }
  await assert.rejects(service.updateGlobalConfig({ slots: [{ id, preferredPlugin: '', preferredSkills: Array.from({ length: 21 }, (_, i) => `s${i}`) }] }), /20/)
})

test('技能模式下提示不再夹带默认插件或其他未选择的技能', async () => {
  const { service, preview } = fixture()
  const slots = ['code_review_audit', 'requirement_clarify'].map(id => ({ id, preferredPlugin: '', preferredSkills: ['standalone'] }))
  await service.updateGlobalConfig({ slots })
  const text = preview('requirement')
  assert.match(text, /\[code_review_audit\] skills: standalone\./)
  assert.doesNotMatch(text, /dsh-mattpocock-skills-deck|grilling/)
})

test('旧偏好读成三种策略，旧版优先插件保留当时的全局选择', async () => {
  const { service, store } = fixture()
  await service.updateGlobalConfig({ slots: [{ id, enabled: false, preferredPlugin: 'pack', preferredSkills: ['build'] }] })
  store.overrides.put(project.id, { slots: [
    { slotId: id, mode: 'preferred' },
    { slotId: 'architecture_design', mode: 'preferred', preferredPlugin: 'tools-only' },
    { slotId: 'architecture_diagram', mode: 'disabled' },
    { slotId: 'code_review_audit', mode: 'fallback' },
  ] })
  const { slots } = await service.status({ project })
  assert.deepEqual(slots.map(s => s.overrideMode), ['none', 'inherit', 'custom', 'custom', 'none'])
  assert.equal(slots[3].activeMode, 'ecosystem')
  assert.deepEqual(slots[3].matchedSkills, ['build'])
  assert.equal(slots[2].preferredPlugin, 'tools-only')
  assert.deepEqual(slots[2].preferredSkills, [])
})

test('默认候选只展示已安装技能，显式保存后卸载仍保留原名且不匹配近似项', async () => {
  const { service, plugins, preview } = fixture()
  const preferredPlugin = 'dsh-mattpocock-skills-deck'
  const deck = { name: preferredPlugin, skills: ['tdd', 'tdd-plus'] }
  plugins.push(deck)
  const current = async () => (await service.status({ refresh: true })).slots.find(s => s.id === id)
  assert.deepEqual((await current()).preferredSkills, ['tdd'])
  await service.updateGlobalConfig({ slots: [{ id, preferredPlugin, preferredSkills: ['tdd'] }] })
  deck.skills = ['tdd-plus']
  const missing = await current()
  assert.deepEqual(missing.preferredSkills, ['tdd'])
  assert.equal(missing.activeMode, 'fallback')
  assert.doesNotMatch(preview(), /skills: tdd/)
  await service.updateGlobalConfig({ slots: [missing] })
  deck.skills.push('tdd')
  assert.deepEqual((await current()).matchedSkills, ['tdd'])
})

test('未装默认插件仍能停用全局场景；项目自定义可以独立启用', async () => {
  const { service, preview } = fixture()
  await service.updateGlobalConfig({ slots: [{ id, enabled: false, preferredPlugin: '', preferredSkills: [] }] })
  assert.doesNotMatch(preview(), /code_implementation/)
  await service.updateProjectOverrides(project.id, { slots: [{ slotId: id, mode: 'custom', preferredPlugin: 'pack', preferredSkills: [] }] })
  assert.match(preview(), /\[code_implementation\] plugin: pack/)
})
