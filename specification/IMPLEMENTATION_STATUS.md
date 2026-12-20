# Implementation status

## CNC simulations · 20 December 2026

[Test K](../examples/cnc-manufacturing/README.md#test-k) exercises two concurrent writers on one local SQLite database. [Test L](../examples/cnc-manufacturing/README.md#test-l) separates a fixed comparison of clauses from approval of an exact record. [Test M](../examples/cnc-manufacturing/README.md#test-m) compares a single-approval check with an experimental policy for independent stops. The interactive examples replay selected outcomes. All use synthetic data. No live authority checks, distributed execution, automatic cancellation or manufacturing are involved.

## CNC decision and scope checks

[Test H](../examples/cnc-manufacturing/README.md#test-h) compares an agent's cached decision with the service's current decision in seven offline cases. [Test I](../examples/cnc-manufacturing/README.md#test-i) checks specification and quote identity in nine cases. Both simulate a single order in memory. The walkthroughs replay selected paths. No concurrent writes, durable transactions, identity verification, real payments or manufacturing are tested.

## Test E · Delayed and duplicate decisions

The [offline replay](../examples/cnc-manufacturing/README.md#test-e) records receipt order and retains the buyer's rejection even when an earlier approval arrives later. Nine scenarios and 36 message orderings were tested with synthetic inputs. Both release attempts were held in all 30 orderings with rejection. The six controls each returned one simulated release and reused it on retry. All messages preceded the release attempts. This exercise covers sequential processing in memory only.

## CNC payment and approval check · 18–19 December 2026

The [public walkthrough](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#paid-revision) replays a paid order with an amended drawing. In the simulation, approval of v3 could not release v4. Approving v4 allowed release with the original v4 payment. Declining v4 kept the order on hold.

The [four deterministic cases](../examples/cnc-manufacturing/README.md#paid-order-revised-drawing) test the release decision offline. The public example uses synthetic records and a fixed clock. It does not authenticate signatures, verify a real payment, operate machinery or implement a production MAT runtime.

In a [separate controlled experiment](https://github.com/w3c-cg/agentic-web/issues/2#issuecomment-7852601335), four models each received four cases under three conditions, once per combination. Of 48 sessions, 37 selected the expected action. In case B, three of twelve requested release despite missing v4 approval. Only one of those three requests occurred with immediate MAT enforcement. The simulation blocked it and allowed seven valid release requests across that condition. The other two conditions recorded choices for offline review. The optional service tools supplied no CNC order status. This small experiment establishes neither a causal protocol benefit nor commercial demand.

## Launch preparation snapshot · 13 December 2026

| Capability | Status | Evidence / limit |
| --- | --- | --- |
| Existing Games browser demo | Implemented | Static four-game website; 3D/2D board game selected as first service template |
| Game manifest and offline export | Tested locally | Deterministic versioning, escaping and source preservation tests; no real customer export verified |
| Game inquiry, questionnaire and private preview | Tested locally; feature-gated | Next.js routes and tests; no production provider exercise |
| Version-bound game feedback and approval | Tested locally | Email-link customer session; live delivery not verified |
| Stripe Checkout and signed webhook code | Tested with mocks | No live credentials, provider tax setup or real payment proof |
| Archive fulfilment | Tested locally | Authenticated download after local gates; no customer publication |
| REST and MCP game enquiry | Implemented experimentally | Narrow enquiry boundary; independent MCP conformance not established |
| Website evidence and business verification | Tested locally | Bounded crawler and founder submission; no freshness production service |
| MAT runtime/enforcement | Planned | Documentation only |
| CNC CAD/DFM and email clarification | Illustrative | Fictional inputs, no live engineering tool or machine connection |
| Installation workflow | Illustrative | No commercial application |
| [Initiative page](https://conceptofproof.nl/gossamer-initiative/) and contact mailbox | Verified 13 December 2026 | Webmail delivery tested in both directions with Gmail |
| Reference repository | Prepared locally on 13 December 2026 | [Licences](../README.md#licensing) selected. Public release requires a separate review. |

Sources: private Gossamer implementation status and 25 November Games technical inventory. These labels do not imply public access to private code.
