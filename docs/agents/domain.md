# Inventory domain

Check [the types](../../src/lib/types.ts), the affected forms, Firestore rules and
report calculations before changing a contract. Keep these distinctions during migration.

| Term | Review question |
| --- | --- |
| Item | Does this row describe a quantity of interchangeable units or one identified object? |
| Balance | Can a stock change be reconciled to a movement without counting a retry twice? |
| Borrow and return | Does a partial return reduce only the correct outstanding amount? |
| Issue, adjustment and disposal | Can the reviewer identify actor, reason and resulting balance? |
| Role | Which trusted policy authorizes the operation independently of the visible controls? |
| Recommendation | Is a generated suggestion clearly distinct from an approved action? |

These are review questions. Verify existing behavior before claiming an invariant.
For ambiguous source values preserve the original, proposed correction, field,
reviewer and decision. Unknown is distinct from zero. Keep raw evidence private.
