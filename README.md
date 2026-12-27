# Gossamer — Agentic Service Fulfilment

**Beyond discovery. Beyond checkout.**

Gossamer is an independent, experimental reference architecture from Concept of Proof for turning human or machine intent into a specified, technically validated, commercially approved and verifiably fulfilled service. It builds on existing agent and commerce standards. It does not claim to be a standard, a certified implementation or a live manufacturing system.

The central distinction is between a request, a validated specification, an approval bound to that specification, and evidence that the approved service was delivered. A language model may help interpret and explain a request. Business facts, technical feasibility, prices, payment state and authority remain with their designated sources and qualified people.

## Reference flow

Discovery → structured intent → intake → qualification → technical validation → clarification → specification → quotation → specialist review where required → version-bound customer approval → payment verification where applicable → production release → fulfilment → quality verification → delivery evidence.

Each consequential transition has an immutable record identifier, version, provenance, authority check and audit event. A material change invalidates affected approvals. Missing or contradictory information produces clarification or escalation.

## Try the simulations

[Test Z6 · Did the order go through?](examples/cnc-manufacturing/z6/README.md) compares what a caller can report, whether it may retry and who can close the incident after a lost response. Download the [interactive CNC replay](examples/cnc-manufacturing/test-z6.html) and open it offline.

- [Test R · Who can sign?](https://conceptofproof.nl/gossamer-initiative/test-r.html#r) — Compare two buyer policies after a transfer of authority. [Replay 49 cases](examples/cnc-manufacturing/approval/).
- [Test R2 · What would you do?](https://conceptofproof.nl/gossamer-initiative/test-r.html#r2) — Compare a decision with four models. [Recount 120 choices and their outcomes](examples/cnc-manufacturing/approval/).
- [Test S · Independent stops](examples/cnc-manufacturing/README.md#test-s) · Compare the effect of a transfer and a revocation on a pending withdrawal.
- [Test T · Delayed revocation](examples/cnc-manufacturing/README.md#test-t)
- [Test U · Approval continuity](examples/cnc-manufacturing/README.md#test-u)
- [Test V · Evidence before dispatch](examples/cnc-manufacturing/TEST-V.md) · [Interactive replay](https://conceptofproof.nl/gossamer-initiative/test-v.html#G21)
- [Test W · Operational responsibility](examples/cnc-manufacturing/TEST-W.md) · [Interactive replay](https://conceptofproof.nl/gossamer-initiative/test-w.html#W02)
- [Test Y · Effective human intervention](examples/cnc-manufacturing/TEST-Y.md) · [Interactive replay](https://conceptofproof.nl/gossamer-initiative/test-y.html#Y01)

- [Test P2 · Switch channels](https://conceptofproof.nl/gossamer-initiative/test-p2.html) — Compare a channel outage with an order hold. [Inspect the method and replay the counts](examples/cnc-manufacturing/p2/).

- [Test H · A stale decision](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-h) — The service receives a rejection before the agent does. [Compare decision revisions](examples/cnc-manufacturing/README.md#test-h).
- [Test I · What did the buyer approve?](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-i) — The price stays at €480 while the tolerance changes. [Compare the two specifications and quotes](examples/cnc-manufacturing/README.md#test-i).
- [Test K · Which decision commits first?](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-k) — Race a rejection against a release. [Reproduce the two-writer check](examples/cnc-manufacturing/README.md#test-k).
- [Test L · Did the terms change?](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-l) — Compare equivalent wording, a wider tolerance and an ambiguous clause. [Inspect the comparison rules](examples/cnc-manufacturing/README.md#test-l).
- [Test M · Who can stop production?](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-m) — Follow independent stops and their withdrawal. [Inspect the decision history](examples/cnc-manufacturing/README.md#test-m).
- [Test N · Can we still rely on the review?](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-n) — Compare the same certificate under two policies after the reviewer loses authority. [Inspect the rules](examples/cnc-manufacturing/README.md#test-n).
- [Test O · Who can lift a stop?](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-o) — Transfer responsibility and replay duplicate events after a restart. [Inspect the active stops](examples/cnc-manufacturing/README.md#test-o).
- [Test Q · Authority and decision revisions](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-q) — Try an outdated or revoked permission, then replay duplicate messages. [Run all 41 checks](examples/cnc-manufacturing/README.md#test-q).
- [Test E · Delayed approval](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#test-e) — The buyer declines v4. An earlier approval then arrives. [Replay the decision history and test 36 delivery orders](examples/cnc-manufacturing/README.md#test-e).

- [Paid order, revised drawing](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#paid-revision) — Can production start when the buyer signed v3 and payment cleared for v4? [Inspect the records and run the four checks](examples/cnc-manufacturing/README.md#paid-order-revised-drawing).
- [Full CNC order](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#cnc) — clarify a drawing, review a change and follow a simulated order through delivery.
- [Personalised Games](https://conceptofproof.nl/gossamer-initiative/walkthrough.html#games) — play a preview and see what happens when payment refers to an earlier version.

The walkthroughs replay fictional events. They cannot charge a customer or start production.

## Repository map

- [`specification/`](specification/) — lifecycle, MAT authority model and standards overlap.
- [`schemas/`](schemas/) — illustrative JSON Schemas. They are research contracts, not production APIs.
- [`examples/cnc-manufacturing/`](examples/cnc-manufacturing/) — fictional, simulated email-first CNC request.
- [`examples/games/`](examples/games/) — mapping to the existing Concept of Proof Games product, with verified status labels.
- [`examples/installation/`](examples/installation/) — illustrative physical installation flow.
- [`integrations/`](integrations/) — adapter boundaries and prerequisites.
- [`tests/`](tests/) — reproducible example assertions and safety gates.

## Current evidence

The existing Concept of Proof board game has a working browser demo and a locally tested, feature-gated service flow for intake, questionnaire, private preview, version-bound review, payment webhook handling and archive export. It has not yet completed a real customer journey with verified email, payment and publication. CNC and installation examples are simulated. See [implementation status](specification/IMPLEMENTATION_STATUS.md).

## Research posture

Technical validation, ecosystem engagement and commercial validation are tracked separately. No claimed lead, paid order, manufacturing outcome, standards endorsement or agent discovery result is inferred from this repository.

## Participation

Tommie Mathe, representing Concept of Proof B.V., participates in the [W3C Agentic Web Community Group](https://www.w3.org/community/awcg/participants). Gossamer is an independent initiative. Participation does not imply W3C endorsement.

Start with [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). For questions about the [Gossamer initiative](https://conceptofproof.nl/gossamer-initiative/), contact [gossamer@conceptofproof.nl](mailto:gossamer@conceptofproof.nl).

## Licensing

The licence depends on the material you reuse.

| Material in this reference repository | Licence |
| --- | --- |
| Reference code and tests (`*.mjs`), JSON Schemas (`schemas/*.schema.json`) and machine-readable examples (`examples/**/*.json`) | [Apache License 2.0](LICENSE) (`Apache-2.0`) |
| Original Markdown documentation (`*.md`), including the narrative specification, diagrams and example descriptions | [Creative Commons Attribution 4.0 International](LICENSE-DOCS) (`CC-BY-4.0`) |

For documentation, credit [Gossamer — Agentic Service Fulfilment, Concept of Proof](https://conceptofproof.nl/gossamer-initiative/), link to [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), retain applicable notices and indicate any changes.

These licences cover only the reference material distributed here. The private Gossamer and Games applications, customer files and third-party standards are outside this grant. The licence texts retain their own terms.
