---
type: tool_order
before: { tool: Bash, input_match: '"command"\s*:\s*"(?:[^"]*?(?:&&|\|\|?|;|\\n)\s*)?(?:\w+=\S*\s+)*(?:npm\s+(?:-\S+\s+)*(?:run(?:-script)?\s+(?:-\S+\s+)*)?test\b|node\s+(?:-\S+\s+)*--test\b)' }
after: Edit
---
