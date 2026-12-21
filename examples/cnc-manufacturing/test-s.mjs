// Fictional serial replay. A receipt is per attempt, Q's event ID identifies the action.
import { isDeepStrictEqual as same } from 'node:util'
import { q, replayQ } from './test-q.mjs'

export const policies = ['order', 'stop']
export const start = [q.approve, q.a, q.b, q.loss]
export const assigned = [...start, q.transfer]
export const controls = {
  denyB: {id:'deny-B', register:'technical'},
  denyBoth: {id:'deny-both', register:'shared'},
  renewB: {id:'renew-B', register:'renew-technical-grant'},
  outage: {id:'offline', register:'offline'},
  restore: {id:'online', register:'online'}
}
export function replayS(policy, records) {
  if (!policies.includes(policy)) throw Error('Unknown policy')
  const seen = new Map(), accepted = [], revoked = new Set()
  const local = {A:0, B:0}
  let online = true, current = {authorityRevision:0, decisionRevision:0, active:[],
    verdict:'HOLD', approvalRef:null, revoked:[], transfer:null, first_blocking_gate:'approval'}

  function apply(record, row) {
    const {attempt = record.id, ...event} = record
    if (!attempt || typeof attempt !== 'string') return 'INVALID_ID'
    if (seen.has(attempt)) return same(seen.get(attempt),record) ? 'DUPLICATE' : 'ID_CONFLICT'
    seen.set(attempt, record)
    if ('register' in event) {
      if (!Object.values(controls).some(c=>same(c,event))) return 'INVALID_FIXTURE'
      if (event.register === 'shared') { revoked.add('C'); revoked.add('technical') }
      if (event.register === 'technical') revoked.add('technical')
      // Supplemental control: a replacement grant (same technical role)
      // advances B locally. Q has no such event, so test in the stop arm only.
      if (event.register === 'renew-technical-grant') {
        if (policy !== 'stop') throw Error('Not part of the paired experiment')
        local.B++
      }
      if (event.register === 'offline') online = false
      if (event.register === 'online') online = true
      return 'REGISTER_UPDATED'
    }

    let candidate = event
    if (event.kind === 'withdraw') {
      if (!['A','B'].includes(event.stop)) return 'INVALID_FIXTURE'
      row.expectedRevision = policy === 'stop' ? local[event.stop] : current.authorityRevision
      if (event.authorityRevision !== row.expectedRevision) return 'AUTHORITY_REVISION_MISMATCH'
      row.registerCheck = !online ? 'UNKNOWN' : revoked.has(event.by) ? 'REVOKED' : 'CLEAR'
      if (!online) return 'REGISTER_UNAVAILABLE'
      if (revoked.has(event.by)) return 'SHARED_REVOCATION'
      // The submitted binding is retained in row.input. This projects to Q only
      // after checking the chosen binding and the external shared register.
      if (policy === 'stop') candidate = {...event, authorityRevision:current.authorityRevision}
    }
    const next = replayQ([...accepted,candidate]).at(-1)
    if (next.status !== 'APPLIED') return next.status
    if (next.authorityRevision !== current.authorityRevision) {
      // Q's entire authority event vocabulary concerns A (finance and C).
      if (![q.loss.id,q.transfer.id,q.revokeC.id].includes(event.id)) throw Error('Unmapped authority event')
      local.A++
    }
    current = next
    accepted.push(candidate)
    return 'APPLIED'
  }

  return structuredClone(records).map((input,i)=>{
    const row={seq:i+1,input,registerCheck:'NOT_CHECKED'}
    const status=apply(input,row)
    const {authorityRevision,decisionRevision,active,approvalRef,verdict,first_blocking_gate,revoked:lost,transfer}=current
    return {...row,status,authorityRevision,local:{...local},decisionRevision,active,approvalRef,
      verdict,first_blocking_gate,lost,transfer,online,denied:[...revoked].sort()}
  })
}

// Capture the B withdrawal before or after transfer, without reading the simulator's answer.
export const pending = p => ({...q.clearB,authorityRevision:p==='order'?1:0})
export const freshB = p => ({...q.clearB,authorityRevision:p==='order'?2:0})
export const cases = p => ({
  S1:[...assigned,pending(p)],
  S2:[...assigned,controls.denyB,freshB(p)],
  S3:[...assigned,controls.denyBoth,q.withdraw,freshB(p)],
  S4:[...assigned,{...q.withdraw,authorityRevision:1}],
  S5:[...assigned,q.withdraw,freshB(p),freshB(p),q.fresh,q.fresh],
  S6:[...assigned,controls.outage,freshB(p)]
})
