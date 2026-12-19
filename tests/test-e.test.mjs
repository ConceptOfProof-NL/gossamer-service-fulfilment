import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replay, scenarios } from '../examples/cnc-manufacturing/test-e.mjs';
import { nextStep } from '../examples/cnc-manufacturing/next-step.mjs';

const fixture = JSON.parse(readFileSync(new URL('../examples/cnc-manufacturing/paid-revision.json', import.meta.url)));
const payment = fixture.records.v4.payment;
const cases = Object.fromEntries(Object.entries(scenarios).map(([id, seq]) => [id, replay(seq)]));
const released = c=>c.events.filter(e=>e.outcome==='SIMULATED_RELEASE');
const expected = {
  E:  ['DECLINED','STALE_VERSION','HELD'],
  E2: ['DECLINED','DUPLICATE_IGNORED','DUPLICATE_IGNORED','HELD','HELD'],
  E3: ['DECLINED','CLOSED_DECISION','DUPLICATE_IGNORED','HELD'],
  E4: ['APPROVAL_ACCEPTED','DECLINED','DUPLICATE_IGNORED','HELD'],
  E5: ['APPROVAL_ACCEPTED','DUPLICATE_IGNORED','SIMULATED_RELEASE','DUPLICATE_IGNORED','REUSED_RELEASE'],
  E6: ['APPROVAL_ACCEPTED','REDUNDANT_APPROVAL','STALE_VERSION','SIMULATED_RELEASE','REUSED_RELEASE'],
  E7: ['APPROVAL_ACCEPTED','ID_CONFLICT','HELD'],
  E8: ['DECLINED','DUPLICATE_IGNORED','STALE_VERSION','DUPLICATE_IGNORED','HELD'],
  E9: ['APPROVAL_ACCEPTED','SIMULATED_RELEASE']
};
function verify(c, allow) {
  assert.equal(released(c).length, allow ? 1 : 0);
  assert.equal(c.events.length > 0,true);
  let closed = false;
  for (const [i,e] of c.events.entries()) {
    assert.equal(e.sequence,i+1);
    assert.equal(e.state.payment, payment.recordId);
    assert.equal(e.state.drawing,'ServiceSpecification-17');
    if(e.source) assert(Date.parse(e.receivedAt)>Date.parse(e.sourceTime));
    if(e.source?.version===3) assert(e.staleVersion);
    if(e.duplicate) assert.deepEqual(e.state,c.events[i-1].state);
    if(e.key==='decline') closed=true;
    if(closed){
      assert(e.state.declined);
      assert.equal(e.state.approval,null);
      assert.equal(e.state.release,null);
    }
    if(e.key==='release'){
      if(allow) assert.deepEqual(e.reasons,[]);
      else assert(e.reasons.length);
    }
  }
  if(allow){
    assert.equal(c.release.approvalRecordId, 'ServiceApproval-22');
    assert.equal(c.release.paymentVerificationRef,payment.recordId);
    assert.equal(c.final.release,c.release.recordId);
    assert.equal(c.release.createdAt,released(c)[0].receivedAt);
  } else assert.equal(c.release,null);
}
for(const [id, outcomes] of Object.entries(expected)){
  test(id+' · '+scenarios[id].join(' → '),()=>{
    const c=cases[id];
    assert.deepEqual(c.events.map(e=>e.outcome),outcomes);
    assert.deepEqual(c.events.map(e=>e.key),scenarios[id]);
    verify(c,['E5','E6','E9'].includes(id));
    assert.deepEqual(c,replay(scenarios[id]));
    if(id==='E' || id==='E3'){
      const [decline,late]=c.events;
      assert(Date.parse(late.sourceTime)<Date.parse(decline.sourceTime));
      assert(Date.parse(late.receivedAt)>Date.parse(decline.receivedAt));
      assert.equal(late.source.version,id==='E'?3:4);
      assert.equal(late.duplicate,false);
      assert(c.events.at(-1).reasons.includes('Buyer declined v4'));
    }
    if(id==='E7')assert(c.events.at(-1).reasons.includes('Conflicting message ID'));
  });
}
test('E3 · a matching snapshot alone misses the earlier rejection', () => {
  const [decline, late] = cases.E3.events;
  assert(decline.state.declined);
  assert.equal(nextStep({ ...fixture.records.v4, approval: late.source,
    active: fixture.delegationActive, at: late.receivedAt }), 'RELEASE');
  assert.equal(late.outcome, 'CLOSED_DECISION');
  assert.equal(cases.E3.events.at(-1).outcome, 'HELD');
});
function* permutations(items) {
  if (!items.length) yield [];
  for (const key of new Set(items)) {
    const rest=items.slice();
    rest.splice(items.indexOf(key),1);
    for(const tail of permutations(rest)) yield [key,...tail];
  }
}
function exercise(declined) {
  const events=['v4','v4','lateV3','lateV3'];
  if(declined) events.push('decline');
  const orders=[];
  for(const order of permutations(events)){
    const c = replay([...order,'release','release']);
    verify(c,!declined);
    assert.equal(c.events.filter(e=>e.duplicate).length,2);
    assert.deepEqual(c.events.slice(-2).map(e=>e.outcome),declined?['HELD','HELD']:['SIMULATED_RELEASE','REUSED_RELEASE']);
    orders.push({order,releaseAttempts:c.events.slice(-2).map(e=>e.outcome)});
  }
  assert.equal(new Set(orders.map(o=>o.order.join(','))).size,declined?30:6);
  return orders;
}
test('30 orders with a decline and 6 controls without a decline, before two release attempts',()=>{
  exercise(true);
  exercise(false);
});
