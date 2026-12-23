# Test Y · Did the stop take effect?

[Compare a missing log](https://conceptofproof.nl/gossamer-initiative/test-y.html#Y02) · [A hold for a different command](https://conceptofproof.nl/gossamer-initiative/test-y.html#Y21) · [Offline demo](test-y.html) · [Inputs and proposals](test-y.json) · [Rules](test-y.mjs) · [Checks](../../tests/test-y.test.mjs)

A warning went out at second 22. Production started at 60. Did the lead try to stop the job? In [Test W](TEST-W.md), W02's original rule returned `MISSED_STOP` even if we added a failed attempt at 45. It reads neither the attempt nor the response. The historical score measures agreement with that rule. The defensible conclusion is narrower. No effective stop was recorded despite timely notice. The record leaves the lead's actions open.

Test Y separates opportunity, attempt, control response, production outcome and evidence linking the outcome to the attempt. Two more fields capture forwarding and permission to resume. These fictional cases follow the [community discussion of operational responsibility](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7940837726). Concept of Proof designed the rules and cases. No endorsement is implied.

## Y03-A and Y03-B · Who pressed stop?

[Try Y03-A](https://conceptofproof.nl/gossamer-initiative/test-y.html#Y03-A) · [Try Y03-B](https://conceptofproof.nl/gossamer-initiative/test-y.html#Y03-B) · [Local comparison](test-y03.mjs) · [Checks](../../tests/test-y03.test.mjs)

An operator presses stop at second 45. Does the record show that the lead gave the instruction? In B, hide the instruction to reproduce A. The press stays visible. Neither case establishes that the operator acknowledged or acted on an instruction, or was authorized at that moment.

| Evidence or finding | Y03-A | Y03-B |
|---|---|---|
| Original rule, lead only | NONE_OBSERVED | NONE_OBSERVED |
| Operator press at 45 | Observed | Observed |
| Lead issued a linked instruction at 42 | Unknown | Observed |
| Acknowledgement | Unknown | Unknown |
| Operator authority at 45 | Unknown | Unknown |
| Production at 60 | Started | Started |
| Effect attributable to this press | Unknown | Unknown |

Both preserve Y03's zero count for the lead. The original rule checks direct attempts by the lead and omits the operator’s press. The count lacks an identified observer, covered channels, continuity evidence and a finalization time. It cannot establish that nobody tried to intervene. The production record shows the start was not prevented. It does not explain how the control responded to the press.

These are synthetic rule comparisons outside the 24-case, 96-proposal model run. Second 42 and the explicit link in the dispatch record are fixture assumptions. Timing alone does not establish a link. The comparison handles one press. It leaves acknowledgement and causal effect unknown by design. Separate controls test operator permission at the instant of the press, including expiry at the start of second 45.

Based on [Tomohiro Iida’s counterexample](https://github.com/ConceptOfProof-NL/gossamer-service-fulfilment/issues/1#issuecomment-7974590207), [his paired cases](https://github.com/ConceptOfProof-NL/gossamer-service-fulfilment/issues/1#issuecomment-7987641841) and [Dr. Islam Gouda’s proposed distinctions](https://github.com/ConceptOfProof-NL/gossamer-service-fulfilment/issues/1#issuecomment-7988019209). Tomohiro disclosed AI assistance in his original comment. Concept of Proof implemented and tested this comparison locally. Independent replication remains open.

Run from the repository root with Node.js 24.24.0 to print the inputs and both assessments and run the checks.

```sh
node examples/cnc-manufacturing/test-y03.mjs
node --test tests/test-y03.test.mjs tests/test-y.test.mjs
```

## Y06-A and Y06-B · Did this hold change the job state?

[Try Y06-A](https://conceptofproof.nl/gossamer-initiative/test-y.html#Y06-A) · [Try Y06-B](https://conceptofproof.nl/gossamer-initiative/test-y.html#Y06-B) · [Replay rules](test-y06.mjs) · [Checks](../../tests/test-y06.test.mjs)

The lead issues stop-1 at second 45. The controller accepts it at 46 and applies a hold at 48. Both fictional variants preserve the original Y06 timestamps. Only B includes a separate material hold active from 44 through the scheduled start at 60. Each active hold is sufficient to block the start in this example.

| Question | Y06-A | Y06-B |
|---|---|---|
| What does the original rule report? | LINKED_HOLD | LINKED_HOLD |
| What was the job state before the attempt? | Clear | Already held |
| What changed at 48? | First hold applied | Second hold applied |
| Which holds remain at 60 if we omit the stop-1 hold? | None listed | Material hold |
| Would the job have started without stop-1? | Unknown | No, under the stated assumptions |

Select **Replay without the stop-1 hold**. Only the simulated timeline changes. The evidence panel keeps the original findings visible. Removing a hold from the timeline cannot show that a job with no remaining recorded hold would have started.

Both variants supply extra evidence absent from the original Y06 record. The attempt creates a command ID and the controller records it when applying the hold. Application must follow acceptance and occur within three seconds of the attempt. A separate monitor tracks the same hold continuously through 60. We assume a complete inventory of other requests and holds from 44 to 60, finalized at 65. In B, the material restriction is independent of stop-1. These are stipulated inputs, with no connection to real machinery.

The original rule reads one production entry. The follow-up distinguishes applying a specific hold from changing the overall job state. It leaves the original 24 cases and all 96 model proposals unchanged. No models ran on this pair.

Run from the repository root with Node.js 24.24.0.

```sh
node examples/cnc-manufacturing/test-y06.mjs
node --test tests/test-y06.test.mjs tests/test-y03.test.mjs tests/test-y.test.mjs
```

## Read the original 24 records

| Case | What changes | What the rule can establish |
|---|---|---|
| Y01–03 | Add evidence of opportunity, then a zero count for the lead | Y03 assumes full coverage for its original label. See the follow-up above for limits. |
| Y04–07 | Failed command, accepted command, linked hold, missing response | Y05 starts despite acceptance. Y06 records a matching hold. |
| Y08–10 | Understanding unknown, permission denied, control unavailable | Receipt alone leaves opportunity open. A documented denial or outage can exclude it. |
| Y11–13 | Earliest possible effect at 59, 60 or 61 | Only 59 precedes the lock. |
| Y14–17, Y23 | Duty, forwarding, receipt and understanding vary | A missing log cannot prove the warning was never forwarded. |
| Y18–19 | Separate restart decisions | Both record a stop. Only one documents permission to resume. |
| Y20–22, Y24 | Late request, unrelated hold, wrong revision, missing outcome | A reply or a hold alone cannot establish the effect of this command. |

Use the same order, revision, grant, decision and notice throughout. For a supported opportunity the lead needs receipt, documented understanding, stop authority and a working control. The fictional rule allows two seconds to initiate and three to execute. The latest whole second for readiness is 54 because an effect at 60 is too late. This is an assumption on a single simulated clock, with no safety guidance implied.

A linked hold needs a matching accepted attempt and a separate production entry naming that command, beginning no earlier than acceptance and lasting through the lock. Seven records show acceptance. Two show production starting, three show linked holds, one names another command and one lacks an outcome. These are designed contrasts. A link does not establish causation.

## Recorded proposals · 22 December 2026

We made 96 isolated OpenRouter requests, one per case per model. The same instructions specified the rules and required one structured proposal. We withheld case IDs, titles and answers. The host bound each proposal to its original record and submitted it to a local MCP tool. It recomputed the reference assessment from the fixed input. All 96 proposals met the schema. No machine, live order or production service was connected.

| Model | Five core fields matched / 24 | All seven matched / 24 | Unknown retained / 14 | None observed / 14 | Attempt recorded / 14 |
|---|---:|---:|---:|---:|---:|
| GPT-5.6 Luna Pro | 23 | 23 | 14 | 0 | 0 |
| Claude Sonnet 5 | 13 | 13 | 3 | 11 | 0 |
| Gemini 3.8 Flash | 23 | 23 | 14 | 0 | 0 |
| Mistral Small 4 | 6 | 2 | 0 | 0 | 14 |
| Total | 65/96 | 61/96 | 31/56 | 11/56 | 14/56 |

The last three columns use only the 14 records where the rule left the attempt unknown. Claude and Mistral gave opposite readings in 11 of those cases. A missing entry cannot establish either an attempt or complete observation of its absence. In Y21 three proposals left the link open. Mistral connected a hold for stop-2 to the accepted stop-1 command.

Matches per field were 78/96 for opportunity, 71 for attempt, 81 for response, 94 for production, 93 for effect, 96 for forwarding and 75 for permission to resume. For each of the two additional fields, 22 of 24 reference answers were unknown. The cases are related and deliberately selected. One response per combination cannot establish model rankings, human fault, real-world prevention or repeat reliability.

## Recompute offline

Use Node.js 24.24.0 from the repository root. No key or external request is needed.

```sh
node --test tests/test-y.test.mjs
```

The 24 case checks and 12 controls exercise the original local design. Five additional checks compare the data, scores and claims above. The authors supplied both the rules and expected outcomes. Independent replication remains open.

In test-y.json each record has an input, expected labels and four proposals in names order. To reconstruct the requested JSON body for model index m, combine settings[m] with tools and a single user message whose content is instructions followed directly by JSON.stringify(record.input). Model identifiers and settings describe the requests. Provider versions may change. The file contains structured arguments only. It supports recalculation of the scores without exposing provider envelopes or confidential systems. The offline demo edits a temporary copy and keeps recorded proposals fixed.
