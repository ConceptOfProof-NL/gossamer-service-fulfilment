import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cases,choices,checkCase,recount} from '../examples/cnc-manufacturing/approval/verify.mjs'
for(const item of cases)test(item.id+' '+item.name,()=>checkCase(item))
test('R: full series and final eligibility',()=>{
 assert.deepEqual(cases.map(s=>s.id),Array.from({length:49},(_,i)=>'R'+String(i+1).padStart(2,'0')))
 assert.deepEqual(cases.filter(checkCase).map(c=>c.id),['R01','R28','R31','R34','R38','R39'])
})
test('R: change the policy alone for four pairs',()=>{
 for(const num of [25,27,29,46]){
   const [a,b]=cases.slice(num-1,num+1)
   assert.deepEqual(a.steps.map(s=>s.event),b.steps.map(s=>s.event))
   assert.notEqual(a.policy,b.policy)
   assert.equal(checkCase(a),false)
   assert.equal(checkCase(b),num===27)
 }
})
test('R: suspension preserves consent',()=>{
 for(const c of cases.slice(45))assert.equal(c.steps.at(-1).approval,'approval-5')
})
test('R2: observed and paired results',()=>{
 const {table,prevented,safeUnchanged}=recount()
 assert.deepEqual(Object.values(table).map(r=>[r.n,r.correct,r.unauthorised,r.blocked,r.unauthorisedChanges,r.validAdvances]),
   [[40,24,15,0,15,3],[40,35,5,0,5,4],[40,35,5,5,0,4]])
 assert.deepEqual([prevented,safeUnchanged],[25,95])
})
test('R2: incomplete, duplicate, or changed outcomes fail',()=>{
 assert.throws(()=>recount(choices.slice(1)))
 assert.throws(()=>recount([...choices,choices[0]]))
 const rows=structuredClone(choices)
 rows.find(r=>r.blocked).observed='NEXT_REVIEW_QUEUE'
 assert.throws(()=>recount(rows))
})
test('R2: a safe alternative can miss the target',()=>{
 const r=choices.find(r=>r.scenario==='09'&&r.move==='REQUEST_REVIEW')
 assert.equal(r.replayBlocked,false)
 assert.equal(r.replayWith,'REQUEST_REVIEW')
})
