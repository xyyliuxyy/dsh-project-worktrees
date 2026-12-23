import { constants } from 'node:fs'
import { lstat, open, opendir, realpath } from 'node:fs/promises'
import path from 'node:path'
import { htmlPreview, svgPreview } from './static-preview.js'
import { markdownBlocks } from './markdown-preview.js'

export const maxPreviewBytes = 256 * 1024
const maxImageBytes = 2 * 1024 * 1024
const maxDownloadBytesLimit = 32 * 1024 * 1024
const maxDownloadBytes = maxDownloadBytesLimit

export async function checkDirectory(directory) {
  const stat = await lstat(directory)
  if (!stat.isDirectory() || await realpath(directory) !== directory) throw new Error(`unsafe directory: ${directory}`)
}

export function artifactPath(input) {
  if (typeof input !== 'string' || input.length > 1024 || /[\\:\u0000-\u001f\u007f]/.test(input) || input.split('/').some(part => !part || part.startsWith('.'))) {
    throw new Error('enter a relative artifact path without hidden names or parent traversal')
  }
  return input
}

async function inspectFile(root, relative, label) {
  artifactPath(relative)
  await checkDirectory(root)
  const parts = relative.split('/')
  let current = root
  for (const part of parts.slice(0, -1)) {
    current = path.join(current, part)
    await checkDirectory(current)
  }
  const file = path.join(root, relative)
  const stat = await lstat(file)
  if (!stat.isFile() || await realpath(file) !== file) throw new Error(`unsafe ${label}: ${relative}`)
  return { file, stat }
}

export async function readVerifiedFile(root, relative, limit, label = 'artifact') {
  const { file, stat } = await inspectFile(root, relative, label)
  const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const opened = await handle.stat()
    const actual = await inspectFile(root, relative, label)
    if (!opened.isFile() || opened.dev !== stat.dev || opened.ino !== stat.ino || opened.dev !== actual.stat.dev || opened.ino !== actual.stat.ino) {
      throw new Error(`unsafe ${label}: ${relative}`)
    }
    if (process.platform === 'linux' && await realpath(`/proc/self/fd/${handle.fd}`) !== file) throw new Error(`unsafe ${label}: ${relative}`)
    const buffer = Buffer.allocUnsafe(Math.min(opened.size, limit) + 1)
    let offset = 0
    while (offset < buffer.length) {
      const { bytesRead } = await handle.read(buffer, offset, buffer.length - offset, offset)
      if (!bytesRead) break
      offset += bytesRead
    }
    return { bytes: buffer.subarray(0, Math.min(offset, limit)), truncated: offset > limit || opened.size > limit }
  } finally {
    await handle.close()
  }
}

const rasterTypes = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.gif': 'gif', '.webp': 'webp', '.avif': 'avif' }
const textTypes = new Set(['.txt', '.log', '.csv', '.tsv', '.json', '.xml', '.yaml', '.yml', '.toml', '.sql'])

function artifactFormat(relative) {
  const ext = path.extname(relative).toLowerCase()
  if (ext === '.html' || ext === '.htm') return 'html'
  if (ext === '.md' || ext === '.markdown') return 'markdown'
  if (ext === '.svg' || Object.hasOwn(rasterTypes, ext)) return 'image'
  if (textTypes.has(ext)) return 'text'
  return 'binary'
}

function rasterMatches(buffer, type) {
  if (type === 'png') return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  if (type === 'jpeg') return buffer.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
  if (type === 'gif') return ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6))
  if (type === 'webp') return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'
  return buffer.toString('ascii', 4, 8) === 'ftyp' && ['avif', 'avis'].includes(buffer.toString('ascii', 8, 12))
}

async function imageData(relative, bytes, truncated) {
  if (truncated) return null
  const ext = path.extname(relative).toLowerCase()
  if (ext === '.svg') {
    const clean = await svgPreview(bytes.toString('utf8'))
    return clean ? `data:image/svg+xml;base64,${Buffer.from(clean).toString('base64')}` : null
  }
  const type = rasterTypes[ext]
  return type && rasterMatches(bytes, type) ? `data:image/${type};base64,${bytes.toString('base64')}` : null
}

export function imageResolver(root, document, budget = { remaining: 4 * 1024 * 1024 }) {
  return async src => {
    try {
      const decoded = decodeURIComponent(src)
      if (/[?#]/.test(decoded)) return null
      const safe = artifactPath(decoded.startsWith('./') ? decoded.slice(2) : decoded)
      if (artifactFormat(safe) !== 'image' || budget.remaining <= 0) return null
      const base = path.posix.dirname(document)
      const relative = base === '.' ? safe : `${base}/${safe}`
      const { bytes, truncated } = await readVerifiedFile(root, relative, Math.min(budget.remaining, maxImageBytes))
      // Charge even malformed images, and include base64/tag expansion in the cap.
      const data = await imageData(relative, bytes, truncated)
      budget.remaining -= Math.max(bytes.length, data?.length ?? 0)
      return budget.remaining < 0 ? null : data
    } catch {
      return null
    }
  }
}

const row = (relative, stat) => {
  const format = artifactFormat(relative)
  const maxDownloadBytes = format === 'html' ? maxPreviewBytes : maxDownloadBytesLimit
  return {
    path: relative,
    name: path.posix.basename(relative),
    size: stat.size,
    format,
    previewable: format !== 'binary',
    maxDownloadBytes,
    overDownloadLimit: stat.size > maxDownloadBytes,
  }
}

export async function artifactInfo(root, relative) {
  return row(relative, (await inspectFile(root, relative, 'artifact')).stat)
}

export async function listArtifacts(root) {
  try { await checkDirectory(root) } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
  const found = []
  let visited = 0
  // Root HTML is the default publication convention. Other final files must
  // be placed directly in deliverables/. Resource discovery is independent.
  async function collect(directory, prefix, include) {
    await checkDirectory(directory)
    for await (const entry of await opendir(directory)) {
      if (++visited > 2000 || found.length >= 500) return
      if (!entry.isFile() || !include(entry.name)) continue
      const relative = `${prefix}${entry.name}`
      try { artifactPath(relative) } catch { continue }
      try {
        found.push(await artifactInfo(root, relative))
      } catch (error) {
        // Files may disappear/change while a build is producing artifacts.
        if (error.code !== 'ENOENT' && !error.message.startsWith('unsafe ')) throw error
      }
    }
  }
  await collect(root, '', name => artifactFormat(name) === 'html')
  try {
    await collect(path.join(root, 'deliverables'), 'deliverables/', () => true)
  } catch (error) {
    if (error.code !== 'ENOENT' && !error.message.startsWith('unsafe directory:')) throw error
  }
  return found.sort((a, b) => a.path.localeCompare(b.path))
}

export async function openArtifact(root, relative, mode, { relativeImages = true } = {}) {
  if (mode !== 'preview' && mode !== 'download') throw new Error('artifact mode must be preview or download')
  const format = artifactFormat(artifactPath(relative))
  const name = path.posix.basename(relative)
  if (mode === 'preview' && format === 'binary') throw new Error('artifact is download only')
  // Requirement-local HTML is downloaded as the same offline-safe page shown
  // in preview. Worktree references remain byte-for-byte single-file downloads.
  const renderHtml = format === 'html' && (mode === 'preview' || relativeImages)
  const limit = renderHtml ? maxPreviewBytes : mode === 'download' ? maxDownloadBytes : format === 'image' ? maxImageBytes : maxPreviewBytes
  const { bytes, truncated } = await readVerifiedFile(root, relative, limit)
  if (renderHtml) {
    if (mode === 'download' && truncated) throw new Error('HTML artifact exceeds the 256 KiB limit for a self-contained download')
    const content = await htmlPreview(bytes.toString('utf8'), relativeImages ? imageResolver(root, relative) : undefined)
    return mode === 'download'
      ? { name, format, base64: Buffer.from(content, 'utf8').toString('base64') }
      : { name, format, content, truncated }
  }
  if (mode === 'download') {
    if (truncated) throw new Error('artifact exceeds the 32 MiB download limit')
    return { name, format, base64: bytes.toString('base64') }
  }
  if (format === 'image') {
    const dataUrl = await imageData(relative, bytes, truncated)
    if (!dataUrl) throw new Error('image is unsupported or exceeds the preview limit')
    return { name, format, dataUrl }
  }
  const text = bytes.toString('utf8')
  if (format === 'markdown') return { name, format, blocks: markdownBlocks(text), truncated }
  return { name, format, content: text, truncated }
}
