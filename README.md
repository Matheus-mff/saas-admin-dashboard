# SaaS Admin Dashboard

[English](./README.md) | [Português](./README.pt-BR.md)

A full-stack SaaS management dashboard built with Next.js, TypeScript, TanStack Query, Prisma, PostgreSQL, Auth.js, and Upstash Redis.

The application simulates a SaaS team's internal workspace for monitoring revenue, managing customers, plans, subscriptions, transactions, and team members, with role-based access and realistic demo data.

![Dashboard overview](./docs/screenshots/dashboard-light.png)

## Live Demo

**Live application:** [Open the live demo](https://saas-admin-dashboard-theta.vercel.app)

The project includes protected demo accounts so reviewers can test the three permission levels without creating their own data.

| Role    | Email               | Password           |
| ------- | ------------------- | ------------------ |
| Admin   | `admin@email.com`   | `AdminDemo2026!`   |
| Manager | `manager@email.com` | `ManagerDemo2026!` |
| User    | `user@email.com`    | `UserDemo2026!`    |

> The published demo accounts are intentionally protected from changes that would break the public credentials.

## Features

- **Analytics:** monthly recurring revenue (MRR), annual recurring revenue (ARR = MRR × 12), active subscriptions, customers, paid revenue, recent transactions, and charts for revenue, subscription growth, status, and plan distribution.
- **Management:** customer and plan creation, editing, and guarded deletion; subscription creation and status changes; Admin-only team management.
- **Authentication:** account registration with a separate workspace, protected routes, and Admin, Manager, and User permissions.
- **Data tables:** search, status filters, sorting, pagination, loading skeletons, empty and error states, confirmation dialogs, and toast feedback.
- **Notifications:** payment and subscription alerts derived from business data, with unseen counts and indicators for unresolved alerts. Seen state is stored per account in the browser.
- **Responsive UI:** light/dark themes, desktop sidebar, mobile navigation drawer, horizontally scrollable tables, responsive pagination, and viewport-safe modals.

## Screenshots

### Subscription Management

![Subscription management](./docs/screenshots/subscriptions.png)

### Dark Mode

![Dashboard dark mode](./docs/screenshots/dashboard-dark.png)

### Authentication and Demo Roles

![Login and demo accounts](./docs/screenshots/login.png)

## Role-Based Permissions

| Capability                                                   | Admin | Manager | User |
| ------------------------------------------------------------ | :---: | :-----: | :--: |
| View dashboard analytics                                     |   ✓   |    ✓    |  ✓   |
| View team, customers, plans, subscriptions, and transactions |   ✓   |    ✓    |  ✓   |
| Create/edit/delete team members                              |   ✓   |    —    |  —   |
| Create/edit/delete customers                                 |   ✓   |    ✓    |  —   |
| Create/edit/delete plans                                     |   ✓   |    ✓    |  —   |
| Create subscriptions                                         |   ✓   |    ✓    |  —   |
| Update subscription status                                   |   ✓   |    ✓    |  —   |
| Update personal settings                                     |   ✓   |    ✓    |  ✓   |
| Update workspace name                                        |   ✓   |    —    |  —   |

Permissions are enforced by server-side authorization. Public demo accounts are protected, self-deletion is blocked, and the API checks that each workspace retains an Admin. Customers and plans with subscription history cannot be deleted.

## Tech Stack

| Area             | Technology                                           |
| ---------------- | ---------------------------------------------------- |
| Framework        | Next.js (App Router)                                 |
| UI               | React + TypeScript                                   |
| Styling          | Tailwind CSS + shared global design tokens/styles    |
| Server state     | TanStack Query                                      |
| Database         | PostgreSQL (Prisma Postgres)                         |
| ORM              | Prisma                                               |
| Authentication   | Auth.js / NextAuth credentials provider              |
| Validation       | Zod                                                  |
| Rate limiting    | Upstash Redis + Upstash Ratelimit                    |
| Password hashing | bcryptjs                                             |
| Charts           | Recharts with reusable Tremor-based chart components |
| Icons            | Lucide React + Remix Icon React                      |
| Deployment       | Vercel                                               |
| Code quality     | ESLint + Prettier                                    |
| Testing          | Vitest                                               |

## Architecture

```text
Page / UI
   ↓
Custom Hook / TanStack Query
   ↓
Service
   ↓
API Route
   ↓
Prisma
   ↓
PostgreSQL
```

- **Server state:** TanStack Query handles loading and errors, cached reads, request cancellation, and mutations. Queries are fresh for 30 seconds by default; successful mutations invalidate related query keys. The cache is scoped to the authenticated user, workspace, and role.
- **Authentication and authorization:** Auth.js credentials authentication uses bcrypt-hashed passwords and JWT-based sessions with refreshed user data and Zod validation. Reusable API authorization helpers enforce role and workspace access on the server.
- **Security:** Upstash Redis provides sliding-window rate limits for login, registration, and password changes. Public demo accounts remain subject to IP-based login limits but are exempt from the additional account-wide login limit. Rate-limited authentication operations fail safely when the service is unavailable. New passwords require at least eight characters and cannot exceed bcrypt's 72-byte limit. Security headers include framing protection, content-type protection, referrer and permissions policies, and targeted Content Security Policy directives.
- **Database integrity:** PostgreSQL uses `ON DELETE RESTRICT` to protect customers and plans referenced by subscriptions. A partial unique index on `Subscription.customerId` prevents more than one Active or Trialing subscription per customer, including during concurrent requests. Relevant database constraint errors return HTTP `409 Conflict`.

Redis is used for rate limiting; PostgreSQL is the primary database and TanStack Query manages the browser's server-state cache.

## Application Domain

```text
Workspace
├── Team Members (Users)
├── Customers
│   └── Subscriptions
│       ├── Plan
│       └── Transactions
├── Plans
├── Subscriptions
└── Transactions
```

Team members use the administration system; customers purchase the SaaS product. Plans define monthly subscription prices, subscriptions connect customers to plans, and transactions record payment events (Paid, Pending, Failed, or Refunded). Customers may exist without a subscription and retain multiple Canceled subscriptions over time.

## Project Structure

```text
saas-admin-dashboard/
├── docs/screenshots/     # README images
├── prisma/
│   ├── migrations/       # Versioned database changes
│   ├── schema.prisma      # Models and relations
│   └── seed.ts            # Demo data
├── public/
├── src/
│   ├── app/               # Pages, layouts, API routes, and Server Actions
│   ├── components/        # UI and QueryProvider
│   ├── hooks/             # Client-side data and React logic
│   ├── services/          # API communication
│   ├── lib/               # Database, authorization, and shared helpers
│   ├── constants/
│   ├── contexts/
│   ├── types/
│   ├── utils/
│   ├── auth.ts            # Auth.js configuration
│   └── proxy.ts           # Authentication-aware route checkpoint
├── prisma.config.ts
├── vitest.config.mts
└── package.json
```

The generated Prisma client and real environment files are not committed.

## Getting Started

**Prerequisites:** Node.js 24 and npm, a dedicated development PostgreSQL database, and an Upstash Redis database with REST credentials.

### 1. Clone and install

```bash
git clone https://github.com/Matheus-mff/saas-admin-dashboard.git
cd saas-admin-dashboard
npm ci
```

### 2. Configure environment variables

Create a `.env` file at the project root:

```env
DATABASE_URL="postgresql://USER:PASSWORD@POOLED_HOST:PORT/DATABASE?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@DIRECT_HOST:PORT/DATABASE?sslmode=require"
AUTH_SECRET="YOUR_AUTH_SECRET"
UPSTASH_REDIS_REST_URL="YOUR_REDIS_REST_URL"
UPSTASH_REDIS_REST_TOKEN="YOUR_REDIS_REST_TOKEN"
```

- `DATABASE_URL` is the pooled application connection; `DIRECT_URL` is the direct connection for Prisma CLI operations and migrations. Both must point to the same **development database**. Prisma Postgres uses `pooled.db.prisma.io` and `db.prisma.io`, respectively. If your provider has no pooler, both can use the same direct URL. Use the complete connection strings supplied by your provider.
- Generate an authentication secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`.
- Copy the REST URL and token from Upstash. Keep all these variables server-side and never commit actual credentials.

### 3. Initialize the development database

```bash
npx prisma generate
npx prisma migrate deploy
```

To populate the database with the demo workspace, accounts, customers, plans, subscriptions, and transactions, run:

```bash
npx prisma db seed
```

> **Warning:** the seed deletes all existing records in the application's tables, including all workspaces. Run it only on a dedicated development/demo database that is safe to reset. Never seed production.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Database migrations

Development and production have separate databases. Apply reviewed migrations to each using its direct connection; the Vercel build generates Prisma Client but does not automatically apply migrations. The subscription integrity migration defines its partial unique index directly in SQL rather than using Prisma's preview feature. Preserve that index in future database changes.

## Scripts and Testing

```bash
npm run dev      # Start the development server
npm run lint     # Run ESLint
npm test         # Run Vitest once
npm run build    # Generate Prisma Client and create a production build
npm start        # Run the production server after building
```

The suite contains **19 automated tests across four files**, covering password validation, API authorization, registration rate limiting, and subscription conflicts. API-handler tests mock external dependencies; they do not require a live database or Redis connection and are not end-to-end tests.

Before publishing changes, I run lint, tests, and a production build, complemented by manual testing against the development database.

## Project Scope

This is a portfolio SaaS administration project, not a real billing provider. Transactions are simulated records, not actual payments. The seeded workspace provides coherent demo data for analytics and management workflows, while per-account notification read state is stored locally in the browser rather than synchronized between devices.

## Author

**Matheus Faria**

Front-end developer focused on React, TypeScript, and Next.js.
