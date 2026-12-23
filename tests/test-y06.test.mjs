import test from 'node:test'
import assert from 'node:assert/strict'
import { variants, review, report, timeline } from '../examples/cnc-manufacturing/test-y06.mjs'

const A = variants['Y06-A'], B = variants['Y06-B']
const expectedA = {
  nativeCommandLink:'SUPPORTED', withinExecutionWindow:'SUPPORTED',
  sameHoldThroughLock:'SUPPORTED', holdAppliedForCommand:'SUPPORTED',
  beforeAttempt:'CLEAR', competingRecords:'NONE_IN_WINDOW',
  atLockWithoutCommandHold:'NO_OTHER_HOLD_LISTED', distinctTransition:'CLEAR_TO_HELD',
  wouldStartWithoutCommand:'UNKNOWN'
}
const expectedB = {
  ...expectedA, beforeAttempt:'ALREADY_HELD', competingRecords:'PRESENT',
  atLockWithoutCommandHold:'OTHER_INDEPENDENT_HOLD', distinctTransition:'ADDITIONAL_HOLD',
  wouldStartWithoutCommand:'NO_UNDER_FIXTURE_RULES'
}
const change = (r,k,patch) => ({...r,[k]:{...r[k],...patch}})
const material = patch => change(B,'journal',{otherHolds:[{...B.journal.otherHolds[0],...patch}]})

test('one difference only, an independent material hold from 44 through 60',()=>{
  assert.deepEqual(change(B,'journal',{otherHolds:[]}),A)
  assert.deepEqual(timeline(B,true).map(x=>x.activeHoldIds),Array(5).fill(['material-1']))
})
test('published assessment identical for original, A and B',()=>{
  const {original,variants}=report()
  assert.equal(original.published.effect,'LINKED_HOLD')
  for(const v of variants) assert.deepEqual(v.published,original.published)
})
test('original Y06 establishes timing but lacks provenance, continuity and pre-state',()=>{
  const {withinExecutionWindow,...other} = report().original.review
  assert.equal(withinExecutionWindow,'SUPPORTED')
  for(const value of Object.values(other)) assert.equal(value,'UNKNOWN')
})
test('A records one transition, without inferring an inevitable start',()=>{
  assert.deepEqual(review(A),expectedA)
  assert.deepEqual(timeline(A).map(x=>x.activeHoldIds),[[],[],[],['hold-1'],['hold-1']])
  assert.ok(timeline(A,true).every(x=>x.activeHoldIds.length===0))
})
test('B retains both holds and the operator command link',()=>{
  assert.deepEqual(review(B),expectedB)
  assert.deepEqual(timeline(B).at(-1).activeHoldIds,['material-1','hold-1'])
})
test('retrospective IDs, late writes or wrong references cannot support linkage',()=>{
  for(const patch of [{idOrigin:'matched-later'},{writtenAt:59},{forId:'stop-2'},{writtenBy:'analyst'}])
    assert.equal(review(change(A,'production',patch)).holdAppliedForCommand,'UNKNOWN')
  assert.equal(review(change(A,'attempt',{idCreatedAt:47})).holdAppliedForCommand,'UNKNOWN')
})
test('hold must follow acceptance and respect the execution budget from the attempt',()=>{
  for(const at of [45,46,49,60]){
    const r=change(change(A,'production',{at,writtenAt:at}),'trace',{from:at})
    assert.equal(review(r).holdAppliedForCommand,'UNKNOWN')
  }
  assert.equal(review(change(A,'response',{result:'FAILED'})).holdAppliedForCommand,'UNKNOWN')
})
test('a different or interrupted hold does not establish continuity',()=>{
  for(const patch of [{holdId:'other'},{through:59},{from:49},{uninterrupted:false},{source:'controller'}])
    assert.equal(review(change(B,'trace',patch)).holdAppliedForCommand,'UNKNOWN')
})
test('a missing or incomplete inventory cannot support absence of competing holds',()=>{
  for(const patch of [{complete:false},{from:46},{through:59},{finalizedAt:60},{otherRequests:null},{otherHolds:null}]){
    const out=review(change(A,'journal',patch))
    assert.equal(out.distinctTransition,'UNKNOWN')
    assert.equal(out.beforeAttempt,'UNKNOWN')
    assert.equal(out.holdAppliedForCommand,'SUPPORTED')
  }
})
test('all evidence must match the order, revision, grant, decision and notice',()=>{
  for(const key of ['order','revision','grant','decision','notice']){
    for(const field of ['attempt','response','production','trace'])
      assert.equal(review(change(A,field,{[key]:'wrong'})).holdAppliedForCommand,'UNKNOWN')
    assert.equal(review(material({[key]:'wrong'})).wouldStartWithoutCommand,'UNKNOWN')
    assert.equal(review(change(B,'journal',{[key]:'wrong'})).beforeAttempt,'UNKNOWN')
  }
})
test('a hold ending at 59 leaves no documented competing hold at lock',()=>{
  const out=review(material({through:59}))
  assert.equal(out.beforeAttempt,'ALREADY_HELD')
  assert.equal(out.atLockWithoutCommandHold,'NO_OTHER_HOLD_LISTED')
  assert.equal(out.wouldStartWithoutCommand,'UNKNOWN')
})
test('a competing hold without independence cannot establish the counterfactual',()=>{
  assert.equal(review(material({independentOf:null})).wouldStartWithoutCommand,'UNKNOWN')
})
test('a later material hold may still block at 60 despite a clear pre-state',()=>{
  const out=review(material({from:52}))
  assert.equal(out.beforeAttempt,'CLEAR')
  assert.equal(out.atLockWithoutCommandHold,'OTHER_INDEPENDENT_HOLD')
  assert.equal(out.competingRecords,'PRESENT')
})
test('a second request stays distinct from a second confirmed hold',()=>{
  const other={...A.attempt,id:'stop-2',at:47,idCreatedAt:47}
  const out=review(change(A,'journal',{otherRequests:[other]}))
  assert.equal(out.competingRecords,'PRESENT')
  assert.equal(out.atLockWithoutCommandHold,'UNKNOWN')
  assert.equal(out.holdAppliedForCommand,'SUPPORTED')
  assert.equal(out.wouldStartWithoutCommand,'UNKNOWN')
})
