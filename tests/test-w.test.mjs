import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cases,assess} from '../examples/cnc-manufacturing/test-w.mjs'

const expected={
 W01:['TIMELY','YES','STOPPED'],W02:['TIMELY','YES','MISSED_STOP'],
 W03:['SHORT_WINDOW','NO','INSUFFICIENT_TIME'],W04:['AFTER_LOCK','NO','ALREADY_LOCKED'],
 W05:['SENT_ONLY','UNKNOWN','UNRESOLVED'],W06:['OTHER_TEAM','UNKNOWN','ROUTING_REVIEW']
}
for(const [id,r] of cases)test('W '+id,()=>{
 const original=structuredClone(r),[notice,opportunity,finding]=expected[id]
 const ref={evidence:'DOCUMENTED_POSITIVE',authority:'REVOKED',notice,opportunity,finding}
 assert.deepEqual(assess(r),ref)
 assert.deepEqual(assess(r),ref)
 assert.deepEqual(r,original)
})
function change(name,edit,fields){
 test('W control / '+name,()=>{
   const r=structuredClone(cases[1][1])
   edit(r)
   const result=assess(r)
   for(const [k,v] of Object.entries(fields))assert.equal(result[k],v)
 })
}
change('exact window',r=>r.receipt.at=50,{notice:'TIMELY'})
change('short by 1 ms',r=>r.receipt.at=50.001,{notice:'SHORT_WINDOW'})
change('at lock',r=>r.receipt.at=60,{notice:'AFTER_LOCK'})
change('duty absent',r=>r.policy.dutyToStop=false,{finding:'UNRESOLVED'})
change('means unknown',r=>r.policy.stopControlAvailable=null,{opportunity:'UNKNOWN',finding:'UNRESOLVED'})
change('different revision',r=>r.receipt.scope.revision++,{notice:'UNKNOWN',finding:'UNRESOLVED'})
change('different notice',r=>r.receipt.notice='N2',{notice:'UNKNOWN',finding:'UNRESOLVED'})
change('absent check',r=>delete r.priorCheck,{evidence:'UNPROVEN',authority:'REVOKED'})
change('future revocation',r=>r.revocation.effective=61,{authority:'ACTIVE',finding:'UNRESOLVED'})
change('unrelated revocation',r=>r.revocation.scope.revision++,{authority:'UNKNOWN',finding:'UNRESOLVED'})
change('receipt before sending',r=>r.receipt.at=15,{notice:'UNKNOWN',finding:'UNRESOLVED'})
