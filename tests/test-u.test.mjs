import {test} from 'node:test'
import assert from 'node:assert/strict'
import {browserStatus} from '../examples/cnc-manufacturing/test-u.mjs'
import {cases,controls} from '../examples/cnc-manufacturing/test-u-cases.mjs'
const expectedMessage = {
  applicable:'Existing approval remains applicable.',
  fresh:'Fresh approval is required.',
  unknown:'Approval status cannot currently be established.'
}
for (const {name,record,expected} of [...cases,...controls]) test(name,()=>{
  const before=structuredClone(record)
  const wanted={message:expectedMessage[expected]}
  assert.deepEqual(browserStatus(record),wanted)
  assert.deepEqual(browserStatus(record),wanted)
  assert.deepEqual(record,before)
})
test('new evidence replaces a cached positive answer without rewriting the approval',()=>{
  const f=structuredClone(cases.find(c=>c.expected==='applicable').record)
  const original=structuredClone(f.original)
  assert.equal(browserStatus(f).message,expectedMessage.applicable)
  f.current.state='revoked'
  assert.equal(browserStatus(f).message,expectedMessage.fresh)
  assert.deepEqual(f.original,original)
})
