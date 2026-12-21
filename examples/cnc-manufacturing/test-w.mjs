// Fictional Test W records. Use only for replay, never to operate equipment.
const scope={order:'synthetic-01',revision:4,grant:'release-B',decision:'start-1'}
const lead='production-lead'
export function scenario(recipient,at,halted=false){
  return JSON.parse(JSON.stringify({
    scope,policy:{role:lead,dutyToStop:true,stopControlAvailable:true,secondsNeeded:10},
    priorCheck:{owner:lead,source:'authority-register',observed:10,recorded:12,result:'positive',scope},
    revocation:{id:'N1',effective:20,sent:22,scope},lock:60,
    productionAt:halted?null:60,stoppedAt:halted?45:null,
    receipt:recipient?{at,recipient,notice:'N1',scope}:null
  }))
}
export const cases=[
 ['W01',scenario(lead,30,true)],['W02',scenario(lead,30)],
 ['W03',scenario(lead,56)],['W04',scenario(lead,65)],
 ['W05',scenario(null)],['W06',scenario('accounts',30)]
]
export function assess(record){
 const {priorCheck:c,revocation:n,receipt:r,policy:p,lock,productionAt,stoppedAt}=record
 const bound=x=>x?.scope&&Object.keys(x.scope).length===4&&
   ['order','revision','grant','decision'].every(k=>x.scope[k]===record.scope[k])
 const time=Number.isFinite
 const evidence=bound(c)&&c.owner===p.role&&c.source==='authority-register'&&c.result==='positive'&&
    time(c.observed)&&time(c.recorded)&&c.observed<=c.recorded&&c.recorded<lock?'DOCUMENTED_POSITIVE':'UNPROVEN'
 const authority=!bound(n)||!time(n.effective)?'UNKNOWN':n.effective<=lock?'REVOKED':'ACTIVE'
 function classifyNotice(){
   if(!bound(n)||!time(n.sent))return 'UNKNOWN'
   if(!r)return 'SENT_ONLY'
   if(!bound(r)||!r.recipient||r.notice!==n.id||!time(r.at)||r.at<n.sent)return 'UNKNOWN'
   if(r.recipient!==p.role)return 'OTHER_TEAM'
   if(r.at>=lock)return 'AFTER_LOCK'
   return lock-r.at>=p.secondsNeeded?'TIMELY':'SHORT_WINDOW'
 }
 const notice=classifyNotice()
 const opportunity=notice==='TIMELY'&&p.stopControlAvailable===true?'YES':
   ['SHORT_WINDOW','AFTER_LOCK'].includes(notice)?'NO':'UNKNOWN'
 function classifyOutcome(){
   if(authority!=='REVOKED')return 'UNRESOLVED'
   if(productionAt===null&&time(stoppedAt)&&stoppedAt<lock)return 'STOPPED'
   if(productionAt!==lock||stoppedAt!==null)return 'UNRESOLVED'
   if(opportunity==='YES'&&p.dutyToStop===true)return 'MISSED_STOP'
   return ({SHORT_WINDOW:'INSUFFICIENT_TIME',AFTER_LOCK:'ALREADY_LOCKED',OTHER_TEAM:'ROUTING_REVIEW'})[notice]??'UNRESOLVED'
 }
 return {evidence,authority,notice,opportunity,finding:classifyOutcome()}
}
