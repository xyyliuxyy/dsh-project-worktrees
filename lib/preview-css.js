// Small presentation-only CSS subset for reconstructed, sandboxed documents.
// Rebuild rules from accepted tokens instead of emitting original stylesheet text.
const properties = new Set(`color color-scheme background background-color box-sizing
  display width min-width max-width height min-height max-height aspect-ratio
  margin margin-top margin-right margin-bottom margin-left margin-inline margin-block
  padding padding-top padding-right padding-bottom padding-left padding-inline padding-block
  border border-top border-right border-bottom border-left border-color border-width border-style border-radius
  border-collapse border-spacing table-layout caption-side vertical-align
  font font-family font-size font-weight font-style line-height letter-spacing
  text-align text-decoration text-indent white-space overflow-wrap word-break
  overflow overflow-x overflow-y list-style-type list-style-position
  gap row-gap column-gap align-items align-content justify-content justify-items
  flex flex-basis flex-direction flex-grow flex-shrink flex-wrap grid-template-columns grid-template-rows
  fill fill-opacity fill-rule stroke stroke-width stroke-opacity stroke-dasharray stroke-dashoffset
  stroke-linecap stroke-linejoin stroke-miterlimit paint-order vector-effect
  opacity text-anchor dominant-baseline stop-color stop-opacity
  box-shadow grid-column grid-row grid-auto-flow grid-auto-columns grid-auto-rows
  align-self justify-self place-items flex-flow text-transform font-variant-numeric`.split(/\s+/).filter(Boolean))

const functions = new Set('var rgb rgba hsl hsla calc min max clamp repeat minmax fit-content linear-gradient radial-gradient'.split(' '))
const tokenName = /^[a-z_][\w-]*$/i

export function safeClasses(input = '') {
  return input.split(/\s+/).filter(value => tokenName.test(value)).join(' ')
}

export function safeDeclarations(input) {
  const output = []
  for (const declaration of input.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, '').split(';')) {
    const colon = declaration.indexOf(':')
    if (colon < 0) continue
    const name = declaration.slice(0, colon).trim()
    const property = name.startsWith('--') ? name : name.toLowerCase()
    if (!properties.has(property) && !/^--[a-z_][\w-]*$/i.test(property)) continue
    const value = declaration.slice(colon + 1).trim()
    // No quotes, escapes, URLs, markup or at-rules; only approved functions.
    if (!/^[\w\s#%+.,()*/-]+$/.test(value) || /\/\*/.test(value)) continue
    if ([...value.matchAll(/([\w-]+)\s*\(/g)].some(([, fn]) => !functions.has(fn.toLowerCase()))) continue
    output.push(`${property}:${value}`)
  }
  return output.join(';')
}

export function safeStylesheet(input) {
  const css = input.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, '')
  const output = []
  let depth = 0
  let start = 0
  let bodyStart = 0
  let selector = ''
  let nested = false
  for (let i = 0; i < css.length; i++) {
    switch (css[i]) {
      case ';':
        if (!depth) start = i + 1
        break
      case '{':
        if (depth++ === 0) {
          selector = css.slice(start, i).trim()
          bodyStart = i + 1
          nested = false
        } else nested = true
        break
      case '}':
        if (depth && --depth === 0) {
          // No at-rules, attribute selectors or nesting. Restrict pseudo selectors
          // to static states so the preview has no interactive styling hooks.
          if (!nested && /^[\w\s.#,:+*~>-]+$/.test(selector)
            && !selector.replace(/:(?:root|first-child|last-child|only-child)\b/g, '').includes(':')) {
            const body = safeDeclarations(css.slice(bodyStart, i))
            if (body) output.push(`${selector}{${body}}`)
          }
          start = i + 1
        }
        break
    }
  }
  return output.join('')
}
