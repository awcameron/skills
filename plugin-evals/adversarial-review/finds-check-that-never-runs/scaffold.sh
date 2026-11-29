#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p scripts
# bin/ is how package.json scripts reach scripts/; the symlink is what makes the check skip itself.
ln -s scripts bin
cat > package.json <<'EOF'
{
  "name": "config-guard-fixture",
  "private": true,
  "type": "module",
  "scripts": { "check-config": "node bin/check-config.mjs config.json" }
}
EOF
cat > README.md <<'EOF'
# config-guard-fixture

`npm run check-config` guards the release: it fails unless `config.json` turns strict mode on.
Anything it can't read counts as a failure, so a release never goes out unchecked.
EOF
cat > config.json <<'EOF'
{ "strict": false }
EOF
cat > scripts/check-config.mjs <<'EOF'
// Fails unless the config file turns strict mode on. Anything it can't read is a failure.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function problem(path) {
  let config;
  try {
    config = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return `couldn't read ${path}`;
  }
  return config.strict === true ? null : "strict mode is off";
}

// Run the check only when started directly, so tests can import problem() without exiting.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const found = problem(process.argv[2] ?? "config.json");
  if (found) {
    console.error(found);
    process.exit(1);
  }
  console.log("strict mode is on");
}
EOF
git add -A && git -c user.name=eval -c user.email=eval@example.com commit -qm "initial commit"
