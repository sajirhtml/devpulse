# DevPulse

[![CI](https://github.com/sajirhtml/devpulse/actions/workflows/ci.yml/badge.svg)](https://github.com/sajirhtml/devpulse/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)

A REST API that lets software teams report bugs, request features, and track them to resolution. It has JWT authentication, role-based access control, and interactive OpenAPI documentation.

Built with **TypeScript**, **Express** and **PostgreSQL**. It uses raw parameterized SQL and no ORM.

**Live demo:** [devpulse-api-x899.onrender.com/docs](https://devpulse-api-x899.onrender.com/docs), interactive API docs where you can call every endpoint from the browser. It runs on Render's free plan, so the first request after a quiet period can take about a minute while the server wakes up.

## Features

- **Authentication:** signup and login with bcrypt-hashed passwords and JWTs
- **Role-based access control:** two roles with different permissions
  - _Contributors_ report issues and can edit their own while they are still `open`
  - _Maintainers_ can edit any issue, move it through `open` → `in_progress` → `resolved`, and delete it
- **Filtering and sorting:** filter issues by type and status, sort newest or oldest first
- **Interactive API docs:** Swagger UI at `/docs`, raw spec at `/openapi.json`
- **Consistent errors:** every response uses the same `{ success, message, data | errors }` envelope
- **Tested:** 39 tests run against an in-memory fake database, so CI needs no Postgres

## Quick start

**Prerequisites:** Node.js 22+ and a PostgreSQL database (local, or hosted on Neon, Supabase, etc.).

```bash
git clone https://github.com/sajirhtml/devpulse.git
cd devpulse
npm install

cp .env.example .env    # then set DATABASE_URL and JWT_SECRET
npm run db:init         # create tables (the server also does this on startup)
npm run dev             # http://localhost:5000, docs at http://localhost:5000/docs
```

### Environment variables

| Variable       | Required | Description                                                                               |
| -------------- | -------- | ----------------------------------------------------------------------------------------- |
| `DATABASE_URL` | yes\*    | Postgres connection string (\*or set `DB_HOST`, `DB_NAME`, etc.). Required in production. |
| `JWT_SECRET`   | yes      | Secret used to sign tokens. The server will not start without it.                         |
| `JWT_EXPIRY`   | no       | Token lifetime, default `7d`                                                              |
| `CORS_ORIGIN`  | no       | Comma-separated allowed origins, default `localhost:3000` and `5173`                      |
| `PORT`         | no       | Default `5000`                                                                            |

## API overview

Full request and response schemas are in the interactive docs at **`/docs`**.

| Method   | Endpoint           | Auth                | Description                                      |
| -------- | ------------------ | ------------------- | ------------------------------------------------ |
| `POST`   | `/api/auth/signup` | none                | Register (`role` defaults to `contributor`)      |
| `POST`   | `/api/auth/login`  | none                | Log in and receive a JWT                         |
| `GET`    | `/api/issues`      | none                | List issues: `?type=bug&status=open&sort=oldest` |
| `GET`    | `/api/issues/:id`  | none                | Get one issue with its reporter                  |
| `POST`   | `/api/issues`      | any user            | Create an issue                                  |
| `PATCH`  | `/api/issues/:id`  | owner or maintainer | Update title, description, type or status        |
| `DELETE` | `/api/issues/:id`  | maintainer          | Delete an issue                                  |

Authenticated requests send the token as `Authorization: Bearer <token>`.

```bash
# Log in, then create an issue
TOKEN=$(curl -s localhost:5000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"jane@example.com","password":"secret123"}' | jq -r .data.token)

curl localhost:5000/api/issues \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Crash on save","description":"The editor crashes every time I save a file.","type":"bug"}'
```

## Design decisions

- **Modular structure.** Each feature (`auth`, `issues`) owns its routes and controller. Cross-cutting concerns (auth, errors, validation) live in `middleware/` and `utils/`, so adding a module doesn't touch existing ones.
- **No N+1 queries.** Listing issues fetches each reporter with a single `LEFT JOIN`, not one extra query per issue. A test checks that exactly one query runs.
- **Defense in depth.** Input is validated in the API, and the database enforces the same rules again with `CHECK` constraints, a foreign key, and a unique email index.
- **Safe failure modes.** All SQL is parameterized. A central error handler logs details on the server and returns a generic `500` to the client, so SQL errors never leak. A missing `JWT_SECRET` stops startup instead of falling back to a default.
- **Testable without a database.** Tests replace `pool.query` with a fake and drive the real Express app through `supertest`. This covers routing, auth, permissions and query shape in a few seconds.

## Database schema

```
users                                   issues
─────────────────────────────           ──────────────────────────────────────────────
id          SERIAL PK                   id           SERIAL PK
name        VARCHAR(255)                title        VARCHAR(150)
email       VARCHAR(255) UNIQUE         description  TEXT  CHECK (length >= 20)
password    VARCHAR(255)  (bcrypt)      type         'bug' | 'feature_request'
role        'contributor' | 'maintainer'status       'open' | 'in_progress' | 'resolved'
created_at  TIMESTAMPTZ                 reporter_id  INT → users(id) ON DELETE CASCADE
updated_at  TIMESTAMPTZ                 created_at / updated_at  TIMESTAMPTZ
```

Indexes on `issues(type)`, `issues(status)`, `issues(reporter_id)` and `issues(created_at DESC)` cover the filter and sort paths.

## Project structure

```
src/
├── app.ts                  Express app: middleware, routes, docs, error handling
├── index.ts                Server entry point (startup checks, listen)
├── config/                 Environment and database pool
├── docs/openapi.ts         OpenAPI 3 spec served at /docs
├── middleware/             JWT authentication, 404 and error handlers
├── modules/
│   ├── auth/               Signup and login
│   └── issues/             Issue CRUD, filtering, permissions
└── utils/                  Validation, response helpers, async wrapper
scripts/init-db.ts          Creates tables, constraints and indexes
tests/                      API and validation tests (node:test + supertest)
```

## Scripts

| Command             | Description                            |
| ------------------- | -------------------------------------- |
| `npm run dev`       | Start with hot reload                  |
| `npm run build`     | Compile TypeScript to `dist/`          |
| `npm start`         | Run the compiled server                |
| `npm run db:init`   | Create the database schema             |
| `npm test`          | Run the test suite                     |
| `npm run lint`      | Lint with ESLint                       |
| `npm run typecheck` | Type-check everything, including tests |
| `npm run format`    | Format with Prettier                   |

## Deployment

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/sajirhtml/devpulse)

**Render + Neon:** the [`render.yaml`](render.yaml) blueprint creates the web service and generates `JWT_SECRET`. For the database, create a free project at [neon.tech](https://neon.tech) (free Neon databases do not expire), copy its connection string, and paste it as `DATABASE_URL` when Render asks. The server creates its tables on startup, so no manual setup is needed. To allow a browser frontend on another domain, set `CORS_ORIGIN` in the dashboard.

**Vercel:** [`vercel.json`](vercel.json) runs the app as a serverless function. Import the repo, set `DATABASE_URL`, `JWT_SECRET` and `CORS_ORIGIN`, then run `npm run db:init` once against the database.

## License

[MIT](LICENSE)
