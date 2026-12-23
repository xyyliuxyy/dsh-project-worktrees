import { coverageColumns } from './document-skills.js'
import { markdownBlocks } from './markdown-preview.js'
import { htmlPreview } from './static-preview.js'

const titles = { requirements: '需求验收表', design: '设计追踪表', 'test-cases': '测试用例表' }
const acId = /^AC-\d{3,12}$/
const tcId = /^TC-\d{3,12}$/
const issueLimit = 12

// Only read flat tables in the normalized, escaped output of htmlPreview.
function* htmlTables(preview) {
  for (const [, table] of preview.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/g)) {
    if (table.includes('<table')) continue
    const [headers, ...rows] = Array.from(table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g), ([, row]) =>
      Array.from(row.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/g), ([, cell]) =>
        cell.replace(/<br\b[^>]*>/g, ' ').replace(/<[^>]*>/g, '').trim()))
    if (headers) yield { headers, rows }
  }
}

async function documentRows(document, format, key, report) {
  const title = titles[key]
  const columns = coverageColumns[key]
  if (!document || document.missing) return report(`${title}所在文档缺失，请补齐文档后重新检查。`)
  if (document.truncated) return report(`${title}所在文档已截断，请人工核对完整原文。`)
  const tables = format === 'html' ? htmlTables(await htmlPreview(document.content))
    : markdownBlocks(document.content.replace(/<!--[\s\S]*?(?:-->|$)/g, '')).filter(block => block.type === 'table')
  const result = []
  for (const { headers, rows } of tables) {
    const names = headers.map(name => name.replace(/\s/g, ''))
    const indices = columns.map(name => names.indexOf(name.replace(/\s/g, '')))
    if (indices.some(i => i < 0 || names.lastIndexOf(names[i]) !== i)) continue
    for (const row of rows) result.push(indices.map(i => row[i] ?? ''))
  }
  if (!result.length) return report(`未识别到${title}数据行，旧版文档请人工核对。新表列名：${columns.join(' | ')}。`)
  return result
}

/** Count links in complete table rows, not implementation or test outcomes. */
export async function checkDocumentCoverage(documents, format) {
  const issues = []
  const unassessed = []
  function report(message) {
    if (issues.length < issueLimit) issues.push(message)
    else issues[issueLimit - 1] = '还有其他表格问题，请修正以上各项后重新检查。'
  }

  const criteria = new Set()
  async function check(key) {
    const rows = await documentRows(documents[key], format, key, report)
    const covered = new Set()
    if (!rows) {
      unassessed.push(key)
      return covered
    }
    const title = titles[key]
    const [ids, pattern, example] = key === 'requirements' ? [criteria, acId, 'AC-001'] : [new Set(), tcId, 'TC-001']
    for (const [index, row] of rows.entries()) {
      const where = `${title}第 ${index + 1} 条`
      const missing = coverageColumns[key].filter((_, i) => !row[i])
      if (missing.length) report(`${where}：请补填「${missing.join('、')}」。`)
      if (key !== 'design') {
        const id = row[0]
        if (!id) continue
        if (!pattern.test(id)) {
          report(`${where}：请按 ${example} 格式填写唯一编号。`)
          continue
        }
        if (ids.has(id)) {
          report(`${where}：${id} 编号重复，请重新编号并更新关联。`)
          continue
        }
        ids.add(id)
        if (key === 'requirements') continue
      }
      const links = key === 'design' ? row[0] : row[1]
      if (!links) continue
      const refs = links.split(/[\s,，、;；/]+/)
      if (!refs.every(id => acId.test(id))) {
        report(`${where}：关联 AC 请只填 AC-001 这样的编号，多个编号用顿号分隔。`)
        continue
      }
      const unique = new Set(refs)
      if (unique.size < refs.length) report(`${where}：关联 AC 重复，请删除本行中的重复编号。`)
      for (const id of unique) {
        if (criteria.has(id)) {
          if (!missing.length) covered.add(id)
        } else if (criteria.size) report(`${where}：需求验收表中找不到 ${id}，请核对关联编号或补充验收标准。`)
      }
    }
    if (key !== 'requirements') {
      for (const id of criteria) {
        if (!covered.has(id)) report(`${id} 在${title}中缺少完整关联行，请补齐该行并填写关联 AC。`)
      }
    }
    return covered
  }

  await check('requirements')
  const designed = await check('design')
  const tested = await check('test-cases')
  return { criteria: criteria.size, designed: designed.size, tested: tested.size, unassessed, issues }
}
