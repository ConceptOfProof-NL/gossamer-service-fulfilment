import { test, after as afterTests } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fixtureN, reassess, evaluateN, replayO, events as e } from '../examples/cnc-manufacturing/test-no.mjs'

const revoke=f=>{f.grants[0].revoked='2026-12-13T09:45:00Z'}
const preserve=f=>{revoke(f); f.policy.survival='preserve-existing-bore-certificates-v1'}
const expire=f=>{f.asOf=f.certificate.valid_until}
const nCases=[
 ['N1','authorised reviewer',()=>{},'ALLOW',null],
 ['N2','revoked without exception',revoke,'NOT_EVALUABLE','at_use'],
 ['N3','explicit survival',preserve,'ALLOW',null],
 ['N4','exact expiry',expire,'STALE','freshness'],
 ['N5','other scope',f=>f.certificate.scope.clause='finish','NOT_EVALUABLE','scope'],
 ['N6','no evidence',f=>delete f.certificate.evidence,'NOT_EVALUABLE','provenance'],
 ['N7','new review by S',f=>{revoke(f);reassess(f)},'ALLOW',null],
 ['N8','subsequent change to ±0.10 mm',f=>f.change='L5','NOT_EVALUABLE','scope'],
 ['N9','no named route',f=>f.policy=null,'NOT_EVALUABLE','policy'],
 ['N10','revoked before issue despite survival',f=>{preserve(f);f.grants[0].revoked='2026-12-13T09:15:00Z'},'NOT_EVALUABLE','at_issue'],
 ['N11','expired despite survival',f=>{preserve(f);expire(f)},'STALE','freshness'],
 ['N12','unknown survival rule',f=>{revoke(f);f.policy.survival='other'},'NOT_EVALUABLE','at_use'],
 ['N13','future issue',f=>f.asOf='2026-12-13T09:29:00Z','NOT_EVALUABLE','time'],
 ['N14','unrelated policy scope',f=>{preserve(f);f.policy.scope.order='002'},'NOT_EVALUABLE','policy'],
 ['N15','exact revocation instant',f=>{revoke(f);f.asOf=f.grants[0].revoked},'NOT_EVALUABLE','at_use'],
 ['N16','one second before revocation',f=>{revoke(f);f.asOf='2026-12-13T09:44:59Z'},'ALLOW',null]
]
function verify(row,first){
  assert.equal(row.first_blocking_gate,first)
  const index=first===null?row.gates.length:row.gates.findIndex(g=>g.name===first)
  assert(index>=0)
  assert.deepEqual(row.gates.map(g=>g.status),row.gates.map((_,i)=>i<index?'PASS':i===index?'FAIL':'NOT_EVALUATED'))
}
const n=nCases.map(([id,label,edit,expected,first])=>{
  const f=fixtureN()
  edit(f)
  const before=structuredClone(f)
  const result=evaluateN(f)
  test(id+' '+label,()=>{
    assert.deepEqual(f,before)
    assert.equal(result.reliance,expected)
    verify(result,first)
    assert.equal(result.originalBuyerCheck,id==='N8'?'HOLD':'REQUEST_APPROVAL')
    if(id==='N3')assert.equal(result.ruleApplied,'preserve-existing-bore-certificates-v1')
    if(id==='N7')assert.deepEqual(f.history,[fixtureN().certificate])
    if(first)assert.equal(result.ruleApplied,null)
  })
  return {id,label,...result}
})
function restart(log){
  const dir=mkdtempSync(join(tmpdir(),'cnc-o-'))
  try{
    const path=join(dir,'journal.json')
    writeFileSync(path,JSON.stringify(log),{flag:'wx'})
    const evaluate=()=>JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('restore-o.mjs',import.meta.url)),path],{encoding:'utf8'}))
    const restored=evaluate()
    assert.deepEqual(restored,replayO(log))
    const extended=[...JSON.parse(readFileSync(path)),e.transfer,e.withdraw,e.approve]
    writeFileSync(path,JSON.stringify(extended))
    const replay=evaluate()
    assert.deepEqual(replay.slice(0,log.length),restored)
    return {restored:restored.at(-1),duplicates:replay.slice(log.length)}
  } finally {rmSync(dir,{recursive:true,force:true})}
}
// Same approval ID is replayed after loss, transfer and withdrawal.
const start=[e.approve,e.a,e.b,e.loss,e.approve]
const assigned=[...start,e.transfer,e.approve]
const withdrawn=[...assigned,e.withdraw,e.approve]
const reboot=restart(withdrawn)
const series=[...withdrawn,e.transfer,e.withdraw,e.approve,e.clearB,e.approve,e.fresh]
const trace=replayO(series)
function checkO(x,active,revision,first,applied){
  assert.deepEqual(x.active,active)
  assert.equal(x.revision,revision)
  assert.equal(x.verdict,first?'HOLD':'RELEASE_ELIGIBLE')
  assert.equal(x.applied,applied)
  verify(x,first)
}
const both=['A','B']
const after=['B']
const stages=[
 ['O1','both active',trace[2],both,3,'stops','APPLIED'],
 ['O2','issuer revoked',trace[3],both,4,'stops','APPLIED'],
 ['O3','transfer alone',trace[5],both,5,'stops','APPLIED'],
 ['O4','explicit withdrawal',trace[7],after,6,'stops','APPLIED'],
 ['O5','reconstructed after restart',reboot.restored,after,6,'stops','DUPLICATE'],
 ['O6','transfer replay',reboot.duplicates[0],after,6,'stops','DUPLICATE'],
 ['O7','withdrawal replay',reboot.duplicates[1],after,6,'stops','DUPLICATE'],
 ['O8','approval replay',reboot.duplicates[2],after,6,'stops','DUPLICATE'],
 ['O9','B cleared',trace[12],[],7,'approval','APPLIED'],
 ['O10','original approval reused',trace[13],[],7,'approval','DUPLICATE'],
 ['O11','fresh approval',trace[14],[],8,null,'APPLIED']
]
for(const [id,label,row,...expected] of stages)test(id+' '+label,()=>checkO(row,...expected))
const negative=[
 ['O12','withdraw before transfer',start,e.withdraw,'NO_AUTHORITY'],
 ['O13','missing authority path',assigned,{...e.withdraw,path:null},'NO_AUTHORITY'],
 ['O14','outside delegated stop',assigned,{...e.withdraw,stop:'B'},'NO_AUTHORITY'],
 ['O15','unsigned withdrawal',assigned,{...e.withdraw,verified:false},'INVALID_EVIDENCE'],
 ['O16','revoked issuer',assigned,{...e.withdraw,by:'finance'},'REVOKED'],
 ['O17','revoked successor',[...assigned,e.revokeC],e.withdraw,'REVOKED'],
 ['O18','wrong scope',assigned,{...e.withdraw,scope:{...e.withdraw.scope,version:3}},'INVALID_EVIDENCE'],
 ['O19','unrecognised rule',start,{...e.transfer,path:{...e.transfer.path,rule:'other'}},'INVALID_TRANSFER'],
 ['O20','no loss record',start.slice(0,3),e.transfer,'INVALID_TRANSFER'],
 ['O21','wrong delegator',assigned,{...e.withdraw,path:{...e.withdraw.path,delegator:'other'}},'NO_AUTHORITY'],
 ['O22','changed content under same ID',withdrawn,{...e.withdraw,stop:'B'},'ID_CONFLICT']
].map(([id,label,prefix,event,result])=>{
  const log=replayO([...prefix,event]),last=log.at(-1)
  test(id+' '+label,()=>checkO(last,id==='O22'?after:both,log.at(-2).revision,'stops',result))
  return {id,label,prefix:prefix.map(x=>x.id),row:last}
})
test('O23 same approval after every step',()=>{
  for(const i of [4,6,8]){
    checkO(trace[i],i===8?after:both,trace[i-1].revision,'stops','DUPLICATE')
    assert.equal(trace[i].approvalRef,i===8?null:e.approve.ref)
  }
  assert.deepEqual(trace.slice(9,12),reboot.duplicates)
})
const mutated={...trace[5],active:['B']}
test('O24 detect silent clearance even when verdict remains HOLD',()=>{
  assert.equal(mutated.verdict,'HOLD')
  assert.throws(()=>checkO(mutated,both,5,'stops','APPLIED'),assert.AssertionError)
})
afterTests(()=>{
  const json=JSON.stringify({fixture:'fictional-cnc-001',N:n,O:{trace,reboot,
    stages:stages.map(([id,label,row])=>({id,label,seq:row.seq})),negative,
    additional:['O23 approval replay at seq 5,7,9','O24 corrupt active set at seq 6'],
    negativeControl:{seq:6,expected:both,injected:mutated.active,verdict:mutated.verdict}}},null,2)
  const file=new URL('test-no-evidence.json',import.meta.url)
  if(process.argv.includes('--evidence')) writeFileSync(file,json,{flag:'wx'})
  if(process.argv.includes('--compare')) assert.equal(readFileSync(file,'utf8')===json,true)
})
