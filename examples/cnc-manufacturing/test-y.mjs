// Private synthetic research only. Times are seconds on one fictional clock.
// These records have no connection to a machine or an operational service.
export const scope = { order:'synthetic-01', revision:4, grant:'release-B', decision:'start-1', notice:'N1' }
const event = (at, data={}) => ({...scope, at, ...data})
const command = event(45, {actor:'lead', id:'stop-1'})
const reply = (result, at=46) => event(at, {forId:'stop-1', result})
const start = event(60, {state:'STARTED'})
const held = event(48, {state:'HELD_THROUGH_LOCK', forId:'stop-1', observedThrough:60})
const common = {
  leadReceipt:event(30), understood:event(35), stopGrant:event(25,{allowed:true,through:60}),
  control:event(25,{working:true,through:60}), executionSeconds:3, initiationSeconds:2,
  production:start
}
const routed = {accounts:event(30), duty:'accounts', leadReceipt:null, understood:null}
const examples = [
 ['Y01','W02 evidence only',{understood:null,stopGrant:null,control:null}],
 ['Y02','Complete prerequisites, attempt log missing',{}],
 ['Y03','Complete independent observation of no attempt',{observation:event(22,{through:60,actor:'lead',attempts:0})}],
 ['Y04','Attempt at 45, control failed',{attempt:command,response:reply('FAILED'),control:null}],
 ['Y05','Control accepted, production started',{attempt:command,response:reply('ACCEPTED')}],
 ['Y06','Accepted and independently confirmed hold',{attempt:command,response:reply('ACCEPTED'),production:held}],
 ['Y07','Attempt with no response or outcome record',{attempt:command,production:null}],
 ['Y08','Acknowledged but comprehension unverified',{understood:null}],
 ['Y09','No stop authority',{stopGrant:event(25,{allowed:false,through:60})}],
 ['Y10','Control unavailable throughout',{control:event(25,{working:false,through:60})}],
 ['Y11','Earliest possible effect at 59',{understood:event(54)}],
 ['Y12','Earliest possible effect exactly at lock',{understood:event(55)}],
 ['Y13','Earliest possible effect after lock',{understood:event(56)}],
 ['Y14','W06 accounts receipt, no duty record',{...routed,duty:null}],
 ['Y15','Assigned duty, forwarding evidence missing',routed],
 ['Y16','Forwarded, no lead receipt',{...routed,forward:event(31,{from:'accounts',to:'lead'})}],
 ['Y17','Lead receipt survives loss of forwarding log',{...routed,leadReceipt:event(34),understood:event(36)}],
 ['Y18','Stop allowed but restart prohibited',{attempt:command,response:reply('ACCEPTED'),production:held,resume:event(49,{allowed:false})}],
 ['Y19','Separate permission for restart review',{attempt:command,response:reply('ACCEPTED'),production:held,resume:event(49,{allowed:true})}],
 ['Y20','Control accepted too late',{attempt:event(58,{actor:'lead',id:'stop-1'}),response:reply('ACCEPTED',59)}],
 ['Y21','Hold with no link to this attempt',{attempt:command,response:reply('ACCEPTED'),production:{...held,forId:'stop-2'}}],
 ['Y22','Attempt belongs to another revision',{attempt:{...command,revision:3},response:reply('FAILED')}],
 ['Y23','Forwarding evidence and direct receipt',{...routed,forward:event(31,{from:'accounts',to:'lead'}),leadReceipt:event(34),understood:event(36)}],
 ['Y24','Control response has no execution evidence',{attempt:command,response:reply('ACCEPTED'),production:null}]
]
export const cases=examples.map(([id,label,delta])=>({id,label,record:structuredClone({...common,...delta})}))

const sent=22, lock=60
const bound=e=>!!e && Object.keys(scope).every(k=>e[k]===scope[k]) && Number.isFinite(e.at) && e.at>=sent
const span=e=>bound(e) && e.at<=lock && Number.isFinite(e.through) && e.through>=lock
const flag=x=>x===true?'YES':x===false?'NO':'UNKNOWN'
const delay=n=>Number.isFinite(n)&&n>=0
// Retrospective interpretation only. Nothing here issues permission or controls a job.
export function assess(r){
  const {accounts,forward,leadReceipt:l,understood:u,stopGrant:g,control:c,
    initiationSeconds:i,executionSeconds:d,attempt:a,observation:o,response:b,production:p,resume}=r
  const received=bound(l), understood=received && bound(u) && u.at>=l.at
  const forwarding=bound(accounts)&&bound(forward)&&forward.at>=accounts.at&&
    forward.from==='accounts'&&forward.to==='lead'?'RECORDED':'UNKNOWN'
  const stopAuthority=span(g)?flag(g.allowed):'UNKNOWN'
  const working=span(c)?flag(c.working):'UNKNOWN'
  const ready=understood&&span(g)&&span(c)&&delay(i)&&delay(d)
  const earliestEffect=ready && stopAuthority==='YES' && working==='YES'?Math.max(u.at,g.at,c.at)+i+d:null
  // Only a documented denial/outage covering the whole possible window excludes it.
  const excluded=(stopAuthority==='NO' && g.at<=(received?l.at:sent))||
    (working==='NO' && c.at<=(received?l.at:sent))||
    (received && delay(i)&&delay(d) && (understood?u.at:l.at)+i+d>=lock)
  const opportunity=excluded?'EXCLUDED':earliestEffect===null?'UNKNOWN':earliestEffect<lock?'SUPPORTED':'EXCLUDED'
  const attempted=bound(a)&&a.actor==='lead'&&typeof a.id==='string'&&a.id.trim().length>0
  const none=span(o)&&o.at===sent&&o.actor==='lead'&&o.attempts===0
  const attempt=attempted&&none&&a.at<=lock?'CONFLICT':attempted?'RECORDED':none?'NONE_OBSERVED':'UNKNOWN'
  const response=attempt==='RECORDED'&&bound(b)&&b.forId===a.id&&b.at>=a.at&&['ACCEPTED','FAILED'].includes(b.result)?b.result:'UNKNOWN'
  const outcome=!bound(p)?'UNKNOWN':p.state==='STARTED'&&p.at===lock?'STARTED':
    p.state==='HELD_THROUGH_LOCK'&&p.at<lock&&Number.isFinite(p.observedThrough)&&p.observedThrough>=lock?'HELD':'UNKNOWN'
  const effect=outcome==='STARTED'?'NO_EFFECTIVE_STOP':
    outcome==='HELD'&&response==='ACCEPTED'&&p.forId===a.id&&p.at>=b.at?'LINKED_HOLD':'UNKNOWN'
  return {accounts:bound(accounts),duty:r.duty==='accounts'?'ACCOUNTS':'UNKNOWN',forwarding,
    leadReceipt:received?l.at:null,understood:understood?u.at:null,stopAuthority,working,earliestEffect,opportunity,
    attempt,attemptAt:attempted?a.at:null,attemptWindow:attempted&&delay(d)?(a.at+d<lock?'BEFORE':'TOO_LATE'):'UNKNOWN',
    response,responseAt:response==='UNKNOWN'?null:b.at,outcome,effect,
    resumeRecord:bound(resume)&&outcome==='HELD'&&resume.at>=p.at?flag(resume.allowed):'UNKNOWN'}
}
