// Local counterexamples to Test Y. Synthetic, single-press records only.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { assess, cases, scope } from './test-y.mjs'

const original = cases.find(c => c.id === 'Y03').record
const press = {
  ...scope, at: 45, actor: 'operator', id: 'press-1', action: 'stop',
  channel: 'button', control: 'panel-1', source: 'independent-button-observer'
}
const instruction = {
  ...scope, at: 42, from: 'lead', to: 'operator', action: 'stop',
  control: 'panel-1', linkedPress: 'press-1', source: 'dispatch-log'
}
export const variants = {
  'Y03-A': structuredClone({ ...original, attempt: press }),
  'Y03-B': structuredClone({ ...original, attempt: press, instruction })
}

const inScope = e => e != null && Object.keys(scope).every(k => scope[k] === e[k])
const timed = e => inScope(e) && Number.isFinite(e.at) && e.at >= 22 && e.at < 60
const sourced = e => typeof e?.source === 'string' && e.source.trim() !== ''

// Only the new evidence dimensions are considered here. The old zero count
// covers the lead alone and carries no channel or observer metadata.
export function review(record) {
  const { attempt: a, instruction: i, operatorGrant: g, production: p } = record
  const observed = timed(a) && sourced(a) && a.actor === 'operator' &&
    a.channel === 'button' && a.action === 'stop' && a.control === 'panel-1' &&
    typeof a.id === 'string' && a.id.trim() !== ''
  const linked = observed && timed(i) && sourced(i) && i.at < a.at &&
    i.from === 'lead' && i.to === a.actor && i.control === a.control &&
    i.action === a.action && i.linkedPress === a.id
  // Optional control fixture: a separate role register, valid on [at, until).
  const covered = observed && inScope(g) && sourced(g) && g.actor === a.actor &&
    g.action === a.action && g.control === a.control && Number.isFinite(g.at) &&
    Number.isFinite(g.until) && g.at <= a.at && a.at < g.until
  const started = inScope(p) && p.at === 60 && p.state === 'STARTED'
  return {
    operatorPress: observed ? 'OBSERVED' : 'UNKNOWN',
    linkedLeadInstructionIssued: linked ? 'OBSERVED' : 'UNKNOWN',
    instructionAcknowledged: 'UNKNOWN', // Neither variant supplies this record.
    operatorAuthorityAtPress: covered && typeof g.allowed === 'boolean'
      ? (g.allowed ? 'ALLOWED' : 'DENIED') : 'UNKNOWN',
    productionAtLock: started ? 'STARTED' : 'UNKNOWN',
    effectAttributableToPress: 'UNKNOWN' // No independent, linked result in this pair.
  }
}

export function report() {
  const file = new URL('./test-y.mjs', import.meta.url)
  const sha256 = createHash('sha256').update(readFileSync(file,'utf8').replaceAll('\r\n','\n')).digest('hex')
  if (sha256 !== 'ef41277d10f9999832239759b2946bc34a38e3bcf9eb62f24f66ce4dc5ed6794')
    throw new Error('Published evaluator differs from the pinned Test Y copy')
  return {
    synthetic: true, runtime: process.version, commit: 'de2e416d7b2845ba3a9eff0b806972364275984d',
    sha256, original: { input: original, published: assess(original) },
    variants: Object.entries(variants).map(([id,input]) =>
      ({ id, input, published: assess(input), local: review(input) }))
  }
}

if (import.meta.main) console.log(JSON.stringify(report(), null, 2))
