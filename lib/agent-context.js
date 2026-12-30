import { existsSync } from 'node:fs'
import path from 'node:path'

function projectForAgent(service, agent) {
  return agent ? service.projectForSession(agent.session) : null
}

function rulesForProject(project) {
  return `You are working in the DSH project "${project.name}". Repository code is exposed through symlinks under \`repos/<mount-name>\`; use the exact paths listed in the project context. When a repository has multiple selected branches, specify both repo and branch in project_worktrees_* tools.

Project rules:
- File tools are logically restricted to this project and its selected worktree branches. Do not read or modify another project.
- Git writes (commit, rebase, sync, push) must use the project_worktrees_* tools. Do not run git commit, git rebase, or git push through shell; the shared Git metadata is outside the session sandbox.
- Before committing, inspect project_worktrees_status and tell the user the complete change scope; commit includes all staged, unstaged and untracked changes in the selected worktree.
- Synchronization is user-triggered. Do not synchronize or push unless the user explicitly asks.
- A push is allowed only after a successful manual sync. If the plugin reports that the remote advanced since the last sync, tell the user to synchronize again.
- When a sync reports conflicts, resolve and explicitly stage each listed file (including deletions), then call project_worktrees_continue. Report in chat exactly how each conflict was resolved and what impact it has. A user must confirm the resolution in the Project worktrees page before pushing; never claim that the user confirmed it yourself.`
}

function contextForProject(service, project) {
  const view = service.projectView(project)
  const lines = [`Project: ${view.name}`, `Project directory: ${view.path}`, 'Selected repositories:']
  for (const selection of view.selections) {
    const shared = selection.sharedWithProjects?.length ? `; shared with: ${selection.sharedWithProjects.join(', ')}` : ''
    lines.push(`- ${selection.repoName}: branch ${selection.branch}; path repos/${selection.mountName ?? selection.repoName}; status ${selection.status}${shared}`)
    if (selection.pendingConfirmation) lines.push('  A resolved conflict is waiting for user confirmation in the Project worktrees page.')
    if (selection.operation?.files?.length) lines.push(`  Conflict files: ${selection.operation.files.join(', ')}`)
    if (selection.status === 'conflict' && !selection.operation?.files?.length) lines.push('  Resolve the Git conflict before continuing.')
    if (selection.lastError) lines.push(`  Last error: ${selection.lastError}`)
  }
  lines.push('Use project_worktrees_status for current details. Worktree branches are shared by projects that select the same branch; file and uncommitted changes are shared there.')
  return lines.join('\n')
}

export function buildPromptPreview(service, ecosystem, project, { mode = 'requirement', requirements = null } = {}) {
  const baseRules = rulesForProject(project)
  const reqRules = (mode === 'requirement' || mode === 'audit') && requirements?.buildSessionRules
    ? requirements.buildSessionRules(project, { mode, requirementId: 'REQ-xxx' })
    : ''
  const rules = [baseRules, reqRules].filter(Boolean).join('\n\n')
  const projectCtx = contextForProject(service, project)
  const routing = ecosystem ? ecosystem.promptGuidanceForSession(project, { mode }) : ''
  return {
    mode,
    rules,
    projectContext: projectCtx,
    skillRouting: routing,
    combined: [rules, projectCtx, routing].filter(Boolean).join('\n\n'),
  }
}

export function projectRuntimeStatus(ctx, service, projectId) {
  const project = service.getProject(projectId)
  if (!project) throw new Error('project not found')
  const agents = ctx?.agents?.list?.() ?? []
  const sessions = []
  let runningAgents = 0
  let activeJobs = 0
  let activeTerminals = 0
  for (const agent of agents) {
    if (service.projectForSession(agent.session)?.id !== projectId) continue
    const jobs = ctx.get?.('jobs')?.list(agent.id) ?? []
    const runningJobs = jobs.filter(job => job.status === 'running' || job.status === 'stopping').length
    const terminals = ctx.get?.('terminals')?.list(agent) ?? []
    const runningTerminals = terminals.filter(terminal => terminal.status?.kind === 'running').length
    const isRunning = agent.status === 'running'
    if (isRunning) runningAgents++
    activeJobs += runningJobs
    activeTerminals += runningTerminals
    sessions.push({
      agentId: agent.id ?? null,
      sessionId: agent.session?.id ?? agent.session?.header?.id ?? null,
      status: agent.status ?? 'idle',
      runningJobs,
      runningTerminals,
    })
  }
  return {
    projectId,
    busy: runningAgents > 0 || activeJobs > 0 || activeTerminals > 0,
    runningAgents,
    activeJobs,
    activeTerminals,
    sessions,
  }
}

export function installAgentPrompt(ctx, service, requirements, ecosystem = null) {
  ctx.effect(() => {
    const disposeSection = ctx.systemPrompt.section({
      name: 'project-worktrees:rules',
      order: ctx.systemPrompt.getSectionOrder('TOOLS_SDK') + 100,
      interpolate: false,
      text: context => {
        const agent = context.agent
        if (!agent) return ''
        const project = projectForAgent(service, agent)
        if (!project) return ''
        const reqRules = requirements?.rulesForSession?.(project, agent.session)
        return [rulesForProject(project), reqRules].filter(Boolean).join('\n\n')
      },
    })
    const disposeContext = ctx.systemPrompt.context({
      name: 'project-worktrees:project',
      order: ctx.systemPrompt.getContextOrder('WORKING_DIRECTORY') + 1,
      interpolate: false,
      required: true,
      text: context => {
        const agent = context.agent
        if (!agent) return ''
        const project = projectForAgent(service, agent)
        if (!project) return ''
        const requirement = requirements?.contextForSession(project, agent.session)
        const extraRouting = !requirement && ecosystem
          ? ecosystem.promptGuidanceForSession(project, { mode: 'temporary' })
          : ''
        return [contextForProject(service, project), requirement, extraRouting].filter(Boolean).join('\n\n')
      },
    })
    return () => {
      disposeSection()
      disposeContext()
    }
  }, 'project-worktrees: agent prompt')
}

export function installAgentGrants(ctx, service) {
  const seen = new WeakSet()
  const grants = new Map()
  const active = new Set()
  ctx.effect(() => () => {
    for (const cleanup of [...active]) cleanup()
  }, 'project-worktrees: revoke runtime grants on unload')

  const grant = agent => {
    if (!agent || seen.has(agent)) return
    seen.add(agent)
    const project = projectForAgent(service, agent)
    if (!project) return
    if (service.updatingProjects?.has(project.id)) throw new Error('project selections are being updated; retry opening the session after editing finishes')
    const entry = { agent, projectId: project.id, disposers: [] }
    grants.set(agent, entry)
    const disposers = entry.disposers
    for (const root of service.allowedRootsForProject(project)) {
      if (!existsSync(root)) continue
      try {
        disposers.push(ctx.sandboxPolicy.registerWritableRoot(agent.session, root))
      } catch {
        // A missing or invalid root must not prevent the Agent from starting.
      }
    }
    const cleanup = () => {
      if (!active.delete(cleanup)) return
      grants.delete(agent)
      for (const dispose of entry.disposers.splice(0)) dispose()
    }
    active.add(cleanup)
    agent.ctx.effect(() => cleanup, 'project-worktrees: session writable roots')
  }

  const before = service.beforeProjectUpdate
  const after = service.afterProjectUpdate
  const withUpdate = service.withProjectUpdate
  service.withProjectUpdate = (projectId, task) => {
    const agents = ctx.agents.list().filter(agent => service.projectForSession(agent.session)?.id === projectId)
    const enter = index => index === agents.length ? task() : agents[index].runMaintenance(() => enter(index + 1))
    return withUpdate ? withUpdate(projectId, () => enter(0)) : enter(0)
  }
  service.beforeProjectUpdate = project => {
    before?.(project)
    for (const agent of ctx.agents.list()) {
      if (service.projectForSession(agent.session)?.id !== project.id) continue
      if (typeof agent.session.header?.cwd === 'string' && path.resolve(agent.session.header.cwd) !== path.resolve(project.path)) {
        throw new Error('a project session was created inside a repository subdirectory; close that session before editing project selections')
      }
      if (agent.status === 'running') {
        throw new Error('project has a running Agent; stop all project tasks before editing repository selections')
      }
      const jobs = ctx.get?.('jobs')?.list(agent.id) ?? []
      const terminals = ctx.get?.('terminals')?.list(agent) ?? []
      const terminalActivity = ctx.get?.('terminals')?.hasOwnerActivity?.(agent) ?? terminals.some(terminal => terminal.status.kind === 'running')
      if (jobs.some(job => job.status === 'running' || job.status === 'stopping') || terminalActivity) {
        throw new Error('project has active background jobs or terminals; stop them before editing repository selections')
      }
    }
  }
  service.afterProjectUpdate = async project => {
    await after?.(project)
    for (const entry of grants.values()) {
      if (entry.projectId !== project.id) continue
      for (const dispose of entry.disposers.splice(0)) dispose()
      for (const root of service.allowedRootsForProject(project)) {
        if (!existsSync(root)) throw new Error(`project writable root is missing: ${root}`)
        entry.disposers.push(ctx.sandboxPolicy.registerWritableRoot(entry.agent.session, root))
      }
      if (ctx.workingDirectory?.set) await ctx.workingDirectory.set(entry.agent, project.path)
    }
  }
  ctx.effect(() => () => {
    service.beforeProjectUpdate = before
    service.afterProjectUpdate = after
    service.withProjectUpdate = withUpdate
  }, 'project-worktrees: project edit hooks')
  for (const agent of ctx.agents.list()) grant(agent)
  ctx.on('agent/created', ({ agent }) => grant(agent))
}
