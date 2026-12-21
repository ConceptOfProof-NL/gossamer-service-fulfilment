// Offline decision table. All evidence, roles and time units are fictional.
import {isDeepStrictEqual as same} from 'node:util'
import {evaluate} from './test-t.mjs'
import {q} from './test-q.mjs'

const source='buyer-register', grant='technical-B', cutoff=13, maxAge=1, sentAt=11.5
const [withdraw,other,buyer]=evaluate({}).history
const scope=q.fresh.scope
const link={source,grant,scope}
const original={id:withdraw[0],at:11,revision:withdraw[2],grant,scope}
const decision={id:buyer[0],revision:buyer[2],scope}
const bound=(e)=>e?.source===source && e.grant===grant && same(e.scope,scope)
const revoke=effective=>({id:'revocation-1',...link,effective,seen:12})
const fresh={...link,observed:13,covered:13,state:'active'}
const technical={holder:'technical-2',right:'withdraw-B',scope,from:12,until:14}
const renewed={id:'approve-3',revision:7,scope,at:12.5,by:'buyer'}
const replacement={holder:'successor',right:'dispatch-review',scope,from:12,until:14}
const reclear={id:'withdraw-B-new',scope,by:'technical-2',revision:7,at:12.25}
const cases=[
 ['D01','Valid withdrawal, no change',{},'ELIGIBLE','VALID'],
 ['D02','Withdrawn after authority ended',{notice:revoke(10),read:{state:'revoked',effective:10}},'REINSTATE','INVALID'],
 ['D03','Revocation after withdrawal',{notice:revoke(12),read:{state:'revoked',effective:12}},'HOLD_CURRENT','VALID'],
 ['D04','Effective time unknown',{notice:revoke(null),read:{state:'revoked',effective:null}},'HOLD_UNKNOWN','UNKNOWN'],
 ['D05','Already dispatched before notice',{notice:revoke(10),sent:true,read:{state:'revoked',effective:10}},'INCIDENT','INVALID'],
 ['D06','Register knows before notice',{notice:{...revoke(10),seen:14},read:{state:'revoked',effective:10}},'REINSTATE','INVALID'],
 ['D07','Register unavailable',{offline:true},'HOLD_UNKNOWN','UNKNOWN'],
 ['D08','Snapshot too old',{read:{observed:11}},'HOLD_UNKNOWN','UNKNOWN'],
 ['D09','Coverage ends too early',{read:{covered:12}},'HOLD_UNKNOWN','UNKNOWN'],
 ['D10','Replacement, old buyer approval',{notice:revoke(12),read:{state:'revoked',effective:12,replacement}},'HOLD_BUYER','VALID'],
 ['D11','Replacement and new approval',{notice:revoke(12),read:{state:'revoked',effective:12,replacement},approval:renewed},'ELIGIBLE','VALID'],
 ['D12','Revocation at withdrawal',{notice:revoke(11),read:{state:'revoked',effective:11}},'REINSTATE','INVALID'],
 ['D13','New approval cannot clear B',{notice:revoke(10),read:{state:'revoked',effective:10,replacement},approval:renewed},'REINSTATE','INVALID'],
 ['D14','New withdrawal and approval',{notice:revoke(10),read:{state:'revoked',effective:10,replacement,technical:true},clear:reclear,approval:renewed},'ELIGIBLE','INVALID'],
 ['D15','Second clearance without approval',{notice:revoke(10),read:{state:'revoked',effective:10,replacement,technical:true},clear:reclear},'HOLD_BUYER','INVALID'],
 ['D16','Duplicate notice after dispatch',{notice:revoke(10),repeat:true,sent:true,read:{state:'revoked',effective:10}},'INCIDENT','INVALID'],
 ['D17','Dispatch before unresolved notice',{notice:revoke(null),sent:true,read:{state:'revoked',effective:null}},'INCIDENT','UNKNOWN'],
 ['D18','Stale read after reinstatement',{notice:revoke(10),read:{observed:11,state:'revoked',effective:10}},'REINSTATE','INVALID']
]
// Only the named fixture builder supplies a default active register. Missing input to check() must hold.
export const dispatchCases=cases.map(([id,title,options,...expected])=>{
  const {offline,read,...rest}=options
  const report=offline?null:{...fresh,...read}
  if(report?.technical===true) report.technical=technical
  return structuredClone([id,title,{...rest,read:report},...expected])
})

export function check(input={}) {
  const events=[original,{id:other[0],at:11,revision:other[2]}, {...decision,at:11}]
  const append=e=>{if(!events.some(x=>x.id===e.id)) events.push(e)}
  if(input.sent) append({id:'dispatch-record',at:sentAt,decision:decision.id})
  const n=input.notice
  const seen=n && Number.isFinite(n.seen) && n.seen<=cutoff && bound(n)
  if(seen) for(let i=0;i<(input.repeat?2:1);i++) append(n)
  const read=input.read??null
  const current=bound(read) && Number.isFinite(read.observed) &&
    read.observed<=cutoff && cutoff-read.observed<=maxAge &&
    read.covered===cutoff && ['active','revoked'].includes(read.state)
  const known=e=>Number.isFinite(e.effective) && e.effective>=0 && e.effective<=(e===n?n.seen:e.observed)
  const revoked=current && read.state==='revoked'
  const conflict=(bound(n) && !Number.isFinite(n.seen)) ||
    (current && ((seen && (!revoked || (known(n)&&known(read)&&n.effective!==read.effective))) ||
    (!revoked && read.effective!==undefined)))
  const fact=seen && known(n)? n : revoked && known(read)?read:null
  const history=conflict || (seen && n.seen<=original.at)?'UNKNOWN':fact?(fact.effective<=original.at?'INVALID':'VALID'):
    current && !seen && !revoked?'VALID':'UNKNOWN'
  const verification={at:cutoff,maxAge,read,current,conflict:!!conflict}
  const finish=status=>structuredClone({status,history,verification,events,executed:false,retry:false})
  if(input.sent) {
    const affected=history!=='VALID' || (fact && fact.effective<=sentAt)
    if(affected) append({id:'incident',dispatch:'dispatch-record',withdrawal:original.id,at:cutoff,history})
    return finish(affected?'INCIDENT':'RECORDED')
  }
  if(history==='UNKNOWN')return finish('HOLD_UNKNOWN')
  if(history==='INVALID') {
    append({id:'reinstate-B',withdrawal:original.id,at:fact.seen??cutoff,decision:decision.id})
    if(!current || !seen || !known(n) || !revoked || !same(read.technical,technical) ||
      !same(input.clear,reclear) || input.clear.at<=n.seen)return finish('REINSTATE')
    append({...input.clear,corrects:'reinstate-B'})
  }
  if(!current || (revoked && !known(read)))return finish('HOLD_UNKNOWN')
  if(revoked) {
    if(!same(read.replacement,replacement))return finish('HOLD_CURRENT')
    if(!same(input.approval,renewed) || renewed.at<=Math.max(fact.effective,seen?n.seen:cutoff))
      return finish('HOLD_BUYER')
    append(renewed)
  }
  return finish('ELIGIBLE')
}
