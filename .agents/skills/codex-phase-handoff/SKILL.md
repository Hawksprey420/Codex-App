---
name: codex-phase-handoff
description: Inspect, checkpoint, resume or complete a Codex inventory phase. Validate the phase ledger before advancing or reviewing an integrated release candidate.
---

# Phase handoff

From the repository root run the read-only inspector with Python 3.10+ and Git.

```sh
python .agents/skills/codex-phase-handoff/scripts/phase_state.py inspect --repo . --json
```

## Resume

Read the [index](../../../plans/INDEX.md), [current snapshot](../../../plans/current.md),
relevant [master plan](../../../plans/master.md) section, active plan and checkpoint,
and preceding final handoff where one exists. Reconcile the inspected HEAD and dirty
paths with the checkpoint. An older checkpoint can describe the last tested revision.
Read subsequent changes before relying on it. Never reset a user's checkout.

## Checkpoint

Use the [artifact contract](references/artifact-contract.md) and [workflow](../../../docs/engineering-workflow.md).
Record evidence once. Link it from the snapshot. Include the tested revision, actual
commands, failed or skipped checks, decisions, recovery condition and one next action.
Keep original plans stable. Record scope changes explicitly. Distinguish local tests,
alpha review, USG merge and production deployment.

## Close or pause

- Run `python .agents/skills/codex-phase-handoff/scripts/phase_state.py validate`.
  Review warnings and manually verify referenced files, statuses and exit evidence.
  The script checks structure and sequencing. It cannot approve a release.
- Pause with a checkpoint when work remains. For a blocked final handoff, specify the
  recovery condition. Never mark a phase complete solely because tests passed.
- On completion, mark the plan complete, supersede its checkpoint, write a complete
  final handoff and update the index. Run
  `python .agents/skills/codex-phase-handoff/scripts/phase_state.py can-advance`.
  A nonzero exit blocks advancement. A prepared plan cannot skip a missing handoff.
  Keep future provider or feature work outside the current phase until scoped.
