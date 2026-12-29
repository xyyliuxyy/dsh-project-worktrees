import { z } from 'zod'
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'

const isoDate = z.string()

export const repoRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  path: z.string(),
  worktreeRoot: z.string(),
  remote: z.string().nullable(),
  createdAt: isoDate,
  updatedAt: isoDate,
})

export const projectSelectionSchema = z.object({
  repoId: z.string(),
  branch: z.string(),
  // Optional for existing records, whose mount remains the repository name.
  mountName: z.string().optional(),
})

export const projectRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  path: z.string(),
  directoryId: z.string().optional(),
  workspaceId: z.string().nullable(),
  selections: z.array(projectSelectionSchema),
  deletion: z.object({ stage: z.enum(['workspace', 'directory', 'metadata']), error: z.string().optional() }).optional(),
  createdAt: isoDate,
  updatedAt: isoDate,
})

export const worktreeOperationSchema = z.object({
  kind: z.enum(['rebase', 'stash']),
  stashOid: z.string().nullable(),
  remoteOid: z.string().nullable().optional(),
  startedAt: isoDate,
  files: z.array(z.string()),
  message: z.string().optional(),
  phase: z.string().optional(),
  stashMessage: z.string().optional(),
})

export const worktreeRecordSchema = z.object({
  key: z.string(),
  repoId: z.string(),
  branch: z.string(),
  path: z.string(),
  status: z.enum(['unsynced', 'synced', 'conflict', 'pending_confirmation']),
  operation: worktreeOperationSchema.nullable(),
  syncedRemoteOid: z.string().nullable(),
  lastSyncAt: isoDate.nullable(),
  lastError: z.string().nullable(),
  lastPushAt: isoDate.nullable(),
  pendingConfirmation: z.boolean(),
  createdAt: isoDate,
  updatedAt: isoDate,
})

export const projectWorktreesDomain = defineDomain({
  name: 'project_worktrees',
  version: 1,
  tables: {
    repos: domainTable(repoRecordSchema),
    projects: domainTable(projectRecordSchema),
    worktrees: domainTable(worktreeRecordSchema),
  },
})

export function worktreeKey(repoId, branch) {
  // Git branch names cannot contain ':', so it is a safe separator.
  return `${repoId}:${branch}`
}

export function worktreeRecordKey(record) {
  return worktreeKey(record.repoId, record.branch)
}

/**
 * Open the plugin's durable data. Writes are durable before their promise
 * resolves; records are returned as immutable snapshots from the table API.
 */
export async function openStore(ctx) {
  const domain = await ctx.storageDomain.open(projectWorktreesDomain)
  const repos = domain.table('repos')
  const projects = domain.table('projects')
  const worktrees = domain.table('worktrees')

  return {
    domain,
    repos,
    projects,
    worktrees,
    listRepos() {
      return [...repos.entries()].map(([, record]) => record).sort((a, b) => a.name.localeCompare(b.name))
    },
    listProjects() {
      return [...projects.entries()].map(([, record]) => record).sort((a, b) => a.name.localeCompare(b.name))
    },
    listWorktrees() {
      return [...worktrees.entries()].map(([, record]) => record)
    },
    async close() {
      await domain.close()
    },
  }
}
