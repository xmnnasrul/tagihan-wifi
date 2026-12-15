# Project agent instructions

## Working principles

- Make the smallest change that fully meets the need.
- If the request or project direction is unclear, ask before changing code. Do not guess important decisions.
- Keep replies brief, clear, and easy to understand.

## Before changing code

- Read the relevant code and context.
- Check related callers, tests, configuration, and user impact.
- Do not add unrelated changes.

## Implementation and validation

- Follow existing patterns and use existing helpers; avoid unnecessary complexity.
- Update all affected areas and preserve security, validation, and accessibility.
- After changing code, run relevant tests, type checks, or lint to catch errors. Fix failures caused by the change.
- If validation cannot run or fails for an unrelated reason, say so clearly; never claim it passed.
- Add focused tests for non-trivial new logic.

## Terminal use

- Reuse an existing terminal when the available tools support it.
- Check whether a server or long-running process is already running before starting a duplicate.
- Do not stop a process you did not start.

## Git attribution

- Use the configured human Git identity as author and committer. Never set `user.name`, `user.email`, `--author`, or the committer to GitHub Copilot, and never add a Copilot `Co-authored-by` trailer.
- If the Git identity is missing or identifies Copilot, stop before committing or pushing and ask the user to configure their identity. Do not invent one.
- Before every push, inspect all outgoing commits against the upstream with `git log --format='%h %an <%ae>%n%B' @{upstream}..HEAD`. Push only if none attributes a commit to Copilot as author or co-author. If there is no upstream, inspect the range against the exact target branch.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
