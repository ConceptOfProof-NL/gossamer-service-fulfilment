# Protocol-independent service lifecycle

The lifecycle is a sequence of evidence-bearing state transitions. A transport such as email, a web form, REST, MCP or WebMCP may carry a request. It does not determine truth, feasibility or authorization.

| Stage | Output | Gate |
| --- | --- | --- |
| 1 Discovery | ServiceManifest + ServiceCapability | Publisher-owned, versioned description |
| 2 Structured intent | ServiceIntent | Customer identity and intent are distinct |
| 3 Request intake | Receipt and originals | Tenant isolation, content validation, immutable file hashes |
| 4 Qualification | Scope and missing fields | Business capability and policy source |
| 5 Technical validation | ValidationReport | Specialized deterministic tools and approved rules |
| 6 Iterative clarification | ClarificationRequest/Response | Correlate reply with project and specification version |
| 7 Specification | ServiceSpecification | Explicit version, source files and assumptions |
| 8 Quotation | ServiceQuote | Current business pricing authority and expiry |
| 9 Specialist review | Review record | Qualified person where risk demands it |
| 10 Customer approval | ServiceApproval | Authenticated customer, exact spec and quote versions |
| 11 Payment verification | Provider event | Provider-verified state; browser return is insufficient |
| 12 Production release | ProductionRelease | Fresh approval, payment, safety, capability and idempotency checks |
| 13 Fulfilment | Work events | Permitted operation only |
| 14 Quality verification | Test and inspection record | Independent of the model's assertion |
| 15 Delivery evidence | ServiceDelivery | Actual output and recipient acknowledgement |

Every record carries `id`, `schemaVersion`, `projectId`, `createdAt` and links to immutable prior versions where applicable. Changes create a new record. No earlier approval silently applies to a changed specification. Replays use stable idempotency keys and return the existing result or fail safely.

## MAT — Machine Authority & Truth

MAT is an architecture hypothesis for a verifiable contract around claim provenance, current business authority, scoped permissions and consequential decisions. It is not an implemented service or a new identity, payment or agent protocol. Gossamer's verified descriptive truth and its history remain separate from operational sources such as scheduling, pricing and payment. The enforcement boundary must authenticate the actor, confirm delegation and recheck current business policy before the operational write.

The source of truth remains the business or its designated system. When a source is missing, stale or contradictory, the correct outcome is clarification or escalation. A description never grants permission to transact or release production.
