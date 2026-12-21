import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dispatchCases,check} from '../examples/cnc-manufacturing/dispatch.mjs'
const get=id=>structuredClone(dispatchCases.find(c=>c[0]===id)[2])
const original=check(get('D01')).events
for(const [id,title,input,status,history] of dispatchCases)test(id+' '+title,()=>{
  const before=structuredClone(input)
  const r=check(input)
  assert.deepEqual([r.status,r.history],[status,history])
  assert.deepEqual(r.events.slice(0,3),original)
  assert.equal(r.executed,false)
  assert.equal(r.retry,false)
  assert.deepEqual(r,check(input))
  assert.deepEqual(input,before)
  assert.equal(r.verification.at,13)
  assert.equal(r.verification.maxAge,1)
  if(status==='INCIDENT') {
    assert.equal(r.events.filter(e=>e.id==='incident').length,1)
    assert.equal(r.events.at(-1).dispatch,'dispatch-record')
    assert(!r.events.some(e=>e.id==='reinstate-B'))
  }
  if(history==='INVALID' && !input.sent)
    assert.equal(r.events.find(e=>e.id==='reinstate-B').withdrawal,original[0].id)
  if(history!=='INVALID') assert(!r.events.some(e=>e.id==='reinstate-B'))
})
test('unknowns and mismatched evidence cannot permit dispatch',()=>{
  assert.equal(check({}).status,'HOLD_UNKNOWN')
  for(const delta of [{source:'cache'},{observed:14},{covered:null},{state:'pending'},
    {scope:{}},{grant:'other'},{effective:10},{observed:null},{state:'revoked'}]){
    const f=get('D01')
    Object.assign(f.read,delta)
    assert.equal(check(f).status,'HOLD_UNKNOWN')
  }
})
test('conflicting times or contradictory evidence require review',()=>{
  for(const read of [get('D01').read,get('D03').read]){
    assert.equal(check({...get('D02'),read}).history,'UNKNOWN')
  }
})
test('age limit inclusive, coverage independently required',()=>{
  const f=get('D01')
  f.read.observed=12
  assert.equal(check(f).status,'ELIGIBLE')
  f.read.covered=12
  assert.equal(check(f).status,'HOLD_UNKNOWN')
})
test('no hindsight from a future notification',()=>{
  const f=get('D06')
  assert.deepEqual(check(f),check({read:f.read}))
  assert.deepEqual(check({...f,read:null}),check({read:null}))
})
test('delivery duplication and a prior dispatch never trigger a retry',()=>{
  assert.deepEqual(check(get('D05')),check(get('D16')))
  assert.equal(check({...get('D01'),sent:true}).status,'RECORDED')
})
test('recovery requires separately scoped evidence in order',()=>{
  for(const key of ['clear','approval','replacement','technical']){
    const f=get('D14')
    const event=f[key]??f.read[key]
    event.scope={...event.scope,version:99}
    assert.notEqual(check(f).status,'ELIGIBLE')
  }
  const f=get('D14')
  f.clear.at=11
  assert.equal(check(f).status,'REINSTATE')
  assert.deepEqual(check(get('D14')).events.slice(-3).map(e=>e.id),['reinstate-B','withdraw-B-new','approve-3'])
})
test('unrelated notice does not change B',()=>{
  const f=get('D02')
  f.notice.grant='other'
  assert.deepEqual(check({...get('D01'),notice:f.notice}),check(get('D01')))
})
test('revocation between withdrawal and dispatch affects dispatch alone',()=>{
  for(const time of [11.25,11.5,12]){
    const f=get('D05')
    f.notice.effective=f.read.effective=time
    assert.equal(check(f).history,'VALID')
    assert.equal(check(f).status,time<=11.5?'INCIDENT':'RECORDED')
  }
})
test('missing observation time on a relevant notice holds without rewriting B',()=>{
  const f=get('D02')
  delete f.notice.seen
  const r=check({notice:f.notice,read:get('D01').read})
  assert.equal(r.status,'HOLD_UNKNOWN')
  assert.deepEqual(r.events,original)
})
