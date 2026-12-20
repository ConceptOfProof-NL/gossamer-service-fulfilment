import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {runK} from '../examples/cnc-manufacturing/test-k.mjs'
import {runL} from '../examples/cnc-manufacturing/test-l.mjs'
import {runM} from '../examples/cnc-manufacturing/test-m.mjs'

test('K · race the same two operations on separate connections',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'cnc-race-'))
  try{
    const {results}=await runK(join(dir,'orders.sqlite'))
    assert.equal(results.length,102)
    assert.deepEqual(results.slice(0,2).map(x=>x.log[0].op),['reject','release'])
    for(const {receipts,log} of results){
      assert.equal(log.length,5)
      assert.equal(log.filter(x=>x.out==='RELEASED').length,receipts.length)
      assert.equal(log[1].state.declined,1)
      assert.equal(log[1].state.rev,receipts.length?3:2)
      assert.equal(log[2].receipt,receipts[0]?.receipt??null)
      assert.equal(log[4].receipt,null)
    }
    const n=results.slice(2).filter(x=>x.log[0].op==='reject').length
    t.diagnostic('100 free races. Rejection first '+n+', release first '+(100-n)+'.')
  }finally{rmSync(dir,{recursive:true,force:true,maxRetries:3})}
})

const l=runL()
for(const x of l.results)test(x.id+' · '+x.list.map(c=>c.clause).join(', ')+' · '+x.verdict,()=>{
  assert.equal(x.check.result,x.id==='L1'?'RELEASED':'HELD')
  if(x.verdict==='EQUIVALENT'&&x.id!=='L1')assert.equal(x.afterReview.authority.step,'REQUEST_APPROVAL')
  assert.equal(x.needsReview,['L9','L10','L12'].includes(x.id))
  assert.equal(x.freshApproval,['L5','L6','L7','L8','L11','L12'].includes(x.id))
})
test('L · unchanged and newly approved records pass',()=>{
  assert.deepEqual(l.controls.map(c=>c.result),['RELEASED','RELEASED'])
})
for(const x of runM().results)test(x.id+' · '+x.log.map(e=>e.key).join(' → '),()=>{
  assert.equal(x.log.at(-1).eligible,['M7','M11','M12'].includes(x.id))
  for(const [i,e] of x.log.entries()){
    assert.equal(e.seq,i+1)
    if(e.eligible)assert.equal(e.step,'RELEASE')
    if(e.grounds.length)assert.equal(e.eligible,false)
    if(e.applied==='DUPLICATE')assert.equal(e.revision,x.log[i-1].revision)
  }
})
