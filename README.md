# Jardal Builder

**Describe your data once. Get the whole business app, already wired.**

A command line tool and an agent skill that turn a small JSON spec into an Express + MongoDB API, a React admin web app and an Ionic mobile app, with login, users, groups, permissions, foreign keys, search, reports and file uploads connected from the first run.

[![License: Apache 2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

## Quick start

You need Node.js 20.19+ and git. No database to install.

```bash
npx github:jardal-app/jardal-builder new clinic --example clinic --install
cd clinic
npm run dev
```

Open <http://localhost:7011> and sign in as `admin` with the `ADMIN_PASSWORD` written to `api/.env`.

This installs straight from GitHub. An npm release will shorten the commands.

## Use it from your AI agent

```bash
npx github:jardal-app/jardal-builder skill install
```

Then ask: *"Create a system for a veterinary clinic with owners, pets and appointments."* The agent designs the model, runs the CLI and spends its effort on your business rules.

| Agent | Reads the skill from |
|---|---|
| Claude Code | `~/.claude/skills` |
| Codex, Muse Code, Gemini CLI | `~/.agents/skills` |
| Antigravity | `~/.agents/skills`, `~/.gemini/config/skills` |

Every generated project also carries the skill (`.agents/skills`, `.claude/skills`) and an `AGENTS.md`, so an agent that opens it already knows how to extend it. Any other agent that can run a shell command can use `jardal --help` and `--json`.

## Save thousands of tokens

Writing CRUD with a model is slow, expensive and error prone: each screen must agree with a route, a permission, a model, a menu entry and a translation. Jardal Builder renders all of them from one source of truth. Same spec, same output.

Measured on the bundled examples (tokens estimated at 4 characters each):

| Example | The agent writes | You get |
|---|---|---|
| `clinic` (API, web, mobile) | ~460 tokens | 18,000 lines, ~155,000 tokens of code |
| `store` (API, web) | ~430 tokens | 15,000 lines, ~127,000 tokens of code |
| `school` (API, web, mobile, Spanish) | ~300 tokens | 16,000 lines, ~134,000 tokens of code |

## Describe your app

```json
{
  "name": "workshop",
  "language": "en",
  "targets": ["api", "web"],
  "modules": [
    { "name": "customers", "fields": ["name:string:required", "email:email"] },
    { "name": "orders", "fields": [
      "number:number:autoincrement",
      "customer:ref=customers.name:required",
      "status:string=open|done:required:default=open",
      "photos:images"
    ] }
  ]
}
```

```bash
npx github:jardal-app/jardal-builder new workshop --from workshop.json
```

Field types: `string`, `text`, `number`, `boolean`, `date`, `datetime`, `time`, `ref` (foreign key, one or many, optionally embedded), `file`, `location`. Run `jardal types`, or read the [spec reference](skills/jardal-builder/references/spec.md). Editors can autocomplete from [the JSON schema](schema/jardal.schema.json).

## Grow it without losing your code

```bash
npm install -g github:jardal-app/jardal-builder
jardal add module vehicles plate:string:required owner:ref=customers.name:required
jardal add field orders vehicle:ref=vehicles.plate
jardal rename field customers email contact_email
jardal remove module vehicles --cascade
```

Run these inside the project. Files you edited are merged three-way with the new output. If both sides changed the same lines, your version stays and the new one is written next to it as `.jardal-new`. Renames do not migrate stored data.

## What you get

- **API**: Express 5, Mongoose 9, JWT in an HttpOnly cookie, a permission per module and action, validation, safe search, local file storage, embedded MongoDB for development.
- **Web**: React 19, Vite, MUI, Tailwind, Redux Toolkit. Tables with search, sorting and pagination, forms with autocomplete for relations, detail and delete views, Excel and print reports, user and group administration, English or Spanish.
- **Mobile**: Ionic 7 and React, installable PWA, lists with infinite scroll, forms, PDF and Excel reports. Users and groups are managed from the web.
- **Deploy**: a `docker-compose.yml` with MongoDB, API and web.

## Commands

`new`, `add`, `remove`, `rename`, `move`, `set`, `apply`, `show`, `types`, `validate`, `doctor`, `skill install`. See `jardal --help`. The examples that start with `jardal` assume a global install: `npm install -g github:jardal-app/jardal-builder`.

## Project

[Architecture](docs/ARCHITECTURE.md) · [Release testing](docs/TESTING.md) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)

Licensed under [Apache 2.0](LICENSE). The apps you generate are yours. Created by Diego Claros, maintained by [Jardal](https://github.com/jardal-app).

## En español

Jardal Builder es una CLI y una skill para agentes (Claude Code, Codex, Muse Code, Antigravity y otros) que crea aplicaciones empresariales completas: API, web de administración y app móvil, con usuarios, permisos, relaciones, reportes y archivos ya conectados. El agente escribe unos cientos de tokens en vez de cientos de miles.

```bash
npx github:jardal-app/jardal-builder new colegio --example school --install   # ejemplo en español
cd colegio && npm run dev
npx github:jardal-app/jardal-builder skill install                             # enseña a tu agente
```

Para un proyecto propio usa `--language es`. Después pide a tu agente: *"agrega una tabla de pagos relacionada con estudiantes"*.
