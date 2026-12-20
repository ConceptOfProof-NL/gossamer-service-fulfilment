// Local fictional records. No issuing credentials, actual signatures or production actions.
import { isDeepStrictEqual as same } from 'node:util'
import { runL } from './test-l.mjs'
import { v4 } from './test-i.mjs'
import { nextStep } from './next-step.mjs'

function check(steps) {
  let first_blocking_gate=null, reason=null
  const gates=Object.entries(steps).map(([name,run])=>{
    if(first_blocking_gate) return {name,status:'NOT_EVALUATED'}
    const failure=run()
    if(failure===true) return {name,status:'PASS'}
    first_blocking_gate=name
    reason=failure
    return {name,status:'FAIL',reason}
  })
  return {first_blocking_gate,reason,gates}
}

const L=runL().results
const rewrite=L.find(row=>row.id==='L3')
const original=rewrite.check.approved
const route='reviewed-unit-conversion-v1'
const survival='preserve-existing-bore-certificates-v1'
const iso=clock=>'2026-12-13T'+clock+':00Z'
const valid=t=>typeof t==='string' && Number.isFinite(Date.parse(t)) &&
  new Date(t).toISOString().replace('.000Z','Z')===t
function target(row) {
  return {decision:row.check.authority.approval,order:original.order,project:original.project,
    from:original.specHash,to:row.check.proposed.specHash,quote:original.quoteHash,
    clause:row.list[0].clause,comparison:row.list[0].basis}
}
function issue(reviewer,clock){
  return {id:'certificate-'+reviewer,reviewer,grant:'grant-'+reviewer,
    issued_at:iso(clock),valid_until:iso('11:00'),scope:target(rewrite),
    evidence:'L3/bore',rule:route}
}
export function fixtureN(){
  return {asOf:iso('10:00'),change:'L3',certificate:issue('R','09:30'),history:[],
    policy:{route,scope:target(rewrite),survival:null},
    grants:['R','S'].map(reviewer=>({id:'grant-'+reviewer,reviewer,rule:route,clause:'bore',
      starts:iso('09:00'),revoked:null}))}
}
export function reassess(f){
  f.history.push(f.certificate)
  f.certificate=issue('S','09:55')
}
export function evaluateN(f) {
  const c=f.certificate, row=L.find(x=>x.id===f.change)
  const grant=f.grants.find(g=>g.id===c?.grant && g.reviewer===c?.reviewer)
  const now=Date.parse(f.asOf), issued=Date.parse(c?.issued_at)
  let ruleApplied=null
  const trace=check({
    provenance:()=> c?.id && c.evidence==='L3/bore' && grant && c.rule===route || 'MISSING_EVIDENCE',
    scope:()=> row?.verdict==='EQUIVALENT' && same(c.scope,target(row)) &&
      same(c.scope,target(rewrite)) && grant.clause===c.scope.clause || 'OUT_OF_SCOPE',
    time:()=> [f.asOf,c.issued_at,c.valid_until,grant.starts].every(valid) &&
      (grant.revoked===null || valid(grant.revoked)) && issued<=now &&
      issued<Date.parse(c.valid_until) || 'INVALID_TIME',
    at_issue:()=> grant.rule===route && Date.parse(grant.starts)<=issued &&
      (grant.revoked===null || issued<Date.parse(grant.revoked)) || 'ISSUER_NOT_AUTHORISED',
    freshness:()=> now<Date.parse(c.valid_until) || 'EXPIRED',
    policy:()=> f.policy?.route===route && same(f.policy.scope,c.scope) || 'NO_NAMED_ROUTE',
    at_use:()=>{
      if(grant.revoked===null || now<Date.parse(grant.revoked)) {ruleApplied=route;return true}
      if(f.policy.survival!==survival) return 'RECHECK_AFTER_REVOCATION'
      ruleApplied=survival
      return true
    }
  })
  // An ALLOW covers reliance on the comparison only. Keep the L3 buyer check intact.
  return {input:f,...trace,ruleApplied,reliance:!trace.reason?'ALLOW':
    trace.reason==='EXPIRED'?'STALE':'NOT_EVALUABLE',
    originalBuyerCheck:row?.afterReview?.authority.step??row?.check.authority.step??'HOLD'}
}

// M21 variant. A and B here are stop IDs. The buyer is a separate actor.
// The registry, signer identity and signature verification flags are fixture inputs.
const scope={order:v4.spec.projectId,version:v4.spec.version,hash:v4.approval.specificationHash,
  quote:v4.approval.scope,action:'production'}
const path={rule:'replace-finance-v1',delegator:'registry',successor:'C',issuer:'finance',
  stop:'A',scope,loss:'lost-A',transfer:'transfer-A'}
const event=(id,kind,by,fields={})=>({id,kind,by,scope,verified:true,...fields})
const approval={ref:v4.approval.recordId}
export const events={
  approve:event('approve-1','approve','buyer',approval),
  a:event('stop-A','stop','finance',{stop:'A'}),
  b:event('stop-B','stop','technical',{stop:'B'}),
  loss:event('lost-A','revoke','registry',{actor:'finance'}),
  transfer:event('transfer-A','transfer','registry',{path}),
  revokeC:event('lost-C','revoke','registry',{actor:'C'}),
  withdraw:event('withdraw-A','withdraw','C',{stop:'A',path}),
  clearB:event('withdraw-B','withdraw','technical',{stop:'B'}),
  fresh:event('approve-2','approve','buyer',{ref:'fixture:fresh-v4'})
}
export function replayO(log) {
  const seen=new Map(), stopped=new Map(), revoked=new Set()
  let transfer=null,approvalRef=null,revision=0
  function state(){
    return {active:[...stopped.keys()].sort(),approvalRef,transfer,
      revoked:[...revoked].sort()}
  }
  function apply(e){
    if(!e.id) return 'INVALID_ID'
    if(seen.has(e.id)) return same(seen.get(e.id),e)?'DUPLICATE':'ID_CONFLICT'
    seen.set(e.id,e)
    if(e.verified!==true || !same(e.scope,scope)) return 'INVALID_EVIDENCE'
    if(revoked.has(e.by)) return 'REVOKED'
    switch(e.kind){
      case 'approve':
        if(!same(e,events.approve)&&!same(e,events.fresh)) return 'INVALID_APPROVAL'
        approvalRef=e.ref
        break
      case 'stop':
        if(!same(e,events.a)&&!same(e,events.b)) return 'INVALID_STOP'
        stopped.set(e.stop,e.by)
        break
      case 'revoke':
        if(!same(e,events.loss)&&!same(e,events.revokeC)) return 'INVALID_REVOCATION'
        revoked.add(e.actor)
        break
      case 'transfer':
        if(!same(e,events.transfer)||!revoked.has('finance')||revoked.has('C')||
          stopped.get('A')!=='finance') return 'INVALID_TRANSFER'
        transfer=e.path
        break
      case 'withdraw': {
        const owner=stopped.get(e.stop)
        if(!owner) return 'UNKNOWN_STOP'
        if(owner!==e.by && !(transfer && e.by===transfer.successor &&
           e.stop===transfer.stop && same(e.path,transfer))) return 'NO_AUTHORITY'
        stopped.delete(e.stop)
        approvalRef=null
        break
      }
      default:return 'UNKNOWN_EVENT'
    }
    return 'APPLIED'
  }
  return log.map((event,i)=>{
    const before=state()
    const applied=apply(event)
    const after=state()
    if(!same(before,after)) revision++
    const trace=check({
      stops:()=>after.active.length===0 || 'ACTIVE_STOP',
      approval:()=>!!approvalRef || 'NEW_APPROVAL_REQUIRED',
      order:()=>nextStep({...v4,approval:{...v4.approval,recordId:approvalRef},
        active:true,at:iso('10:00')})==='RELEASE' || 'ORDER_CHECK'
    })
    return {seq:i+1,event,applied,revision,...after,...trace,verdict:trace.reason?'HOLD':'RELEASE_ELIGIBLE'}
  })
}
