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
