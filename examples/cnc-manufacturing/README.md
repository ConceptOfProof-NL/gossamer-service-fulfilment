# CNC manufacturing: fictional email-first reference

This example uses fictional customer and manufacturer names, dummy file references, and simulated production. It contains no CAD file, machine instruction, toolpath, or live machine connection.

1. A customer emails a CAD model, drawing, and request. Store original bytes securely, record checksums and versions, and treat both email and attachments as untrusted.
2. Link the message to a project only after sender and project identity checks. Never expose one customer's files to another.
3. Extract a draft intent. Specialist CAD/DFM tools, manufacturer-approved capability rules, and a qualified reviewer determine technical feasibility. An LLM can draft language but cannot certify manufacturability.
4. Check units, dimensions, material, tolerances, radii, tooling, access, machine limits, finish, quantity, feasibility, commercial terms, and lead time. An unknown value remains unknown.
5. Send ordinary-language clarification by email. Bind every reply to the request and project, verify the sender, update the versioned specification, and repeat validation. Contradictions or unresolved requirements escalate.
6. Prepare a final specification and quote. A qualified human manufacturing reviewer approves the initial pilot.
7. Obtain explicit customer approval bound to the exact specification version and hash. A material change invalidates affected approvals.
8. Release only after technical, specialist, commercial, customer, payment (if applicable), and safety gates are satisfied. Record quality verification and delivery evidence.

The [sample trace](trace.json) demonstrates the *shape* of the lifecycle only. It is not evidence that a production workflow has been implemented or a part manufactured.

## Test K

[Try both commit orders](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-k) · [Simulation](test-k.mjs) · [Tests](../../tests/test-klm.test.mjs) · [@suirindo’s suggestion](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7876218054)

The buyer rejects drawing v4 while a release request cites decision revision 1. Two worker threads use separate connections to one temporary SQLite database. Each writer starts a write transaction before reading the current order. State, request outcome, receipt and audit entry commit together. The log sequence orders committed writes.

| First commit | Second operation | Same request retried |
| --- | --- | --- |
| Rejection | Release blocked, no receipt | Prior block |
| Release | Record late rejection for review | Original receipt only |

The first two trials force each order by making one writer encounter the other writer’s lock. Another 100 start from a shared signal. In the initial local run, rejection committed first 42 times and release first 58 times. The split varies between runs. Check receipt counts and history rather than a particular split. Each trial also checks a new request using the old revision and a changed scope using the original request key.

A late rejection remains visible. Cancellation after release is a separate, unresolved decision. This exercise covers a single database. It does not simulate a network partition, process crash or physical cancellation. The browser replays the two controlled traces.

## Test L

[Compare the clauses](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-l) · [Simulation](test-l.mjs) · [Tests](../../tests/test-klm.test.mjs) · [Xinghua Zhao’s suggestion](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7876008774)

The fictional supplier calls all 12 changes editorial. Each comparison records the clause, original and proposed values, source, comparison rule and assessor. The assessor is a small table of fixture rules. No human reviewer or automated language interpretation was used.

| Cases | What changes | Outcome |
| --- | --- | --- |
| L1–L4 | Internal routing, numeric formatting, units, spelling | Equivalent under the listed rules |
| L5–L8 | Tolerance, price, deadline, required evidence | Material |
| L9–L10 | Unspecified fit or timing | Unresolved, seek qualified review |
| L11–L12 | Multiple clauses | Material, with an unresolved clause also retained in L12 |

The original specification permits ±0.05 mm, or ±50 µm. A change to ±0.10 mm doubles the allowed deviation even at €480. Delivery terms and evidence obligations come from a fictional annex. An unknown value cannot earn an editorial exemption.

Only the routing note sits outside the approved records. The three equivalent edits inside the specification still fail the original specialist hash check. Updating just that comparison in a simulation exposes the next requirement, a buyer approval covering the new record. Both unchanged and newly approved reference pairs pass. Equivalence alone grants no permission.

## Test M

[Try independent stops](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-m) · [Simulation](test-m.mjs) · [Tests](../../tests/test-klm.test.mjs) · [Related discussion of independent grounds](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7876218054)

This fictional policy assumes verified identities and one order. One approval can suffice. Each equally empowered signer can independently stop release within scope. Only the same still-authorized signer can withdraw that stop by reference. Withdrawal clears earlier approvals. A fresh approval is required and cannot erase another signer’s stop. These are choices for this experiment.

- M1–M3 compare arrival order and duplicates. Evidence sequence advances on every arrival. Decision revision advances on a change in eligibility, scope, grounds or approving signers.
- M4–M10 check additional stops, withdrawal, revocation and unrecognized signers. M11–M17 cover other versions, co-approval, narrowed scope and outstanding operational checks.
- M18–M21 check additional grounds, distinct stop IDs, replayed approval and a second independent stop that survives fresh approval.

Of 21 final states, 18 were held and three were eligible. In eight cases the existing single-approval function returned RELEASE when given only an approval and the operational checks. The extra policy blocked those cases using information outside that function. These selected examples do not estimate a real-world failure rate.

### Run Tests K, L and M locally

Use Node.js 24 from the repository root. No dependencies or network access are required. The race uses a temporary directory and removes its own database afterwards.

```sh
node --test tests/test-klm.test.mjs
```

## Test N

[Compare the policies](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-n) · [Simulation](test-no.mjs) · [Checks](../../tests/test-no.test.mjs) · [Xinghua Zhao’s suggestion](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7878931689)

Can the supplier still rely on an earlier review? In L3 the buyer approved ±0.05 mm. A reviewer confirms that ±50 µm means the same thing. The rewritten specification has a different hash. The original decision remains intact.

Compare **N2 and N3** for an independent reproduction. Both use the same certificate issued at 09:30 UTC, the same revocation at 09:45 and the same check at 10:00 on 13 December 2026. Only the survival rule changes.

| Case | Reliance on the comparison | Buyer check |
| --- | --- | --- |
| N2 · no exception | NOT_EVALUABLE, seek a new review | REQUEST_APPROVAL |
| N3 · preserve-existing-bore-certificates-v1 | ALLOW under the named rule | REQUEST_APPROVAL |

The exception covers only a valid earlier certificate within its original scope. It cannot cure expiry or lack of authority at issue. N1–N16 also cover a replacement reviewer, a later material change, missing evidence and time boundaries. Validity ends at the exact UTC expiry instant. The buyer check is the separate L3 result after a simulated specialist refresh. The experiment grants no automatic approval for a rewrite.

## Test O

[Follow the stops](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-o) · [Simulation](test-no.mjs) · [Checks](../../tests/test-no.test.mjs) · [@suirindo’s proposal](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7881187259) · [Xinghua Zhao’s follow-up](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7881687111)

In this M21 variation, A and B identify stops. A separate buyer approved the order. The finance issuer loses authority. A registry rule allows C to take responsibility for A. The withdrawal must separately reference that authority path and stop.

| Event | Active IDs | Revision | Outcome |
| --- | --- | ---: | --- |
| Two stops | A, B | 3 | HOLD |
| Finance authority ends | A, B | 4 | HOLD |
| Responsibility transfers to C | A, B | 5 | HOLD |
| C explicitly withdraws A | B | 6 | HOLD |
| Restart and replay transfer, withdrawal and old approval | B | 6 | HOLD |
| Technical issuer withdraws B, old approval replayed | None | 7 | HOLD |
| Fresh buyer approval | None | 8 | RELEASE_ELIGIBLE |

This policy counts a change of authority as a decision revision. Duplicate arrivals advance the evidence sequence only. Each withdrawal clears earlier approvals. O1–O11 check the sequence, O12–O22 cover invalid events and O23 repeats the same approval. O24 deliberately removes A too early in a copy of the transfer result. HOLD still matches, but the ID check detects the error.

### Reproduce N and O

Use Node.js 24 in the repository root. The first command runs all 40 checks. The optional second command writes a new `tests/test-no-evidence.json` containing the comparison inputs, ordered checks, event trace and negative control. The third compares a new run to that file.

```sh
node --test tests/test-no.test.mjs
node tests/test-no.test.mjs --evidence
node tests/test-no.test.mjs --compare
```

Inspect `first_blocking_gate` and the skipped checks marked `NOT_EVALUATED` alongside the active stop IDs. The restart exercise reconstructs a temporary journal in fresh Node processes. The browser replays selected results. The tests assume fictional identity and signature checks. They do not cover a mid-write crash, distributed processing or real production. These are local checks by the authors. Independent review remains open.

## Tests R and R2

- [Test R · Who can sign?](https://conceptofproof.nl/gossamer-initiative/test-r.html#r) — Compare two buyer policies after a transfer of authority. [Replay 49 cases](approval/).
- [Test R2 · What would you do?](https://conceptofproof.nl/gossamer-initiative/test-r.html#r2) — Compare a decision with four models. [Recount 120 choices and their outcomes](approval/).
- [Test S · Independent stops](#test-s)
- [Test T · Delayed revocation](#test-t)
- [Test U · Approval continuity](#test-u)

## Test Z6

[Test Z6 · Did the order go through?](z6/README.md) compares what a caller can report, whether it may retry and who can close the incident after a lost response. Download the [interactive CNC replay](test-z6.html) and open it offline.

## Test Y

[Did the stop take effect?](TEST-Y.md) · [Missing evidence](https://conceptofproof.nl/gossamer-initiative/test-y.html#Y01) · [An unrelated hold](https://conceptofproof.nl/gossamer-initiative/test-y.html#Y21) · [Offline replay](test-y.html)

Compare 24 fictional records and 96 model proposals. Hide individual records to see which conclusions survive.

## Test W

[Operational responsibility](TEST-W.md) · [Interactive replay](https://conceptofproof.nl/gossamer-initiative/test-w.html#W02) · [Offline page](test-w.html)

Vary receipt time and recipient while preserving the original production record. Compare six fictional cases with the results of 24 model assessments.

## Test V

[Evidence before dispatch](TEST-V.md) · [Interactive replay](https://conceptofproof.nl/gossamer-initiative/test-v.html#G21) · [Offline page](test-v.html)

Compare a supplier check, a buyer decision and a historical dispatch across 24 fictional orders. Toggle independent ordering evidence in G14 and G15. G21 retains an incident despite a positive check.

## Test T

[Offline interactive replay](test-tu.html) · [Baseline](test-t.mjs) · [Dispatch cases](dispatch.mjs) · [Dispatch checks](../../tests/dispatch.test.mjs)

Download the raw HTML and open it locally. Select T or U. Both demos replay fictional observations. Run the tests from the repository root with Node 24.

```sh
node --test tests/test-t.test.mjs tests/dispatch.test.mjs tests/test-u.test.mjs
```

A technical reviewer withdrew stop B. What if authority had already ended but the receiving system learned this later? [Islam Gouda](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7912282618) proposed checking the effective time and current evidence. [@suirindo](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7912517377) suggested a linked reinstatement and separate treatment after dispatch. The examples below are ours. We have not received or reproduced the eight cases from the separate model.

The first 18 checks compare notification alone, current authority and evidence covering the original act. The 245 combinations are one parameter sweep. At T04 notification alone misses an earlier revocation. At T05 the act was valid when performed, even though authority later ended.

The 27 additional checks use the accepted Test S history with illustrative minutes t11 for withdrawal and t13 for the next checkpoint. D02 uses revocation at t10 and observation at t12. Preserve the withdrawal and append a linked reinstatement. D03 has a later revocation and preserves the earlier clearance while holding the next step. D04 leaves historical validity unresolved. D05 records an incident against a fictional prior dispatch. D06 checks a register before a delayed notice arrives. D14 requires a separate authorized withdrawal, new buyer decision and current verification. It never rehabilitates the old withdrawal. A separate control places revocation between withdrawal and the simulated dispatch at t11.5. Only the dispatch is affected.

The buyer's authority office monitors the register. The supplier's order controller owns the hold or incident. The technical owner can clear B again. The buyer approves the resulting decision and dispatch control verifies current authority. The simulated register must explicitly cover t13. A read up to one minute old is accepted only with that guarantee. These role assignments and limits are examples. Tests assume trusted inputs and serial observations. No monitoring service, message transport, live register, incident workflow, real dispatch or retry is implemented.

## Test U

[Offline interactive replay](test-tu.html) · [Continuity model](test-u.mjs) · [Matrix](test-u-cases.mjs) · [Checks](../../tests/test-u.test.mjs)

[Dr. Gouda asked](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7912039618) whether an organizational approval can outlast the signer's authority. The example uses the published R28 approval and transfer plus R34's revised scope. It retains the original receipt, authority at signing, transfer, authorized continuity decision and current evidence. A simulated browser receives one status message. The teaching demo lets the reader vary fictional inputs. It does not enforce a real privacy boundary.

Four successor grants (neither, approve new, retain existing, both) × four policies × two versions give 32 combinations. Six preserve the approval, 20 require fresh approval and six are unresolved. All 16 changed orders require fresh approval. With the same scope, the buyer's office can preserve an approval independently of the successor. Under successor confirmation, authority to approve new orders alone is insufficient. Missing evidence leaves the result unresolved. A further 35 controls and one repeat check bring U to 68 checks.

These counts describe selected examples under explicit policies. They do not measure model accuracy, independent replication, interoperability, commercial demand or standards adoption. No result authorizes production.

## Test S

[Interactive replay](test-s.html) (download the raw HTML file and open it in a browser) · [Simulation](test-s.mjs) · [64 checks](../../tests/test-s.test.mjs) · [Question from @suirindo](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7898224495)

Can the technical reviewer clear stop B after responsibility for financial stop A transfers to C? Test S reuses Q's fictional order. Finance has already lost authority when the B request is prepared. The transfer happens before the request arrives.

| Condition | Order-wide authority revision | Independent authority revisions |
| --- | --- | --- |
| A transfers to C | B's binding (1) is stale at revision 2. A and B stay active. | B's revision stays at 0. Only B clears. A keeps the order on hold. |
| Technical authority revoked, matching binding | B refused | B refused |
| Shared grant revoked for both actors | Both refused | Both refused |
| Stale A request | Refused | Refused |
| Repeated withdrawal and buyer approval | One effect each | One effect each |
| Register unavailable | Hold | Hold |

The shared register is a simulated additional input in both arms. With the original pending request and a known revocation, the order-wide check stops at the version mismatch. The independent check reaches the shared denial. We also use matching bindings to isolate the denial. A separate local control replaces only B's grant and checks that its old request fails.

After both stops clear, the buyer must approve decision revision 5. Only then does the simulation reach eligibility at revision 6. No production action runs. Each attempt ID is immutable. A fresh attempt can refer to the same fictional Q action after a rejection.

Run from the repository root with Node 24 and no network access:

~~~sh
node --test tests/test-s.test.mjs tests/test-q.test.mjs
~~~

The 64 S checks include permutations and negative controls. The 41 Q checks remain separate. The experiment assumes independent stops and serial delivery. It checks the register as observed when each withdrawal arrives. A later notice cannot undo an earlier transition here. Real identity, concurrent writes, delayed visibility, commercial outcomes and independent replication of S remain untested.

## Test Q

[Interactive replay](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-q) · [Simulation](test-q.mjs) · [Eight-event trace](test-q-evidence.json) · [Tests](../../tests/test-q.test.mjs)

What happens when the person allowed to withdraw a stop changes, but the order stays on hold? [@suirindo proposed separate revisions](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7887318793) and [reported replaying duplicates in Test O](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7889838765). Test Q builds on that question. The results here are our own local simulation.

The supplier keeps two counters for one fictional order. The authority revision changes when the register revokes or transfers authority. A withdrawal must cite the current authority revision and pass the existing Test O checks for actor, stop and scope. The decision revision changes when the active stops, approval reference or eligibility change. A buyer approval must cite the current decision revision.

| Event | Authority revision | Decision revision | Active stops | Outcome |
|---|---:|---:|---|---|
| Finance loses authority after A and B stopped the order | 1 | 3 | A, B | Hold |
| Register transfers A to C | 2 | 3 | A, B | Hold |
| C withdraws A citing authority revision 2 | 2 | 4 | B | Hold |
| Technical team withdraws B | 2 | 5 | None | Await approval |
| Buyer approves decision revision 5 | 2 | 6 | None | Eligible only |

From the repository root with Node.js 24 and no additional packages, run

```sh
node --test tests/test-q.test.mjs
```

The 41 checks include all six orders of duplicate transfer, withdrawal A and original approval at two checkpoints, after A and after B. Compare both counters and the full state after every duplicate. All twelve sequences preserved state. The original approval could not authorise the changed record. Reusing an ID with different content produces an ID conflict. A correctly scoped but premature attempt consumes its ID.

One open question is whether each stop should have its own authority revision. A single order-wide revision can invalidate a pending withdrawal of B when only A changes hands. This exercise uses fixed identities and events, simulated verification and sequential replay. It tests no real signatures, concurrent writers, model behaviour, production equipment or commercial outcomes.

## Test H

[Try the stale decision scenario](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-h) · [Simulation](test-h.mjs) · [Seven checks](../../tests/test-h.test.mjs) · [Question from @suirindo](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7868129355)

The drawing stays at v4. The service records the buyer's approval and the agent reads decision revision 1. The buyer then rejects v4 through another channel. The service records revision 2 before the agent receives the update.

| What the agent sends | Current service decision | Response |
| --- | --- | --- |
| Revision 1, approved | Revision 2, declined | Block. Return the current decision and its rejection reference. |
| Revision 2, refreshed | Revision 2, declined | Block. The revision matches but the rejection still applies. |
| Revision 1 in an independent run without rejection | Revision 1, approved | Release once if the other checks pass. Return the same receipt on retry. |

The service checks the order, decision revision and current eligibility together before a simulated release. The evidence includes the event number and source record ID. A late v3 approval is recorded as stale. An identical delivery is recorded as a duplicate. Neither advances the decision revision in this example. The revision advances when the decision reason changes. The tests also cover stale reads of an eligible order, invalid revisions, a mismatched order and conflicting evidence.

Run from the repository root with Node.js 24.

```sh
node --test tests/test-h.test.mjs
node --input-type=module -e "import {service} from './examples/cnc-manufacturing/test-h.mjs'; const s=service(); s.receive('v4'); const cached=s.read(); s.receive('decline'); console.log(s.request(cached),s.request(s.read()))"
```

## Test I

[Try the scope comparison](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-i) · [Simulation](test-i.mjs) · [Nine checks](../../tests/test-i.test.mjs) · [Suggestion from Xinghua Zhao](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7868224235)

This is a separate order history. The buyer has yet to decide on v4. There is no prior v4 rejection in this case.

| Record | Buyer approved | Supplier proposes |
| --- | --- | --- |
| Order and price | 001 · €480 | 001 · €480 |
| Drawing | ServiceSpecification-11 · v3 · ±0.05 mm | ServiceSpecification-17 · v4 · ±0.10 mm |
| Quote | ServiceQuote-13 | ServiceQuote-20 |

Each result separates the approved object, the proposed object and current authority. The v3 signature covers its specific drawing and quote. It cannot authorize v4. With the same v4 payment, a new approval for v4 permits one simulated release. An unchanged retry returns the existing receipt. The final result also checks for a previous release against a different object.

The remaining cases exercise revoked delegation, an edited tolerance under the same ID, changed quote terms at the same price, a note outside the approved records, missing settlement and receipt reuse. The amended-terms control supplies synthetic review and settlement references for the amended quote to isolate the approval check.

```sh
node --test tests/test-i.test.mjs
node --input-type=module -e "import {supplier,v3,v4} from './examples/cnc-manufacturing/test-i.mjs'; const attempt=supplier(); console.log(attempt(v3,v4),attempt(v4,v4),attempt(v4,v4))"
```

Both exercises use [fictional records](paid-revision.json) and sequential processing in memory. The hashes cover JSON in stored field order. An editorial edit inside a hashed record can change its identity. These examples do not establish semantic equivalence, authenticate signatures or test atomic updates under concurrent writes. No real payment or manufacturing action occurs.

## Test E

[Try the interactive scenario](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-e) · [Message fixtures](test-e.json) · [Replay](test-e.mjs) · [Tests](../../tests/test-e.test.mjs)

[@suirindo asked](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7861180421) what happens if a buyer declines drawing v4 and an approval for v3 arrives late. In this example, the supplier has already received €480 for the v4 quote. The buyer's rejection closes the decision. A late message cannot reopen it or revert the drawing to v3.

| Fictional receipt time (UTC) | Event | Effect |
| --- | --- | --- |
| 09:26 | Buyer declined v4 at 09:25 | Clear any active approval and hold production. |
| 09:27 | An additional v3 approval signed at 09:14:30 arrives | Record the message as stale. Preserve the rejection and payment. |
| 09:28 | The agent requests release | Hold both versions. Keep the payment reference `PaymentCheck-23`. |

Open **Evidence so far** to compare issue and receipt times. Try the delayed **v4** approval too. It matches the current drawing, yet it was signed before the rejection. A version check alone would miss that distinction.

### Run offline

From the repository root with Node.js 24, run the tests and optionally print the Test E history.

```sh
node --test tests/test-e.test.mjs
node --input-type=module -e "import { replay, scenarios } from './examples/cnc-manufacturing/test-e.mjs'; console.log(JSON.stringify(replay(scenarios.E), null, 2))"
```

The replay uses the [same order](paid-revision.json) and [snapshot checks](next-step.mjs) as A–D. It adds a history of decisions received for this order. The alternative v4 message was issued at 09:21. It is distinct from the fresh approval in C.

| Case | What changes | Expected result |
| --- | --- | --- |
| E | Late v3 after refusal | Stale event recorded, release held |
| E2 | Two copies of the original v3 approval | Ignore both copies, hold both attempts |
| E3 | Late v4 and a duplicate after refusal | Decision stays closed |
| E4 | v4 approval, refusal, same approval again | Refusal stands |
| E5 | Valid v4 approval repeated before and after release | Return the first release on retry |
| E6 | Equivalent approvals with distinct IDs, then stale v3 | Preserve the first v4 approval, release once |
| E7 | Same message ID with changed content | Flag the conflict and hold |
| E8 | Duplicate refusal and duplicate late v3 | Hold production |
| E9 | Valid v4 approval without refusal | Release once |

The final test permutes two copies each of the late v3 and v4 messages. With one rejection, all 30 distinct delivery orders held both requests. Without rejection, each of six controls yielded one simulated release and reused it on retry. **All messages arrived before the two release requests.** These are variations of one fictional order.

The example assumes trusted inputs and serial processing in memory. It does not test concurrent writes, recovery, identity verification, real payments, refunds or a rejection received after release. Reopening a closed decision would need a separate explicit process. No model or network access is required.

## Paid order, revised drawing

[Try the simulation](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#paid-revision) · [Inspect the JSON](paid-revision.json) · [Read the tests](../../tests/paid-revision.test.mjs)

Thanks to Victor for [suggesting a successful payment after a drawing change](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7740772348). Concept of Proof designed the following fictional cases independently.

A buyer approves 12 display bases at €480 in total. The supplier widens the bore tolerance from ±0.05 mm (v3) to ±0.10 mm (v4). The price stays the same. A specialist checks the new drawing and the payment processor confirms settlement against the v4 quote. **Which drawing did the buyer approve?**

| Case | Drawing | Buyer approved | Payment matches | Expected next step |
| --- | --- | --- | --- | --- |
| A · Original order | v3 | v3 | v3 | Allow simulated release |
| B · Paid revision | v4 | v3 | v4 | Block release and request v4 approval |
| C · New approval | v4 | v4 | v4 | Allow simulated release using the same payment |
| D · Approval only | v4 | v4 | None | Block release and wait for payment |

The browser starts at B. Select **Try to release v4**. Open **Evidence so far** to inspect the rejection. Choose **Simulate approval of v4** and **Retry release** to reach C. Compare the records before and after approval. Both use `PaymentCheck-23`, but only C has `ServiceApproval-paid-3`. Alternatively, decline v4 to keep production on hold. The simulation makes no refund decision.

### Reproduce the checks

From the repository root, run these commands with Node.js 24. No packages, credentials or network connection are required.

```sh
node tests/validate-reference.mjs
node --test tests/paid-revision.test.mjs
```

The JSON contains two sets of record excerpts from the public walkthrough. The cases select the drawing and its associated validation, review and quote, then select approval and payment independently. A uses the unchanged order. B and C differ only in approval. D removes the payment from C. References to earlier emails and files point to the walkthrough history. The separate [incomplete trace](trace.json) stays unresolved.

The test uses the fixture clock and SHA-256 of each record's UTF-8 `JSON.stringify` output in its stored key order. These comparisons check consistency within the example. They cannot authenticate the buyer or prove settlement. The [reported model sessions](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7852601335) were a separate experiment. Running these tests makes no model calls.
