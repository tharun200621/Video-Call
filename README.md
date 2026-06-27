# MeetSync

A full-stack video conferencing web app. Peer-to-peer video/audio over WebRTC,
signaling and chat over Socket.IO, JWT authentication, and per-user meeting history.

## Features

- Multi-party video calls with camera/mic toggle
- Screen sharing
- Real-time chat with unread indicator and join/leave notices
- Pin a participant to the main view
- Persistent login (JWT access token + httpOnly refresh cookie)
- Auto-rejoin if the page is refreshed mid-call
- Meeting history with one-click rejoin

## Tech stack

- **Frontend:** React, Material UI, socket.io-client, axios
- **Backend:** Node.js, Express, Socket.IO
- **Database:** MongoDB (Mongoose)
- **Auth:** JWT (access + refresh), bcrypt, httpOnly cookies
- **Media:** WebRTC (`addTrack`/`ontrack`/`replaceTrack`), STUN/TURN

## Getting started

Requires Node.js 18+ and a MongoDB connection string.

**Backend**
```bash
cd backend
npm install
cp .env.example .env        # fill in MONGO_URI and JWT_SECRET
npm run dev                  # http://localhost:8000
```
Generate a JWT secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

**Frontend**
```bash
cd frontend
npm install
npm start                    # http://localhost:3000
```

To test a call, open the meeting URL in a normal window and again in an Incognito
window (two normal tabs share one camera). Two devices on the same network also work.

## API

| Method | Route | Auth | Purpose |
|--------|-------|------|---------|
| POST | `/api/v1/users/register` | — | Create an account |
| POST | `/api/v1/users/login` | — | Log in; returns access token, sets refresh cookie |
| POST | `/api/v1/users/refresh` | cookie | Issue a new access token |
| POST | `/api/v1/users/logout` | cookie | Revoke refresh token |
| POST | `/api/v1/users/add_to_activity` | Bearer | Save a meeting to history |
| GET | `/api/v1/users/get_all_activity` | Bearer | Get meeting history |

## How it works

Clients exchange SDP offers/answers and ICE candidates through the Socket.IO
`signal` event. Media flows directly peer-to-peer; the server only relays
signaling and chat. The topology is a full mesh — every participant connects to
every other.

## Deployment

Backend on Render, frontend on Vercel.

- **Render:** set root dir to `backend`; provides `MONGO_URI`, `JWT_SECRET`,
  `CORS_ORIGINS` (the frontend URL), `NODE_ENV=production`. `render.yaml` is included.
- **Vercel:** set root dir to `frontend`; provides `REACT_APP_SERVER_URL` (the
  backend URL) and `REACT_APP_TURN_*` for a TURN server. `vercel.json` handles
  SPA routing.

Both ends must be HTTPS (required for camera access and Secure cookies), and
`CORS_ORIGINS` must match the frontend origin exactly.

## Limitations

- Full-mesh WebRTC suits small calls; large rooms need an SFU.
- Signaling state is in-memory and single-process; scaling out needs a Redis adapter.
- No automated tests or rate limiting yet.
