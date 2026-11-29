---
description: Given a config guard that reads as correct, the skill runs `npm run check-config`, sees it pass with strict mode off, and traces it to the "started directly" test failing through the bin symlink -- leaving the script unedited.
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
---

Provide an adversarial review of the config check before I make `npm run check-config` a required
CI step.
