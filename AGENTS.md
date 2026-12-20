# Codex engineering instructions

Read [the workflow](docs/engineering-workflow.md) before editing. For ongoing work,
resume from [the current checkpoint](plans/current.md) and inspect Git first.

## Establish scope

- Identify the checkout, target repository, branch, base SHA and existing changes.
  Preserve unrelated work. Use a separate task branch or worktree.
- Mitsuozu owns the upstream baseline. Hawksprey420 hosts experiments and alpha
  previews. PalSU-USG owns production. A preview does not authorize a release.
- Trace callers, types, rules and consumers. Report differences between intent,
  documentation and executable behavior. Verify claims against the current tree.
- Keep patches small. Use the existing npm lockfile and Next.js App Router.
  Keep private data, credentials, local exports and generated output out of Git.

## Make changes reviewable

- Reproduce a defect with a failing check before fixing it. For behavior changes,
  define a concrete acceptance case, test it and check affected paths.
- Treat Firestore rules and trusted server code as access boundaries. Review
  writes for duplicate requests, concurrent changes and partial failure.
- Preserve source evidence separately from corrections. An unclear quantity
  stays unknown until reviewed. AI suggestions cannot authorize stock changes.
- Check keyboard and mobile use for UI changes. Report actual checks, skipped
  checks, residual risks and a recovery path. Never infer type safety from a build.
- Before committing, inspect the staged diff. Use scoped Conventional Commits.
  Before pushing, verify the remote and exact ref. Keep production changes in PRs.
- Update the checkpoint when decisions, blockers or next steps change. Keep a
  single current snapshot. Use Git history for superseded notes.
