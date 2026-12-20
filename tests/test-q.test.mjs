import { test } from 'node:test'
import assert from 'node:assert/strict'
import { q, pathQ, replayQ } from '../examples/cnc-manufacturing/test-q.mjs'

const end = log => replayQ(log).at(-1)
const state = ({seq,event,status,...snapshot}) => snapshot
const stop = 'HOLD'
const go = 'RELEASE_ELIGIBLE'
const expected = [
  [0,1,[],q.approve.ref,go],
  [0,2,['A'],q.approve.ref,stop],
  [0,3,['A','B'],q.approve.ref,stop],
  [1,3,['A','B'],q.approve.ref,stop],
  [2,3,['A','B'],q.approve.ref,stop],
  [2,4,['B'],null,stop],
  [2,5,[],null,stop],
  [2,6,[],q.fresh.ref,go]
]
function checkTransition(i,r) {
  const row=expected[i]
  assert.equal(r.status,'APPLIED')
  assert.deepEqual([r.authorityRevision,r.decisionRevision,r.active,r.approvalRef,r.verdict],row)
  assert.deepEqual(r.revoked,i>=3?['finance']:[])
  assert.deepEqual(r.transfer,i>=4?q.transfer.path:null)
  assert.equal(r.first_blocking_gate,row[2].length?'stops':row[3]?null:'approval')
}
for (const i of expected.keys()) test('Q transition '+pathQ[i].id,()=>{
  checkTransition(i,end(pathQ.slice(0,i+1)))
})

const permute = a => a.length ? a.flatMap((e,i)=>
  permute(a.filter((_,k)=>k!==i)).map(rest=>[e,...rest])) : [[]]
const permutations = permute([q.transfer,q.withdraw,q.approve])
assert.equal(new Set(permutations.map(a=>a.map(e=>e.id).join('/'))).size,6)
for (const count of [6,7]) for (const order of permutations) {
  test('Q after '+pathQ[count-1].id+' replay '+order.map(e=>e.id).join('/'),()=>{
    const prefix=pathQ.slice(0,count)
    const snapshot=state(end(prefix))
    const trace=replayQ([...prefix,...order])
    for(const entry of trace.slice(count)){
      assert.equal(entry.status,'DUPLICATE')
      assert.deepEqual(state(entry),snapshot)
    }
    const restored=JSON.parse(JSON.stringify([...prefix,...order]))
    assert.deepEqual(replayQ(restored),trace)
    const next=end([...restored,...pathQ.slice(count)])
    assert.equal(next.verdict,go)
    assert.equal(next.decisionRevision,6)
  })
}

const assigned=pathQ.slice(0,5)
const cleared=pathQ.slice(0,7)
const cases=[
  ['stale authority',assigned,{...q.withdraw,authorityRevision:1},'AUTHORITY_REVISION_MISMATCH'],
  ['future authority',assigned,{...q.withdraw,authorityRevision:3},'AUTHORITY_REVISION_MISMATCH'],
  ['missing authority',assigned,{...q.withdraw,authorityRevision:undefined},'AUTHORITY_REVISION_MISMATCH'],
  ['wrong type',assigned,{...q.withdraw,authorityRevision:'2'},'AUTHORITY_REVISION_MISMATCH'],
  ['before transfer',pathQ.slice(0,4),{...q.withdraw,authorityRevision:1},'NO_AUTHORITY'],
  ['after revocation',[...assigned,q.revokeC],q.withdraw,'AUTHORITY_REVISION_MISMATCH'],
  ['revoked with current revision',[...assigned,q.revokeC],{...q.withdraw,authorityRevision:3},'REVOKED'],
  ['wrong scope',assigned,{...q.withdraw,scope:{...q.withdraw.scope,version:3}},'INVALID_FIXTURE'],
  ['unverified',assigned,{...q.withdraw,verified:false},'INVALID_FIXTURE'],
  ['wrong successor',assigned,{...q.withdraw,by:'technical'},'INVALID_FIXTURE'],
  ['same ID different binding',cleared,{...q.withdraw,authorityRevision:1},'ID_CONFLICT'],
  ['transfer conflict',cleared,{...q.transfer,path:null},'ID_CONFLICT'],
  ['old approval',cleared,q.approve,'DUPLICATE'],
  ['approval for earlier record',cleared,{...q.fresh,decisionRevision:4},'DECISION_REVISION_MISMATCH'],
  ['approval without version',cleared,{...q.fresh,decisionRevision:undefined},'DECISION_REVISION_MISMATCH'],
  ['premature approval',pathQ.slice(0,6),{...q.fresh,decisionRevision:4},'ACTIVE_STOP'],
  ['approval replay after eligibility',pathQ,q.fresh,'DUPLICATE'],
  ['rejected early withdrawal cannot mature',[...pathQ.slice(0,4),q.withdraw,q.transfer],q.withdraw,'DUPLICATE'],
  ['rejected early approval cannot mature',[...pathQ.slice(0,6),q.fresh,q.clearB],q.fresh,'DUPLICATE']
]
for (const [name,prefix,attempt,reason] of cases) test('Q '+name,()=>{
  const last=end([...prefix,attempt])
  assert.equal(last.status,reason)
  assert.deepEqual(state(last),state(end(prefix)))
  if(prefix!==pathQ) assert.equal(last.verdict,stop)
})

test('Q replay before and after each transition keeps both clocks unchanged',()=>{
  const doubled=replayQ(pathQ.flatMap(e=>[e,e]))
  for(const [i,row] of replayQ(pathQ).entries()){
    assert.equal(doubled[i*2+1].status,'DUPLICATE')
    assert.deepEqual(state(doubled[i*2+1]),state(row))
  }
})
test('Q deliberate mutation of authority revision is detected despite unchanged HOLD',()=>{
  const transfer=end(assigned)
  assert.equal(transfer.verdict,stop)
  assert.throws(()=>checkTransition(4,{...transfer,authorityRevision:1}),assert.AssertionError)
})
