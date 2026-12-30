import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { fixture } from '../test-support/fixture.js'

test('rejects registering a linked worktree of an already registered repository', async t => {
  const f = await fixture(t)
  await assert.rejects(f.service.registerRepo({ name: 'alias', path: f.worktree, worktreeRoot: path.join(f.root, 'other-branches') }), /already registered|duplicate/i)
})

test('rejects a worktree root physically inside a project through a symlink', async t => {
  const f = await fixture(t)
  const { symlink } = await import('node:fs/promises')
  const alias = path.join(f.root, 'project-alias')
  await symlink(f.project.path, alias)
  await f.git(f.root, 'clone', '--bare', f.origin, path.join(f.root, 'another.git'))
  await assert.rejects(f.service.registerRepo({ name: 'another', path: path.join(f.root, 'another.git'), worktreeRoot: path.join(alias, 'nested') }), /overlap|inside/i)
})

test('refuses deleting a replaced project directory', async t => {
  const f = await fixture(t)
  const { rename, mkdir } = await import('node:fs/promises')
  await rename(f.project.path, `${f.project.path}-original`)
  await mkdir(f.project.path)
  await assert.rejects(f.service.deleteProject(f.project.id), /identity|replaced|unsafe/i)
})

test('deletes an unchanged project directory created by the service', async t => {
  const f = await fixture(t)
  await f.service.deleteProject(f.project.id)
  assert.equal(f.store.projects.get(f.project.id), undefined)
})

test('historical duplicate repository records cannot prune a referenced worktree', async t => {
  const f = await fixture(t)
  await f.store.repos.put('duplicate', { ...f.repo, id: 'duplicate', name: 'duplicate', path: f.worktree })
  await assert.rejects(f.service.pruneWorktree('duplicate', 'main'), /duplicate/i)
  const items = await f.service.repoWorktrees('duplicate')
  assert.match(items[0].error, /duplicate/i)
})
