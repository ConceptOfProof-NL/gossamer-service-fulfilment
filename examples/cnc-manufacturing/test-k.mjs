// Local CNC simulation. No external actions or authentic credentials.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {DatabaseSync} from 'node:sqlite'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {service} from './test-h.mjs'

const s=service()
s.receive('v4')
const client=s.read()
const accepted=s.request(client)
assert.equal(accepted.outcome,'RELEASED')
const scope=s.audit.history[0].source.specificationHash
const rejected=service()
rejected.receive('v4')
rejected.receive('decline')
const refusal=rejected.read()
assert.equal(rejected.request(client).outcome,'BLOCKED')
// A repeat may recover an existing receipt. Only the transaction that creates it releases.
const key='release-001-v4'
function commit(db,id,op,token=key,hash=scope){
 const state=db.prepare('SELECT * FROM orders WHERE id=?').get(id)
 const prev=db.prepare('SELECT * FROM requests WHERE id=? AND token=?').get(id,token)
 let out,receipt=null
 if(op==='reject'){
   db.prepare('UPDATE orders SET declined=1,rev=rev+1 WHERE id=?').run(id)
   out=state.receipt?'LATE_REJECTION_REVIEW':'DECLINED'
 }else if(prev){
   out=prev.hash!==hash?'KEY_CONFLICT':prev.receipt?'HISTORICAL_ONLY':'PRIOR_BLOCK'
   if(out==='HISTORICAL_ONLY')receipt=prev.receipt
 }else{
   if(state.rev!==client.revision||state.declined||state.receipt||hash!==scope)out='BLOCKED'
   else{
     out='RELEASED'
     receipt=accepted.receipt+'-'+id
     db.prepare('INSERT INTO receipts VALUES(?,?)').run(id,receipt)
     db.prepare('UPDATE orders SET receipt=?,rev=rev+1 WHERE id=?').run(receipt,id)
   }
   db.prepare('INSERT INTO requests VALUES(?,?,?,?)').run(id,token,hash,receipt)
 }
 const now=db.prepare('SELECT * FROM orders WHERE id=?').get(id)
 const record={op,out,receipt,ref:op==='reject'?refusal.evidence:client.evidence,request:op==='reject'?null:{token,hash,revision:client.revision},state:now}
 db.prepare('INSERT INTO log(id,record) VALUES(?,?)').run(id,JSON.stringify(record))
 db.exec('COMMIT')
}
function wait(a,n){
 if(Atomics.wait(a,n,0,10000)==='timed-out')throw Error('Barrier timed out')
}
function signal(a,n){Atomics.store(a,n,1);Atomics.notify(a,n)}
if(!isMainThread && workerData?.op){
 const db=new DatabaseSync(workerData.file)
 db.exec('PRAGMA busy_timeout=10000')
 parentPort.on('message',({id,sync,first})=>{
   const op=workerData.op
   if(!first){
     if(Atomics.add(sync,0,1)===1)signal(sync,1)
     wait(sync,1)
     db.exec('BEGIN IMMEDIATE')
   }else if(first===op){
     db.exec('BEGIN IMMEDIATE')
     signal(sync,1)
     wait(sync,2)
   }else{
     wait(sync,1)
     db.exec('PRAGMA busy_timeout=0')
     assert.throws(()=>db.exec('BEGIN IMMEDIATE'),e=>e.errcode===5)
     signal(sync,2)
     db.exec('PRAGMA busy_timeout=10000; BEGIN IMMEDIATE')
   }
   commit(db,id,op)
   parentPort.postMessage(id)
 })
}
export async function runK(file,races=100){
 assert(Number.isSafeInteger(races)&&races>=0&&races<=10000)
 const db=new DatabaseSync(file)
 db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE orders(id INTEGER PRIMARY KEY, rev INTEGER, declined INTEGER, receipt TEXT);
 CREATE TABLE receipts(id INTEGER PRIMARY KEY,receipt TEXT UNIQUE);
 CREATE TABLE requests(id INTEGER,token TEXT,hash TEXT,receipt TEXT, PRIMARY KEY(id,token));
 CREATE TABLE log(seq INTEGER PRIMARY KEY,id INTEGER,record TEXT)`)
 const actors=['release','reject'].map(op=>new Worker(new URL(import.meta.url),{workerData:{op,file}}))
 const results=[]
 try{
 for(let id=1;id<=2+races;id++){
   db.prepare('INSERT INTO orders VALUES(?,?,0,null)').run(id,client.revision)
   const first=id===1?'reject':id===2?'release':null
   const sync=new Int32Array(new SharedArrayBuffer(12))
   const done=actors.map(w=>once(w,'message'))
   for(const w of id%2?actors:[...actors].reverse())w.postMessage({id,first,sync})
   assert.deepEqual(await Promise.all(done),[[id],[id]])
   for(const [op,t,h] of [['retry',key,scope],['release',key+'-new',scope],['retry',key,'changed']]){
     db.exec('BEGIN IMMEDIATE')
     commit(db,id,op,t,h)
   }
   const log=db.prepare('SELECT * FROM log WHERE id=? ORDER BY seq').all(id).map(r=>({seq:r.seq,...JSON.parse(r.record)}))
   const receipts=db.prepare('SELECT receipt FROM receipts WHERE id=?').all(id)
   assert.equal(log.length,5)
   if(first)assert.equal(log[0].op,first)
   const released=log[0].op==='release'
   assert.deepEqual(log.map(r=>r.out),[...(released?['RELEASED','LATE_REJECTION_REVIEW','HISTORICAL_ONLY']:['DECLINED','BLOCKED','PRIOR_BLOCK']),'BLOCKED','KEY_CONFLICT'])
   assert.equal(receipts.length,+released)
   assert.equal(log[2].receipt,receipts[0]?.receipt??null)
   assert.equal(log[4].state.declined,1)
   assert.equal(log.find(r=>r.op==='reject').ref,refusal.evidence)
   results.push({id,forced:first,receipts,log})
 }
 }finally{await Promise.all(actors.map(w=>w.terminate()));db.close()}
 return {client,results}
}
