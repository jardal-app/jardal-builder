# Contributing

```bash
git clone https://github.com/jardal-app/jardal-builder
cd jardal-builder
npm test && npm run check
node bin/jardal.js new demo --example clinic --dir /tmp/demo
```

There is nothing to install for the CLI itself. Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) first.

- Keep the CLI free of runtime dependencies and builds.
- A change to a template must work for every field type and both languages; add or update a test.
- The same spec must always produce the same output.
- Fix generated code in the templates or the engine, never by hand in a generated project.
- Describe in the pull request what you ran, including the app you generated.

Contributions are accepted under the Apache License 2.0.
