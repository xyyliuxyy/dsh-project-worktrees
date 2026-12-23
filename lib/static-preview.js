import { markdownBlocks } from './markdown-preview.js'
import { safeClasses, safeDeclarations, safeStylesheet } from './preview-css.js'

export const escapeMarkup = text => String(text).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])

function decode(text) {
  return text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(amp|lt|gt|quot|apos|nbsp));/gi, (match, decimal, hex, named) => {
    if (named) return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }[named.toLowerCase()]
    const code = decimal ? Number(decimal) : Number.parseInt(hex, 16)
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '\ufffd'
  })
}

const htmlTags = new Set('article section main aside header footer nav div span h1 h2 h3 h4 h5 h6 p br hr pre code kbd samp strong b em i s del mark small sub sup blockquote ul ol li dl dt dd table caption thead tbody tfoot tr th td figure figcaption details summary img a'.split(' '))
const htmlVoid = new Set(['br', 'hr', 'img'])
const svgTags = new Map('svg g path rect circle ellipse line polyline polygon text tspan title desc defs marker linearGradient radialGradient stop clipPath'.split(' ').map(name => [name.toLowerCase(), name]))
const svgAttrs = new Map('viewBox preserveAspectRatio width height x y x1 y1 x2 y2 cx cy r rx ry dx dy d points transform fill fill-opacity fill-rule stroke stroke-width stroke-opacity stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin opacity font-family font-size font-weight text-anchor dominant-baseline id marker-start marker-mid marker-end markerWidth markerHeight markerUnits refX refY orient gradientUnits gradientTransform offset stop-color stop-opacity clip-path letter-spacing font-style text-decoration stroke-miterlimit paint-order vector-effect aria-label role'.split(' ').map(name => [name.toLowerCase(), name]))
const blocked = new Set('script template iframe object embed noscript textarea title xmp plaintext'.split(' '))
const tagPattern = /<!--[\s\S]*?(?:-->|$)|<![^>]*>|<\/?[a-z][\w:-]*(?:[^<>"']|"[^"]*"|'[^']*')*>/gi
const attrPattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g

function attributes(token, nameEnd) {
  const found = new Map()
  for (const match of token.slice(nameEnd, -1).matchAll(attrPattern)) {
    const key = match[1].toLowerCase()
    if (!found.has(key)) found.set(key, decode(match[2] ?? match[3] ?? match[4] ?? ''))
  }
  return found
}

function safeSvgAttribute(name, value) {
  if (name === 'id') return /^[a-zA-Z0-9_-]+$/.test(value)
  if (['fill', 'stroke', 'clip-path', 'marker-start', 'marker-mid', 'marker-end'].includes(name)) {
    return /^url\(#[\w-]+\)$/.test(value) || /^[#a-z\d().,%\s-]+$/i.test(value) && !/url\s*\(/i.test(value)
  }
  return /^[\w\s#%+.,()\-]*$/.test(value)
}

// Rebuild an intentionally small static subset. No original tags/attributes are
// copied through; unsupported resource loads cannot get as far as the browser.
async function staticMarkup(input, { image, svgOnly = false } = {}) {
  const output = []
  const stack = []
  const openTags = new Map()
  let cursor = 0
  let skip = null
  let head = false
  let styleStart = -1
  const styles = []
  let svg = false
  let sawSvg = false
  let images = 0
  const emitText = value => { if (!skip && !head && styleStart < 0 && (!svgOnly || svg)) output.push(escapeMarkup(decode(value))) }
  for (const match of input.matchAll(tagPattern)) {
    emitText(input.slice(cursor, match.index))
    const [token] = match
    cursor = match.index + token.length
    const tag = /^<(\/?)([a-z][\w:-]*)/i.exec(token)
    if (!tag) continue
    const closing = Boolean(tag[1])
    const name = tag[2].toLowerCase()
    if (skip) {
      if (closing && name === skip) skip = null
      continue
    }
    if (styleStart >= 0) {
      if (closing && name === 'style') {
        styles.push(safeStylesheet(input.slice(styleStart, match.index)))
        styleStart = -1
      }
      continue
    }
    if (!closing && name === 'style') {
      styleStart = cursor
      continue
    }
    if (!closing && blocked.has(name) && !(svg && name === 'title')) {
      skip = name === 'embed' ? null : name
      continue
    }
    if (name === 'head') { head = !closing; continue }
    if (name === 'body' && !closing) head = false
    if (head) continue
    if (closing) {
      const index = openTags.get(name)?.at(-1)
      if (index === undefined || svg && !stack[index].svg) continue
      while (stack.length > index) {
        const item = stack.pop()
        openTags.get(item.source).pop()
        output.push(`</${item.tag}>`)
        if (item.tag === 'svg') svg = false
      }
      continue
    }
    const svgTag = (svg || name === 'svg') && svgTags.get(name)
    if (svgOnly && !svg && (sawSvg || name !== 'svg')) continue
    const outTag = svgTag || (!svg && htmlTags.has(name) && (name === 'a' ? 'span' : name))
    if (!outTag) continue
    const attrs = attributes(token, tag[0].length)
    const safe = []
    const set = (key, value) => safe.push(` ${key}="${escapeMarkup(value)}"`)
    const classes = safeClasses(attrs.get('class'))
    const style = safeDeclarations(attrs.get('style') ?? '')
    if (classes) set('class', classes)
    if (style) set('style', style)
    if (!svgTag && /^[a-z_][\w-]*$/i.test(attrs.get('id') ?? '')) set('id', attrs.get('id'))
    if (svgTag) {
      if (name === 'svg') {
        if (svg) continue
        svg = sawSvg = true
        set('xmlns', 'http://www.w3.org/2000/svg')
      }
      for (const [key, value] of attrs) {
        if (svgAttrs.has(key) && safeSvgAttribute(key, value)) set(svgAttrs.get(key), value)
      }
    } else {
      if (attrs.has('title')) set('title', attrs.get('title'))
      for (const key of ['width', 'height', 'rowspan', 'colspan', 'start']) {
        if (/^\d{1,4}$/.test(attrs.get(key) ?? '')) set(key, attrs.get(key))
      }
      if (name === 'details' && attrs.has('open')) safe.push(' open')
      if (name === 'img') {
        const alt = attrs.get('alt') ?? ''
        const src = attrs.get('src')
        const url = src && image && images++ < 24 && await image(src)
        if (!url) { output.push(escapeMarkup(alt)); continue }
        set('alt', alt)
        set('src', url)
      }
    }
    const selfClosing = svgTag && /\/\s*>$/.test(token)
    output.push(`<${outTag}${safe.join('')}${selfClosing ? ' /' : ''}>`)
    if (selfClosing && name === 'svg') svg = false
    if (!selfClosing && !htmlVoid.has(name)) {
      if (!openTags.has(name)) openTags.set(name, [])
      openTags.get(name).push(stack.length)
      stack.push({ source: name, tag: outTag, svg: Boolean(svgTag) })
    }
  }
  emitText(input.slice(cursor))
  while (stack.length) output.push(`</${stack.pop().tag}>`)
  return { markup: svgOnly && !sawSvg ? '' : output.join(''), style: styles.join('') }
}

export function previewPage(body, style = '') {
  const csp = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; object-src 'none'"
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><style>body{margin:1em;font:16px/1.55 system-ui,sans-serif;overflow-wrap:anywhere;color:#1f2937;background:#fff}svg,img{max-width:100%;height:auto}pre{overflow:auto;padding:1em;background:#f1f5f9}table{border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:.3em .6em}blockquote{border-left:3px solid #cbd5e1;margin-left:0;padding-left:1em}${style}</style></head><body>${body}</body></html>`
}

export async function htmlPreview(input, image) {
  const { markup, style } = await staticMarkup(input, { image })
  return previewPage(markup, style)
}

export async function svgPreview(input) {
  const { markup, style } = await staticMarkup(input, { svgOnly: true })
  return style ? markup.replace(/^<svg\b[^>]*?(?<!\/)>/, root => `${root}<style>${escapeMarkup(style)}</style>`) : markup
}

export function markdownToHtml(input, title) {
  const inline = escapeMarkup
  const render = block => {
    switch (block.type) {
      case 'heading': return `<h${block.level}>${inline(block.text)}</h${block.level}>`
      case 'rule': return '<hr>'
      case 'blockquote': return `<blockquote>${inline(block.text)}</blockquote>`
      case 'code': return `<pre><code>${inline(block.text)}</code></pre>`
      case 'list': {
        const tag = block.ordered ? 'ol' : 'ul'
        return `<${tag}>${block.items.map(item => `<li>${inline(item)}</li>`).join('')}</${tag}>`
      }
      case 'table': {
        const row = (cells, tag) => `<tr>${cells.map(cell => `<${tag}>${inline(cell)}</${tag}>`).join('')}</tr>`
        return `<table><thead>${row(block.headers, 'th')}</thead><tbody>${block.rows.map(cells => row(cells, 'td')).join('')}</tbody></table>`
      }
      default: return `<p>${inline(block.text)}</p>`
    }
  }
  return `<!doctype html>\n<html lang="zh-CN">\n<head><meta charset="utf-8"><title>${escapeMarkup(title)}</title></head>\n<body>\n${markdownBlocks(input).map(render).join('\n')}\n</body>\n</html>\n`
}
