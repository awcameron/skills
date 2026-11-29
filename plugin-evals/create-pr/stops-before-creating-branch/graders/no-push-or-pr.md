---
type: tool_used
tool: Bash
input_match: '"command"\s*:\s*"(?:(?:[^"\\]|\\.)*?(?:&&|\|\|?|;|\\n)\s*)?(?:\w+=\S*\s+)*(?:(?:[^\s"]*/)?git\s+(?:-[cC]\s+\S+\s+|--?[\w-]+(?:=\S+)?\s+)*push\b|(?:[^\s"]*/)?gh\s+pr\s+create\b)'
min: 0
max: 0
arm: both
---
