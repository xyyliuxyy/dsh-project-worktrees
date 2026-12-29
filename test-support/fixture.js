import { execFile } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { randomUUID } from 'node:crypto'
import { ProjectWorktreesService } from '../lib/service.js'
import { projectWorktreesDomain, openStore, worktreeKey } from '../lib/state.js'

const exec = promisify(execFile)

export function memoryTable() {
  const data = new Map()
  return {
    get: key => data.get(key),
    entries: () => data.entries(),
    async put(key, value) { data.set(key, structuredClone(value)) },
    async delete(key) { return data.delete(key) },
  }
}

// Every remote, clone and worktree lives under the test's private directory.
export async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'project-worktrees-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_ALLOW_PROTOCOL: 'file' }
  for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_OBJECT_DIRECTORY']) delete env[name]
  const git = async (cwd, ...args) => (await exec('git', args, { cwd, env })).stdout
  const projectsRoot = path.join(root, 'projects')
  const worktreeRoot = path.join(root, 'branches')
  const repoPath = path.join(root, 'demo.git')
  const origin = path.join(root, 'origin')
  await git(root, 'init', origin)
  await git(origin, 'symbolic-ref', 'HEAD', 'refs/heads/main')
  const identity = async cwd => {
    await git(cwd, 'config', 'user.name', 'Fixture')
    await git(cwd, 'config', 'user.email', 'fixture@example.invalid')
    await git(cwd, 'config', 'commit.gpgsign', 'false')
  }
  await identity(origin)
  await writeFile(path.join(origin, 'tracked.txt'), 'initial\n')
  await git(origin, 'add', 'tracked.txt')
  await git(origin, 'commit', '-m', 'initial')
  await git(root, 'clone', '--bare', origin, repoPath)
  await identity(repoPath)
  const workspaces = new Map()
  const domains = new Map()
  const ctx = {
    workspaceRegistry: {
      list: () => [...workspaces.values()],
      async create(directory) {
        const workspace = { id: randomUUID(), path: directory, async setTitle() {} }
        workspaces.set(workspace.id, workspace)
        return workspace
      },
      async delete(id) { return workspaces.delete(id) },
    },
    storageDomain: {
      async open(domain) {
        if (!domains.has(domain.name)) domains.set(domain.name, new Map())
        const tables = domains.get(domain.name)
        return { table(name) {
          if (!tables.has(name)) tables.set(name, memoryTable())
          return tables.get(name)
        }, async close() {} }
      },
    },
  }
  const store = await openStore(ctx)
  const service = new ProjectWorktreesService({ ctx, store, projectsRoot })
  const repo = await service.registerRepo({ name: 'demo', path: repoPath, worktreeRoot })
  const project = await service.createProject({ name: 'Example', selections: [{ repoId: repo.id, branch: 'main' }] })
  const worktree = store.worktrees.get(worktreeKey(repo.id, 'main')).path
  return { service, repo, project, root, origin, repoPath, worktree, store, ctx, projectsRoot, worktreeRoot, git }
}
