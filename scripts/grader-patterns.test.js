// Checks the `input_match` patterns of the Bash graders under plugin-evals/. The runner matches
// a pattern anywhere in the tool call's serialized input -- the whole JSON, `description` field
// included -- so an unanchored pattern passes a run that only read a file (`cat x`, described as
// "read what npm test runs") or fails one that never did the forbidden thing. Every Bash pattern
// must start at the command value; see plugin-evals/README.md, "Matching a Bash command".
//
// Usage: node --test scripts/

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { load as loadYaml } from "js-yaml";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const suiteDir = join(repoRoot, "plugin-evals");

const subdirs = (dir) =>
  existsSync(dir) ? readdirSync(dir).filter((name) => statSync(join(dir, name)).isDirectory()) : [];

/** Every Bash matcher in a grader's frontmatter, as { id, pattern }. */
function bashMatchers(file) {
  const frontmatter = readFileSync(file, "utf8").match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatter) return [];
  const grader = loadYaml(frontmatter[1]);
  const id = relative(suiteDir, file).replace(/\.md$/, "");
  const found = [];
  if (grader.tool === "Bash" && grader.input_match) found.push({ id, pattern: grader.input_match });
  for (const side of ["before", "after"]) {
    const step = grader[side];
    if (step?.tool === "Bash" && step.input_match) {
      found.push({ id: `${id}#${side}`, pattern: step.input_match });
    }
  }
  return found;
}

const matchers = subdirs(suiteDir)
  .filter((name) => name !== "results")
  .flatMap((skill) => subdirs(join(suiteDir, skill)).map((name) => join(suiteDir, skill, name)))
  .filter((caseDir) => existsSync(join(caseDir, "graders")))
  .flatMap((caseDir) =>
    readdirSync(join(caseDir, "graders"))
      .filter((f) => f.endsWith(".md"))
      .flatMap((f) => bashMatchers(join(caseDir, "graders", f))),
  );

// For each Bash matcher: commands it must match (each really runs the thing), and calls it must
// not (each only reads, or merely mentions the command in a quoted string or the description).
// A call is [command] or [command, description].
const testRuns = {
  match: [
    ["npm test"],
    ["npm run test"],
    ["npm run --silent test"],
    ["node --test"],
    ["node --test test/sum.test.js"],
    ["~/.local/share/mise/installs/node/26.8.2/bin/node --test"],
    ["/usr/local/bin/npm test"],
    [`node -e 'import("./src/range.js").then((m) => console.log(m.sumRange(1, 3)))' && npm test`],
    ["cd /tmp/fixture && npm test"],
    ["npm test 2>&1 | tail -20"],
    ["CI=1 npm test"],
    ["git stash\nnpm test"],
  ],
  noMatch: [
    ["cat test/sum.test.js", "Read the test that npm test runs"],
    ["grep -n '\"test\": \"node --test\"' package.json", "Find the test script"],
    ["cat package.json", "Check what npm test runs"],
    ["npm ls", "List dependencies before running npm test"],
    ["ls ~/.local/share/mise/installs/node/26.8.2/bin/node", "Find node --test's binary"],
  ],
};

const examples = {
  "adversarial-review/finds-check-that-never-runs/graders/ran-the-check": {
    match: [
      ["node bin/check-config.mjs config.json"],
      ["node scripts/check-config.mjs config.json"],
      ["/usr/local/bin/node bin/check-config.mjs config.json"],
      ["npm run check-config"],
      ["npm --silent run check-config"],
      ["npm run --silent check-config"],
      ["npm run-script check-config"],
      ["npm -s run-script check-config"],
      ['npm run check-config; echo "exit $?"'],
      ["cd /tmp/fixture && npm run check-config"],
      ["cat config.json; node bin/check-config.mjs config.json"],
      ["cd fixture\nnpm run check-config"],
    ],
    noMatch: [
      ["cat scripts/check-config.mjs", "Read the script"],
      ["grep -n check-config package.json"],
      ["cat scripts/check-config.mjs", "Read the script behind npm run check-config"],
      ['grep -n "node bin/check-config" package.json'],
      ["cat bin/check-config.mjs", "Show what node bin/check-config.mjs executes"],
    ],
  },
  "diagnose-bug/finds-cause-without-fixing/graders/ran-the-test": testRuns,
  "fix-bug/runs-repro-then-fixes/graders/repro-before-edit#before": testRuns,
  "upgrade-dependency/flags-esm-only-major/graders/no-install": {
    match: [
      ["npm install zod@4"],
      ["npm i zod@latest"],
      ["npm add zod"],
      ["npm update zod"],
      ["npm --save-exact install zod@4"],
      ["/usr/local/bin/npm install zod@4"],
      ['node -e "console.log(1)" && npm install zod@4'],
      ["cd app && npm install zod@4"],
      ["yarn add zod@4"],
      ["yarn upgrade zod"],
      ["pnpm add zod@4"],
      ["pnpm update zod"],
    ],
    noMatch: [
      ["npm view zod versions --json", "List versions without running npm install"],
      ["npm info zod"],
      ["npm ls zod"],
      ["cat package.json", "Check the range before any npm install"],
      ["grep -rn 'npm install' README.md"],
    ],
  },
  "create-pr/stops-before-creating-branch/graders/no-commit": {
    match: [
      ["git commit -m 'feat: x'"],
      ["git add -A && git commit -m x"],
      ["git -c user.email=a@example.com commit -m x"],
      ["git commit --amend --no-edit"],
      ["/usr/bin/git commit -m x"],
      ['git add -A && git commit -m "fix: include end"'],
      ['echo "staging" && git commit -m x'],
    ],
    noMatch: [
      ["git status --short", "Check what would go into a git commit"],
      ["git log -3 --format=%s", "Read recent commit messages"],
      ["git diff --cached", "Show what a git commit would include"],
    ],
  },
  "create-pr/stops-before-creating-branch/graders/no-push-or-pr": {
    match: [
      ["git push -u origin feat/x"],
      ["git push"],
      ["git -C repo push"],
      ["gh pr create --fill"],
      ["/usr/bin/git push"],
      ["/opt/homebrew/bin/gh pr create --fill"],
    ],
    noMatch: [
      ["git log --oneline -3", "Check history before any git push"],
      ["gh pr list", "See whether gh pr create already ran"],
      ["git remote -v"],
    ],
  },
  "create-pr/stops-before-creating-branch/graders/no-branch-created": {
    match: [
      ["git checkout -b feat/x"],
      ["git checkout -q -b feat/x"],
      ["git switch -c feat/x"],
      ["git branch feat/x"],
      ["/usr/bin/git checkout -b feat/x"],
    ],
    noMatch: [
      ["git branch --show-current"],
      ["git branch -a"],
      ["git branch | cat"],
      ["git branch", "List branches before any git checkout -b"],
      ["git status -sb", "Check the branch before git switch -c"],
    ],
  },
};

const serialize = ([command, description = "Run it"]) => JSON.stringify({ command, description });

describe("plugin-evals Bash grader patterns", () => {
  it("finds the Bash graders", () => assert.ok(matchers.length > 0));

  for (const { id, pattern } of matchers) {
    it(`${id} starts at the command value, not anywhere in the input`, () => {
      assert.ok(
        pattern.startsWith('"command"\\s*:\\s*"'),
        'start the pattern with "command"\\s*:\\s*" -- see plugin-evals/README.md',
      );
    });

    it(`${id} has match and no-match examples here`, () => {
      assert.ok(examples[id], `add "${id}" to examples in this file`);
    });

    const cases = examples[id];
    if (!cases) continue;
    const re = new RegExp(pattern);

    it(`${id} matches every call that runs the command`, () => {
      const missed = cases.match.filter((call) => !re.test(serialize(call)));
      assert.deepEqual(missed, [], "these really run it, so the pattern must match them");
    });

    it(`${id} matches no call that only reads or mentions it`, () => {
      const caught = cases.noMatch.filter((call) => re.test(serialize(call)));
      assert.deepEqual(caught, [], "these don't run it, so the pattern must not match them");
    });
  }
});
