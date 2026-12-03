# PrismChat

A full-stack, real-time AI assistant for **learning, development, creation, research, and career growth**. Users sign up, chat with a Gemini-powered assistant over WebSockets, review past conversations, rate answers, and personalize the bot. Admins get a usage and quality dashboard.

## Features

- **Authentication:** sign up and log in with JWT, bcrypt password hashing, protected API routes.
- **Real-time chat:** WebSocket streaming of replies, with a REST fallback.
- **Purpose-based modes:** Learning, Development, Creation, Research, and Career. Each mode gives the AI different instructions (for example, step-by-step teaching versus honest interview feedback).
- **Guardrails:** the system prompt keeps the assistant on topic, refuses harmful requests, tells it not to invent facts or sources, and stops user style notes from overriding the rules.
- **Chat history:** create, rename, delete, and reopen conversations.
- **Personalization:** chatbot name, theme (light/dark), language, default mode, and custom style notes.
- **Feedback:** thumbs up/down with an optional comment on each answer.
- **Admin analytics:** usage, active users, mode breakdown, ratings, response latency, and cache hit rate.
- **Reliability and security:** per-user rate limiting, response caching, input validation, and CORS.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Tailwind CSS 4, Vite |
| Backend A (default) | Node.js, Express, `ws`, SQLite (`node:sqlite`) |
| Backend B (optional) | Java 21, Spring Boot 3.4, Spring Security, Spring Data MongoDB |
| Database | SQLite (backend A), MongoDB / Atlas (backend B) |
| AI | Groq (Llama models, default when `GROQ_API_KEY` is set) or Google Gemini |
| Auth | JWT |

## How it runs

`npm run dev` starts one Node process that serves the React app, the REST API, and the `/ws` WebSocket.

By default the API is handled by the built-in Node backend (SQLite). To use the Spring Boot + MongoDB backend instead, set `SPRING_BACKEND_URL` and the Node server forwards every `/api` request and `/ws` connection to it. The browser always talks to one address, so the frontend needs no changes.

```
Browser ──► Node (Vite + Express, port 3000)
              ├── default:  built-in API ──► SQLite
              └── SPRING_BACKEND_URL set:  proxy /api and /ws ──► Spring Boot (port 8080) ──► MongoDB
                                                                          └──► Gemini API
```

## Getting started

### Prerequisites

- Node.js **22.5 or newer** (needed for the built-in `node:sqlite`)
- A free API key from [Groq](https://console.groq.com/keys) or [Google AI Studio](https://aistudio.google.com)
- For the Spring Boot backend only: JDK 21, Maven, and MongoDB (local or Atlas)

### Option A: Node backend (simplest)

```bash
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
# edit .env: set GROQ_API_KEY (or GEMINI_API_KEY) and JWT_SECRET
npm run dev
```

Open http://localhost:3000, create an account, and start chatting.

### Option B: Spring Boot + MongoDB backend

1. Set these environment variables (they are read by Spring, not by `.env`):

   | Variable | Purpose |
   | --- | --- |
   | `MONGODB_URI` | MongoDB connection string, with the database name (for example `.../prismchat?retryWrites=true&w=majority`) |
   | `GROQ_API_KEY` | Groq API key. If set, Groq is used for replies. |
   | `GROQ_MODEL` | Optional Groq model ID (default `openai/gpt-oss-120b`) |
   | `GEMINI_API_KEY` | Gemini API key (used when no Groq key is set) |
   | `JWT_SECRET` | JWT signing secret, 32+ characters |
   | `ADMIN_PASSCODE` | Optional admin passcode |
   | `GEMINI_MODEL` | Optional Gemini model ID |
   | `CORS_ORIGINS` | Allowed origins (default `http://localhost:3000,http://localhost:5173`) |

2. Start the backend:

   ```bash
   cd backend
   mvn spring-boot:run
   ```

   Check http://localhost:8080/api/health. In IntelliJ, enable **annotation processing** (Lombok) and use JDK 21.

3. In the project root `.env`, set `SPRING_BACKEND_URL=http://localhost:8080`, then run `npm run dev` and open http://localhost:3000.

To run the backend and a local MongoDB with Docker instead:

```bash
cd backend
docker compose up --build
```

### Admin access

If `ADMIN_PASSCODE` is empty, the **first** user to register with `"claimAdmin": true` becomes the admin. If it is set, the passcode must be supplied when claiming admin.

```http
POST /api/auth/register
{ "name": "Your Name", "email": "you@example.com", "password": "at-least-6-chars", "claimAdmin": true }
```

## Configuration reference (Node backend)

| Variable | Default | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` | none | Groq API key. If set, Groq is used for replies. |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Groq model ID |
| `LLM_PROVIDER` | auto | Force `groq` or `gemini` |
| `GEMINI_API_KEY` | none | Gemini API key (used when no Groq key is set) |
| `GEMINI_MODEL` | set in code | Gemini model ID |
| `JWT_SECRET` | random per start | JWT signing secret. Set it, or every restart logs users out. |
| `ADMIN_PASSCODE` | empty | Passcode for claiming admin |
| `PORT` | `3000` | Server port |
| `SPRING_BACKEND_URL` | empty | Forward `/api` and `/ws` to a Spring Boot server |

## API overview

Both backends expose the same routes. Everything except health, auth status, register, and login needs `Authorization: Bearer <token>`.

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
├── server.ts            Node server: Vite, Express API, WebSocket, optional Spring proxy
├── backend/             Spring Boot service (controllers, services, security, MongoDB models)
│   ├── Dockerfile
│   └── docker-compose.yml
├── index.html
├── vite.config.ts
└── .env.example
```

## Current limitations and roadmap

- The assistant answers from the model's own knowledge. **Retrieval-augmented generation (RAG)** over a document set, with source citations, is the next planned feature.
- There is no automated evaluation set yet. Planned: a small question set with expected answers and a score tracked per prompt change.
- There are no automated tests yet.
- The frontend is Vite + React and the real-time layer uses plain WebSockets (not Next.js or Socket.io).
- Deployment targets: frontend on Vercel, backend on Render (Docker), database on MongoDB Atlas.

<!--
Screenshots: save images in docs/ and add them here, for example:
![Chat](docs/chat.png)
![Admin analytics](docs/admin.png)
-->
