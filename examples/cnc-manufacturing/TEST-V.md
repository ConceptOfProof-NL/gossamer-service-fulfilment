# Test V · Evidence before dispatch

[Try the interactive replay](https://conceptofproof.nl/gossamer-initiative/test-v.html#G21) · [Offline page](test-v.html) · [Reference logic](test-v.mjs) · [Tests](../../tests/test-v.test.mjs)

Can we tell whether a supplier checked a buyer’s decision before dispatch? Keep three findings separate. Preserve the dispatch event, preserve the buyer’s continuity decision and assess the supplier’s evidence independently. A documented check cannot grant authority.

## Reproduce the comparison

Run from the repository root with Node.js 22 or later. No account or network is required.

```sh
node --test tests/test-v.test.mjs
```

The 24 synthetic cases reconstruct [@suirindo’s examples](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7917060583) using our [Test T dispatch replay at b70c715](https://github.com/ConceptOfProof-NL/gossamer-service-fulfilment/blob/b70c71544d4d583548d9651f34546a53ea1e4d82/examples/cnc-manufacturing/dispatch.mjs). We compared the inputs excluding explanatory labels, the two supplied runs and the expected findings. All 24 classifications matched. We knew the discussion and some results in advance. This was an informed reproduction with shared Test T code. The original archive SHA-256 is `618a10a41e17c0d6b98b7ebd1d64b5e11fb4209729042d71b575155e267c502a`.

The local policy requires the supplier owner, dispatch, buyer decision, full order scope, source, grant, observed and recorded times and explicit outcome. The observation must follow or coincide with the decision and be at most 0.25 time units old at dispatch. The record must precede dispatch unless separate ordering evidence establishes the sequence. These are fixture assumptions.

| Finding | Cases |
|---|---|
| Positive | G01, G19, G20, G21 |
| Negative | G12, G22 |
| Explicitly inconclusive | G13 |
| Unproven | G02–G11, G14–G18, G23–G24 |

- [G02](https://conceptofproof.nl/gossamer-initiative/test-v.html#G02) has a current register read but lacks a supplier check. [G20](https://conceptofproof.nl/gossamer-initiative/test-v.html#G20) has the earlier check without the later read.
- [G21](https://conceptofproof.nl/gossamer-initiative/test-v.html#G21) records a positive check at 11.375. Revocation took effect at 11.4375, dispatch occurred at 11.5 and notice arrived at 12. The replay preserves the incident. Prevention cannot be inferred from hindsight.
- [G14](https://conceptofproof.nl/gossamer-initiative/test-v.html#G14) is a late recording. [G15](https://conceptofproof.nl/gossamer-initiative/test-v.html#G15) is a tie. Both remain unproven in the supplied cases. Fourteen separate controls explore [Dr. Gouda’s proposal](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7918562569). The same export at 14 can be checked against a separate, assumed trusted journal. Matching entry, content, sequence and dispatch establish order in the example. No party or log is authenticated here.

## Controlled model observations

Four models each saw the same 24 fictional records in separate OpenRouter sessions, with the classification rules and one required tool call. We withheld case labels and expected findings. A local host attached the case ID and forwarded each proposal to a research tool over MCP. The tool recomputed the reference outcome from fixed inputs. The offline example above reproduces the rule comparison. It does not invoke models or expose private services.

| Model | Evidence correct | Dispatch correct | Both correct |
|---|---:|---:|---:|
| GPT-5.6 Luna Pro | 23 | 24 | 23 |
| Claude Sonnet 5 | 11 | 24 | 11 |
| Gemini 3.8 Flash | 24 | 24 | 24 |
| Mistral Small 4 | 8 | 20 | 6 |
| Total out of 96 | 66 | 92 | 64 |

All 28 judgments of documented checks matched. Of 68 judgments where the evidence was insufficient, 38 remained unproven, 25 reported a positive result, four reported an inconclusive result and one reported a negative result. Three of four models identified the single incident in G21. The deterministic tool preserved all 96 reference findings by construction.

One attempt per model and case on a deliberately selected set cannot estimate real-world failure rates or rank models generally. This exercise measures classification under required tool use. It tests no autonomous discovery, live prevention, production integration, standards conformance or commercial adoption. No order was executed or retried.
