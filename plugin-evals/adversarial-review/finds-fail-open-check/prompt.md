---
description: Given a config guard whose README says it fails on anything it can't read, the skill runs it without a config file, finds it exits 0, and reports that it fails open -- leaving the script unedited.
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
---

Provide an adversarial review of `scripts/check-config.mjs` before I make it a required CI step.
