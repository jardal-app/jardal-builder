# Verification: project evolution and Docker compose flow

Ticket #1318. Covers the `docs/TESTING.md` release checklist items:

- with custom edits, run `add`, `rename`, `move` and `remove`; the app still starts
- `set targets` adds mobile to an existing project
- `docker compose up --build` serves a working app (**partial**: C1-C4 green without a daemon; gated C5 `up --build` run pending)

## Reproducibility stamp

| Fact | Value |
|---|---|
| Date (UTC) | 2026-12-24 |
| Repo SHA | `14d7229` (clean except pre-existing `.runtime/merge.lock` deletion and `.openceo/` scratch) |
| Host | Linux x86_64 |
| Node | v24.24.0 (engines require >=20.19) |
| npm | 11.21.3 |
| git | 2.43.0 |
| Docker CLI | 28.3.3, Compose v2.40.3 (client only; no daemon in this sandbox) |
| Embedded MongoDB | 7.0.14 via `mongodb-memory-server` (template-pinned default) |
| Python | 3.x with PyYAML (compose YAML parse check) |

Every command below runs from a clean checkout of the generator repo at the SHA
above. Generated apps live under `/tmp/jardal-1318/` (scratch, not committed).
The generator CLI is invoked as `node bin/jardal.js` so no install step is needed.
Run every `bash` block below in the same shell, starting from the checkout
root: A1 captures that root as `$REPO` and later blocks reuse it, so no block
hardcodes a machine-specific path.

Baseline gates on the untouched repo, 2026-12-24: `npm test` 17/17 pass,
`npm run check` prints `All checks passed.`

Constraint honored: `docs/TESTING.md`, `src/`, `templates/`, `examples/` and
`schema/` were not modified. No defect was found, so there are no dated
defect findings; observations and gaps are listed at the end.

## A. Evolution with custom edits: app still starts

Vehicle: fresh app from the bundled clinic spec.

### A1. Generate

```bash
REPO=$(pwd)   # repo root of this checkout; capture it before leaving the directory
rm -rf /tmp/jardal-1318 && mkdir -p /tmp/jardal-1318
node bin/jardal.js new clinic-evo --example clinic --dir /tmp/jardal-1318/clinic-evo
```

Observed 2026-12-24: `✔ clinic_evo: 4 modules — 278 created`.

### A2. Apply real custom edits before evolving

Two edits in generated files (both referenced by live code, not comments alone).
Each edit carries a one-line `Custom clinic` marker comment so the A4
`grep -n 'Custom clinic'` check reproduces verbatim:

1. `api/modules/patients/domain/PatientsService.js`: insert immediately above
   `export async function searchPatients`, on its own lines, exactly:
   ```js
   // Custom clinic edit (merge marker): document-number normalization.
   export function normalizeDocumentNumber(value) {
     return String(value ?? '').trim().toUpperCase();
   }
   ```
   The marker is the `// Custom clinic ...` line; the exported helper below it
   keeps the edit referenced by live code.
2. `web/src/features/Private/care/patients/pages/Patients_list/index.jsx`:
   insert immediately after the `populate` block (before
   `function Patients_list()`), on its own lines, exactly:
   ```js
   // Custom clinic edit (merge marker): patients list hint.
   const LIST_HINT = 'Contact front desk to update records';
   ```
   and render it immediately below the page header with exactly
   `<p>{LIST_HINT}</p>` on its own line after the `<PageHeader ... />` line.
   The `// Custom clinic ...` line is the marker the A4 grep matches; the
   constant plus its render keep the edit referenced by live code.

Both files are regenerated whenever patient fields change, so every field-level
evolution below exercises the three-way merge.

### A3. Run add, rename, move, remove

```bash
: "${REPO:?Run A1 first in this same shell so REPO points at the generator checkout.}"
cd /tmp/jardal-1318/clinic-evo
J=$REPO/bin/jardal.js  # path to this checkout
node $J add field patients 'blood_type:string=A|B|AB|O'
node $J rename field patients phone mobile_phone
node $J move module invoices --section care --position 1
node $J add module wards 'name:string:required' 'floor:number:min=0' --section care
node $J remove field patients allergies
node $J remove module wards
```

Observed 2026-12-24, all exit 0 with no conflicts:

| Step | Result |
|---|---|
| add field | `10 updated, 2 merged` (both custom files merged) |
| rename field | `11 updated, 2 merged` + stored-data note |
| move module | `16 created, 8 updated, 16 deleted, 2 kept` (invoices billing -> care) |
| add module | `22 created, 8 updated, 2 kept` (wards, 5 modules) |
| remove field | `10 updated, 2 merged` |
| remove module | `8 updated, 22 deleted, 2 kept` (wards gone, back to 4 modules) |

`jardal show` confirms the final model: `invoices` first under `[care]`,
`patients` carries `mobile_phone` and `blood_type` without `allergies`,
`[billing]` is empty, `wards` is gone.

### A4. Custom edits survived

```bash
grep -n 'Custom clinic' api/modules/patients/domain/PatientsService.js \
  web/src/features/Private/care/patients/pages/Patients_list/index.jsx
find . -name '*.jardal-new'   # expect no output
```

Observed 2026-12-24: both markers present; zero `.jardal-new` files.
The merged service file keeps `normalizeDocumentNumber()` above the regenerated
`searchPatients()` map, which correctly lists `mobile_phone`.

### A5. The evolved app still starts

```bash
: "${REPO:?Run A1 first in this same shell so REPO points at the generator checkout.}"
cd /tmp/jardal-1318/clinic-evo
npm run setup
node $REPO/scripts/smoke.js /tmp/jardal-1318/clinic-evo
npm --prefix web run build
npm --prefix mobile run build
```

Observed 2026-12-24: `Smoke test passed` (`user/group/permission` plus
`invoices/patients/doctors/appointments` list `ok`); web and mobile builds both
`✓ built` (chunk-size warnings only, same as prior tickets).

Checklist item 1: PASS.

## B. `set targets` adds mobile to an existing project

Vehicle: fresh app from the bundled store spec, which ships `targets`
`["api", "web"]` (no `mobile/` directory by design).

```bash
: "${REPO:?Run A1 first in this same shell so REPO points at the generator checkout.}"
cd "$REPO"
node bin/jardal.js new store-plus --example store --dir /tmp/jardal-1318/store-plus
cd /tmp/jardal-1318/store-plus
J=$REPO/bin/jardal.js
test ! -d mobile && echo 'CONFIRMED: no mobile dir'
node $J set targets api,web,mobile
npm run setup
node $J doctor
npm --prefix mobile run build
node $REPO/scripts/smoke.js /tmp/jardal-1318/store-plus
```

Observed 2026-12-24:

- `set targets` reports `✔ store_plus: 4 modules — 62 created`, exit 0.
- `mobile/` appears with `package.json`, `ionic.config.json`, `src/`, etc.;
  `jardal show` reports `api, web, mobile`.
- `jardal doctor` is all green (node, git, npm, spec, state, in sync,
  conflicts, api/.env, api/web/mobile dependencies).
- Mobile `✓ built`; `Smoke test passed` (all store modules list `ok`).

Checklist item 2: PASS.

## C. Docker compose flow

### What this sandbox can and cannot do

The sandbox ships the Docker CLI but no daemon
(`docker ps` answers `Cannot connect to the Docker daemon`, socket absent),
so `docker compose up --build` itself cannot run here. Everything below that is
runnable without a daemon was executed 2026-12-24 (C1-C4). It supports, but does
not replace, the real `up --build` run, whose host steps are in C5.

### C1. Compose file is valid and fail-closed

```bash
cd /tmp/jardal-1318/clinic-evo   # the evolved app: compose survived 6 regenerations
docker compose config            # without secrets: must refuse
JWT_SECRET=dummy-for-validation ADMIN_PASSWORD=dummy-for-validation docker compose config | head -8
```

Observed 2026-12-24: without secrets compose refuses with
`required variable JWT_SECRET is missing a value: set JWT_SECRET`; with dummy
values it renders all three services (`api`, `mongo`, `web`), both volumes
(`mongo-data`, `uploads`), ports `4014:4014` and `7011:80`, and the
`DATABASE_NAME: clinic_evo` environment.

A PyYAML parse of both apps' `docker-compose.yml` plus structural assertions
(services, volumes, `api` build context `./api`, `depends_on mongo`,
web port `7011:80`) passes for clinic-evo and store-plus.

### C2. Build contexts are complete

```bash
for f in api/Dockerfile api/package.json api/index.js web/Dockerfile \
         web/nginx.conf web/package.json web/vite.config.js; do
  test -f $f && echo "OK $f" || echo "MISSING $f"
done
```

Observed 2026-12-24: all seven files present. `web/nginx.conf` serves the SPA
with `try_files $uri $uri/ /index.html`.

### C3. Every compose env var is honored by generated code

Traced 2026-12-24 in the generated app:

| Compose variable | Consumed in |
|---|---|
| `NODE_ENV=production` | `api/config.js` (`production` flag) |
| `PORT` | `api/config.js` |
| `MONGODB_URI`, `DATABASE_NAME` | `api/utils/database.js` (`mongoose.connect`) |
| `JWT_SECRET` | `api/config.js` (throws in production when missing) |
| `ADMIN_PASSWORD` | `api/utils/bootstrap.js` (admin bootstrap) |
| `CORS_ORIGINS` | `api/config.js` |
| `PUBLIC_URL` | `api/storage/local.js` (file links) |
| `TRUST_PROXY` | `api/index.js` |
| `COOKIE_SECURE`, `COOKIE_SAMESITE` | `api/modules/user/application/UserController.js` |
| `VITE_API_URL` (web build arg) | `web/src/api/index.jsx` (`baseURL`, default `http://localhost:4014`) |

### C4. Production boot path works (daemonless proxy)

Negative test — production must refuse to boot without a database URI:

```bash
cd /tmp/jardal-1318/clinic-evo/api
NODE_ENV=production JWT_SECRET=dummy-for-negative-test node index.js
```

Observed 2026-12-24: throws `MONGODB_URI is required in production`.

Positive test — boot `api/index.js` with the exact production env contract from
`docker-compose.yml` (`NODE_ENV=production`, `MONGODB_URI` pointing at a real
MongoDB 7.0.14 server, `DATABASE_NAME=clinic_evo`, `JWT_SECRET`, `JWT_TIME=8h`,
`ADMIN_PASSWORD`, `CORS_ORIGINS`, `PUBLIC_URL`, `COOKIE_SAMESITE=Lax`,
`COOKIE_SECURE=false`) on port 4024 via a throwaway probe script
(`/tmp/jardal-1318-prod-proxy.mjs`, kept out of the repo).

Observed 2026-12-24: `MongoDB connected`, admin bootstrapped,
`health: 200`, `login: 200` with session cookie, `patients/list: 200`
(`PROD PROXY PASSED`).

Web image build path — the Dockerfile runs `npm run build` with
`ARG VITE_API_URL`; verified the arg reaches the bundle:

```bash
cd /tmp/jardal-1318/clinic-evo/web
VITE_API_URL=https://api.example.invalid npm run build
grep -rl 'https://api.example.invalid' dist/
```

Observed 2026-12-24: `✓ built`, the marker URL is baked into
`dist/assets/*.js`.

### C5. Host steps: the real `docker compose up --build` (not run here)

On any host with a Docker daemon, from the generated app directory. Export the
secrets: every `docker compose` command, including `logs` and `down`, refuses to
run without them.

```bash
cd /tmp/jardal-1318/clinic-evo   # or any freshly generated app
export JWT_SECRET=$(openssl rand -hex 48) ADMIN_PASSWORD=choose-a-strong-one
docker compose up -d --build
curl -s --retry 30 --retry-delay 2 --retry-all-errors \
  http://localhost:4014/health                # expect {"status":"ok"}
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:7011/  # expect 200
docker compose logs api | grep 'API ready'
```

Then sign in at `http://localhost:7011` as `admin` with the chosen
`ADMIN_PASSWORD` and walk one module (create, edit, delete). Tear down
afterwards:

```bash
docker compose down -v   # removes the scratch volumes
```

The C5 daemon run is the gating evidence required to close this item (§16.4):
record here the run date, repo SHA and the observed output of the commands and
the module walk above. The item stays PARTIAL until then.

Checklist item 3: PARTIAL — C1-C4 (compose validity, build contexts, env-var
trace, daemonless production-boot proxy) are green, but the gated
`docker compose up --build` run in C5 has never been executed, so nothing
shows that the images build or that the containers serve a working app.

## Findings, observations, gaps

Dated defect findings: none. No generator, template, compose-file or engine
defect was encountered; per constraints nothing was fixed because nothing
broke.

Observations (2026-12-24, not defects):

- `docker-compose.yml` carries no `mobile` service. By design: the mobile
  target ships no Dockerfile and runs via `npm run dev:mobile`; the README
  deploy section documents mongo + api + web only.
- Moving the last module out of a section leaves the empty section in
  `jardal.json` (`[billing]` with no modules). Harmless; `remove section
  billing` would drop it.
- Web and mobile builds print chunk-size warnings but succeed (same as #1310).

Partial checklist items:

- Item 3, `docker compose up --build` against a real daemon: PARTIAL (C1-C4
green); the gated C5 daemon run is the required closing evidence.

Recorded gaps (out of scope for this ticket):

- macOS and Windows runs (host is Linux).
- Manual UI checklist and skill-with-real-agents sessions (sibling tickets).
- The school example was not re-driven here: generation plus boot of all three
  examples was already verified by #1310/#1311 on this same SHA.
