# CareerBridge AI — MongoDB Atlas Integration Report

**Task ID:** `REM-DB-01`
**Date:** 2026-12-03
**Scope:** Mongoose connection hardening, graceful shutdown, isolated test suite verification, and live MongoDB Atlas smoke test.

---

## 1. Live MongoDB Atlas Verification: PASS

- **Target:** Isolated `careerbridge_dev` database on MongoDB Atlas M0 cluster (`queuewise-staging`, AWS `ap-south-1`, MongoDB `8.0.39`). Credentials stored locally in `backend/.env` (untracked by Git, never logged).
- **Controlled Smoke Test Results:**
  - `connectDB(process.env.MONGODB_URI)`: **PASS** (`connected: true`, `dbName: "careerbridge_dev"`).
  - Controlled write (`_atlas_smoke_test.insertOne`): **PASS** (`inserted: true`).
  - Controlled read (`_atlas_smoke_test.findOne`): **PASS** (`readMatched: true`).
  - Test data cleanup (`_atlas_smoke_test.deleteOne`): **PASS** (`deletedCount: 1`).
  - Graceful shutdown (`disconnectDB()`): **PASS** (`disconnected: true`, `readyState === 0`).
- **Safety:** Existing cluster data and other databases/users were left untouched.

---

## 2. Connection & Shutdown Hardening

- `backend/src/config/db.js`:
  - Guarded `mongoose.connection` `error` and `disconnected` event listener registration with `listenersRegistered` to prevent duplicate listeners.
  - Enabled `strictQuery: true` and explicit pool/timeout options (`maxPoolSize`, `serverSelectionTimeoutMS`, `socketTimeoutMS`).
  - Safe `disconnectDB()` check (`mongoose.connection.readyState !== 0`).
- `backend/src/server.js`:
  - `SIGINT` and `SIGTERM` graceful shutdown handlers with re-entrancy guard (`shuttingDown`), 10s `.unref()`ed force-exit timer, `server.close()`, and `await disconnectDB()`.

---

## 3. Automated Test Isolation

- `backend/` Vitest suite (`npm.cmd test`) uses `mongodb-memory-server` and never touches Atlas or production data.
