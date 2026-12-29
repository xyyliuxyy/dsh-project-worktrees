import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { EcosystemService } from '../lib/ecosystem.js'

async function fixture(t) {
  const prefix = path.join(tmpdir(), 'worktrees-discovery-')
  const dshHome = await mkdtemp(prefix)
  t.after(async () => {
    assert.ok(path.resolve(dshHome).startsWith(prefix))
    await rm(dshHome, { recursive: true, force: true })
  })
  async function put(file, content) {
    const target = path.join(dshHome, file)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, typeof content === 'string' ? content : JSON.stringify(content))
  }
  return { dshHome, put }
}

test('only installed profile bundles are offered, including tool-only plugins', async t => {
  const { dshHome, put } = await fixture(t)
  await put('profiles/web/package.json', {
    dsh: { profile: { bundles: ['@fixture/tools', 'dsh-missing-bundle', { name: 'dsh-disabled', disabled: true }] } },
  })
  await put('profiles/web/node_modules/@fixture/tools/package.json', { name: '@fixture/tools' })
  await put('profiles/web/node_modules/dsh-disabled/package.json', { name: 'dsh-disabled', dsh: { bundle: {} } })
  await put('profiles/web/node_modules/archify-dsh/package.json', { name: 'archify-dsh' })
  await put('profiles/web/cordis.patch.yml', '- name: dsh-no-install')
  await put('plugins.json', ['dsh-config-only'])
  const { plugins } = await new EcosystemService({ dshHome }).discoverEnvironment()
  const names = plugins.map(p => p.name)
  assert.deepEqual(plugins.find(p => p.name === '@fixture/tools')?.skills, [])
  for (const excluded of ['dsh-missing-bundle', 'dsh-no-install', 'dsh-config-only', 'dsh-disabled', 'archify-dsh']) {
    assert.ok(!names.includes(excluded), `${excluded} should not be selectable`)
  }
})

test('the global catalog offers only local, model-invocable skills and respects exact plugin ownership', async t => {
  const { dshHome, put } = await fixture(t)
  for (const name of ['@one/deck', '@two/deck']) {
    await put(`plugins/${name}/package.json`, { name })
    for (const skill of ['review', 'review-extra', 'off', 'orphan']) {
      await put(`plugins/${name}/bundled-skills/${skill}/SKILL.md`, skill)
    }
  }
  await put('skills/removed/SKILL.md', 'removed')
  const skillDir = path.join(dshHome, 'plugins/@one/deck/bundled-skills/review')
  const catalog = [
    { name: 'review', source: 'bundled', resourceBase: { kind: 'directory', path: skillDir } },
    { name: 'review-extra', source: 'user-agents' },
    { name: 'runtime-only', source: 'runtime', provider: '@two/deck' },
    { name: 'off', source: 'runtime', invocation: { modelInvocable: false } },
    { name: 'local', source: 'project-agents' },
    { name: 'other-local', source: 'project-dsh' },
    { name: 'remote', source: 'custom', resourceBase: { kind: 'url', url: 'https://example.com' } },
  ]
  const ctx = { skills: { list: async () => catalog } }
  const service = new EcosystemService({ ctx, dshHome })
  const env = await service.discoverEnvironment()
  assert.deepEqual(env.skills.map(s => [s.name, s.source]), [
    ['review', '@one/deck'], ['review-extra', 'user-agents'], ['runtime-only', '@two/deck'],
  ])
  assert.deepEqual(env.callableSkills, ['review', 'review-extra', 'runtime-only'])
  assert.deepEqual(env.plugins.find(p => p.name === '@one/deck').skills, ['review'])
  assert.deepEqual(env.plugins.find(p => p.name === '@two/deck').skills, ['runtime-only'])
  catalog.length = 0
  const refreshed = await service.discoverEnvironment({ refresh: true })
  assert.deepEqual(refreshed.skills, [])
  assert.deepEqual(refreshed.plugins.find(p => p.name === '@one/deck').skills, [])
})

test('project skills are available synchronously only within the selected workspace', async t => {
  const { dshHome, put } = await fixture(t)
  await put('projects/a/.dsh/skills/only-here/SKILL.md', 'only-here')
  await put('projects/a/.agents/skills/only-here/SKILL.md', 'only-here')
  await put('projects/b/.agents/skills/elsewhere/SKILL.md', 'elsewhere')
  const service = new EcosystemService({ dshHome })
  const project = service.discoverProjectLocalSkills(path.join(dshHome, 'projects/a'))
  assert.deepEqual(project.map(s => s.name), ['only-here'])
  const env = await service.discoverEnvironment()
  assert.ok(!env.skills.some(s => ['only-here', 'elsewhere'].includes(s.name)))
})

test('a probe override also respects an explicit callable skill catalog without mutating its input', async () => {
  const plugins = [{ name: 'deck', skills: ['check', 'check-docs'] }]
  const skills = [{ name: 'check', source: 'deck' }, { name: 'check-docs', source: 'deck' }]
  const service = new EcosystemService({ probeOverride: () => ({ plugins, skills, callableSkills: ['check'] }) })
  const env = await service.discoverEnvironment()
  assert.deepEqual(env.plugins[0].skills, ['check'])
  assert.deepEqual(env.skills.map(item => item.name), ['check'])
  assert.deepEqual(env.callableSkills, ['check'])
  assert.deepEqual(plugins[0].skills, ['check', 'check-docs'])
})

test('a linked profile plugin owns runtime skills reported under its real installation path', async t => {
  const { dshHome, put } = await fixture(t)
  const modules = path.join(dshHome, 'profiles/web/node_modules')
  const pkg = path.join(dshHome, 'store/deck')
  await put('store/deck/package.json', { name: 'dsh-linked', dsh: { bundle: {} } })
  await put('store/deck/skills/check/SKILL.md', 'check')
  await mkdir(modules, { recursive: true })
  await symlink(pkg, path.join(modules, 'dsh-linked'), 'junction')
  const ctx = { skills: { list: () => [{ name: 'check', source: 'bundled', path: path.join(pkg, 'skills/check/SKILL.md') }] } }
  const env = await new EcosystemService({ dshHome, ctx }).discoverEnvironment()
  assert.deepEqual(env.plugins.find(p => p.name === 'dsh-linked').skills, ['check'])
  assert.equal(env.skills[0].source, 'dsh-linked')
})
