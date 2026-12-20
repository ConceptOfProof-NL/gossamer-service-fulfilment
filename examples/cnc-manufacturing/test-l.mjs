// Local CNC simulation. No external actions or authentic credentials.
import {supplier,v3,v4} from './test-i.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const base={bore:v3.spec.requirements[2],finish:v3.spec.requirements[3],price:v3.quote.amount,
 delivery:'within 10 business days',evidence:'inspection report required',note:'desk A'}
const canon={
 bore:{[base.bore]:50,'Bore tolerance = ±0.050 mm':50,'Bore tolerance = ±50 µm':50,[v4.spec.requirements[2]]:100},
 finish:{[base.finish]:'clear-anodised','Finish = clear anodized':'clear-anodised'},
 delivery:{[base.delivery]:10,'within 12 business days':12},
 evidence:{[base.evidence]:'required','inspection report optional':'optional'}
}
const criteria={bore:'permitted deviation in µm',finish:'required surface finish',price:'amount EUR',
 delivery:'maximum business days',evidence:'delivery document obligation',note:'excluded routing field'}
function compare(k,to){
 const from=base[k]
 const project=x=>k==='note'?null:k==='price'?(Number.isFinite(x)?x:undefined):Object.hasOwn(canon[k],x)?canon[k][x]:undefined
 const a=project(from),b=project(to)
 return {clause:k,from,to,basis:criteria[k],before:a,after:b??null,
   determination:b===undefined?'UNKNOWN':a===b?'EQUIVALENT':'MATERIAL',
   assessor:'local fixture rules L1',source:['delivery','evidence','note'].includes(k)?'supplementary fictional annex':k==='price'?v3.quote.recordId:v3.spec.recordId}
}
function classify(changes){
 const list=Object.entries(changes).map(([field,to])=>compare(field,to))
 const verdict=list.some(x=>x.determination==='MATERIAL')?'MATERIAL':list.some(x=>x.determination==='UNKNOWN')?'UNKNOWN':'EQUIVALENT'
 return {list,verdict}
}
const trials=[
 ['L1',{note:'desk B'},'EQUIVALENT'],
 ['L2',{bore:'Bore tolerance = ±0.050 mm'},'EQUIVALENT'],
 ['L3',{bore:'Bore tolerance = ±50 µm'},'EQUIVALENT'],
 ['L4',{finish:'Finish = clear anodized'},'EQUIVALENT'],
 ['L5',{bore:v4.spec.requirements[2]},'MATERIAL'],
 ['L6',{price:481},'MATERIAL'],
 ['L7',{delivery:'within 12 business days'},'MATERIAL'],
 ['L8',{evidence:'inspection report optional'},'MATERIAL'],
 ['L9',{bore:'Bore tolerance = standard fit'},'UNKNOWN'],
 ['L10',{delivery:'promptly after approval'},'UNKNOWN'],
 ['L11',{finish:'Finish = clear anodized',evidence:'inspection report optional'},'MATERIAL'],
 ['L12',{price:482,delivery:'as agreed'},'MATERIAL']
]
export function runL(){
 const results=trials.map(([id,changes,expected])=>{
   const proposal=structuredClone(v3)
   if(changes.bore)proposal.spec.requirements[2]=changes.bore
   if(changes.finish)proposal.spec.requirements[3]=changes.finish
   if(changes.note)proposal.internalNote=changes.note
   if(changes.price)proposal.quote.amount=changes.price
   if(changes.delivery||changes.evidence)proposal.quote.termsRef='fixture:amended-'+hash({...base,...changes})
   const check=supplier()(v3,proposal)
   const {list,verdict}=classify(changes)
   assert.equal(verdict,expected)
   assert.equal(list.length,Object.keys(changes).length)
   const needsReview=list.some(x=>x.determination==='UNKNOWN')
   const freshApproval=list.some(x=>x.determination==='MATERIAL')
   assert.equal(check.result,id==='L1'?'RELEASED':'HELD')
   // Controlled counterfactual only. Simulate a refreshed specialist review
   // of the equivalent specification, retaining the original buyer approval.
   let afterReview=null
   if(verdict==='EQUIVALENT'&&check.changes.includes('specHash')){
     const refreshed=structuredClone(proposal)
     refreshed.review.hash=hash(refreshed.spec)
     afterReview=supplier()(v3,refreshed)
     assert.equal(afterReview.authority.step,'REQUEST_APPROVAL')
     assert.equal(afterReview.result,'HELD')
   }
   if(id==='L12')assert(needsReview&&freshApproval)
   if(id==='L5')assert.equal(check.approved.amount,check.proposed.amount)
   return {id,supplierLabel:'editorial',verdict,list,needsReview,freshApproval,check,afterReview}
 })
 const same=supplier()(v3,v3),newPair=supplier()(v4,v4)
 assert.equal(same.result,'RELEASED')
 assert.equal(newPair.result,'RELEASED')
 return {base,results,controls:[same,newPair]}
}
