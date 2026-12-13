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
