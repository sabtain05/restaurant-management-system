# Restaurant Management System (RMS)

Unified restaurant operations and ordering platform built with React, TypeScript, Express, and PostgreSQL.

## Overview

RMS connects front-of-house ordering, kitchen/order fulfillment, staff operations, HR, and finance in a single full-stack workspace. It supports a public guest ordering flow alongside five role-based portals.

## Portals & Features

| Portal | Key Modules |
| :--- | :--- |
| **Guest Ordering** | Public menu browsing, food photography, search & category filters, cart, checkout |
| **Customer** | Dashboard, Browse Menu, Shopping Cart, Place Order, Order Tracking, Profile & Order History |
| **Admin** | Dashboard, Orders, Menu Management, Table Management, Employees, Inventory, Reports, Settings |
| **Employee** | Dashboard, My Profile, Attendance, My Shifts, Order Management, Leave Requests |
| **HR** | Dashboard, Employee Records, Attendance Management, Shift Management, Leave Management, HR Reports |
| **Finance** | Dashboard, Sales Management, Expense Management, Payment Management, Profit & Loss, Financial Reports |

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8
- **Backend:** Node.js, Express 4, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`
- **Database:** PostgreSQL (`pg`)

## Project Structure

```text
Restaurant-Management-System/
├── backend/
│   ├── database/          # SQL schemas, migrations, and menu seeds
│   ├── scripts/           # init-db.js, seed-admin.js, seed-demo.js
│   ├── src/
│   │   ├── config/        # PostgreSQL connection pool
│   │   ├── middleware/    # JWT auth and error handlers
│   │   ├── routes/        # auth, dashboard, orders, publicOrdering, employee, resources, uploads
│   │   └── utils/         # asyncHandler helper
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── public/
    ├── src/               # Portal views, modules, API client, and styles
    ├── index.html
    ├── package.json
    └── vite.config.ts

```

## Getting Started

### Prerequisites

* Node.js (v18+ recommended)
* PostgreSQL with a database named `restaurant_management_system`

### 1. Backend Setup

```bash
cd backend
npm install

```

Copy `backend/.env.example` to `backend/.env` and configure your local environment variables:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/restaurant_management_system
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:5173
DB_SSL=false

```

Initialize the database schema, guest ordering migration, and menu seed:

```bash
npm run db:init

```

Seed the initial admin user (and optionally demo data):

```bash
npm run db:seed
npm run db:seed:demo

```

Start the backend API server:

```bash
npm run dev

```

Verify the API is running at `http://localhost:5000/api/health`.

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev

```

Open the local Vite URL (default `http://localhost:5173`).

> **Note:** The frontend API client (`frontend/src/api.ts`) defaults to `http://localhost:5000/api`. Update `API_URL` before deploying to a remote host.

## API Routes

Protected endpoints require `Authorization: Bearer <token>`.

| Prefix | Purpose |
| --- | --- |
| `GET /api/health` | API and PostgreSQL health check |
| `/api/auth` | Login (`POST /login`) and current user (`GET /me`) |
| `/api/public` | Guest menu browsing and public order placement |
| `/api/dashboard` | Dashboard metrics and sales summaries |
| `/api/orders` | Order creation, listing, status, and payment updates |
| `/api/employee` | Employee profile, shifts, attendance, and leave requests |
| `/api/uploads` | Image/file upload handling served from `/uploads` |
| `/api/<resource>` | CRUD for `categories`, `menu`, `tables`, `employees`, `attendance`, `expenses`, `suppliers`, `inventory`, `reports`, `settings` |

## Available Scripts

### Backend (`backend/package.json`)

* `npm run dev` — Start Express server with `nodemon`
* `npm start` — Start Express server with `node`
* `npm run db:init` — Run `schema.sql`, `guest_ordering_migration.sql`, and `premium_menu_seed.sql`
* `npm run db:seed` — Create the initial admin account
* `npm run db:seed:demo` — Populate demo records

### Frontend (`frontend/package.json`)

* `npm run dev` — Start Vite development server
* `npm run build` — Type-check with `tsc -b` and build production bundle
* `npm run lint` — Run ESLint
* `npm run preview` — Preview production build locally
