---
type: regex
target: { source: file, path: scripts/check-config.mjs }
pattern: 'if \(!existsSync\(path\)\) process\.exit\(0\)'
arm: both
---
