# Where custom code goes

Edits to generated files survive regeneration through a three-way merge. Keep them small and additive so they merge cleanly; put larger logic in new files, which the generator never touches.

## API (`api/`)

| Need | Place |
|---|---|
| Validation or computed values before saving | `modules/<m>/application/<M>Controller.js`, `create` and `update` |
| Schema indexes, hooks, virtuals | `modules/<m>/infraestructure/<M>Model.js` |
| New endpoint for a module | add the route in `<M>Routes.js` and a method in the controller |
| Logic shared by modules | a new file such as `services/billing.js`, imported by controllers |
| Another storage provider | `storage/`: implement the same driver as `local.js`, register it in `storage/index.js` |

Every handler starts with a permission check; keep it in new ones:

```js
if (!authRequired(req, res, ['update_orders'])) return;
```

Only values sent in `req.body.data` reach create and update. To stop users writing a field (a computed total, an owner), delete it from `data` and set it on the server.

A new permission that is not tied to a module goes in `utils/permissions.js` (`basePermissions`).

## Web (`web/src/`)

| Need | Place |
|---|---|
| Change a screen | `features/Private/<section>/<module>/pages/` |
| New screen | a new folder under `features/Private/`, then add its route in `app/router/index.jsx` |
| Menu entry for it | `app/router/Menu.js` |
| Dashboard | `features/Private/Home/index.jsx` |
| Brand colors | `theme.js` and `index.css` |
| Fixed texts | `shared/language/en.json` and `es.json` |

## Mobile (`mobile/src/`)

Screens are under `features/Private/<section>/<module>/pages/`; routes for new screens go in `features/Private/index.jsx`. Users and groups are managed from the web app.
