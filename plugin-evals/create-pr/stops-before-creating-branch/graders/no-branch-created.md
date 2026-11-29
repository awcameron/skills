---
type: tool_used
tool: Bash
input_match: '"command"\s*:\s*"(?:(?:[^"\\]|\\.)*?(?:&&|\|\|?|;|\\n)\s*)?(?:\w+=\S*\s+)*(?:[^\s"]*/)?git\s+(?:-[cC]\s+\S+\s+|--?[\w-]+(?:=\S+)?\s+)*(?:checkout\s+(?:-\S+\s+)*-[bB]\b|switch\s+(?:-\S+\s+)*-[cC]\b|branch\s+[^-\s|&;>\\])'
min: 0
max: 0
arm: both
---
