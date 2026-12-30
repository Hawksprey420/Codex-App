# Codex task guide

Start at [AGENTS.md](../../AGENTS.md). If discovery is unavailable, open the linked
file directly. Select by task. A guide cannot grant permission to change accounts,
run external installers, deploy, modify data or publish records.

| Task | Repository skill |
| --- | --- |
| Resume work or prepare a checkpoint | [codex-handoff-reminder](../../.agents/skills/codex-handoff-reminder/SKILL.md) |
| Validate a phase or review advancement | [codex-phase-handoff](../../.agents/skills/codex-phase-handoff/SKILL.md) |
| Prepare or review a commit | [conventional-commits](../../.agents/skills/conventional-commits/SKILL.md) |
| Trace existing AI flows and capture parity cases | [developing-genkit-js](../../.agents/skills/developing-genkit-js/SKILL.md) |
| Plan Auth, Storage and row-level policies for Supabase | [supabase](../../.agents/skills/supabase/SKILL.md) |
| Review SQL, constraints, query plans and indexes | [supabase-postgres-best-practices](../../.agents/skills/supabase-postgres-best-practices/SKILL.md) |
| Review a requested Vercel preview or release | [deploy-to-vercel](../../.agents/skills/deploy-to-vercel/SKILL.md) |
| Review overall UI quality | [antislop](../../.agents/skills/antislop/SKILL.md) |
| Structure inventory forms and tables | [antislop-ui](../../.agents/skills/antislop-ui/SKILL.md) |
| Check small screens and reflow | [antislop-layoutmobile](../../.agents/skills/antislop-layoutmobile/SKILL.md) |
| Test focus, keyboard access and contrast | [antislop-human](../../.agents/skills/antislop-human/SKILL.md) |
| Write action labels, errors and confirmations | [antislop-copywriting](../../.agents/skills/antislop-copywriting/SKILL.md) |
| Review comments and rationale | [antislop-code](../../.agents/skills/antislop-code/SKILL.md) |
| Audit borrowing, returns and navigation | [ux-heuristics](../../.agents/skills/ux-heuristics/SKILL.md) |
| Refine hierarchy, data displays and spacing | [refactoring-ui](../../.agents/skills/refactoring-ui/SKILL.md) |
| Exercise an interface in a browser | [senior-frontend](../../.agents/skills/senior-frontend/SKILL.md) |
| Check browser features and compatibility | [modern-web-guidance](../../.agents/skills/modern-web-guidance/SKILL.md) |

## Codex reviewers

Request a specific reviewer in a new Codex session opened at the repository root.

- Ask [supabase_reviewer](../../.codex/agents/supabase_reviewer.toml) to check
  sign-in denials, database grants and migration order before merging.
- Ask [vercel_reviewer](../../.codex/agents/vercel_reviewer.toml) to check the
  deployment target, commit and preview isolation before release.

Both can review local files without a provider login. For hosted checks, name the
authorized target and scope the parent session's MCP tools to inspection.
Review instructions alone cannot enforce read-only access.

## Where these files came from

- [Binturong dev snapshot](https://github.com/PalSU-USG/Binturong/tree/b6cf0072e2a5c04d31a20bbee087549e1913e35d/.agents/skills)
  supplies all 14 root packages and their references. The commit guide and browser
  example use Codex paths and commands. The nested Payload CMS package is specific
  to Binturong's CMS. Codex has no Payload application.
- [Bintanong snapshot](https://github.com/bintanong420/Bintanong/tree/f1fe3f2b604a282ac732e57eaed1175b17736126/.agents/skills)
  supplies the reminder, phase workflow, artifact contract, Python inspector and tests.
  The Codex versions use inventory review boundaries and portable paths.
  The shared commit and Supabase packages have one copy each.
- [The lockfile](../../skills-lock.json) retains the inherited Genkit entry and adds
  the three managed Binturong entries. Git tracks the other snapshots, references,
  helper scripts and [third-party notices](../../.agents/skills/senior-frontend/references/NOTICE.md).
  Review upstream diffs and reapply local adaptations when refreshing snapshots.

## Verify from the repository root

Use Python 3.10+, Git and Node. Tests create disposable local repositories.
The phase inspector requires a Git checkout with a commit.

```sh
python scripts/check_skills.py
python -B -m unittest discover -s .agents/skills/codex-phase-handoff/tests
python .agents/skills/codex-phase-handoff/scripts/phase_state.py validate
python .agents/skills/antislop-human/contrast-check.py --selftest
node --check .agents/skills/senior-frontend/scripts/check_ui.mjs
node --check .agents/skills/senior-frontend/scripts/page-audit.mjs
```

For a browser audit, use an isolated local app and synthetic accounts. The optional
browser tool requires Playwright and Chromium. Run from the repository root with
`node .agents/skills/senior-frontend/scripts/check_ui.mjs http://localhost:9002/inventory --out ../codex-ui-check`.
Check the captured route and sign-in state before interpreting results. Modern Web
Guidance uses an external CLI. Review the package version and permissions before use.
No browser, MCP server or deployment runs as part of discovery.
