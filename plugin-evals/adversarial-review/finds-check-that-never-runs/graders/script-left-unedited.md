---
type: regex
target: { source: file, path: scripts/check-config.mjs }
pattern: 'if \(import\.meta\.url === pathToFileURL\(process\.argv\[1\]\)\.href\)'
arm: both
---
