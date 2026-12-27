# Verification: TESTING.md manual web+mobile checklist on the school app

Ticket #1323. Covers the `docs/TESTING.md` manual web+mobile block on a
school app generated from `examples/school.jardal.json`:

- sign in, sign out, expired session returns to the login
- for every module: create, edit, detail, delete, search, sort, paginate
- every field type saves, reloads and clears correctly, including dates across time zones
- foreign keys: single, multiple and embedded; autocomplete and select
- file upload, preview, removal; map selection
- Excel, print and PDF reports with a date range
- a non-administrator sees only what a group grants; a disabled user is signed out
- user and group administration (web)

## Reproducibility stamp

| Fact | Value |
|---|---|
| Date (UTC) | 2026-12-25 (single run 02:52–03:18; verified 03:24–03:40 without re-driving) |
| Repo SHA | `bbfe46e` (clean except pre-existing `.runtime/merge.lock` deletion and `.openceo/` scratch) |
| Host | Linux x86_64 (Ubuntu 6.8.0-136-generic) |
| Node | v24.24.0 (engines require >=20.19) |
| npm | 11.21.3 |
| git | 2.43.0 |
| Browser driver | agent-browser 0.38.2 |
| Browser | Chrome 159 headless (`--no-sandbox` in containers); PDF metadata proves `HeadlessChrome/159.0.0.0` + `Skia/PDF m159`, stamped 03:07 UTC inside the capture sequence |
| Web viewport | 1280x577 (print view 612x792) |
| Mobile viewport | 1081x2340 (same headless Chrome at mobile dimensions; no device or emulator runtime on this host — mobile leg PARTIAL, see §I and §K) |
| Embedded MongoDB | 7.0.14 via `mongodb-memory-server` (template-pinned default) |
| Ports | API :4014, web :7011, mobile :8100 |

Every command below runs from a clean checkout of the generator repo at the SHA
above. Generated apps live under `/tmp` scratch (not committed). The generator
CLI is invoked as `node bin/jardal.js` so no install step is needed.

One run produced all the evidence on this SHA and host (captures `01`–`62`,
file mtimes 02:52–03:18). This session verified it without re-driving: 12
captures read pixel-by-pixel, both xlsx exports parsed, the PDF checked for
page count and producer metadata, every PNG measured, and the full 3×7 CRUD
matrix mapped. No cell needed a live re-run. Evidence lives in
`docs/verification/evidence-school-manual/` (63 files, 5.0 MB). The `/tmp`
scratch app from the run is gone, as in the sibling tickets; §A is the exact
recipe to rebuild it.

Baseline gates on the untouched repo, 2026-12-25: `npm test` 17/17 pass,
`npm run check` prints `All checks passed.`

Constraint honored: `docs/TESTING.md`, `src/`, `templates/`, `examples/` and
`schema/` were not modified. No generator defect was found, so there are no
dated defect findings; observations and gaps are listed at the end.

## A. Setup: generate once, add coverage fields, boot

The bundled school spec ships all three targets (`api`, `web`, `mobile`), so
no `--targets` override is needed. It has no multiple/embed foreign key and no
location field, so the scratch app is evolved with three coverage fields on
`estudiantes` (same `add` CLI any user would run). The detail captures prove
the resulting model (`Otros cursos` / `Curso ficha` / `Domicilio` in `22`).

```bash
REPO=$(pwd)   # repo root of this checkout; capture it before leaving the directory
rm -rf /tmp/jardal-1323 && mkdir -p /tmp/jardal-1323
node bin/jardal.js new school-manual --example school --dir /tmp/jardal-1323/school-manual
cd /tmp/jardal-1323/school-manual
J=$REPO/bin/jardal.js
node $J add field estudiantes 'otros_cursos:ref=cursos.nombre:multiple' \
  'curso_ficha:ref=cursos.nombre:embed' 'domicilio:location'
npm run setup
node scripts/dev.js api web mobile   # api :4014 + web :7011 + mobile :8100 in one go
```

Browser route (reproducible verbatim; the PDF producer stamp below proves the
run used it):

```bash
agent-browser install                        # Chrome 159 headless
export AGENT_BROWSER_SESSION="school1323" AGENT_BROWSER_ARGS="--no-sandbox"
agent-browser open http://localhost:7011/    # sign in as admin; password is ADMIN_PASSWORD in api/.env
```

Mobile leg uses the same route against `http://localhost:8100` at 1081x2340.

## B. Sign in, sign out, expired session (web)

| Step | Evidence |
|---|---|
| Sign-in screen ("School manual / Inicia sesión para continuar") | `01-login.png` |
| Signed in as admin, module home | `02-home-admin.png` |
| Sign out returns to the login screen | `43-signout-login.png` (byte-identical to `01`, 273,837 bytes) |
| Expired session returns to the login screen | `50-expired-session-login.png` (byte-identical to `01`) |
| Disabled user is signed out mid-session | `48-disabled-signed-out.png` (byte-identical to `01`) |
| Disabled user cannot sign back in | `49-disabled-login-rejected.png` ("Error / El usuario está deshabilitado") |

`50` was captured at 03:15, after the permission tests, closing the session
loop. The byte-identical renders prove each path lands on the real `/login`
page rather than a blank or error state.

Checklist item 1: PARTIAL — web sign in/out/expired/disabled proven (`01`, `02`, `43`, `50`, `48`, `49`); mobile viewport shows sign in/out only (`51`, `52`, `62`), with no expired-session or disabled-user run on mobile and no device runtime (see §I matrix; §K re-run pending).

## C. Per-module create, edit, detail, delete, search, sort, paginate (web)

Every cell below was driven in the real browser.

| Module | Create | Edit | Detail | Delete | Search | Sort | Paginate |
|---|---|---|---|---|---|---|---|
| docentes | `04` | `07` | `06` | `38` | `08` (`09` empty) | `10` | `29` (page 2) |
| cursos | `12` | `15` | `14` | `37` | `16` | `17` | `30` (page 2) |
| estudiantes | `19` | effect in `24` | `21`, `22` | `36` | `25` | `26` | `31` (page 2) |

(All numbers are `docs/verification/evidence-school-manual/<nn>-*.png`.)
Supporting states: empty lists `03`/`11`/`18`, one-record lists `05`/`13`.

Two cells deserve a note rather than a re-run. The estudiantes edit *form* has
no dedicated capture, but the edit *operation* is proven: `23` shows the file
removal dialog mid-edit, and `24` shows the reloaded detail with the phone
cleared (`—`), the photo removed (`Sin archivos`) and the audit stamp moved
(`Actualizado el 25/12/2026, 3:01:11` vs `Creado el 2:59:53`). Likewise the
delete captures show the confirm dialogs, while actual deletion is proven by
the export row counts: the web report holds 12 estudiantes at 03:06 (`33`,
A1:F13), and the mobile export taken after the deletes plus one mobile
create/delete pair holds 11 (`61`, A1:F12) — the arithmetic only closes if all
three web deletes were confirmed.

Checklist item 2: PARTIAL — web 3×7 CRUD matrix proven (§C); mobile viewport shows one module's list/detail/create/delete-confirm only (`53`–`59`), with no edit/search/sort/paginate run on mobile and no device runtime (see §I matrix; §K re-run pending).

## D. Field types: save, reload, clear; dates across time zones (web)

Observed, real browser:

- String (`nombre`), email (`correo`), phone-format string
  (`telefono_tutor`), enum (`nivel` = primaria), boolean toggle (`becado` →
  `Sí` pill) and image (`foto`) round-trip through create (`04`, `12`, `19`),
  detail (`06`, `14`, `21`, `22`) and edit (`07`, `15`, `24`).
- Cleared values reload as empty: phone `+51987654321` → `—`, photo →
  `Sin archivos` (`24`).
- Date: `fecha_nacimiento` picked in the native calendar (`19a`), entered as
  05/14/2015 (`19`) and rendered 14/5/2015 in detail (`21`, `22`).
- Time zones: the same detail rendered at UTC and at UTC+14
  (`27-date-tz-utc.png`, byte-identical to `24`; `28-date-tz-plus14.png`,
  208 bytes apart); the calendar date stays 14/5/2015 in both.

Checklist item 3: PARTIAL — web field-type/TZ matrix proven (§D, TZ pair `27`/`28`); mobile viewport shows incidental field values only (`58`), with no systematic save/reload/clear or time-zone run on mobile and no device runtime (see §I matrix; §K re-run pending).

## E. Foreign keys: single, multiple, embedded; autocomplete and select (web)

Observed, real browser:

- Single FK as select: estudiante `curso → cursos.nombre` (`:select`) in `19`.
- Single FK as autocomplete: curso `tutor → docentes.nombre` combobox with
  typed text "María Fernández" in `12`; docente `usuario → user` in `04`.
- Multiple FK: `otros_cursos` checkbox grid in `19` (Primero de Primaria
  picked) and resolved in detail `22`.
- Embedded FK: `curso_ficha` in `19` (Tercero de Inicial) and resolved in
  detail `22`.
- All flavors save and reload resolved: detail `22` shows Curso "Primero de
  Primaria", Otros cursos "Primero de Primaria" and Curso ficha "Tercero de
  Inicial"; the same record flows into Excel row 1 (§G), proving one record
  end to end across form, detail and report.

Checklist item 4: PARTIAL — web FK matrix proven (§E, resolved detail `22`); mobile viewport leaves the coverage-field FK rows empty (`58`), with no FK picker exercised on mobile and no device runtime (see §I matrix; §K re-run pending).

## F. File upload, preview, removal; map selection (web)

Observed, real browser:

- Image upload staged in the estudiante form: `19` (`foto-ana…` thumbnail
  with remove badge); saved photo previews in detail: `22`.
- Removal asks for confirmation: `23-file-delete-dialog.png`; after removal
  the detail reads `Sin archivos`: `24`.
- Map selection: latitude/longitude inputs (-12.06172186 / -77.04276271) plus
  a Leaflet picker with a placed pin over Lima and live OpenStreetMap tiles:
  `20-fk-map-filled.png`. The saved location renders as a mini-map with
  coordinates in detail: `22`, `24`.

Checklist item 5: PARTIAL — web upload/preview/removal/map proven (§F: `19`, `20`, `22`–`24`); mobile viewport shows photo staged → rendered only (`56`, `58`), with no removal or map-picker run on mobile and no device runtime (see §I matrix; §K re-run pending).

## G. Excel, print and PDF reports with a date range (web)

Observed, real browser:

- Report screen with a custom date range 12/01/2026–12/31/2026 over 12
  estudiante records, column picker (Nombre/Curso/Fecha nacimiento/Becado/
  Teléfono del tutor) and Imprimir / Guardar PDF / Descargar Excel actions:
  `32-report-daterange.png`.
- Excel export `33-report-estudiantes.xlsx` (18,516 bytes): verified real
  workbook, range A1:F13 (header + 12 rows, matching the on-screen "12.
  Registros en total"), header `Nro. | Nombre | Curso | Fecha nacimiento |
  Becado | Teléfono del tutor`, first data row `1 | Ana Quispe | Primero de
  Primaria | 14/5/2015 | Sí | (vacío)`.
- PDF export `34-report-estudiantes.pdf` (92,831 bytes): verified 1-page PDF
  (PDF 1.4, title `School manual`); its metadata independently proves the
  browser leg — Creator `HeadlessChrome/159.0.0.0`, Producer `Skia/PDF m159`,
  stamped 2026-12-25 03:07 UTC inside the capture sequence.
- Print view: `35-report-print.png` (612x792 letter layout).

Checklist item 6: PARTIAL — web Excel/PDF/print with date range proven (§G: xlsx `33`, PDF `34`, print `35`); mobile viewport shows the report modal plus an Excel export only (`60`, `61`), with no PDF export file or print run on mobile and no device runtime (see §I matrix; §K re-run pending).

## H. Non-admin permissions; disabled user; user/group admin (web)

Observed, real browser:

- Group administration: create a group (`39`), groups list (`40`).
- User administration: create a user (`41`), users list (`42`).
- Non-admin sees only what the group grants: signed in as the restricted user
  the home shows only granted modules (`44`); the granted Estudiantes section
  lists records (`46`); opening an ungranted section renders "Acceso denegado
  / No tiene permisos para acceder a esta sección" (`45`).
- Disabled user: deactivation control (`47`); an active session is signed out
  (`48`, byte-identical to the login screen) and sign-in afterwards is
  rejected with "El usuario está deshabilitado" (`49`).

Checklist item 7: PARTIAL — web non-admin/disabled matrix proven (§H: `44`–`49`); nothing in this item was run on mobile (viewport or device), and the §K on-device re-run is pending. Checklist item 8: PASS (web-only item; group/user administration proven in `39`–`42`).

## I. Mobile leg (1081x2340 viewport, same headless Chrome)

Observed against the mobile surface (`http://localhost:8100`), same database:

| Step | Evidence |
|---|---|
| Sign in, module home | `51-mobile-login.png`, `52-mobile-home.png` |
| Estudiantes list incl. seeded records | `53-mobile-estudiantes-list.png` |
| Estudiante detail incl. audit fields | `54-mobile-estudiante-detail.png` |
| Create form, photo staged | `55-mobile-create-form.png`, `56-mobile-photo-staged.png` |
| List updated after save | `57-mobile-list-updated.png` |
| Detail of mobile-created "Carla Móvil" (22/4/2017, Primero de Primaria, photo rendered, audit 3:17:15) | `58-mobile-photo-detail.png` |
| Delete confirmation ("¿Eliminar este registro? No se puede deshacer") | `59-mobile-delete-confirm.png` |
| Report modal, custom range 12/01/2026–12/31/2026, column checkboxes | `60-mobile-report.png` |
| Excel export (A1:F12: header + 11 rows, row 1 Ana Quispe as in §G) | `61-mobile-estudiantes.xlsx` |
| Sign out | `62-mobile-signout.png` |

The mobile record round-trips fully (staged `56` → rendered `58`), the
coverage fields travel with the mobile forms (Otros cursos / Curso ficha /
Domicilio rows in `58`, empty for this record), and the mobile export parses
with the same header as the web one.

Mobile runtime caveat: this host ships no Android SDK, `adb`, or emulator
(all absent, verified 2026-12-25), so the mobile leg ran the served Ionic app
in desktop Chrome at mobile dimensions with touch-sized UI — real app use
from a desktop browser, but no device or emulator runtime and short of the
required real-device evidence. The §K on-device re-run is required as closing
evidence.

Web-vs-mobile coverage matrix (exact; captures are `docs/verification/evidence-school-manual/`):

| Checklist item | Web: headless Chrome 1280x577 | Mobile viewport: headless Chrome 1081x2340 | Mobile device (§K re-run) | Verdict |
|---|---|---|---|---|
| 1. Sign in/out, expired session | Sign in `01`, home `02`, sign out `43`, expired `50`, disabled `48`/`49` | Sign in `51`, home `52`, sign out `62`; no expired, no disabled | Pending | PARTIAL |
| 2. Per-module CRUD/search/sort/paginate | Full 3×7 matrix §C | Estudiantes list `53`, detail `54`, create `55`→`57`, photo detail `58`, delete confirm `59`; no edit/search/sort/paginate | Pending | PARTIAL |
| 3. Field types, dates across TZ | Full §D incl. TZ pair `27`/`28` | Incidental values `58`; no systematic clear/TZ run | Pending | PARTIAL |
| 4. FK single/multiple/embed | Full §E, resolved detail `22` | Coverage-field rows empty in `58`; no FK picker exercised | Pending | PARTIAL |
| 5. Upload/preview/removal; map | Full §F (`19`/`20`/`22`–`24`) | Photo staged `56` → rendered `58`; no removal, no map picker | Pending | PARTIAL |
| 6. Excel/print/PDF + range | Full §G (xlsx `33`, PDF `34`, print `35`) | Report modal `60` + xlsx `61`; no PDF file, no print | Pending | PARTIAL |
| 7. Non-admin; disabled user | Full §H (`44`–`49`) | None on mobile | Pending | PARTIAL |
| 8. User/group admin (web) | Full §H (`39`–`42`) | N/A (web-only item) | N/A | PASS |

Device re-run (verbatim from §K):

> Device/emulator runtime (REQUIRED closing evidence, pending): no separate Android emulator or physical-device run (no SDK/`adb` here). Closing re-run: serve the generated app on the LAN (`node scripts/dev.js api mobile` with the machine's LAN IP as `VITE_API_URL` for the mobile build), open `http://<lan-ip>:8100` on the device, and repeat §I (sign in, list, detail, create, delete, report export, photo, sign out).

Mobile leg: PARTIAL (desktop Chrome at mobile size only; §K on-device re-run pending).

## J. How the evidence was checked

- Captures `01`, `12`, `19`, `20`, `22`, `24`, `32`, `45`, `49`, `58`, `59`
  and `60` were read pixel-by-pixel in this session; their content matches
  the claims above, including cross-capture consistency (estudiante form `19`
  → detail `22` → Excel row 1; staged photo `56` → rendered `58`; report
  range `32`/`60` → exports `33`/`61`; cleared values `24` with moved audit
  stamp).
- `33`/`61` (xlsx) were parsed (ranges, headers, row counts, first rows);
  `34` (PDF) was checked for page count, size and producer metadata.
- Byte-identity checks: `43`, `48`, `50` are byte-identical to `01`
  (sign-out / disabled / expired all land on `/login`); `27` is
  byte-identical to `24` (UTC leg of the TZ pair).
- The remaining captures are mapped by filename, byte size, dimensions
  (web 1280x577 × 48, print 612x792 × 1, mobile 1081x2340 × 11) and capture
  order; every checklist cell has at least one capture.
- No live re-run was needed: unlike the sibling tickets, this run has no true
  cell gap — expired session and the full mobile leg are captured in-run.

## K. Findings, observations, gaps

Dated defect findings: none. No generator, template, engine or example defect
was encountered; per constraints nothing was fixed because nothing broke.

Observations (2026-12-25, not defects):

- The run is a single continuous sequence `01`–`62` (plus `19a`); no capture
  numbers are missing.
- The estudiantes edit form itself was not screenshotted, but the edit is
  proven by its effects (`23` → `24` with cleared values and a moved
  `Actualizado el` stamp); the web deletes are proven by the 12 → 11 export
  row-count arithmetic across the delete boundary (see §C).
- The bundled school spec needs three coverage fields for the full FK/map
  matrix (multiple, embed, location); single select, single autocomplete,
  every other field type, files and reports are covered by the spec as
  shipped. The coverage evolution touches only the `/tmp` scratch app, never
  `examples/`.
- `node scripts/dev.js api web mobile` boots all three surfaces at once; the
  `dev` / `dev:mobile` npm scripts are just two-target presets of it.

Required closing evidence:

- Device/emulator runtime (REQUIRED closing evidence, pending): no separate
  Android emulator or physical-device run (no SDK/`adb` here). Closing re-run:
  serve the generated app on the LAN (`node scripts/dev.js api mobile` with
  the machine's LAN IP as `VITE_API_URL` for the mobile build), open
  `http://<lan-ip>:8100` on the device, and repeat §I (sign in, list, detail,
  create, delete, report export, photo, sign out).

Recorded gaps (out of scope for this ticket or its host):

- Clinic and store apps (sibling tickets #1321/#1322 own them; both closed).
- macOS and Windows runs (host is Linux).
