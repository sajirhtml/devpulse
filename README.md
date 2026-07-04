# 🚼 DevPulse - Issue & Feature Tracker API

A collaborative platform for software teams to report bugs, suggest features, and coordinate resolutions.

## 📋 Features

- ✅ User authentication with JWT tokens
- ✅ Two user roles: Contributor and Maintainer
- ✅ Create, read, update, and delete issues
- ✅ Filter issues by type and status
- ✅ Sort issues by date (newest/oldest)
- ✅ Secure password hashing with bcrypt
- ✅ Role-based access control
- ✅ RESTful API design

## 🛠️ Technology Stack

- **Runtime**: Node.js 24.x+
- **Language**: TypeScript 5.3+
- **Framework**: Express.js 4.18+
- **Database**: PostgreSQL
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcrypt

## 📦 Prerequisites

Before you begin, ensure you have:

- Node.js 24.x or higher installed
- PostgreSQL database running locally or in the cloud
- npm or yarn package manager

## 🚀 Quick Start

### 1. Clone & Install

```bash
# Clone the repository
git clone https://github.com/yourusername/devpulse.git
cd devpulse

# Install dependencies
npm install
```

### 2. Environment Setup

Copy `.env.example` to `.env` and fill in your database credentials:

```bash
cp .env.example .env
```

**Edit `.env`:**

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=devpulse
DB_USER=postgres
DB_PASSWORD=your_password
PORT=5000
NODE_ENV=development
JWT_SECRET=your_super_secret_key_change_this_in_production
JWT_EXPIRY=7d
```

### 3. Initialize Database

Create the tables and indexes:

```bash
npx ts-node scripts/init-db.ts
```

This will create:
- `users` table (with auto-incrementing ID, email uniqueness constraint)
- `issues` table (with type and status enums)
- Performance indexes

### 4. Start Development Server

```bash
npm run dev
```

Server will run at `http://localhost:5000`

## 🌐 API Endpoints

### Authentication Module

#### 1️⃣ User Registration

```http
POST /api/auth/signup
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john.doe@devpulse.com",
  "password": "securePassword123",
  "role": "contributor"
}
```

**Response (201 Created):**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@devpulse.com",
    "role": "contributor",
    "created_at": "2026-01-20T09:00:00Z",
    "updated_at": "2026-01-20T09:00:00Z"
  }
}
```

#### 2️⃣ User Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john.doe@devpulse.com",
  "password": "securePassword123"
}
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john.doe@devpulse.com",
      "role": "contributor",
      "created_at": "2026-01-20T09:00:00Z",
      "updated_at": "2026-01-20T09:00:00Z"
    }
  }
}
```

### Issues Module

#### 3️⃣ Create Issue (Authenticated)

```http
POST /api/issues
Authorization: <JWT_TOKEN>
Content-Type: application/json

{
  "title": "Database connection timeout under load",
  "description": "Pool exhausts after 50+ concurrent queries, causing 500 errors",
  "type": "bug"
}
```

**Response (201 Created):**

```json
{
  "success": true,
  "message": "Issue created successfully",
  "data": {
    "id": 45,
    "title": "Database connection timeout under load",
    "description": "Pool exhausts after 50+ concurrent queries, causing 500 errors",
    "type": "bug",
    "status": "open",
    "reporter_id": 1,
    "created_at": "2026-01-20T10:30:00Z",
    "updated_at": "2026-01-20T10:30:00Z"
  }
}
```

#### 4️⃣ Get All Issues (Public)

```http
GET /api/issues?sort=newest&type=bug&status=open
```

**Query Parameters:**

| Parameter | Values                            | Default  |
| --------- | --------------------------------- | -------- |
| `sort`    | `newest`, `oldest`                | `newest` |
| `type`    | `bug`, `feature_request`          | (none)   |
| `status`  | `open`, `in_progress`, `resolved` | (none)   |

**Response (200 OK):**

```json
{
  "success": true,
  "data": [
    {
      "id": 45,
      "title": "Database connection timeout under load",
      "description": "Pool exhausts after 50+ concurrent queries, causing 500 errors",
      "type": "bug",
      "status": "open",
      "reporter": {
        "id": 1,
        "name": "John Doe",
        "role": "contributor"
      },
      "created_at": "2026-01-20T10:30:00Z",
      "updated_at": "2026-01-20T14:45:00Z"
    }
  ]
}
```

#### 5️⃣ Get Single Issue (Public)

```http
GET /api/issues/:id
```

**Response (200 OK):**

```json
{
  "success": true,
  "data": {
    "id": 45,
    "title": "Database connection timeout under load",
    "description": "Pool exhausts after 50+ concurrent queries, causing 500 errors",
    "type": "bug",
    "status": "open",
    "reporter": {
      "id": 1,
      "name": "John Doe",
      "role": "contributor"
    },
    "created_at": "2026-01-20T10:30:00Z",
    "updated_at": "2026-01-20T14:45:00Z"
  }
}
```

#### 6️⃣ Update Issue (Authenticated)

**Access Rules:**
- Maintainers: Can update any issue
- Contributors: Can only update their own issues when status is `open`

```http
PATCH /api/issues/:id
Authorization: <JWT_TOKEN>
Content-Type: application/json

{
  "title": "Updated: Database pool exhaustion",
  "status": "in_progress"
}
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Issue updated successfully",
  "data": {
    "id": 45,
    "title": "Updated: Database pool exhaustion",
    "description": "Pool exhausts after 50+ concurrent queries...",
    "type": "bug",
    "status": "in_progress",
    "reporter_id": 1,
    "created_at": "2026-01-20T10:30:00Z",
    "updated_at": "2026-01-20T14:45:00Z"
  }
}
```

#### 7️⃣ Delete Issue (Maintainer Only)

```http
DELETE /api/issues/:id
Authorization: <JWT_TOKEN>
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Issue deleted successfully"
}
```

## 🗄️ Database Schema

### Users Table

| Field      | Type      | Constraints                          |
| ---------- | --------- | ------------------------------------ |
| id         | SERIAL    | PRIMARY KEY, AUTO INCREMENT          |
| name       | VARCHAR   | NOT NULL                             |
| email      | VARCHAR   | NOT NULL, UNIQUE                     |
| password   | VARCHAR   | NOT NULL (hashed)                    |
| role       | VARCHAR   | DEFAULT 'contributor', CHECK enum    |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP            |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP            |

### Issues Table

| Field       | Type      | Constraints                                |
| ----------- | --------- | ------------------------------------------ |
| id          | SERIAL    | PRIMARY KEY, AUTO INCREMENT                |
| title       | VARCHAR   | NOT NULL, MAX 150 characters               |
| description | TEXT      | NOT NULL, MIN 20 characters                |
| type        | VARCHAR   | NOT NULL, CHECK ('bug', 'feature_request') |
| status      | VARCHAR   | DEFAULT 'open', CHECK enum                 |
| reporter_id | INTEGER   | NOT NULL (references user id)              |
| created_at  | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP                  |
| updated_at  | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP                  |

## 🔐 Authentication

The API uses JWT tokens for authentication. Include the token in the `Authorization` header:

```http
Authorization: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Token contains: `id`, `name`, `email`, `role`

## 📊 HTTP Status Codes

| Code  | Status              | Usage                                    |
| ----- | ------------------- | ---------------------------------------- |
| `200` | OK                  | Successful GET, PATCH, DELETE            |
| `201` | Created             | Successful POST (resource created)       |
| `400` | Bad Request         | Validation errors, invalid input         |
| `401` | Unauthorized        | Missing or invalid JWT token             |
| `403` | Forbidden           | Valid token but insufficient permissions |
| `404` | Not Found           | Requested resource doesn't exist         |
| `409` | Conflict            | Business logic conflict                  |
| `500` | Server Error        | Unexpected server error                  |

## 📂 Project Structure

```
devpulse/
├── src/
│   ├── config/
│   │   └── database.ts          # Database pool configuration
│   ├── middleware/
│   │   └── auth.ts              # JWT authentication middleware
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   └── auth.routes.ts
│   │   └── issues/
│   │       ├── issues.controller.ts
│   │       └── issues.routes.ts
│   ├── utils/
│   │   ├── response.ts          # Response formatting utilities
│   │   └── validation.ts        # Input validation functions
│   ├── app.ts                   # Express app setup
│   └── index.ts                 # Server entry point
├── scripts/
│   └── init-db.ts               # Database initialization
├── .env.example                 # Environment variables template
├── tsconfig.json                # TypeScript configuration
├── package.json                 # Dependencies
└── README.md                    # This file
```

## 🚀 Deployment

### Deploy to Vercel

1. Push code to GitHub
2. Connect to Vercel and deploy
3. Set environment variables in Vercel dashboard
4. Use PostgreSQL hosting (NeonDB, Supabase, ElephantSQL)

### Deploy to Render

1. Create new Web Service on Render
2. Connect GitHub repository
3. Set build command: `npm run build`
4. Set start command: `npm start`
5. Add environment variables
6. Deploy!

## 📝 Notes

- Passwords are never returned in API responses
- All timestamps are in ISO 8601 format (UTC)
- Use raw SQL only - no query builders or ORMs
- All endpoints validate input strictly
- Role-based access control is enforced at the middleware level

## 🐛 Error Handling

All errors follow this format:

```json
{
  "success": false,
  "message": "Error description",
  "errors": "Additional error details (optional)"
}
```

## 📄 License

ISC

## 👨‍💻 Support

For issues, questions, or contributions, please create an issue in the GitHub repository.

---

**Built with ❤️ using Node.js, Express, and PostgreSQL**
