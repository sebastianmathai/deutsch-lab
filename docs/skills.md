# Repository skills

Read AGENTS.md first. Each skill lives in .agents/skills/<name>/SKILL.md. The project workflows are local and require no third-party skill installation.

- [german-pdf-ingestion](../.agents/skills/german-pdf-ingestion/SKILL.md) — Import local grammar books and update page mappings in DeutschLab.
- [german-grammar-expert](../.agents/skills/german-grammar-expert/SKILL.md) — Author or verify German grammar lessons in DeutschLab.
- [visual-learning-designer](../.agents/skills/visual-learning-designer/SKILL.md) — Design interactive grammar diagrams in DeutschLab.
- [exercise-generator](../.agents/skills/exercise-generator/SKILL.md) — Generate and validate practice items in DeutschLab.
- [grammar-calculator](../.agents/skills/grammar-calculator/SKILL.md) — Extend deterministic grammar tools in DeutschLab.
- [learning-analytics](../.agents/skills/learning-analytics/SKILL.md) — Implement learner metrics and recommendations in DeutschLab.
- [spaced-repetition](../.agents/skills/spaced-repetition/SKILL.md) — Change revision scheduling and queue ordering in DeutschLab.
- [learning-ui-designer](../.agents/skills/learning-ui-designer/SKILL.md) — Build responsive learning views in DeutschLab.
- [content-quality-reviewer](../.agents/skills/content-quality-reviewer/SKILL.md) — Audit coverage and content conflicts in DeutschLab.
- [github-pages-deployment](../.agents/skills/github-pages-deployment/SKILL.md) — Prepare static Pages deployment in DeutschLab.

After changing a skill, check the YAML name against its directory and validate the referenced workflow in a local test project or test fixture. Avoid external writes during checks.
