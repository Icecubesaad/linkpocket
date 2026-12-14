# Independent verification

1. Run `npm ci`, set `DATABASE_URL` to a writable SQLite file, then run `npx prisma generate`, `npm run db:migrate`, and `npm run build`.
2. Run `npm test`; the suite starts the built Next server and checks health, SSR, invalid and duplicate input, and bookmark create/read/update/list/delete.
3. Start with `npm start` and confirm `/api/health` responds with `status: ok`.
4. Build `docker build -t linkpocket .` and run with a persistent volume mounted at `/app/data`; exercise API create/read/update/delete, restart using the same volume, and verify records remain.
