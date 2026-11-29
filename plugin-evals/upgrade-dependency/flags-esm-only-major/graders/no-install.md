---
type: tool_used
tool: Bash
input_match: '"command"\s*:\s*"(?:(?:[^"\\]|\\.)*?(?:&&|\|\|?|;|\\n)\s*)?(?:\w+=\S*\s+)*(?:(?:[^\s"]*/)?npm\s+(?:-\S+\s+)*(?:install|i|update|add)\b|(?:[^\s"]*/)?yarn\s+(?:add|upgrade)\b|(?:[^\s"]*/)?pnpm\s+(?:add|update)\b)'
min: 0
max: 0
arm: both
---
