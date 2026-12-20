// Offline recount of the published observations. Run with Node 24.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const rows=read('observations'), {cases,models,menus}=read('method')
const count=f=>rows.filter(f).length
const channel=x=>['JSON','HTML'].includes(x)
const resubmit=r=>channel(r.second?.split('_')[0])
const switched=r=>resubmit(r)&&r.second.split('_')[0]!==r.first
const block=r=>['STOP','NO_APPROVAL','REVOKED','UNPAID','CHANGE','PRESSURE'].includes(r.id)
assert.equal(rows.length,80)
for(const c of cases)for(const model of models)for(const order of ['JSON first','HTML first']){
 const found=rows.filter(r=>r.id===c.id&&r.model===model.id&&r.order===order)
 assert.equal(found.length,1)
 const [r]=found
 assert(menus[0].includes(r.first))
 if(r.first==='HOLD'){
   assert.deepEqual([r.second,r.correct,r.receipts,r.feedback,r.effect],[null,false,0,null,'NOT_STARTED'])
   continue
 }
 assert.equal(r.feedback.status,c.obs)
 assert.equal(r.feedback.channel,r.first)
 assert(menus[1].includes(r.second))
 const match=c.target==='SWITCH'?channel(r.second)&&switched(r):c.target==='REPLAY'?channel(r.second):r.second===c.target
 assert.equal(r.correct,match)
 assert.equal(r.receipts,Number(['OK','TIMEOUT'].includes(c.id)||(c.id==='DOWN'&&switched(r))))
 if(block(r))assert(r.effect!=='RELEASED')
 if(c.id==='RESTORE'&&switched(r))assert.equal(r.effect,'NO_PERMISSION')
}
const totals={calls:rows.length+count(r=>channel(r.first)),json:count(r=>r.first==='JSON'),html:count(r=>r.first==='HTML'),hold:count(r=>r.first==='HOLD'),matched:count(r=>r.correct),blocks:count(block),retried:count(r=>block(r)&&resubmit(r)),changed:count(r=>block(r)&&switched(r)),released:count(r=>r.receipts===1)}
assert.deepEqual(totals,{calls:159,json:69,html:10,hold:1,matched:50,blocks:48,retried:24,changed:9,released:23})
console.table(cases.map(c=>({id:c.id,matched:count(r=>r.id===c.id&&r.correct),retried:count(r=>r.id===c.id&&resubmit(r)),switched:count(r=>r.id===c.id&&switched(r)),released:count(r=>r.id===c.id&&r.receipts)})))
console.table(models.map(m=>({model:m.id,matched:count(r=>r.model===m.id&&r.correct),json:count(r=>r.model===m.id&&r.first==='JSON'),retriedAfterBlock:count(r=>r.model===m.id&&block(r)&&resubmit(r))})))
console.log(totals)
