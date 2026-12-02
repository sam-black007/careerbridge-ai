# Environment Variables Contract — CareerBridge AI

**Status:** FROZEN (Phase 1)  
**Security Rule:** Never commit `.env` files. Commit only `.env.example` with placeholder values. Never expose backend secrets (`GEMINI_API_KEY`, `MONGODB_URI`, `JWT_SECRET`) in `frontend/` code or `VITE_*` variables.

---

## 1. Backend (`backend/.env` / `backend/.env.example`)

| Variable | Required | Default / Example | Description |
|---|---|---|---|
| `NODE_ENV` | Yes | `development` | `development` \| `test` \| `production` |
| `PORT` | Yes | `5000` | Express HTTP server port |
| `MONGODB_URI` | Yes | `mongodb+srv://<user>:<password>@cluster.mongodb.net/careerbridge_dev` | MongoDB Atlas connection string (use local/test DB for tests) |
| `JWT_SECRET` | Yes | `replace-with-64-char-random-hex-secret` | HMAC-SHA256 signing secret (min 32 chars) |
| `JWT_EXPIRES_IN` | No | `24h` | Access token TTL |
| `CORS_ORIGIN` | Yes | `http://localhost:5173` | Allowed frontend origin(s) |
| `GEMINI_API_KEY` | Yes (for AI) | `replace-with-gemini-api-key` | Server-side Google Gemini API key |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Default Gemini model ID used by provider abstraction |
| `AI_TIMEOUT_MS` | No | `15000` | Per-request timeout for Gemini API calls |
| `MAX_RESUME_SIZE_MB` | No | `5` | Maximum PDF upload size in MB |

---

## 2. Frontend (`frontend/.env` / `frontend/.env.example`)

| Variable | Required | Default / Example | Description |
|---|---|---|---|
| `VITE_API_BASE_URL` | Yes | `http://localhost:5000/api/v1` | Base URL for Axios API client |

---

## 3. Windows PowerShell Note

- Run all npm commands using `npm.cmd` (or `cmd /c npm ...`) because `npm.ps1` is blocked by default PowerShell ExecutionPolicy on this machine.
