import test from 'node:test'
import assert from 'node:assert/strict'
import { variants, review, report } from '../examples/cnc-manufacturing/test-y03.mjs'

const A = variants['Y03-A'], B = variants['Y03-B']
const expectedA = {
  operatorPress: 'OBSERVED', linkedLeadInstructionIssued: 'UNKNOWN',
  instructionAcknowledged: 'UNKNOWN', operatorAuthorityAtPress: 'UNKNOWN',
  productionAtLock: 'STARTED', effectAttributableToPress: 'UNKNOWN'
}
const expectedB = { ...expectedA, linkedLeadInstructionIssued: 'OBSERVED' }

test('A adds only the press to Y03 and B adds only the instruction to A', () => {
  const { instruction, ...rest } = B
  assert.equal(instruction.at, 42)
  assert.deepEqual(rest, A)
  const { attempt, ...base } = A
  assert.equal(attempt.at, 45)
  assert.deepEqual(base, report().original.input)
})
test('published assessment is unchanged in both variants, including its lead-only count', () => {
  const { original, variants } = report()
  assert.equal(original.published.attempt, 'NONE_OBSERVED')
  for (const {published} of variants) assert.deepEqual(published, original.published)
})
test('A keeps the press even without lead attribution', () => assert.deepEqual(review(A), expectedA))
test('B adds issuance only, without implying receipt, compliance or authority', () =>
  assert.deepEqual(review(B), expectedB))
test('missing or out-of-scope press cannot establish a linked intervention', () => {
  for (const attempt of [null, ...[{at:60},{source:''},{actor:'lead'},{revision:3},{notice:'other'}]
    .map(change => ({...B.attempt,...change}))]) {
    assert.deepEqual(review({...B,attempt}), {...expectedA,operatorPress:'UNKNOWN'})
  }
})
test('late, misdirected, unlinked or out-of-scope instruction preserves the press', () => {
  for (const change of [{at:46},{to:'other'},{from:'other'},{source:''},{linkedPress:'other'},
    {control:'other'},{action:'resume'},{revision:3},{order:'other'},{grant:'other'},
    {notice:'other'},{decision:'other'}]) {
    assert.deepEqual(review({...B,instruction:{...B.instruction,...change}}),expectedA)
  }
})
const grant = {
  order:'synthetic-01', revision:4, grant:'release-B', decision:'start-1', notice:'N1',
  actor:'operator', action:'stop', control:'panel-1', source:'role-register',
  at:40, until:46, allowed:true
}
test('separate authority can be established without any instruction', () => {
  assert.deepEqual(review({...A,operatorGrant:grant}),{...expectedA,operatorAuthorityAtPress:'ALLOWED'})
})
test('an explicit denial preserves the observed event and instruction', () => {
  assert.deepEqual(review({...B,operatorGrant:{...grant,allowed:false}}),
    {...expectedB,operatorAuthorityAtPress:'DENIED'})
})
test('expired, future or unrelated grants do not establish authority at second 45', () => {
  for (const change of [{until:45},{at:46},{actor:'lead'},{revision:3},{control:'other'},
    {action:'resume'},{source:''},{allowed:'yes'}]) {
    assert.deepEqual(review({...B,operatorGrant:{...grant,...change}}),expectedB)
  }
})
test('neither a press nor an accepted command establishes production state', () => {
  for (const production of [null,{...B.production,revision:3}]) {
    const response = {...B.attempt,at:46,forId:B.attempt.id,result:'ACCEPTED'}
    assert.deepEqual(review({...B,response,production}),{...expectedB,productionAtLock:'UNKNOWN'})
  }
})
