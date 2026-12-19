// Offline reference exercise. Uses the public sample's JSON field order for SHA-256.

import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {nextStep} from './next-step.mjs'
const source=new URL('./paid-revision.json',import.meta.url)
const order=JSON.parse(readFileSync(source))
export const {v3,v4}=order.records
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')

function object(record){
 const {spec,quote}=record
 return {order:order.order,project:spec.projectId,version:spec.version,specId:spec.recordId,
   specHash:hash(spec),tolerance:spec.requirements.find(x=>x.startsWith('Bore tolerance')),
   quoteId:quote.recordId,quoteHash:hash(quote),amount:quote.amount,currency:quote.currency}
}
function assess(signed,outgoing,{active=true,at=order.asOf}={}){
 const approved=object(signed),proposed=object(outgoing),approval=signed.approval
 assert.equal(approval.specificationHash,approved.specHash)
 assert.equal(approval.scope,'One simulated order / '+approved.quoteHash)
 assert.equal(approval.specificationRecordId,approved.specId)
 assert(approval.provenanceRefs.includes(approved.quoteId))
 const changes=Object.keys(approved).filter(k=>approved[k]!==proposed[k])
 const step=nextStep({...outgoing,approval,active,at})
 const covers=changes.length===0
 const authority={approval:approval.recordId,covers,active,revoked:!!approval.revokedAt,
   payment:outgoing.payment?.recordId??null,step,allowed:step==='RELEASE'&&covers}
 return {approved,proposed,changes,authority}
}
export function supplier(){
 let receipt=null
 return function attempt(...args){
  const report=assess(...args)
  const key=hash(report.proposed)
  if(!report.authority.allowed)report.result='HELD'
  else if(receipt&&receipt.key!==key)report.result='SCOPE_CONFLICT'
  else {
   report.result=receipt?'REUSED':'RELEASED'
   receipt??={id:'simulation-001',key}
   report.receipt=receipt.id
  }
  return report
 }
}
