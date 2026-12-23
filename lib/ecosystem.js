import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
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
    toolHints: ['archify'],
    applicableModes: ['requirement', 'temporary', 'audit'],
    ecosystemInstruction: 'For architecture and flow diagrams, use the configured diagram skill. In requirement documents use static output only.',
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
    toolHints: [],
    applicableModes: ['requirement'],
    ecosystemInstruction: 'Use domain modeling for ambiguous terms, grilling only when clarification is needed. Persist confirmed outcomes in the existing requirement format.',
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
    toolHints: [],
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
    toolHints: [],
    applicableModes: ['requirement', 'temporary'],
    ecosystemInstruction: 'Use implementation skills only for code or executable tests, not for writing test case documents.',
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
    toolHints: [],
    applicableModes: ['requirement', 'temporary', 'audit'],
    ecosystemInstruction: 'For code review and doc-code consistency checks, prefer the review skills from DSH plugin dsh-mattpocock-skills-deck. In doc-code check sessions, never modify business repository code, write Git state, or run tests; only synchronize affected requirement documents inside requirements/<REQ-xxx>/.',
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
  mode: z.enum(['inherit', 'preferred', 'fallback', 'disabled']),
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

function unscopedName(pkgName) {
  const clean = normalizeToken(pkgName)
  const slash = clean.indexOf('/')
  return slash >= 0 ? clean.slice(slash + 1) : clean
}

function pluginMatchesTarget(candidateName, target) {
  const cand = normalizeToken(candidateName)
  const want = normalizeToken(target)
  if (!cand || !want) return false
  if (cand === want) return true
  if (unscopedName(cand) === unscopedName(want)) return true
  return false
}

async function readSkillDirs(baseDir, source) {
  const found = []
  if (!baseDir || !existsSync(baseDir)) return found
  let entries
  try {
    entries = await readdir(baseDir, { withFileTypes: true })
  } catch {
    return found
  }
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

function isLikelyDshPlugin(pkg, dirPath, skills, wantedTargets) {
  const name = typeof pkg?.name === 'string' ? pkg.name.trim() : ''
  if (!name) return false
  const norm = normalizeToken(name)
  if (norm === normalizeToken(SELF_PACKAGE)) return false
  const explicitMatch = wantedTargets.some(target => pluginMatchesTarget(name, target))
  if (explicitMatch) return true
  // Skip official core framework packages unless explicitly requested in a slot
  if (norm.startsWith('@deepseek-ai/')) return false
  if (pkg?.dsh && typeof pkg.dsh === 'object') return true
  if (pkg?.engines && typeof pkg.engines === 'object' && 'dsh' in pkg.engines) return true
  const keywords = Array.isArray(pkg?.keywords) ? pkg.keywords.map(normalizeToken) : []
  if (keywords.some(k => k === 'dsh-plugin' || k === 'deepseek-harness' || k === 'dsh-bundle')) return true
  if (existsSync(path.join(dirPath, 'cordis.patch.yml'))) return true
  if (skills.length > 0 && (norm.includes('dsh') || keywords.includes('agent-skill'))) return true
  return false
}

async function inspectPluginDir(dirPath, source, { filterNodeModules = false, wantedTargets = [] } = {}) {
  const manifestPath = path.join(dirPath, 'package.json')
  if (!existsSync(manifestPath)) return null
  try {
    const raw = await readFile(manifestPath, 'utf8')
    const pkg = JSON.parse(raw)
    if (typeof pkg?.name !== 'string' || !pkg.name.trim()) return null
    const skills = []
    for (const sub of ['skills', 'bundled-skills', 'assets/skills', 'dist/skills', '.dsh/skills', '.agents/skills']) {
      const listed = await readSkillDirs(path.join(dirPath, sub), pkg.name)
      for (const item of listed) skills.push(item.name)
    }
    const uniqueSkills = [...new Set(skills)].sort()
    if (filterNodeModules && !isLikelyDshPlugin(pkg, dirPath, uniqueSkills, wantedTargets)) {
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

async function scanPluginsInContainer(containerDir, source, results, { filterNodeModules = false, wantedTargets = [], limit = 300 } = {}) {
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
        const info = await inspectPluginDir(path.join(full, child.name), source, { filterNodeModules, wantedTargets })
        if (info) results.push(info)
      }
    } else {
      const info = await inspectPluginDir(full, source, { filterNodeModules, wantedTargets })
      if (info) results.push(info)
    }
  }
  return true
}

async function scanProfileManifest(profileDir, source, wantedTargets) {
  const found = []
  const pkgPath = path.join(profileDir, 'package.json')
  if (!existsSync(pkgPath)) return found
  try {
    const pkg = JSON.parse(await readFile(pkgPath, 'utf8'))
    const deps = { ...(pkg.dependencies ?? {}), ...(pkg.optionalDependencies ?? {}) }
    const bundleEntries = Array.isArray(pkg?.dsh?.profile?.bundles) ? pkg.dsh.profile.bundles : []
    const disabledNames = new Set()
    const bundleNames = new Set()
    for (const item of bundleEntries) {
      if (typeof item === 'string') {
        bundleNames.add(item)
      } else if (Array.isArray(item) && typeof item[0] === 'string') {
        bundleNames.add(item[0])
      } else if (item && typeof item === 'object' && typeof item.name === 'string') {
        if (item.disabled === true) disabledNames.add(normalizeToken(item.name))
        else bundleNames.add(item.name)
      }
    }
    const candidates = new Set([...Object.keys(deps), ...bundleNames])
    for (const name of candidates) {
      const norm = normalizeToken(name)
      if (!norm || norm === normalizeToken(SELF_PACKAGE) || disabledNames.has(norm)) continue
      const isWanted = wantedTargets.some(target => pluginMatchesTarget(name, target))
      if (norm.startsWith('@deepseek-ai/') && !isWanted) continue
      const modDir = path.join(profileDir, 'node_modules', ...name.split('/'))
      const inspected = await inspectPluginDir(modDir, source, { filterNodeModules: !bundleNames.has(name), wantedTargets })
      if (inspected) {
        found.push(inspected)
      } else if (bundleNames.has(name) || isWanted) {
        found.push({
          name,
          version: typeof deps[name] === 'string' ? deps[name].replace(/^[^\d]*/, '') : '',
          description: '',
          path: modDir,
          source: `${source}:manifest`,
          skills: [],
        })
      }
    }
  } catch {
    // Best-effort read-only manifest inspection
  }
  return found
}

async function scanCordisConfigNames(baseDir, wantedTargets = []) {
  const names = new Set()
  const candidates = ['cordis.yml', 'cordis.yaml', 'cordis.patch.yml', 'config.yml', 'plugins.json']
  const pattern = /(@[a-z0-9._-]+\/[a-z0-9._-]+|\bdsh-[a-z0-9._-]+)/gi
  for (const file of candidates) {
    const full = path.join(baseDir, file)
    if (!existsSync(full)) continue
    try {
      const content = await readFile(full, 'utf8')
      for (const match of content.matchAll(pattern)) {
        const candidate = match[1]
        const norm = normalizeToken(candidate)
        if (norm === normalizeToken(SELF_PACKAGE)) continue
        if (norm.startsWith('@deepseek-ai/') && !wantedTargets.some(t => pluginMatchesTarget(candidate, t))) continue
        names.add(candidate)
      }
    } catch {
      // Best-effort read-only discovery
    }
  }
  return [...names]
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

async function collectRuntimeFacts(ctx) {
  const plugins = new Set()
  const tools = new Set()
  const skills = new Set()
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
    const registry = ctx?.get ? ctx.get('skills') : ctx?.skills
    const listedSkills = await registry?.list?.()
    hasCatalog = Array.isArray(listedSkills)
    for (const item of listedSkills ?? []) {
      if (item?.invocation?.modelInvocable === false) continue
      const name = typeof item === 'string' ? item : item?.name
      if (typeof name === 'string' && name) skills.add(name)
      if (typeof item?.plugin === 'string' && item.plugin) plugins.add(item.plugin)
    }
  } catch {}
  return {
    hasCatalog,
    plugins: [...plugins],
    tools: [...tools],
    skills: [...skills],
  }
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

  getGlobalSlotConfigs() {
    const saved = this.store?.config?.get('global')
    const byId = new Map((saved?.slots ?? []).map(slot => [slot.id, slot]))
    return DEFAULT_SLOTS.map(def => {
      const custom = byId.get(def.id)
      if (!custom) return { ...def }
      return {
        ...def,
        enabled: custom.enabled,
        preferredPlugin: custom.preferredPlugin,
        preferredSkills: [...custom.preferredSkills],
        customNote: custom.customNote ?? '',
      }
    })
  }

  getProjectOverrides(projectId) {
    if (!projectId || !this.store?.overrides) return new Map()
    const saved = this.store.overrides.get(projectId)
    return new Map((saved?.slots ?? []).map(item => [item.slotId, item]))
  }

  async updateGlobalConfig(input) {
    const rawSlots = Array.isArray(input?.slots) ? input.slots : []
    const validIds = new Set(DEFAULT_SLOTS.map(slot => slot.id))
    const byId = new Map()
    for (const raw of rawSlots) {
      if (!raw || !validIds.has(raw.id)) continue
      const def = DEFAULT_SLOTS.find(slot => slot.id === raw.id)
      const preferredPlugin = typeof raw.preferredPlugin === 'string' ? raw.preferredPlugin.trim() : def.preferredPlugin
      const preferredSkills = Array.isArray(raw.preferredSkills)
        ? [...new Set(raw.preferredSkills.map(s => String(s ?? '').trim()).filter(Boolean))].slice(0, 20)
        : def.preferredSkills
      const customNote = typeof raw.customNote === 'string' ? raw.customNote.trim().slice(0, 1000) : ''
      byId.set(raw.id, {
        id: raw.id,
        enabled: raw.enabled !== false,
        preferredPlugin,
        preferredSkills,
        customNote,
      })
    }
    const slots = DEFAULT_SLOTS.map(def => byId.get(def.id) ?? {
      id: def.id,
      enabled: def.enabled,
      preferredPlugin: def.preferredPlugin,
      preferredSkills: [...def.preferredSkills],
      customNote: def.customNote,
    })
    const record = { slots, updatedAt: new Date().toISOString() }
    await this.store.config.put('global', record)
    return record
  }

  async updateProjectOverrides(projectId, input) {
    if (typeof projectId !== 'string' || !projectId) throw new Error('projectId is required')
    const rawSlots = Array.isArray(input?.slots) ? input.slots : []
    const validIds = new Set(DEFAULT_SLOTS.map(slot => slot.id))
    const allowedModes = new Set(['inherit', 'preferred', 'fallback', 'disabled'])
    const normalized = []
    for (const raw of rawSlots) {
      if (!raw || !validIds.has(raw.slotId)) continue
      const mode = allowedModes.has(raw.mode) ? raw.mode : 'inherit'
      if (mode === 'inherit' && !raw.preferredPlugin && !raw.customNote && (!Array.isArray(raw.preferredSkills) || raw.preferredSkills.length === 0)) {
        continue
      }
      const entry = { slotId: raw.slotId, mode }
      if (typeof raw.preferredPlugin === 'string' && raw.preferredPlugin.trim()) entry.preferredPlugin = raw.preferredPlugin.trim()
      if (Array.isArray(raw.preferredSkills) && raw.preferredSkills.length) {
        entry.preferredSkills = [...new Set(raw.preferredSkills.map(s => String(s ?? '').trim()).filter(Boolean))].slice(0, 20)
      }
      if (typeof raw.customNote === 'string' && raw.customNote.trim()) entry.customNote = raw.customNote.trim().slice(0, 1000)
      normalized.push(entry)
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
      this.cache = {
        probedAt: new Date().toISOString(),
        plugins: custom.plugins ?? [],
        skills: custom.skills ?? [],
        tools: custom.tools ?? [],
        scannedDirs: custom.scannedDirs ?? [],
      }
      this.cacheAt = Date.now()
      return this.cache
    }

    const wantedTargets = [...new Set(this.getGlobalSlotConfigs().map(slot => slot.preferredPlugin).filter(Boolean))]
    const runtime = await collectRuntimeFacts(this.ctx)
    const pluginMap = new Map()
    const scannedDirs = new Set()

    const registerPlugin = item => {
      const key = normalizeToken(item.name)
      if (!key || key === normalizeToken(SELF_PACKAGE)) return
      const existing = pluginMap.get(key)
      if (!existing) {
        pluginMap.set(key, { ...item, skills: [...new Set(item.skills ?? [])].sort() })
      } else {
        existing.skills = [...new Set([...existing.skills, ...(item.skills ?? [])])].sort()
        if (!existing.version && item.version) existing.version = item.version
        if (!existing.path && item.path) existing.path = item.path
        if (existing.source === 'dsh-config' && item.source && item.source !== 'dsh-config') existing.source = item.source
      }
    }

    for (const name of runtime.plugins) {
      const norm = normalizeToken(name)
      if (norm === normalizeToken(SELF_PACKAGE)) continue
      if (norm.startsWith('@deepseek-ai/') && !wantedTargets.some(t => pluginMatchesTarget(name, t))) continue
      registerPlugin({ name, version: '', description: '', path: '', source: 'runtime', skills: [] })
    }

    // 1. Scan DSH profiles ($DSH_HOME/profiles/<web|desktop|...>/node_modules, package.json, cordis.patch.yml)
    const profileDirs = await discoverProfileDirs(this.dshHome)
    const scannedPlugins = []
    for (const { dir, label } of profileDirs) {
      scannedDirs.add(dir)
      const manifestPlugins = await scanProfileManifest(dir, label, wantedTargets)
      for (const item of manifestPlugins) registerPlugin(item)

      const nmDir = path.join(dir, 'node_modules')
      if (await scanPluginsInContainer(nmDir, label, scannedPlugins, { filterNodeModules: true, wantedTargets })) {
        scannedDirs.add(nmDir)
      }
      const localPluginsDir = path.join(dir, 'plugins')
      if (await scanPluginsInContainer(localPluginsDir, `${label}:plugins`, scannedPlugins, { filterNodeModules: false, wantedTargets })) {
        scannedDirs.add(localPluginsDir)
      }
      for (const name of await scanCordisConfigNames(dir, wantedTargets)) {
        registerPlugin({ name, version: '', description: '', path: '', source: `${label}:config`, skills: [] })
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
      if (await scanPluginsInContainer(dir, source, scannedPlugins, { filterNodeModules, wantedTargets })) {
        scannedDirs.add(dir)
      }
    }
    for (const item of scannedPlugins) registerPlugin(item)

    for (const name of await scanCordisConfigNames(this.dshHome, wantedTargets)) {
      registerPlugin({ name, version: '', description: '', path: '', source: 'dsh-config', skills: [] })
    }

    // 3. Collect skills from runtime, discovered plugins, and global user/DSH skill directories
    const skillMap = new Map()
    const addSkill = (name, source, skillPath = '') => {
      const key = normalizeToken(name)
      if (!key) return
      if (!skillMap.has(key)) skillMap.set(key, { name, source, path: skillPath })
    }
    for (const name of runtime.skills) addSkill(name, 'runtime')
    for (const plugin of pluginMap.values()) {
      for (const skill of plugin.skills) addSkill(skill, plugin.name, plugin.path)
    }
    const home = os.homedir()
    const globalSkillDirs = [
      [path.join(this.dshHome, 'skills'), 'dsh-global'],
      [path.join(home, '.dsh', 'skills'), 'user-dsh'],
      [path.join(home, '.agents', 'skills'), 'user-agents'],
      ...profileDirs.map(({ dir, label }) => [path.join(dir, 'skills'), `${label}:skills`]),
    ]
    for (const [dir, source] of globalSkillDirs) {
      if (existsSync(dir)) scannedDirs.add(dir)
      for (const item of await readSkillDirs(dir, source)) {
        addSkill(item.name, item.source, item.path)
      }
    }

    const snapshot = {
      probedAt: new Date().toISOString(),
      // A filesystem hit may belong to a disabled bundle or a different profile.
      callableSkills: runtime.hasCatalog ? runtime.skills : null,
      plugins: [...pluginMap.values()].sort((a, b) => a.name.localeCompare(b.name)),
      skills: [...skillMap.values()].sort((a, b) => a.name.localeCompare(b.name)),
      tools: [...new Set(runtime.tools)].sort(),
      scannedDirs: [...scannedDirs],
    }
    this.cache = snapshot
    this.cacheAt = Date.now()
    return snapshot
  }

  async discoverProjectLocalSkills(projectPath) {
    if (!projectPath) return []
    const found = []
    for (const [sub, source] of [['.dsh/skills', '.dsh/skills'], ['.agents/skills', '.agents/skills']]) {
      for (const item of await readSkillDirs(path.join(projectPath, sub), source)) {
        found.push(item)
      }
    }
    return found.sort((a, b) => a.name.localeCompare(b.name))
  }

  resolveSlots(env, projectId = null) {
    const globalSlots = this.getGlobalSlotConfigs()
    const overrides = projectId ? this.getProjectOverrides(projectId) : new Map()
    return globalSlots.map(globalSlot => {
      const override = overrides.get(globalSlot.id)
      const overrideMode = override?.mode ?? 'inherit'
      const effectivePlugin = override?.preferredPlugin || globalSlot.preferredPlugin
      const effectiveSkills = override?.preferredSkills?.length ? override.preferredSkills : globalSlot.preferredSkills
      const effectiveNote = override?.customNote ?? globalSlot.customNote ?? ''

      const detectedPlugin = effectivePlugin
        ? env.plugins.find(plugin => pluginMatchesTarget(plugin.name, effectivePlugin)) ?? null
        : null

      const matchedSkills = []
      const wantedSkills = new Set(effectiveSkills.map(normalizeToken))
      for (const skill of env.skills) {
        const norm = normalizeToken(skill.name)
        const fromPlugin = detectedPlugin && pluginMatchesTarget(skill.source, detectedPlugin.name)
        if (wantedSkills.has(norm) || [...wantedSkills].some(w => w.length >= 4 && norm.includes(w)) || (fromPlugin && (wantedSkills.size === 0 || [...wantedSkills].some(w => norm.includes(w))))) {
          matchedSkills.push(skill.name)
        }
      }
      if (detectedPlugin) {
        for (const skill of detectedPlugin.skills ?? []) {
          const norm = normalizeToken(skill)
          if (wantedSkills.size === 0 || wantedSkills.has(norm) || [...wantedSkills].some(w => norm.includes(w))) {
            matchedSkills.push(skill)
          }
        }
      }
      const uniqueMatchedSkills = [...new Set(matchedSkills)]
        .filter(name => !env.callableSkills || env.callableSkills.includes(name)).sort()

      const matchedTools = env.tools.filter(toolName => {
        const norm = normalizeToken(toolName)
        return (globalSlot.toolHints ?? []).some(hint => norm.includes(normalizeToken(hint)))
          || (effectivePlugin && norm.includes(unscopedName(effectivePlugin).replace(/-dsh$/i, '')))
      })

      const installed = uniqueMatchedSkills.length > 0 || matchedTools.length > 0 || (!env.callableSkills && Boolean(detectedPlugin))
      let activeMode = 'fallback'
      if (overrideMode === 'disabled' || (overrideMode === 'inherit' && !globalSlot.enabled)) {
        activeMode = 'disabled'
      } else if (overrideMode === 'fallback') {
        activeMode = 'fallback'
      } else if (installed) {
        activeMode = 'ecosystem'
      } else {
        activeMode = 'fallback'
      }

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
        customNote: effectiveNote,
        overrideMode,
        overridden: Boolean(override && overrideMode !== 'inherit'),
        installed,
        activeMode,
        detectedPlugin,
        matchedSkills: uniqueMatchedSkills,
        matchedTools,
        ecosystemInstruction: globalSlot.ecosystemInstruction,
        fallbackInstruction: globalSlot.fallbackInstruction,
      }
    })
  }

  async status({ refresh = false, project = null } = {}) {
    const env = await this.discoverEnvironment({ refresh })
    const slots = this.resolveSlots(env, project?.id ?? null)
    const projectSkills = project ? await this.discoverProjectLocalSkills(project.path) : []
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

  getResolvedSlot(project, slotId) {
    const env = this.cache ?? { plugins: [], skills: [], tools: [] }
    return this.resolveSlots(env, project?.id ?? null).find(slot => slot.id === slotId) ?? null
  }

  promptGuidanceForSession(project, { mode = 'requirement' } = {}) {
    const env = this.cache ?? { plugins: [], skills: [], tools: [] }
    const slots = this.resolveSlots(env, project?.id ?? null)
      .filter(slot => slot.applicableModes.includes(mode) && slot.activeMode !== 'disabled')
    if (!slots.length) return ''
    const lines = ['Plugin & skill routing policy: For matching tasks only, load the relevant skill by exact name if present in this session. Never treat a package name as a skill. If unavailable or incompatible with audit restrictions, use the fallback and say so.']
    for (const slot of slots) {
      if (slot.activeMode === 'ecosystem') {
        const extras = []
        if (slot.detectedPlugin?.name) extras.push(`plugin: ${slot.detectedPlugin.name}`)
        if (slot.matchedSkills.length) extras.push(`skills: ${slot.matchedSkills.join(', ')}`)
        if (slot.matchedTools.length) extras.push(`tools: ${slot.matchedTools.join(', ')}`)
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
