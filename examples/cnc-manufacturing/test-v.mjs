// Public, synthetic replay. See TEST-V.md for fixture attribution and assumptions.
import {isDeepStrictEqual as equal} from 'node:util'
import {check} from './dispatch.mjs'

const baseline=check({sent:true})
const scope=baseline.events.find(e=>e.id==='approve-2').scope
const ref={source:'buyer-register',grant:'technical-B',scope}
const base={
 testT:{notice:{...ref,id:'revocation-1',effective:12,seen:12},sent:true,
   read:{...ref,observed:13,covered:13,state:'revoked',effective:12}},
 buyer:{id:'continuity-17',approval:'approve-2',at:11.05,scope,decision:'continues'},
 check:{...ref,owner:'supplier-release',decision:'continuity-17',observed:11.3125,recorded:11.375,outcome:'established',dispatch:'dispatch-record'},
 policy:{owner:'supplier-release',source:'buyer-register',maxAge:0.25}
}
const variations=[
 ['Complete evidence',()=>{}],
 ['No supplier record',r=>r.check=null],
 ['Owner missing',r=>delete r.check.owner],
 ['Buyer recorded the check',r=>r.check.owner='buyer'],
 ['Different buyer decision',r=>r.check.decision='continuity-18'],
 ['Different order',r=>r.check.scope.order='other-order'],
 ['Different revision',r=>r.check.scope.version=5],
 ['Cached source',r=>r.check.source='cache'],
 ['Observation time missing',r=>delete r.check.observed],
 ['Check after dispatch',r=>r.check.observed=r.check.recorded=13],
 ['Result missing',r=>delete r.check.outcome],
 ['Explicit negative result',r=>r.check.outcome='not_established'],
 ['Explicitly inconclusive result',r=>r.check.outcome='unknown'],
 ['Later recording',r=>r.check.recorded=13],
 ['Same time as dispatch',r=>r.check.recorded=11.5],
 ['Observation too old',r=>r.check.observed=11.1],
 ['Buyer decision missing',r=>r.buyer=null],
 ['Different dispatch',r=>r.check.dispatch='other'],
 ['Exactly at the age limit',r=>r.check.observed=11.25],
 ['Later register read unavailable',r=>r.testT.read=null],
 ['Revoked between check and dispatch',r=>r.testT.read.effective=r.testT.notice.effective=11.4375],
 ['Buyer requires renewal',r=>{r.buyer.decision='renew';r.check.outcome='not_established'}],
 ['Check before buyer decision',r=>r.check.observed=11],
 ['Recorded before observation',r=>r.check.recorded=11.0625]
]
export const cases=variations.map(([label,change],i)=>{
 // Break shared object references before varying a single record.
 const row=JSON.parse(JSON.stringify(base))
 change(row)
 return {id:'G'+String(i+1).padStart(2,'0'),label,...row}
})

// The witness is a separate synthetic test input. The export cannot supply its own witness.
export function pair(row){
 const {recorded,...observation}=structuredClone(row.check)
 const dispatch=check(row.testT).events.find(e=>e.id==='dispatch-record')
 const journal={origin:'witness-A',entry:'entry-47',observation,dispatch:structuredClone(dispatch),
   at:recorded===dispatch.at?dispatch.at:11.375,order:47,dispatchOrder:48}
 const report={origin:journal.origin,entry:journal.entry,dispatch:dispatch.id,generated:14,observation:structuredClone(observation)}
 return {journal,report}
}
function earlier(c,sent,{journal:j,report:r}){
 if(!j||!r)return false
 const {recorded,...observation}=c
 return j.origin==='witness-A'&&r.origin===j.origin&&j.entry==='entry-47'&&r.entry===j.entry&&
   r.dispatch===sent.id&&equal(j.dispatch,sent)&&equal(j.observation,observation)&&equal(r.observation,observation)&&
   Number.isFinite(r.generated)&&r.generated>=Math.max(recorded,sent.at)&&
   Number.isFinite(j.at)&&j.at>=c.observed&&j.at<=sent.at&&j.at<=recorded&&
   Number.isSafeInteger(j.order)&&Number.isSafeInteger(j.dispatchOrder)&&j.order<j.dispatchOrder
}
export function replay(row,witness={}){
 const t=check(row.testT),{buyer:b,check:c,policy:p}=row
 const find=id=>t.events.find(e=>e.id===id)
 const sent=find('dispatch-record'),approval=find(sent?.decision),withdrawal=find('withdraw-B')
 if(!sent||!approval||!withdrawal)throw Error('Requires the Test V dispatch history')
 function classify(){
   if(!c)return 'missing_check'
   if(c.dispatch!==sent.id)return 'dispatch'
   if(!p.owner||c.owner!==p.owner)return 'owner'
   if(!b?.id||b.id!==c.decision||b.approval!==approval.id||!Number.isFinite(b.at)||b.at<approval.at||b.at>=sent.at)return 'decision'
   if([b,c,withdrawal].some(e=>!equal(e.scope,approval.scope)))return 'scope'
   if(!p.source||c.source!==p.source||c.grant!==withdrawal.grant)return 'source'
   if(![c.observed,c.recorded].every(Number.isFinite))return 'time_missing'
   if(c.observed<b.at)return 'before_decision'
   if(c.recorded<c.observed)return 'inverted'
   if(c.recorded>=sent.at&&!earlier(c,sent,witness))return c.recorded===sent.at?'unordered':'late'
   if(!Number.isFinite(p.maxAge)||p.maxAge<0||sent.at-c.observed>p.maxAge)return 'stale'
   return new Map([['established','complete'],['not_established','negative'],['unknown','inconclusive']]).get(c.outcome)??'outcome'
 }
 const reason=classify()
 const evidence=({complete:'DOCUMENTED_POSITIVE',negative:'DOCUMENTED_NEGATIVE',inconclusive:'DOCUMENTED_UNKNOWN'})[reason]??'UNPROVEN'
 return {evidence,reason,buyer:b?.decision??'missing',dispatch:t.status,current:t.verification.current,history:t.history,events:t.events,executed:t.executed,retry:t.retry}
}
