import {test} from 'node:test'
import assert from 'node:assert/strict'
import {q,replayQ,pathQ} from '../examples/cnc-manufacturing/test-q.mjs'
import {policies,replayS,assigned,start,controls as reg,pending,freshB,cases} from '../examples/cnc-manufacturing/test-s.mjs'

const end=(p,log)=>replayS(p,log).at(-1)
const state=({seq,input,status,registerCheck,expectedRevision,...snapshot})=>snapshot
const summary=r=>[r.status,r.active,r.decisionRevision,r.verdict]
const blocked=(p,log,status)=>{
  const trace=replayS(p,log)
  const row=trace.at(-1)
  assert.equal(row.status,status)
  assert.deepEqual(state(row),state(trace.at(-2)))
  assert.equal(row.verdict,'HOLD')
  return row
}
const stale='AUTHORITY_REVISION_MISMATCH'
const permute=a=>a.length?a.flatMap((x,i)=>permute(a.filter((_,k)=>k!==i)).map(rest=>[x,...rest])):[[]]
test('stop B has its own moving revision when its grant is replaced',()=>{
  const pendingB=freshB('stop')
  const changed=[...assigned,reg.renewB]
  const result=blocked('stop',[...changed,pendingB],stale)
  assert.deepEqual(result.local,{A:2,B:1})
  assert.equal(end('stop',[...changed,q.withdraw]).status,'APPLIED')
  const fresh={...pendingB,attempt:'replacement',authorityRevision:1}
  assert.deepEqual(summary(end('stop',[...changed,pendingB,fresh])),['APPLIED',['A'],4,'HOLD'])
})
test('stop B: same pre-transfer request, shared revocation changes the outcome',()=>{
  const b=pending('stop')
  assert.equal(end('stop',[...assigned,b]).status,'APPLIED')
  for(const denial of [reg.denyB,reg.denyBoth]) {
    const r=blocked('stop',[...assigned,denial,b],'SHARED_REVOCATION')
    assert.equal(r.expectedRevision,b.authorityRevision)
  }
})
test('order arm agrees with Q at every original transition',()=>{
  const direct=replayQ(pathQ)
  replayS('order',pathQ).forEach((r,i)=>{
    for (const k of ['status','active','authorityRevision','decisionRevision','approvalRef','verdict','first_blocking_gate'])
      assert.deepEqual(r[k],direct[i][k])
  })
})
test('S1 direct Q confirms transfer alone invalidates the previously valid request',()=>{
  assert.equal(replayQ([...start,pending('order')]).at(-1).status,'APPLIED')
  assert.equal(replayQ(cases('order').S1).at(-1).status,stale)
})
for(const p of policies) {
  const c=cases(p),b=freshB(p)
  test(p+' S1 isolate A transfer',()=>{
    assert.deepEqual(summary(end(p,[...start,pending(p)])),['APPLIED',['A'],4,'HOLD'])
    const row=end(p,c.S1)
    assert.deepEqual(row.local,{A:2,B:0})
    assert.equal(row.authorityRevision,2)
    if(p==='order') blocked(p,c.S1,stale)
    else {
      assert.deepEqual(summary(row),['APPLIED',['A'],4,'HOLD'])
      assert.equal(row.approvalRef,null)
      assert.equal(row.registerCheck,'CLEAR')
    }
  })
  test(p+' S2 matching binding cannot override a revoked B actor',()=>{
    const row=blocked(p,c.S2,'SHARED_REVOCATION')
    assert.equal(row.expectedRevision,b.authorityRevision)
    assert.equal(row.registerCheck,'REVOKED')
    assert.deepEqual(summary(end(p,[...assigned,reg.denyB,q.withdraw])),['APPLIED',['B'],4,'HOLD'])
  })
  test(p+' S3 shared denial stops C and technical separately',()=>{
    for(const n of [1,2]) blocked(p,c.S3.slice(0,assigned.length+1+n),'SHARED_REVOCATION')
  })
  test(p+' S4 stale A',()=>blocked(p,c.S4,stale))
  test(p+' S5 duplicates change neither stop nor buyer approval twice',()=>{
    const tail=replayS(p,c.S5).slice(-5)
    assert.deepEqual(tail.map(r=>[r.status,r.decisionRevision]),[['APPLIED',4],['APPLIED',5],['DUPLICATE',5],['APPLIED',6],['DUPLICATE',6]])
    assert.deepEqual(tail.map(r=>r.verdict),['HOLD','HOLD','HOLD','RELEASE_ELIGIBLE','RELEASE_ELIGIBLE'])
    assert.deepEqual(state(tail[1]),state(tail[2]))
    assert.deepEqual(state(tail[3]),state(tail[4]))
  })
  test(p+' S6 offline, restore, fresh attempt required',()=>{
    blocked(p,c.S6,'REGISTER_UNAVAILABLE')
    const restored=[...c.S6,reg.restore]
    blocked(p,[...restored,b],'DUPLICATE')
    assert.deepEqual(summary(end(p,[...restored,{...b,attempt:'retry-B'}])),['APPLIED',['A'],4,'HOLD'])
  })
  test(p+' full path after transfer still requires fresh buyer approval',()=>{
    const prefix=p==='order'?[...c.S1,{...b,attempt:'new-B'}]:c.S1
    const both=[...prefix,q.withdraw]
    assert.deepEqual(summary(end(p,both)),['APPLIED',[],5,'HOLD'])
    blocked(p,[...both,{...q.fresh,decisionRevision:4}],'DECISION_REVISION_MISMATCH')
    assert.deepEqual(summary(end(p,[...both,q.fresh])),['APPLIED',[],6,'RELEASE_ELIGIBLE'])
  })
  test(p+' same attempt ID cannot change binding',()=>blocked(p,[...c.S4,q.withdraw],'ID_CONFLICT'))
  test(p+' invalid scope fails',()=>blocked(p,[...assigned,{...b,scope:{...b.scope,version:3}}],'INVALID_FIXTURE'))
  test(p+' actual Q revocation of successor C with current version',()=>blocked(p,[...assigned,q.revokeC,{...q.withdraw,authorityRevision:3}],'REVOKED'))
  test(p+' new attempt ID cannot remove the same stop twice',()=>blocked(p,[...assigned,b,{...b,attempt:'second'}],'DUPLICATE'))
  test(p+' negative control without external denial clears B',()=>{
    assert.deepEqual(summary(end(p,c.S2.filter(r=>!r.register))),['APPLIED',['A'],4,'HOLD'])
  })
  for(const order of permute([q.transfer,reg.denyB,pending(p)])){
    test(p+' interleaving '+order.map(e=>e.id).join('/'),()=>{
      const i=order.findIndex(e=>e.id===b.id)
      const before=order.slice(0,i)
      const mismatch=p==='order' && before.includes(q.transfer)
      const denied=before.includes(reg.denyB)
      const trace=replayS(p,[...start,...order])
      const row=trace[start.length+i]
      assert.equal(row.status,mismatch?stale:denied?'SHARED_REVOCATION':'APPLIED')
      assert.deepEqual(trace.at(-1).active,mismatch||denied?['A','B']:['A'])
      assert.equal(trace.at(-1).verdict,'HOLD')
    })
  }
  for(const count of [6,7]) for(const order of permute([q.transfer,q.withdraw,q.approve])){
    test(p+' replay after step '+count+' '+order.map(e=>e.id).join('/'),()=>{
      const prefix=[...assigned,q.withdraw,b].slice(0,count)
      const trace=replayS(p,[...prefix,...order])
      for(const row of trace.slice(count)){
        assert.equal(row.status,'DUPLICATE')
        assert.deepEqual(state(row),state(trace[count-1]))
      }
    })
  }
}
