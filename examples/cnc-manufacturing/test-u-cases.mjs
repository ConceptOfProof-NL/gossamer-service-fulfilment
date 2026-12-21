import {fixture} from './test-u.mjs'

// Explicit expected outcomes in order of grant columns, independent of assess().
const grants = [[],['approve'],['retain'],['approve','retain']]
const oracle = {
  fresh:['fresh','fresh','fresh','fresh'],
  office:['applicable','applicable','applicable','applicable'],
  successor:['unknown','unknown','applicable','applicable'],
  unavailable:['unknown','unknown','unknown','unknown']
}
export const cases = []
for(const [policy,expected] of Object.entries(oracle)) {
  grants.forEach((rights,i)=>{
    for (const changed of [false,true]) cases.push({
      name:[policy, rights.join('+')||'none',changed?'v6':'v5'].join(' / '),
      expected:changed?'fresh':expected[i], record:fixture(rights,policy,changed)
    })
  })
}

export const controls = []
function check(name, mutate, expected='unknown') {
  const record=fixture(['approve','retain'],'successor',false)
  mutate(record)
  controls.push({name, expected, record})
}
for(const key of ['original','signing','transfer','continuity','current'])
  check('missing '+key, r=>delete r[key])
check('no explicit approval',r=>r.original.explicit=false)
check('wrong signing identity',r=>r.signing.actor='buyer-B')
check('authority starts late',r=>r.signing.from=11)
check('signing scope mismatch',r=>r.signing.scope.order='other')
check('signing at exclusive end',r=>r.signing.until=10)
check('transfer at signing',r=>r.transfer.effective=10)
check('no transfer basis',r=>r.transfer.basis='')
check('no authorized determination',r=>r.continuity.decision=null)
check('decision bound to different event',r=>r.continuity.decision.transition='old')
check('decision bound to different approval',r=>r.continuity.decision.approval='old')
check('decision bound to different scope',r=>r.continuity.decision.scope.quote='old')
check('policy revised',r=>r.continuity.revision++)
check('decision before transfer',r=>r.continuity.decision.minute=19)
check('decision at transfer',r=>r.continuity.decision.minute=20,'applicable')
check('decision after check',r=>r.continuity.decision.minute=31)
check('agent asserts retention',r=>r.continuity.decision.actor='agent')
check('retention right expired',r=>r.transfer.successorGrant.until=25)
check('office cannot use successor grant',r=>{r.continuity=fixture([],'office',false).continuity;r.continuity.officeGrant.rights=[]})
check('authorized renewal',r=>r.continuity.decision.choice='renew','fresh')
check('revoked despite continuity',r=>r.current.state='revoked','fresh')
check('superseded despite continuity',r=>r.current.state='superseded','fresh')
check('stale status',r=>r.current.minute--)
check('status unavailable',r=>r.current.state='unavailable')
check('other receipt',r=>r.current.approval='other')
check('incomplete scope',r=>delete r.current.scope.version)
check('version alone changed',r=>r.current.scope.version++,'fresh')
check('same version different material',r=>r.current.scope.material='changed','fresh')
check('different quote',r=>r.current.scope.quote='changed','fresh')
check('buyer decision changed',r=>r.current.scope.decision++,'fresh')
check('browser override ignored',r=>{r.current.state='revoked';r.browser={approved:true}},'fresh')
