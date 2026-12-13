# Standards alignment and overlap

Gossamer uses existing transport and commerce surfaces where useful. The research gap is the continuity of a custom service from incomplete request through technical clarification, version-bound approval and evidenced delivery. This is a workflow and evidence problem, not a claim that existing standards cannot express parts of it.

| Surface | Relevant existing scope | Gossamer boundary |
| --- | --- | --- |
| MCP | Tool/resource discovery and invocation | A future adapter may expose service discovery or intake; it does not confer business authority. |
| WebMCP | Page-hosted tools for an agent visiting a site | Optional browser interaction; the site still enforces consent and state changes. |
| UCP | Commerce capabilities including checkout and order state | Examine fit for custom service quotation and payment after a specification is approved; do not duplicate checkout. |
| ACP | Agentic Commerce Protocol purchase and merchant interaction | Examine handoff after custom scope and quote are fixed; do not assume custom engineering is a SKU. |
| NLWeb | Natural-language interaction with web content | Useful discovery/question interface; not technical validation or release authority. |
| Email and REST | Existing widespread request channels | First-class intake and clarification; normalize to the same versioned project records. |

Before a new abstraction is proposed, map each lifecycle field and transition to current standard vocabulary, demonstrate a missing semantic with a reproducible example, and invite ecosystem review. Do not claim compatibility or conformance without an independent test.

Primary references: [MCP](https://modelcontextprotocol.io/specification/2026-07-28), [W3C Agentic Web discussion](https://www.w3.org/community/awcg/), [UCP checkout specification](https://ucp.dev/latest/specification/checkout/), [ACP](https://www.agenticcommerce.dev/), [NLWeb](https://github.com/nlweb-ai/NLWeb). WebMCP maturity and requirements must be checked against its own current draft before any compatibility claim.
