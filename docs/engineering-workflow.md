# Codex engineering workflow

## Project history

[Daven Villar (@Mitsuozu)](https://github.com/Mitsuozu), former Property Custodian
of the PalSU University Student Government, developed the original application.
Both forks share [upstream commit c0c25e7](https://github.com/Mitsuozu/Codex-App/commit/c0c25e772d9e0cc777099e841d95089ff061c138)
as the baseline for this workflow. Preserve the original attribution when promoting
changes from the alpha fork to the official repository.

## Commits

Apply the [commit guide](../.agents/skills/conventional-commits/SKILL.md) to the
actual staged change. Use fix for a correction with its regression, feat for new
behavior, test for test-only work, docs for guidance, and chore for tooling upkeep.
Keep the subject imperative and specific. Record compatibility, migration and
observed checks in the body where material. Preserve original authorship.

## Integration and release

| Repository | Responsibility | Integration |
| --- | --- | --- |
| [Mitsuozu](https://github.com/Mitsuozu/Codex-App) | Original implementation | Fetch and review upstream changes separately |
| [Hawksprey420](https://github.com/Hawksprey420/Codex-App) | Development and alpha preview | Task branches into personal main |
| [PalSU-USG](https://github.com/PalSU-USG/Codex-App) | Official release history | Reviewed candidates into organization main |

These are workflow conventions. Deployment, branch protection and required checks
are configured separately. Never assume a branch name selects an isolated backend.

1. Fetch current refs and inspect `git remote -v`, `git status --short --branch`
   and `git log -1 --oneline`. Verify the owner even when the remote is called origin.
2. Start from the intended personal baseline. For parallel tasks, use a separate
   worktree per task, for example `git worktree add -b fix/stock ../codex-stock origin/main`
   when origin is Hawksprey420. Integrate reviewed tasks in a clean checkout.
3. Keep a coherent fix with its regression. Stage explicit paths. Run
   `git diff --cached --check` and read `git diff --cached`. Use an imperative
   subject such as `docs(workflow): define the USG release path`. Preserve authorship.
4. Inspect outgoing commits and push only the intended branch. Verify its remote SHA.
   Review the personal PR and test the integrated alpha revision in an isolated environment.
5. For promotion, start a new candidate branch in the personal fork from current
   USG main. Apply only approved commits, recording source SHAs when cherry-picking.
   If the entire reviewed delta is wanted, branch directly at that verified commit.
   Compare the complete diff against USG main. Recheck the resulting candidate.
6. Open a cross-fork PR to PalSU-USG main with the candidate SHA, evidence, known
   gaps and rollback. Keep the candidate fixed during review. Further alpha work
   goes elsewhere. Re-review any changed candidate or changed integration base.
   Record the merged revision separately from the deployed revision.

Never mirror or force-push personal history into USG. If USG leaves the fork
network for a private repository, transfer reviewed commits through an authorized
private checkout and open an internal PR. Keep private changes out of public forks.

## Contracts and recovery

Trace a change from the form and validation through persistence, authorization,
transactions, reports and exports. For example, changing quantity semantics affects
both item balances and transaction history. Document the invariant, old-record
behavior, migration order, retry behavior and verification query before changing it.

For persisted changes, identify a restorable backup, test recovery on disposable
data and reconcile balances against history. A code revert alone cannot undo
writes. For documentation changes, revert the relevant commit through review.

## Review and proof

| Change | Evidence to supply |
| --- | --- |
| Documentation | Resolve links, inspect rendered structure and verify commands against configuration |
| TypeScript or UI | Run `npm run typecheck` and `npm run build` in a compatible shell. Exercise affected routes, keyboard navigation and narrow screens |
| Rules or identity | Test denied and allowed cases for signed-out users, viewers, officers and admins in an isolated emulator |
| Stock writes | Exercise invalid quantities, retries, duplicate submissions, competing edits and failed writes. Compare final balances and history |
| Reports or AI | Compare against a known fixture, including absent values and conflicting evidence. Verify exported totals independently |

Use `npm ci` for a clean dependency install. The inherited build script uses POSIX
environment syntax. The current Next configuration skips type and lint failures
during builds. Check lint separately and report any setup prompt or blocker.
There is no baseline npm test script. Supply targeted evidence until a runner exists.

For independent review, inspect correctness and permissions first, then compatibility,
recovery and usability. Give each finding a file, consequence and reproduction.
Separate baseline failures from regressions. Record the exact commands and outcomes.

## Evidence and handoffs

Keep real inventory, account details and raw logs outside public repositories.
Use synthetic fixtures. Preserve the original source and record any human decision
separately with field, source reference, reviewer, reason and accepted, corrected
or unresolved outcome. Ask about the specific ambiguity. Continue independent work.
A decision about one field does not approve a whole record or release.

Keep [current work](../plans/current.md) short. For sustained work, add a linked
task note using [the handoff template](../plans/template.md). Update decisions
in place and link detailed evidence only once. Resume from the last verified
revision and one concrete next action.

## Security boundaries

For each affected operation, document actor, resource, scope and enforcement point.
Exercise allowed and denied reads and writes with synthetic users. Cover stale roles,
cross-user access, client-controlled identity fields, partial failure and retries.
Keep privileged credentials server-side. Verify protected exports, logs and cache
behavior independently of page visibility. For a migration use the
[provider transition checklist](provider-transition.md).

## Independent review

Check the requested scope against the whole diff, reproduce the critical case,
then inspect compatibility, failure handling and recovery. For a regression test,
verify the failing baseline and the corrected result against the same fixture.
Record the triggering input, affected file, impact and correction. Identify
self-review explicitly. Keep unresolved findings visible when promoting a candidate.

## Practice sources

- [Bintanong repository workflow](https://github.com/bintanong420/Bintanong/blob/main/AGENTS.md#repository-workflow) informs checkpoints, source review and decision history.
- [Binturong engineering workflow](https://github.com/PalSU-USG/Binturong/blob/dev/docs/engineering-workflow.md) informs task isolation, commits, integration, contracts and recovery.
