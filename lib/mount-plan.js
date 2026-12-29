import { worktreeKey } from './state.js'

export function safeMount(name) {
  if (typeof name !== 'string' || !name || name === '.' || name === '..' || /[\\/\0]/.test(name)) throw new Error('invalid project mount name')
  return name
}

// Pure catalog planning: does not create worktrees, paths, or alter the project.
export function planMounts(rawSelections, getRepo, previous = null) {
  if (!Array.isArray(rawSelections) || !rawSelections.length) throw new Error('a project needs at least one repository selection')
  const old = new Map()
  for (const item of previous ?? []) {
    const repo = getRepo(item.repoId)
    if (!repo) throw new Error('existing project repository or worktree is missing')
    old.set(worktreeKey(item.repoId, item.branch), safeMount(item.mountName ?? repo.name))
  }
  const seen = new Set()
  const counts = new Map()
  const selections = rawSelections.map(raw => {
    if (typeof raw?.repoId !== 'string' || !raw.repoId) throw new Error('selection.repoId is required')
    const branch = typeof raw.branch === 'string' ? raw.branch.trim() : ''
    if (!branch) throw new Error('selection.branch is required')
    const repo = getRepo(raw.repoId)
    if (!repo) throw new Error(`repository not found: ${raw.repoId}`)
    const key = worktreeKey(repo.id, branch)
    if (seen.has(key)) throw new Error(`duplicate repository and branch selection: ${raw.repoId} @ ${branch}`)
    seen.add(key)
    counts.set(repo.id, (counts.get(repo.id) ?? 0) + 1)
    return { repoId: repo.id, branch, ...(old.has(key) ? { mountName: old.get(key) } : {}) }
  })
  const mounts = new Set(selections.filter(item => item.mountName).map(item => item.mountName))
  if (mounts.size !== selections.filter(item => item.mountName).length) throw new Error('existing project mount names collide')
  for (const item of selections) {
    if (item.mountName) continue
    const repo = getRepo(item.repoId)
    const suffix = previous ? mounts.has(repo.name) : counts.get(repo.id) > 1
    const mountName = safeMount(suffix ? `${repo.name}--${encodeURIComponent(item.branch)}` : repo.name)
    if (mounts.has(mountName)) throw new Error(`project mount name collision: ${mountName}; rename the conflicting repository`)
    item.mountName = mountName
    mounts.add(mountName)
  }
  return selections
}
