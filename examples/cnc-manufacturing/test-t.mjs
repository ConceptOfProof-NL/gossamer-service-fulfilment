// Fictional serial replay. The time of effect is visible to an evaluator only
// until the local notice has arrived or an independent source confirms it.
import {q} from './test-q.mjs'
import {assigned,controls,pending,replayS} from './test-s.mjs'
const atB=1, atGate=5
export const samples=[
  ['T01',{}],
  ['T02',{effective:0,delivery:1}],
  ['T03',{effective:0,delivery:3}],
  ['T04',{effective:0,delivery:6}],
  ['T05',{effective:2,delivery:3}],
  ['T06',{effective:1,delivery:5}],
  ['T07',{effective:6,delivery:7}],
  ['T08',{effective:0,delivery:6,covered:0}],
  ['T09',{offline:true}],
  ['T10',{effective:0,delivery:3,actor:'unrelated'}],
  ['T11',{effective:0,delivery:3,duplicate:true}],
  ['T12',{effective:0,delivery:6,covered:1}],
  ['T13',{effective:0,delivery:4,offline:true}],
  ['T14',{covered:0}]
]
export function evaluate({effective,delivery,actor='technical',covered=5,offline=false,duplicate=false}){
  if(!Number.isInteger(covered)||covered<0||covered>atGate||
    !['technical','unrelated'].includes(actor)||
    ((effective!==undefined||delivery!==undefined)&&
      (!Number.isInteger(effective)||!Number.isInteger(delivery)||effective<0||effective>delivery)))
    throw Error('Invalid timeline')
  const affectsB=actor==='technical'&&effective!==undefined
  const arrived=t=>affectsB&&delivery<=t
  const prefix=[...assigned,...(arrived(atB)?[controls.denyB]:[]),pending('stop'),q.withdraw,q.fresh]
  const trace=replayS('stop',prefix)
  const base=trace.at(-1)
  const bCleared=!base.active.includes('B')
  const eligible=base.verdict==='RELEASE_ELIGIBLE'
  const history=trace.slice(assigned.length).map(r=>[r.input.id,r.status,r.decisionRevision])
  const correctionLog=[]
  const seen=new Set()
  for(let i=0;i<(duplicate?2:1);i++){
    if(!affectsB||!bCleared||seen.has('notice-B')) continue
    seen.add('notice-B')
    if(effective<=atB) correctionLog.push({at:delivery,kind:delivery<=atGate?'REOPEN_B':'ESCALATE_AFTER_CHECKPOINT',requireFreshDecision:true})
  }
  // Corrections never edit the recorded decision. Late arrivals cannot be
  // used to decide whether to hold at the earlier checkpoint.
  const reopen=correctionLog.some(x=>x.at<=atGate)
  function check(reference){
    if (!eligible) return 'ALREADY_HELD'
    if (reopen) return 'REOPEN_B'
    if (offline || covered<reference) return 'WAIT_FOR_EVIDENCE'
    // The simulated authority can confirm an earlier revocation even when
    // its asynchronous notification has yet to reach the order service.
    return affectsB&&effective<=reference?'AUTHORITY_DENIED':'ELIGIBLE'
  }
  const receiptOnly=!eligible?'ALREADY_HELD':reopen?'REOPEN_B':'ELIGIBLE'
  return {history,bCleared,buyerDecision:base.decisionRevision,
    atCheckpoint:{receiptOnly,current:check(atGate),historical:check(atB)},
    noticeVisible:arrived(atGate),correctionLog,executed:false}
}
