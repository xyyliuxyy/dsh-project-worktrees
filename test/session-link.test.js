import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const http = readFileSync(new URL('../lib/http.js', import.meta.url), 'utf8')
test('仅返回有效关联的定位信息', async () => {
  const dispatch = runInNewContext(http.replace(/^import .*$/m,'').replace('export function','function')+'\ndispatch')
  const service = {getProject:id=>id==='p'?{id}:null}
  const requirements = {store:{bindings:new Map([['s',{projectId:'p'}],['temp',{projectId:'p'}]])},boundRequirement:(p,s)=>s.id==='s'?{id:'REQ-2',title:'标题',secret:true}:null}
  const query = sessionId=>dispatch({},service,requirements,null,{action:'sessionRequirement',sessionId})
  assert.deepEqual({...await query('s')},{projectId:'p',requirementId:'REQ-2',title:'标题'})
  assert.equal(await query('temp'),null)
  assert.equal(await query('unknown'),null)
})
test('点击定位到目标项目和需求，切换会话不显示旧链接',()=>{
  const slots = {}; let panel,nav,plugin,loading=false
  const value={projectId:'p',requirementId:'REQ-2',title:'标题'}
  const React={createElement:(type,props,label)=>({props,label}),useState:init=>[typeof init==='function'?init():init,()=>{}],useRef:()=>({}),useCallback:f=>f,useEffect:()=>{}}
  runInNewContext(source.replace('function useApiRead(action, payload, revision, enabled = true) {','function useApiRead(action, payload, revision, enabled = true) { return lookup(payload.sessionId);').replace('const [nav, setNavState] = useState(() => lastNavigation)','return lastNavigation'),{window:{__ModuleLoader__:{load:m=>plugin=m.factory(()=>React)}},lookup:id=>({loading,value:id==='s'||loading?value:null})})
  const t=k=>k
  plugin.apply({locale:{bind:()=>t},effect:()=>{},slots:{inject:(name,f)=>f(),register:(entry,render)=>slots[entry.name]=props=>render({...props,...entry.inject?.(),t})},layout:{selectPanel:id=>panel=id}})
  const link=slots['conversation.input.left']
  assert.equal(link({sessionId:'none'}),null)
  const button=link({sessionId:'s'})
  assert.match(button.label,/REQ-2.*标题/)
  button.props.onClick()
  assert.equal(panel,'project-worktrees')
  nav=slots.main({})
  assert.deepEqual({...nav},{globalTab:'projects',projectId:'p',projectTab:'requirements',requirementId:'REQ-2',reqSubTab:'doc:requirements'})
  loading=true
  assert.equal(link({sessionId:'other'}),null)
})
