import { defineTool } from '@deepseek-ai/dsh-tools'

const required = { required: true }

function renderText(text) {
  return [{ type: 'text', text }]
}

function renderResultList(value) {
  const lines = []
  for (const result of value.results) {
    const parts = [`${result.repo} @ ${result.branch}: ${result.status}`]
    if (!result.ok) parts.push(result.message || 'failed')
    if (result.skipped) parts.push('skipped')
    if (result.files?.length) parts.push(`conflict files: ${result.files.join(', ')}`)
    if (result.stashRetained) parts.push(`backup stash ${result.stashOid} retained; backups accumulate, inspect and clean up manually when safe`)
    lines.push(parts.join(' — '))
  }
  if (lines.length === 0) lines.push('No repositories were selected.')
  return renderText(lines.join('\n'))
}

function projectForExec(service, exec) {
  exec.signal?.throwIfAborted()
  const agent = exec.agent
  if (!agent) throw new Error('this operation requires an Agent session')
  const project = service.projectForSession(agent.session)
  if (!project) throw new Error('this Agent is not in a project workspace managed by Project worktrees')
  if (project.deletion) throw new Error('project deletion is in progress; project tools are unavailable')
  if (service.updatingProjects?.has(project.id)) throw new Error('project selections are being updated; retry after editing finishes')
  return { agent, project }
}

export function buildTools(service) {
  const projectStatus = defineTool({
    name: 'project_worktrees_status',
    description: 'Inspect the current project, its selected repository branches, sync/conflict state, and any pending user confirmation.',
    parameters: {},
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          project: { type: 'string', ...required },
          repos: {
            type: 'array',
            ...required,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                repo: { type: 'string', ...required },
                branch: { type: 'string', ...required },
                path: { type: 'string', ...required },
                status: { type: 'string', ...required },
                files: { type: 'array', ...required, items: { type: 'string' } },
                pendingConfirmation: { type: 'boolean', ...required },
                dirty: { type: 'boolean', ...required },
                currentBranch: { oneOf: [{ type: 'string' }, { type: 'null' }], ...required },
                sharedWithProjects: { type: 'array', items: { type: 'string' }, ...required },
                trackedLineStats: { oneOf: [{ type: 'null' }, { type: 'object', additionalProperties: false, properties: {
                  added: { type: 'integer', ...required }, deleted: { type: 'integer', ...required }, binaryFiles: { type: 'integer', ...required },
                } }], ...required },
                changes: { type: 'array', ...required, items: { type: 'object', additionalProperties: false, properties: {
                  path: { type: 'string', ...required }, index: { type: 'string', ...required }, worktree: { type: 'string', ...required }, originalPath: { type: 'string' },
                } } },
                message: { type: 'string' },
              },
            },
          },
        },
      },
      render: (_args, value) => {
        const lines = [`Project: ${value.project}`]
        for (const repo of value.repos) {
          lines.push(`${repo.repo} @ ${repo.branch}: ${repo.status}${repo.dirty ? ' (dirty)' : ''}${repo.pendingConfirmation ? ' (awaiting user confirmation)' : ''}`)
          lines.push(`  path: ${repo.path}`)
          lines.push(`  actual branch: ${repo.currentBranch ?? '(detached or unavailable)'}`)
          if (repo.sharedWithProjects.length) lines.push(`  shared with projects: ${repo.sharedWithProjects.join(', ')}`)
          if (repo.trackedLineStats) lines.push(`  tracked changes vs HEAD: +${repo.trackedLineStats.added} -${repo.trackedLineStats.deleted}; binary files: ${repo.trackedLineStats.binaryFiles} (untracked files excluded)`)
          if (repo.files.length) lines.push(`  conflict files: ${repo.files.join(', ')}`)
          for (const change of repo.changes) lines.push(`  change ${change.index}${change.worktree}: ${JSON.stringify(change.path)}${change.originalPath ? ` (from ${JSON.stringify(change.originalPath)})` : ''}`)
          if (repo.message) lines.push(`  ${repo.message}`)
        }
        return renderText(lines.join('\n'))
      },
    },
    async execute(_args, exec) {
      const { project } = projectForExec(service, exec)
      const repos = []
      const projectView = service.projectView(project)
      for (const selection of project.selections) {
        const repo = service.getRepo(selection.repoId)
        const status = await service.worktreeStatus(selection.repoId, selection.branch, { signal: exec.signal })
        repos.push({
          repo: repo?.name ?? selection.repoId,
          branch: selection.branch,
          path: `repos/${selection.mountName ?? repo?.name ?? selection.repoId}`,
          status: status.status,
          files: status.files ?? [],
          pendingConfirmation: status.pendingConfirmation === true,
          dirty: status.dirty === true,
          currentBranch: status.currentBranch ?? null,
          sharedWithProjects: projectView.selections.find(item => item.repoId === selection.repoId && item.branch === selection.branch)?.sharedWithProjects ?? [],
          trackedLineStats: status.trackedLineStats ?? null,
          changes: status.changes ?? [],
          ...(status.lastError ? { message: status.lastError } : {}),
        })
      }
      return { project: project.name, repos }
    },
  })

  const sync = defineTool({
    name: 'project_worktrees_sync',
    description: 'Synchronize selected repository branches using fetch and rebase with automatic stash preservation. Call this only when the user explicitly requests synchronization. Remote failure is reported as an unsynced/skipped result.',
    parameters: {
      repo: { type: 'string', description: 'Repository name within the current project; omit both repo and branch to sync every selection.' },
      branch: { type: 'string', description: 'Selected branch; required when this repository has multiple selected branches. Requires repo.' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ok: { type: 'boolean', ...required },
          results: {
            type: 'array',
            ...required,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                repo: { type: 'string', ...required },
                branch: { type: 'string', ...required },
                ok: { type: 'boolean', ...required },
                status: { type: 'string', ...required },
                skipped: { type: 'boolean', ...required },
                files: { type: 'array', ...required, items: { type: 'string' } },
                message: { type: 'string' },
                stashOid: { type: 'string' },
                stashRetained: { type: 'boolean' },
              },
            },
          },
        },
      },
      render: (_args, value) => renderResultList(value),
    },
    async execute(args, exec) {
      const { project } = projectForExec(service, exec)
      if (args.branch !== undefined && !args.repo) throw new Error('repository name is required when branch is specified')
      const result = await service.syncProject(project.id, args.repo, { signal: exec.signal, branch: args.branch })
      return {
        ok: result.ok,
        results: result.results.map(item => ({
          repo: item.repo,
          branch: item.branch,
          ok: item.ok,
          status: item.status,
          skipped: item.skipped === true,
          files: item.files ?? [],
          ...(item.stashOid ? { stashOid: item.stashOid, stashRetained: item.stashRetained === true } : {}),
          ...(item.error ? { message: item.error } : {}),
        })),
      }
    },
  })

  const continueResolution = defineTool({
    name: 'project_worktrees_continue',
    description: 'Continue an interrupted sync after explicitly resolving and staging each reported conflict file. It verifies conflict markers and reports the next conflict or marks the sync as waiting for user confirmation.',
    parameters: {
      repo: { type: 'string', ...required, description: 'Repository name within the current project.' },
      branch: { type: 'string', description: 'Selected branch; required when this repository has multiple selected branches.' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ok: { type: 'boolean', ...required },
          repo: { type: 'string', ...required },
          branch: { type: 'string', ...required },
          status: { type: 'string', ...required },
          files: { type: 'array', ...required, items: { type: 'string' } },
          pendingConfirmation: { type: 'boolean', ...required },
          message: { type: 'string' },
          stashOid: { type: 'string' },
          stashRetained: { type: 'boolean' },
        },
      },
      render: (_args, value) => {
        const lines = [`${value.repo} @ ${value.branch}: ${value.status}`]
        if (value.files.length) lines.push(`Conflict files: ${value.files.join(', ')}`)
        if (value.stashRetained) lines.push(`Backup stash ${value.stashOid} retained; backups accumulate, inspect and clean up manually when safe.`)
        if (value.pendingConfirmation) {
          lines.push('Resolution is complete. Tell the user how each conflict was resolved and what impact it has. The user must confirm in the Project worktrees page before pushing.')
        }
        if (value.message) lines.push(value.message)
        return renderText(lines.join('\n'))
      },
    },
    async execute(args, exec) {
      const { project } = projectForExec(service, exec)
      const { selection, repo } = service.selectionForRepo(project, args.repo, args.branch)
      const result = await service.continueWorktree(repo.id, selection.branch, { signal: exec.signal })
      return {
        ok: result.ok,
        repo: result.repo,
        branch: result.branch,
        status: result.status,
        files: result.files ?? [],
        pendingConfirmation: result.pendingConfirmation === true,
        ...(result.stashOid ? { stashOid: result.stashOid, stashRetained: result.stashRetained === true } : {}),
        ...(result.error ? { message: result.error } : {}),
      }
    },
  })

  const commit = defineTool({
    name: 'project_worktrees_commit',
    description: 'Commit all current changes in one selected repository worktree through the plugin. First inspect project_worktrees_status changes and tell the user the full scope. Do not use git commit through shell.',
    parameters: {
      repo: { type: 'string', ...required, description: 'Repository name within the current project.' },
      branch: { type: 'string', description: 'Selected branch; required when this repository has multiple selected branches.' },
      message: { type: 'string', ...required, description: 'Commit message.' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ok: { type: 'boolean', ...required },
          repo: { type: 'string', ...required },
          branch: { type: 'string', ...required },
          status: { type: 'string', ...required },
          oid: { type: 'string' },
        },
      },
      render: (_args, value) => renderText(`${value.repo} @ ${value.branch}: committed${value.oid ? ` ${value.oid}` : ''}; sync status: ${value.status}`),
    },
    async execute(args, exec) {
      const { project } = projectForExec(service, exec)
      const { selection, repo } = service.selectionForRepo(project, args.repo, args.branch)
      const result = await service.commitWorktree(repo.id, selection.branch, args.message, { signal: exec.signal })
      return {
        ok: result.ok,
        repo: result.repo,
        branch: result.branch,
        status: result.status,
        ...(result.oid ? { oid: result.oid } : {}),
      }
    },
  })

  const push = defineTool({
    name: 'project_worktrees_push',
    description: 'Push one selected repository worktree branch. Requires a successful manual sync, no pending user confirmation, and the remote branch not having advanced since that sync. Never force-pushes.',
    parameters: {
      repo: { type: 'string', ...required, description: 'Repository name within the current project.' },
      branch: { type: 'string', description: 'Selected branch; required when this repository has multiple selected branches.' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ok: { type: 'boolean', ...required },
          repo: { type: 'string', ...required },
          branch: { type: 'string', ...required },
          status: { type: 'string', ...required },
          message: { type: 'string', ...required },
        },
      },
      render: (_args, value) => renderText(`${value.repo} @ ${value.branch}: ${value.ok ? 'pushed' : value.message}`),
    },
    async execute(args, exec) {
      const { project } = projectForExec(service, exec)
      const { selection, repo } = service.selectionForRepo(project, args.repo, args.branch)
      const result = await service.pushWorktree(repo.id, selection.branch, { signal: exec.signal })
      return {
        ok: result.ok,
        repo: result.repo,
        branch: result.branch,
        status: result.status,
        message: result.message,
      }
    },
  })

  return [projectStatus, sync, continueResolution, commit, push]
}

export function buildDocumentCheckTool(service, requirements) {
  return defineTool({
    name: 'project_worktrees_check_documents',
    description: 'Check the current linked requirement’s AC → design → test case tables after writing or during review. Read-only; does not run tests or confirm acceptance.',
    parameters: {},
    output: {
      schema: {
        type: 'object', additionalProperties: false,
        properties: {
          criteria: { type: 'integer', ...required },
          designed: { type: 'integer', ...required },
          tested: { type: 'integer', ...required },
          unassessed: { type: 'array', items: { type: 'string' }, ...required },
          issues: { type: 'array', items: { type: 'string' }, ...required },
        },
      },
      render: (_args, value) => renderText([
        value.criteria === 0 ? '未识别到有效验收编号，无法自动判断覆盖，请人工核对。' : [
          `识别到 ${value.criteria} 条验收标准`,
          value.unassessed.includes('design') ? '设计关联无法自动判断，请人工核对' : `${value.designed} 条有设计关联`,
          value.unassessed.includes('test-cases') ? '用例关联无法自动判断，请人工核对' : `${value.tested} 条有用例关联`,
        ].join('；') + '。',
        '仅检查表格结构，不代表测试或验收通过。',
        ...value.issues.map(issue => `- ${issue}`),
      ].join('\n')),
    },
    async execute(_args, exec) {
      const { project, agent } = projectForExec(service, exec)
      return requirements.checkSessionDocuments(project, agent.session, exec.signal)
    },
  })
}

export function installTools(ctx, service, requirements) {
  const check = buildDocumentCheckTool(service, requirements)
  ctx.effect(() => ctx.tools.register(check, {
    when: ({ agent }) => Boolean(requirements.boundRequirement(service.projectForSession(agent.session), agent.session)),
  }), `project-worktrees: tool ${check.name}`)
  for (const tool of buildTools(service)) {
    ctx.effect(() => ctx.tools.register(tool, {
      when: context => service.projectForSession(context.agent.session) !== null,
    }), `project-worktrees: tool ${tool.name}`)
  }
}
