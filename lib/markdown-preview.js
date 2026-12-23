const blank = line => /^[ \t]*$/.test(line)
const indented = /^(?: {4}| {0,3}\t)/
const atx = /^ {0,3}(#{1,6})(?:[ \t]+|$)/
const setext = /^ {0,3}(=+|-+)[ \t]*$/
const quote = /^ {0,3}>[ \t]?/
const listMarker = /^( {0,3})([-+*]|\d{1,9}[.)])(?:([ \t]+)|$)/
const fence = /^ {0,3}(`{3,}|~{3,})([^\n]*)$/
const tableSeparator = /^:?-+:?$/

function headingText(text) {
  let end = text.length
  while (end > 0 && text[end - 1] === '#') end--
  return end < text.length && (end === 0 || /[ \t]/.test(text[end - 1]))
    ? text.slice(0, end).trimEnd()
    : text
}

function fenceStart(line) {
  const match = fence.exec(line)
  return match && (match[1][0] !== '`' || !match[2].includes('`')) ? match : null
}

function fenceEnd(line, marker) {
  const match = fence.exec(line)
  return match && match[1][0] === marker[0] && match[1].length >= marker.length && blank(match[2])
}

function isRule(line) {
  const match = /^ {0,3}([-*_])/.exec(line)
  if (!match) return false
  let count = 1
  for (let i = match[0].length; i < line.length; i++) {
    if (line[i] === match[1]) count++
    else if (line[i] !== ' ' && line[i] !== '\t') return false
  }
  return count >= 3
}

function tableCells(line) {
  const text = line.trim()
  const cells = []
  let parts = []
  let start = 0
  let backslashes = 0
  let hasPipe = false
  let trailingPipe = false
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\\') {
      backslashes++
      continue
    }
    if (text[i] === '|') {
      if (backslashes % 2) {
        // Remove only the backslash that escapes the pipe; inline syntax stays literal.
        parts.push(text.slice(start, i - 1), '|')
      } else {
        hasPipe = true
        trailingPipe = i === text.length - 1
        if (i !== 0) {
          parts.push(text.slice(start, i))
          cells.push(parts.join('').trim())
        }
        parts = []
      }
      start = i + 1
    }
    backslashes = 0
  }
  if (!hasPipe) return null
  if (!trailingPipe) {
    parts.push(text.slice(start))
    cells.push(parts.join('').trim())
  }
  return cells.length ? cells : null
}

function tableHeaders(line, delimiter) {
  const headers = tableCells(line)
  if (!headers || indented.test(delimiter)) return null
  const separators = tableCells(delimiter) ?? [delimiter.trim()]
  return separators.length === headers.length && separators.every(cell => tableSeparator.test(cell)) ? headers : null
}

function startsBlock(line) {
  return atx.test(line) || quote.test(line) || Boolean(fenceStart(line)) || isRule(line) || listMarker.test(line)
}

/** Parse a block-only Markdown preview. All returned strings are plain text, never HTML. */
export function markdownBlocks(content) {
  const lines = content.replace(/\r\n?/g, '\n').split('\n')
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    if (blank(line)) {
      i++
      continue
    }

    const opening = fenceStart(line)
    if (opening) {
      const marker = opening[1]
      const indent = opening[0].length - marker.length - opening[2].length
      const language = opening[2].trim().split(/\s+/, 1)[0]
      const body = []
      for (i++; i < lines.length && !fenceEnd(lines[i], marker); i++) {
        const code = lines[i]
        let removed = 0
        while (removed < indent && code[removed] === ' ') removed++
        body.push(code.slice(removed))
      }
      if (i < lines.length) i++
      blocks.push({ type: 'code', text: body.join('\n'), language })
      continue
    }

    if (indented.test(line)) {
      const body = []
      let pendingBlanks = 0
      while (i < lines.length) {
        if (blank(lines[i])) {
          pendingBlanks++
        } else if (indented.test(lines[i])) {
          while (pendingBlanks > 0) {
            body.push('')
            pendingBlanks--
          }
          body.push(lines[i].replace(indented, ''))
        } else {
          break
        }
        i++
      }
      blocks.push({ type: 'code', text: body.join('\n'), language: '' })
      continue
    }

    const heading = atx.exec(line)
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: headingText(line.slice(heading[0].length).trim()) })
      i++
      continue
    }
    if (isRule(line)) {
      blocks.push({ type: 'rule' })
      i++
      continue
    }
    if (quote.test(line)) {
      const body = []
      while (i < lines.length && quote.test(lines[i])) body.push(lines[i++].replace(quote, ''))
      blocks.push({ type: 'blockquote', text: body.join('\n') })
      continue
    }

    const firstItem = listMarker.exec(line)
    if (firstItem) {
      const ordered = /\d/.test(firstItem[2][0])
      const items = []
      while (i < lines.length) {
        const marker = listMarker.exec(lines[i])
        if (!marker || /\d/.test(marker[2][0]) !== ordered || isRule(lines[i])) break
        const itemLines = [lines[i++].slice(marker[0].length).trim()]
        const indent = marker[1].length + marker[2].length + (marker[3] ? Math.min(marker[3].length, 4) : 1)
        while (i < lines.length && !blank(lines[i]) && !startsBlock(lines[i])) {
          let spaces = 0
          while (spaces < indent && lines[i][spaces] === ' ') spaces++
          if (spaces < indent) break
          itemLines.push(lines[i++].trim())
        }
        items.push(itemLines.join('\n'))
      }
      blocks.push({ type: 'list', ordered, items })
      continue
    }

    const headers = i + 1 < lines.length && tableHeaders(line, lines[i + 1])
    if (headers) {
      const rows = []
      i += 2
      while (i < lines.length && !startsBlock(lines[i]) && !indented.test(lines[i])) {
        const row = tableCells(lines[i])
        if (!row) break
        // Do not pad short rows: a wide table with sparse rows can otherwise
        // allocate a number of cells quadratic in the size of the input.
        rows.push(row.length > headers.length ? row.slice(0, headers.length) : row)
        i++
      }
      blocks.push({ type: 'table', headers, rows })
      continue
    }

    const body = [line.trim()]
    let underline
    for (i++; i < lines.length && !blank(lines[i]); i++) {
      underline = setext.exec(lines[i])
      if (underline || startsBlock(lines[i])) break
      body.push(lines[i].trim())
    }
    if (underline) {
      blocks.push({ type: 'heading', level: underline[1][0] === '=' ? 1 : 2, text: body.join('\n') })
      i++
    } else {
      blocks.push({ type: 'paragraph', text: body.join('\n') })
    }
  }

  return blocks
}
