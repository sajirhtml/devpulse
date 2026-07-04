# 🧪 DevPulse Implementation Checklist & Testing Guide

## ✅ Implementation Checklist

### Phase 1: Project Setup
- [ ] Initialize Node.js project with npm
- [ ] Install TypeScript and all dependencies
- [ ] Create `tsconfig.json` configuration
- [ ] Set up `.env` and `.env.example` files
- [ ] Create project directory structure

### Phase 2: Configuration & Database
- [ ] Create database connection pool (`src/config/database.ts`)
- [ ] Create database initialization script (`scripts/init-db.ts`)
- [ ] Run `npx ts-node scripts/init-db.ts` to create tables
- [ ] Verify tables exist in PostgreSQL

### Phase 3: Utilities & Middleware
- [ ] Create response utility (`src/utils/response.ts`)
- [ ] Create validation utility (`src/utils/validation.ts`)
- [ ] Create auth middleware (`src/middleware/auth.ts`)
- [ ] Test middleware JWT verification

### Phase 4: Authentication Module (APIs 1 & 2)
- [ ] Create auth controller with signup and login
- [ ] Implement password hashing with bcrypt
- [ ] Implement JWT token generation
- [ ] Create auth routes
- [ ] Test signup and login endpoints

### Phase 5: Issues Module (APIs 3-7)
- [ ] Create issues controller with all 5 functions
- [ ] Implement create issue (POST /api/issues)
- [ ] Implement get all issues with filtering & sorting
- [ ] Implement get single issue by ID
- [ ] Implement update issue with permission checks
- [ ] Implement delete issue (maintainer only)
- [ ] Create issues routes

### Phase 6: Application Setup
- [ ] Create Express app (`src/app.ts`)
- [ ] Register all routes and middleware
- [ ] Create server entry point (`src/index.ts`)
- [ ] Test server startup

### Phase 7: Testing & Documentation
- [ ] Test all 7 endpoints using cURL/Postman
- [ ] Verify error handling
- [ ] Test role-based permissions
- [ ] Create comprehensive README
- [ ] Add meaningful git commits

### Phase 8: Deployment
- [ ] Build TypeScript (`npm run build`)
- [ ] Deploy to Vercel/Render
- [ ] Set up PostgreSQL database (NeonDB/Supabase)
- [ ] Configure environment variables on deployment platform
- [ ] Test deployed endpoints

---

## 🧪 API Testing Guide with cURL

### Prerequisites

Before testing, ensure:
1. Server is running: `npm run dev`
2. Database is initialized
3. Store the JWT token from login response

### 1️⃣ User Registration

```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john.doe@devpulse.com",
    "password": "securePassword123",
    "role": "contributor"
  }'
```

**Expected Response (201):**
- User object with id, name, email, role, timestamps
- No password in response

### 2️⃣ User Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.doe@devpulse.com",
    "password": "securePassword123"
  }'
```

**Save the token:**
```bash
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 3️⃣ Create Issue

```bash
curl -X POST http://localhost:5000/api/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: $TOKEN" \
  -d '{
    "title": "Database connection timeout under load",
    "description": "Pool exhausts after 50+ concurrent queries, causing 500 errors",
    "type": "bug"
  }'
```

**Expected Response (201):**
- Issue object with id, status: "open", reporter_id from token
- Should include timestamps

### 4️⃣ Get All Issues (with filters)

```bash
# Get all issues
curl http://localhost:5000/api/issues

# Get only bugs, newest first
curl "http://localhost:5000/api/issues?type=bug&sort=newest"

# Get open issues only
curl "http://localhost:5000/api/issues?status=open"

# Get oldest first
curl "http://localhost:5000/api/issues?sort=oldest"

# Combine filters
curl "http://localhost:5000/api/issues?type=feature_request&status=in_progress&sort=oldest"
```

**Expected Response (200):**
- Array of issues with reporter details (not just reporter_id)
- Proper sorting by created_at

### 5️⃣ Get Single Issue

```bash
curl http://localhost:5000/api/issues/1
```

**Expected Response (200):**
- Single issue object with reporter details

### 6️⃣ Update Issue (Contributor - Own Issue)

```bash
curl -X PATCH http://localhost:5000/api/issues/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: $TOKEN" \
  -d '{
    "title": "Updated: Database pool exhaustion",
    "status": "in_progress"
  }'
```

**Expected Response (200):**
- Updated issue with new values

### 7️⃣ Delete Issue (Maintainer Only)

First, register as maintainer:

```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@devpulse.com",
    "password": "adminPassword123",
    "role": "maintainer"
  }'
```

Login and save token, then:

```bash
curl -X DELETE http://localhost:5000/api/issues/1 \
  -H "Authorization: $ADMIN_TOKEN"
```

**Expected Response (200):**
- Success message, issue deleted

---

## 🚨 Common Test Scenarios

### Invalid Input Handling

```bash
# Missing required field
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name": "John", "email": "john@example.com"}'
# Expected: 400 Bad Request

# Invalid email format
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John",
    "email": "invalid-email",
    "password": "test123"
  }'
# Expected: 400 Bad Request

# Duplicate email
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane",
    "email": "john.doe@devpulse.com",
    "password": "test123"
  }'
# Expected: 400 Conflict
```

### Authentication Testing

```bash
# Missing token
curl http://localhost:5000/api/issues \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"title": "Test", "description": "Test description", "type": "bug"}'
# Expected: 401 Unauthorized

# Invalid token
curl http://localhost:5000/api/issues \
  -X POST \
  -H "Content-Type: application/json" \
  -H "Authorization: invalid-token" \
  -d '{"title": "Test", "description": "Test description", "type": "bug"}'
# Expected: 401 Unauthorized
```

### Permission Testing

```bash
# Contributor trying to delete (maintainer only)
curl -X DELETE http://localhost:5000/api/issues/1 \
  -H "Authorization: $CONTRIBUTOR_TOKEN"
# Expected: 403 Forbidden

# Contributor trying to update someone else's issue
curl -X PATCH http://localhost:5000/api/issues/2 \
  -H "Content-Type: application/json" \
  -H "Authorization: $CONTRIBUTOR_TOKEN" \
  -d '{"status": "resolved"}'
# Expected: 403 Forbidden
```

---

## 📋 Database Query Verification

Connect to PostgreSQL and verify:

```sql
-- Check users table
SELECT * FROM users;

-- Check issues table
SELECT * FROM issues;

-- Check issue with reporter details (manual join)
SELECT i.*, u.name, u.role 
FROM issues i 
JOIN users u ON i.reporter_id = u.id;

-- Count issues by type
SELECT type, COUNT(*) FROM issues GROUP BY type;

-- Count issues by status
SELECT status, COUNT(*) FROM issues GROUP BY status;
```

---

## 🔧 Debugging Tips

### 1. Check Server Logs
Look for error messages in the terminal where you ran `npm run dev`

### 2. Verify Database Connection
```bash
# Test connection in TypeScript
npx ts-node -e "
import pool from './src/config/database';
pool.query('SELECT NOW()', (err, res) => {
  if (err) console.error(err);
  else console.log('✓ Connected:', res.rows[0]);
});
"
```

### 3. Check Environment Variables
```bash
# Verify .env is loaded
cat .env
```

### 4. TypeScript Compilation
```bash
# Build and check for errors
npm run build
```

### 5. Verify Token Contents
```javascript
// Decode JWT token at https://jwt.io
// Paste your token and verify payload contains: id, name, email, role
```

---

## 📊 Response Format Verification Checklist

For each API endpoint, verify:

- [ ] `success` field is boolean
- [ ] `message` field is string (present for success, always present for error)
- [ ] `data` field structure matches specification exactly
- [ ] HTTP status code is correct (201 for POST, 200 for GET/PATCH/DELETE)
- [ ] Error response includes `errors` field with details
- [ ] Timestamps are in ISO 8601 format (YYYY-MM-DDTHH:mm:ssZ)
- [ ] No passwords are ever exposed
- [ ] reporter_id is in creation response, reporter object is in retrieval responses

---

## 🎯 Final Verification Checklist

Before submission:

- [ ] All 7 APIs implemented and tested
- [ ] Database schema matches specification
- [ ] All endpoints return correct HTTP status codes
- [ ] Error handling follows standard format
- [ ] JWT authentication works correctly
- [ ] Role-based permissions enforced
- [ ] Validation catches all invalid inputs
- [ ] Code is clean and well-commented
- [ ] TypeScript has no compilation errors
- [ ] `.env.example` is provided
- [ ] README is comprehensive and clear
- [ ] At least 10 meaningful git commits
- [ ] Code deployed and publicly accessible
