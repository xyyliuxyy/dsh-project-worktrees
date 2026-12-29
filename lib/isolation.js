import path from 'node:path'
import { realpathSync } from 'node:fs'

import { parsePatch } from '@deepseek-ai/dsh-fs-patch'
import { isPathInside } from './git.js'

const FILE_PATH_ARGUMENTS = {
  read: 'file_path',
  read_image: 'file_path',
  write: 'file_path',
  edit: 'file_path',
  str_replace_editor: 'path',
  lsp: 'file_path',
}

const FILE_PATH_TOOLS = new Set(Object.keys(FILE_PATH_ARGUMENTS))
const INPUT_PATH_TOOLS = new Set(['office_render', 'office_convert', 'office_recalculate'])
const SEARCH_TOOLS = new Set(['glob', 'grep'])

function pathsForCall(name, args) {
  if (FILE_PATH_TOOLS.has(name)) {
    const value = args?.[FILE_PATH_ARGUMENTS[name]]
    return typeof value === 'string' && value ? [value] : []
  }
  if (INPUT_PATH_TOOLS.has(name)) {
    const value = args?.input
    return typeof value === 'string' && value ? [value] : []
  }
  if (SEARCH_TOOLS.has(name)) {
    const value = args?.path
    return typeof value === 'string' && value ? [value] : ['.']
  }
  if (name === 'apply_patch') {
    if (typeof args?.input !== 'string') return []
    try {
      return parsePatch(args.input).flatMap(operation => [operation.path, operation.moveTo].filter(Boolean))
    } catch {
      return []
    }
  }
  if (name === 'working_directory') {
    return typeof args?.cd === 'string' && args.cd ? [args.cd] : []
  }
  return null
}

// Resolve existing ancestors too, so writes to new files cannot escape via a
// symlinked parent. This remains a logical guard, not an OS security boundary.
function physicalPath(target) {
  const suffix = []
  let current = path.resolve(target)
  for (;;) {
    try {
      return path.resolve(realpathSync(current), ...suffix)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      const parent = path.dirname(current)
      if (parent === current) throw error
      suffix.unshift(path.basename(current))
      current = parent
    }
  }
}

function deny(rawPath) {
  return {
    reason: `path is outside this project and its selected worktree branches: ${rawPath}`,
    info: { name: 'ProjectPathDenied', code: 'PROJECT_PATH_DENIED' },
  }
}

const AUDIT_READ_TOOLS = new Set(['read', 'read_image', 'glob', 'grep', 'project_worktrees_status', 'project_worktrees_check_documents', 'skill', 'load_skill', 'read_skill'])
const AUDIT_DOC_WRITE_TOOLS = new Set(['write', 'edit', 'str_replace_editor', 'apply_patch'])

export function installPathGuard(ctx, service, requirements) {
  return ctx.effect(() => ctx.tools.guard(exec => {
    const agent = exec.agent
    if (agent === undefined) return undefined
    const isAudit = Boolean(requirements?.isAuditSession?.(agent.session))
    const project = service.projectForSession(agent.session)

    if (project?.deletion) {
      return { reason: 'project deletion is incomplete; retry deletion before using its session', info: { name: 'ProjectDeletionInProgress', code: 'PROJECT_DELETION_IN_PROGRESS' } }
    }

    if (isAudit) {
      if (!AUDIT_READ_TOOLS.has(exec.name) && !AUDIT_DOC_WRITE_TOOLS.has(exec.name)) {
        return {
          reason: 'doc-code check sessions only allow read-only inspection and syncing documents inside the current requirement directory (no code edits, Git writes, or test execution)',
          info: { name: 'RequirementAuditReadOnly', code: 'REQUIREMENT_AUDIT_READ_ONLY' },
        }
      }
      if (AUDIT_DOC_WRITE_TOOLS.has(exec.name)) {
        const docRoot = project && requirements?.auditDocumentRoot?.(project, agent.session)
        if (!docRoot) {
          return {
            reason: 'doc-code check session has no writable requirement document root',
            info: { name: 'RequirementAuditReadOnly', code: 'REQUIREMENT_AUDIT_READ_ONLY' },
          }
        }
        const writePaths = pathsForCall(exec.name, exec.arguments)
        const currentDir = ctx.workingDirectory?.get(agent.session) ?? agent.session.header?.cwd
        if (!Array.isArray(writePaths) || writePaths.length === 0 || typeof currentDir !== 'string' || !currentDir) {
          return {
            reason: 'could not determine target document path during doc-code check',
            info: { name: 'RequirementAuditCodeReadOnly', code: 'REQUIREMENT_AUDIT_CODE_READ_ONLY' },
          }
        }
        try {
          const physicalDocRoot = physicalPath(docRoot)
          for (const rawPath of writePaths) {
            const resolved = physicalPath(path.resolve(currentDir, rawPath))
            if (!isPathInside(physicalDocRoot, resolved)) {
              return {
                reason: `doc-code check sessions cannot modify business code or files outside the current requirement directory: ${rawPath}`,
                info: { name: 'RequirementAuditCodeReadOnly', code: 'REQUIREMENT_AUDIT_CODE_READ_ONLY' },
              }
            }
          }
        } catch (error) {
          return {
            reason: `could not validate requirement document path: ${error instanceof Error ? error.message : String(error)}`,
            info: { name: 'RequirementAuditCodeReadOnly', code: 'REQUIREMENT_AUDIT_CODE_READ_ONLY' },
          }
        }
      }
    }

    if (project === undefined || project === null) return undefined
    if (service.updatingProjects?.has(project.id)) {
      return { reason: 'project repository selections are being updated; retry after editing finishes', info: { name: 'ProjectUpdateInProgress', code: 'PROJECT_UPDATE_IN_PROGRESS' } }
    }
    const args = exec.arguments
    const paths = pathsForCall(exec.name, args)
    if (paths === null) return undefined
    if (paths.length === 0) return undefined
    const allowedRoots = service.allowedRootsForProject(project)
    const currentDirectory = ctx.workingDirectory?.get(agent.session) ?? agent.session.header.cwd
    if (typeof currentDirectory !== 'string' || !currentDirectory) return undefined
    try {
      const physicalRoots = allowedRoots.map(physicalPath)
      for (const rawPath of paths) {
        const resolved = physicalPath(path.resolve(currentDirectory, rawPath))
        if (!physicalRoots.some(root => isPathInside(root, resolved))) return deny(rawPath)
      }
    } catch (error) {
      return {
        reason: `could not validate project path: ${error instanceof Error ? error.message : String(error)}`,
        info: { name: 'ProjectPathDenied', code: 'PROJECT_PATH_DENIED' },
      }
    }
    return undefined
  }), 'project-worktrees: project path guard')
}
