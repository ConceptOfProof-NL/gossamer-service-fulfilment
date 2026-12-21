// Offline thought experiment. Minutes since 09:00 UTC. No release operation.
import { isDeepStrictEqual as same } from 'node:util'
import {cases as approvalCases} from './approval/verify.mjs'

// Read the published, fictional R28/R34 records. Only the common prefix is reused.
// The successor's identity does not confer any automatic permissions.
const events=id=>approvalCases.find(x=>x.id===id).steps.map(s=>s.event)
const [review,yes,transfer]=events('R28')
const change=events('R34')[2]
if(transfer.kind!=='transfer'||yes.target.version!==5||change.target.version!==6)throw Error('Review R baseline')
const r={consent:{...yes,assessment:review.id},target:yes.target,assessment:review.id,owner:'buyer-B'}
const at = 30
const grant = (holder, rights, from) => ({holder, rights, from, until:60})
export const messages = Object.freeze({
  applicable:'Existing approval remains applicable.',
  fresh:'Fresh approval is required.',
  unknown:'Approval status cannot currently be established.'
})

export function fixture(rights, policy, changed) {
  const receipt = {...r.consent, minute:10}
  const binding = {approval:receipt.id, scope:receipt.target}
  const office = policy === 'office'
  return structuredClone({
    original:receipt,
    signing:{...structuredClone(binding), actor:receipt.by, grant:receipt.grant,
      right:'approve', from:0, until:20},
    transfer:{id:'transfer', previous:receipt.by, successor:r.owner, effective:20,
      basis:'buyer-record-20', successorGrant:grant(r.owner,rights,20)},
    continuity:{policy, revision:1, officeGrant:grant('buyer-office',['retain'],0),
      decision: ['office','successor'].includes(policy) ? {
        ...structuredClone(binding), policy, revision:1, transition:'transfer', minute:25,
        actor:office?'buyer-office':r.owner, choice:'retain'
      } : null},
    current:{approval:receipt.id, scope:structuredClone(changed?change.target:r.target),
      minute:at, state:'active'}
  })
}

const minute = n => Number.isInteger(n) && n >= 0 && n <= at
const validAt = (g,t) => minute(g?.from) && Number.isInteger(g.until) && g.from <= t && t < g.until
const complete = s => s && ['order','quote','action','material'].every(k=>typeof s[k]==='string' && s[k].trim())
  && ['version','decision'].every(k=>Number.isSafeInteger(s[k]) && s[k]>0)

// Only the browser object crosses the simulated boundary. The reason is for local diagnostics.
export function assess(record) {
  const {original:a, signing:g, transfer:t, continuity:c, current:v} = record
  const result = (status,reason) => ({reason, browser:{message:messages[status]}})
  const unknown = reason => result('unknown',reason)
  if (!a || !minute(a.minute) || a.explicit!==true || a.id!==r.consent.id ||
      a.by!==r.consent.by || a.grant!==r.consent.grant || a.assessment!==r.assessment ||
      !same(a.target,r.target)) return unknown('original')
  if (v?.approval!==a.id || v.minute!==at) return unknown('current evidence')
  if (['revoked','superseded'].includes(v.state)) return result('fresh',v.state)
  if (!complete(v.scope)) return unknown('current scope')
  if (!same(a.target,v.scope)) return result('fresh','scope changed')
  if (v.state!=='active') return unknown('standing')
  if (g?.actor!==a.by || g.grant!==a.grant || g.approval!==a.id ||
      !same(g.scope,a.target) || g.right!=='approve' || !validAt(g,a.minute)) return unknown('signing authority')
  if (t?.previous!==a.by || t.successor!==r.owner || t.id!=='transfer' ||
      !minute(t.effective) || t.effective<=a.minute || g.until!==t.effective ||
      typeof t.basis!=='string' || !t.basis.trim()) return unknown('transition')
  if (!c || !Number.isSafeInteger(c.revision) || c.revision<1) return unknown('buyer policy')
  if (c.policy==='fresh') return result('fresh','buyer policy')
  if (!['office','successor'].includes(c.policy)) return unknown('buyer policy')
  const d = c.decision
  if (d?.approval!==a.id || !same(d.scope,a.target) || d.transition!==t.id ||
      d.policy!==c.policy || d.revision!==c.revision ||
      !minute(d.minute) || d.minute<t.effective) return unknown('continuity evidence')
  const office = c.policy==='office'
  const role = office?c.officeGrant:t.successorGrant
  if (d.actor!==(office?'buyer-office':t.successor) || role?.holder!==d.actor ||
      !validAt(role,d.minute) || !Array.isArray(role.rights) || !role.rights.includes('retain'))
    return unknown('continuity authority')
  if (d.choice==='renew') return result('fresh','authorized renewal required')
  if (d.choice!=='retain') return unknown('decision')
  return result('applicable','authorized continuity')
}

export function browserStatus(record) {
  return assess(record).browser
}
