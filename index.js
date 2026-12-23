import os from 'node:os'
import path from 'node:path'

import { installAgentGrants, installAgentPrompt } from './lib/agent-context.js'
import { installDocumentSkills } from './lib/document-skills.js'
import { EcosystemService, openEcosystemStore } from './lib/ecosystem.js'
import { installHttp } from './lib/http.js'
import { installPathGuard } from './lib/isolation.js'
import { openRequirementsStore, RequirementsService } from './lib/requirements.js'
import { ProjectWorktreesService } from './lib/service.js'
import { openStore } from './lib/state.js'
import { installTools } from './lib/tools.js'

export const inject = [
  'storageDomain',
  'workspaceRegistry',
  'connection',
  'tools',
  'sandboxPolicy',
  'agents',
  'workingDirectory',
  'systemPrompt',
  'sessionController',
  'sessionQuery',
]

function projectsRootFrom(config) {
  const configured = typeof config?.projectsRoot === 'string' ? config.projectsRoot.trim() : ''
  if (configured) {
    if (!path.isAbsolute(configured)) throw new Error('Project worktrees: projectsRoot must be an absolute path')
    return path.resolve(configured)
  }
  const dshHome = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(path.resolve(dshHome), 'projects')
}

export async function apply(ctx, config) {
  installDocumentSkills(ctx)
  const store = await openStore(ctx)
  ctx.effect(() => () => store.close(), 'project-worktrees: store')
  const service = new ProjectWorktreesService({
    ctx,
    store,
    projectsRoot: projectsRootFrom(config),
  })
  const ecosystemStore = await openEcosystemStore(ctx)
  ctx.effect(() => () => ecosystemStore.close(), 'project-worktrees: ecosystem store')
  const ecosystem = new EcosystemService({ ctx, store: ecosystemStore })
  // Non-blocking warm-up so the first session prompt already sees installed DSH plugins.
  void ecosystem.discoverEnvironment({ refresh: true }).catch(() => {})

  const requirementsStore = await openRequirementsStore(ctx)
  ctx.effect(() => () => requirementsStore.close(), 'project-worktrees: requirements store')
  const requirements = new RequirementsService({
    projects: service,
    store: requirementsStore,
    controller: ctx.sessionController,
    query: ctx.sessionQuery,
    ecosystem,
  })

  installHttp(ctx, service, requirements, ecosystem)
  installAgentPrompt(ctx, service, requirements, ecosystem)
  installPathGuard(ctx, service, requirements)
  installTools(ctx, service, requirements)
  installAgentGrants(ctx, service)
}
