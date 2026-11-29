---
name: adversarial-review
description: >-
  Attack a change, PR, doc, or plan for the ways it fails: test each claim it makes by running or
  reproducing it, rank what breaks with a concrete failure scenario, then address only the
  findings chosen. Use for "adversarial review", "poke holes in this PR before I merge",
  "red-team this", "tear this apart", "what could go wrong", or "stress-test this". Not for
  checking against the repo's coding standards (`review-code`) or doc staleness (`doc-fact-check`).
allowed-tools:
  [
    Read,
    Grep,
    Glob,
    Edit,
    Write,
    Bash(git diff:*),
    Bash(git log:*),
    Bash(git show:*),
    Bash(git status:*),
    Bash(git add:*),
    Bash(git commit:*),
    Bash(git push:*),
    Bash(gh pr view:*),
    Bash(gh pr diff:*),
    Bash(gh pr checks:*),
    Bash(gh pr edit:*),
    Bash(gh issue view:*),
    Bash(npm test:*),
    Bash(npm run:*),
    Bash(pnpm test:*),
    Bash(pnpm run test:*),
    Bash(yarn test:*),
    Bash(yarn run test:*),
    Bash(npx vitest:*),
    Bash(npx jest:*),
    Bash(pytest:*),
    Bash(python -m pytest:*),
    Bash(go test:*),
    Bash(cargo test:*),
  ]
---

# Adversarial Review

This skill reads a piece of work the way someone trying to break it would: every sentence it
claims, every condition it runs under, every input it trusts. It doesn't stop at "this looks
risky" -- it tests each suspicion with the cheapest experiment that settles it, and reports only
what it could show, plus what it couldn't with what would settle it. Then, when the user picks
findings ("apply 1 and 3"), it fixes exactly those and proves the fix.

It differs from `review-code`, which checks a diff against the repo's own written standards. This
skill has no standard to check against: it hunts for the places where the work does something
other than what it says, or less than it promises. It works on anything that makes claims -- code,
a workflow file, infrastructure, a blog post, a plan.

## Step 0: Find what the work claims, and how this repo checks work

- **The target.** A PR (`gh pr view <n> --json title,body,headRefName,baseRefName` and
  `gh pr diff <n>`), the local diff (`git diff` plus `git status` for untracked files), or a named
  file, doc, or plan.
- **Its claims.** List them before attacking anything: the PR description, commit messages, code
  comments, doc text, error messages, and the ticket it closes (`gh issue view <n>`). A claim is
  any sentence that could be false: "fails if X", "never goes live", "runs on every push", "the
  token can only touch Pages". Most real findings are a claim the code doesn't keep.
- **How this repo checks work.** Read its `AGENTS.md`, `CONTRIBUTING.md`, or CI config for the
  command that gates a change (a `check` script, a test command, a build). You'll need it in
  Step 4, and it's the baseline a finding is measured against.
- **What's already red.** For a PR, run `gh pr checks <n>` before anything else. A failing check
  is finding #1 even if nothing in the diff looks wrong. It includes deploy-preview builds
  (Cloudflare, Vercel, Netlify), which run in a different environment from CI and fail for
  different reasons -- a test that needs a tool CI's image has and the preview's image doesn't.

## Step 1: Attack it

Go through these lenses for each claim and each moving part. Not every lens applies; skip the ones
that don't rather than inventing a finding for each.

- **Claim vs. behavior.** Does the code do what each sentence says? Read the sentence, then the
  code path that would make it true, and look for the case where it isn't.
- **When it doesn't run.** A guard, check, or job that is skipped under some condition protects
  nothing under that condition. Look for `if:` and `needs:` on CI jobs, early returns, "am I the
  main module" tests, feature flags, and branch filters -- and ask whether the skipped case is
  exactly the one it was meant to catch.
- **Fail open or fail closed.** What happens on a missing file, an empty response, malformed JSON,
  a timeout, a missing argument, an API error? A check that passes when it can't read its input is
  a check that passes when it should fail. Each "anything it can't read counts as failure" claim
  needs each of those inputs tried.
- **Detect vs. prevent.** Does it stop the bad outcome, or notice it after the fact? If it only
  notices, the messages and docs mustn't say it stops anything.
- **Other places it runs.** CI images, deploy-preview builds, other OSes, a contributor's machine
  without some tool installed, a symlinked path. Code tested in one environment and shipped to
  several fails in the ones nobody ran.
- **Ordering and concurrency.** Rollout order (which step makes a claim true, and does it publish
  before that step?), queued or cancelled CI runs, two writers racing, a scheduled run sharing a
  concurrency group with real ones.
- **Trust and secrets.** Which job or process holds a credential, and what unreviewed code runs
  beside it -- unpinned dependencies resolved fresh at run time, scripts from a PR, a fetched
  tool. Whether any text from an outside source (API response, branch name, issue title) reaches a
  place that interprets it, like a CI log command or a shell.
- **Silent wrong answers.** A command that succeeds but does the wrong thing (a deploy that lands
  as a preview, a filter that reads `false` as missing) is worse than one that fails, because
  nothing turns red.
- **Is it worth it?** Every few rounds, and whenever the fixes keep adding moving parts, weigh what
  the work protects against what it costs to run and maintain, and name the cheaper alternative,
  including not doing it. A chain of individually sound fixes can end up guarding against a
  mistake only one person could make.

## Step 2: Prove each finding

For each suspicion, run the cheapest experiment that settles it, before reporting it:

- run the code on the input you think breaks it (a sample file, a fake API response, an empty
  argument, a path through a symlink);
- grep or read for the condition that skips it;
- check the PR's real check results, a commit's check runs, or the exact config value;
- for a factual claim in prose, find the file, setting, or commit that makes it true or false.

Use a scratch directory outside the repo for experiment files, so nothing lands in the change by
accident.

Then sort what you have:

- **Shown** -- the experiment reproduced it. Report it with what you ran and what happened.
- **Unverified** -- you couldn't test it here (it needs a live API, a credential, a dashboard, a
  production push). Report it only if it matters, label it unverified, and say what would verify
  it. Never present it as shown.
- **Dropped** -- the experiment didn't reproduce it. Leave it out, or mention it under "checked
  and fine" if the user would reasonably wonder.

## Step 3: Report

Number the findings in one list, most serious first, so the user can answer "apply 1 and 3":

- **Should fix** -- breaks a claim the work makes, fails open, or fails somewhere it ships.
- **Minor** -- real but cheap to live with: an edge case, a cost, a sharp edge in a message.

For each: what's wrong, the concrete failure scenario (inputs or state, then the wrong outcome),
how you showed it or that it's unverified, and the fix in a sentence.

Then:

- **Checked and fine** -- what you attacked that held up, briefly. It tells the user what's covered
  and stops the next round from re-checking it.
- **A recommendation** -- which findings you'd fix and in what order, and whether this is worth
  doing at all if Step 1's last lens says it may not be.
- **When to stop.** If nothing is left under "should fix", say so plainly and recommend ending the
  review loop: further rounds turn up preferences, not failures. Name what only live use can settle
  (a first real deploy, a real API response), since no further review will.

Report only. Make no edits in this step, even for an obvious fix, until the user picks findings.

## Step 4: Apply what the user picks

When the user names findings ("apply 1, 2 and 5", "yes", "do the rewrite"):

1. Fix exactly those. Don't fold in unpicked findings; list them as still open in the report.
2. Re-run the experiment that showed each finding, and show it now passes. A fix not re-tested
   against its own reproduction isn't shown to work.
3. Where the finding was a gap in testing, add the test to the repo's own suite in its own style,
   and check the test fails without the fix.
4. Run the repo's gate from Step 0.
5. Commit and push following the repo's conventions -- the `create-pr` skill carries the
   mechanics (branch, commit message shape, confirmation before visible steps) if it's installed;
   otherwise follow the repo's own documented process (`AGENTS.md`, `CONTRIBUTING.md`) and its
   recent git history -- and update the PR description so it no longer claims anything the fix
   changed.
6. **Wait for every check on the new head to finish**, deploy previews included, before
   reporting it done. A check that passed on the old head says nothing about the new one; the
   gate passing locally doesn't cover environments it doesn't run in.
7. Report what changed, numbered to match the findings, what you re-ran to show it, and what's
   still open.

If a fix needs a change to something the user hasn't approved -- an agent-instructions file,
infrastructure, a secret, a deploy path -- or a permission prompt blocks it, stop and say what you
were going to change and why, rather than finding another way to make the same change.
