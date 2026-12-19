import { createHash } from 'node:crypto';
const digest = record => createHash('sha256').update(JSON.stringify(record)).digest('hex');

// A narrow simulation of one fictional CNC order. Never issues a real release.
export function nextStep({ spec, validation, review, quote, approval, payment, active, at }) {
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
