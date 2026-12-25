import test from 'node:test'
import assert from 'node:assert/strict'
import { RequirementsService } from '../lib/requirements.js'
import { installDocumentSkills } from '../lib/document-skills.js'

const project = { id: 'p' }
const req = { id: 'REQ-001', projectId: 'p' }
const binding = { projectId: 'p', requirementId: req.id }
const service = new RequirementsService({ store: {
  bindings: new Map([['dev', binding], ['audit', { ...binding, mode: 'audit' }]]),
  requirements: new Map([[JSON.stringify(['p', req.id]), req]])
} })

test('普通会话首次只读需求和设计，续聊按需补读，成功不汇报', () => {
  const session = { id: 'dev' }
  const rules = service.rulesForSession(project, session)
  assert.match(rules, /首次.*只读需求文档和开发设计.*续聊.*按需补读/)
  assert.match(rules, /测试用例和验收记录.*按需/)
  assert.match(rules, /成功.*静默/)
  assert.doesNotMatch(rules, /执行回执/)
  assert.doesNotMatch(service.contextForSession(project, session), /even when continuing/)
})

test('核对保留全量检查与回执', () => {
  const session = { id: 'audit' }
  assert.match(service.rulesForSession(project, session), /先读.*四份[\s\S]*执行回执/)
  assert.match(service.contextForSession(project, session), /Compare the four documents/)
})

test('技能遵循会话策略，不强制重读', () => {
  const skills = []
  installDocumentSkills({ get: () => ({ register: skill => skills.push(skill) }) })
  assert.equal(skills.length, 3)
  for (const skill of skills) {
    assert.doesNotMatch(skill.content, /先读四份最新文档/)
    assert.match(skill.content, /首次.*只读需求文档和开发设计.*续聊.*按需补读/)
  }
})
