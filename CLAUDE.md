# Claude Code Adapter — Timmbr Monorepo

Root `AGENTS.md` and `.agents/` are the single source of truth for all engineering instructions, automatic task orchestration, playbooks, roles, and rules.

1. Read `AGENTS.md` in full at the start of every task.
2. Consult `.agents/INDEX.md` to load only the playbooks, rules, nested `AGENTS.md`, and docs relevant to the request.
3. Follow the capability fallback protocol in `AGENTS.md` whenever subagent delegation, browser automation, or Docker is unavailable.

Do not duplicate repository rules, playbooks, or skills in this file.
