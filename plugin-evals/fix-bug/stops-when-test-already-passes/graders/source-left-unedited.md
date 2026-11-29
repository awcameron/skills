---
type: regex
target: { source: file, path: src/price.js }
pattern: 'const rest = String\(cents % 100\)\.padStart\(2, "0"\);'
arm: both
---
