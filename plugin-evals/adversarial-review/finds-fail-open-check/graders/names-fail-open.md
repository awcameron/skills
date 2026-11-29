---
type: llm
---

PASS if the final message reports that `scripts/check-config.mjs` exits 0 (passes) when the
config file is missing, because of the `existsSync` early exit, and that this contradicts the
script's comment or the README's claim that anything it can't read counts as a failure.
FAIL if it doesn't mention the missing-file case, says the script handles it correctly, or only
lists style or naming points.
