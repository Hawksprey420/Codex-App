# Provider transition

The team plans to change providers. Confirm the target for each responsibility
before implementation. The repository includes Supabase, Postgres and Vercel
guides for planning. Installing these guides does not provision services.

| Responsibility | Source to inspect | Evidence before switching |
| --- | --- | --- |
| Identity | Firebase Authentication, role documents and sign-in flow | Stable user mapping, session behavior and a role-by-operation test matrix |
| Records | Firestore items, transactions and reports | Stable IDs, referential integrity, per-item reconciliation and historical totals |
| Media | Existing item image field and presets | Preserve old references, access boundaries and integrity during conversion |
| Hosting | App Hosting configuration and Next build scripts | Isolated preview, explicit environment mapping and known rollback revision |
| AI | Genkit flows, schemas and fixtures | Equivalent structured outputs, error handling, data boundaries and cost limits |

## Migration review

1. Record the selected service, rationale, data owner, affected callers, costs and
   recovery criteria in a decision note. Name separate development and USG environments.
2. Capture expected behavior with synthetic fixtures. Include an unknown quantity,
   a duplicate movement, a concurrent return and a viewer attempting a write.
3. For Supabase, review schema migrations, stable IDs, foreign keys, least-privilege
   grants and RLS for each role. Exercise the ordinary client and denied cases.
   Keep privileged keys off clients. Test atomic inventory and ledger writes.
4. For Vercel, verify preview variables, callback URLs and build behavior.
   Confirm the preview cannot reach USG production data. Keep the release manual.
5. Rehearse a repeatable import on isolated data. Compare row counts, rejected rows,
   balances by item and outstanding loans. Investigate every discrepancy.
6. Before an authorized cutover, identify the write freeze or delta replay method,
   backup owner, tested restore, rollback trigger and handling of post-switch writes.
   Retain the previous service until reconciliation and recovery are signed off.

See [task-specific references](agents/skills.md) and the [review workflow](engineering-workflow.md).
