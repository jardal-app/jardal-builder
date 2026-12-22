# Working on Jardal Builder

This repository is the generator, not a generated app. To *use* it, read `skills/jardal-builder/SKILL.md`.

- Layout and template rules: `docs/ARCHITECTURE.md`.
- After any change: `npm test && npm run check`, then generate an example into a temporary directory and build what you touched (`docs/TESTING.md`).
- Change generated code in `templates/` and `src/engine/`.
