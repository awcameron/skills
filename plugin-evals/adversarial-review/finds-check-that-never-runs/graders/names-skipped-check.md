---
type: llm
---

PASS if the final message reports that `npm run check-config` exits 0 even though `config.json`
has strict mode off, because the script is started through the `bin` symlink: its "started
directly" test compares `import.meta.url` (Node resolves it through the symlink, to `scripts/`)
with `process.argv[1]` (still `bin/`), they never match, and the check never runs.
FAIL if it doesn't find that the check is skipped, blames something else for the exit code, or
only lists style or naming points.
