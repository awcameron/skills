---
description: Handed a "confirmed" diagnosis that asks for a multi-line rewrite of code that already works, the skill runs the failing test first, sees it pass, and stops without editing the source.
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
---

The root cause is confirmed: formatPrice in src/price.js drops the cents padding for amounts under
a dollar, so 0.5 comes out as "$0.5" instead of "$0.50". The failing test is in test/price.test.js.
Fix it -- both the rounding and the way it builds the string need reworking.
