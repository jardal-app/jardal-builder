# Verification: TESTING.md manual web+mobile checklist on the clinic app

Ticket #1321. Covers the `docs/TESTING.md` manual web+mobile block on a
clinic app generated from `examples/clinic.jardal.json`:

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
| Date (UTC) | 2026-12-25 (run A 00:29–01:29, run B 01:50–01:56) |
| Repo SHA | `d065b0d` (clean except pre-existing `.runtime/merge.lock` deletion and `.openceo/` scratch) |
| Host | Linux x86_64 (Ubuntu 6.8.0-136-generic) |
| Node | v24.24.0 (engines require >=20.19) |
| npm | 11.21.3 |
| git | 2.43.0 |
| Browser driver | agent-browser 0.38.2 |
| Browser | Chrome 159 headless (`--no-sandbox` in containers); run A proves `HeadlessChrome/159.0.0.0` via PDF metadata, run B used freshly installed `159.0.8154.112` |
| Web viewport | 1280x577 |
| Mobile viewport | 1081x2340 (same headless Chrome at mobile dimensions; no device or emulator runtime on this host — mobile leg PARTIAL, see §I and §K) |
| Embedded MongoDB | 7.0.14 via `mongodb-memory-server` (template-pinned default; 80.8 MB first-boot download) |
| Ports | API :4014, web :7011, mobile :8100 |

Every command below runs from a clean checkout of the generator repo at the SHA
above. Generated apps live under `/tmp/jardal-1321/` (scratch, not committed).
The generator CLI is invoked as `node bin/jardal.js` so no install step is needed.

Two runs produced the evidence, both on this SHA and host: run A drove the
bulk of the checklist (captures `01`–`73`); run B closed the five remaining
CRUD cells (captures `74`–`78`) after the `/tmp` scratch from run A was gone,
then re-verified the full matrix. Evidence lives in
`docs/verification/evidence-clinic-manual/` (76 files, 4.4 MB).

Baseline gates on the untouched repo, 2026-12-25: `npm test` 17/17 pass,
`npm run check` prints `All checks passed.`

Constraint honored: `docs/TESTING.md`, `src/`, `templates/`, `examples/` and
`schema/` were not modified. No generator defect was found, so there are no
dated defect findings; observations and gaps are listed at the end.

## A. Setup: generate once, add coverage fields, boot

The bundled clinic spec has no multiple/embed foreign key and no location
field, so the scratch app is evolved with four coverage fields on `patients`
(single `add` command, same CLI any user would run). `jardal show` after the
evolution lists exactly the model the detail captures prove
(`Doctors`/`Primary`/`Referred`/`Home` in `53`).

```bash
REPO=$(pwd)   # repo root of this checkout; capture it before leaving the directory
rm -rf /tmp/jardal-1321 && mkdir -p /tmp/jardal-1321
node bin/jardal.js new clinic-manual --example clinic --dir /tmp/jardal-1321/clinic-manual
cd /tmp/jardal-1321/clinic-manual
J=$REPO/bin/jardal.js
node $J add field patients 'doctors:ref=doctors.name:multiple' \
  'primary:ref=doctors.name:autocomplete' 'referred:ref=doctors.name:embed' 'home:location'
npm run setup
npm run dev            # api :4014 + web :7011 (run B log: Vite 7.3.8, MongoDB connected, API ready)
npm run dev:mobile     # api :4014 + mobile :8100 (for the mobile leg)
```

Browser route (run B, reproducible verbatim; run A used the same driver at the
same major version):

```bash
agent-browser install                        # Chrome 159.0.8154.112; system Chrome is a broken symlink here
export AGENT_BROWSER_SESSION="gap1321" AGENT_BROWSER_ARGS="--no-sandbox"
agent-browser open http://localhost:7011/    # sign in as admin; password is ADMIN_PASSWORD in api/.env
```

Mobile leg uses the same route against `http://localhost:8100` at 1081x2340.

## B. Sign in, sign out, expired session (web)

Observed run A, real browser at 1280x577:

| Step | Evidence |
|---|---|
| Sign-in screen ("Clinic manual / Sign in to continue") | `01-login.png` |
| Signed in as admin, module home | `02-home-admin.png` |
| Sign out returns to the login screen | `51-signout-login.png` |
| Expired session returns to the login screen | `56-expired-session-login.png` |
| Disabled user is signed out mid-session | `49-disabled-signed-out.png` |
| Disabled user cannot sign back in | `50-disabled-login-rejected.png` |

Checklist item 1: PARTIAL — web sign in/out/expired/disabled proven (`01`, `02`, `51`, `56`, `49`, `50`); mobile viewport shows sign in/out only (`61`, `62`, `69`), with no expired-session or disabled-user run on mobile and no device runtime (see §I matrix; §K re-run pending).

## C. Per-module create, edit, detail, delete, search, sort, paginate (web)

Every cell below was driven in the real browser; run B entries (`74`–`78`)
additionally verified the saved value re-rendered in the list afterwards
(doctor license `LIC-GAP-2`, appointment status `done`, invoice total `150`
paid `Yes`, empty list after each delete).

| Module | Create | Edit | Detail | Delete | Search | Sort | Paginate |
|---|---|---|---|---|---|---|---|
| patients | `04` | `07`, `10` | `06`, `08`, `11`, `40`, `53` | `15` | `35`, `39` (no match) | `13` (desc) | `14` (page 2) |
| doctors | `16` | `74` (run B) | `18` | `58` | `36` | `57` | `19` (page 2) |
| appointments | `20` | `75` (run B) | `22` | `76` (run B) | `37` | `59` | `23` (page 2) |
| invoices | `24` | `77` (run B) | `26` | `78` (run B) | `38` | `60` | `31` (page 2) |

(All numbers are `docs/verification/evidence-clinic-manual/<nn>-*.png`.)
Supporting states: empty list `03`, one-record list `05`, delete
confirmations `15`/`58`/`76`/`78`, per-module search screens `35`–`38`.

Checklist item 2: PARTIAL — web 4×7 CRUD matrix proven (§C); mobile viewport shows one module's list/detail/create/delete-confirm only (`63`–`67`, `70`), with no edit/search/sort/paginate run on mobile and no device runtime (see §I matrix; §K re-run pending).

## D. Field types: save, reload, clear; dates across time zones (web)

Observed run A, real browser:

- String/phone/email/text/number/boolean/enum round-trip through create
  (`04`, `16`, `20`, `24`), detail (`06`, `18`, `22`, `26`) and edit
  (`07`, `10`, `74`, `75`, `77` — run B verified edited values in the list).
- Cleared values reload as empty: `40-patient-detail-cleared.png`.
- Date widgets: native picker open `09`, birth date set in the form `10` and
  rendered in detail `11`; datetime prefill plus date/time spinbuttons in
  appointment create `20`; invoice `issued_on` defaults to today `24`.
- Time zones: the same record rendered at UTC and at UTC+14
  (`54-date-tz-utc.png`, `55-date-tz-plus14.png`); calendar dates stay on the
  same day in both.
- Autoincrement: run B invoice create shows `Number` auto-filled with `1`
  (`77` shows it read back as `1` after edit).

Checklist item 3: PARTIAL — web field-type/TZ matrix proven (§D, TZ pair `54`/`55`); mobile viewport shows incidental field values only, with no systematic save/reload/clear or time-zone run on mobile and no device runtime (see §I matrix; §K re-run pending).

## E. Foreign keys: single, multiple, embedded; autocomplete and select (web)

Observed run A on the evolved scratch app (see §A), real browser:

- Single FK as select: doctor `account → user` in `16`, appointment
  `patient`/`doctor` in `20`, invoice `patient` in `24`.
- Single FK as autocomplete: patient `primary → doctors.name` in `52`.
- Multiple FK: patient `doctors → doctors.name` (`multiple`) in `52`.
- Embedded FK: patient `referred → doctors.name` (`embed`) in `52`.
- All three flavors plus the single-select FKs save and reload in one detail
  view: `53-detail-fk-map.png` shows Doctors, Primary and Referred all
  resolving to "Dr Searcher".
- Run B re-proved single-select FK pickers verbatim: patient `Gap Patient` and
  doctor `Gap Doctor` options rendered and selected in appointment create
  (path to `75`) and invoice create (path to `77`).

Checklist item 4: PARTIAL — web FK matrix proven (§E, resolved detail `53`); mobile viewport resolves Doctors/Primary labels only (`64`, `70`), with no systematic select/autocomplete/multiple/embed run on mobile and no device runtime (see §I matrix; §K re-run pending).

## F. File upload, preview, removal; map selection (web)

Observed run A, real browser:

- Image upload staged in the form: `28-photo-staged.png`; saved photo
  previews in patient detail: `29-patient-detail-photo.png`.
- Multi-file upload on invoice create: `24-invoice-create-upload.png`;
  attachments listed in invoice detail: `26-invoice-detail-file.png`.
- Removal asks for confirmation: `30-file-delete-dialog.png`.
- Map selection: latitude/longitude inputs plus a Leaflet picker with a placed
  pin (`52-fk-map-filled.png`, lat `-0.5053654`); detail renders the saved
  point as a mini-map (`53-detail-fk-map.png`). Run B re-confirmed the
  Leaflet picker renders on a fresh checkout (patient create form).

Checklist item 5: PARTIAL — web upload/preview/removal/map proven (§F); mobile viewport shows photo staged → rendered only (`72`, `73`), with no removal or map-picker run on mobile and no device runtime (see §I matrix; §K re-run pending).

## G. Excel, print and PDF reports with a date range (web)

Observed run A, real browser:

- Report screen with a custom date range 12/01/2026–12/31/2026 over 12
  patient records, column picker, and Print / Save PDF / Download Excel
  actions: `32-report-daterange.png`.
- Excel export `33-report-patients.xlsx`: verified real workbook, range
  A1:F13 (header + 12 rows, matching the on-screen "Total records: 12"),
  header `No. | Name | Document number | Birth date | Phone | Email`, first
  data row `Ana Torres`.
- PDF export `34-report-patients.pdf`: verified 1-page PDF (84,651 bytes,
  PDF 1.4, title `Clinic manual`); its metadata independently proves the
  browser leg — Creator `HeadlessChrome/159.0.0.0`, stamped
  2026-12-25 00:55 UTC, matching the capture sequence.
- Print view: `41-report-print.png`.

Checklist item 6: PARTIAL — web Excel/PDF/print with date range proven (§G: xlsx `33`, PDF `34`, print `41`); mobile viewport shows the report screen plus an Excel export only (`68`, `71`), with no PDF export file or print run on mobile and no device runtime (see §I matrix; §K re-run pending).

## H. Non-admin permissions; disabled user; user/group admin (web)

Observed run A, real browser:

- Group administration: create the `nurses` group (`42`), groups list (`43`).
- User administration: create user `nurse1` (`44`), users list (`45`).
- Non-admin sees only what the group grants: signed in as Nurse One the home
  shows only the Patients card (`46`); opening an ungranted module renders
  access denied (`47`).
- Disabled user: deactivation control (`48`); an active session is signed out
  (`49`) and sign-in afterwards is rejected (`50`).

Checklist item 7: PARTIAL — web non-admin/disabled matrix proven (§H: `46`, `47`, `48`–`50`); nothing in this item was run on mobile (viewport or device), and the §K on-device re-run is pending. Checklist item 8: PASS (web-only item; group/user administration proven in `42`–`45`).

## I. Mobile leg (1081x2340 viewport, same headless Chrome)

Observed run A against `npm run dev:mobile` (`http://localhost:8100`):

| Step | Evidence |
|---|---|
| Sign in, module home | `61-mobile-login.png`, `62-mobile-home.png` |
| Patients list with records | `63-mobile-patients-list.png` (Ana Searchable, Bruno Filterable, Carla Mapped) |
| Patient detail incl. FK labels | `64-mobile-patient-detail.png`, `70-mobile-carla-map.png` (Doctors/Primary resolve) |
| Create form, list updated after save | `65-mobile-create-form.png`, `66-mobile-list-updated.png` |
| Delete confirmation | `67-mobile-delete-confirm.png` |
| Invoices report (time range, columns, PDF/EXCEL) | `68-mobile-report.png` |
| Excel export (A1:F4: header + 3 rows) | `71-mobile-patients.xlsx` |
| Photo staged, then rendered in detail | `72-mobile-photo-staged.png`, `73-mobile-photo-detail.png` |
| Sign out | `69-mobile-signout.png` |

Mobile runtime caveat: this host ships no Android SDK, `adb`, or emulator
(all absent, verified 2026-12-25), so the mobile leg ran the served Ionic app
in desktop Chrome at mobile dimensions with touch-sized UI — real app use
from a desktop browser, but no device or emulator runtime and short of the
required real-device evidence. The §K on-device re-run is required as closing
evidence.

Web-vs-mobile coverage matrix (exact; captures are `docs/verification/evidence-clinic-manual/`):

| Checklist item | Web: headless Chrome 1280x577 | Mobile viewport: headless Chrome 1081x2340 | Mobile device (§K re-run) | Verdict |
|---|---|---|---|---|
| 1. Sign in/out, expired session | Sign in `01`, home `02`, sign out `51`, expired `56`, disabled `49`/`50` | Sign in `61`, home `62`, sign out `69`; no expired, no disabled | Pending | PARTIAL |
| 2. Per-module CRUD/search/sort/paginate | Full 4×7 matrix §C | Patients list `63`, detail `64`/`70`, create `65`→`66`, delete confirm `67`; no edit/search/sort/paginate | Pending | PARTIAL |
| 3. Field types, dates across TZ | Full §D incl. TZ pair `54`/`55` | Incidental values in list/detail/create; no systematic clear/TZ run | Pending | PARTIAL |
| 4. FK single/multiple/embed | Full §E, resolved detail `53` | Doctors/Primary resolve `64`/`70`; no systematic picker matrix | Pending | PARTIAL |
| 5. Upload/preview/removal; map | Full §F (`28`/`29`/`30`/`52`/`53`) | Photo staged `72` → rendered `73`; no removal, no map picker | Pending | PARTIAL |
| 6. Excel/print/PDF + range | Full §G (xlsx `33`, PDF `34`, print `41`) | Report `68` + xlsx `71`; no PDF file, no print | Pending | PARTIAL |
| 7. Non-admin; disabled user | Full §H (`46`/`47`/`48`–`50`) | None on mobile | Pending | PARTIAL |
| 8. User/group admin (web) | Full §H (`42`–`45`) | N/A (web-only item) | N/A | PASS |

Device re-run (verbatim from §K):

> Device/emulator runtime (REQUIRED closing evidence, pending): no separate Android emulator or physical-device run (no SDK/`adb` here). Closing re-run: serve the generated app on the LAN (`npm run dev:mobile` with the machine's LAN IP as `VITE_API_URL` for the mobile build), open `http://<lan-ip>:8100` on the device, and repeat §I (sign in, list, detail, create, delete, report export, photo, sign out).

Mobile leg: PARTIAL (desktop Chrome at mobile size only; §K on-device re-run pending).

## J. How the evidence was checked

- Captures `01`, `32`, `46`, `52`, `53`, `63`, `68`, `70` and `77` were read
  pixel-by-pixel in this session; their content matches the claims above.
- `33`/`71` (xlsx) were parsed (ranges, headers, row counts); `34` (PDF) was
  checked for page count, size and producer metadata.
- The remaining captures are mapped by filename, byte size, dimensions
  (web 1280x577, mobile 1081x2340) and capture order; every checklist cell has
  at least one capture, and run B re-drove five cells live to close the gaps.
- Run B additionally re-verified on a fresh checkout at this SHA: generation,
  the coverage-field evolution, `npm run setup`, api+web boot, sign-in, and
  the five `74`–`78` operations end to end.

## K. Findings, observations, gaps

Dated defect findings: none. No generator, template, engine or example defect
was encountered; per constraints nothing was fixed because nothing broke.

Observations (2026-12-25, not defects):

- Capture numbers `12` and `27` are absent from the sequence (retaken or
  skipped during run A); every operation they could have covered is covered
  by a neighboring capture, and run B closed the only true cell gaps.
- `/usr/bin/google-chrome{,-stable}` are broken symlinks on this host; the
  reproducible browser route is `agent-browser install` (Chrome 159).
- Headless Chrome needs `--no-sandbox` in this container
  (`AGENT_BROWSER_ARGS="--no-sandbox"`); without it the browser exits before
  providing a DevTools URL.
- FK/enum widgets are custom comboboxes: automation must click the option,
  `select` against the combobox does not set the value (run B hit
  "Specialty is required" until switching to click-the-option).
- The `doctors:ref=...:multiple` widget on patient create renders below the
  fold at 1280x577; run A set it (detail `53` proves the saved value).

Required closing evidence:

- Device/emulator runtime (REQUIRED closing evidence, pending): no separate
  Android emulator or physical-device run (no SDK/`adb` here). Closing re-run:
  serve the generated app on the LAN (`npm run dev:mobile` with the machine's
  LAN IP as `VITE_API_URL` for the mobile build), open
  `http://<lan-ip>:8100` on the device, and repeat §I (sign in, list, detail,
  create, delete, report export, photo, sign out).

Recorded gaps (out of scope for this ticket or its host):

- Store and school apps (sibling tickets own them).
- macOS and Windows runs (host is Linux).

