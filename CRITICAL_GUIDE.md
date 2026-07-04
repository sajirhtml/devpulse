# ⚠️ CRITICAL IMPLEMENTATION GUIDE - Key Points & Common Mistakes

## 🎯 MOST IMPORTANT RULES

### 1. ✅ EXACT ENDPOINT MATCHING (⚠️ CRITICAL)

**If endpoints don't match exactly, you get ZERO marks!**

| Endpoint                | Method | Description                    |
| ----------------------- | ------ | ------------------------------ |
| `/api/auth/signup`      | POST   | User registration              |
| `/api/auth/login`       | POST   | User authentication            |
| `/api/issues`           | POST   | Create issue                   |
| `/api/issues`           | GET    | Get all issues (with filters)  |
| `/api/issues/:id`       | GET    | Get single issue               |
| `/api/issues/:id`       | PATCH  | Update issue                   |
| `/api/issues/:id`       | DELETE | Delete issue                   |

**DON'T DO:**
```javascript
// ❌ WRONG - Different endpoints
POST /api/user/register        // Should be /api/auth/signup
POST /api/user/authenticate    // Should be /api/auth/login
POST /api/issues/create        // Should be /api/issues
GET /api/issues/getAll         // Should be /api/issues
```

---

### 2. ✅ REQUEST/RESPONSE FORMAT MATCHING

**Every field and structure must match specification exactly**

#### ✅ Correct Signup Response:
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

#### ❌ Wrong Responses:
```json
// Wrong - Missing message field
{"success": true, "data": {...}}

// Wrong - Wrong field names
{"status": "ok", "user": {...}}

// Wrong - Exposing password
{"success": true, "data": {"id": 1, "password": "..."}}

// Wrong - Wrong timestamp format
{"data": {"created_at": "2026-01-20 09:00:00"}}
```

---

### 3. ✅ ERROR RESPONSE FORMAT

**All errors must follow this format:**

```json
{
  "success": false,
  "message": "Error description",
  "errors": "Additional error details (optional)"
}
```

#### HTTP Status Codes:
- `400` - Validation error, invalid input, duplicate email
- `401` - Missing or invalid JWT token
- `403` - Valid token but no permission
- `404` - Issue not found
- `500` - Server error

---

### 4. ✅ JWT TOKEN HANDLING

**Important:** The token is passed as just the token, NOT "Bearer token"

```javascript
// ✅ Correct
const token = req.headers.authorization; // "eyJhbGc..."

// ❌ Wrong - This expects "Bearer eyJhbGc..."
const token = req.headers.authorization.split(" ")[1];
```

**Token must include:**
```javascript
{
  id: 1,
  name: "John Doe",
  email: "john@example.com",
  role: "contributor"
}
```

---

### 5. ✅ DATABASE SCHEMA REQUIREMENTS

**Users Table - EXACT field names:**
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'contributor',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Issues Table - EXACT field names:**
```sql
CREATE TABLE issues (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  type VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'open',
  reporter_id INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Don't do:**
```sql
-- ❌ Wrong field names
CREATE TABLE users (
  user_id SERIAL PRIMARY KEY,     // Should be 'id'
  full_name VARCHAR(255),          // Should be 'name'
  user_email VARCHAR(255),         // Should be 'email'
  user_role VARCHAR(50),           // Should be 'role'
  ...
);
```

---

### 6. ✅ VALIDATION RULES

| Field              | Rule                              |
| ------------------ | --------------------------------- |
| `name`             | Required, non-empty               |
| `email`            | Required, valid format, unique    |
| `password`         | Required, min 6 characters        |
| `role`             | `contributor` or `maintainer`     |
| `title`            | Required, 1-150 characters        |
| `description`      | Required, min 20 characters       |
| `type`             | `bug` or `feature_request`        |
| `status`           | `open`, `in_progress`, `resolved` |

---

### 7. ✅ PERMISSION RULES

#### Create Issue (POST /api/issues)
- ✅ Authenticated users only (`contributor` or `maintainer`)
- ✅ `reporter_id` is from `req.user.id` (NOT from request body)

#### Update Issue (PATCH /api/issues/:id)
- ✅ **Maintainer**: Can update any issue
- ✅ **Contributor**: Can only update their own issue IF status is `open`
  - Can't update if status is `in_progress` or `resolved`
  - Can't update someone else's issue

#### Delete Issue (DELETE /api/issues/:id)
- ✅ **Maintainer only**
- ❌ Contributors cannot delete

#### Get Issues (GET /api/issues)
- ✅ Public endpoint, no authentication required
- ✅ Include query params: `sort`, `type`, `status`

---

### 8. ✅ RAW SQL REQUIREMENTS

**You MUST use raw SQL only:**

```javascript
// ✅ Correct - Raw SQL
const result = await pool.query(
  "SELECT * FROM users WHERE email = $1",
  [email]
);

// ❌ Wrong - Using ORM/Query Builder
const result = await User.findOne({ email: email });
const result = await db("users").where("email", email);
```

**Important:**
- No Sequelize, Prisma, TypeORM, or Knex.js
- No SQL JOINs in your queries
- Fetch reporter data in separate queries

---

### 9. ✅ RESPONSE IN DIFFERENT SCENARIOS

#### Success Response Format:
```json
{
  "success": true,
  "message": "Operation description",
  "data": {...}
}
```

#### Error Response Format:
```json
{
  "success": false,
  "message": "Error description",
  "errors": "Additional details (optional)"
}
```

#### For GET All Issues - Include reporter object (not just reporter_id):
```json
{
  "id": 1,
  "title": "...",
  "reporter": {
    "id": 1,
    "name": "John Doe",
    "role": "contributor"
  }
}
```

#### For Create/Update/Delete - Include reporter_id (not reporter object):
```json
{
  "id": 1,
  "title": "...",
  "reporter_id": 1
}
```

---

## 🔴 COMMON MISTAKES TO AVOID

### ❌ Mistake 1: Wrong endpoint paths
```javascript
// Wrong - These will fail tests
"/api/users/signup"          // Should be /api/auth/signup
"/api/issue/create"          // Should be /api/issues
"/api/issues/all"            // Should be /api/issues
```

### ❌ Mistake 2: Exposing passwords in response
```javascript
// Wrong
const user = await pool.query("SELECT * FROM users WHERE id = $1", [id]);
return res.json(user.rows[0]); // Includes password!

// Correct
const { password, ...userWithoutPassword } = user.rows[0];
return res.json(userWithoutPassword);
```

### ❌ Mistake 3: Using JOIN in queries
```javascript
// Wrong - Specification says no JOINs
const result = await pool.query(`
  SELECT i.*, u.name, u.role FROM issues i
  JOIN users u ON i.reporter_id = u.id
`);

// Correct - Fetch separately
const issues = await pool.query("SELECT * FROM issues");
const issuesWithReporter = await Promise.all(
  issues.rows.map(async (issue) => {
    const user = await pool.query("SELECT id, name, role FROM users WHERE id = $1", [issue.reporter_id]);
    return { ...issue, reporter: user.rows[0] };
  })
);
```

### ❌ Mistake 4: Wrong timestamp format
```javascript
// Wrong formats
"2026-01-20 09:00:00"      // Missing T and Z
"01/20/2026 09:00:00"      // Wrong format
"1705753200"               // Unix timestamp

// Correct format (ISO 8601)
"2026-01-20T09:00:00Z"     // Must be this format
```

### ❌ Mistake 5: Not using environment variables
```javascript
// Wrong
const DB_PASSWORD = "hardcoded_password";
const JWT_SECRET = "secret";

// Correct
const JWT_SECRET = process.env.JWT_SECRET;
const dbPassword = process.env.DB_PASSWORD;
```

### ❌ Mistake 6: Allowing contributors to update other's issues
```javascript
// Wrong - Doesn't check if it's their own issue
if (req.user.role === "contributor") {
  // Allow update
}

// Correct - Check both role AND ownership
if (req.user.role !== "maintainer") {
  if (issue.reporter_id !== req.user.id || issue.status !== "open") {
    return res.status(403).json({...});
  }
}
```

### ❌ Mistake 7: Wrong query parameter handling
```javascript
// Wrong - Not filtering properly
const { sort, type, status } = req.query;
// Just ignoring these

// Correct - Actually using them in query
let query = "SELECT * FROM issues WHERE 1=1";
if (type) query += ` AND type = $1`;
if (status) query += ` AND status = $2`;
if (sort === "oldest") query += " ORDER BY created_at ASC";
else query += " ORDER BY created_at DESC";
```

### ❌ Mistake 8: Not handling database errors properly
```javascript
// Wrong
try {
  const result = await pool.query("SELECT...");
  res.json(result.rows[0]);
} catch (error) {
  res.json({ error: error }); // Exposes internal errors
}

// Correct
try {
  const result = await pool.query("SELECT...");
  res.json(result.rows[0]);
} catch (error) {
  console.error(error);
  res.status(500).json({
    success: false,
    message: "An error occurred",
    errors: process.env.NODE_ENV === "development" ? error.message : undefined
  });
}
```

---

## ✨ QUALITY CHECKLIST BEFORE SUBMISSION

- [ ] All 7 endpoints implemented and match specification exactly
- [ ] Database tables created with exact field names
- [ ] No passwords exposed in any response
- [ ] All HTTP status codes correct
- [ ] Error responses follow standard format
- [ ] JWT authentication working correctly
- [ ] Role-based permissions enforced
- [ ] Input validation for all fields
- [ ] No ORM or query builders used (raw SQL only)
- [ ] TypeScript builds without errors (`npm run build`)
- [ ] `.env.example` provided with all required variables
- [ ] README.md is comprehensive
- [ ] At least 10 meaningful git commits
- [ ] Code is deployed and working
- [ ] All links are public and accessible

---

## 📞 Quick Reference

**When API fails, check:**

1. ✅ Endpoint path matches exactly
2. ✅ HTTP method is correct (GET, POST, PATCH, DELETE)
3. ✅ Request body has all required fields
4. ✅ Response structure matches specification
5. ✅ HTTP status code is correct
6. ✅ Token is being sent correctly in Authorization header
7. ✅ Database has correct schema and data
8. ✅ No TypeScript compilation errors
9. ✅ Environment variables are loaded
10. ✅ Check server logs for error messages

---

**Remember: Following the specification exactly is worth 100% of your grade. Any deviation = 0 marks!** 🚀
