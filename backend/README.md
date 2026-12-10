# Restaurant Management System — Backend

Node.js + Express + PostgreSQL API for the RMS React/TypeScript frontend.

## 1. Install

Open PowerShell in the `backend` folder:

```powershell
npm install
```

## 2. Configure environment

Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set:
- Your PostgreSQL password in `DATABASE_URL`
- A long private `JWT_SECRET`
- A private `ADMIN_PASSWORD` (do not use the example password)
- `CLIENT_ORIGIN=http://localhost:5173`

Do not share or commit `.env`.

## 3. Create database tables

The database `restaurant_management_system` must already exist in PostgreSQL. Then run:

```powershell
npm run db:init
```

## 4. Create the first admin

After setting a private `ADMIN_PASSWORD` in `.env`:

```powershell
npm run db:seed
```

Default email comes from `ADMIN_EMAIL` in `.env` (example: `admin@rms.local`).

## 5. Start the API

```powershell
npm run dev
```

Check:
- `http://localhost:5000/`
- `http://localhost:5000/api/health`

## API overview

All protected endpoints require:

`Authorization: Bearer YOUR_JWT_TOKEN`

### Authentication
- `POST /api/auth/login` — `{ "email": "...", "password": "..." }`
- `GET /api/auth/me`

### Dashboard
- `GET /api/dashboard`
- `GET /api/dashboard/sales?days=7`

### Orders
- `GET /api/orders`
- `GET /api/orders/:id`
- `POST /api/orders`
- `PATCH /api/orders/:id/status`
- `PATCH /api/orders/:id/payment`

Example order body:

```json
{
  "orderType": "dine_in",
  "tableId": 1,
  "customerName": "Walk-in customer",
  "items": [
    { "menuItemId": 1, "quantity": 2 }
  ]
}
```

### Admin/manager resources
For each resource below:
- `GET /api/<resource>`
- `POST /api/<resource>`
- `PATCH /api/<resource>/:id`
- `DELETE /api/<resource>/:id`

Resources: `categories`, `menu`, `tables`, `employees`, `attendance`, `expenses`, `suppliers`, `inventory`.

Additional:
- `POST /api/inventory/:id/stock` — `{ "quantityChange": 5, "reason": "New delivery" }`
- `GET /api/reports/sales?from=2026-01-01&to=2026-01-31`
- Settings use `/api/settings` and are admin-only.

## Important integration note

This backend supplies API endpoints and database tables. The existing frontend must be connected to these endpoints; existing demo data will not automatically become database data. Before final submission, test each screen and API, and adjust field names to match the frontend components.

This is a project implementation baseline, not a production-hardened deployment. Add input validation, audit logs, password reset, rate limiting, backups, and deployment secrets before real commercial use.
