# 🏢 Multi-Tenant Sales Agent Platform — Backend API Server

High-performance, secure backend API server for the Multi-Tenant Sales Automation Platform built with Node.js, Express, and cloud-native Supabase PostgreSQL.

---

## ⚡ Core Capabilities

- **Row Level Security (RLS)**: Isolated multi-tenant database policies across 11 core tables (`tenants`, `tenant_users`, `catalog_documents`, `agent_runs`, etc.).
- **Role Security Guards**: Built-in middleware (`backend/src/auth.js`) supporting 5 granular security roles:
  - 👑 `platform_admin`: Global platform management & tenant provisioning
  - 🏢 `tenant_admin`: Organization-wide unit administration
  - 🏬 `unit_manager`: Office / Unit scoped read access
  - 🛡️ `reviewer`: Compliance review & flag resolution write access
  - 📞 `operator`: Sales assist & call scorecard access
- **Agent Entitlements**: Runtime feature toggling for 5 AI Agents (`CALL-ASSIST`, `CALL-INTEL`, `REACTIVATE`, `AUDIENCE-SYNC`, `NETWORK-VIEW`).

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables (`.env.local`)
Create a `.env.local` file inside the `backend/` directory:
```env
PORT=4000
DATABASE_URL=postgresql://postgres.nbcjcsrxurkcpdywznby:[YOUR-PASSWORD]@aws-0-ap-northeast-2.pooler.supabase.com:6543/postgres
```

### 3. Run Database Migrations
```bash
node scripts/run-migration.mjs
```

### 4. Start the Server
```bash
npm start
```
The server will start at `http://localhost:4000` with endpoints:
- `GET /api/health` — Service status check
- `POST /api/v1/auth/login` — Authentication handler
- `GET /api/v1/tenants` — Tenant directory list
- `POST /api/v1/tenants` — Provision new tenant (platform_admin protected)
