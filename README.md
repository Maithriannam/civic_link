# CivicLink — Empowering Every Hand

**CivicLink** is a full-stack community platform built with React, Vite, Tailwind CSS, Node.js, Express, and MongoDB Atlas, structured for seamless deployment on **Vercel**.

It connects citizens, local workers, service providers, and volunteers to discover nearby jobs, trusted services, local products, community discussions, and mutual daily assistance.

---

## Key Features

- **Role-Based Authentication & Authorization**:
  - Public registration for **Citizens** and **Service Providers** (Admin accounts are strictly created via the secure seed script).
  - JWT authentication, `bcrypt` password hashing, duplicate email protection, and account disable/reactivate controls.
- **Jobs Portal**:
  - Post, search, and filter local jobs by category, location, work type, and status (`Open → In Progress → Completed`).
  - Prevent duplicate applications, track application status history, accept/reject/complete applicants, and auto-archive completed/expired listings.
- **Services Marketplace**:
  - Service providers can add, edit, delete, and price services (or mark them as Free Community Services).
  - **Privacy Protection**: Provider phone and email remain hidden until the provider accepts a request.
- **Products Marketplace**:
  - List, edit, delete, search, and filter local products with client-compressed image upload or external HTTPS URLs.
  - Private seller contact info unlocks only after a purchase inquiry is accepted.
- **Community Forum**:
  - Create, edit, and delete posts and comments, attach optional images, like/unlike posts, and report inappropriate content.
- **Help & Support Module**:
  - Request free volunteer help or paid assistance (groceries, LPG gas pickup, elderly support, events), with an optional **anonymous posting** toggle and built-in community safety guidelines.
- **Unified Request Management & In-App Notifications**:
  - Full `Pending → Accepted / Rejected → Completed` workflow with status history, duplicate request prevention, contact unlocking, and database-backed notifications.
- **Protected Admin Dashboard**:
  - Platform analytics, user disable/reactivate controls, report review workflow, and content moderation across all modules.

---

## Tech Stack

- **Frontend**: React 18, Vite, JavaScript, Tailwind CSS, React Router DOM, Axios, Lucide React
- **Backend**: Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, Express Rate Limit
- **Database**: MongoDB Atlas
- **Hosting**: Vercel (Serverless Express API via `/api/index.js` + Vite SPA)

---

## Repository Structure

```text
GramaConnect/
├── api/
│   └── index.js                 # Root Vercel serverless entry point
├── backend/
│   ├── api/index.js             # Standalone backend Vercel entry point
│   ├── scripts/seed.js          # Idempotent database seed script
│   ├── src/
│   │   ├── config/              # env.js, Vercel-safe db.js connection cache
│   │   ├── controllers/         # REST API controllers
│   │   ├── middleware/          # auth, roles, errorHandler
│   │   ├── models/              # 11 Mongoose models (User, Job, Service, Product, ForumPost, Comment, HelpRequest, Application, Request, Notification, Report)
│   │   ├── routes/              # Express route modules
│   │   ├── services/            # notificationService, archiveService
│   │   ├── utils/               # apiResponse, pagination, sanitize
│   │   ├── app.js               # Express app (no app.listen)
│   │   └── server.js            # Local Node dev server
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
├── frontend/
│   ├── public/                  # logo.png, favicon.ico, product SVG assets
│   ├── src/
│   │   ├── api/axios.js         # Axios instance with JWT interceptor
│   │   ├── components/          # Navbar, Footer, ProtectedRoute, StatusBadge, ReportModal, etc.
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/               # All 23 application pages
│   │   └── utils/imageHelper.js
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
├── package.json
└── vercel.json                  # Single-project Vercel config
```

---

## Local Development Setup

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

In local development, **no `MONGO_URI` is required** — if `MONGO_URI` is not set, the backend automatically connects to your local MongoDB instance (`127.0.0.1:27017`, database `gramaconnect`), or you can configure `MONGO_HOST`, `MONGO_PORT`, and `MONGO_DB` individually.

Create `backend/.env` from `backend/.env.example`:

```env
# Use MONGO_URI for MongoDB Atlas (Vercel production), or omit it locally to use 127.0.0.1:27017 / gramaconnect
MONGO_HOST=127.0.0.1
MONGO_PORT=27017
MONGO_DB=gramaconnect
# MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/gramaconnect?retryWrites=true&w=majority

JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
PORT=5000
JOB_ARCHIVE_AFTER_DAYS=30
ADMIN_EMAIL=admin@gramaconnect.local
ADMIN_PASSWORD=ReplaceWithStrongAdminPassword
ADMIN_NAME=CivicLink Admin
```

Create `frontend/.env` from `frontend/.env.example` (optional for local dev since Vite proxies `/api` to `http://localhost:5000`):

```env
VITE_API_URL=/api
```

### 3. Seed Sample Data (Repeatable & Idempotent)

```bash
npm run seed
```

Running `npm run seed` multiple times safely skips existing records and never creates duplicates.

### 4. Start Development Servers

```bash
npm run dev
```

- Frontend runs on `http://localhost:5173`
- Backend API runs on `http://localhost:5000`

---

## Demo Credentials (Created by `npm run seed`)

> Note: Override `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` before seeding a production database.

| Role | Email | Default Seed Password |
| :--- | :--- | :--- |
| **Admin** | `admin@gramaconnect.local` | `Admin@12345` *(or `ADMIN_PASSWORD` from `.env`)* |
| **Citizen 1** | `lakshmi@gramaconnect.local` | `Password@123` |
| **Citizen 2** | `ramesh@gramaconnect.local` | `Password@123` |
| **Service Provider 1** | `suresh@gramaconnect.local` | `Password@123` |
| **Service Provider 2** | `meena@gramaconnect.local` | `Password@123` |

---

## Deploying to Vercel

### Option A: Single Vercel Project (Recommended)

The root `vercel.json` builds `frontend/dist` and routes `/api/(.*)` to `/api/index.js` while rewriting frontend SPA routes to `/index.html`.

1. Push this repository to GitHub.
2. Import the repository into Vercel (leave Root Directory as `./`).
3. Add these **Environment Variables** in Vercel Project Settings:
   - `MONGO_URI` — Your MongoDB Atlas connection string
   - `JWT_SECRET` — A strong random secret string
   - `FRONTEND_URL` — Your deployed Vercel URL (e.g., `https://gramaconnect.vercel.app`)
   - `NODE_ENV` — `production`
   - `VITE_API_URL` — `/api`
4. In **MongoDB Atlas → Network Access**, allow Vercel IP access (`0.0.0.0/0` or Vercel Static IPs).
5. Deploy, then run `npm run seed` locally once pointing to your Atlas `MONGO_URI` to create the Admin account and initial community listings.

### Option B: Separate Frontend & Backend Vercel Projects

- **Backend Project**: Set Root Directory to `backend`, add `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL` (the frontend's Vercel URL), and `NODE_ENV=production`.
- **Frontend Project**: Set Root Directory to `frontend`, add `VITE_API_URL=https://<your-backend>.vercel.app/api`.
