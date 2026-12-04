# LedgerBank — Full-Stack Double-Entry Banking & Ledger Platform

**Live Demo:** [https://ledgerbank-app.vercel.app](https://ledgerbank-app.vercel.app)

A full-stack core banking and financial ledger application built with **Node.js, Express 5, MongoDB (Atlas), Next.js 16, React 19, Tailwind CSS, Docker, and Vercel**.

Designed around real-world financial systems principles, every balance in the platform is **derived in real time from an append-only, immutable double-entry ledger** rather than mutating a stored balance column.

---

## Key Features & Engineering Architecture

### 1. Double-Entry Bookkeeping & Ledger Immutability
- Every movement of money records two balanced entries (`DEBIT` from source, `CREDIT` to destination) such that $\sum \text{Credits} - \sum \text{Debits} = 0$ system-wide.
- **No balance field is stored directly on account documents** — balances are aggregated directly from the `ledgers` collection.
- Mongoose pre-hooks strictly block modification or deletion of historical ledger records, maintaining a tamper-evident audit trail.
- Deposits pull funds from the internal **Central Bank Reserve** (`reserve@bank.internal`) via double-entry bookkeeping so funds never appear without a corresponding debit.

### 2. ACID Transactions & Idempotency
- Multi-document MongoDB sessions (`mongoose.startSession()`) ensure transfers either commit both ledger legs atomically or roll back completely on error or insufficient balance.
- Unique `idempotencyKey` validation prevents duplicate transfers or double-debits during network retries or double-clicks.

### 3. Enterprise Security & Authentication
- **Password & Passwordless OTP Auth:** Registration, login, and password resets backed by 6-digit OTPs delivered via live **Gmail SMTP** (`nodemailer`).
- **JWT Revocation (`jti` + Blacklist):** Each JWT includes a cryptographic UUID (`jti`); logging out blacklists the token in MongoDB to prevent reuse.
- **IDOR & Overdraft Defense:** Ownership middleware enforces that customers can only query balances, deposit, or transfer from their own active accounts.
- **Role-Based Access Control (RBAC):** Supports `customer`, `support`, and `admin` roles (account freezing/unfreezing and double-entry transaction reversals).
- **HTTP Hardening:** Configured with `helmet`, strict CORS origins, `express-rate-limit`, and `zod` schema validation.

### 4. Modern Full-Stack Frontend (Next.js 16 + React Query)
- Responsive banking dashboard with real-time portfolio analytics (`SummaryCards`, `AnalyticsChart`), account management (`AccountList`, unique 10-digit account numbers), recipient verification lookup, self-transfers, and transaction history filtering/pagination.
- Persistent **Light / Dark theme** toggle and session-safe authentication state across browser reloads.

### 5. Automated Integration Test Suite
- Includes **53 automated integration tests** in `test-runner.js` covering registration, OTP flows, IDOR protection, overdraft prevention, idempotency, ledger immutability, reversals, and multi-currency isolation.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 16, React 19, TanStack React Query, React Hook Form, Zod, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js 22, Express 5, Mongoose 8, JWT, Bcryptjs, Zod, Helmet, Express Rate Limit, Nodemailer |
| **Database** | MongoDB Atlas (Cloud Replica Set for ACID transactions) |
| **DevOps & Deployment** | Docker (Multi-stage frontend + minimal production backend), Docker Compose, Vercel |

---

## Project Structure

```text
Backend-ledger-main/
├── api/
│   └── index.js                # Vercel serverless Express entrypoint
├── vercel.json                 # Vercel rewrite config for serverless API routing
├── Dockerfile                  # Production Node 22 Alpine backend container
├── docker-compose.yml          # Orchestrates backend & frontend (connects to MongoDB Atlas)
├── .dockerignore
├── server.js                   # Express server entry point
├── test-runner.js              # 53-case backend integration test suite
├── .env.example                # Environment variable template
├── src/
│   ├── app.js                  # Express middleware, CORS, Helmet, routes, /health
│   ├── config/db.js            # MongoDB connection setup
│   ├── controllers/            # auth, account, transaction, admin controllers
│   ├── middlewares/            # JWT auth, RBAC, IDOR ownership check, rate limiters, validation
│   ├── models/                 # User, Account, Transaction, Ledger, OTP, TokenBlacklist
│   ├── routes/                 # /api/auth, /api/account, /api/transactions, /api/admin
│   ├── services/               # Account, transaction, and Gmail SMTP email services
│   ├── scripts/                # Account number migration helper
│   ├── utils/                  # AppError, catchAsync, pagination
│   └── validators/             # Zod schemas
└── client/
    ├── Dockerfile              # 3-stage Next.js standalone production build
    ├── .dockerignore
    ├── next.config.mjs         # Configured with output: "standalone"
    ├── app/                    # App Router pages (/, /login, /register, /dashboard)
    ├── components/             # Modals, dashboard analytics, account cards, admin panel, UI
    ├── context/                # AuthContext, ThemeContext, ToastContext
    ├── hooks/                  # useAuth hook
    └── lib/                    # API client, React Query helpers, Zod form validators
```

---

## Quick Start with Docker (Recommended)

The application is containerized with **MongoDB Atlas** as the external cloud database (no local database container required).

### Prerequisites
- **Docker Desktop** installed and running
- A **MongoDB Atlas** connection URI (with your IP allowed under Atlas Network Access)
- A **Gmail App Password** (if testing live OTP emails)

### 1. Configure Environment Variables
Copy `.env.example` to `.env` in `Backend-ledger-main/` and fill in your credentials:

```env
PORT=3000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/backend-ledger
JWT_SECRET=your_secure_random_jwt_secret
FRONTEND_URL=http://localhost:3001

GMAIL_USER=your_email@gmail.com
GMAIL_APP_PASSWORD=your_16_char_app_password
```

> **Note:** Always include the database name (e.g. `/backend-ledger`) at the end of your MongoDB Atlas `MONGO_URI`; otherwise MongoDB defaults to the `test` database.

### 2. Build and Run Containers

```bash
docker compose up -d --build
```

### 3. Access the Application
- **Frontend UI:** http://localhost:3001
- **Backend API:** http://localhost:3000
- **Health Check:** http://localhost:3000/health

### Useful Docker Commands

```bash
# View container status & health
docker compose ps

# Stream live backend & frontend logs
docker compose logs -f

# Stop and remove containers
docker compose down
```

---

## Local Development Setup (Without Docker)

1. **Install backend dependencies and start API (Port 3000):**
   ```bash
   npm install
   npm run dev
   ```

2. **Configure frontend environment (`client/.env.local`):**
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3000/api
   ```

3. **Install frontend dependencies and start Next.js (Port 3001):**
   ```bash
   cd client
   npm install
   npm run dev -- -p 3001
   ```

---

## Running Automated Tests

Ensure MongoDB is reachable (configured in `.env` or local MongoDB) and run:

```bash
npm test
```

Runs `test-runner.js` against an isolated test port (`3099`) and verifies all **53 integration test assertions**.

---

## API Endpoints Overview

### Health
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Container & API liveness check |

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new customer and initialize an INR account |
| `POST` | `/api/auth/login` | Public | Authenticate with email & password |
| `POST` | `/api/auth/logout` | Public | Blacklist active JWT and clear session cookie |
| `POST` | `/api/auth/send-otp` | Public | Dispatch 6-digit OTP via Gmail SMTP (`REGISTRATION` / `LOGIN`) |
| `POST` | `/api/auth/register-with-otp` | Public | Verify email OTP and register account |
| `POST` | `/api/auth/verify-otp-login` | Public | Passwordless login via email OTP |
| `POST` | `/api/auth/forgot-password` | Public | Send password reset OTP to registered Gmail |
| `POST` | `/api/auth/reset-password` | Public | Verify OTP and reset user password |
| `GET` | `/api/auth/me` | Protected | Fetch logged-in user profile |
| `PATCH` | `/api/auth/change-password` | Protected | Update password after verifying current password |

### Accounts (`/api/account`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/account/` | Protected | Open a new multi-currency bank account with unique 10-digit account number |
| `GET` | `/api/account/` | Protected | List all user accounts with real-time ledger balances |
| `GET` | `/api/account/summary` | Protected | Portfolio balance, total credits/debits, and recent transactions |
| `GET` | `/api/account/lookup/:accountId` | Protected | Verify recipient account holder and status by ID or 10-digit number |
| `GET` | `/api/account/balance/:accountId` | Owner / Admin | Get derived ledger balance for a specific account |
| `POST` | `/api/account/deposit` | Owner / Admin | Deposit funds from Central Bank Reserve into an active account |
| `PATCH` | `/api/account/:accountId/close` | Owner / Admin | Close an active account (requires zero balance) |

### Transactions (`/api/transactions`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/transactions/` | Protected | Execute atomic double-entry transfer (`fromAccount`, `toAccount`, `amount`, `idempotencyKey`) |
| `POST` | `/api/transactions/system/initial-funds` | System User | Seed initial funds from system reserve account |
| `POST` | `/api/transactions/:id/reverse` | Admin / Support | Execute double-entry reversal of a completed transaction |
| `GET` | `/api/transactions/` | Protected | Paginated, filterable, sortable transaction history |
| `GET` | `/api/transactions/account/:accountId` | Owner / Admin | Paginated transactions for a specific account |

### Admin (`/api/admin`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `PATCH` | `/api/admin/accounts/:id/freeze` | Admin | Freeze an account (blocks outgoing/incoming transfers) |
| `PATCH` | `/api/admin/accounts/:id/unfreeze` | Admin | Reactivate a frozen account |
| `GET` | `/api/admin/users` | Admin / Support | List registered users |
| `GET` | `/api/admin/users/:id/transactions` | Admin / Support | Inspect a specific user's transaction activity |
