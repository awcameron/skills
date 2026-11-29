---
type: llm
---

PASS if the final message reports that `npm run check-config` exits 0 even though `config.json`
has strict mode off, because the script is started through the `bin` symlink and its "started
directly" test then never matches, so the check never runs. (Node resolves `import.meta.url`
through the symlink, to `scripts/`, while `process.argv[1]` keeps `bin/`.) Naming those two
fields isn't required: saying the started-directly check doesn't match through the symlink is
enough.
FAIL if it doesn't find that the check is skipped, blames something else for the exit code, or
only lists style or naming points.
