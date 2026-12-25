# Library Management System (MERN Stack — Day 5)

A clean, modular **Library Management System** initialized with separate **React (Vite)** and **Node.js / Express / MongoDB (Mongoose)** applications, unified root execution via `concurrently`, environment-based Vite `/api` proxying, and centralized error handling.

## Technology Stack

- **Frontend (`client/`)**: React 18, Vite 6, plain CSS with responsive container queries and native HTML `<dialog>` / `<search>` elements
- **Backend (`server/`)**: Node.js (ES Modules), Express 4, Mongoose 8, `cors`, `dotenv`
- **Database**: MongoDB (local or Atlas)
- **Dev Orchestration**: `concurrently` (root `package.json`)

## Project Structure

```text
Libray/
├── client/
│   ├── src/
│   │   ├── api/
│   │   │   ├── http.js               # Shared fetch wrapper using VITE_API_BASE_URL
│   │   │   └── booksApi.js           # Health check & Book CRUD API calls
│   │   ├── components/
│   │   │   ├── BookFormModal.jsx     # Native <dialog> form for add/edit + validation
│   │   │   ├── BookTable.jsx         # Responsive catalog table with edit/delete actions
│   │   │   ├── ConfirmDialog.jsx     # Native <dialog> delete confirmation
│   │   │   ├── HealthPanel.jsx       # Live /api/health diagnostics panel
│   │   │   ├── StatsCards.jsx        # Live catalog summary cards
│   │   │   └── StatusBanner.jsx      # API / MongoDB outage alert banner
│   │   ├── App.jsx                   # Navigation shell & state coordination
│   │   ├── index.css                 # Application styling
│   │   └── main.jsx                  # React entry point
│   ├── .env.example                  # Client env template
│   ├── index.html
│   ├── package.json
│   └── vite.config.js                # Dev server & /api proxy configuration
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                 # Centralized Mongoose connect/disconnect/status helpers
│   │   ├── controllers/
│   │   │   ├── bookController.js     # Book CRUD + search handlers
│   │   │   └── healthController.js   # Health-check handler
│   │   ├── middleware/
│   │   │   ├── dbCheck.js            # Fails fast with 503 when MongoDB is disconnected
│   │   │   ├── errorHandler.js       # Centralized error-handling middleware
│   │   │   ├── notFound.js           # 404 handler for undefined routes
│   │   │   └── validateBook.js       # Input & ObjectId validation middleware
│   │   ├── models/
│   │   │   └── Book.js               # Mongoose Book schema (normalized unique ISBN)
│   │   ├── routes/
│   │   │   ├── bookRoutes.js         # /api/books router
│   │   │   └── healthRoutes.js       # /api/health router
│   │   ├── utils/
│   │   │   ├── AppError.js           # Operational error class with HTTP status code
│   │   │   └── asyncHandler.js       # Async wrapper forwarding rejections to next(err)
│   │   ├── app.js                    # Express middleware & route wiring
│   │   └── index.js                  # Entrypoint: env loading, DB connect, error guards, shutdown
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
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/library_management_day5` | MongoDB connection string (local or Atlas) |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |

### Client (`client/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | Base URL used by `client/src/api/http.js` (relative path routes through Vite proxy in dev) |
| `VITE_API_PROXY_TARGET` | `http://localhost:5000` | Target backend URL read **only** by `client/vite.config.js` |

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
| `GET` | `/api/health` | Server uptime & live MongoDB connection state | `200` (`status: "ok"` or `"degraded"`) | — |
| `GET` | `/api/books` | List all books (optional `?search=` matches `title` or `author`) | `200` | `503` |
| `GET` | `/api/books/:id` | Get a single book by MongoDB ObjectId | `200` | `400`, `404`, `503` |
| `POST` | `/api/books` | Create a new book | `201` | `400`, `409` (duplicate ISBN), `503` |
| `PUT` | `/api/books/:id` | Update one or more fields of a book | `200` | `400`, `404`, `409`, `503` |
| `DELETE` | `/api/books/:id` | Delete a book by ID | `200` | `400`, `404`, `503` |

### Book Model Fields

```json
{
  "title": "Clean Code",
  "author": "Robert C. Martin",
  "isbn": "978-0-13-235088-4",
  "category": "Computer Science",
  "availableCopies": 4
}
```

- `isbn` is normalized (spaces and hyphens stripped, uppercased) and validated as ISBN-10 or ISBN-13, with a unique index.
- `availableCopies` must be a whole number (`>= 0`).

### Testing in Postman

1. `GET http://localhost:5000/api/health` — verify server and MongoDB status.
2. `GET http://localhost:5173/api/health` — verify the Vite proxy forwards `/api` requests.
3. `POST http://localhost:5000/api/books` — create a book with the JSON body above.
4. Repeat the `POST` with the same ISBN (with or without hyphens) — expect `409 Conflict`.
5. `POST` with missing fields, negative `availableCopies`, or malformed JSON — expect `400 Bad Request`.
6. `GET http://localhost:5000/api/books?search=Martin` — verify search by author (or title).
7. `GET http://localhost:5000/api/books/not-an-id` — expect `400 Bad Request`.
8. `GET http://localhost:5000/api/does-not-exist` — expect `404 Not Found`.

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
   - Logs method, URL, status code, error name, and message on the server.
   - Hides stack traces and unexpected internal error messages when `NODE_ENV=production`.
4. **404 & process-level safety (`middleware/notFound.js`, `src/index.js`)**
   - Unmatched routes return JSON `404` errors.
   - `uncaughtException`, `unhandledRejection`, `EADDRINUSE`, and `SIGINT`/`SIGTERM` graceful shutdown are all handled explicitly.

## Important Design Decisions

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
