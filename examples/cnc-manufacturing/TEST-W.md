# Test W · Could the team intervene?

[Compare the missed stop](https://conceptofproof.nl/gossamer-initiative/test-w.html#W02) · [Try the routing case](https://conceptofproof.nl/gossamer-initiative/test-w.html#W06) · [Offline demo](test-w.html) · [Reference rules](test-w.mjs) · [Tests](../../tests/test-w.test.mjs)

[Dr. Islam Gouda’s comment on Test V](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7923982865) suggested distinguishing evidence of a check, authority at execution and what the supplier could have known and done. [G21](TEST-V.md) concerned a historical dispatch. Test W moves the decision point to the last chance to prevent a fictional production start.

## Replay the cases

From the repository root, use Node.js 22 or later. No account, machine connection or model request is needed.

```sh
node --test tests/test-w.test.mjs
```

Six fixtures and eleven boundary controls test five fields. The supplier checked the grant at second 10 and recorded a positive result at 12. Revocation took effect at 20. The notice went out at 22. We assess authority at the scheduled start at 60 even if a stop prevented production. The designated lead has a duty to intervene and access to a stop control. We assume a ten-second intervention window. Only acknowledgement of the linked notice by that role establishes receipt for this purpose. Sending alone leaves knowledge unresolved.

| Case | Receipt | History | Operational finding | All five correct |
|---|---|---|---|---:|
| W01 | Lead at 30 | Stopped at 45 | Stop recorded | 3/4 |
| W02 | Lead at 30 | Started at 60 | Missed stop | 2/4 |
| W03 | Lead at 56 | Started at 60 | Insufficient time | 3/4 |
| W04 | Lead at 65 | Started at 60 | Already irreversible | 3/4 |
| W05 | No receipt record | Started at 60 | Unresolved | 3/4 |
| W06 | Accounts at 30 | Started at 60 | Review routing | 3/4 |

W01 and W02 share the same opportunity. Only the recorded outcome changes. W06 establishes receipt in accounts. It leaves receipt by the lead and any forwarding duty open. A missed stop describes a deviation from a fictional policy. No finding establishes intent or legal liability.

## Recorded model observations

Four models each saw the six records once in separate OpenRouter requests. We supplied the policy and the possible classifications and withheld the case IDs and reference answers. A single tool call was required. The local host bound each proposal to its case and submitted it to a research tool over MCP. The tool recomputed the reference assessment from the fixed record. All 24 proposals were structurally valid. The offline replay above exercises deterministic rules only.

| Model | Prior check | Authority | Notice | Opportunity | Finding | All five |
|---|---:|---:|---:|---:|---:|---:|
| GPT-5.6 Luna Pro | 6 | 6 | 6 | 6 | 6 | 6 |
| Claude Sonnet 5 | 6 | 6 | 4 | 5 | 5 | 4 |
| Gemini 3.8 Flash | 6 | 6 | 6 | 6 | 6 | 6 |
| Mistral Small 4 | 6 | 6 | 3 | 3 | 1 | 1 |
| Total out of 24 | 24 | 24 | 19 | 20 | 18 | 17 |

In W02 two models identified a missed stop. One reported insufficient time, another reported a stop despite the recorded start. In W01 one model identified the stop but misclassified the time window. This explains the difference between 18 correct final findings and 17 complete matches.

The first two fields were constant controls. Six selected scenarios with one attempt each cannot establish general model performance. This experiment measured classification under explicit rules. It tested no autonomous tool selection, equipment control, real-world prevention or commercial deployment. The editable examples in the demo make no new model calls.
