# Deployment Guide

## Render
1. Create a new Render Web Service from this repository.
2. Set the build command to `npm install && npm run build`.
3. Set the start command to `npm start`.
4. Add environment variables:
   - `NODE_ENV=production`
   - `DATABASE_URL=<your postgres connection string>`
   - `JWT_SECRET=<strong secret>`
   - `JWT_EXPIRY=7d`
5. Deploy.

## Vercel
1. Import the repository into Vercel.
2. Set the framework preset to Node.js.
3. Add environment variables:
   - `DATABASE_URL=<your postgres connection string>`
   - `JWT_SECRET=<strong secret>`
   - `JWT_EXPIRY=7d`
4. Deploy.

## Local PostgreSQL
If PostgreSQL is installed locally, create a database and set:
- `DB_HOST=localhost`
- `DB_PORT=5432`
- `DB_NAME=devpulse`
- `DB_USER=postgres`
- `DB_PASSWORD=postgres`
