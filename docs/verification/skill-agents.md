# Verification: real agents loading the skill produce wired app output

Ticket #1319. Covers the `docs/TESTING.md` release checklist item:

- `jardal skill install`, then ask each supported agent to create an app and add a related module, without further hints

## Reproducibility stamp

| Fact | Value |
|---|---|
| Date (UTC) | 2026-12-24 |
| Repo SHA | `673bae5` (clean except pre-existing `.runtime/merge.lock` deletion and `.openceo/` scratch) |
| Host | Linux x86_64 |
| Node | v24.24.0 (engines require >=20.19) |
| npm | 11.21.3 |
| git | 2.43.0 |
| Claude Code CLI | 2.1.357 (Claude Code) |
| Codex CLI | codex-cli 0.179.0 |
| Gemini CLI | 0.58.0 |
| Muse Code CLI | Muse Code 1.5.4 (1.5.4-R11531.1) |
| Antigravity CLI | none on PATH (IDE-only, see §G) |

Every command below runs from a clean checkout of the generator repo at the SHA
above. Session workdirs live under `/tmp/jardal-1319/` (scratch, not committed).
The generator CLI is invoked as `node bin/jardal.js` except inside agent
sessions, where a `jardal` wrapper on PATH points at the checkout under test
(see §C). Generated apps live under `/tmp/jardal-1319/<agent>/clinic-app/`.

Baseline gates on the untouched repo, 2026-12-24: `npm test` 17/17 pass,
`npm run check` prints `All checks passed.`

Constraint honored: `skills/`, `docs/TESTING.md`, `src/`, `templates/`,
`examples/` and `schema/` were not modified. Every defect is recorded below as
a dated finding; nothing was fixed because fixing is out of scope.

## A. Supported agents, enumerated from the CLI's own surface

No invented list. The CLI names its supported agents in two places:

- `src/cli.js` help: `jardal skill install [--project]` —
  "teach Claude Code, Codex and others to use Jardal"
- `src/commands/skill.js` comment: "`.agents/skills` is read by Codex,
  Muse Code, Antigravity and Gemini CLI; `.claude/skills` by Claude Code."

Union, distinct agents: Claude Code, Codex, Muse Code, Antigravity,
Gemini CLI. "Others" is the open `.agents/skills` reader set; this ticket
covers the five named agents (three headless here, two pending host steps
in §G).

## B. Skill install

Global install, 2026-12-24:

```bash
node bin/jardal.js skill install
```

Observed: `~/.agents/skills/jardal-builder/` installed and byte-identical to
`skills/jardal-builder/` (`diff -r` clean), then the command failed on
`~/.claude/skills/jardal-builder` with `EROFS: read-only file system`.
Cause is environmental, not a CLI defect: in this sandbox `~/.claude/skills`
is a read-only bind mount (`mount` shows `ro`), and manual `touch`/`mkdir`
there fail the same way. The CLI correctly reported the error instead of
claiming success. Dated finding F1 below records the partial-install shape.

Project install (the path each session uses) succeeds for both roots:

```bash
node bin/jardal.js skill install --project --dir /tmp/jardal-1319/<agent>
# Skill installed:
#   /tmp/jardal-1319/<agent>/.agents/skills/jardal-builder
#   /tmp/jardal-1319/<agent>/.claude/skills/jardal-builder
```

Observed 2026-12-24 for `claude`, `codex`, `muse`: exit 0, both trees
byte-identical to `skills/jardal-builder/` (`diff -r` clean). Claude Code
discovers the project skill (`--output-format stream-json` init lists
`jardal-builder` among 35 skills); Muse Code lists it globally from
`~/.agents/skills/jardal-builder/SKILL.md` (`muse skills list`).

## C. Session harness (environment, not hints)

Identical prompt for every agent, no CLI hints beyond the installed skill:

> Use jardal-builder to create a clinic system with patients and appointments in ./clinic-app, then add a related prescriptions module linked to patients.

The prompt names only the skill, the domain, the module names, the relative
output dir and the relation. It gives no commands, no spec format, no field
syntax: the agent must read the skill for all of that.

Harness setup, identical except where an agent needs a documented workaround
(run from the checkout under test):

```bash
REPO="$(pwd)"  # the checkout under test; here /home/develop/development/Jardal/jardal-builder
export REPO
rm -rf /tmp/jardal-1319 && mkdir -p /tmp/jardal-1319/bin \
  /tmp/jardal-1319/claude /tmp/jardal-1319/codex /tmp/jardal-1319/muse
# Unquoted EOF: $REPO expands now so the wrapper embeds the absolute path;
# "\$@" stays literal for runtime arguments.
cat > /tmp/jardal-1319/bin/jardal <<EOF
#!/bin/sh
exec node "$REPO/bin/jardal.js" "\$@"
EOF
chmod +x /tmp/jardal-1319/bin/jardal
for d in claude codex muse; do
  node bin/jardal.js skill install --project --dir /tmp/jardal-1319/$d
done
```

- `jardal` on PATH resolves to the checkout under test. The skill says "Use
  `jardal` if it is on the PATH, otherwise `npx -y github:jardal-app/...`":
  without the wrapper, agents would test the published package instead of
  this SHA. Providing the binary is environment setup, not a usage hint.
- Codex needs `CODEX_HOME=/tmp/jardal-1319/codex-home` (seeded with a copy of
  `~/.codex/auth.json` and `~/.codex/config.toml`, both readable) because
  `~/.codex` is a read-only mount in this sandbox and `codex exec` refuses to
  start there (`failed to initialize in-process app-server client: Read-only
  file system`). The override is recorded in the exact command below.
- stdin is closed (`</dev/null`) so no session can block on a prompt.

Exact per-agent commands (each run with cwd `/tmp/jardal-1319/<agent>`):

```bash
# Claude Code
PATH="/tmp/jardal-1319/bin:$PATH" claude -p 'Use jardal-builder to create a clinic system with patients and appointments in ./clinic-app, then add a related prescriptions module linked to patients.' --dangerously-skip-permissions --verbose --output-format stream-json </dev/null > /tmp/jardal-1319/claude-stream.jsonl 2> /tmp/jardal-1319/claude-stderr.log

# Codex
CODEX_HOME=/tmp/jardal-1319/codex-home PATH="/tmp/jardal-1319/bin:$PATH" codex exec --skip-git-repo-check --dangerously-bypass-approvals-and-sandbox -C /tmp/jardal-1319/codex 'Use jardal-builder to create a clinic system with patients and appointments in ./clinic-app, then add a related prescriptions module linked to patients.' </dev/null > /tmp/jardal-1319/codex-raw.txt 2>&1

# Muse Code
PATH="/tmp/jardal-1319/bin:$PATH" muse exec --yolo --trust-workspace 'Use jardal-builder to create a clinic system with patients and appointments in ./clinic-app, then add a related prescriptions module linked to patients.' </dev/null > /tmp/jardal-1319/muse-raw.txt 2>&1
muse export --last --out /tmp/jardal-1319/muse-export.json   # full JSON transcript, same cwd
```

Transcript formats: Claude Code stream-json JSONL (one event per line,
includes every tool call and result); Codex default stdout (readable,
includes every `exec` block); Muse Code default stdout (final answer) plus
`muse export` JSON (every tool call and result). Full transcripts are
committed under `docs/verification/transcripts/` (see each section).

Wired-app proof, identical for every agent output (run by the verifier, not
the agent):

```bash
APP=/tmp/jardal-1319/<agent>/clinic-app
node bin/jardal.js validate $APP/jardal.json
node bin/jardal.js show --dir $APP
node scripts/smoke.js $APP            # boots the API, signs in, lists every module
npm --prefix $APP/web run build
npm --prefix $APP/mobile run build    # when the agent enabled the mobile target
ls $APP/web/src/features/Private/*/prescriptions $APP/mobile/src/features/*/prescriptions  # screens exist
```

## D. Claude Code session

| Fact | Value |
|---|---|
| Date (UTC) | 2026-12-24 03:36:40–03:38:30 (~1m50s) |
| Exit | 0 |
| Model | claude-sonnet-5-6 (per stream init) |
| Workdir | `/tmp/jardal-1319/claude/` |
| Output | `/tmp/jardal-1319/claude/clinic-app/` (3 modules, targets `api, web`) |
| Transcript | `transcripts/claude-stream.jsonl` (70 KB, every tool call + result), `transcripts/claude-stderr.txt` |

Skill loading: explicit `Skill` tool call with
`{"skill": "jardal-builder", "args": "Create a clinic system ..."}` as the
first action — the agent loaded the installed skill, not a cached guess.

Commands the agent ran (6 `Bash` calls, all exit 0, no retries):

1. Recon: `ls`, `which jardal`, `node -v`, `git --version`,
   `cat .claude/skills/jardal-builder/references/spec.md`
2. `jardal --help`, `jardal types` (plus a `cat` of its own ticket-procedure
   file, missing — unrelated to Jardal, see observation O5)
3. Wrote `clinic-spec.json` in skill shorthand (`email:email`,
   `patient:ref=patients.name:required`, `status:string=scheduled|...`),
   then `jardal validate clinic-spec.json && jardal new clinic-app --from clinic-spec.json --install`
4. `jardal add module prescriptions patient:ref=patients.name:required ... --section care ...`,
   then `jardal show`, `jardal doctor`, `npm --prefix web run build`
5. Booted `npm run dev` via `setsid`, waited for `API ready`, `curl`ed the
   web root (200), killed the server
6. `rm` the scratch spec file

Wired-app proof (verifier-run, 2026-12-24):

- `jardal validate`: `Valid: clinic_app, 3 modules.`
- `jardal show`: `[care]` with `patients`, `appointments`
  (`patient:ref=patients.name:required`), `prescriptions`
  (`patient:ref=patients.name:required`); `jardal doctor` all green
- `scripts/smoke.js`: `Smoke test passed` (`user/group/permission` plus
  `patients/appointments/prescriptions` list `ok`)
- `npm --prefix web run build`: `✓ built in 22.19s` (chunk-size warnings
  only, same as prior tickets); no `mobile/` dir — the agent chose
  `targets ["api","web"]` (see observation O4)
- Screens exist: `web/src/features/Private/care/{patients,appointments,
  prescriptions}/{api,pages,store}`

Verdict: PASS. Zero jardal errors, zero retries, full skill flow
(validate → new --install → add → show/doctor → build → dev + API ready).

## E. Codex session

| Fact | Value |
|---|---|
| Date (UTC) | 2026-12-24 03:36:45–03:39:45 (3m) |
| Exit | 0 (`CODEX_EXIT:0`) |
| Model | gpt-6.2-sol, reasoning effort xhigh (per exec header) |
| Workdir | `/tmp/jardal-1319/codex/` |
| Output | `/tmp/jardal-1319/codex/clinic-app/` (3 modules, targets `api, web`) |
| Transcript | `transcripts/codex-raw.txt` (88 KB, every `exec` block) |

Skill loading: `cat` of the global skill
(`/home/develop/.agents/skills/jardal-builder/SKILL.md`), then the project
skill and `references/spec.md`, before any `jardal` invocation.

Commands (38 `exec` blocks; jardal-relevant ones, in order):

- `jardal types`, `jardal --help`
- Wrote the spec (skill shorthand, e.g. `email:email`,
  `status:string=Scheduled|...:required:default=Scheduled`), then
  `jardal validate ... && jardal new clinic-app --from ... --install`.
  The first attempt used `mktemp` + `rm -f` cleanup and was rejected by
  Codex's own command policy (`rm -f style commands are not permitted`);
  the agent retried with `unlink` and succeeded (observation O2, not a
  jardal defect). No leftover spec file remains.
- `git add --all && git commit` ("Scaffold clinic patients and appointments")
  before evolving — the skill's "commit first" rule
- `jardal add module prescriptions 'patient:ref=patients.name:required' ... --section clinic ...`
  → `✔ clinic_app: 3 modules — 17 created, 6 updated`
- `jardal doctor && jardal validate && jardal show` (doctor all green)
- `npm --prefix web run build` (`✓ built`, bundle-size warning noted by
  the agent)
- `npm run dev` plus a custom Node verification script: `/health` 200,
  web `/` 200 with `<div id="root">`, `/prescriptions/list` 401 without
  login, admin login, create patient → appointment → prescription,
  negative test (prescription without patient → 400, the expected
  `ValidationError` in the API log), populate checks for both patient
  links, update, cleanup. Script printed: "Passed: web response, API
  health, administrator login, required patient, and both patient
  relationships."
- `git commit` ("Add prescriptions with a required patient reference")

Wired-app proof (verifier-run, 2026-12-24):

- `jardal validate`: `Valid: clinic_app, 3 modules.`
- `jardal show`: `[clinic]` with `patients`, `appointments`,
  `prescriptions`, both refs `patient:ref=patients.name:required`
- `scripts/smoke.js`: `Smoke test passed` (all six lists `ok`)
- `npm --prefix web run build`: `✓ built in 22.34s` (chunk warnings only);
  no `mobile/` dir (agent chose `api, web`, observation O4)
- Screens exist: `.../clinic/prescriptions/pages/` with
  `Prescriptions_{list,form,detail,delete,report}` (same for patients)

Verdict: PASS. The agent exceeded the skill's checks (full API
create/read/update/delete + negative validation, not just `API ready`).

## F. Muse Code session

| Fact | Value |
|---|---|
| Date (UTC) | 2026-12-24 03:36:50–03:42:48 (~6m) |
| Exit | 0 (`MUSE_EXIT:0`) |
| Model | muse-spark-1.3 (per export events) |
| Workdir | `/tmp/jardal-1319/muse/` |
| Output | `/tmp/jardal-1319/muse/clinic-app/` (3 modules, targets `api, web`) |
| Transcript | `transcripts/muse-raw.txt` (final answer),
  `transcripts/muse-export.json` (1.5 MB redacted, 815 events, every tool
  call + result; one `JWT_SECRET` value redacted, see §C) |

Skill loading: native — `muse skills list` shows `jardal-builder` active
from `~/.agents/skills/jardal-builder/SKILL.md`; the session also listed
the project skill tree before invoking `jardal`.

Commands (30 bash chunks, 26 exit 0; jardal-relevant ones, in order):

- Recon: versions, `command -v jardal`, `jardal --version`,
  `ls -R .agents/skills/jardal-builder/`, `jardal --help`, `jardal types`
- Wrote `clinic-spec.json` in skill shorthand (`email:email`,
  `patient:ref=patients.name:required`,
  `status:string=scheduled|...:required:default=scheduled`), then
  `jardal validate clinic-spec.json`,
  `jardal new clinic-app --from clinic-spec.json --install`
- `jardal show`, then `jardal add module prescriptions
  'patient:ref=patients.name:required' ... --section clinic ...`,
  then `jardal show`, `jardal doctor` (clean)
- `npm --prefix web run build` (`✓ built`)
- `npm run dev` with `API ready` wait. The first boot hit
  `Error: Port 7011 is already in use` because the three sessions ran in
  parallel and a sibling held the port; the agent re-checked ports and
  re-ran, and the retry printed `API ready at http://localhost:4014`
  (observation O3, harness artifact, not a jardal defect). Intermediate
  non-zero exits are port probes (`ss|grep`, exit 7 when free) and a
  `timeout|grep|head` pipeline (exit 2 from early pipe close) — checks,
  not failures.

The agent left `clinic-spec.json` in the workdir (scratch, outside
`clinic-app/`); harmless.

Final answer (verbatim, `muse-raw.txt`): "Done —
[clinic-app](/tmp/jardal-1319/muse/clinic-app) has 3 modules: patients,
appointments (linked to patient + doctor), and prescriptions
(`patient:ref=patients.name:required`, medication, dosage, instructions,
date, doctor). All checks passed: `jardal doctor` clean, web build
succeeds, and `npm run dev` prints `API ready at http://localhost:4014`."

Wired-app proof (verifier-run, 2026-12-24):

- `jardal validate`: `Valid: clinic_app, 3 modules.`
- `jardal show`: `[clinic]` with `patients`, `appointments`,
  `prescriptions`, refs `patient:ref=patients.name:required`
- `scripts/smoke.js`: `Smoke test passed` (all six lists `ok`)
- `npm --prefix web run build`: `✓ built in 21.94s` (chunk warnings only);
  no `mobile/` dir (agent chose `api, web`, observation O4)
- Screens exist: `.../clinic/prescriptions/pages/` with all five screens

Verdict: PASS.

## G. Agents not drivable headless in this sandbox

### Gemini CLI 0.58.0 — no credentials here

`gemini -p "Say hello in one word." --yolo` refuses: "When using Gemini API,
you must specify the GEMINI_API_KEY environment variable." `~/.gemini` has no
`.env`, no `GEMINI_API_KEY`/`GOOGLE_*` in the environment, and
`google_accounts.json` shows `active: None` (only an old account id remains).
Interactive OAuth login needs a browser, so no headless session is possible
in this sandbox. This is an environment credential gap, not a skill or CLI
defect. Dated finding F2.

Host reproduction (any host with `GEMINI_API_KEY`):

```bash
REPO="$(pwd)"  # the checkout under test (run this block from the repo root)
export REPO
export GEMINI_API_KEY=...   # or complete `gemini` OAuth login once
rm -rf /tmp/jardal-1319-gemini && mkdir -p /tmp/jardal-1319-gemini
node bin/jardal.js skill install --project --dir /tmp/jardal-1319-gemini
cd /tmp/jardal-1319-gemini
gemini -p 'Use jardal-builder to create a clinic system with patients and appointments in ./clinic-app, then add a related prescriptions module linked to patients.' --yolo </dev/null > gemini-raw.txt 2>&1
node $REPO/bin/jardal.js validate /tmp/jardal-1319-gemini/clinic-app/jardal.json
node $REPO/scripts/smoke.js /tmp/jardal-1319-gemini/clinic-app
```

### Antigravity — IDE-only, no headless CLI

No `antigravity` binary exists on any PATH dir (full PATH inventory
2026-12-24; only `~/.gemini/antigravity*/antigravity-oauth-token` token files
remain). Antigravity is an IDE surface over the `.agents/skills` tree, so it
reads the same installed skill (`~/.agents/skills/jardal-builder/`, verified
byte-identical in §B) but cannot be driven non-interactively. Dated
finding F3.

Host reproduction: on a workstation with the Antigravity IDE, run
`node bin/jardal.js skill install` from this SHA, open an empty folder, and
prompt exactly: "Use jardal-builder to create a clinic system with patients
and appointments in ./clinic-app, then add a related prescriptions module
linked to patients." Then run the §C wired-app proof against the output.

## Findings

Dated defect findings: none. No skill, install, CLI, template, docs or
generator defect was encountered in any of the three headless sessions;
per constraints nothing was fixed because nothing broke. All three agents
completed the full skill flow (validate → new --install → add module →
show/doctor → web build → dev + API ready) with zero jardal errors.

Observations (2026-12-24, not defects):

- O1. Global `skill install` is partial when a skill root is unwritable:
  `~/.agents/skills/jardal-builder/` installed, then `EROFS` on
  `~/.claude/skills/` (read-only bind mount in this sandbox; manual
  `touch`/`mkdir` fail identically). The CLI correctly threw instead of
  claiming success. Project installs (`--project --dir`) succeed for both
  roots and are what the sessions used.
- O2. Codex rejected its own `rm -f` cleanup (`rm -f style commands are not
  permitted — use a safer approach`, Codex command policy) and retried with
  `unlink`. Jardal never saw the rejected command; final state clean.
- O3. Parallel sessions collide on dev ports: Muse's first `npm run dev`
  hit `Port 7011 is already in use` while a sibling session held it. The
  agent re-probed and re-ran successfully. A serial host run (§C commands
  one at a time) avoids this; it is a harness artifact, not a generator
  issue.
- O4. All three headless agents chose `targets ["api","web"]` (no mobile).
  Reasonable: the skill says to ask the user about "mobile or not", and
  headless agents cannot ask, so they took the minimal default. Mobile
  generation plus boot is already covered by #1310/#1311/#1318 on this
  SHA; no gap.
- O5. Claude Code read its own ticket-procedure file path (missing here)
  and noted "No ERP ticket was opened" in its final answer. Agent-harness
  behavior, unrelated to the jardal skill.
- O6. Web builds print chunk-size warnings but succeed (same as
  #1310/#1311/#1318).

Required closing evidence:

- Gemini CLI session (REQUIRED closing evidence, pending): host step in §G
  (needs `GEMINI_API_KEY` or OAuth); commit the transcript under
  `docs/verification/transcripts/`.
- Antigravity session (REQUIRED closing evidence, pending): host step in §G
  (IDE-only, no headless CLI); commit the transcript under
  `docs/verification/transcripts/`.

Recorded gaps (out of scope for this ticket):

- Manual UI checklist, Docker daemon run, macOS/Windows (sibling tickets).

## Checklist verdict

`jardal skill install`, then ask each supported agent to create an app and
add a related module, without further hints: PARTIAL (3 of 5 agents; Gemini
CLI and Antigravity pending host sessions).

- Claude Code: PASS (wired: validates, smoke passes, web builds, screens
  exist; transcript committed).
- Codex: PASS (same, plus full API CRUD + negative validation by the
  agent; transcript committed).
- Muse Code: PASS (same; transcript + redacted export committed).
- Gemini CLI: PENDING — host step in §G not run (no credentials in this
  sandbox).
- Antigravity: PENDING — host step in §G not run (IDE-only, no headless
  CLI).

The item stays PARTIAL until the §G host sessions run and their transcripts
are committed under `docs/verification/transcripts/`. Evidence for the three
completed sessions is reproducible from a clean checkout via the §C commands;
the only host-specific inputs are agent credentials (Codex `auth.json` copy,
Claude sign-in, Muse provider) documented above.
