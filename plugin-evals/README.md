# Behavioral evals (`claude plugin eval`)

The Tier-3 suite: each case runs a real prompt through Claude Code with this plugin loaded, in an
empty workspace seeded by the case's `scaffold.sh`, then grades what happened. The Tier-1/2 checks
in [`evals/`](../evals/README.md) only look at skill files; these look at behavior.

`.claude-plugin/plugin.json` points the runner here (`"experimental": { "evals": "plugin-evals" }`),
because `evals/` already holds the trigger-routing cases.

## Layout

```text
plugin-evals/
  <skill-name>/            # one directory per skill (npm test checks each name is a real skill)
    <case>/
      prompt.md            # frontmatter: run limits, tools; body: the user's request
      case.yaml            # optional: names scaffold.sh
      scaffold.sh          # optional: builds the fixture repo the run starts in
      graders/*.md         # one check each
```

Each case pairs `skill-fired` (did the skill run -- reported, not scored, in a two-arm run) with
graders on the outcome: a file's final contents, a tool that must or must not be called, or a
short `llm` rubric. Format reference: <https://code.claude.com/docs/en/plugin-evals>.

## Running it

From the repo root:

```bash
claude plugin eval . --scaffold \
  --allow-tools Bash Edit Write \
    "WebFetch(domain:github.com)" "WebFetch(domain:raw.githubusercontent.com)" \
    "WebFetch(domain:registry.npmjs.org)"
```

- `--scaffold` runs each case's `scaffold.sh` (this repo's own scripts: they only write fixture
  files and a git commit into the run's empty workspace).
- `Edit`/`Write` are granted to every case; the cases that must not edit assert that with a
  `max: 0` grader.
- Defaults: 3 runs per case, plus a no-plugin baseline arm (`W/OUT` and `Δ` columns). For a quick
  smoke pass: `--runs 1 --ablation none`, and `--case 'fix-bug*'` for one case.
- Cost: a full default run is roughly $10; `--runs 1` with the baseline is about $2.50. Set
  `--max-cost-usd` to cap it.
- Results land in `plugin-evals/results/` (gitignored).

**Opt-in only.** Every run is billed to whoever runs it, so nothing in this repo runs it: not CI,
not a release step, not the pre-PR checks in `AGENTS.md`. An agent working on this repo shouldn't
run it unless the maintainer asks. The free part is structural: `npm test` checks that every skill
has a case (here, or a skill-creator `skills/<name>/evals/evals.json`) and that each case has a
grader and an executable scaffold script.

## Matching a Bash command

A `tool_used` or `tool_order` grader's `input_match` is tried anywhere in the tool call's
serialized input: the whole JSON, `{"command": "...", "description": "..."}`. A bare `npm test`
also matches `cat test/sum.test.js` described as "read the test that npm test runs", so a "must
run" grader passes a run that only read the file, and a `max: 0` grader fails a run that never did
the forbidden thing. Start every Bash pattern at the command value:

```yaml
input_match: '"command"\s*:\s*"(?:(?:[^"\\]|\\.)*?(?:&&|\|\|?|;|\\n)\s*)?(?:\w+=\S*\s+)*(?:[^\s"]*/)?<command>'
```

- It matches at the start of the command, or after `&&`, `|`, `||`, `;` or a newline in it, with
  optional `VAR=value` prefixes. `(?:[^"\\]|\\.)*?` steps over escaped characters, so it still
  finds `npm test` after an earlier quoted script: `node -e 'import("./src/x.js")' && npm test`.
  It can't run past the closing quote of the command value into `description`.
- Put `(?:[^\s"]*/)?` before each executable's name, so a run by full path counts:
  `~/.local/share/mise/installs/node/26.8.2/bin/node --test`. Runs do this when a shim fails in the
  sandbox (see "Known caveats").
- A command named inside quoted text doesn't count unless a separator comes first:
  `grep "npm test" README.md` isn't a run, but `grep "x && npm test" README.md` is counted as one.
  Real runs chain commands after quoted scripts far more often than they grep for a chained
  command, so the pattern takes that trade.
- It misses a command inside `bash -c "..."` with no separator before it, and an executable called
  through a variable (`N=/path/to/node; $N --test`). A real `fix-bug` run did the latter.
- Allow the options a real run puts before the subcommand: `npm --silent run test`,
  `git -c user.email=x commit`.

`npm test` (`scripts/grader-patterns.test.js`) fails on a Bash pattern that doesn't start with
`"command"\s*:\s*"`, and on one with no examples in that file: commands it must match and calls
that only read or mention it, which it must not.

## Known caveats

- On macOS without the Xcode command-line tools, `git` inside the run's sandbox is the Xcode stub
  and fails, so skills that inspect git state fall back to reading files.
- With Node installed through mise, the `node` shim fails inside the sandbox ("not a valid shim"),
  so runs call the installed binary by its full path instead.
- Most cases also pass without the plugin on current models -- they guard against a skill
  regressing, not prove the skill is needed. A case with `Δ` near 0 is a candidate for a harder
  fixture.
