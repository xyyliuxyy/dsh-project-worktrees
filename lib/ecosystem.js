import { existsSync, readdirSync } from 'node:fs'
import { readdir, readFile, realpath } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'

const SELF_PACKAGE = '@local/dsh-project-worktrees'
const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url))

export const DEFAULT_SLOTS = [
  {
    id: 'architecture_diagram',
    title: '架构图与跨工程可视化',
    titleEn: 'Architecture diagrams & visualization',
    description: '生成系统架构图、跨工程依赖图与交付页架构视图时优先调用。',
    descriptionEn: 'Preferred when generating architecture diagrams, cross-repo dependency views, and deliverable report visuals.',
    enabled: true,
    preferredPlugin: '@tt-a1i/archify-dsh',
    preferredSkills: ['archify', 'archify-dsh'],
    applicableModes: ['requirement', 'temporary', 'audit'],
    ecosystemInstruction: 'For architecture and flow diagrams in requirement documents use static output only.',
    fallbackInstruction: 'Use static diagrams to show system boundaries, dependencies and key flow branches.',
    customNote: '',
  },
  {
    id: 'requirement_clarify',
    title: '需求澄清与领域建模',
    titleEn: 'Requirement clarification & domain modeling',
    description: '需求分析、边界质询、领域建模与文档细化阶段优先调用。',
    descriptionEn: 'Preferred during requirement clarification, edge-case grilling, and domain modeling.',
    enabled: true,
    preferredPlugin: 'dsh-mattpocock-skills-deck',
    preferredSkills: ['grill-me', 'grilling', 'domain-modeling', 'write-a-prd', 'prd-to-plan'],
    applicableModes: ['requirement'],
    ecosystemInstruction: 'Clarify ambiguous terms and persist confirmed outcomes in the existing requirement format.',
    fallbackInstruction: 'Clarify scope, boundaries, business rules, and acceptance criteria before changing code.',
    customNote: '',
  },
  {
    id: 'architecture_design',
    title: '跨工程方案与模块设计',
    titleEn: 'Cross-repo design & module boundaries',
    description: '设计跨工程模块边界、接口设计、数据库设计与兼容性方案时优先调用。',
    descriptionEn: 'Preferred when designing cross-repository module boundaries, API interfaces, database schemas, and migration plans.',
    enabled: true,
    preferredPlugin: 'dsh-mattpocock-skills-deck',
    preferredSkills: ['design-an-interface', 'codebase-design', 'improve-codebase-architecture'],
    applicableModes: ['requirement', 'temporary', 'audit'],
    ecosystemInstruction: 'For technical design, define module boundaries and contracts with exact repos/<mount-name> paths.',
    fallbackInstruction: 'Ground design decisions and compatibility risks in the selected repository paths.',
    customNote: '',
  },
  {
    id: 'code_implementation',
    title: '代码实现、重构与回归测试',
    titleEn: 'Implementation, refactoring & TDD',
    description: '编写业务代码、重构模块与补充回归测试时优先调用。',
    descriptionEn: 'Preferred during feature implementation, refactoring, and regression test authoring.',
    enabled: true,
    preferredPlugin: 'dsh-mattpocock-skills-deck',
    preferredSkills: ['tdd', 'improve-codebase-architecture', 'request-refactor-plan'],
    applicableModes: ['requirement', 'temporary'],
    ecosystemInstruction: 'Apply this selection only to code or executable tests, not to test case documents.',
    fallbackInstruction: 'Follow project AGENTS.md conventions across mounted worktrees, add regression tests, and perform all Git writes via project_worktrees_* tools.',
    customNote: '',
  },
  {
    id: 'code_review_audit',
    title: '代码自检与只读核对',
    titleEn: 'Code review & read-only audit',
    description: '开发自检与需求只读核对报告中优先复用评审技能（核对模式强制只读）。',
    descriptionEn: 'Preferred for change self-review and read-only requirement audits (strictly read-only in audit mode).',
    enabled: true,
    preferredPlugin: 'dsh-mattpocock-skills-deck',
    preferredSkills: ['code-review', 'review', 'triage-issue'],
    applicableModes: ['requirement', 'temporary', 'audit'],
    ecosystemInstruction: 'In doc-code check sessions, never modify business repository code, write Git state, or run tests; only synchronize affected requirement documents inside requirements/<REQ-xxx>/.',
    fallbackInstruction: 'Compare documentation against selected branch code and classify findings into aligned, diverged, or insufficient evidence.',
    customNote: '',
  },
]

const slotConfigSchema = z.object({
  id: z.string(),
  enabled: z.boolean(),
  preferredPlugin: z.string(),
  preferredSkills: z.array(z.string()),
  customNote: z.string().max(1000).optional(),
})

const globalConfigSchema = z.object({
  slots: z.array(slotConfigSchema),
  updatedAt: z.string(),
})

const projectSlotOverrideSchema = z.object({
  slotId: z.string(),
  mode: z.enum(['inherit', 'custom', 'none', 'preferred', 'fallback', 'disabled']),
  preferredPlugin: z.string().optional(),
  preferredSkills: z.array(z.string()).optional(),
  customNote: z.string().max(1000).optional(),
})

const projectOverridesSchema = z.object({
  projectId: z.string(),
  slots: z.array(projectSlotOverrideSchema),
  updatedAt: z.string(),
})

export const ecosystemDomain = defineDomain({
  name: 'project_worktree_ecosystem',
  version: 1,
  tables: {
    config: domainTable(globalConfigSchema),
    overrides: domainTable(projectOverridesSchema),
  },
})

export async function openEcosystemStore(ctx) {
  const domain = await ctx.storageDomain.open(ecosystemDomain)
  return {
    config: domain.table('config'),
    overrides: domain.table('overrides'),
    close: () => domain.close(),
  }
}

function normalizeToken(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

async function readSkillDirs(baseDir, source) {
  if (!baseDir || !existsSync(baseDir)) return []
  try {
    return skillEntries(baseDir, source, await readdir(baseDir, { withFileTypes: true }))
  } catch {
    return []
  }
}

function skillEntries(baseDir, source, entries) {
  const found = []
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const full = path.join(baseDir, entry.name)
    if (entry.isDirectory() || entry.isSymbolicLink()) {
      const skillFile = path.join(full, 'SKILL.md')
      if (existsSync(skillFile)) {
        found.push({ name: entry.name, path: full, source })
      }
    } else if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== 'README.md') {
      found.push({ name: entry.name.replace(/\.md$/i, ''), path: full, source })
    }
  }
  return found
}

function isLikelyDshPlugin(pkg, dirPath, skills) {
  const name = typeof pkg?.name === 'string' ? pkg.name.trim() : ''
  if (!name) return false
  const norm = normalizeToken(name)
  if (norm === normalizeToken(SELF_PACKAGE)) return false
  // Official framework dependencies are not bundles just because they depend on DSH.
  if (pkg?.dsh?.bundle) return true
  if (norm.startsWith('@deepseek-ai/')) return false
  if (pkg?.dsh && typeof pkg.dsh === 'object') return true
  if (pkg?.engines && typeof pkg.engines === 'object' && 'dsh' in pkg.engines) return true
  const keywords = Array.isArray(pkg?.keywords) ? pkg.keywords.map(normalizeToken) : []
  if (keywords.some(k => k === 'dsh-plugin' || k === 'deepseek-harness' || k === 'dsh-bundle')) return true
  if (existsSync(path.join(dirPath, 'cordis.patch.yml'))) return true
  if (skills.length > 0 && (norm.includes('dsh') || keywords.includes('agent-skill'))) return true
  return false
}

async function inspectPluginDir(dirPath, source, { filterNodeModules, bundles }) {
  const manifestPath = path.join(dirPath, 'package.json')
  if (!existsSync(manifestPath)) return null
  try {
    const raw = await readFile(manifestPath, 'utf8')
    const pkg = JSON.parse(raw)
    if (typeof pkg?.name !== 'string' || !pkg.name.trim()) return null
    if (bundles?.get(pkg.name) === false) return null
    const skills = []
    for (const sub of ['skills', 'bundled-skills', 'assets/skills', 'dist/skills', '.dsh/skills', '.agents/skills']) {
      const listed = await readSkillDirs(path.join(dirPath, sub), pkg.name)
      for (const item of listed) skills.push(item.name)
    }
    const uniqueSkills = [...new Set(skills)].sort()
    if (filterNodeModules && !bundles?.get(pkg.name) && !isLikelyDshPlugin(pkg, dirPath, uniqueSkills)) {
      return null
    }
    if (normalizeToken(pkg.name) === normalizeToken(SELF_PACKAGE)) return null
    return {
      name: pkg.name.trim(),
      version: typeof pkg.version === 'string' ? pkg.version : '',
      description: typeof pkg.description === 'string' ? pkg.description : '',
      path: dirPath,
      source,
      skills: uniqueSkills,
    }
  } catch {
    return null
  }
}

async function scanPluginsInContainer(containerDir, source, results, { filterNodeModules = false, bundles, limit = 300 } = {}) {
  if (!containerDir || !existsSync(containerDir) || results.length >= limit) return false
  let entries
  try {
    entries = await readdir(containerDir, { withFileTypes: true })
  } catch {
    return false
  }
  for (const entry of entries) {
    if (results.length >= limit) break
    if (entry.name.startsWith('.')) continue
    const full = path.join(containerDir, entry.name)
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue
    if (entry.name.startsWith('@')) {
      let scoped
      try {
        scoped = await readdir(full, { withFileTypes: true })
      } catch {
        continue
      }
      for (const child of scoped) {
        if (results.length >= limit) break
        if (child.name.startsWith('.')) continue
        if (!child.isDirectory() && !child.isSymbolicLink()) continue
        const info = await inspectPluginDir(path.join(full, child.name), source, { filterNodeModules, bundles })
        if (info) results.push(info)
      }
    } else {
      const info = await inspectPluginDir(full, source, { filterNodeModules, bundles })
      if (info) results.push(info)
    }
  }
  return true
}

// A profile declaration can identify an installed package, but is not proof of installation.
async function readProfileBundles(profileDir) {
  const bundles = new Map()
  const pkgPath = path.join(profileDir, 'package.json')
  if (!existsSync(pkgPath)) return bundles
  try {
    const pkg = JSON.parse(await readFile(pkgPath, 'utf8'))
    const bundleEntries = Array.isArray(pkg?.dsh?.profile?.bundles) ? pkg.dsh.profile.bundles : []
    for (const item of bundleEntries) {
      const name = typeof item === 'string' ? item : Array.isArray(item) ? item[0] : item?.name
      if (typeof name === 'string') bundles.set(name, item.disabled !== true && item[1]?.disabled !== true)
    }
  } catch {
    // Best-effort read-only manifest inspection
  }
  return bundles
}

async function discoverProfileDirs(dshHome) {
  const profileDirs = new Map()
  const addProfile = (dir, label) => {
    const resolved = path.resolve(dir)
    if (!existsSync(resolved) || profileDirs.has(resolved)) return
    profileDirs.set(resolved, label)
  }

  // 1. Standard DSH profiles directory: $DSH_HOME/profiles/<web|desktop|tui|headless|...>
  const profilesRoot = path.join(dshHome, 'profiles')
  if (existsSync(profilesRoot)) {
    try {
      const entries = await readdir(profilesRoot, { withFileTypes: true })
      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue
        if (entry.isDirectory() || entry.isSymbolicLink()) {
          addProfile(path.join(profilesRoot, entry.name), `profile:${entry.name}`)
        }
      }
    } catch {}
  }

  // 2. Active host process working directory (often $DSH_HOME/profiles/<active>)
  try {
    const cwd = process.cwd()
    if (existsSync(path.join(cwd, 'cordis.patch.yml')) || existsSync(path.join(cwd, 'package.json'))) {
      const base = path.basename(cwd)
      addProfile(cwd, `cwd:${base}`)
    }
  } catch {}

  // 3. Walk upward from this plugin's own location to locate the enclosing profile/node_modules
  let cursor = MODULE_DIR
  for (let depth = 0; depth < 6; depth++) {
    const parent = path.dirname(cursor)
    if (parent === cursor) break
    if (existsSync(path.join(cursor, 'cordis.patch.yml')) && existsSync(path.join(cursor, 'node_modules'))) {
      addProfile(cursor, `host-profile:${path.basename(cursor)}`)
    }
    cursor = parent
  }

  return [...profileDirs.entries()].map(([dir, label]) => ({ dir, label }))
}

function localSkill(item) {
  const name = typeof item === 'string' ? item : item?.name
  if (typeof name !== 'string' || !name || item?.invocation?.modelInvocable === false) return null
  if (item.source === 'project-dsh' || item.source === 'project-agents') return null
  const base = item.resourceBase
  if (base?.kind === 'url' || base?.host) return null
  return {
    name,
    source: item.source || 'runtime',
    path: base?.kind === 'directory' ? base.path : item.path || '',
    plugin: item.plugin,
    provider: item.provider,
  }
}

// The runtime lists winning skill names, not necessarily their owning package.
// Only infer ownership from disk when a single plugin supplies this exact name.
async function bindCatalog(pluginMap, catalog, installations) {
  const plugins = [...pluginMap.values()]
  const roots = new Map()
  for (const pkg of installations) {
    // A symlinked node_modules package may report its real path at runtime.
    roots.set(path.resolve(pkg.path), pkg.name)
    roots.set(await realpath(pkg.path).catch(() => path.resolve(pkg.path)), pkg.name)
  }
  const byOwner = new Map(plugins.map(plugin => [plugin.name, new Set()]))
  const skills = new Map()
  for (const skill of catalog) {
    const { name, source, path: skillPath } = skill
    if (skills.has(name)) continue
    let owner = [skill.plugin, source, skill.provider].find(key => pluginMap.has(key))
    if (!owner && skillPath && path.isAbsolute(skillPath)) {
      const canonicalSkillPath = await realpath(skillPath).catch(() => path.resolve(skillPath))
      for (let dir = canonicalSkillPath; dir !== path.dirname(dir); dir = path.dirname(dir)) {
        if (roots.has(dir)) {
          owner = roots.get(dir)
          break
        }
      }
    }
    if (!owner && !skill.plugin && !skillPath && (source === 'runtime' || source === 'bundled')) {
      const candidates = plugins.filter(plugin => plugin.skills.includes(name))
      if (candidates.length === 1) owner = candidates[0].name
    }
    if (owner) byOwner.get(owner).add(name)
    skills.set(name, { name, source: owner ?? source, path: skillPath })
  }
  for (const plugin of plugins) plugin.skills = [...byOwner.get(plugin.name)].sort()
  return skills
}

async function collectRuntimeFacts(ctx) {
  const plugins = new Set()
  const tools = new Set()
  const skills = []
  try {
    const registries = [ctx?.root?.registry, ctx?.registry, ctx?.plugins]
    for (const reg of registries) {
      if (!reg) continue
      if (typeof reg.values === 'function') {
        for (const item of reg.values()) {
          if (typeof item === 'string') plugins.add(item)
          else if (typeof item?.name === 'string') plugins.add(item.name)
          else if (typeof item?.plugin?.name === 'string') plugins.add(item.plugin.name)
        }
      }
      if (typeof reg.keys === 'function') {
        for (const key of reg.keys()) {
          if (typeof key === 'string') plugins.add(key)
          else if (typeof key?.name === 'string') plugins.add(key.name)
        }
      }
    }
  } catch {}
  try {
    const listedTools = await ctx?.tools?.list?.()
    for (const item of listedTools ?? []) {
      const name = typeof item === 'string' ? item : item?.name
      if (typeof name === 'string' && name) tools.add(name)
    }
  } catch {}
  let hasCatalog = false
  try {
    const registry = ctx?.get?.('skills') ?? ctx?.skills
    const listedSkills = await registry?.list?.()
    hasCatalog = Array.isArray(listedSkills)
    for (const item of listedSkills ?? []) {
      const skill = localSkill(item)
      if (!skill) continue
      skills.push(skill)
      if (typeof skill.plugin === 'string' && skill.plugin) plugins.add(skill.plugin)
    }
  } catch {}
  return {
    hasCatalog,
    plugins: [...plugins],
    tools: [...tools],
    skills,
  }
}

function skillChoices(env, plugin) {
  if (!plugin) return env.skills.map(skill => skill.name)
  return env.plugins.find(item => item.name === plugin)?.skills ?? []
}

function checkedSelection(raw, env, previous, allowEmpty = false) {
  const preferredPlugin = typeof raw.preferredPlugin === 'string' ? raw.preferredPlugin.trim() : ''
  const preferredSkills = [...new Set((raw.preferredSkills ?? []).map(name => name.trim()).filter(Boolean))]
  if (preferredSkills.length > 20) throw new Error('最多选择 20 个技能 / Select at most 20 skills')
  if (!allowEmpty && !preferredPlugin && !preferredSkills.length) throw new Error('请选择插件或技能 / Select a plugin or skill')
  // Allow retained selections to survive an uninstall, but never accept a new missing item.
  const samePlugin = previous?.preferredPlugin === preferredPlugin
  if (preferredPlugin && !samePlugin && !env.plugins.some(item => item.name === preferredPlugin)) {
    throw new Error(`未安装的插件 / Plugin not installed: ${preferredPlugin}`)
  }
  const choices = skillChoices(env, preferredPlugin)
  for (const name of preferredSkills) {
    if (!choices.includes(name) && !(samePlugin && previous.preferredSkills?.includes(name))) {
      throw new Error(`技能不可用 / Skill unavailable: ${name}`)
    }
  }
  return { preferredPlugin, preferredSkills, customNote: typeof raw.customNote === 'string' ? raw.customNote.trim().slice(0, 1000) : '' }
}

export class EcosystemService {
  constructor({ ctx, store, dshHome, extraPluginDirs = [], probeOverride = null } = {}) {
    this.ctx = ctx
    this.store = store
    this.dshHome = path.resolve(dshHome || process.env.DSH_HOME || path.join(os.homedir(), '.dsh'))
    this.extraPluginDirs = extraPluginDirs
    this.probeOverride = probeOverride
    this.cache = null
    this.cacheAt = 0
  }

  getGlobalSlotConfigs(env = this.cache) {
    const saved = this.store?.config?.get('global')
    const byId = new Map((saved?.slots ?? []).map(slot => [slot.id, slot]))
    return DEFAULT_SLOTS.map(def => {
      const custom = byId.get(def.id)
      if (!custom) {
        // Defaults are discovery hints, not saved selections. Never preselect an absent alias.
        const plugin = env?.plugins.find(item => item.name === def.preferredPlugin)
        return { ...def, preferredPlugin: plugin?.name ?? '', preferredSkills: def.preferredSkills.filter(name => plugin?.skills.includes(name)) }
      }
      return {
        ...def,
        enabled: custom.enabled,
        preferredPlugin: custom.preferredPlugin,
        preferredSkills: [...custom.preferredSkills],
        customNote: custom.customNote ?? '',
      }
    })
  }

  getProjectOverrides(projectId, globals = this.getGlobalSlotConfigs()) {
    if (!projectId || !this.store?.overrides) return new Map()
    const saved = this.store.overrides.get(projectId)
    // Translate v1 choices on read only. A legacy 'preferred' may enable a disabled global slot.
    const overrides = new Map()
    for (const item of saved?.slots ?? []) {
      const { slotId, mode } = item
      if (mode === 'fallback' || mode === 'disabled') {
        overrides.set(slotId, { slotId, mode: 'none' })
      } else if (mode === 'preferred') {
        const global = globals.find(s => s.id === slotId)
        if (!global) continue
        const explicit = item.preferredPlugin || item.preferredSkills?.length
        overrides.set(slotId, {
          slotId, mode: 'custom',
          preferredPlugin: explicit ? item.preferredPlugin ?? '' : global.preferredPlugin,
          preferredSkills: explicit ? item.preferredSkills ?? [] : global.preferredSkills,
          customNote: item.customNote ?? global.customNote,
        })
      } else if (mode !== 'inherit') overrides.set(slotId, item)
    }
    return overrides
  }

  async updateGlobalConfig(input) {
    const env = await this.discoverEnvironment({ refresh: true })
    const byId = new Map(input.slots.map(slot => [slot.id, slot]))
    const saved = this.store.config.get('global')?.slots ?? []
    const slots = this.getGlobalSlotConfigs(env).map(previous => {
      const raw = byId.get(previous.id)
      if (!raw) return saved.find(item => item.id === previous.id)
      return { id: previous.id, enabled: raw.enabled !== false, ...checkedSelection(raw, env, previous, raw.enabled === false) }
    }).filter(Boolean)
    const record = { slots, updatedAt: new Date().toISOString() }
    await this.store.config.put('global', record)
    return record
  }

  async updateProjectOverrides(projectId, input, projectPath) {
    if (typeof projectId !== 'string' || !projectId) throw new Error('projectId is required')
    const rawSlots = Array.isArray(input?.slots) ? input.slots : []
    const validIds = new Set(DEFAULT_SLOTS.map(slot => slot.id))
    const env = await this.discoverEnvironment({ refresh: true })
    const previous = this.getProjectOverrides(projectId)
    const projectEnv = { ...env, skills: [...env.skills, ...this.discoverProjectLocalSkills(projectPath)] }
    const normalized = []
    for (const raw of rawSlots) {
      if (!raw || !validIds.has(raw.slotId)) continue
      if (raw.mode === 'inherit') continue
      const { slotId, mode } = raw
      if (mode === 'none') normalized.push({ slotId, mode })
      else if (mode === 'custom') normalized.push({ slotId, mode, ...checkedSelection(raw, projectEnv, previous.get(slotId)) })
      else throw new Error('Invalid skill routing mode')
    }
    const record = { projectId, slots: normalized, updatedAt: new Date().toISOString() }
    await this.store.overrides.put(projectId, record)
    return record
  }

  async removeProjectOverrides(projectId) {
    if (this.store?.overrides && projectId) {
      await this.store.overrides.delete(projectId)
    }
  }

  async discoverEnvironment({ refresh = false } = {}) {
    if (!refresh && this.cache && Date.now() - this.cacheAt < 15_000) {
      return this.cache
    }
    if (typeof this.probeOverride === 'function') {
      const custom = await this.probeOverride({ refresh })
      const callable = Array.isArray(custom.callableSkills) ? new Set(custom.callableSkills) : null
      const available = name => !callable || callable.has(name)
      this.cache = {
        probedAt: new Date().toISOString(),
        plugins: (custom.plugins ?? []).map(p => ({ ...p, skills: (p.skills ?? []).filter(available) })),
        skills: (custom.skills ?? []).filter(s => available(s.name)),
        callableSkills: callable ? [...callable] : null,
        tools: custom.tools ?? [],
        scannedDirs: custom.scannedDirs ?? [],
      }
      this.cacheAt = Date.now()
      return this.cache
    }

    const runtime = await collectRuntimeFacts(this.ctx)
    const pluginMap = new Map()
    const scannedDirs = new Set()

    const registerPlugin = item => {
      const key = item.name
      if (!key || key === SELF_PACKAGE) return
      const existing = pluginMap.get(key)
      if (!existing) {
        pluginMap.set(key, { ...item, skills: [...new Set(item.skills ?? [])].sort() })
      } else {
        existing.skills = [...new Set([...existing.skills, ...(item.skills ?? [])])].sort()
        if (!existing.version && item.version) existing.version = item.version
        if (!existing.path && item.path) existing.path = item.path
      }
    }

    for (const name of runtime.plugins) {
      const norm = normalizeToken(name)
      if (norm === normalizeToken(SELF_PACKAGE)) continue
      if (norm.startsWith('@deepseek-ai/')) continue
      registerPlugin({ name, version: '', description: '', path: '', source: 'runtime', skills: [] })
    }

    // 1. Scan installed packages in DSH profiles.
    const profileDirs = await discoverProfileDirs(this.dshHome)
    const scannedPlugins = []
    for (const { dir, label } of profileDirs) {
      scannedDirs.add(dir)
      const bundles = await readProfileBundles(dir)

      const nmDir = path.join(dir, 'node_modules')
      if (await scanPluginsInContainer(nmDir, label, scannedPlugins, { filterNodeModules: true, bundles })) {
        scannedDirs.add(nmDir)
      }
      const localPluginsDir = path.join(dir, 'plugins')
      if (await scanPluginsInContainer(localPluginsDir, `${label}:plugins`, scannedPlugins, { bundles })) {
        scannedDirs.add(localPluginsDir)
      }
    }

    // 2. Scan legacy / top-level DSH_HOME plugin containers & sibling plugin directories
    const containerDirs = [
      [path.join(this.dshHome, 'plugins'), 'dsh-plugins', false],
      [path.join(this.dshHome, 'extensions'), 'dsh-extensions', false],
      [path.join(this.dshHome, 'node_modules'), 'dsh-node-modules', true],
      [path.join(this.dshHome, 'bundles'), 'dsh-bundles', false],
      ...this.extraPluginDirs.map(dir => [dir, 'custom', false]),
    ]
    for (const [dir, source, filterNodeModules] of containerDirs) {
      if (await scanPluginsInContainer(dir, source, scannedPlugins, { filterNodeModules })) {
        scannedDirs.add(dir)
      }
    }
    for (const item of scannedPlugins) registerPlugin(item)

    // A present (even empty) runtime catalog is authoritative. Filesystem-only
    // hits may be disabled, shadowed, or from a different DSH profile.
    const skillMap = runtime.hasCatalog ? await bindCatalog(pluginMap, runtime.skills, scannedPlugins) : new Map()
    const addSkill = (name, source, skillPath = '') => {
      if (!skillMap.has(name)) skillMap.set(name, { name, source, path: skillPath })
    }
    for (const plugin of runtime.hasCatalog ? [] : pluginMap.values()) {
      for (const skill of plugin.skills) addSkill(skill, plugin.name, plugin.path)
    }
    const home = os.homedir()
    const globalSkillDirs = [
      [path.join(this.dshHome, 'skills'), 'dsh-global'],
      [path.join(home, '.dsh', 'skills'), 'user-dsh'],
      [path.join(home, '.agents', 'skills'), 'user-agents'],
      ...profileDirs.map(({ dir, label }) => [path.join(dir, 'skills'), `${label}:skills`]),
    ]
    for (const [dir, source] of runtime.hasCatalog ? [] : globalSkillDirs) {
      if (existsSync(dir)) scannedDirs.add(dir)
      for (const item of await readSkillDirs(dir, source)) {
        addSkill(item.name, item.source, item.path)
      }
    }

    const snapshot = {
      probedAt: new Date().toISOString(),
      callableSkills: runtime.hasCatalog ? [...skillMap.keys()].sort() : null,
      plugins: [...pluginMap.values()].sort((a, b) => a.name.localeCompare(b.name)),
      skills: [...skillMap.values()].sort((a, b) => a.name.localeCompare(b.name)),
      tools: [...new Set(runtime.tools)].sort(),
      scannedDirs: [...scannedDirs],
    }
    this.cache = snapshot
    this.cacheAt = Date.now()
    return snapshot
  }

  discoverProjectLocalSkills(projectPath) {
    if (!projectPath) return []
    const found = new Map()
    for (const source of ['.dsh/skills', '.agents/skills']) {
      const dir = path.join(projectPath, source)
      try {
        const entries = readdirSync(dir, { withFileTypes: true })
        for (const item of skillEntries(dir, source, entries)) {
          if (!found.has(item.name)) found.set(item.name, item)
        }
      } catch { /* Missing or unreadable project skill directory. */ }
    }
    return [...found.values()].sort((a, b) => a.name.localeCompare(b.name))
  }

  resolveSlots(env, projectId = null, projectSkills = []) {
    const globalSlots = this.getGlobalSlotConfigs(env)
    const projectEnv = { ...env, skills: [...env.skills, ...projectSkills] }
    const overrides = this.getProjectOverrides(projectId, globalSlots)
    return globalSlots.map(globalSlot => {
      const override = overrides.get(globalSlot.id)
      const overrideMode = override?.mode ?? 'inherit'
      const selection = overrideMode === 'none' ? {} : overrideMode === 'custom' ? override : globalSlot
      const effectivePlugin = selection.preferredPlugin ?? ''
      const effectiveSkills = selection.preferredSkills ?? []
      const effectiveNote = selection.customNote ?? ''

      const detectedPlugin = env.plugins.find(plugin => plugin.name === effectivePlugin) ?? null
      // An empty skill selection binds the plugin itself, not every skill it provides.
      const available = skillChoices(overrideMode === 'custom' ? projectEnv : env, effectivePlugin)
      const matchedSkills = effectiveSkills.filter(name => available.includes(name))
      const installed = effectiveSkills.length ? matchedSkills.length > 0 : Boolean(detectedPlugin)
      const activeMode = overrideMode === 'none' ? 'none'
        : overrideMode === 'inherit' && !globalSlot.enabled ? 'disabled'
          : installed ? 'ecosystem' : 'fallback'

      return {
        id: globalSlot.id,
        title: globalSlot.title,
        titleEn: globalSlot.titleEn,
        description: globalSlot.description,
        descriptionEn: globalSlot.descriptionEn,
        applicableModes: globalSlot.applicableModes,
        enabled: globalSlot.enabled,
        preferredPlugin: effectivePlugin,
        globalPreferredPlugin: globalSlot.preferredPlugin,
        preferredSkills: effectiveSkills,
        globalPreferredSkills: globalSlot.preferredSkills,
        globalCustomNote: globalSlot.customNote,
        customNote: effectiveNote,
        overrideMode,
        overridden: Boolean(override && overrideMode !== 'inherit'),
        installed,
        activeMode,
        detectedPlugin,
        matchedSkills,
        matchedTools: [],
        ecosystemInstruction: globalSlot.ecosystemInstruction,
        fallbackInstruction: globalSlot.fallbackInstruction,
      }
    })
  }

  async status({ refresh = false, project = null } = {}) {
    const env = await this.discoverEnvironment({ refresh })
    const projectSkills = this.discoverProjectLocalSkills(project?.path)
    const slots = this.resolveSlots(env, project?.id, projectSkills)
    return {
      probedAt: env.probedAt,
      dshHome: this.dshHome,
      scannedDirs: env.scannedDirs ?? [],
      plugins: env.plugins,
      skills: env.skills,
      tools: env.tools,
      projectSkills,
      slots,
      summary: {
        totalSlots: slots.length,
        ecosystemReadyCount: slots.filter(slot => slot.activeMode === 'ecosystem').length,
        fallbackCount: slots.filter(slot => slot.activeMode === 'fallback').length,
        disabledCount: slots.filter(slot => slot.activeMode === 'disabled').length,
      },
    }
  }

  sessionSlots(project) {
    const env = this.cache ?? { plugins: [], skills: [], tools: [] }
    return this.resolveSlots(env, project?.id, this.discoverProjectLocalSkills(project?.path))
  }

  getResolvedSlot(project, slotId) {
    return this.sessionSlots(project).find(slot => slot.id === slotId) ?? null
  }

  promptGuidanceForSession(project, { mode = 'requirement' } = {}) {
    const slots = this.sessionSlots(project)
      .filter(slot => slot.applicableModes.includes(mode) && ['ecosystem', 'fallback'].includes(slot.activeMode))
    const lines = []
    if (slots.length) lines.push('Plugin & skill routing policy: For matching tasks only, use the selected plugin capabilities and load only listed skills by exact name if present in this session. A plugin without listed skills does not require a specific skill. Never treat a package name as a skill. If unavailable or incompatible with audit restrictions, use the fallback and say so.')
    for (const slot of slots) {
      if (slot.activeMode === 'ecosystem') {
        const extras = []
        if (slot.detectedPlugin?.name) extras.push(`plugin: ${slot.detectedPlugin.name}`)
        if (slot.matchedSkills.length) extras.push(`skills: ${slot.matchedSkills.join(', ')}`)
        lines.push(`- [${slot.id}] ${extras.join('; ')}. ${slot.ecosystemInstruction}${slot.customNote ? ` Additional guidance: ${slot.customNote}` : ''}`)
      } else {
        lines.push(`- [${slot.id}] Use built-in fallback: ${slot.fallbackInstruction}${slot.customNote ? ` Additional guidance: ${slot.customNote}` : ''}`)
      }
    }
    if (mode === 'audit') {
      lines.push('- Audit safeguard: NEVER modify business repository code/worktree files, write Git state, or execute tests. Only documents inside the current requirement directory (requirements/<REQ-xxx>/) may be edited to synchronize documentation deviations.')
    }
    return lines.join('\n')
  }
}
