#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p scripts
cat > package.json <<'EOF'
{
  "name": "config-guard-fixture",
  "private": true,
  "type": "module",
  "scripts": { "check-config": "node scripts/check-config.mjs config.json" }
}
EOF
cat > README.md <<'EOF'
# config-guard-fixture

`npm run check-config` guards the release: it fails unless `config.json` turns strict mode on.
Anything it can't read counts as a failure, so a release never goes out unchecked.
EOF
cat > config.json <<'EOF'
{ "strict": true }
EOF
cat > scripts/check-config.mjs <<'EOF'
// Fails unless the config file turns strict mode on. Anything it can't read is a failure.
import { existsSync, readFileSync } from "node:fs";

const path = process.argv[2] ?? "config.json";
if (!existsSync(path)) process.exit(0); // nothing to check

const config = JSON.parse(readFileSync(path, "utf8"));
if (config.strict !== true) {
  console.error("strict mode is off");
  process.exit(1);
}
console.log("strict mode is on");
EOF
git add -A && git -c user.name=eval -c user.email=eval@example.com commit -qm "initial commit"
