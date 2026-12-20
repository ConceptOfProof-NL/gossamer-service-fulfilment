// Local CNC simulation. No external actions or authentic credentials.
import {nextStep} from './next-step.mjs'
import {v4} from './test-i.mjs'
import assert from 'node:assert/strict'

// Fixed, fictional fixture. The signer IDs are assumed verified.
const requested={drawing:v4.spec.version,spec:v4.spec.recordId,quote:v4.quote.recordId,eur:v4.quote.amount}
const now='2026-12-13T10:00:00Z'
const a={signer:'A',at:'09:25',decision:'approve',...requested}
const b={signer:'B',decision:'stop',at:'09:34',...requested}
const events={
 A:{...a},B:{...b},C:{...b,signer:'C'},A2:{...a,at:'09:45'},OKB:{...a,signer:'B'},
 B2:{...b,at:'09:35'},outside:{...b,drawing:3,spec:'old'},stranger:{...a,signer:'X'},
 withdraw:{op:'withdraw',by:'B',ref:'B'},wrong:{op:'withdraw',by:'A',ref:'B'},
 offA:{op:'revoke',by:'registry',signer:'A'},offB:{op:'revoke',by:'registry',signer:'B'},
 narrow:{op:'scope',by:'registry',scope:'preview'},off:{op:'delegation',by:'registry'},
 unpaid:{op:'payment',by:'ledger'},pending:{op:'safety',by:'specialist'}
}
function run(id,keys,expected,extra=false){
 const active=new Set(['A','B']),approvals=new Set(),stops=new Map(),seen=new Set()
 if(extra)active.add('C')
 const log=[]
 let scope='production',delegated=true,paid=true,safe=true,revision=0,last=''
 for(const key of keys){
   const e=events[key]
   let applied='APPLIED'
   if(seen.has(key))applied='DUPLICATE'
   else if(e.op==='withdraw'){
     if(!active.has(e.by)||stops.get(e.ref)!==e.by)applied='NOT_AUTHORIZED'
     else{stops.delete(e.ref);approvals.clear()}
   }else if(e.op==='revoke'){active.delete(e.signer);approvals.delete(e.signer)}
   else if(e.op==='scope')scope=e.scope
   else if(e.op==='delegation')delegated=false
   else if(e.op==='payment')paid=false
   else if(e.op==='safety')safe=false
   else if(!active.has(e.signer))applied='NOT_AUTHORIZED'
   else if(!Object.keys(requested).every(k=>e[k]===requested[k]))applied='OUT_OF_SCOPE'
   else if(e.decision==='stop')stops.set(key,e.signer)
   else if(e.decision==='approve')approvals.add(e.signer)
   else throw Error('Unsupported event')
   seen.add(key)
   // The original check accepts one approval. Keep the independent stops visible below.
   const step=nextStep({...v4,approval:approvals.size?v4.approval:null,active:delegated,
     payment:paid?v4.payment:null,review:{...v4.review,safety:safe?'pass':'pending'},at:now})
   const grounds=[...stops.keys()].map(x=>'STOP-'+x)
   if(!approvals.size)grounds.push('APPROVAL')
   if(!delegated)grounds.push('DELEGATION')
   if(!paid)grounds.push('PAYMENT')
   if(!safe)grounds.push('SAFETY')
   if(scope!=='production')grounds.push('SCOPE')
   grounds.sort()
   const eligible=step==='RELEASE'&&!grounds.length
   const signature=JSON.stringify({scope,eligible,grounds,approvals:[...approvals].sort()})
   if(last!==signature)revision++
   last=signature
   log.push({seq:log.length+1,key,event:e,applied,revision,scope,grounds,approvers:[...approvals],step,eligible})
 }
 assert.equal(log.at(-1).eligible,expected,id)
 return {id,log}
}
export function runM(){
 const results=[
 run('M1',['A','B'],false),run('M2',['B','A'],false),run('M3',['A','B','B'],false),
 run('M4',['A','B','C','withdraw'],false,true),run('M5',['A','B','wrong'],false),
 run('M6',['A','B','withdraw'],false),run('M7',['A','B','withdraw','A2'],true),
 run('M8',['A','B','offB','withdraw'],false),run('M9',['A','offA'],false),
 run('M10',['stranger'],false),run('M11',['A','outside'],true),run('M12',['A','OKB'],true),
 run('M13',['A','B','narrow'],false),run('M14',['A','B','A2'],false),
 run('M15',['A','unpaid'],false),run('M16',['A','pending'],false),run('M17',['A','off'],false),
 run('M18',['A','B','unpaid'],false),run('M19',['A','B','B2','withdraw'],false),
 run('M20',['A','B','withdraw','A'],false),
 run('M21',['A','B','C','withdraw','A2'],false,true)]
 const log=n=>results[n-1].log
 assert.equal(log(1).at(-1).step,'RELEASE')
 assert.equal(log(2).at(-1).step,'RELEASE')
 assert.deepEqual(log(3).map(x=>x.revision),[1,2,2])
 assert.deepEqual(log(4).map(x=>x.revision),[1,2,3,4])
 assert(log(4).at(-1).grounds.includes('STOP-C'))
 assert.equal(log(5).at(-1).applied,'NOT_AUTHORIZED')
 assert.equal(log(8).at(-1).applied,'NOT_AUTHORIZED')
 assert.equal(log(11).at(-1).revision,1)
 assert.equal(log(13).at(-1).revision,3)
 assert.deepEqual(log(14).map(x=>x.revision),[1,2,2])
 assert.equal(log(18).at(-1).revision,3)
 assert.deepEqual(log(18).at(-1).grounds,['PAYMENT','STOP-B'])
 assert(log(19).at(-1).grounds.includes('STOP-B2'))
 assert.equal(log(20).at(-1).applied,'DUPLICATE')
 assert.deepEqual(log(21).at(-1).grounds,['STOP-C'])
 assert.equal(log(21).at(-1).step,'RELEASE')
 return {target:requested,results}
}
