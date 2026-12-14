# LinkPocket

A server-rendered bookmark library built with Next.js, Prisma, and SQLite. Includes search, URL validation, duplicate protection, and a JSON CRUD API. No real user data is bundled.

## Run locally

Requires Node.js 20+ and npm.

```sh
npm ci
export DATABASE_URL="file:$(pwd)/data/linkpocket.db"
mkdir -p data
npx prisma generate
npm run db:migrate
npm run dev
```

Open http://localhost:3000. For production, use `npm run build`, then `npm start` after migrations. Run API functional tests after building with `npm test`.

## Configuration

- `DATABASE_URL`: required Prisma SQLite URL, e.g. `file:/absolute/path/to/linkpocket.db`.
- `PORT`: Next.js port; defaults to 3000.
- `NEXT_TELEMETRY_DISABLED`: optional telemetry opt-out.

## API

`GET /api/health`; `GET/POST /api/bookmarks`; `GET/PUT/DELETE /api/bookmarks/{id}`. Create/update requires a nonblank title (up to 120 chars) and an HTTP(S) URL; optional description is limited to 500 chars. Duplicate URLs return 409, malformed JSON returns 400, invalid fields return 422, and missing IDs return 404.

## Persistence

Prisma migrations run with `npm run db:migrate`. In Docker, mount a persistent volume at `/app/data` to retain SQLite records across container restarts.
