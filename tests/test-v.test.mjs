import test from 'node:test'
import assert from 'node:assert/strict'
import {cases,replay,pair} from '../examples/cnc-manufacturing/test-v.mjs'
import {check} from '../examples/cnc-manufacturing/dispatch.mjs'

const reasons=['complete','missing_check','owner','owner','decision','scope','scope','source','time_missing','late','outcome','negative','inconclusive','late','unordered','stale','decision','dispatch','complete','complete','complete','negative','before_decision','inverted']
const positive='DOCUMENTED_POSITIVE'
for(const [i,row] of cases.entries())test('V '+row.id+' '+row.label,()=>{
 const snapshot=structuredClone(row),t=check(row.testT)
 const a=replay(row)
 assert.equal(a.reason,reasons[i])
 assert.equal(a.evidence,[1,19,20,21].includes(i+1)?positive:[12,22].includes(i+1)?'DOCUMENTED_NEGATIVE':i===12?'DOCUMENTED_UNKNOWN':'UNPROVEN')
 assert.equal(a.buyer,i===16?'missing':i===21?'renew':'continues')
 assert.equal(a.current,i!==19)
 assert.equal(a.history,'VALID')
 assert.equal(a.dispatch,i===20?'INCIDENT':'RECORDED')
 assert.deepEqual(a.events,t.events)
 assert.equal(a.events.filter(e=>e.id==='dispatch-record').length,1)
 assert.equal(a.events.filter(e=>e.id==='incident').length,i===20?1:0)
 assert.equal(a.executed,false)
 assert.equal(a.retry,false)
 assert.deepEqual(row,snapshot)
})
function witness(n,name,accept,change=()=>{}){
 test('V witness '+name,()=>{
   const r=structuredClone(cases[n-1])
   if(n===21)r.check.recorded=13
   const before=replay(r),w=pair(r)
   change(w)
   const {reason,evidence,...history}=replay(r,w)
   assert.equal(before.evidence,'UNPROVEN')
   assert.equal(evidence,accept?positive:'UNPROVEN')
   assert.deepEqual({...history,reason:before.reason,evidence:before.evidence},before)
   assert.deepEqual(replay(r),before)
 })
}
witness(14,'export alone',false,w=>delete w.journal)
witness(14,'earlier entry',true)
witness(15,'tie alone',false,w=>delete w.journal)
witness(15,'tie with sequence',true)
witness(15,'reversed',false,w=>w.journal.order=49)
witness(15,'equal sequence',false,w=>w.journal.order=48)
witness(14,'wrong receipt',false,w=>w.report.entry='other')
witness(14,'different dispatch',false,w=>w.report.dispatch='other')
witness(14,'altered observation',false,w=>w.journal.observation.observed=11.35)
witness(14,'self report',false,w=>w.report.origin='supplier')
witness(14,'altered export',false,w=>w.report.observation.outcome='unknown')
witness(14,'missing export time',false,w=>delete w.report.generated)
witness(14,'late original entry',false,w=>w.journal.at=12)
witness(21,'incident retained',true)
