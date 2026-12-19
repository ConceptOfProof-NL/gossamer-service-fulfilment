// Offline decision replay for one fictional order. No external actions.
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import assert from 'node:assert/strict';
import { nextStep } from './next-step.mjs';

const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const order = read('paid-revision.json');
const example = read('test-e.json');
const { decline, lateV3, v4, scenarios } = example;
const { spec, validation, review, quote, payment } = order.records[example.current];
const v3 = order.records.v3.approval;
assert(order.simulated && example.simulated && order.order === example.order);
assert.equal(payment.recordId, example.paymentRef);
assert.equal(decline.projectId, spec.projectId);
assert.equal(decline.version, spec.version);
assert.equal(decline.actor, 'fictional:buyer');
assert.equal(decline.decision, 'Declined v4');
assert.deepEqual(decline.provenanceRefs, [review.recordId, quote.recordId]);

const messages = {
  decline, lateV3, v3, v4,
  secondV4: { ...v4, recordId: 'ServiceApproval-E-v4-copy' },
  conflict: { ...v4, specificationHash: v3.specificationHash }
};
export { scenarios };

// Receipt order drives this fixed example. A decline closes this decision.
// A new decision, a refund or a cancellation after release would be separate workflows.
export function replay(sequence) {
  const events = [];
  const seen = new Map([[v3.recordId, v3]]);
  let accepted = null, declined = false, disputed = false, release = null;
  const state = () => ({ drawing: spec.recordId, approval: accepted?.recordId ?? null,
    declined, disputed, payment: payment.recordId, release: release?.recordId ?? null });

  for (const [i, key] of sequence.entries()) {
    const receivedAt = new Date(Date.parse(decline.createdAt) + (i + 1) * 60000).toISOString();
    const check = approval => nextStep({ spec, validation, review, quote, approval,
      payment, active: order.delegationActive, at: receivedAt });
    const event = { sequence: i + 1, receivedAt, key };
    if (key === 'release') {
      const reasons = [];
      const decision = check(accepted);
      if (decision !== 'RELEASE') reasons.push(decision === 'REQUEST_APPROVAL' ? 'Buyer approval required' : decision);
      if (declined) reasons.push('Buyer declined v4');
      if (disputed) reasons.push('Conflicting message ID');
      if (reasons.length) event.outcome = 'HELD';
      else if (release) event.outcome = 'REUSED_RELEASE';
      else {
        release = { recordId: 'SimulatedRelease-E', createdAt: receivedAt, version: spec.version,
          specificationRecordId: spec.recordId, approvalRecordId: accepted.recordId,
          paymentVerificationRef: payment.recordId };
        event.outcome = 'SIMULATED_RELEASE';
      }
      event.reasons = reasons;
    } else {
      assert(Object.hasOwn(messages, key), 'Unknown fixture message');
      const message = messages[key];
      const prior = seen.get(message.recordId);
      const stale = message.version !== spec.version;
      Object.assign(event, { source: message, sourceTime: message.approvedAt ?? message.createdAt,
        staleVersion: stale, duplicate: !!prior && isDeepStrictEqual(prior, message) });
      if (prior && !event.duplicate) {
        disputed = true;
        accepted = null;
        event.outcome = 'ID_CONFLICT';
      } else if (prior) event.outcome = 'DUPLICATE_IGNORED';
      else if (message === decline) {
        declined = true;
        accepted = null;
        event.outcome = 'DECLINED';
      } else if (stale) event.outcome = 'STALE_VERSION';
      else if (declined || disputed) event.outcome = 'CLOSED_DECISION';
      else if (check(message) !== 'RELEASE') event.outcome = 'INVALID_APPROVAL';
      else if (accepted) event.outcome = 'REDUNDANT_APPROVAL';
      else {
        accepted = message;
        event.outcome = 'APPROVAL_ACCEPTED';
      }
      if (!prior) seen.set(message.recordId, message);
    }
    events.push({ ...event, state: state() });
  }
  return { events, release, final: state() };
}
