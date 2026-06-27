# MeetSync — Video Conferencing Web App

A full-stack video conferencing application: real-time peer-to-peer video/audio
over **WebRTC**, signaling and chat over **Socket.IO**, with JWT-based
authentication and meeting history.

> Originally based on a course project; substantially reworked — WebRTC
> modernization, persistent auth, UI redesign, and several bug fixes (see
> [What's been improved](#whats-been-improved)).

---

## Features

- 🎥 **Live video calls** — multi-party WebRTC mesh with camera/mic toggle
- 🖥️ **Screen sharing** (via `replaceTrack`, no renegotiation churn)
- 💬 **Real-time chat** with unread badge and join/leave system notices
- 📌 **Pin a participant** to a large main stage
- 🔁 **Persistent login** — JWT access token + httpOnly refresh cookie; sessions
  survive a page refresh and tab reopen
- 🔄 **Auto-rejoin** — refreshing during a call rejoins instead of dropping to the lobby
- 🕘 **Meeting history** per user, with one-click rejoin
- 🎨 Clean, dark, office-ready UI

---

## Tech stack

| Layer | Tech |
|-------|------|
| Frontend | React (CRA), Material UI, socket.io-client, axios |
| Backend | Node.js, Express, Socket.IO |
| Database | MongoDB (Mongoose) |
| Auth | JWT (access + refresh), bcrypt, httpOnly cookies |
| Media | WebRTC (`addTrack`/`ontrack`/`replaceTrack`), Google STUN |

---

## Getting started

### Prerequisites
- Node.js 18+
- A MongoDB connection string (Atlas or local)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # then fill in MONGO_URI and JWT_SECRET
npm run dev
```

Generate a JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The API runs on `http://localhost:8000`.

### 2. Frontend

```bash
cd frontend
npm install
npm start
```

The app runs on `http://localhost:3000`. For local development, set
`IS_PROD = false` in `frontend/src/environment.js` so it targets your local backend.

### Testing a call
WebRTC needs two participants. Open the meeting URL in your normal browser and
again in an **Incognito window** (two normal tabs share one camera and won't
work). For a realistic test, use two devices on the same network.

---

## API

| Method | Route | Auth | Purpose |
|--------|-------|------|---------|
| POST | `/api/v1/users/register` | — | Create an account |
| POST | `/api/v1/users/login` | — | Log in, returns access token + sets refresh cookie |
| POST | `/api/v1/users/refresh` | cookie | Silently issue a new access token |
| POST | `/api/v1/users/logout` | cookie | Revoke refresh token |
| POST | `/api/v1/users/add_to_activity` | Bearer | Save a meeting to history |
| GET | `/api/v1/users/get_all_activity` | Bearer | Fetch meeting history |

---

## Architecture notes

- **Signaling**: clients exchange SDP offers/answers and ICE candidates through
  the Socket.IO `signal` event. Media flows peer-to-peer; the server never sees it.
- **Topology**: full mesh — each participant connects directly to every other.

---

## Deployment (Render + Vercel)

### Backend → Render
1. Push the repo to GitHub.
2. On [Render](https://render.com): **New → Blueprint**, point it at the repo
   (it reads [`render.yaml`](render.yaml)), or create a Web Service manually with
   root dir `backend`, build `npm install`, start `npm start`.
3. Set environment variables in the Render dashboard:
   - `MONGO_URI` — your Atlas connection string
   - `JWT_SECRET` — `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - `CORS_ORIGINS` — your Vercel URL (e.g. `https://meetsync.vercel.app`)
   - `NODE_ENV=production`
4. Deploy. Note the backend URL (e.g. `https://meetsync-backend.onrender.com`).

### Frontend → Vercel
1. On [Vercel](https://vercel.com): **Import Project**, set root dir to `frontend`.
2. Environment variables:
   - `REACT_APP_SERVER_URL` — your Render backend URL
   - `REACT_APP_TURN_URL`, `REACT_APP_TURN_USERNAME`, `REACT_APP_TURN_CREDENTIAL`
     — free TURN creds from [Metered OpenRelay](https://www.metered.ca/tools/openrelay/)
3. Deploy. [`vercel.json`](frontend/vercel.json) handles SPA routing so meeting
   URLs survive a refresh.

### Critical checklist
- [ ] **Rotate the MongoDB password** — the original is in git history.
- [ ] Both frontend and backend are **HTTPS** (required for camera + Secure cookies).
- [ ] `CORS_ORIGINS` (backend) exactly matches the Vercel origin — no trailing slash.
- [ ] TURN credentials set, or calls may fail across different networks.
- [ ] Render free tier sleeps after inactivity — first request may be slow.

---

## Known limitations

This is a portfolio/learning project. Honest about what it is **not**:

- **Full-mesh WebRTC** works well for ~2–4 participants but degrades beyond that.
  Scaling further requires an **SFU** (e.g. mediasoup, LiveKit, Janus).
- **In-memory signaling state** (`connections`, `messages`) lives in a single
  process — no horizontal scaling and state is lost on restart. Multi-instance
  would need a **Redis Socket.IO adapter**.
- **No automated tests**, rate limiting, or structured logging yet.
- Refresh tokens are single-value per user (no rotation/replay detection).

---

## What's been improved

- Migrated legacy WebRTC (`addStream`/`onaddstream`) → modern `addTrack`/`ontrack`
- Screen share via `replaceTrack` (instant, no renegotiation)
- Fixed: blank video after connect (camera was being re-requested while held)
- Fixed: duplicate participant tiles on rejoin; stale connection cleanup
- Fixed: unread-message badge counting incorrectly
- Auth overhaul: JWT access + refresh-cookie persistent login, protected routes
- Moved hardcoded DB credentials to environment variables
- Proper HTTP status codes; no stack traces leaked to clients
- Full UI redesign across all pages
