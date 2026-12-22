# Release testing

## Automated

```bash
npm test          # CLI, validation, rendering, merging
npm run check     # syntax, dictionary, skill limits, examples
node bin/jardal.js new smoke --example clinic --dir /tmp/smoke-clinic --install
node scripts/smoke.js /tmp/smoke-clinic     # boots the API, signs in, lists every module
npm --prefix /tmp/smoke-clinic/web run build
npm --prefix /tmp/smoke-clinic/mobile run build
```

`npm test` does not install or run generated apps; the remaining commands do.

## Manual, before a release

Run each example with `npm run dev` (and `dev:mobile`), then in web and mobile:

- [ ] sign in, sign out, expired session returns to the login
- [ ] for every module: create, edit, detail, delete, search, sort, paginate
- [ ] every field type saves, reloads and clears correctly, including dates across time zones
- [ ] foreign keys: single, multiple and embedded; autocomplete and select
- [ ] file upload, preview, removal; map selection
- [ ] Excel, print and PDF reports with a date range
- [ ] a non-administrator sees only what a group grants; a disabled user is signed out
- [ ] user and group administration (web)

Project evolution and deployment:

- [ ] with custom edits, run `add`, `rename`, `move` and `remove`; the app still starts
- [ ] `set targets` adds mobile to an existing project
- [ ] `docker compose up --build` serves a working app
- [ ] macOS, Linux and Windows

Agents:

- [ ] `jardal skill install`, then ask each supported agent to create an app and add a related module, without further hints
