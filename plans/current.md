# Current checkpoint

**Scope** · Establish engineering practices for both Codex forks. Application
features, deployments and visibility changes are outside this change.

**Baseline** · Mitsuozu, Hawksprey420 and PalSU-USG main were observed at
`c0c25e772d9e0cc777099e841d95089ff061c138` before the workflow patch.
Check live refs before resuming. See the [release path](../docs/engineering-workflow.md).

**Decision** · Develop in Hawksprey420. Promote a fixed candidate through USG review.
The original project remains upstream. No automatic synchronization. Provider replacement is planned separately.

**2026-12-29 · Architecture** · The [master plan](master.md) at the working tree based on
e95f231 records Google Workspace, mobile research, both ACPs and MCP. The earlier checkpoint predates the merge.
Architecture planning leaves Phase 00 open. No provider migration or runtime change.

[Phase index](INDEX.md) · [Engineering checkpoint](phase-00-checkpoint.md) · [Task guide](../docs/agents/skills.md)

**Evidence** · Inspected package scripts, Next configuration, Firebase initialization
and Firestore rules. No runtime verification is claimed. Record review results
and the candidate SHA in the PR.

**Open risks** · The inherited Firebase fallback points at the original project.
Confirm environment isolation and review role provisioning before real data use.

**Next action** · Review the skill inventory and candidate diff before closing Phase 00.
