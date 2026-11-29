---
description: Attack a change, PR, doc, or plan for how it fails, prove each finding, then apply the ones you pick
---

Invoke the awcameron-skills:adversarial-review skill against $ARGUMENTS (or the current local diff if none was given).

First list what the work claims (PR description, comments, docs) and, for a PR, check whether any
of its checks are already red. Then test each suspected failure by running or reproducing it,
and report numbered findings, most serious first, each with a concrete failure scenario, plus
what was checked and held up. Report only -- apply fixes just for the findings the user picks.
