# __APP_TITLE__

## Start

Requires Node 20.19 or newer.

```bash
npm run setup
npm run dev
```

Open <http://localhost:7011> and sign in as `admin` with the `ADMIN_PASSWORD` found in `api/.env`.
The mobile app, if enabled, runs with `npm run dev:mobile` on <http://localhost:8100>.

In development no database needs to be installed: the API downloads and runs MongoDB on first start and keeps its data in `api/.data/`. To use your own server set `MONGODB_URI` in `api/.env`.

## Deploy

```bash
JWT_SECRET=$(openssl rand -hex 48) ADMIN_PASSWORD=choose-a-strong-one docker compose up -d --build
```

Put a TLS proxy in front, then set `PUBLIC_API_URL`, `CORS_ORIGINS`, `COOKIE_SECURE=true` and `TRUST_PROXY=1`.
Uploaded files can be read by anyone who has their link.
Uploaded files live in the `uploads` volume; back it up together with `mongo-data`.

## Change the app

See [AGENTS.md](AGENTS.md). Built with [Jardal Builder](https://github.com/jardal-app/jardal-builder).
