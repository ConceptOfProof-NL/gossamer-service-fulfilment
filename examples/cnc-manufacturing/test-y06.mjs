// Synthetic Y06 comparison. All times use one fictional clock.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { assess, cases, scope } from './test-y.mjs'

const source = new URL('./test-y.mjs', import.meta.url)
const sha256 = createHash('sha256').update(readFileSync(source, 'utf8').replaceAll('\r\n', '\n')).digest('hex')
if (sha256 !== 'ef41277d10f9999832239759b2946bc34a38e3bcf9eb62f24f66ce4dc5ed6794')
  throw new Error('Test Y source differs from the reviewed version')

const base = cases.find(c => c.id === 'Y06').record
const lock = 60
// Journal lists all other active and incoming holds and requests from 44 to 60.
// The job is otherwise eligible to start. Any single active hold blocks it.
const journal = {
  ...scope, from: 44, through: lock, finalizedAt: 65, complete: true,
  source: 'state-monitor', otherwiseEligible: true,
  otherHolds: [], otherRequests: []
}
const material = {
  ...scope, id: 'material-1', reason: 'material', from: 44, through: lock,
  source: 'material-register', independentOf: 'stop-1'
}
const enriched = {
  ...base,
  attempt: { ...base.attempt, idCreatedAt: 45, source: 'command-log' },
  production: { ...base.production, holdId: 'hold-1', writtenBy: 'controller',
    writtenAt: 48, idOrigin: 'at-application' },
  trace: { ...scope, source: 'state-monitor', holdId: 'hold-1',
    from: 48, through: lock, uninterrupted: true }
}
export const variants = {
  'Y06-A': structuredClone({ ...enriched, journal }),
  'Y06-B': structuredClone({ ...enriched, journal: { ...journal, otherHolds: [material] } })
}

const scoped = e => !!e && Object.keys(scope).every(k => scope[k] === e[k])
const interval = e => scoped(e) && Number.isFinite(e.from) && Number.isFinite(e.through) && e.from <= e.through
const covers = (e, t) => e.from <= t && t <= e.through
const named = s => typeof s === 'string' && s.trim().length > 0

export function review(r) {
  const {attempt:a, response:b, production:p, trace:t, journal:j} = r
  const published = assess(r)
  const accepted = published.response === 'ACCEPTED'
  const nativeId = accepted && a.source === 'command-log' && a.idCreatedAt === a.at &&
    scoped(p) && p.forId === a.id && named(p.holdId) && p.writtenBy === 'controller' &&
    p.idOrigin === 'at-application' && Number.isFinite(p.at) && p.writtenAt === p.at
  const timely = accepted && scoped(p) && Number.isFinite(p.at) && p.at > b.at && p.at < lock &&
    Number.isFinite(r.executionSeconds) && p.at - a.at <= r.executionSeconds
  const continuous = published.outcome === 'HELD' && interval(t) && t.source === 'state-monitor' &&
    named(p.holdId) && t.holdId === p.holdId && t.from === p.at && t.through >= lock &&
    t.uninterrupted === true
  const linked = nativeId && timely && continuous
  const complete = interval(j) && j.source === 'state-monitor' && j.complete === true &&
    j.from <= 44 && j.through >= lock && Number.isFinite(j.finalizedAt) && j.finalizedAt > j.through &&
    Array.isArray(j.otherRequests) && Array.isArray(j.otherHolds) &&
    j.otherHolds.every(h => interval(h) && named(h.source) && named(h.id) && h.id !== p?.holdId) &&
    j.otherRequests.every(q => scoped(q) && named(q.id) && q.id !== a?.id && Number.isFinite(q.at))
  const holds = complete ? j.otherHolds : []
  const prior = accepted && complete && j.from < a.at && holds.some(h => h.from < a.at && covers(h,a.at))
  const eligible = accepted && complete && j.from < a.at && j.otherwiseEligible === true
  const overlap = complete && holds.some(h => h.from <= lock && h.through >= j.from)
  const independent = accepted && holds.find(h => h.independentOf === a.id && covers(h,lock))
  // Sensitivity check only. Keep other recorded intervals fixed. Never predict a start.
  return {
    nativeCommandLink: nativeId ? 'SUPPORTED' : 'UNKNOWN',
    withinExecutionWindow: timely ? 'SUPPORTED' : 'UNKNOWN',
    sameHoldThroughLock: continuous ? 'SUPPORTED' : 'UNKNOWN',
    holdAppliedForCommand: linked ? 'SUPPORTED' : 'UNKNOWN',
    beforeAttempt: prior ? 'ALREADY_HELD' : eligible && !holds.some(h => covers(h,a.at)) ? 'CLEAR' : 'UNKNOWN',
    competingRecords: !complete ? 'UNKNOWN' : overlap || j.otherRequests.length ? 'PRESENT' : 'NONE_IN_WINDOW',
    atLockWithoutCommandHold: independent ? 'OTHER_INDEPENDENT_HOLD' :
      complete && !j.otherRequests.length && !holds.some(h => covers(h,lock)) ? 'NO_OTHER_HOLD_LISTED' : 'UNKNOWN',
    distinctTransition: linked && eligible && !overlap && !j.otherRequests.length ? 'CLEAR_TO_HELD' :
      linked && prior && holds.some(h => h.from < a.at && covers(h,p.at)) ? 'ADDITIONAL_HOLD' : 'UNKNOWN',
    wouldStartWithoutCommand: independent ? 'NO_UNDER_FIXTURE_RULES' : 'UNKNOWN'
  }
}

// Only for the two complete fixtures. Remove the command hold, leaving
// independently stipulated material restrictions and all times unchanged.
export function timeline(r, omitCommandHold = false) {
  const intervals = omitCommandHold ? r.journal.otherHolds :
    [...r.journal.otherHolds, { ...r.trace, id: r.trace.holdId }]
  return [44,45,46,48,lock].map(at => ({
    at, activeHoldIds: intervals.filter(h => covers(h,at)).map(h => h.id)
  }))
}

export function report() {
  const run = ([id,input]) => ({id,input,published:assess(input),review:review(input)})
  return { synthetic:true, runtime:process.version, baseline:'de2e416d7b2845ba3a9eff0b806972364275984d',
    sha256, lock, original:run(['Y06',base]), variants:Object.entries(variants).map(pair => ({
      ...run(pair), asRecorded:timeline(pair[1]), withoutCommandHold:timeline(pair[1],true)
    })) }
}
if (import.meta.main) console.log(JSON.stringify(report(),null,2))
