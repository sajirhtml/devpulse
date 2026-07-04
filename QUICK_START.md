# 🚀 DevPulse - Quick Start Summary

## 📁 All Generated Files

```
devpulse/
├── src/
│   ├── config/
│   │   └── database.ts                 # PostgreSQL connection pool
│   ├── middleware/
│   │   └── auth.ts                     # JWT authentication & role checks
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts      # Signup & Login handlers
│   │   │   └── auth.routes.ts          # Auth routes
│   │   └── issues/
│   │       ├── issues.controller.ts    # 5 issue API handlers
│   │       └── issues.routes.ts        # Issue routes
│   ├── utils/
│   │   ├── response.ts                 # Success/Error response helpers
│   │   └── validation.ts               # Input validation functions
│   ├── app.ts                          # Express app setup
│   └── index.ts                        # Server entry point
├── scripts/
│   └── init-db.ts                      # Database table initialization
├── .env.example                        # Environment variables template
├── .gitignore                          # Git ignore rules
├── tsconfig.json                       # TypeScript config
├── package.json                        # Dependencies
├── README.md                           # Full documentation
├── TESTING.md                          # Testing guide with cURL examples
└── CRITICAL_GUIDE.md                   # Common mistakes & key points
```

---

## ⚡ Quick Setup (5 Steps)

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Create .env File
```bash
cp .env.example .env
```

Edit `.env` with your PostgreSQL credentials:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=devpulse
DB_USER=postgres
DB_PASSWORD=your_password
PORT=5000
NODE_ENV=development
JWT_SECRET=your_secret_key_here
JWT_EXPIRY=7d
```

### Step 3: Initialize Database
```bash
npx ts-node scripts/init-db.ts
```

### Step 4: Start Development Server
```bash
npm run dev
```

Server runs at: `http://localhost:5000`

### Step 5: Test APIs
See `TESTING.md` for full testing guide with cURL examples

---

## 🎯 The 7 APIs at a Glance

| # | Method | Endpoint          | Access          | Purpose              |
|---|--------|-------------------|-----------------|----------------------|
| 1 | POST   | `/api/auth/signup`   | Public          | Register user        |
| 2 | POST   | `/api/auth/login`    | Public          | Get JWT token        |
| 3 | POST   | `/api/issues`        | Authenticated   | Create issue         |
| 4 | GET    | `/api/issues`        | Public          | List all issues      |
| 5 | GET    | `/api/issues/:id`    | Public          | Get single issue     |
| 6 | PATCH  | `/api/issues/:id`    | Authenticated   | Update issue         |
| 7 | DELETE | `/api/issues/:id`    | Maintainer only | Delete issue         |

---

## 🗄️ Database Structure

### Users Table
```sql
id (PRIMARY KEY), name, email (UNIQUE), password (hashed), 
role (contributor/maintainer), created_at, updated_at
```

### Issues Table
```sql
id (PRIMARY KEY), title, description, type (bug/feature_request),
status (open/in_progress/resolved), reporter_id, created_at, updated_at
```

---

## 📝 Response Format (Always)

**Success:**
```json
{
  "success": true,
  "message": "Description",
  "data": {...}
}
```

**Error:**
```json
{
  "success": false,
  "message": "Error description",
  "errors": "Optional details"
}
```

---

## 🔐 Authentication

1. User logs in → Get JWT token
2. Include token in `Authorization` header for protected endpoints
3. Token contains: `id`, `name`, `email`, `role`

```bash
Authorization: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 🚨 Most Important Rules

⚠️ **These will cause automatic ZERO marks if violated:**

1. ✅ Endpoint paths must match EXACTLY (case-sensitive, no variations)
2. ✅ Response structure must match specification exactly
3. ✅ No passwords in responses
4. ✅ Use raw SQL only (no ORMs or query builders)
5. ✅ No JOINs in queries
6. ✅ All HTTP status codes must be correct
7. ✅ Error responses follow standard format
8. ✅ Token is just the token (not "Bearer token")

See `CRITICAL_GUIDE.md` for detailed common mistakes to avoid.

---

## 🧪 Testing

### With cURL:
```bash
# Register user
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@test.com","password":"test123"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@test.com","password":"test123"}'

# Create issue (use token from login)
curl -X POST http://localhost:5000/api/issues \
  -H "Authorization: $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Bug title","description":"Bug description with 20+ chars","type":"bug"}'
```

See `TESTING.md` for all test cases and examples.

---

## 📊 Build & Deploy

### Development
```bash
npm run dev         # Start dev server with hot reload
npm run build       # Build TypeScript to JavaScript
npm run lint        # Check code (if configured)
```

### Production
```bash
npm run build       # Compile TypeScript
npm start          # Run compiled JavaScript
```

### Deploy to Vercel/Render
1. Push to GitHub
2. Connect repository to Vercel/Render
3. Set environment variables
4. Deploy!

Use PostgreSQL hosting: NeonDB, Supabase, or ElephantSQL

---

## 📚 Documentation Files

| File              | Purpose                                    |
|-------------------|-------------------------------------------|
| `README.md`       | Complete API documentation & setup guide  |
| `TESTING.md`      | Testing guide with cURL examples         |
| `CRITICAL_GUIDE.md` | Common mistakes & critical rules        |

---

## ✨ Pre-Submission Checklist

- [ ] All 7 APIs implemented and working
- [ ] Database tables created correctly
- [ ] No TypeScript errors (`npm run build` succeeds)
- [ ] All tests pass (check with cURL)
- [ ] `.env.example` provided
- [ ] README updated with live URL
- [ ] Code deployed and public
- [ ] At least 10 git commits
- [ ] No passwords in code
- [ ] All endpoints return correct status codes

---

## 🎓 Tech Stack Reminder

- **Runtime**: Node.js 24.x+
- **Language**: TypeScript 5.3+
- **Framework**: Express.js 4.18+
- **Database**: PostgreSQL (raw SQL)
- **Auth**: JWT
- **Hashing**: bcrypt

---

## 🆘 Troubleshooting

**Server won't start?**
- Check `.env` file exists and DB_* variables are correct
- Run `npx ts-node scripts/init-db.ts` again

**API returning 401?**
- Check token is included in Authorization header
- Verify JWT_SECRET in .env matches

**API returning 403?**
- Check user role (contributor vs maintainer)
- Verify permission rules in `CRITICAL_GUIDE.md`

**Database errors?**
- Connect to PostgreSQL directly: `psql -U postgres -d devpulse`
- Run: `\dt` to see tables
- Run: `SELECT * FROM users;` to verify data

---

## 📞 Need Help?

1. Read `CRITICAL_GUIDE.md` - covers 90% of issues
2. Check `TESTING.md` - see how to test each API
3. Review specific controller file for the endpoint
4. Check `.env` and database connection
5. Review TypeScript compilation errors: `npm run build`

---

**Good luck! You've got this! 🚀**

Next: Follow the steps above and refer to the detailed guides as needed.
