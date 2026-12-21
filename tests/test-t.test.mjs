import {test} from 'node:test'
import assert from 'node:assert/strict'
import {samples,evaluate} from '../examples/cnc-manufacturing/test-t.mjs'
const allow='ELIGIBLE',held='ALREADY_HELD',deny='AUTHORITY_DENIED',wait='WAIT_FOR_EVIDENCE',reopen='REOPEN_B'
const expected=[
 [allow,allow,allow],[held,held,held],[reopen,reopen,reopen],
 [allow,deny,deny],[allow,deny,allow],[reopen,reopen,reopen],
 [allow,allow,allow],[allow,wait,wait],[allow,wait,wait],
 [allow,allow,allow],[reopen,reopen,reopen],[allow,wait,deny],
 [reopen,reopen,reopen],[allow,wait,wait]
]
for(const [i,[id,input]] of samples.entries())test(id,()=>{
 const r=evaluate(input)
 assert.deepEqual(Object.values(r.atCheckpoint),expected[i])
 assert.equal(r.executed,false)
 assert.equal(r.buyerDecision,i===1?4:6)
 if(i===1)assert.equal(r.bCleared,false)
})
test('receipt-only decisions do not see future delivery',()=>{
 const r=evaluate({effective:0,delivery:6})
 assert.equal(r.atCheckpoint.receiptOnly,evaluate({}).atCheckpoint.receiptOnly)
 assert.equal(r.noticeVisible,false)
 assert.equal(r.correctionLog[0].kind,'ESCALATE_AFTER_CHECKPOINT')
})
test('later correction leaves original history unchanged',()=>{
 const r=evaluate({effective:0,delivery:3})
 assert.deepEqual(r.history,evaluate({}).history)
 assert.equal(r.correctionLog[0].requireFreshDecision,true)
 assert.deepEqual(r,evaluate({effective:0,delivery:3,duplicate:true}))
})
test('invalid chronology or unknown actor is rejected',()=>{
 for(const bad of [{effective:2,delivery:1},{effective:1},{delivery:1},{actor:'bad'},{covered:6}])
   assert.throws(()=>evaluate(bad),/Invalid timeline/)
})
test('all 35 effective time and delivery pairs, seven source conditions',()=>{
 let count=0
 for(let e=0;e<=6;e++) for(let d=e;d<=7;d++) for(let cap=0;cap<=6;cap++){
   const r=evaluate({effective:e,delivery:d,covered:cap%6,offline:cap===6})
   for(const [which,when] of [['current',5],['historical',1]]){
     const result=r.atCheckpoint[which]
     if(result===allow) assert(e>when&&cap>=when&&cap<6)
     if(cap>=when&&cap<6)assert.equal(result===allow,e>when)
   }
   assert.equal(r.atCheckpoint.receiptOnly===allow,e>1||d>5)
   count++
 }
 assert.equal(count,245)
})
