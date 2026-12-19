// Offline sequential simulation. All events originate from the fictional Test E fixture.

import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {replay} from './test-e.mjs'

const file=new URL('./test-e.json',import.meta.url)
const fixture=JSON.parse(readFileSync(file))
const order=fixture.order

const payment=fixture.paymentRef

export function service(){
  const keys=[],history=[],decisions=[],attempts=[]
  let receipt=null
  function receive(key){
    assert(!receipt,'Post-release messages outside scope')
    assert(['v4','decline','lateV3','conflict'].includes(key))
    keys.push(key)
    const {events,final}=replay(keys)
    const event=events.at(-1)
    assert.equal(final.payment,payment)
    const reason=final.disputed?'ID_CONFLICT':final.declined?'V4_DECLINED':final.approval?'APPROVED':'APPROVAL_REQUIRED'
    if(reason!==decisions.at(-1)?.reason){
      decisions.push({order,revision:decisions.length+1,reason,eligible:reason==='APPROVED',
        evidence:event.source.recordId,event:event.sequence})
    }
    history.push({...event,decisionRevision:decisions.at(-1).revision})
  }
  function read(){return structuredClone(decisions.at(-1))}
  function request(client){
    const current=read()
    const result={client:structuredClone(client),current,payment,reasons:[],receipt:null}
    if(client.order!==order)result.reasons.push('ORDER_MISMATCH')
    if(!Number.isSafeInteger(client.revision)||client.revision!==current.revision)result.reasons.push('REVISION_MISMATCH')
    if(!current.eligible)result.reasons.push(current.reason)
    // Check release in the service's own history. Client's cached eligibility is never a grant.
    const action=replay([...keys,'release']).events.at(-1)
    if(action.outcome==='HELD')result.reasons.push(...action.reasons)
    if(result.reasons.length)result.outcome='BLOCKED'
    else {
      assert.equal(action.outcome,'SIMULATED_RELEASE')
      result.outcome=receipt?'REUSED':'RELEASED'
      receipt??=action.state.release
      result.receipt=receipt
    }
    attempts.push(result)
    return structuredClone(result)
  }
  const audit={history,decisions,attempts}

  return {receive,read,request,audit}
}
