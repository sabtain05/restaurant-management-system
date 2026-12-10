
# Restaurant Management System (RMS)

Unified restaurant operations and ordering platform built with React, TypeScript, Express, and PostgreSQL.

## Overview

RMS connects front-of-house ordering, kitchen/order fulfillment, staff operations, HR, and finance in a single full-stack workspace. It supports a public guest ordering flow alongside five role-based portals.

## Portals & Features

| Portal | Key Modules |
| --- | --- |
| Guest Ordering | Public menu browsing, food photography, search & category filters, cart, checkout |
| Customer | Dashboard, Browse Menu, Shopping Cart, Place Order, Order Tracking, Profile & Order History |
| Admin | Dashboard, Orders, Menu Management, Table Management, Employees, Inventory, Reports, Settings |
| Employee | Dashboard, My Profile, Attendance, My Shifts, Order Management, Leave Requests |
| HR | Dashboard, Employee Records, Attendance Management, Shift Management, Leave Management, HR Reports |
| Finance | Dashboard, Sales Management, Expense Management, Payment Management, Profit & Loss, Financial Reports |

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

Ensure the following tools are installed before setting up the project:

- Node.js 22.12+ (a supported LTS release is recommended)
- npm
- PostgreSQL
- Git

Vite 8 requires Node.js 20.19+ or 22.12+. Node.js 18 is not supported.

Reference: [Vite 8 Node.js requirements](https://vite.dev/blog/announcing-vite8.html)

Verify your installed versions:

```bash
node --version
npm --version
git --version
```

Ensure the PostgreSQL service is running and create a local database named `restaurant_management_system`.

The database can be created using pgAdmin or the following SQL command:

```sql
CREATE DATABASE restaurant_management_system;
```

### 1. Backend Setup

Open a terminal in the project root directory and install the backend dependencies:

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env`.

For Windows PowerShell, run the following command from the backend directory:

```powershell
Copy-Item .env.example .env
```

For macOS or Linux:

```bash
cp .env.example .env
```

Configure the local environment variables in `backend/.env`:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/restaurant_management_system
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:5173
DB_SSL=false
```

Replace the placeholder database password and JWT secret with your own values. If your PostgreSQL password contains special URL characters, URL-encode them in `DATABASE_URL`.

#### Environment Variables

| Variable | Description |
| --- | --- |
| `PORT` | Backend server port |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used for signing authentication tokens |
| `JWT_EXPIRES_IN` | Authentication token expiration period |
| `CLIENT_ORIGIN` | Allowed frontend origin |
| `DB_SSL` | Database SSL configuration |

Initialize the database schema, guest ordering migration, and menu seed:

```bash
npm run db:init
```

Seed the initial admin user:

```bash
npm run db:seed
```

Optionally, populate the local database with demo records:

```bash
npm run db:seed:demo
```

Start the backend development server:

```bash
npm run dev
```

Verify that the backend is running by opening:

http://localhost:5000/api/health

Keep this terminal running while using the application.

### 2. Frontend Setup

Open a second terminal in the project root directory.

Install the frontend dependencies:

```bash
cd frontend
npm install
```

Start the frontend development server:

```bash
npm run dev
```

Open the local Vite URL in your browser:

http://localhost:5173

If Vite selects a different port, use the URL displayed in the terminal and ensure `CLIENT_ORIGIN` matches the frontend origin.

> **Note:** The frontend API client (`frontend/src/api.ts`) defaults to `http://localhost:5000/api`. Update `API_URL` before deploying to a remote host.

### Local Development URLs

| Service | URL |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5000/api |
| API Health Check | http://localhost:5000/api/health |

Both the frontend and backend development servers must remain running while using the application.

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

| Command | Description |
| --- | --- |
| `npm run dev` | Start Express server with nodemon |
| `npm start` | Start Express server with Node.js |
| `npm run db:init` | Run schema.sql, guest_ordering_migration.sql, and premium_menu_seed.sql |
| `npm run db:seed` | Create the initial admin account |
| `npm run db:seed:demo` | Populate demo records |

### Frontend (`frontend/package.json`)

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check with tsc -b and build the production bundle |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build locally |

## Code Quality Checks

Before submitting frontend changes, run the following commands from the frontend directory:

```bash
npm run lint
npm run build
```

Resolve any linting or build errors introduced by your changes before opening a pull request.

## Troubleshooting

| Issue | Suggested Solution |
| --- | --- |
| Unsupported Node.js version | Install a supported Node.js version and verify it using `node --version`. |
| Database connection failed | Ensure PostgreSQL is running and verify the database name, username, password, and port. |
| Database tables are missing | Run `npm run db:init` from the backend directory against your local development database. |
| Backend port already in use | Stop the conflicting process or configure another backend port and update the frontend API URL accordingly. |
| Frontend cannot connect to API | Ensure the backend server is running and verify the API URL. |
| CORS error | Ensure `CLIENT_ORIGIN` matches the actual frontend origin. |
| Login fails after initial setup | Verify that the initial admin account has been seeded successfully. |
| Missing dependencies | Run `npm install` in the affected frontend or backend directory. |

## Security Guidelines

- Never commit `.env` files containing real credentials.
- Ensure sensitive environment files are excluded through `.gitignore`.
- Use a strong, randomly generated JWT secret.
- Never expose database passwords or authentication tokens in source code.
- Use separate credentials for development and production environments.
- Configure HTTPS, appropriate database SSL settings, and trusted frontend origins before production deployment.
- Use demo data only in development or testing environments.

## Contributing

To contribute to the project:

1. Create a separate branch from the latest default branch.
2. Implement a focused improvement or bug fix.
3. Review and test the changes locally where applicable.
4. Commit changes using a clear and descriptive message.
5. Push the branch and open a pull request.
6. Include a summary of the changes and any relevant testing details.

Avoid committing sensitive files, unrelated changes, or generated dependency folders such as `node_modules`.
