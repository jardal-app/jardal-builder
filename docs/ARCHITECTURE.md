# Architecture

Plain ESM JavaScript, Node 20.19+, no runtime dependencies and no build step.

```
jardal.json ─► spec/normalize ─► engine/render ─► engine/sync ─► project files
               (validate, default)  (templates)      (merge)
```

| Path | Role |
|---|---|
| `bin/`, `src/cli.js`, `src/commands/` | argument parsing and commands; `commands/apply.js` is the only write path |
| `src/spec/` | input format, shorthand, naming rules, icons, validation |
| `src/engine/render.js` | pure function: spec to a map of path and content |
| `src/engine/{api,web,mobile,fields}.js` | code fragments for each module |
| `src/engine/builtins.js` | users and groups expressed as ordinary modules, so their screens use the same templates |
| `src/engine/sync.js` | writes files without losing custom code |
| `templates/api`, `web`, `mobile`, `common`, `root` | copied once per project |
| `templates/module/` | rendered once per module; `shared/` is the data layer of web and mobile |
| `skills/` | the agent skill, installed by the CLI and copied into every project |

## Templates

Templates are real source files with three kinds of markers:

- **Slots** `/*@slot:name*/` (or `{/*@slot:name*/}` in JSX), filled with fragments from the engine. A slot alone on its line disappears when empty.
- **Placeholders** `__Module__`, `__module__`, `__section__`, `__ModuleLabel__`, `__LANG__`, `__LOCALE__`, `__APP_TITLE__`, `__APP_NAME__`, `__APP_ID__`. `__Module__` and `__module__` also apply to file names.
- **Dictionary tokens** `__T_key__`, translated from `templates/dictionary.json`. Translations must not contain quotes.

Rendering fails on any marker left unfilled. `_gitignore`, `_dockerignore` and `_env.example` become dot-files.

Files that depend on the whole spec (registries, routes, menus) are generated entirely and named `*.generated.*`.

## Keeping custom code

`.jardal/manifest.json` stores a hash of every generated file and `.jardal/base.json.gz` its content. On regeneration:

| File on disk | New output | Result |
|---|---|---|
| unchanged | changed | overwritten |
| edited | unchanged | kept |
| edited | changed | `git merge-file`; on overlap the edit is kept and `.jardal-new` written |
| unchanged | gone | deleted |
| edited | gone | left in place and reported as orphaned |

While a conflict is open the old ancestor is retained. Deleting the `.jardal-new` file marks it resolved. `package-lock.json`, `.env` and `README.md` are written only once.

## Extending

- **Field type**: `spec/field-types.js` (definition and aliases), `spec/normalize.js` (validation), `engine/api.js` (model and search), `engine/web.js`, `engine/mobile.js`, the schema and the skill reference.
- **Language**: add it to `LANGUAGES`, to every entry of `templates/dictionary.json`, to the `shared/language` files and to `engine/builtins.js`.
- **Storage provider**: add a driver next to `templates/api/storage/local.js` exporting `upload`, `describe`, `remove` and `serve`, then register it in `storage/index.js`.
