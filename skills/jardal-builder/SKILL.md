---
name: jardal-builder
description: Scaffolds and evolves full-stack business apps (Express + MongoDB API, React admin web, Ionic mobile) with login, users, groups, permissions, CRUD screens, foreign keys, reports and file uploads, using the Jardal Builder CLI instead of writing that code by hand. Use when the user wants a new management system, admin panel, ERP, CRM, inventory, booking or similar data-driven app, or wants to add, change or relate tables, modules or fields in a project that has a jardal.json file.
license: Apache-2.0
---

# Jardal Builder

One small spec becomes a wired application: models, API, permissions, screens, routes, menu and translations. Generating it costs a few hundred tokens instead of hundreds of thousands. **Never hand-write what the CLI generates.**

## Running the CLI

Use `jardal` if it is on the PATH, otherwise `npx -y github:jardal-app/jardal-builder`. Needs Node 20.19+ and git. Examples below say `jardal`.

Add `--json` for machine-readable output. Exit codes: `0` done, `1` error, `2` invalid input, `3` done but merge conflicts need you.

## New project

1. **Model the data first.** List the entities, their fields and how they relate. Ask the user only about what changes the model (entities, required relations, language, mobile or not). Users, groups and permissions already exist: never create modules for them; point to them with `ref=user` or `ref=group`.
2. **Write the whole spec to one file** (format below, full reference in [references/spec.md](references/spec.md)).
3. **Generate:**
   ```bash
   jardal validate spec.json
   jardal new my-app --from spec.json --install
   ```
4. **Hand over:** `cd my-app && npm run dev`, web on http://localhost:7011, user `admin`, password is `ADMIN_PASSWORD` in `api/.env`. No database to install for development.

```json
{
  "name": "workshop",
  "title": "Workshop",
  "language": "en",
  "targets": ["api", "web"],
  "sections": [
    {
      "name": "service",
      "icon": "tools",
      "modules": [
        { "name": "customers", "singular": "Customer", "icon": "users",
          "fields": ["name:string:required", "phone:string:format=phone", "email:email"] },
        { "name": "orders", "singular": "Order", "icon": "clipboard",
          "fields": [
            "number:number:autoincrement",
            "customer:ref=customers.name:required",
            "mechanic:ref=user",
            "status:string=open|in_progress|done:required:default=open",
            "received_on:date:default=now",
            "photos:images",
            "notes:text"
          ] }
      ]
    }
  ]
}
```

## Field syntax

`name:type[:flag|key=value]...`

| Type | Notes |
|---|---|
| `string` | options list (see below); `format=phone` |
| `email`, `url` | validated string inputs |
| `text` | multi-line |
| `number` | `min=0`, `max=`, `step=`, `autoincrement` |
| `boolean` | `trueLabel=`, `falseLabel=` |
| `date`, `datetime`, `time` | `default=now` |
| `ref` | foreign key: `owner:ref=module.shownField`; `multiple` for many-to-many; `embed` keeps a snapshot |
| `file`, `image`, `images`, `files` | uploads; `accept=.pdf`, `maxFiles=`, `maxSizeMB=` |
| `location` | map picker |

Options are `|`-separated: `status:string=open|closed`, add `multiple` to allow several.

Flags: `required`, `list`/`nolist` (table columns; default: first five), `readonly`, `select` (dropdown instead of autocomplete for a ref), `uppercase`, `lowercase`, `digits`.

`jardal types` prints every property and the icon names.

## Changing an existing project

Run inside the project (or pass `--dir`). Commit first, so every change is reviewable.

```bash
jardal show                                      # cheapest way to read the model
jardal add module vehicles plate:string:required:uppercase owner:ref=customers.name:required --section service
jardal add field orders vehicle:ref=vehicles.plate
jardal rename field customers phone mobile
jardal remove field orders notes
jardal move module orders --position 1
jardal set targets api,web,mobile
jardal apply                                     # after editing jardal.json by hand
jardal <command> --dry-run                       # preview the files touched
```

On a command line, quote fields that contain `|` or spaces: `'status:string=open|done'`.

Then restart `npm run dev` if it does not reload, and run `npm run setup` when a target was added.

### Custom code and conflicts

Edited files are kept or three-way merged on regeneration. Read the output:

- **Conflicts** (exit 3): for each `<file>.jardal-new`, apply its changes into `<file>` keeping the custom code, then delete the `.jardal-new`.
- **Orphaned**: a file you edited is no longer generated (module or field renamed or removed). Move the custom code to the new file, then delete it.
- Renames do not migrate stored data. If the database matters, write the migration and tell the user.
- Never edit `*.generated.*` or `.jardal/`.

## Business logic

This is where your tokens should go. See [references/customizing.md](references/customizing.md) for where rules, custom endpoints, computed values and dashboards belong.

## Checks before reporting done

`jardal doctor`, then `npm --prefix web run build`, then start `npm run dev` and confirm the API prints `API ready`.
