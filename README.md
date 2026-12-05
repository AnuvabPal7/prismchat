# PrismChat

A full-stack, real-time AI assistant for **learning, development, creation, research, and career growth**. Users sign up, chat with a Groq-powered assistant over WebSockets, review past conversations, rate answers, and personalize the bot. Admins get a usage and quality dashboard.

**Live demo:** https://prismchat-iota.vercel.app

> The backend runs on Render's free tier, so it sleeps when idle. The first request after a quiet period can take about a minute.

## Features

- **Authentication:** sign up and log in with JWT, bcrypt password hashing, protected API routes.
- **Real-time chat:** WebSocket delivery with a typing indicator, and an automatic REST fallback when the socket is down.
- **Purpose-based modes:** Learning, Development, Creation, Research, and Career. Each mode gives the AI different instructions (for example, step-by-step teaching versus honest interview feedback).
- **Guardrails:** the system prompt keeps the assistant on topic, makes it refuse off-topic and harmful requests, tells it not to invent facts or sources, and stops user style notes from overriding the rules.
- **Usage limits:** 5 AI replies per day per account and 5 per day per network address (resets at midnight IST), plus a per-minute rate limit. All are counted in MongoDB, so they survive restarts.
- **Chat history:** create, rename, delete, and reopen conversations.
- **Personalization:** chatbot name, theme (light/dark), language, default mode, and custom style notes.
- **Feedback:** thumbs up/down with an optional comment on each answer.
- **Admin analytics:** usage, active users, mode breakdown, ratings, response latency, and cache hit rate.
- **Reliability and security:** response caching, input validation, and CORS restricted to the deployed frontend.

## Screenshots

### Admin dashboard
![Admin dashboard](screenshots/dashboard.png)

### Chat modes and guardrails
![Chat feature](screenshots/feature.png)

### Protected API
Requests without a JWT are rejected with a 401 and a JSON message.

![Protected API](screenshots/protected-api.png)
## Architecture

```
Browser (Vercel, React)
   │  REST  /api/*        WebSocket  /ws
   ▼
Spring Boot API (Render, Docker)
   ├──► MongoDB Atlas  (users, chat sessions, messages, feedback)
   └──► Groq API       (LLM replies)
```

The frontend reads the backend address from the `API_BASE` constant in `frontend/services/api.ts`.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Tailwind CSS 4, Vite (hosted on Vercel) |
| Backend | Java 21, Spring Boot 3.4, Spring Security, WebSocket (hosted on Render with Docker) |
| Database | MongoDB Atlas |
| AI | Groq API (`openai/gpt-oss-120b` by default) |
| Auth | JWT |

`server.ts` is an optional Node + SQLite backend with the same API. It is used for quick local experiments and is not part of the deployment.

## Run it locally

### Prerequisites

- Node.js 22.5 or newer
- JDK 21 and Maven
- A MongoDB database (a free [Atlas](https://www.mongodb.com/atlas) cluster or a local MongoDB)
- A free API key from [Groq](https://console.groq.com/keys)

### 1. Start the backend

Set these environment variables (Windows user variables, or `export` in your shell), then run Spring Boot:

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string with the database name, for example `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/prismchat?retryWrites=true&w=majority` |
| `GROQ_API_KEY` | Groq API key |
| `JWT_SECRET` | JWT signing secret, 32+ characters |
| `CORS_ORIGINS` | Allowed frontend origins (default `http://localhost:3000,http://localhost:5173`) |
| `GROQ_MODEL` | Optional Groq model ID (default `openai/gpt-oss-120b`) |
| `ADMIN_PASSCODE` | Optional passcode required to claim the admin role |

```bash
cd backend
mvn spring-boot:run
```

Check http://localhost:8080/api/health. In IntelliJ, enable annotation processing (Lombok) and use JDK 21.

### 2. Start the frontend

In `frontend/services/api.ts`, set `API_BASE` to `'http://localhost:8080'`, then:

```bash
npm install
npm run dev
```

Open http://localhost:3000, create an account, and start chatting.

### Admin access

If `ADMIN_PASSCODE` is empty, the **first** user to register with `"claimAdmin": true` becomes the admin. Once an admin exists, further claims are rejected. If a passcode is set, it must be supplied when claiming.

```http
POST /api/auth/register
{ "name": "Your Name", "email": "you@example.com", "password": "at-least-6-chars", "claimAdmin": true }
```

## Deployment

- **Backend (Render):** new Web Service from this repo, language **Docker**, root directory `backend`, health check path `/api/health`. Set `MONGODB_URI`, `GROQ_API_KEY`, `JWT_SECRET`, and `CORS_ORIGINS` (the Vercel URL, no trailing slash).
- **Database (Atlas):** create a cluster and a database user, and allow Render's addresses under Network Access.
- **Frontend (Vercel):** import the repo with the Vite preset (build command `npm run build`, output directory `dist`). Set `API_BASE` to the Render URL before deploying.

## API overview

Everything except health, auth status, register, and login needs `Authorization: Bearer <token>`.

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/auth/status` | Whether an admin passcode is configured |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in, returns a JWT |
| GET | `/api/auth/me` | Current user |
| PUT | `/api/user/preferences` | Update personalization |
| GET / POST | `/api/chats/sessions` | List or create conversations |
| PATCH / DELETE | `/api/chats/sessions/:id` | Rename or delete a conversation |
| GET / POST | `/api/chats/sessions/:id/messages` | Read or send messages (REST) |
| POST | `/api/chats/messages/:id/feedback` | Rate an answer |
| GET | `/api/admin/analytics` | Admin dashboard data |
| WS | `/ws` | Real-time chat (send `{type:"auth", token}` first, then `{type:"chat:send", ...}`) |

## Project structure

```
prismchat/
├── frontend/            React app (components, services, types)
├── backend/             Spring Boot service (controllers, services, security, MongoDB models)
│   ├── Dockerfile
│   └── docker-compose.yml
├── server.ts            Optional Node + SQLite backend and Vite dev server
├── index.html
└── vite.config.ts
```

## Limitations and roadmap

- The assistant answers from the model's own training knowledge. It cannot browse the web, so recent facts can be out of date.
- Planned: **retrieval-augmented generation (RAG)** over a document set, with source citations.
- Planned: a small evaluation set (questions with expected answers) to score prompt and model changes.
- There are no automated tests yet.
- The daily limits are by account and network address. A new account on a new network gets a fresh allowance.
- Real-time chat uses plain WebSockets; replies arrive as complete messages, not token by token.