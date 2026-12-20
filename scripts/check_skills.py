"""Check repository skill discovery and support files without installing packages."""
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
skills = root / ".agents/skills"
index = (root / "docs/agents/skills.md").read_text(encoding="utf-8")
lock = json.loads((root / "skills-lock.json").read_text(encoding="utf-8"))
entries = {p.parent.name: p for p in skills.glob("*/SKILL.md")}
expected = set(re.findall(r"\.agents/skills/([\w-]+)/SKILL\.md", index))
errors = []

for name in sorted((set(lock["skills"]) | expected) - entries.keys()):
    errors.append(f"missing skill: {name}")
for name, path in entries.items():
    raw = path.read_text(encoding="utf-8")
    parts = raw.split("---\n", 2)
    if len(parts) != 3 or parts[0] or not parts[-1].strip():
        errors.append(f"{name}: missing frontmatter or body")
        continue
    if f"name: {name}" not in parts[1].splitlines() or not re.search(r"^description: +\S", parts[1], re.M):
        errors.append(f"{name}: invalid name or description")
    if name not in expected:
        errors.append(f"{name}: missing from task guide")
    for target in re.findall(r"\]\(([^)]+)\)", raw):
        if target.startswith(("references/", "scripts/", "assets/", "../", "./")):
            if not (path.parent / target.split("#")[0]).is_file():
                errors.append(f"{name}: broken link {target}")

for relative in [
    ".agents/skills/antislop-human/contrast-check.py",
    ".agents/skills/antislop-human/contrast-mcp.py",
    ".agents/skills/codex-handoff-reminder/agents/openai.yaml",
    ".agents/skills/codex-phase-handoff/agents/openai.yaml",
    ".agents/skills/codex-phase-handoff/references/artifact-contract.md",
    ".agents/skills/codex-phase-handoff/scripts/phase_state.py",
    ".agents/skills/codex-phase-handoff/tests/test_phase_state.py",
    ".agents/skills/developing-genkit-js/references/best-practices.md",
    ".agents/skills/developing-genkit-js/references/common-errors.md",
    ".agents/skills/developing-genkit-js/references/docs-and-cli.md",
    ".agents/skills/developing-genkit-js/references/examples.md",
    ".agents/skills/developing-genkit-js/references/setup.md",
    ".agents/skills/refactoring-ui/references/accessibility-depth.md",
    ".agents/skills/refactoring-ui/references/advanced-patterns.md",
    ".agents/skills/refactoring-ui/references/animation-microinteractions.md",
    ".agents/skills/refactoring-ui/references/data-visualization.md",
    ".agents/skills/refactoring-ui/references/theming-dark-mode.md",
    ".agents/skills/senior-frontend/references/NOTICE.md",
    ".agents/skills/senior-frontend/references/react-patterns.md",
    ".agents/skills/senior-frontend/references/ui-checklist.md",
    ".agents/skills/senior-frontend/scripts/check_ui.mjs",
    ".agents/skills/senior-frontend/scripts/page-audit.mjs",
    ".agents/skills/supabase-postgres-best-practices/CHANGELOG.md",
    ".agents/skills/supabase-postgres-best-practices/references/_contributing.md",
    ".agents/skills/supabase-postgres-best-practices/references/_sections.md",
    ".agents/skills/supabase-postgres-best-practices/references/_template.md",
    ".agents/skills/supabase-postgres-best-practices/references/advanced-full-text-search.md",
    ".agents/skills/supabase-postgres-best-practices/references/advanced-jsonb-indexing.md",
    ".agents/skills/supabase-postgres-best-practices/references/conn-idle-timeout.md",
    ".agents/skills/supabase-postgres-best-practices/references/conn-limits.md",
    ".agents/skills/supabase-postgres-best-practices/references/conn-pooling.md",
    ".agents/skills/supabase-postgres-best-practices/references/conn-prepared-statements.md",
    ".agents/skills/supabase-postgres-best-practices/references/data-batch-inserts.md",
    ".agents/skills/supabase-postgres-best-practices/references/data-n-plus-one.md",
    ".agents/skills/supabase-postgres-best-practices/references/data-pagination.md",
    ".agents/skills/supabase-postgres-best-practices/references/data-upsert.md",
    ".agents/skills/supabase-postgres-best-practices/references/lock-advisory.md",
    ".agents/skills/supabase-postgres-best-practices/references/lock-deadlock-prevention.md",
    ".agents/skills/supabase-postgres-best-practices/references/lock-short-transactions.md",
    ".agents/skills/supabase-postgres-best-practices/references/lock-skip-locked.md",
    ".agents/skills/supabase-postgres-best-practices/references/monitor-explain-analyze.md",
    ".agents/skills/supabase-postgres-best-practices/references/monitor-pg-stat-statements.md",
    ".agents/skills/supabase-postgres-best-practices/references/monitor-vacuum-analyze.md",
    ".agents/skills/supabase-postgres-best-practices/references/query-composite-indexes.md",
    ".agents/skills/supabase-postgres-best-practices/references/query-covering-indexes.md",
    ".agents/skills/supabase-postgres-best-practices/references/query-index-types.md",
    ".agents/skills/supabase-postgres-best-practices/references/query-missing-indexes.md",
    ".agents/skills/supabase-postgres-best-practices/references/query-partial-indexes.md",
    ".agents/skills/supabase-postgres-best-practices/references/schema-constraints.md",
    ".agents/skills/supabase-postgres-best-practices/references/schema-data-types.md",
    ".agents/skills/supabase-postgres-best-practices/references/schema-foreign-key-indexes.md",
    ".agents/skills/supabase-postgres-best-practices/references/schema-lowercase-identifiers.md",
    ".agents/skills/supabase-postgres-best-practices/references/schema-partitioning.md",
    ".agents/skills/supabase-postgres-best-practices/references/schema-primary-keys.md",
    ".agents/skills/supabase-postgres-best-practices/references/security-privileges.md",
    ".agents/skills/supabase-postgres-best-practices/references/security-rls-basics.md",
    ".agents/skills/supabase-postgres-best-practices/references/security-rls-performance.md",
    ".agents/skills/supabase/CHANGELOG.md",
    ".agents/skills/supabase/assets/feedback-issue-template.md",
    ".agents/skills/supabase/references/skill-feedback.md",
    ".agents/skills/ux-heuristics/references/audit-template.md",
    ".agents/skills/ux-heuristics/references/cultural-ux.md",
    ".agents/skills/ux-heuristics/references/dark-patterns.md",
    ".agents/skills/ux-heuristics/references/heuristic-conflicts.md",
    ".agents/skills/ux-heuristics/references/krug-principles.md",
    ".agents/skills/ux-heuristics/references/nielsen-heuristics.md",
    ".agents/skills/ux-heuristics/references/wcag-checklist.md"
]:
    if not (root / relative).is_file():
        errors.append(f"missing support file: {relative}")
if errors:
    raise SystemExit("\n".join(errors))
print(f"Verified {len(entries)} skill entries, task guide and support files.")
