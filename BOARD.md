| id | owner | status | deps | ref |
|---|---|---|---|---|
| t0-contracts | @csanjiv | done | - | contracts/README.md:1 |
| t0-scaffold | - | todo | t0-contracts | files: package.json, next.config.*, tsconfig.json, app/layout.tsx, app/page.tsx, lib/fixtures.ts, lib/store/**, app/api/** (stubs); do: create-next-app per PLAN.md Scaffold, every route in contracts/api.ts returns its fixture, in-memory store + POST /api/rooms/:id/reset, npm run check (tsc+lint); done: all routes answer their fixture on 127.0.0.1:3000, pushed to main by 13:30 |
