# jardal.json reference

## Top level

| Key | Required | Meaning |
|---|---|---|
| `name` | yes | project id; also the database name |
| `title` | no | shown in the apps |
| `language` | no | `en` (default) or `es` |
| `targets` | no | any of `api`, `web`, `mobile`; default all; `api` is always included |
| `logo` | no | path to a PNG, relative to the project |
| `sections` | yes | menu groups |
| `modules` | no | shortcut: modules placed in a `main` section |

Section: `name`, `label`, `icon`, `modules`.
Module: `name`, `label` (menu and titles, usually plural), `singular`, `icon`, `fields`.

Names become `snake_case`. Labels default to the name; set them when the language is not English or the name needs accents.

## Fields

A field is a shorthand string or an object. Objects are needed for labels containing `:`.

```json
{ "name": "total", "type": "number", "label": "Total (USD)", "required": true, "min": 0, "list": true }
```

Common: `name`, `type`, `label`, `required`, `list`, `readOnly`.

| Type | Properties |
|---|---|
| `string` | `options[]`, `multiple`, `default`, `format` (`email`, `phone`, `url`), `transform` (`uppercase`, `lowercase`), `digitsOnly`, `minLength`, `maxLength`, `placeholder` |
| `text` | `minLength`, `maxLength`, `default`, `placeholder` |
| `number` | `min`, `max`, `step`, `default`, `autoIncrement`, `placeholder` |
| `boolean` | `default`, `trueLabel`, `falseLabel` |
| `date`, `datetime`, `time` | `default` (`"now"` or a value), `min`, `max` |
| `ref` | `ref` (module, `user` or `group`), `display`, `multiple`, `embed`, `widget` (`autocomplete`, `select`) |
| `file` | `accept`, `maxFiles`, `maxSizeMB`, `maxImageSizeMB`, `resizeImages` |
| `location` | `latitude`, `longitude` (initial map position) |

`ref.display` must be a text, number or date field of the target; it defaults to its first string field.

`embed` stores a copy of the referenced document inside the record, so later edits to the source do not change history (useful for prices on an invoice).

## Added automatically

Every module gets `_id`, `createdAt`, `updatedAt`, `last_user`, the permissions `create_`, `read_`, `update_`, `delete_`, `report_<module>`, search, sorting, pagination and an Excel/print report.

Users who are not administrators need `read_<target>` (or `read_user`) to fill a foreign key that points to it.

## Reserved names

Modules: `user(s)`, `group(s)`, `permission(s)`, `notification(s)`, `files`, `storage`, `auth`, `store`, `login`, `admin`, `api`, `app`, `profile`, `schema`, `model`, JavaScript keywords, and names ending in `_entity` or `_model`. Module names are unique across sections.
Fields: `id`, `all`, `last_user`, `createdAt`, `updatedAt` and Mongoose internals such as `errors`, `save`, `schema`, `collection`.
