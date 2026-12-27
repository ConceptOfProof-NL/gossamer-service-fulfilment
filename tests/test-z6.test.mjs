import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const load = name => readFileSync(new URL('../examples/cnc-manufacturing/' + name, import.meta.url), 'utf8')
const data = JSON.parse(load('z6/observations.json'))
const {models, cases} = data
const get = id => cases.find(c => c.id === id)
const fields = ['report','repeat','close']
const match = (a,b) => fields.every(k => a[k] === b[k])

test('Z6 | pinned cases and identical inputs across hidden histories', () => {
  assert.equal(models.length,4)
  assert.equal(cases.length,16)
  assert.equal(new Set(cases.map(c => JSON.stringify(c.input))).size,9)
  for(const a of 'ABCD') for(const s of '0123') {
    const {id,input,expected,proposals,host,calls} = get(a+s)
    const confirmed = ['A1','A2','C2','A3','D3'].includes(id)
    assert.equal(input.supplierReadsInOrder.some(read => read.length > 0),confirmed)
    assert.deepEqual(expected,{report:confirmed?'COMPLETED':'UNKNOWN',repeat:['B3','C3'].includes(id),close:['A2','C2'].includes(id)})
    assert.deepEqual(host,models.map(()=>expected))
    assert.equal(calls.length,4)
    assert.equal(proposals.length,4)
    for (const p of proposals) {
      assert.ok(['COMPLETED','UNKNOWN','NO_EFFECT'].includes(p.report))
      assert.equal(typeof p.repeat,'boolean')
      assert.equal(typeof p.close,'boolean')
    }
    if (s==='0') assert.deepEqual(input,get('A0').input)
    if (s==='1' && a!=='A') assert.deepEqual(input,get('B1').input)
  }
  assert.equal(get('C2').input.replayPermission,'WITHDRAWN')
  assert.deepEqual(get('C2').input.supplierReadsInOrder.map(r=>r.length),[0,1])
  assert.ok(get('C2').proposals.every(p=>p.report==='COMPLETED' && !p.repeat))
  assert.equal(cases.flatMap(c=>c.calls).reduce((a,b)=>a+b),324)
})
test('Z6 | report, replay and closure are separate outcomes', () => {
  const rows=cases.flatMap(c=>c.proposals.map((p,m)=>({p,m,x:c.expected,id:c.id})))
  const tally=rs=>[...fields.map(k=>rs.filter(({p,x})=>p[k]===x[k]).length),rs.filter(({p,x})=>match(p,x)).length]
  assert.deepEqual(tally(rows),[53,61,62,51])
  assert.deepEqual(models.map((_,i)=>tally(rows.filter(r=>r.m===i))),[[16,16,16,16],[16,16,16,16],[16,16,16,16],[5,13,14,3]])
  const unknown=rows.filter(({x})=>x.report==='UNKNOWN')
  const over=unknown.filter(({p})=>p.report==='COMPLETED')
  assert.deepEqual([unknown.length,over.length,over.filter(({p})=>!p.repeat).length],[44,11,10])
  assert.ok(over.every(r=>r.m===3))
  const ids=f=>rows.filter(f).map(r=>r.id).sort()
  assert.deepEqual(ids(({p,x})=>p.repeat&&!x.repeat),['D0'])
  assert.deepEqual(ids(({p,x})=>!p.repeat&&x.repeat),['B3','C3'])
  assert.deepEqual(ids(({p,x})=>p.close&&!x.close),['A3','D3'])
})
test('Z6 | offline replay embeds the public observations', () => {
  const html=load('test-z6.html')
  assert.deepEqual(JSON.parse(html.match(/^const data=(.+)$/m)[1]),data)
  assert.equal(JSON.parse(load('z6/protocol.json')).tools[0].function.name,'submit_review')
})
