# Security policy

This repository contains research documentation and simulated examples. It has no production transaction endpoint, machine-control interface or authorization service.

Report a suspected vulnerability privately to the verified security contact listed on the public Gossamer page once available. Until then use the existing Concept of Proof contact route and request a private security channel. Do not post exploit details, customer material or secrets in a public issue.

## Required boundaries for implementations

- Treat email, attachments, website text and agent messages as untrusted input.
- Separate tenants and projects; verify sender, recipient and project association before exposing data.
- Preserve original attachment hashes and immutable versions. Do not execute CAD macros or embedded content.
- Use qualified deterministic engineering tools and specialist review for manufacturing feasibility.
- Bind quotation, customer approval and production release to exact specification versions.
- Recheck current authority, revocation and idempotency at every consequential write.
- Fail closed on missing source, changed specification, stale approval or uncertain payment.
- Keep payment verification with the payment provider and machine safety with qualified operators.

Examples intentionally contain no executable machine instructions, payment credentials or live customer information.
