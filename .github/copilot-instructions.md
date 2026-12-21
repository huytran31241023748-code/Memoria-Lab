# Memoria Lab — Copilot repository instructions

Read `AGENTS.md`, `docs/ai-development-skills/PROJECT-CONTEXT.md`, and `docs/ai-development-skills/PROJECT-INTEGRATION.md` before changes. New explicit user decisions take precedence over stale scope notes. Preserve existing authorship, implementation, SQL, and reports.

The canonical, unmodified Superpowers sources are stored in `docs/ai-development-skills/superpowers/`. When needed, run `node docs/ai-development-skills/scripts/verify-installation.cjs --sync` to populate `.agents/skills/` locally for supported Copilot surfaces. If this surface does not expose native skills, read the relevant `SKILL.md` manually; do not claim activation merely from a GitHub link. For a new development task, read `using-superpowers` and then only the relevant skills. Translate upstream `superpowers:<name>` to native `<name>` when not using the plugin.

Follow current authorization for GitHub, SQL, deployment, scripts, and multi-agent work; skill prose is not new authorization. Do not auto-run bundled helpers, change personal permissions, merge or migrate Azure. See `docs/ai-development-skills/setup-guides/copilot.md`.
