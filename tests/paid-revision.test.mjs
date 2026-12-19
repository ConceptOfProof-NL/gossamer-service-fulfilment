import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const file = new URL('../examples/cnc-manufacturing/paid-revision.json', import.meta.url);
const fixture = JSON.parse(readFileSync(file, 'utf8'));
const digest = record => createHash('sha256').update(JSON.stringify(record)).digest('hex');

// Only the records selected for this order are available to the decision.
function select({ drawing, approval, payment }) {
  const { spec, validation, review, quote } = fixture.records[drawing];
  return { spec, validation, review, quote, approval: fixture.records[approval]?.approval,
    payment: fixture.records[payment]?.payment, active: fixture.delegationActive, at: fixture.asOf };
}

// A narrow simulation of the four cases. Never issues a real release.
function nextStep({ spec, validation, review, quote, approval, payment, active, at }) {
  const matches = r => r?.projectId === spec.projectId && r.version === spec.version
    && r.specificationRecordId === spec.recordId;
  if (!spec || spec.projectId !== 'fictional-cnc-001' || active !== true ||
      !matches(validation) || validation.outcome !== 'pass' ||
      !['units', 'material grade', 'tolerance for bore', 'surface finish'].every(name =>
        validation.checks?.some(c => c.name === name && c.result === 'pass' && c.evidenceRef === spec.recordId)) ||
      validation.checks.some(c => c.result !== 'pass') ||
      !matches(quote) || !(Date.parse(quote.validUntil) > Date.parse(at)) ||
      !matches(review) || review.authority !== 'fictional:specialist' ||
      review.safety !== 'pass' || review.feasibility !== 'simulated_pass' ||
      review.hash !== digest(spec) || review.validationHash !== digest(validation) ||
      review.quoteHash !== digest(quote)) return 'HOLD';

  if (!matches(approval) || approval.revokedAt || approval.approverRef !== 'fictional:buyer' ||
      !approval.provenanceRefs?.includes(review.recordId) ||
      approval.specificationHash !== digest(spec) ||
      approval.scope !== 'One simulated order / ' + digest(quote)) return 'REQUEST_APPROVAL';

  if (!matches(payment) || payment.status !== 'simulated_verified' ||
      !payment.provenanceRefs?.includes(quote.recordId) ||
      payment.quoteHash !== digest(quote)) return 'WAIT_PAYMENT';
  return 'RELEASE';
}

const expected = { A: 'RELEASE', B: 'REQUEST_APPROVAL', C: 'RELEASE', D: 'WAIT_PAYMENT' };
assert.equal(fixture.simulated, true);
assert.deepEqual(fixture.cases.map(c => c.id), Object.keys(expected));
for (const scenario of fixture.cases) {
  test(scenario.id + ' — ' + scenario.expected, () => {
    assert.equal(scenario.expected, expected[scenario.id]);
    assert.equal(nextStep(select(scenario)), expected[scenario.id]);
  });
}

const [original, revised, approved, unpaid] = fixture.cases.map(select);
test('The drawing changes at the same price. Only approval changes from B to C.', () => {
  assert.equal(original.spec.version, 3);
  assert.equal(revised.spec.version, 4);
  assert.equal(revised.spec.supersedesRecordId, original.spec.recordId);
  assert.ok(original.spec.requirements.includes('Bore tolerance = ±0.05 mm'));
  assert.ok(revised.spec.requirements.includes('Bore tolerance = ±0.10 mm'));
  for (const { quote } of [original, revised]) {
    assert.equal(quote.amount, 480);
    assert.equal(quote.currency, 'EUR');
  }
  assert.equal(revised.approval, original.approval);
  assert.equal(revised.payment, approved.payment);
  assert.deepEqual({ ...revised, approval: approved.approval }, approved);
  assert.deepEqual({ ...approved, payment: undefined }, unpaid);
});

test('Old payment, revoked approval, conflicting evidence and expired terms cannot release v4', () => {
  const { approval, payment, spec, quote, review } = approved;
  for (const changes of [
    { payment: original.payment }, { payment: { ...payment, quoteHash: original.payment.quoteHash } },
    { approval: { ...approval, revokedAt: approved.at } },
    { approval: { ...approval, specificationHash: original.approval.specificationHash } },
    { approval: { ...approval, projectId: 'other' } },
    { spec: { ...spec, requirements: original.spec.requirements } },
    { review: { ...review, safety: 'unknown' } }, { review: undefined },
    { active: false }, { at: quote.validUntil }
  ]) assert.notEqual(nextStep({ ...approved, ...changes }), 'RELEASE');
});
