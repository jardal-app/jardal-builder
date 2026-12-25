# Verification: TESTING.md manual web+mobile checklist on the store app

Ticket #1322. Covers the `docs/TESTING.md` manual web+mobile block on a
store app generated from `examples/store.jardal.json`:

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
| Date (UTC) | 2026-12-25 (run A 02:04–02:28, run B 02:36–02:46) |
| Repo SHA | `431959c` (clean except pre-existing `.runtime/merge.lock` deletion and `.openceo/` scratch) |
| Host | Linux x86_64 (Ubuntu 6.8.0-136-generic) |
| Node | v24.24.0 (engines require >=20.19) |
| npm | 11.21.3 |
| git | 2.43.0 |
| Browser driver | agent-browser 0.38.2 |
| Browser | Chrome 159 headless (`--no-sandbox` in containers); run A proves `Skia/PDF m159` via PDF metadata, run B used freshly installed `159.0.8154.112` |
| Web viewport | 1280x577 |
| Mobile viewport | 1081x2340 (same headless Chrome, mobile dimensions; no separate device/emulator runtime on this host — see §Gaps) |
| Embedded MongoDB | 7.0.14 via `mongodb-memory-server` (template-pinned default; 80.8 MB first-boot download) |
| Ports | API :4014, web :7011, mobile :8100 |

Every command below runs from a clean checkout of the generator repo at the SHA
above. Generated apps live under `/tmp/jardal-1322/` (scratch, not committed).
The generator CLI is invoked as `node bin/jardal.js` so no install step is needed.

Two runs produced the evidence, both on this SHA and host: run A drove the
whole web leg (captures `01`–`64`); run B closed the two remaining gaps after
the `/tmp` scratch from run A was gone — the expired-session cell and the full
mobile leg (captures `65`–`76`). Evidence lives in
`docs/verification/evidence-store-manual/` (73 files, 5.5 MB). The bundled
store spec already covers every FK flavor (`category` select, `customer`
single, `items` multiple+embed) and a `location` field, so no coverage-field
evolution was needed.

Baseline gates on the untouched repo, 2026-12-25: `npm test` 17/17 pass,
`npm run check` prints `All checks passed.`

Constraint honored: `docs/TESTING.md`, `src/`, `templates/`, `examples/` and
`schema/` were not modified. No generator defect was found, so there are no
dated defect findings; observations and gaps are listed at the end.

## A. Setup: generate once with mobile, boot all three

The bundled store spec ships `targets: ["api","web"]`, so run B passed the
`--targets` CLI override (the supported route per #1310, not an example edit)
to add mobile. Run A used the equivalent default-targets app titled
"Store manual".

```bash
rm -rf /tmp/jardal-1322 && mkdir -p /tmp/jardal-1322
node bin/jardal.js new store-manual --example store --dir /tmp/jardal-1322/store-manual --targets api,web,mobile
cd /tmp/jardal-1322/store-manual
npm run setup
node scripts/dev.js api web mobile   # api :4014 + web :7011 + mobile :8100 in one go
```

Observed run B: `✔ store_manual: 4 modules — 278 created`; setup exit 0;
boot log shows Vite 7.3.8 on both front ends, `MongoDB connected` and
`API ready at http://localhost:4014`; `/health` 200 `{"status":"ok"}`.

Browser route (run B, reproducible verbatim; run A used the same driver at the
same version):

```bash
agent-browser install                        # Chrome 159.0.8154.112
export AGENT_BROWSER_SESSION="gap1322" AGENT_BROWSER_ARGS="--no-sandbox"
agent-browser open http://localhost:7011/    # sign in as admin; password is ADMIN_PASSWORD in api/.env
```

Mobile leg uses the same route against `http://localhost:8100` at 1081x2340.

## B. Sign in, sign out, expired session (web)

| Step | Evidence |
|---|---|
| Sign-in screen ("Store manual / Sign in to continue") | `01-login.png` (run A) |
| Signed in as admin, module home | `02-home-admin.png` (run A) |
| Sign out returns to the login screen | `59-signout-login.png` (run A) |
| Expired session returns to the login screen | `65-expired-session-login.png` (run B) |
| Disabled user is signed out mid-session | `57-disabled-signed-out.png` (run A) |
| Disabled user cannot sign back in | `58-disabled-login-rejected.png` (run A) |

Run B expired-session repro (real browser at 1280x577): signed in as admin,
then minted a JWT with the scratch app's real `JWT_SECRET` and `exp` 60 s in
the past, injected it as the `heaven` session cookie
(`cookies set heaven 'AAAAAAA<token>BBBBBBB' --url http://localhost:7011/`)
and reloaded. The app called `POST /user/refreshToken`, the API answered 401
(supplementary check: the same cookie over curl returns 401
`{"message":"Sign in to continue"}`), the client ran `logout()` and the page
landed on `/login`. Capture `65` shows the login screen (byte-identical render
to `01`, 271,785 bytes) and `localStorage.user` read back `null`, proving the
full 401 → logout → login path rather than a cleared cookie.

Checklist item 1: PASS.

## C. Per-module create, edit, detail, delete, search, sort, paginate (web)

Every cell below was driven in the real browser in run A.

| Module | Create | Edit | Detail | Delete | Search | Sort | Paginate |
|---|---|---|---|---|---|---|---|
| categories | `04` | `07` | `06` | `61` | `21` | `26` | `30` (page 2) |
| products | `09` | `12` | `11` | `62` | `22` | `27` | `31` (page 2) |
| customers | `13` | `16` | `15` | `63` | `23` | `28` | `32` (page 2) |
| orders | `17` | `20` | `19`, `41` | `64` | `24` | `29` | `33` (page 2) |

(All numbers are `docs/verification/evidence-store-manual/<nn>-*.png`.)
Supporting states: empty list `03`, one-record list `05`, per-module lists
`10`/`14`/`18`, delete confirmations `61`–`64`. Actual deletion (not just the
confirm dialog) is proven end to end on the same API in the mobile leg, where
run B confirmed a delete and re-read an empty list (§I, `71`).

Checklist item 2: PASS.

## D. Field types: save, reload, clear; dates across time zones (web)

Observed run A, real browser:

- String/uppercase SKU, email, phone, text, number with min/step/default,
  multi-enum tags, boolean default, status enum default and autoincrement
  number round-trip through create (`04`, `09`, `13`, `17`), detail (`06`,
  `11`, `15`, `19` — order `19` reads Number back as `1`) and edit (`07`,
  `12`, `16`, `20`).
- Cleared values reload as empty: `37-cleared-detail.png`.
- Datetime: `ordered_at` prefill in order create (`17`, `40` shows
  "12/25/2026, 02:13 AM") and rendered in detail (`19`); dedicated datetime
  capture `34-order-datetime.png`.
- Time zones: the same record rendered at UTC and at UTC+14
  (`35-date-tz-utc.png`, `36-date-tz-plus14.png`); calendar dates stay on the
  same day in both.

Checklist item 3: PASS.

## E. Foreign keys: single, multiple, embedded; autocomplete and select (web)

Observed run A on the unmodified bundled spec, real browser:

- Single FK as select: product `category → categories.name` (`:select`) in
  `38-fk-select.png` and order create `17`.
- Single FK as autocomplete: order `customer → customers.name` in
  `39-fk-autocomplete.png`.
- Multiple + embedded FK: order `items → products.name`
  (`:multiple:embed`) checkbox grid in `40-fk-multiple-embed.png` (Cola 500ml
  and Whole Milk picked).
- All flavors save and reload resolved: order detail `19`/`41` shows Customer
  "Ana Torres" and Items "Cola 500ml, Whole Milk" with the autoincrement
  Number, enum Status and audit trail; the same values flow into the Excel
  export row 1 (§G), proving one record end to end across form, detail and
  report.

Checklist item 4: PASS.

## F. File upload, preview, removal; map selection (web)

Observed run A, real browser:

- Image upload staged in the product form: `42-photo-staged.png`; saved photo
  previews in product detail: `43-product-detail-photo.png`.
- Removal asks for confirmation: `44-file-delete-dialog.png`.
- Map selection: latitude/longitude inputs (40.4168 / -3.7038) plus a Leaflet
  picker with a placed pin over Madrid and live OpenStreetMap tiles:
  `45-map-picker.png`.

Checklist item 5: PASS.

## G. Excel, print and PDF reports with a date range (web)

Observed run A, real browser:

- Report screen with a custom date range 12/01/2026–12/31/2026 over 12 order
  records, column picker (Number/Customer/Items/Total/Status/Ordered at), and
  Print / Save PDF / Download Excel actions: `46-report-daterange.png`.
- Excel export `47-report-orders.xlsx` (19,158 bytes): verified real workbook,
  range A1:G13 (header + 12 rows, matching the on-screen "Total records: 12"),
  header `No. | Number | Customer | Items | Total | Status | Ordered at`, first
  data row `1 | 1 | Ana Torres | Cola 500ml, Whole Milk | 4.5 | paid |
  12/25/2026, 2:13:00 AM`.
- PDF export `48-report-orders.pdf` (102,175 bytes): verified 1-page PDF
  (PDF 1.4, title `Store manual`); its metadata independently proves the
  browser leg — Producer `Skia/PDF m159`, stamped 2026-12-25 02:23 UTC,
  matching the capture sequence.
- Print view: `49-report-print.png`.

Checklist item 6: PASS.

## H. Non-admin permissions; disabled user; user/group admin (web)

Observed run A, real browser:

- Group administration: create a group (`50`), groups list (`51`).
- User administration: create user `clerk` (`52`), users list (`53`).
- Non-admin sees only what the group grants: signed in as the clerk the home
  shows only granted modules (`54`); opening an ungranted section renders
  "Access denied / You do not have permission to open this section" (`55`).
- Disabled user: deactivation control (`56`); an active session is signed out
  (`57`) and sign-in afterwards is rejected (`58`).

Checklist items 7 and 8: PASS.

## I. Mobile leg (1081x2340 viewport, same headless Chrome)

Observed run B against `node scripts/dev.js api web mobile`
(`http://localhost:8100`), fresh database:

| Step | Evidence |
|---|---|
| Sign in, module home | `66-mobile-login.png`, `67-mobile-home.png` |
| Category create form, list updated after save | `68-mobile-create-form.png`, `69-mobile-list-updated.png` |
| Category detail incl. audit fields | `70-mobile-detail.png` |
| Delete confirmation, list empty again afterwards | `71-mobile-delete-confirm.png` |
| Product form with FK category set and photo staged | `72-mobile-photo-staged.png` (MILK-001, Dairy, milk.png) |
| Product detail: FK label, photo render, Active Yes | `73-mobile-photo-detail.png` |
| Products report, custom range 12/01/2026–12/31/2026 | `74-mobile-report.png` |
| Excel export (A1:F2: header + 1 row) | `75-mobile-products.xlsx` |
| Sign out | `76-mobile-signout.png` |

`75` was parsed: header `No. | Sku | Name | Category | Price | Stock`, row
`1 | MILK-001 | Whole Milk | Dairy | 2.1 | 0` — the record created above,
inside the selected range.

Mobile runtime caveat: this host ships no Android SDK, `adb`, or emulator
(all absent, verified 2026-12-25), so the mobile leg ran the served Ionic app
in the same headless Chrome at mobile dimensions with touch-sized UI — real
app use, but not a separate device/emulator runtime. Exact host steps for a
device re-run are in §K.

Mobile leg: PASS with the runtime caveat recorded below.

## J. How the evidence was checked

- Captures `01`, `19`, `40`, `45`, `46`, `55`, `57`, `65`, `72`, `73` and `74`
  were read pixel-by-pixel in this session; their content matches the claims
  above, including cross-capture consistency (order form `40` → detail `19` →
  Excel row 1; photo staged `72` → rendered `73`; report range `74` → export
  `75`).
- `47`/`75` (xlsx) were parsed (ranges, headers, row counts); `48` (PDF) was
  checked for page count, size and producer metadata.
- The remaining captures are mapped by filename, byte size, dimensions
  (web 1280x577 × 60, mobile 1081x2340 × 10) and capture order; every
  checklist cell has at least one capture.
- Run B additionally re-verified on a fresh checkout at this SHA: generation
  with the mobile target, `npm run setup`, api+web+mobile boot, sign-in, the
  expired-session path (browser capture plus a supplementary API 401 check of
  the same cookie), and the full mobile pass end to end.

## K. Findings, observations, gaps

Dated defect findings: none. No generator, template, engine or example defect
was encountered; per constraints nothing was fixed because nothing broke.

Observations (2026-12-25, not defects):

- Capture numbers `08`, `25` and `60` are absent from the sequence (retaken or
  skipped during run A); every operation they could have covered is covered
  by a neighboring capture, and run B closed the only true cell gaps
  (expired session, mobile leg).
- `node scripts/dev.js api web mobile` boots all three surfaces at once; the
  `dev` / `dev:mobile` npm scripts are just two-target presets of it.
- The mobile list FAB opens the report modal, not the create form; create
  lives behind the header `+` (run B first opened "Report Categories" by
  tapping the FAB).
- The mobile upload control is a button over a hidden `input[type=file]`;
  automation must target the input (`upload 'input[type=file]'`), the button
  is not a file element.
- Native date inputs in the mobile report modal need committed `yyyy-mm-dd`
  values with input/change events; filling the spinbutton segments leaves the
  range empty and export answers "Select the date range" (observed live).
- SweetAlert2 "Record created" dialogs must be dismissed between mobile
  steps or they cover the next tap target.

Recorded gaps (out of scope for this ticket or its host):

- Device/emulator runtime: no separate Android emulator or physical-device run
  (no SDK/`adb` here). Host re-run: serve the generated app on the LAN
  (`node scripts/dev.js api mobile` with the machine's LAN IP as
  `VITE_API_URL` for the mobile build), open `http://<lan-ip>:8100` on the
  device, and repeat §I (sign in, list, detail, create, delete, report
  export, photo, sign out).
- Clinic and school apps (sibling tickets own them).
- macOS and Windows runs (host is Linux).
