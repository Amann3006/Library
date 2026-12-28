# Library Management System (MERN Stack — Day 5)

A clean, modular **Library Management System** initialized with separate **React (Vite)** and **Node.js / Express / MongoDB (Mongoose)** applications, unified root execution via `concurrently`, environment-based Vite `/api` proxying, and centralized error handling.

## Technology Stack

- **Frontend (`client/`)**: React 18, Vite 6, Axios, Tailwind CSS v4 (`@tailwindcss/vite`), Vitest + React Testing Library
- **Backend (`server/`)**: Node.js (ES Modules), Express 4, Mongoose 8, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `helmet`, `express-rate-limit`, `cors`, `dotenv`, Vitest
- **Database**: MongoDB (local or Atlas)
- **Dev Orchestration**: `concurrently` (root `package.json`)

## Project Structure

```text
Libray/
├── client/
│   ├── src/
│   │   ├── api/
│   │   │   ├── http.js               # Shared Axios instance, interceptors & AbortController helper
│   │   │   └── booksApi.js           # Legacy health/book helper (kept for compatibility)
│   │   ├── config/
│   │   │   └── env.js                # Centralized Vite env config (base URL, timeout, debounce, toast)
│   │   ├── context/
│   │   │   ├── AuthContext.jsx       # Session state & /api/auth/me check with AbortController
│   │   │   └── LibraryContext.jsx    # Synced books/members/health state & CRUD mutations
│   │   ├── services/
│   │   │   ├── authService.js        # Login, signup, logout & /auth/me (Axios)
│   │   │   ├── bookService.js        # Books CRUD, search & health check (Axios + signal)
│   │   │   └── memberService.js      # Members CRUD via /api/members (Axios + signal)
│   │   ├── utils/
│   │   │   └── validateBookForm.js   # Pure strict validator shared by BookForm & tests
│   │   ├── components/
│   │   │   ├── BookCard.jsx          # Reusable card & table-row renderer + availability badge
│   │   │   ├── BookForm.jsx          # Native <dialog> Add/Edit form with strict validation
│   │   │   ├── BookTable.jsx         # Responsive table/card-grid wrapper rendering BookCard
│   │   │   ├── ConfirmDialog.jsx     # Native <dialog> delete confirmation
│   │   │   ├── DashboardStats.jsx    # Total Books, Available, Issued & Registered Members
│   │   │   ├── HealthPanel.jsx       # Live /api/health diagnostics panel
│   │   │   ├── Loading.jsx           # Reusable spinner/loading state
│   │   │   ├── Navbar.jsx            # Top page header with Refresh & + Add Book actions
│   │   │   ├── SearchBar.jsx         # Search input, category filter & Clear button
│   │   │   ├── Sidebar.jsx           # Navigation sidebar & live MongoDB status dot
│   │   │   └── StatusBanner.jsx      # API / MongoDB outage alert banner
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx         # Overview page (stats + search + recent books)
│   │   │   ├── Books.jsx             # Full catalog page with Table/Cards layout toggle
│   │   │   └── Members.jsx           # Live /api/members registration & management page
│   │   ├── tests/
│   │   │   ├── setup.js              # jest-dom & jsdom <dialog> mocks
│   │   │   ├── validateBookForm.test.js
│   │   │   └── dashboard.components.test.jsx
│   │   ├── App.jsx                   # Owns shared state & passes props/callbacks down
│   │   ├── index.css                 # Tailwind CSS v4 (@import "tailwindcss") & theme tokens
│   │   └── main.jsx                  # React entry point
│   ├── .env.example                  # Client env template
│   ├── index.html
│   ├── package.json
│   └── vite.config.js                # @tailwindcss/vite, /api proxy & Vitest jsdom config
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                 # Centralized Mongoose connect/disconnect/status helpers
│   │   ├── controllers/
│   │   │   ├── bookController.js     # Book CRUD + search handlers
│   │   │   ├── healthController.js   # Health-check handler
│   │   │   └── memberController.js   # Member CRUD + search/filter handlers
│   │   ├── middleware/
│   │   │   ├── dbCheck.js            # Fails fast with 503 when MongoDB is disconnected
│   │   │   ├── errorHandler.js       # Centralized error-handling middleware
│   │   │   ├── notFound.js           # 404 handler for undefined routes
│   │   │   ├── validateBook.js       # Book & ObjectId validation middleware
│   │   │   └── validateMember.js     # Member validation middleware
│   │   ├── models/
│   │   │   ├── Book.js               # Mongoose Book schema + virtuals + indexes
│   │   │   └── Member.js             # Mongoose Member schema + virtuals + indexes
│   │   ├── routes/
│   │   │   ├── bookRoutes.js         # /api/books router
│   │   │   ├── healthRoutes.js       # /api/health router
│   │   │   └── memberRoutes.js       # /api/members router
│   │   ├── utils/
│   │   │   ├── AppError.js           # Operational error class with HTTP status code
│   │   │   ├── asyncHandler.js       # Async wrapper forwarding rejections to next(err)
│   │   │   └── logger.js             # Timestamped structured logger with redaction
│   │   ├── app.js                    # Express middleware & route wiring
│   │   └── index.js                  # Entrypoint: env loading, DB connect, error guards, shutdown
│   ├── tests/
│   │   ├── helpers/testDb.js         # Isolated test DB helper (library_management_day6_test)
│   │   ├── book.schema.test.js       # Book schema & edge-case tests
│   │   ├── member.schema.test.js     # Member schema & edge-case tests
│   │   └── api.integration.test.js   # End-to-end API & virtual serialization tests
│   ├── vitest.config.js              # Vitest runner configuration
│   ├── .env.example                  # Server env template
│   ├── .env                          # Local non-secret config (gitignored)
│   └── package.json
│
├── .gitignore
├── package.json                      # Root scripts (concurrently)
└── README.md
```

## Installation

1. Install dependencies for root, server, and client in one command:

   ```bash
   npm run install:all
   ```

   Or install each package manually:

   ```bash
   npm install
   npm --prefix server install
   npm --prefix client install
   ```

## Environment Variable Setup

Actual `.env` files are excluded by `.gitignore`. Copy the example templates if setting up a fresh clone:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### Server (`server/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | Port for the Express API server |
| `NODE_ENV` | `development` | Set to `production` to hide stack traces and internal error details |
| `LOG_LEVEL` | `http` | Log verbosity: `error`, `warn`, `info`, or `http` |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/library_management_day5` | MongoDB connection string (local or Atlas) |
| `JWT_SECRET` | *(required, >= 16 chars)* | Long random secret used to sign/verify JWTs (never commit!) |
| `JWT_EXPIRES_IN` | `1d` | JWT & cookie lifetime (`s`, `m`, `h`, or `d`) |
| `AUTH_COOKIE_NAME` | `library_auth_token` | Name of the HTTP-only auth cookie |
| `CLIENT_URL` | `http://localhost:5173` | Allowed credentialed CORS origin(s), comma-separated (falls back to `CLIENT_ORIGIN`) |
| `CROSS_ORIGIN_COOKIES` | `false` | Set `true` in cross-origin HTTPS production deploys (`SameSite=None; Secure`) |
| `AUTH_RATE_LIMIT_WINDOW_MS` | `900000` | Rate-limit window for login/signup (default 15 minutes) |
| `AUTH_RATE_LIMIT_MAX` | `25` | Max login/signup requests per IP per window |

### Client (`client/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | Base URL read by `client/src/config/env.js` (relative path routes through Vite proxy in dev) |
| `VITE_API_PROXY_TARGET` | `http://localhost:5000` | Target backend URL read **only** by `client/vite.config.js` |
| `VITE_API_TIMEOUT_MS` | `10000` | Axios request timeout in milliseconds |
| `VITE_SEARCH_DEBOUNCE_MS` | `250` | Debounce delay before issuing book search requests |
| `VITE_TOAST_DURATION_MS` | `4000` | Auto-dismiss duration for toast notifications |

## Running Client and Server Together

From the project root:

```bash
npm run dev
```

This runs `concurrently` to start both apps at once:
- **Express API**: `http://localhost:5000` (`node --watch src/index.js`)
- **React + Vite UI**: `http://localhost:5173` (forwards `/api/*` requests to `VITE_API_PROXY_TARGET`)

Other helpful scripts:
- `npm run dev:server` — run only the backend
- `npm run dev:client` — run only the frontend
- `npm run build` — build the production frontend bundle in `client/dist/`
- `npm start` — start the backend without watch mode

## API Endpoints

Base path: `/api` (accessible directly on `http://localhost:5000/api` or through the Vite proxy at `http://localhost:5173/api`).

| Method | Endpoint | Description | Success | Common Errors |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | Server uptime & live MongoDB connection state (public) | `200` (`ok` / `degraded`) | — |
| `POST` | `/api/auth/signup` | Register user (`role: "member"`), set HTTP-only JWT cookie (rate-limited) | `201` | `400`, `409`, `429`, `503` |
| `POST` | `/api/auth/login` | Verify credentials via bcrypt, set HTTP-only JWT cookie (rate-limited) | `200` | `400`, `401`, `403`, `429`, `503` |
| `POST` | `/api/auth/logout` | Clear HTTP-only authentication cookie | `200` | — |
| `GET` | `/api/auth/me` | Return current authenticated user profile | `200` | `401`, `403`, `503` |
| `GET` | `/api/books` | List all books (auth required; optional `?search=`) | `200` | `401`, `503` |
| `GET` | `/api/books/:id` | Get a single book (auth required) | `200` | `400`, `401`, `404`, `503` |
| `POST` | `/api/books` | Create a book (`admin` or `librarian`) | `201` | `400`, `401`, `403`, `409`, `503` |
| `PUT` | `/api/books/:id` | Update a book (`admin` or `librarian`) | `200` | `400`, `401`, `403`, `404`, `409`, `503` |
| `DELETE` | `/api/books/:id` | Delete a book (`admin` only) | `200` | `400`, `401`, `403`, `404`, `503` |
| `GET` | `/api/members` | List all members (`admin` or `librarian`) | `200` | `401`, `403`, `503` |
| `GET` | `/api/members/:id` | Get a single member (`admin` or `librarian`) | `200` | `400`, `401`, `403`, `404`, `503` |
| `POST` | `/api/members` | Register a member (`admin` or `librarian`) | `201` | `400`, `401`, `403`, `409`, `503` |
| `PUT` | `/api/members/:id` | Update a member (`admin` or `librarian`) | `200` | `400`, `401`, `403`, `404`, `409`, `503` |
| `DELETE` | `/api/members/:id` | Delete a member (`admin` only) | `200` | `400`, `401`, `403`, `404`, `503` |
| `GET` | `/api/borrows` | List borrowing history populated with Book & Member (`admin`/`librarian`; optional `?status=`, `?bookId=`, `?memberId=`) | `200` | `400`, `401`, `403`, `503` |
| `POST` | `/api/borrows` | Issue a book atomically (`admin`/`librarian`; decrements `availableCopies`) | `201` | `400`, `401`, `403`, `404`, `409`, `503` |
| `PATCH` | `/api/borrows/:id/return` | Return an active borrow (`admin`/`librarian`; restores `availableCopies`) | `200` | `400`, `401`, `403`, `404`, `409`, `503` |

## MongoDB Relationships & Borrowing Workflow (Day 8)

```text
Book (1) ◄──────── BorrowRecord.book (ObjectId ref) ────────► (*) BorrowRecord
Member (1) ◄────── BorrowRecord.member (ObjectId ref) ──────► (*) BorrowRecord
```

- **Auto-generated `Member.membershipId`:** Format `MEM-YYYY-XXXXXX`, `unique: true` + `sparse: true` so legacy member records stay valid.
- **`BorrowRecord` (`server/src/models/BorrowRecord.js`):** Stores `book`, `member`, `issueDate`, `dueDate` (must be after `issueDate`), `returnDate`, `status` (`borrowed` / `returned`), and virtuals `isOverdue` and `displayStatus` (`Borrowed` / `Overdue` / `Returned`).
- **Atomic safety & duplicate prevention:**
  - Partial unique index `{ book: 1, member: 1 }` with `{ status: 'borrowed' }` prevents the same member from borrowing the same book twice at once, while allowing re-borrowing after returning.
  - `POST /api/borrows` uses atomic `Book.findOneAndUpdate({ _id, availableCopies: { $gt: 0 } }, { $inc: { availableCopies: -1 } })` and rolls back on any `BorrowRecord` creation error.
  - `GET /api/borrows`, `POST /api/borrows`, and `PATCH /api/borrows/:id/return` all use Mongoose `.populate()` to return rich `book` and `member` info alongside the updated `book` document so `LibraryContext` updates both lists in a single round trip.

## GitHub Actions CI/CD (`.github/workflows/ci.yml`)

- Runs automatically on every `push` to `main` and every `pull_request` targeting `main`.
- **Job 1 (`backend-tests`):** Starts a `mongo:7` service container with health checks, runs `npm ci` in `server/`, and executes `npm test` (with CI-only test env vars).
- **Job 2 (`frontend-tests-and-build`):** Runs `npm ci`, `npm test`, and `npm run build` in `client/`.
- Any failing test or build error fails the workflow immediately.

## Authentication & Security Architecture (Day 7)

### JWT & HTTP-Only Cookie Flow

```text
React Login/Signup (credentials: 'include')
  → Vite /api proxy → Express (helmet + authRateLimiter + validateAuth)
  → bcrypt verify/hash → sign JWT ({ sub: user._id, role: user.role })
  → Set HTTP-only cookie (never localStorage / sessionStorage)
  → AuthContext restores session on load via GET /api/auth/me
  → ProtectedRoute guards Dashboard / Books / Members / Health
  → Express authenticate & authorize(...roles) guard every protected endpoint
```

### Key Auth & Security Design Decisions

- **Centralized environment config (`server/src/config/env.js`):** Calls `validateEnv()` on startup (fails fast if `JWT_SECRET` is missing or too short) and centralizes cookie settings: `httpOnly: true`, `sameSite: 'lax'`, `secure: false` on local dev; `secure: true` (plus `sameSite: 'none'` when `CROSS_ORIGIN_COOKIES=true`) in production.
- **No JWT in browser storage or React Context:** Only the safe user profile (`_id`, `name`, `email`, `role`, `isActive`) is stored in `AuthContext`. The JWT stays inside the HTTP-only cookie, eliminating XSS token theft via `localStorage`.
- **No privilege escalation on public signup:** `POST /api/auth/signup` ignores any client-supplied `role` and always assigns `role: "member"`. Elevated roles (`librarian`, `admin`) must be provisioned securely in MongoDB or by an admin script.
- **Password & secret hygiene:** `User.password` uses `select: false`, hashes via `bcryptjs` (`12` salt rounds) in `pre('save')`, and is stripped in `toJSON`/`toObject`. `logger.js` automatically redacts `password`, `token`, `authorization`, `cookie`, `jwt`, `secret`, and MongoDB URI credentials.
- **Defense in depth:** `helmet()`, `express-rate-limit` on `/api/auth/signup` and `/api/auth/login`, credentialed CORS locked to `CLIENT_URL`, and server-side `authorize()` checks mean frontend route hiding is strictly UX — the backend enforces real security.

## Mongoose Schemas (Day 6)

### Book Schema (`server/src/models/Book.js`)

| Field | Type | Rules & Validation | Index |
| --- | --- | --- | --- |
| `title` | `String` | Required, trimmed, length `1–200` | `{ title: 1 }` |
| `author` | `String` | Required, trimmed, length `1–150` | `{ author: 1 }` |
| `isbn` | `String` | Required, trimmed, normalized (spaces/hyphens removed, uppercased), ISBN-10/ISBN-13, max `13` chars | Unique `{ isbn: 1 }` |
| `category` | `String` | Required, trimmed, length `1–80` | `{ category: 1 }` |
| `totalCopies` | `Number` | Required, integer, min `1`, max `10000` | — |
| `availableCopies` | `Number` | Required, integer, min `0`, max `10000`, custom rule: `availableCopies <= totalCopies` | — |
| `publishedYear` | `Number` | Optional, integer, between `1450` and `currentYear + 1` | — |

- **Virtual (`availabilityStatus`)**: `"Out of Stock"` when `availableCopies === 0`, `"Partially Available"` when `availableCopies < totalCopies`, otherwise `"Available"`.
- **Instance Method**: `book.hasAvailableCopies()` returns `this.availableCopies > 0`.

### Member Schema (`server/src/models/Member.js`)

| Field | Type | Rules & Validation | Index |
| --- | --- | --- | --- |
| `name` | `String` | Required, trimmed, length `2–120` | — |
| `email` | `String` | Required, trimmed, lowercased, email regex, max `254` chars | Unique `{ email: 1 }` |
| `phone` | `String` | Optional, trimmed, max `20` chars, matches `/^\+?[\d\s()-]{7,20}$/` | — |
| `membershipType` | `String` | Required, lowercased, enum `student` / `regular` / `premium`, default `regular` | `{ membershipType: 1 }` |
| `isActive` | `Boolean` | Default `true` | `{ isActive: 1 }` |

- **Virtual (`membershipStatus`)**: `"Active Member"` when `isActive === true`, otherwise `"Inactive Member"`.
- **Instance Method**: `member.isMembershipActive()` returns `Boolean(this.isActive)`.

### Schema Options, Virtuals & Unique Indexes

- **Options**: Both schemas enable `timestamps: true` (`createdAt`, `updatedAt`), `versionKey: false`, `id: false`, `toJSON: { virtuals: true }`, and `toObject: { virtuals: true }`.
- **Virtuals vs. Database Fields**: Actual schema fields are persisted to MongoDB documents. Virtual properties (`availabilityStatus`, `membershipStatus`) are **computed dynamically at read/serialization time** and are never stored in MongoDB — avoiding stale derived state and duplicate storage. (Controllers return hydrated Mongoose documents rather than `.lean()` objects so virtuals serialize into JSON responses.)
- **Unique Indexes vs. Validators**: Mongoose's `unique: true` is **not** a normal schema validator — it tells MongoDB to build a unique index (`{ isbn: 1 }`, `{ email: 1 }`). Duplicate inserts throw MongoDB error code `11000`, which `errorHandler.js` maps to `409 Conflict`. Both indexes are initialized via `Promise.all([Book.init(), Member.init()])` before the server begins accepting requests.

### Running Automated Tests (Backend & Frontend)

```bash
npm test              # Runs both server (41 tests) and client (22 tests) Vitest suites
npm run test:server   # Backend schema, JWT auth, RBAC, borrowing & API integration tests
npm run test:client   # Frontend AuthContext, LibraryContext, Borrowing, Axios & UI tests
```

## Context State & Hook Sync Notes (Day 7)

- **Shared Axios client (`client/src/api/http.js`):** Configures `baseURL` from `client/src/config/env.js`, `timeout`, and `withCredentials: true` (HTTP-only cookies). A response interceptor normalizes canceled requests, timeouts (`408`), offline/backend-down errors (`0`), invalid non-JSON responses, and HTTP errors (`400`/`401`/`403`/`409`/`500`) into `ApiError`.
- **`AbortController` cleanup:** `AuthContext` and `LibraryContext` pass `controller.signal` into every `useEffect` fetch and abort in-flight requests on unmount or when a newer search supersedes an older one, preventing stale state overwrites and unmounted state updates.
- **No duplicate API calls on filter changes:** `LibraryContext` only re-fetches `GET /api/books` when the debounced `searchQuery` changes. Category filtering runs purely via `useMemo` on already-fetched records.
- **Immediate state synchronization:** `addBook`, `editBook`, `removeBook`, `addMember`, `toggleMemberActive`, and `removeMember` update context state directly from authoritative backend JSON responses (including Mongoose virtuals like `availabilityStatus` and `membershipStatus`) without redundant full refetches.

## Frontend Architecture & Component Hierarchy (Day 6)

```text
App (owns books, allBooks, members, health, search, category, modals & toast via useState)
 ├── Sidebar        (activeView, onSelectView, health, healthError)
 ├── Navbar         (title, subtitle, onRefresh, onPrimaryAction, refreshing)
 ├── StatusBanner   (health, healthError, onRefresh)
 ├── Dashboard      (DashboardStats + SearchBar + recent BookTable -> BookCard)
 ├── Books          (SearchBar + category filter + Table/Cards toggle + BookTable -> BookCard)
 ├── Members        (register form + live /api/members table + toggle active & delete)
 ├── HealthPanel    (live /api/health JSON & uptime diagnostics)
 ├── BookForm       (native <dialog> Add/Edit modal using validateBookForm.js)
 └── ConfirmDialog  (native <dialog> delete confirmation for books and members)
```

### Props & State Flow

- State lives in `App.jsx` (`useState`) as the single source of truth — no Redux or external state library needed.
- Data flows **down** via props (`books`, `members`, `health`, `searchValue`, `categoryValue`).
- User actions flow **up** via callback props (`onSearchChange`, `onCategoryChange`, `onEditBook`, `onDeleteBook`, `onSubmit`, `onToggleActive`).
- `DashboardStats` derives **Total Books**, **Available Copies**, **Issued Books** (`max(0, totalCopies - availableCopies)`), and **Registered Members** (`members.length` from `/api/members`) directly from live API data.
- `BookCard` is reused in both table rows (`variant="row"`) and mobile/grid cards (`variant="card"`), displaying the Mongoose `availabilityStatus` virtual (`Available`, `Partially Available`, `Out of Stock`).

### Tailwind CSS v4 Setup

- Configured natively via `@tailwindcss/vite` in `client/vite.config.js` and `@import "tailwindcss";` in `client/src/index.css` — no separate `tailwind.config.js` or PostCSS config required.
- Custom `@theme` tokens preserve the warm library palette (`parchment`, `surface`, `subtle`, `hairline`, `ink`, `forest`, `forest-tint`).

### Frontend Input Validation & Error States

- `client/src/utils/validateBookForm.js` enforces strict types, required fields, max lengths, ISBN-10/ISBN-13 format, non-negative integer `availableCopies`, `totalCopies >= 1`, `availableCopies <= totalCopies`, and optional `publishedYear` bounds. Backend validation remains the final source of truth.
- `BookForm` validates on `blur` and `submit`, clears field errors as the user fixes them, focuses the first invalid input, and maps backend `details` (such as duplicate ISBN `409`) back onto the relevant field.
- Every view handles **loading** (`Loading.jsx`), **empty**, **error** (with retry button), **success/error toast**, and **delete confirmation** (`ConfirmDialog.jsx`) gracefully.

### Example Book Payload

```json
{
  "title": "Clean Code",
  "author": "Robert C. Martin",
  "isbn": "978-0-13-235088-4",
  "category": "Computer Science",
  "totalCopies": 5,
  "availableCopies": 4,
  "publishedYear": 2008
}
```

### Testing in Postman

**Success cases:**
1. `GET http://localhost:5000/api/health` — verify server and MongoDB status (`200`, `status: "ok"`).
2. `GET http://localhost:5173/api/health` — verify Vite proxy forwarding (`200`).
3. `POST http://localhost:5000/api/books` — create a book with valid JSON (`201`, ISBN normalized).
4. `GET http://localhost:5000/api/books` — list all books (`200`). Also try `?search=Martin` to filter by title or author.
5. `GET http://localhost:5000/api/books/:id` — fetch the created book by its MongoDB `_id` (`200`).
6. `PUT http://localhost:5000/api/books/:id` — update fields such as `{ "availableCopies": 6 }` (`200`).
7. `DELETE http://localhost:5000/api/books/:id` — delete the created book (`200`).

**Failure cases (verify server stays running after each):**
1. Missing required fields (`POST` `{ "title": "Only Title" }`) → `400 Bad Request` with `details`.
2. Invalid ISBN (`POST` with `"isbn": "12345"`) → `400 Bad Request`.
3. Duplicate ISBN (repeat `POST` with the same ISBN, with or without hyphens) → `409 Conflict`.
4. Negative `availableCopies` (`POST` with `"availableCopies": -3`) → `400 Bad Request`.
5. Invalid MongoDB ObjectId (`GET /api/books/invalid-id-123`) → `400 Bad Request`.
6. Nonexistent book ID (`GET /api/books/000000000000000000000000`) → `404 Not Found`.
7. Malformed JSON body (`POST` `{bad json` with `Content-Type: application/json`) → `400 Bad Request`.
8. Undefined API route (`GET /api/does-not-exist`) → `404 Not Found`.
9. Database connection failure (start backend with an unreachable `MONGODB_URI`) → `/api/health` returns `200` (`status: "degraded"`), `/api/books` returns `503 Service Unavailable`.

## Validation Strategy

- Request validation lives in reusable middleware inside `server/src/middleware/validateBook.js` (`validateObjectId`, `validateCreateBook`, `validateUpdateBook`).
- Validates required fields (`title`, `author`, `isbn`, `category`, `availableCopies`), normalizes ISBN (removes hyphens/spaces, uppercases) and checks ISBN-10/ISBN-13 format, enforces non-negative integer `availableCopies`, rejects invalid ObjectIds, and blocks empty `PUT` payloads.
- Schema-level rules in `server/src/models/Book.js` act as a second line of defense at the database layer.

## Error-Handling Strategy

1. **Graceful MongoDB failures (`config/db.js`, `middleware/dbCheck.js`)**
   - `connectDB()` catches initial connection errors and logs clear diagnostic messages instead of crashing the server.
   - `GET /api/health` stays reachable and reports `status: "degraded"` with `database.connected: false`.
   - `requireDatabase` guards `/api/books` routes so requests fail fast with `503 Service Unavailable` when MongoDB is disconnected.
2. **Input & route validation (`middleware/validateBook.js`, `models/Book.js`)**
   - Rejects invalid ObjectIds, missing required fields, malformed ISBNs, negative/non-integer copy counts, and empty `PUT` bodies with `400 Bad Request` and a structured `details` array.
3. **Centralized error middleware (`middleware/errorHandler.js`)**
   - Translates `AppError`, Mongoose `ValidationError` (`400`), `CastError` (`400`), duplicate key `11000` (`409` Conflict for duplicate ISBN), malformed JSON (`400`), payload too large (`413`), and CORS rejections (`403`) into consistent JSON:
     ```json
     {
       "success": false,
       "message": "A book with ISBN \"9780132350884\" already exists.",
       "details": [{ "field": "isbn", "message": "..." }]
     }
     ```
   - Uses `logger.error()` for `5xx`/unexpected errors and `logger.warn()` for expected `4xx` client errors, including timestamp, HTTP method, URL, and status code.
   - Guards with `res.headersSent` and hides stack traces and unexpected internal error messages when `NODE_ENV=production`.
4. **404 & process-level safety (`middleware/notFound.js`, `src/index.js`)**
   - Unmatched routes return JSON `404` errors.
   - `uncaughtException`, `unhandledRejection`, `EADDRINUSE`, and `SIGINT`/`SIGTERM` graceful shutdown are all handled explicitly.

## Logging Strategy

- Centralized in `server/src/utils/logger.js` with zero external dependencies (can later be swapped for Winston or Pino without changing callers).
- **Consistent format:** `[ISO-TIMESTAMP] [LEVEL] Message | {metadata}`.
- **Log levels:** `error` (failures, DB outages, 5xx), `warn` (disconnects, 4xx client errors), `info` (startup, shutdown, index verification), and `http` (method, URL, status code, duration in ms). Controlled via `LOG_LEVEL`.
- **Security hygiene:** Automatically redacts MongoDB URI credentials (`mongodb+srv://***:***@...`) and sensitive metadata keys (`password`, `token`, `authorization`, `secret`, `cookie`, `mongodb_uri`, `apiKey`), and suppresses stack traces when `NODE_ENV=production`.

## Important Design Decisions

- **Why routes and controllers are separated:** Route files (`routes/`) declare URL paths, HTTP methods, and middleware order, while controllers (`controllers/`) contain the database and business logic. This keeps endpoints scannable, reusable, and easier to test.
- **Why validation middleware is reusable:** Putting validation in `middleware/validateBook.js` keeps controllers focused on business logic, avoids duplicating checks across endpoints, and ensures consistent `400` JSON responses.
- **Why global error handling is important:** A single 4-argument Express error middleware (`middleware/errorHandler.js`) prevents unhandled errors from crashing the server, standardizes HTTP status codes and JSON error shapes, and ensures production responses never leak stack traces or internal details.
- **Why ISBN should be unique:** ISBN uniquely identifies a book edition. Normalizing hyphens/spaces and enforcing a unique MongoDB index prevents duplicate catalog entries and returns a clear `409 Conflict`.
- **Why errors should be logged:** Structured server-side logs (timestamps, method, URL, status code, error name/message) let developers diagnose outages, bad requests, and production bugs without exposing sensitive details to users.
- **Separate `library_management_day5` database name:** During local testing, an existing `library_management` MongoDB database already contained prior collections (`books`, `borrows`, `users`) with a legacy uppercase `ISBN_1` unique index. Using `library_management_day5` keeps that existing data untouched while giving this project a clean schema and index layout.
- **No hardcoded backend URLs in React:** Frontend API helpers read `VITE_API_BASE_URL` (default `/api`). Only `client/vite.config.js` reads `VITE_API_PROXY_TARGET` to forward `/api` traffic in development.
- **Calling `Book.init()` after `connectDB()`:** Ensures the unique `isbn` index is built before the server accepts requests on a brand-new database (preventing a race condition where an immediate duplicate insert could slip past before background index creation completes).
- **`requireDatabase` middleware over global `bufferCommands: false`:** Disabling Mongoose command buffering globally breaks `Book.init()` / `createCollection` timing during startup in Mongoose 8. Keeping default buffering and guarding `/api/books` with `requireDatabase` gives both reliable index initialization and fast `503` responses during outages.
- **Decoupled `app.js` and `index.js`:** Express middleware and route registration live in `server/src/app.js`, while environment loading, DB connection, and HTTP listening live in `server/src/index.js`.
- **Native accessible UI primitives:** Modals use `<dialog>` opened via `showModal()`, search uses `<search>`, and the book catalog table uses a container-query stacked layout for narrow viewports.
- **Scope kept focused for Day 5:** Authentication, borrowing/returning workflows, and user management are intentionally deferred to later days.

## Verification Summary

All automated checks were executed against this repository:
- `npm run build` (Vite production build) succeeded cleanly.
- `npm run dev` started both Express (`localhost:5000`) and Vite (`localhost:5173`) concurrently.
- Verified `GET /api/health` both directly and via the Vite `/api` proxy (`200`).
- Verified full Book CRUD (`POST`, `GET`, `GET ?search=`, `PUT`, `DELETE`) against live MongoDB (`library_management_day5`), plus ISBN normalization.
- Verified error responses: duplicate ISBN (`409`), invalid book payload (`400` with `details`), malformed JSON (`400`), empty `PUT` body (`400`), invalid ObjectId (`400`), missing book ID (`404`), and undefined route (`404`).
- Verified MongoDB outage behavior with an unreachable URI in `NODE_ENV=production`: server stayed alive, `/api/health` reported `status: "degraded"`, `/api/books` returned `503`, and no stack trace was exposed.
