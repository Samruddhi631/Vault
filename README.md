<div align="center">

# Vault

### *A Persistent AI Chat Workspace with Real-Time Responses and Long-Term Memory*

[![React](https://img.shields.io/badge/Frontend-React%2019-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Tooling-Vite%207-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Express](https://img.shields.io/badge/Backend-Express%205-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB%20%7C%20Mongoose-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO-010101?style=flat-square&logo=socketdotio&logoColor=white)](https://socket.io/)
[![Groq](https://img.shields.io/badge/AI-Groq-F55036?style=flat-square)](https://groq.com/)
[![Google Gemini](https://img.shields.io/badge/Embeddings-Google%20Gemini-4285F4?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev/)
[![Pinecone](https://img.shields.io/badge/Memory-Pinecone-000000?style=flat-square)](https://www.pinecone.io/)

<p align="center">
  <b>Sign in, start a conversation, and keep the context close.</b><br/>
  Vault combines a responsive React interface with authenticated chat storage,<br/>
  real-time AI responses, and vector-powered conversation memory.
</p>

[Key Features](#3-key-features) • [System Architecture](#4-system-architecture) • [API Reference](#11-api-specification) • [Local Setup](#13-installation--setup) • [User Manual](#16-user-manual)

</div>

---

## Table of Contents

- [1. Executive Summary](#1-executive-summary)
- [2. Problem Statement](#2-problem-statement)
- [3. Key Features](#3-key-features)
- [4. System Architecture](#4-system-architecture)
- [5. Request and Data Flow](#5-request-and-data-flow)
- [6. Core Modules](#6-core-modules)
- [7. Data Model](#7-data-model)
- [8. Authentication and Session Flow](#8-authentication-and-session-flow)
- [9. AI and Memory Flow](#9-ai-and-memory-flow)
- [10. Technology Stack](#10-technology-stack)
- [11. API Specification](#11-api-specification)
- [12. Project Structure](#12-project-structure)
- [13. Installation and Setup](#13-installation--setup)
- [14. Configuration and Environment Variables](#14-configuration-and-environment-variables)
- [15. Running the System](#15-running-the-system)
- [16. User Manual](#16-user-manual)
- [17. Verification and Testing](#17-verification-and-testing)
- [18. Security Safeguards](#18-security-safeguards)
- [19. Known Limitations](#19-known-limitations)
- [20. Future Roadmap](#20-future-roadmap)
- [21. Design System](#21-design-system)

---

## 1. Executive Summary

**Vault** is a full-stack conversational AI application that lets users create accounts, start chat conversations, and revisit previous messages. It uses a React frontend for the chat experience and an Express backend for authentication, persisted chat records, AI generation, embeddings, and real-time delivery.

```text
React UI ──▶ Express REST API ──▶ MongoDB
    │                                  │
    └──────── Socket.IO ──▶ Groq AI ──┘
                                  │
                    Gemini Embeddings ──▶ Pinecone Memory
```

Vault delivers:

- **Secure Account Access**: Email/password and Google Sign-In with HTTP-only JWT session cookies.
- **Persistent Conversations**: MongoDB stores users, chat titles, and ordered messages.
- **Real-Time AI Delivery**: Socket.IO sends responses as they are generated and reports chat errors.
- **Relevant Context**: Gemini embeddings and Pinecone retrieve related past messages for the AI.
- **Responsive Chat UI**: Redux-managed chat history, draft conversations, sidebar search, loading states, and error popups.
- **Markdown Responses**: Assistant output supports standard Markdown and GitHub Flavored Markdown.
- **Combined Deployment**: Vite builds the frontend into `backend/public`, allowing Express to serve the complete application.

---

## 2. Problem Statement

Many simple chat demos lose context after a page refresh or only keep data in browser memory. Vault separates temporary interface state from durable account data and combines both short-term and long-term context.

| Challenge | Basic Chat Demo | Vault Architecture |
| :--- | :--- | :--- |
| Session continuity | Login state or chat state is lost on refresh | JWT cookie restores the user; MongoDB restores conversations |
| Historical context | Only the current page state is available | MongoDB stores every user and assistant message |
| Conversation relevance | AI receives no information outside the current request | Pinecone retrieves related user memory by vector similarity |
| Real-time delivery | Requests wait for a complete HTTP response | Socket.IO streams the response event to the browser |
| Account isolation | Client-side state may mix conversations | Backend routes and sockets verify ownership for every chat |
| UI state | Chat data, drafts, and loading state are scattered | Redux Toolkit manages shared chat state; React manages local controls |

---

## 3. Key Features

| Feature | Description |
| :--- | :--- |
| 🔐 **Email/Password Authentication** | Registers and logs in users through bcrypt password hashes and JWT sessions |
| 🪪 **Google Sign-In** | Verifies Google credentials, requires a verified email, and links or creates an account |
| 🍪 **HTTP-Only Sessions** | Stores signed JWT sessions in an HTTP-only cookie that is cleared on logout |
| 💬 **Persistent Chat History** | Loads conversations and messages from MongoDB |
| 📝 **Draft Conversations** | Keeps a new chat in the frontend until the first message creates it on the backend |
| ⚡ **Socket-Based AI Replies** | Uses WebSocket events for sending messages and receiving AI responses |
| 🔎 **Conversation Search** | Filters saved conversation titles directly in the sidebar |
| 🧠 **Vector Memory** | Stores Gemini embeddings in Pinecone and retrieves relevant past context |
| 🧾 **Markdown Rendering** | Renders assistant replies with React Markdown and GFM support |
| 📎 **Composer Attachment UI** | Allows a filename to be selected and shown in the message composer |
| ⏳ **Response Timeouts** | Handles slow connections, server disconnects, and missing AI responses |
| 📱 **Responsive Interface** | Supports desktop sidebar layout and mobile drawer behavior |
| 🚀 **Production Serving** | Builds the React app into `backend/public` and serves it from Express |

> The current attachment control records a selected filename in the composed message. It does not upload the file contents to MongoDB or Pinecone.

---

## 4. System Architecture

Vault uses a decoupled four-tier architecture:

```mermaid
graph TD
    subgraph Client ["Presentation Tier (React 19 + Vite)"]
        Pages["Login / Register / Chat"]
        Redux["Redux Toolkit Chat State"]
        Auth["Authentication Context"]
        Pages --> Redux
        Pages --> Auth
    end

    subgraph Backend ["Application Tier (Express 5 + Socket.IO)"]
        HTTP["REST Route Handlers"]
        AuthMW["JWT Authentication Middleware"]
        Socket["Authenticated Socket Server"]
        HTTP --> AuthMW
    end

    subgraph Persistence ["Persistence Tier"]
        Mongo[("MongoDB\nUsers, Chats, Messages")]
        Pinecone[("Pinecone\n768-Dimensional Message Memory")]
    end

    subgraph AI ["AI Service Tier"]
        Groq["Groq\nopenai/gpt-oss-20b"]
        Gemini["Google Gemini\ngemini-embedding-2"]
    end

    Pages -->|"Axios / REST / Cookie"| HTTP
    Redux -->|"Chat Actions"| Pages
    Pages -->|"Socket.IO WebSocket"| Socket
    AuthMW -->|"User / Session Lookup"| Mongo
    HTTP --> Mongo
    Socket --> Mongo
    Socket --> Gemini
    Gemini --> Pinecone
    Socket -->|"Retrieved context + recent messages"| Groq
    Groq -->|"Assistant response"| Socket
```

### Architecture Layers

| Layer | Responsibility | Main Technologies |
| :--- | :--- | :--- |
| Presentation | Pages, chat composer, history sidebar, and Markdown rendering | React, React Router, CSS |
| State | Shared conversation history and active conversation | Redux Toolkit |
| Authentication | Session restoration, login, registration, Google login, logout | React Context, Axios |
| Application | REST endpoints and authenticated real-time chat | Express 5, Socket.IO |
| Persistence | Durable accounts and conversation records | MongoDB, Mongoose |
| Vector Memory | Semantic lookup of related past messages | Google Gemini embeddings, Pinecone |
| AI Generation | Generate assistant replies from short-term and long-term context | Groq SDK |

---

## 5. Request and Data Flow

### 5.1 Authentication Flow

```mermaid
sequenceDiagram
    autonumber

    actor User
    participant UI as React Auth UI
    participant API as Express Auth API
    participant DB as MongoDB
    participant Google as Google Identity

    User->>UI: Enter credentials or choose Google
    alt Email and password
        UI->>API: POST /api/auth/login
        API->>DB: Find user and compare password
    else Google
        UI->>Google: Obtain credential
        Google-->>UI: Signed ID credential
        UI->>API: POST /api/auth/google
        API->>Google: Verify audience and payload
        API->>DB: Link or create user
    end
    API-->>UI: User JSON + HTTP-only JWT cookie
    UI-->>User: Session restored and chat unlocked
```

### 5.2 New Conversation Flow

```mermaid
sequenceDiagram
    autonumber

    actor User
    participant UI as React Chat UI
    participant API as Express Chat API
    participant DB as MongoDB
    participant Socket as Socket.IO Server
    participant AI as Groq

    User->>UI: Enter first message
    UI->>API: POST /api/chat with title
    API->>DB: Create Chat owned by current user
    DB-->>API: Chat ID
    API-->>UI: Saved chat metadata
    UI->>Socket: user-message(chatID, message)
    Socket->>DB: Validate chat ownership
    Socket->>DB: Save user message
    Socket->>AI: Generate response with memory and history
    AI-->>Socket: Assistant response
    Socket->>DB: Save assistant message
    Socket-->>UI: ai-response(chatID, content)
    UI-->>User: Render Markdown response
```

### 5.3 Loading a Saved Conversation

```mermaid
flowchart TD
    Mount["Authenticated Home page mounts"] --> Load["GET /api/chat"]
    Load --> Titles["MongoDB returns chat metadata"]
    Titles --> Sidebar["Redux loads recent conversation list"]
    Sidebar --> Select["User selects a conversation"]
    Select --> Messages["GET /api/chat/:chatId/messages"]
    Messages --> Ownership["Backend verifies chat ownership"]
    Ownership --> Render["Redux merges messages into the active chat"]
    Render --> View["Chat window renders ordered messages"]
```

### 5.4 Sending a Subsequent Message

```mermaid
flowchart TD
    Input["User submits message"] --> Guards["Check login, loading, and duplicate pending request"]
    Guards --> Local["Add user message to Redux state"]
    Local --> Pending["Mark chat ID as pending"]
    Pending --> Socket["Emit user-message over WebSocket"]
    Socket -->|Response| Response["Clear pending state and add AI message"]
    Socket -->|Chat error| Error["Clear pending state and show error popup"]
    Socket -->|Disconnect or timeout| Timeout["Clear pending state and explain retry"]
```

---

## 6. Core Modules

| Module | Location | Primary Responsibility | Key Technologies |
| :--- | :--- | :--- | :--- |
| Application Entry | `backend/server.js` | Starts Express and HTTP Socket.IO server | Node.js, Express |
| Express App | `backend/src/app.js` | Middleware, routes, static files, SPA fallback | Express, CORS, cookies |
| Authentication Controller | `backend/src/controller/auth.controller.js` | Register, login, Google login, session lookup | bcrypt, JWT, Google Auth Library |
| Authentication Middleware | `backend/src/middlewares/auth.middleware.js` | Validates cookies for HTTP requests | JWT, Mongoose |
| Authentication Cookie | `backend/src/authCookie.js` | Creates and clears the shared session cookie | JWT, cookie options |
| Chat Controller | `backend/src/controller/chat.controller.js` | Create chats and load chat history/messages | Mongoose |
| Socket Server | `backend/src/sockets/socket.server.js` | Authenticates sockets and processes chat messages | Socket.IO, JWT |
| AI Service | `backend/src/services/ai.service.js` | Calls Groq with the Vault persona and context | Groq SDK |
| Embedding Service | `backend/src/services/embedding.service.js` | Converts messages into 768-dimensional vectors | Google Gemini |
| Vector Service | `backend/src/services/vector.service.js` | Stores and searches related memory | Pinecone |
| Routes | `frontend/src/AppRoutes.jsx` | Login, registration, and chat page routing | React Router |
| Authentication Context | `frontend/src/context/` | Restores and updates the current session | React Context, Axios |
| Chat Page | `frontend/src/pages/Home.jsx` | Coordinates sockets, history, drafts, and UI state | React, Redux, Axios |
| Chat Components | `frontend/src/components/chat/` | Sidebar, composer, window, header, and errors | React, CSS |
| Markdown Renderer | `frontend/src/components/chat/AssistantMarkdown.jsx` | Renders assistant Markdown | React Markdown, remark-gfm |
| Redux Chat Store | `frontend/src/redux/` | Shared chat history and active conversation | Redux Toolkit |

---

## 7. Data Model

Vault stores three primary MongoDB entities.

### 7.1 User

| Field | Type | Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Unique MongoDB identifier |
| `email` | `String` | Required and unique |
| `fullName.firstName` | `String` | Required |
| `fullName.lastName` | `String` | Required |
| `password` | `String` | bcrypt hash; absent for Google-only accounts |
| `googleId` | `String` | Sparse, unique Google subject identifier |

### 7.2 Chat

| Field | Type | Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Unique chat identifier |
| `user` | `ObjectId` | Reference to the owning user |
| `title` | `String` | Conversation title generated from the first message |
| `lastActivity` | `Date` | Used to sort chat history |

### 7.3 Message

| Field | Type | Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Unique message identifier |
| `user` | `ObjectId` | Reference to the owning user |
| `chat` | `ObjectId` | Reference to the conversation |
| `content` | `String` | User or assistant message text |
| `role` | `String` | `user`, `assistant`, or `system` |

### 7.4 Vector Memory Record

Each user message and assistant response can create a Pinecone memory record containing:

```json
{
  "_id": "<MongoDB message id>",
  "text_chunk": "<768-dimensional embedding>",
  "chat": "<chat id>",
  "user": "<user id>",
  "content": "<message text>",
  "role": "user | assistant"
}
```

Vector searches are filtered by the authenticated user's ID, preventing memory from another account from entering the context.

```mermaid
erDiagram
    USER ||--o{ CHAT : owns
    CHAT ||--o{ MESSAGE : contains
    USER ||--o{ MESSAGE : authors
    MESSAGE ||--o| VECTOR-MEMORY : represented-by

    USER {
        ObjectId _id
        string email
        object fullName
        string password
        string googleId
    }
    CHAT {
        ObjectId _id
        ObjectId user
        string title
        Date lastActivity
    }
    MESSAGE {
        ObjectId _id
        ObjectId user
        ObjectId chat
        string content
        string role
    }
    VECTOR-MEMORY {
        string _id
        vector embedding
        string chat
        string user
        string content
    }
```

---

## 8. Authentication and Session Flow

### Email/Password

1. Registration validates or creates the account and hashes the password with bcrypt.
2. Login compares the submitted password with the stored hash.
3. A signed JWT is placed in an HTTP-only `token` cookie.
4. `/api/auth/me` restores the user for the React authentication context.
5. Logout clears the token cookie.

### Google Sign-In

1. The frontend requests a Google ID credential.
2. The backend verifies the credential using `GOOGLE_CLIENT_ID`.
3. Vault requires a payload with a subject, email, and `email_verified: true`.
4. A matching Google account is reused.
5. A matching local email is linked to the Google account.
6. A new Google account is created when no user exists.

### Session Cookie

| Setting | Value |
| :--- | :--- |
| Name | `token` |
| Lifetime | 7 days |
| HTTP-only | `true` |
| SameSite | `lax` |
| Path | `/` |
| Secure | Enabled when `NODE_ENV=production` |

---

## 9. AI and Memory Flow

Vault uses both short-term and long-term context:

```mermaid
flowchart TD
    UserMessage["New user message"] --> Save["Save message to MongoDB"]
    Save --> EmbedUser["Generate 768-dimensional Gemini embedding"]
    EmbedUser --> StoreUser["Store embedding and message metadata in Pinecone"]
    StoreUser --> Search["Search Pinecone for related memory"]
    Search --> Filter["Filter vectors by authenticated user ID"]
    Filter --> Recent["Load the three latest MongoDB messages"]
    Recent --> System["Build system persona and long-term memory"]
    System --> Groq["Send context to Groq"]
    Groq --> Response["Receive assistant response"]
    Response --> SaveAssistant["Save assistant message to MongoDB"]
    SaveAssistant --> EmbedAssistant["Generate assistant embedding"]
    EmbedAssistant --> StoreAssistant["Store assistant memory in Pinecone"]
    StoreAssistant --> Socket["Emit ai-response to the client"]
```

Vault configures the Groq model as `openai/gpt-oss-20b` and uses a temperature of `0.7`. Related Pinecone matches are limited to three records. Recent MongoDB history is limited to the latest three messages for the selected conversation.

---

## 10. Technology Stack

```text
Frontend:  React 19 • Vite 7 • React Router • Redux Toolkit • Axios • Socket.IO Client
Backend:   Node.js • Express 5 • Socket.IO • JWT • bcrypt
Storage:   MongoDB • Mongoose
AI:        Groq SDK • Google Gemini Embeddings • Pinecone
Rendering: React Markdown • remark-gfm
Testing:   Node.js built-in test runner
```

### Frontend

| Technology | Version | Purpose |
| :--- | :--- | :--- |
| React | `19.3.1` | UI framework |
| Vite | `7.3.8` | Development and frontend build tooling |
| React Router DOM | `7.18.8` | Application routes |
| Redux Toolkit | `2.16.0` | Shared chat state |
| React Redux | `9.3.1` | React bindings for Redux |
| Axios | `1.22.0` | HTTP requests |
| Socket.IO Client | `4.8.4` | Real-time chat connection |
| React Markdown | `10.1.0` | Markdown rendering |
| remark-gfm | `4.0.1` | GitHub Flavored Markdown support |
| Lucide React | `1.96.0` | Interface icons |

### Backend

| Technology | Version | Purpose |
| :--- | :--- | :--- |
| Express | `5.3.0` | HTTP server and REST routes |
| Mongoose | `9.13.4` | MongoDB schemas and queries |
| Socket.IO | `4.8.4` | Real-time server |
| jsonwebtoken | `9.0.3` | Signed session tokens |
| bcryptjs | `3.0.3` | Password hashing |
| google-auth-library | `11.4.1` | Google ID token verification |
| Groq SDK | `1.6.0` | Groq model requests |
| Google GenAI | `3.10.0` | Gemini embeddings |
| Pinecone | `10.0.0` | Vector memory |
| dotenv | `18.0.10` | Backend environment loading |

---

## 11. API Specification

Base URLs:

- Local frontend: `http://localhost:5173`
- Local backend: `http://localhost:3000`
- Production: same-origin URLs

### 11.1 Authentication Routes

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a password account |
| `POST` | `/api/auth/login` | Public | Login with email and password |
| `POST` | `/api/auth/google` | Public | Login or register with a Google credential |
| `GET` | `/api/auth/me` | Authenticated | Restore the current user |
| `POST` | `/api/auth/logout` | Public | Clear the session cookie |

### `POST /api/auth/register`

```json
{
  "fullName": {
    "firstName": "Alex",
    "lastName": "Mercer"
  },
  "email": "alex@example.com",
  "password": "at-least-8-characters"
}
```

Success response:

```json
{
  "message": "User Registered Succesfully",
  "user": {
    "_id": "<mongo user id>",
    "email": "alex@example.com",
    "fullName": {
      "firstName": "Alex",
      "lastName": "Mercer"
    }
  }
}
```

### `POST /api/auth/google`

```json
{
  "credential": "<Google ID token>"
}
```

### 11.2 Chat Routes

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/chat` | Authenticated | Create a conversation |
| `GET` | `/api/chat` | Authenticated | List the user's conversations |
| `GET` | `/api/chat/:chatId/messages` | Authenticated | Load one conversation's messages |

### `POST /api/chat`

```json
{
  "title": "Help with Express"
}
```

Success response:

```json
{
  "message": "Chat created successfully",
  "chat": {
    "_id": "<mongo chat id>",
    "title": "Help with Express",
    "lastActivity": "2026-12-27T14:08:54.125Z",
    "user": "<mongo user id>"
  }
}
```

### `GET /api/chat/:chatId/messages`

Success response:

```json
{
  "message": "Messages retrieved successfully",
  "messages": [
    {
      "_id": "<mongo message id>",
      "chat": "<mongo chat id>",
      "content": "Explain Express middleware.",
      "role": "user",
      "createdAt": "2026-12-27T14:09:10.125Z",
      "updatedAt": "2026-12-27T14:09:10.125Z"
    }
  ]
}
```

### 11.3 Socket.IO Events

| Event | Direction | Payload | Description |
| :--- | :--- | :--- | :--- |
| `user-message` | Client → Server | `{ chatID, message }` | Send a message to an existing chat |
| `ai-response` | Server → Client | `{ chatID, content }` | Receive a completed assistant response |
| `chat-error` | Server → Client | `{ chatID?, message }` | Receive validation or chat server errors |

Socket.IO requires a valid `token` cookie because the connection middleware rejects unauthenticated users.

---

## 12. Project Structure

```text
Vault/
│
├── backend/
│   ├── public/                       # Generated frontend build
│   ├── src/
│   │   ├── controller/
│   │   │   ├── auth.controller.js    # Authentication handlers
│   │   │   └── chat.controller.js    # Chat REST handlers
│   │   ├── db/
│   │   │   └── db.js                 # MongoDB connection
│   │   ├── middlewares/
│   │   │   └── auth.middleware.js    # JWT cookie validation
│   │   ├── models/
│   │   │   ├── user.model.js
│   │   │   ├── chat.model.js
│   │   │   └── message.model.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   └── chat.routes.js
│   │   ├── services/
│   │   │   ├── ai.service.js         # Groq generation
│   │   │   ├── embedding.service.js   # Gemini embeddings
│   │   │   └── vector.service.js      # Pinecone memory
│   │   └── sockets/
│   │       └── socket.server.js       # Real-time chat server
│   ├── test/
│   │   ├── authCookie.test.js
│   │   └── googleAuth.test.js
│   ├── authCookie.js
│   ├── server.js                     # Backend entry point
│   ├── package.json
│   └── .env                          # Private local configuration
│
├── frontend/
│   ├── public/
│   │   ├── assistant-orb.png
│   │   └── vault-logo.png
│   ├── src/
│   │   ├── components/
│   │   │   ├── chat/
│   │   │   ├── AuthLayout.jsx
│   │   │   ├── GoogleSignInButton.jsx
│   │   │   └── Logo.jsx
│   │   ├── context/
│   │   │   ├── AuthProvider.jsx
│   │   │   ├── authContextValue.js
│   │   │   └── useAuth.js
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   └── Register.jsx
│   │   ├── redux/
│   │   │   ├── actions/
│   │   │   ├── reducers/
│   │   │   └── store/
│   │   ├── App.jsx
│   │   ├── AppRoutes.jsx
│   │   └── main.jsx
│   ├── vite.config.js
│   ├── package.json
│   └── .env                          # Public Google client ID
│
└── README.md
```

---

## 13. Installation and Setup

### Prerequisites

- Node.js and npm
- A MongoDB database
- A Groq API key
- A Google Gemini API key
- A Pinecone account
- A Pinecone index named `chatgpt-index`
- Optional: a Google OAuth 2.0 Web application client ID

### Clone the Repository

```powershell
git clone https://github.com/Samruddhi631/Vault.git
cd Vault
```

### Install Backend Dependencies

```powershell
cd backend
npm install
```

### Install Frontend Dependencies

```powershell
cd ..\frontend
npm install
```

### Prepare Pinecone

Create an index named:

```text
chatgpt-index
```

The embedding service requests 768 dimensions, so the index must support vector values compatible with Gemini embedding output.

### Configure Google Sign-In

1. Open Google Cloud Console.
2. Create or select an OAuth 2.0 Web application client.
3. Add `http://localhost:5173` to Authorized JavaScript origins.
4. Add the same client ID to `backend/.env` and `frontend/.env`.

---

## 14. Configuration and Environment Variables

Create `backend/.env`:

```dotenv
MONGODB_URI=<mongodb connection string>
JWT_SECRET=<long random secret>
GROQ_API_KEY=<groq api key>
GEMINI_API_KEY=<gemini api key>
PINECONE_API_KEY=<pinecone api key>
GOOGLE_CLIENT_ID=<google oauth web client id>
PORT=3000
NODE_ENV=development
```

Create `frontend/.env`:

```dotenv
GOOGLE_CLIENT_ID=<the same google oauth web client id>
```

### Environment Variable Reference

| Variable | Location | Required | Purpose |
| :--- | :--- | :--- | :--- |
| `MONGODB_URI` | Backend | Yes | Connect to MongoDB |
| `JWT_SECRET` | Backend | Yes | Sign and verify session JWTs |
| `GROQ_API_KEY` | Backend | Yes | Generate chat completions |
| `GEMINI_API_KEY` | Backend | Yes | Generate message embeddings |
| `PINECONE_API_KEY` | Backend | Yes | Read and write vector memory |
| `GOOGLE_CLIENT_ID` | Frontend and backend | Optional | Enable Google Sign-In |
| `PORT` | Backend | No | Override the default port `3000` |
| `NODE_ENV` | Backend | No | Enable production cookie security |

Keep API keys and `JWT_SECRET` private. The Google client ID is public browser configuration, but it must still match the backend audience.

> ⚠️ The repository ignores `.env` files. Never commit real credentials or API keys.

---

## 15. Running the System

### Standard Dual-Terminal Execution

#### Terminal 1: Start the Backend

```powershell
cd backend
node server.js
```

The server listens on `http://localhost:3000` by default and attempts to connect to MongoDB during startup.

#### Terminal 2: Start the Frontend

```powershell
cd frontend
npm run dev
```

Open:

```text
http://localhost:5173
```

During development:

- Axios uses `http://localhost:3000`
- Socket.IO uses `http://localhost:3000`
- The frontend uses `http://localhost:5173` as the browser origin
- API requests and socket connections include credentials

### Frontend Scripts

```powershell
cd frontend
npm run dev
npm run build
npm run preview
npm run lint
```

| Script | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite with hot module replacement |
| `npm run build` | Build into `../backend/public` |
| `npm run preview` | Preview the built frontend |
| `npm run lint` | Run ESLint |

### Backend Scripts

```powershell
cd backend
npm test
node server.js
```

| Script | Purpose |
| :--- | :--- |
| `npm test` | Run Node built-in tests |
| `node server.js` | Start Express and Socket.IO |

### Production Build

```powershell
cd frontend
npm run build
```

Vite writes the generated site to `backend/public`. Start the backend:

```powershell
cd ..\backend
$env:NODE_ENV="production"
node server.js
```

In production, Express serves the generated frontend and handles SPA fallback routes. API and Socket.IO URLs use the same origin.

### Render or Backend-Root Deployment

When deploying with `backend` as the root directory:

| Setting | Value |
| :--- | :--- |
| Root Directory | `backend` |
| Build Command | `npm install` |
| Start Command | `node server.js` |
| Runtime environment | Set all required backend variables |
| Frontend build | Rebuild and commit `backend/public` |

---

## 16. User Manual

### Create an Account

1. Open `/register`.
2. Enter your first name, last name, email, and password.
3. Submit the registration form.
4. Vault creates the account and establishes the session cookie.

### Log in

1. Open `/login`.
2. Enter the registered email and password.
3. Alternatively, use the Google Sign-In button.
4. Vault restores the chat interface after authentication.

### Start a Chat

1. From the sidebar, select **New chat**.
2. Enter a message in the composer.
3. Press Enter or the send button.
4. Vault creates the saved chat, sends the message, and requests an AI response.

### Continue a Conversation

1. Select a conversation in **Recents**.
2. Vault loads stored messages.
3. Enter the next message and continue the conversation.
4. Previous MongoDB messages and related Pinecone memory contribute to context.

### Search Conversations

1. Click the search field in the sidebar.
2. Type part of a conversation title.
3. The sidebar updates to show matching chats.
4. Select a result to open it.

### Attach a Filename

1. Open the attachment button in the composer.
2. Choose a local file.
3. The filename appears above the composer.
4. Sending a message includes the filename as text in the message.

> This is currently a filename-only UI feature, not a file upload implementation.

### Log Out

1. Select the logout button in the account area.
2. Vault clears chat history and session state.
3. The user is redirected to the login page.

---

## 17. Verification and Testing

### Run Automated Backend Tests

```powershell
cd backend
npm test
```

The Node test runner currently covers:

- Seven-day JWT lifetime
- HTTP-only authentication cookies
- Production cookie security behavior
- Cookie clearing on logout
- Google credential rejection when email verification is missing
- Google account creation and session cookie issuance

### Manual End-to-End Smoke Test

1. Start MongoDB and configure `backend/.env`.
2. Start the backend and confirm that `node server.js` can connect.
3. Start the frontend with `npm run dev`.
4. Register a new account.
5. Create a conversation.
6. Send a message and confirm an AI response arrives.
7. Refresh the page and confirm the session and history restore.
8. Open a previous chat and confirm messages load.
9. Log out and confirm the protected routes redirect or reject access.

### Frontend Validation

```powershell
cd frontend
npm run lint
npm run build
```

### Backend Health Signals

- MongoDB connection is reported in the backend console.
- The backend listens on the configured `PORT` or port `3000`.
- Protected HTTP routes return `401` when no valid token exists.
- Invalid Socket.IO connections receive an authentication error.

---

## 18. Security Safeguards

- **Password Hashing**: bcrypt hashes password credentials.
- **HTTP-Only Cookie**: JavaScript cannot directly read the JWT session cookie.
- **JWT Verification**: HTTP middleware verifies tokens before protected chat routes.
- **Socket Authentication**: Socket.IO middleware verifies the cookie token before allowing connections.
- **Account Ownership**: Chat and message lookups include `req.user._id` or `socket.user._id`.
- **Verified Google Accounts**: Google login requires `email_verified === true`.
- **Audience Verification**: Google ID tokens are checked against the configured Web client ID.
- **Credential Separation**: API keys remain in private backend environment variables.
- **User-Filtered Memory**: Pinecone searches include the authenticated user ID.
- **Response Safety**: The AI prompt includes general safety, honesty, and privacy guidelines.
- **Git Ignore**: `.env` files are ignored by the repository.

> Authentication middleware and ownership checks should be reviewed continuously before public deployment. Existing controller error handling should also be hardened for malformed requests and database/provider failures.

---

## 19. Known Limitations

- **External Services Required**: MongoDB, Groq, Gemini, and Pinecone must all be configured for full chat functionality.
- **Pinecone Index Assumption**: The code assumes an index named `chatgpt-index` exists.
- **Fixed Vector Dimensions**: Embeddings are requested with 768 dimensions.
- **Limited Recent History**: AI context uses the latest three MongoDB messages for each chat.
- **Limited Memory Retrieval**: Pinecone retrieval is limited to three related records.
- **No Streaming Display**: Groq is awaited completely before `ai-response` is emitted; the UI does not receive token-by-token text.
- **Filename-Only Attachments**: Selected files are not uploaded or stored.
- **No Automated Frontend Tests**: Current tests are focused on backend authentication behavior.
- **Basic Error Handling**: Some provider and database errors are not converted into stable client-facing responses.
- **No Conversation Deletion**: The current UI and routes do not expose delete or archive operations.
- **No Password Reset**: Account recovery is not implemented.
- **No License File**: A repository license has not currently been declared.
- **No Automated AI Moderation**: Safety behavior depends on the model prompt and external moderation is not implemented.

---

## 20. Future Roadmap

- [ ] Add real file upload and attachment storage
- [ ] Stream Groq tokens through Socket.IO
- [ ] Add automated frontend and API integration tests
- [ ] Add conversation deletion and archive support
- [ ] Add password reset and email verification
- [ ] Add configurable AI provider and model selection
- [ ] Add pagination for chat history and message loading
- [ ] Improve provider and database error handling
- [ ] Add retry and reconnect controls for the chat socket
- [ ] Add rate limiting and abuse protection
- [ ] Add Redis or a managed session cache for horizontal scaling
- [ ] Add Docker Compose for MongoDB and application services
- [ ] Add CI/CD for linting, tests, builds, and deployment
- [ ] Add a repository license
- [ ] Add production CSP, CORS allowlisting, and security headers

---

## 21. Design System

Vault uses a calm, dark chat-workspace design with warm accent colors and a soft assistant orb.

| Token | Usage |
| :--- | :--- |
| `#0b0b0f` | Primary application background |
| `#15151b` | Sidebar and elevated surfaces |
| `#d6b98a` | Warm primary accent |
| `#8e7d69` | Secondary accent |
| `#efefef` | Primary text |
| `#9a9a9a` | Secondary text |
| `#2a2a31` | Borders and separators |
| `#3c7f63` | Positive status and success accents |
| `#be5a5a` | Error and destructive accents |

### Interface Characteristics

| Element | Behavior |
| :--- | :--- |
| Chat sidebar | Searchable history, new-chat action, collapse control, account menu |
| Mobile layout | Drawer-style history with a backdrop |
| Chat composer | Auto-growing textarea, attachment filename, send button |
| Loading state | Disables duplicate sends while a response is pending |
| Error popups | Shows user-facing chat, connection, authentication, and timeout errors |
| Authentication pages | Shared split layout with branded presentation content |
| Assistant messages | React Markdown with headings, lists, code blocks, and tables |

### Screenshots

Add screenshots or animated demos here when the project is deployed or prepared for public presentation:

```text
docs/screenshots/chat-home.png
docs/screenshots/login.png
docs/screenshots/register.png
docs/screenshots/mobile-chat.png
```

---

<div align="center">

**Built with React, Express, MongoDB, Socket.IO, Groq, Gemini, and Pinecone**

[View Repository](https://github.com/Samruddhi631/Vault) • [Report an Issue](https://github.com/Samruddhi631/Vault/issues) • [Star the Repository](https://github.com/Samruddhi631/Vault)

</div>
