// Local research fixture only. Test O owns the order checks. No production action.
import { isDeepStrictEqual as same } from 'node:util'
import { events, replayO } from './test-no.mjs'

const orders = Object.values(events)
export const q = structuredClone(events)
q.withdraw.authorityRevision = 2
q.clearB.authorityRevision = 2
q.approve.decisionRevision = 0
q.fresh.decisionRevision = 5
export const pathQ = [q.approve, q.a, q.b, q.loss, q.transfer, q.withdraw, q.clearB, q.fresh]

export function replayQ(input) {
  const seen = new Map(), accepted = []
  let authorityRevision = 0, decisionRevision = 0
  let current = { active: [], revoked: [], transfer: null, approvalRef: null,
    verdict: 'HOLD', first_blocking_gate: 'approval' }

  function apply(record) {
    if (!record?.id) return 'INVALID_ID'
    if (seen.has(record.id)) return same(seen.get(record.id),record) ? 'DUPLICATE' : 'ID_CONFLICT'
    const {authorityRevision: ar, decisionRevision: dr, ...event} = record
    const base = orders.find(item => item.id === event.id)
    if (!base || !same(event,base)) return 'INVALID_FIXTURE'
    // A verified, scoped attempt has one immutable ID, even if it is too early.
    seen.set(record.id, record)
    if (event.kind === 'withdraw') {
      if (ar !== authorityRevision) return 'AUTHORITY_REVISION_MISMATCH'
      if (dr !== undefined) return 'INVALID_BINDING'
    } else if (event.kind === 'approve') {
      if (dr !== decisionRevision) return 'DECISION_REVISION_MISMATCH'
      if (current.active.length) return 'ACTIVE_STOP'
      if (ar !== undefined) return 'INVALID_BINDING'
    } else if (ar !== undefined || dr !== undefined) return 'INVALID_BINDING'

    const candidate = replayO([...accepted,event]).at(-1)
    if (candidate.applied !== 'APPLIED') return candidate.applied
    const { active, revoked, transfer, approvalRef, verdict, first_blocking_gate } = candidate
    if (!same([revoked,transfer],[current.revoked,current.transfer])) authorityRevision++
    if (!same([active,approvalRef,verdict],[current.active,current.approvalRef,current.verdict])) decisionRevision++
    current = { active, revoked, transfer, approvalRef, verdict, first_blocking_gate }
    accepted.push(event)
    return 'APPLIED'
  }

  return structuredClone(input).map((event,i) => {
    const status = apply(event)
    return { seq: i+1, event, status, authorityRevision, decisionRevision, ...current }
  })
}
