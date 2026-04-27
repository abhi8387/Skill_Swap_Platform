# SkillSwap — Project Guide for Interview Prep

A walk-through of **everything in this repo**, written so you can read it once and explain the project confidently in an interview. Each section maps to actual files in the codebase so you can point to them if asked.

---

## 1. The 30-second pitch

> "SkillSwap is a peer-to-peer skill exchange platform. Users post skills they can teach and request skills they want to learn. The system handles the full lifecycle — request, accept, reject, complete, and rate. I built the backend as a RESTful API with Node.js, Express, and Sequelize over MySQL/SQLite, secured with JWT and bcrypt. The frontend is a React SPA built with Vite. The whole thing has role-based access (regular users vs admins), input validation, rate limiting, and a clean swap workflow with a star rating system."

**One-liner:** "Think Uber for skills — but free. You trade what you know for what you want to learn."

---

## 2. The big picture

```
┌─────────────────┐         HTTP/JSON          ┌──────────────────┐
│  React client   │  ─────────────────────▶    │  Express API     │
│  (Vite, port    │  ◀─────────────────────    │  (port 3000)     │
│   5173)         │   JWT in Authorization      │                  │
└─────────────────┘   header                    └────────┬─────────┘
                                                         │
                                                  Sequelize ORM
                                                         │
                                                ┌────────▼─────────┐
                                                │  MySQL or SQLite │
                                                │  4 tables        │
                                                └──────────────────┘
```

**Three layers, clean separation:**
- **Frontend** — React + React Router. UI only. Stores JWT in `localStorage`. Calls `/api/*`.
- **Backend** — Express routes → controllers → Sequelize models. Stateless.
- **Database** — Relational. 4 tables: `users`, `skills`, `swap_requests`, `feedback`.

---

## 3. Tech stack — what I picked and why

| Layer | Choice | Why this over alternatives |
|---|---|---|
| Runtime | **Node.js** | JS everywhere; non-blocking I/O suits a request-heavy CRUD API; huge npm ecosystem. Alternative: Python/Django would work but doubles the language count. |
| Web framework | **Express** | Minimal, unopinionated, fast to build with. Alternative: Fastify is faster but Express has bigger community. |
| Database | **MySQL (SQLite for dev)** | Skill-swap data is highly relational (users → skills → swap requests → feedback). SQL joins are exactly what we need. NoSQL would force me to denormalize and duplicate data. |
| ORM | **Sequelize** | Maps tables to JS classes, handles associations, parameterizes queries (prevents SQL injection). Alternative: Prisma is nicer but more setup; raw SQL is error-prone. |
| Auth | **JWT + bcrypt** | Stateless tokens (scales horizontally — no shared session store). bcrypt for password hashing because it's slow on purpose, defeating brute force. |
| Frontend | **React + Vite** | Component model fits well; Vite gives instant HMR. Alternative: Next.js would be heavier for this SPA. |
| Routing (FE) | **react-router-dom v6** | Standard for SPA routing. |
| Hardening | **helmet, morgan, express-rate-limit** | Secure headers, request logs, brute-force protection on `/auth`. |

---

## 4. Database design

Four tables, each with a clear role.

### `users` (`models/User.js`)
| column | type | notes |
|---|---|---|
| id | INT, PK | auto-increment |
| email | STRING | unique, validated |
| password_hash | STRING | **never store plain text** — bcrypt with 10 salt rounds |
| first_name, last_name | STRING | |
| bio, location, profile_picture_url | optional | |
| role | ENUM('user','admin') | drives admin middleware |
| is_verified | BOOLEAN | for future email-verify |
| created_at, updated_at | DATE | snake_case in JSON |

**Custom `toJSON()`** strips `password_hash` so it can never leak in API responses.

### `skills` (`models/Skill.js`)
- `user_id` → FK to `users`
- `skill_name`, `category`, `description`, `availability`
- `level` ENUM(`beginner`, `intermediate`, `expert`)

### `swap_requests` (`models/SwapRequest.js`)
The heart of the workflow. Each row links two skills and tracks state.
- `requester_id` — who initiated the swap
- `requested_skill_id` — what they want to learn (someone else's skill)
- `offered_skill_id` — what they bring to the trade (their own skill)
- `status` ENUM(`pending`, `accepted`, `rejected`, `completed`)
- `message` — optional note from requester
- `moderated_by_admin`, `moderation_reason` — for admin overrides

### `feedback` (`models/Feedback.js`)
- `swap_request_id` — must be a completed swap
- `giver_id`, `receiver_id` — both FKs to users
- `rating` 1–5
- `review_text` — optional
- **Unique index on (swap_request_id, giver_id)** so you can't rate the same swap twice

### Associations (`models/index.js`)
```
User  ──hasMany──▶ Skill          (a user posts many skills)
Skill ──belongsTo─▶ User
User  ──hasMany──▶ SwapRequest    (sent requests, via requester_id)
SwapRequest ──belongsTo─▶ Skill   (twice: requested_skill, offered_skill)
SwapRequest ──hasMany──▶ Feedback (one per direction; capped by unique index)
Feedback ──belongsTo─▶ User       (twice: giver, receiver)
```

`onDelete: 'CASCADE'` on user → skill so cleanup is automatic.

---

## 5. Authentication — JWT + bcrypt, step by step

**Register flow** (`controllers/authController.js → register`):
1. Client POSTs `{ email, password, first_name, last_name }`.
2. Server checks email uniqueness.
3. `bcrypt.hash(password, 10)` → store the hash, never the password.
4. Create the user, then sign a JWT with `{ sub: user.id, email, role }`.
5. Return `{ user, token }`. Client saves token in `localStorage`.

**Login flow** (`authController.js → login`):
1. Look up user by email.
2. `bcrypt.compare(password, hash)` — returns true/false in constant time.
3. If valid, sign and return a JWT.

**Protected route flow** (`middleware/auth.js`):
1. Extract `Authorization: Bearer <token>` header.
2. `jwt.verify(token, JWT_SECRET)` — throws if signature is invalid or expired.
3. Attach decoded payload to `req.user`. Now any handler can read `req.user.sub` (user id) or `req.user.role`.

**Why JWT?**
- **Stateless** — server doesn't keep a session table. Add more API instances and they all verify the same token.
- **Self-contained** — the user id and role are *in* the token, so I don't need a DB lookup just to know who's calling.
- **Standard** — every framework/language can verify it.

**Trade-off to mention in interview:** JWTs are hard to revoke before expiry. For a real product I'd add a short-lived access token (~15 min) plus a long-lived refresh token, or a token blocklist for sensitive logout.

**Admin gate** (`middleware/auth.js → requireAdmin`):
```js
if (req.user.role !== 'admin') return res.status(403).json(...);
```
Used as a second middleware after `authenticateToken` on `/admin/*` routes.

---

## 6. API surface

Six routers mounted in `server.js`. Public = no auth. Auth = Bearer token. Admin = Bearer token + `role === 'admin'`.

### Auth (`routes/auth.js`) — public, rate-limited
- `POST /auth/register`
- `POST /auth/login`
- `GET  /auth/me` — returns current user (handy for refreshing client state)

### Users (`routes/users.js`)
- `GET    /users/:id` — **public**, returns profile + skills + stats (avg rating, swaps completed, etc.)
- `PUT    /users/:id` — auth, owner-or-admin only
- `DELETE /users/:id` — auth, owner-or-admin only

### Skills (`routes/skills.js`)
- `GET    /skills` — **public**, supports `?q=`, `?level=`, `?category=`, `?limit=`, `?offset=`
- `GET    /skills/mine` — auth, my own skills
- `GET    /skills/:id`
- `POST   /skills` — auth
- `PUT    /skills/:id` — auth + owner check
- `DELETE /skills/:id` — auth + owner check

### Swap requests (`routes/swapRequests.js`) — all require auth
- `POST  /swap-requests`
- `GET   /swap-requests/incoming` — requests pointed at *my* skills
- `GET   /swap-requests/outgoing` — requests *I* sent
- `PATCH /swap-requests/:id/accept` — only the skill owner can accept
- `PATCH /swap-requests/:id/reject` — only the skill owner can reject
- `PATCH /swap-requests/:id/complete` — either participant; only on `accepted`

### Feedback (`routes/feedback.js`)
- `POST /feedback` — auth, only on `completed` swaps, only between participants
- `GET  /feedback/user/:id` — public, returns reviews + average

### Admin (`routes/admin.js`) — all require admin
- `GET    /admin/stats`
- `GET    /admin/users`
- `DELETE /admin/users/:id`
- `PATCH  /admin/swap-requests/:id/moderate`

---

## 7. The swap workflow — the most interesting part

This is a **finite state machine** on `swap_requests.status`:

```
                    ┌──────── reject ────────┐
                    ▼                         │
              ┌───────────┐                   │
              │ rejected  │                   │
              └───────────┘                   │
                                              │
   create        accept            complete   │
   ─────▶ pending ─────▶ accepted ─────▶ completed ─────▶ feedback added
```

**Validations enforced in `controllers/swapRequestController.js`:**
- `requested_skill_id` and `offered_skill_id` must exist.
- `offered_skill` must belong to the requester (you can only offer your own skills).
- `requested_skill` must NOT belong to the requester (no self-swaps).
- No duplicate pending requests for the same `(requester, requested, offered)` triple.
- Only the **owner of the requested skill** can accept/reject.
- Complete is only allowed from `accepted`.
- Either participant can mark complete.

**Why state machine?** It makes the rules explicit and queryable. "Show me everything Alice has completed" is just `WHERE status='completed' AND (...)`. It also prevents impossible transitions (you can't accept a rejected request).

---

## 8. Feedback / rating system

**Rules** (in `controllers/feedbackController.js`):
- Swap must be `completed`.
- Giver must be a participant.
- Receiver must be the *other* participant (not yourself).
- One review per giver per swap (unique index in DB; checked in controller for friendlier error).

**Average rating** is computed on the fly from `feedback` rows. No denormalized cached field. For thousands of reviews per user I'd add a cached `average_rating` column updated via DB triggers or a job, but for this scale, on-the-fly is fine and always accurate.

---

## 9. Frontend architecture

`client/` — Vite + React + react-router. SPA.

```
client/src/
├── api/client.js              fetch wrapper, JWT injected automatically
├── context/AuthContext.jsx    user state, login/register/logout
├── components/
│   ├── Navbar.jsx             auth-aware navigation
│   ├── SkillCard.jsx          reusable card
│   └── Toast.jsx              status notifications
├── pages/
│   ├── Browse.jsx             public landing — search/filter skills
│   ├── Login.jsx, Register.jsx
│   ├── MySkills.jsx           CRUD on my own skills
│   ├── Swaps.jsx              incoming/outgoing tabs + accept/reject/complete/feedback
│   ├── SwapModal.jsx          modal opened from Browse
│   └── UserProfile.jsx        public profile + reviews
├── styles/global.css          dark theme, design tokens via CSS vars
└── App.jsx                    routes + protected wrapper
```

**Key patterns:**
- **`AuthContext`** owns the `user` object. Any component calls `useAuth()` to read it. On 401, the API helper dispatches `auth:logout` and the context clears the user → automatic redirect to login.
- **`<Protected>`** wrapper redirects to `/login` if no user. Used on `/me` and `/swaps`.
- **API helper (`api/client.js`)** is one fetch wrapper. It attaches the Bearer token, parses JSON, throws on non-2xx. Centralized 401 handling.
- **Vite proxy** rewrites `/api/*` → `http://localhost:3000` in dev so we don't need CORS during local development.

---

## 10. Security checklist (what I can actually point to)

| Concern | What I did |
|---|---|
| Password storage | bcrypt with 10 salt rounds, never log or return the hash |
| SQL injection | Sequelize parameterizes all queries; no raw string concatenation |
| Auth | JWT signed + verified server-side; expires after 24h |
| Authorization | Per-route ownership checks (you can only edit your own skills/profile); `requireAdmin` on `/admin/*` |
| Brute force | `express-rate-limit` 30 requests / 15 min on `/auth/*` |
| HTTP headers | `helmet()` sets X-Content-Type-Options, X-Frame-Options, etc. |
| CORS | Allowlist via `CORS_ORIGIN` env var |
| Input validation | Sequelize validators (`isEmail`, `min/max` on rating) + manual checks in controllers |
| Sensitive fields | `User.toJSON()` strips `password_hash` from all responses |

---

## 11. What's intentionally NOT in this project (and what I'd add next)

- **Real-time notifications** — would use WebSockets or Server-Sent Events to push "you have a new swap request"
- **Refresh tokens** — current JWT is 24h; production would split access/refresh
- **Email verification + password reset** — needs SMTP integration
- **File uploads (profile pictures)** — Multer + S3
- **Search infrastructure** — `LIKE` queries are fine for now; for thousands of skills I'd add Postgres full-text search or Elasticsearch
- **Caching** — Redis in front of `/skills` listings would help at scale
- **Tests** — only manual + a Playwright e2e script for now; would add Jest/Supertest unit + integration tests
- **CI/CD** — GitHub Actions to lint/test on PR

Knowing what you didn't build is just as important as what you did. **Show awareness of the gap, not pretend it's complete.**

---

## 12. Likely interview questions — with answers grounded in this code

### "Walk me through what happens when a user logs in."

1. Browser POSTs `{ email, password }` to `/auth/login`.
2. `authController.login` looks up the user by email.
3. If found, `bcrypt.compare(password, user.password_hash)`. Constant-time compare so you can't time-attack it.
4. If valid, `signToken(user)` creates a JWT with `sub` (user id), `email`, and `role`, signed with `JWT_SECRET`, expiring in 24h.
5. Response is `{ token, user }`.
6. React's `AuthContext.login` saves the token via `setToken()` (localStorage) and updates state.
7. Subsequent fetch calls include `Authorization: Bearer <token>`.

### "How does authorization work — what stops me from editing someone else's skill?"

Two layers.
- **Authentication** middleware decodes the JWT, sets `req.user`.
- The **controller** then checks `if (skill.user_id !== req.user.sub) return 403`.

Admin gets a bypass via `req.user.role === 'admin'` check in the same place.

### "Why MySQL and not MongoDB?"

The data is relational by nature. A swap request *needs* two skills, both *belonging* to users, and a feedback *belongs* to a swap. Joins like "give me all reviews where the receiver is Alice" are trivially expressed in SQL. MongoDB would force me to either (a) embed and duplicate data or (b) do app-level joins, which is exactly what an ORM avoids.

### "How would this scale to a million users?"

- **Horizontal scaling** — JWTs are stateless, so I can run N API instances behind a load balancer with no shared session store.
- **Database** — read replicas for the heavy `GET /skills` browsing path, primary handles writes.
- **Caching** — Redis in front of `GET /skills` and `GET /users/:id`. Invalidate on write.
- **Search** — replace `LIKE %q%` with a proper full-text index (Postgres `tsvector` or Elasticsearch).
- **Static assets** — CDN.
- **Rate limiting** — already there for auth; would add per-user limits on swap creation to prevent spam.

### "Why JWT instead of sessions?"

Stateless. No session store, no sticky load balancing, easier to scale. The trade-off is revocation — if a token is stolen, it's valid until expiry. I mitigate that with a 24h lifetime. For higher security I'd shorten the access token to 15 min and add refresh tokens.

### "How do you prevent users from rating the same swap twice?"

Two-layer defense.
1. **DB layer** — unique index on `(swap_request_id, giver_id)` in the `feedback` table. Even if my application code has a bug, the DB rejects duplicates.
2. **App layer** — `feedbackController.create` checks `Feedback.findOne(...)` before insert and returns a friendly error.

### "What if two users hit 'accept' on the same request at the exact same instant?"

Today it's a last-write-wins update. Both succeed but the final state is `accepted`, which is idempotent so it's actually fine. If we needed strict guarantees (e.g. acceptance triggered a payment), I'd wrap it in a Sequelize transaction with `SELECT ... FOR UPDATE` row-locking, or use optimistic locking with a `version` column.

### "Walk me through the database design."

Four tables. `users` has the auth fields and role. `skills` belongs to a user. `swap_requests` is the join — it points to two skills (the requested one and the offered one) plus the requester. `feedback` belongs to a completed swap and links giver to receiver. The interesting bit is `swap_requests.status`, which is a state machine — pending → accepted → completed, or pending → rejected. All transitions are validated server-side.

### "How is the frontend structured?"

Single-page React app. `AuthContext` holds the user state and login/logout actions. A simple fetch wrapper in `api/client.js` injects the JWT and centralizes 401 handling. React Router for navigation. Pages are dumb — they call the API, render data, dispatch actions back. Styling is plain CSS with design tokens (CSS variables) for a dark theme.

### "What's the most interesting bug you fixed?"

During end-to-end testing, an anonymous visitor couldn't view a public profile because I'd left `authenticateToken` on `GET /users/:id`. That broke the whole discovery story — you'd want to see someone's profile *before* deciding to sign up and request a swap. I removed the auth on that route. The lesson: be explicit about which endpoints are public, and let the test catch the cases where you're not.

---

## 13. Live demo script (5-minute walkthrough)

If asked to demo, follow this order. It hits every major feature.

1. **Open `http://localhost:5173`** — public landing. Point out: "This is the discovery page. No login needed — encourages sign-ups."
2. **Click Sign up**, register as Alice. → Lands on `/me`. Show: "After register, JWT is in localStorage."
3. **Add a skill** "Java", level Expert. Show: "This is a POST to `/skills` with the Bearer token."
4. **Open an incognito window**, register as Bob, add "Guitar".
5. **As Bob**, go back to Browse. Show: "Public list, but the 'Request swap' button only appears on skills that aren't mine — UI logic in `Browse.jsx`."
6. **Click Request swap on Java**. The modal asks what skill to offer in return. Submit.
7. **Switch to Alice**, go to `/swaps` → Incoming tab. Show the request. Click Accept.
8. **Mark complete**. Click Leave feedback, give 5 stars, submit.
9. **Visit `/users/<bob's-id>`** — show his rating now reflects Alice's review.

---

## 14. The 60-second deep version

> "I built SkillSwap, a peer-to-peer skill exchange platform. Backend is a stateless REST API in Node.js with Express, talking to MySQL through Sequelize ORM. Authentication is JWT-based with bcrypt-hashed passwords, and role-based access for admin features. The data model has four tables — users, skills, swap_requests, and feedback — connected by foreign keys. The core feature is a state-machine workflow: a user creates a swap request, the receiving user accepts or rejects, and after they exchange skills offline, either party marks it complete. Once completed, both sides can leave a 1–5 star review, which feeds into the user's public rating. The frontend is a React SPA built with Vite. I added production hardening — helmet for HTTP headers, rate limiting on auth endpoints, CORS configuration, and a centralized error handler. The whole thing is structured in layers — routes, controllers, models — so each layer is testable and replaceable."

---

## 15. Files to know cold

If the interviewer asks you to open the code, here's where the substance lives:

- `models/index.js` — all four models and their associations in one place
- `middleware/auth.js` — JWT verification + admin gate
- `controllers/authController.js` — register / login flow
- `controllers/swapRequestController.js` — the workflow logic, all validations
- `controllers/feedbackController.js` — rating rules
- `server.js` — middleware stack and route mounting
- `client/src/context/AuthContext.jsx` — frontend auth state
- `client/src/api/client.js` — fetch wrapper with token injection
- `client/src/pages/Swaps.jsx` — the swap workflow UI

---

**That's the whole project.** Read this once, follow the demo script once, and you'll be able to explain it confidently.
