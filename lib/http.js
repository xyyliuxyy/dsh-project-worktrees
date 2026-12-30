import { buildPromptPreview, projectRuntimeStatus } from './agent-context.js'

function json(value, status = 200) {
  return Response.json(value, {
    status,
    headers: { 'cache-control': 'no-store' },
  })
}

function failure(error) {
  return json({ ok: false, error: { message: error instanceof Error ? error.message : String(error) } }, 400)
}

async function readBody(request) {
  let body
  try {
    body = await request.json()
  } catch {
    throw new Error('request body must be valid JSON')
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new Error('request body must be a JSON object')
  }
  return body
}

async function dispatch(ctx, service, requirements, ecosystem, body, signal) {
  if (body.action !== 'state' && body.action !== 'deleteProject' && typeof body.projectId === 'string' && service.getProject(body.projectId)?.deletion) {
    throw new Error('project deletion is incomplete; retry deletion before other operations')
  }
  switch (body.action) {
    case 'state': {
      const state = service.stateView()
      if (requirements?.listRequirements) {
        state.projects = state.projects.map(project => {
          let requirementCount = 0
          try { requirementCount = requirements.listRequirements(project.id).length } catch {}
          let runtime = null
          try { runtime = ctx?.agents ? projectRuntimeStatus(ctx, service, project.id) : null } catch {}
          return {
            ...project,
            requirementCount,
            runningSessionCount: runtime ? runtime.runningAgents : 0,
            activeJobCount: runtime ? runtime.activeJobs + runtime.activeTerminals : 0,
          }
        })
      }
      return state
    }
    case 'addRepo':
      return service.registerRepo({
        name: body.name,
        path: body.path,
        worktreeRoot: body.worktreeRoot,
        remote: body.remote,
      })
    case 'removeRepo':
      return service.removeRepo(body.repoId)
    case 'repoWorktrees':
      return service.repoWorktrees(body.repoId ?? null, { signal, summary: body.summary === true, branches: body.branches })
    case 'pruneWorktree':
      return service.pruneWorktree(body.repoId, body.branch, { signal })
    case 'branches':
      return service.listBranches(body.repoId, { refresh: body.refresh === true })
    case 'planProjectMounts':
      return service.planProjectMounts(body.selections, body.projectId ?? null)
    case 'createProject':
      return service.createProject({ name: body.name, selections: body.selections })
    case 'updateProject':
      return service.updateProject(body.projectId, { selections: body.selections, expectedUpdatedAt: body.expectedUpdatedAt })
    case 'deleteProject':
      return service.deleteProject(body.projectId, {
        signal,
        beforeDelete: project => requirements?.waitForProjectOperations?.(project.id),
        onDeleted: async project => {
          await requirements?.removeProjectData?.(project.id)
          await ecosystem?.removeProjectOverrides?.(project.id)
        },
      })
    case 'syncProject':
      return service.syncProject(body.projectId, body.repo, { branch: body.branch })
    case 'confirmWorktree':
      return service.confirmWorktree(body.repoId, body.branch)
    case 'acknowledgeInterruptedSync':
      return service.acknowledgeInterruptedSync(body.repoId, body.branch, {
        dataRestored: body.dataRestored,
        preserveStashes: body.preserveStashes,
        expectedStartedAt: body.expectedStartedAt,
        signal,
      })
    case 'sessionRequirement': {
      if (typeof body.sessionId !== 'string') return null
      const binding = requirements.store.bindings.get(body.sessionId)
      if (!binding) return null
      const project = service.getProject(binding.projectId)
      if (project?.deletion || service.updatingProjects?.has(binding.projectId)) throw new Error('project is unavailable during deletion or update')
      const req = requirements.boundRequirement(project, { id: body.sessionId })
      return req ? { projectId: project.id, requirementId: req.id, title: req.title } : null
    }
    case 'listRequirements':
      return requirements.listRequirements(body.projectId)
    case 'createRequirement':
      return requirements.createRequirement(body.projectId, body.title, { focusSelections: body.focusSelections })
    case 'requirementDetail':
      return requirements.requirementDetail(body.projectId, body.requirementId, signal)
    case 'migrateRequirement':
      return requirements.migrateRequirement(body.projectId, body.requirementId)
    case 'requirementArtifact':
      return requirements.requirementArtifact(body.projectId, body.requirementId, body)
    case 'addRequirementArtifactReference':
      return requirements.addRequirementArtifactReference(body.projectId, body.requirementId, body)
    case 'removeRequirementArtifactReference':
      return requirements.removeRequirementArtifactReference(body.projectId, body.requirementId, body.referenceId)
    case 'startRequirementSession':
      return requirements.startRequirementSession(body.projectId, body.requirementId)
    case 'startTemporarySession':
      return requirements.startTemporarySession(body.projectId)
    case 'listTemporarySessions':
      return requirements.listTemporarySessions(body.projectId, signal)
    case 'listAllSessions':
      return requirements.listAllSessions(body.projectId, signal)
    case 'startRequirementAudit':
      return requirements.startRequirementAudit(body.projectId, body.requirementId)
    case 'requirementAuditReport':
      return requirements.requirementAuditReport(body.projectId, body.requirementId, body.sessionId)
    case 'projectAgentsMd':
      if (body.mode === 'write') return service.writeProjectAgentsMd(body.projectId, body.content)
      return service.readProjectAgentsMd(body.projectId)
    case 'projectRuntimeStatus':
      return projectRuntimeStatus(ctx, service, body.projectId)
    case 'ecosystemStatus': {
      if (!ecosystem) throw new Error('ecosystem routing is unavailable')
      const project = body.projectId ? service.getProject(body.projectId) : null
      if (body.projectId && !project) throw new Error('project not found')
      return ecosystem.status({ refresh: body.refresh === true, project })
    }
    case 'updateSkillRouting':
      if (!ecosystem) throw new Error('ecosystem routing is unavailable')
      await ecosystem.updateGlobalConfig({ slots: body.slots })
      return ecosystem.status({ refresh: false })
    case 'updateProjectSkillOverrides': {
      if (!ecosystem) throw new Error('ecosystem routing is unavailable')
      const project = service.getProject(body.projectId)
      if (!project) throw new Error('project not found')
      await ecosystem.updateProjectOverrides(project.id, { slots: body.slots }, project.path)
      return ecosystem.status({ refresh: false, project })
    }
    case 'promptPreview': {
      const project = service.getProject(body.projectId)
      if (!project) throw new Error('project not found')
      if (ecosystem) await ecosystem.discoverEnvironment({ refresh: false })
      return buildPromptPreview(service, ecosystem, project, { mode: body.mode || 'requirement', requirements })
    }
    default:
      throw new Error(`unknown action: ${String(body.action)}`)
  }
}

export function installHttp(ctx, service, requirements, ecosystem = null) {
  return ctx.effect(() => ctx.connection.fetch.register({
    path: '/api/project-worktrees',
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async request => {
      try {
        const body = await readBody(request)
        const value = await dispatch(ctx, service, requirements, ecosystem, body, request.signal)
        return json({ ok: true, value })
      } catch (error) {
        return failure(error)
      }
    },
  }), 'project-worktrees: host HTTP route')
}
