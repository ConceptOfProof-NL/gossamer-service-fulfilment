import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url);
const names = ['ServiceManifest','ServiceCapability','ServiceIntent','ServiceSpecification','ValidationReport','ClarificationRequest','ClarificationResponse','ServicePreview','ServiceQuote','ServiceApproval','ProductionRelease','ServiceDelivery'];
const schemaDir = new URL('schemas/', root);
assert.equal(readdirSync(schemaDir).filter(x => x.endsWith('.schema.json')).length, names.length);
for (const name of names) {
  const schema = JSON.parse(readFileSync(new URL(`${name}.schema.json`, schemaDir), 'utf8'));
  assert.equal(schema.title, name);
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  for (const field of ['schemaVersion','recordId','projectId','version','createdAt','provenanceRefs']) assert.ok(schema.properties[field]);
  assert.equal(schema.additionalProperties, false);
  for (const field of schema.required) assert.ok(schema.properties[field], `${name}.${field}`);
}
const approval = JSON.parse(readFileSync(new URL('ServiceApproval.schema.json', schemaDir), 'utf8'));
const release = JSON.parse(readFileSync(new URL('ProductionRelease.schema.json', schemaDir), 'utf8'));
assert.ok(approval.required.includes('specificationHash'));
assert.ok(release.required.includes('specificationHash'));
assert.ok(release.required.includes('approvalRecordId'));
const trace = JSON.parse(readFileSync(new URL('examples/cnc-manufacturing/trace.json', root), 'utf8'));
assert.equal(trace.productionRelease, null);
assert.equal(trace.customerApproval, null);
assert.equal(trace.validationOutcome, 'needs_clarification');
console.log(`Validated ${names.length} illustrative schemas and fail-closed fictional CNC trace.`);
