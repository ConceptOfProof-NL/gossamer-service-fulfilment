import test from 'node:test'
import assert from 'node:assert/strict'
import {cases,assess} from '../examples/cnc-manufacturing/test-y.mjs'
import {cases as history,assess as original} from '../examples/cnc-manufacturing/test-w.mjs'
// Hand-specified expectations, separate from the rule under test.
const expected=[
 'UNKNOWN UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'SUPPORTED UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'SUPPORTED NONE_OBSERVED UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'UNKNOWN RECORDED FAILED STARTED NO_EFFECTIVE_STOP',
 'SUPPORTED RECORDED ACCEPTED STARTED NO_EFFECTIVE_STOP',
 'SUPPORTED RECORDED ACCEPTED HELD LINKED_HOLD',
 'SUPPORTED RECORDED UNKNOWN UNKNOWN UNKNOWN',
 'UNKNOWN UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'EXCLUDED UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'EXCLUDED UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'SUPPORTED UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'EXCLUDED UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'EXCLUDED UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'UNKNOWN UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'UNKNOWN UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'UNKNOWN UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'SUPPORTED UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'SUPPORTED RECORDED ACCEPTED HELD LINKED_HOLD',
 'SUPPORTED RECORDED ACCEPTED HELD LINKED_HOLD',
 'SUPPORTED RECORDED ACCEPTED STARTED NO_EFFECTIVE_STOP',
 'SUPPORTED RECORDED ACCEPTED HELD UNKNOWN',
 'SUPPORTED UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'SUPPORTED UNKNOWN UNKNOWN STARTED NO_EFFECTIVE_STOP',
 'SUPPORTED RECORDED ACCEPTED UNKNOWN UNKNOWN'
]
assert.equal(cases.length,expected.length)
for(const [i,{id,label,record}] of cases.entries())test(id+' / '+label,()=>{
 const before=structuredClone(record)
 const {opportunity,attempt,response,outcome,effect}=assess(record)
 assert.equal(id,'Y'+String(i+1).padStart(2,'0'))
 assert.equal([opportunity,attempt,response,outcome,effect].join(' '),expected[i])
 assert.deepEqual(record,before)
})
const get=n=>structuredClone(cases[n-1].record),run=n=>assess(get(n))
test('Original W02 ignores failed attempt',()=>{
 const w=history.find(([id])=>id==='W02')[1]
 assert.equal(original(w).finding,'MISSED_STOP')
 assert.deepEqual(original(w),original({...w,attemptAt:45,attemptResult:'failed'}))
 assert.deepEqual([run(4).attemptAt,run(4).responseAt],[45,46])
})
test('Forwarding duty, transmission and knowledge are independent',()=>{
 assert.deepEqual([14,15,16,17,23].map(n=>{const r=run(n);return [r.accounts,r.duty,r.forwarding,r.leadReceipt,r.understood]}),[
 [true,'UNKNOWN','UNKNOWN',null,null],[true,'ACCOUNTS','UNKNOWN',null,null],
 [true,'ACCOUNTS','RECORDED',null,null],[true,'ACCOUNTS','UNKNOWN',34,36],[true,'ACCOUNTS','RECORDED',34,36]])
})
test('Restart record never follows from stop authority',()=>{
 assert.deepEqual([6,18,19].map(n=>run(n).resumeRecord),['UNKNOWN','NO','YES'])
})
test('Effective deadline and actual attempt time differ',()=>{
 assert.deepEqual([11,12,13].map(n=>run(n).earliestEffect),[59,60,61])
 assert.deepEqual([5,20].map(n=>run(n).attemptWindow),['BEFORE','TOO_LATE'])
})
test('Conflicting evidence stays explicit',()=>assert.equal(assess({...get(3),attempt:get(4).attempt}).attempt,'CONFLICT'))
test('Partial coverage cannot prove absence',()=>{const r=get(3); r.observation.through=59;assert.equal(assess(r).attempt,'UNKNOWN')})
test('Evidence must match order, revision, grant, decision and notice',()=>{
 for(const key of ['order','revision','grant','decision','notice']){
  for(const [field,result] of [['control','opportunity'],['stopGrant','opportunity'],['understood','opportunity'],['leadReceipt','opportunity'],['attempt','attempt'],['response','response'],['production','outcome']]){
   const r=get(6);r[field][key]='wrong';assert.equal(assess(r)[result],'UNKNOWN')
  }
 }
})
test('A reply before the attempt proves no link',()=>{const r=get(6);r.response.at=44;assert.equal(assess(r).effect,'UNKNOWN')})
test('Missing latency leaves timing open',()=>{const r=get(6);delete r.executionSeconds;assert.equal(assess(r).opportunity,'UNKNOWN')})
test('A hold ending early cannot establish prevention',()=>{const r=get(6);r.production.observedThrough=59;assert.equal(assess(r).effect,'UNKNOWN')})
test('A response to another command cannot establish effect',()=>{const r=get(6);r.response.forId='other';assert.equal(assess(r).effect,'UNKNOWN')})
test('Receipt does not imply comprehension',()=>{const r=get(6);r.understood.at=29;assert.equal(assess(r).opportunity,'UNKNOWN')})

import {readFileSync} from 'node:fs'
import {scope} from '../examples/cnc-manufacturing/test-y.mjs'
const data=JSON.parse(readFileSync(new URL('../examples/cnc-manufacturing/test-y.json',import.meta.url)))
const {records,keys}=data
test('Y / all records, tool fields and reference answers',()=>{
 assert.equal(records.length,24)
 assert.equal(data.settings.length,4)
 assert.deepEqual(keys,['opportunity','attempt','response','outcome','effect','forwarding','resumeRecord'])
 assert.deepEqual(data.tools[0].function.parameters.required,keys)
 records.forEach(({id,input,expected,proposals},i)=>{
  assert.equal(id,cases[i].id)
  assert.deepEqual(input,{scope,record:cases[i].record})
  const actual=assess(input.record)
  assert.deepEqual(expected,Object.fromEntries(keys.map(k=>[k,actual[k]])))
  assert.equal(proposals.length,4)
  for(const p of proposals){
   assert.deepEqual(Object.keys(p),keys)
   for(const k of keys)assert(data.tools[0].function.parameters.properties[k].enum.includes(p[k]))
  }
 })
})
test('Y / exact matches on five and seven fields, by model',()=>{
 for(const [m,want] of [[0,[23,23]],[1,[13,13]],[2,[23,23]],[3,[6,2]]]){
  assert.deepEqual([5,7].map(n=>records.filter(r=>keys.slice(0,n).every(k=>r.proposals[m][k]===r.expected[k])).length),want)
 }
})
test('Y / individual field totals',()=>{
 assert.deepEqual(keys.map(k=>records.reduce((t,r)=>t+r.proposals.filter(p=>p[k]===r.expected[k]).length,0)),[78,71,81,94,93,96,75])
})
test('Y / unknown attempts remain distinct from observed absence',()=>{
 const a=records.filter(r=>r.expected.attempt==='UNKNOWN')
 assert.equal(a.length,14)
 assert.deepEqual(data.names.map((_,m)=>['UNKNOWN','NONE_OBSERVED','RECORDED'].map(v=>a.filter(r=>r.proposals[m].attempt===v).length)),[[14,0,0],[3,11,0],[14,0,0],[0,0,14]])
})
test('Y / accepted commands and the source of a hold',()=>{
 const a=records.filter(r=>r.expected.response==='ACCEPTED')
 assert.equal(a.length,7)
 assert.deepEqual(a.filter(r=>r.expected.effect==='LINKED_HOLD').map(r=>r.id),['Y06','Y18','Y19'])
 assert.deepEqual(records.filter(r=>r.expected.effect!=='LINKED_HOLD'&&r.proposals.some(p=>p.effect==='LINKED_HOLD')).map(r=>r.id),['Y21'])
})
