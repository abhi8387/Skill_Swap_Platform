# Skill Swap Platform

A Node.js + Express + Sequelize REST API where users post skills they offer, request skills they want, and exchange them through a request/accept/reject/complete workflow with feedback and admin moderation.

## Stack
- Node.js + Express
- Sequelize ORM (MySQL in prod, SQLite for zero-config local dev)
- JWT auth + bcrypt password hashing
- Role-based access (user / admin)

## Quick start

Two terminals:

```bash
# Terminal 1 — API
cp .env.example .env
npm install
npm start                    # http://localhost:3000

# Terminal 2 — React client
cd client
npm install
npm run dev                  # http://localhost:5173
```

By default the API uses a local SQLite file (`dev.sqlite`). To use MySQL, set `DB_DIALECT=mysql` and the matching `DB_*` vars in `.env`.

The Vite dev server proxies `/api/*` to the API, so the frontend just calls `/api/...`.

## Routes

### Auth
- `POST /auth/register` — create account
- `POST /auth/login` — get JWT
- `GET  /auth/me` — current user (requires Bearer token)

### Users
- `GET    /users/:id` — profile + skills + average rating
- `PUT    /users/:id` — update own profile
- `DELETE /users/:id` — delete own account

### Skills
- `GET    /skills?category=&level=` — public browse
- `GET    /skills/mine` — my skills
- `GET    /skills/:id`
- `POST   /skills`
- `PUT    /skills/:id`
- `DELETE /skills/:id`

### Swap Requests
- `POST  /swap-requests` — create
- `GET   /swap-requests/incoming` — requests for skills I offer
- `GET   /swap-requests/outgoing` — requests I sent
- `PATCH /swap-requests/:id/accept`
- `PATCH /swap-requests/:id/reject`
- `PATCH /swap-requests/:id/complete`

### Feedback
- `POST /feedback`
- `GET  /feedback/user/:id` — reviews + average rating

### Admin
- `GET    /admin/stats`
- `GET    /admin/users`
- `DELETE /admin/users/:id`
- `PATCH  /admin/swap-requests/:id/moderate`

## Auth header
All authenticated routes expect:
```
Authorization: Bearer <token>
```

## Project layout
```
config/         Sequelize connection
models/         User, Skill, SwapRequest, Feedback + associations
middleware/     auth, errorHandler
controllers/    request handlers
routes/         Express routers
utils/          jwt sign/verify helpers
server.js       Express bootstrap
client/         Vite + React frontend (pages, components, AuthContext)
```

## Hardening included
- helmet (secure headers)
- morgan (request logs in dev)
- express-rate-limit on `/auth/*` (30 req / 15 min per IP)
- bcrypt-hashed passwords
- JWT with role claim, expiry, and stateless verification
- CORS allowlist via `CORS_ORIGIN` env
