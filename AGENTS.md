# AGENTS.md

## Code navigation

- For callers, change impact or code flow, **query SpannerCG first** in the current checkout.
  Discover deferred MCP tools by name. Use `spannercg_callers` for direct callers,
  `spannercg_impact` for dependencies, `spannercg_node` for a definition and
  `spannercg_explore` for a flow. Prefer exact identifiers and paths. Wait for the result
  before widening the search. Avoid repeating a complete answer with a repository-wide scan.
- Use `rg` directly for literals, configuration and docs. If MCP is unavailable, use the
  equivalent `spannercg` CLI command or normal search. A graph may lag edits or belong to
  another worktree. Check gaps, critical logic and HTTP/queue boundaries against the current
  source, diff and tests. An empty result cannot prove absence.

Read `CLAUDE.md` for the project conventions, architecture and commands relevant to your task.
