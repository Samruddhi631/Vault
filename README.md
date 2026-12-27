# Vault

Vault is a full-stack AI chat application for creating, storing, and continuing conversations. It combines a React chat interface with an Express and Socket.IO backend, MongoDB for persistent chat data, Groq for AI responses, Google Gemini for embeddings, and Pinecone for conversation memory.

## Features

- Email/password registration and login
- Google Sign-In for account creation and login
- HTTP-only, JWT-based session cookies
- Real-time AI responses over Socket.IO
- Persistent conversations and message history
- Conversation search context through Pinecone vector memory
- Short-term MongoDB chat history and long-term vector memory
- Responsive chat sidebar, draft chats, loading states, and error popups
- Markdown rendering in assistant responses
- Production build served directly by the Express backend

## Technology stack

### Frontend

- React 19
- Vite
- React Router
- Redux Toolkit
- Axios
- Socket.IO Client
- Google Identity Services
- React Markdown with GitHub Flavored Markdown

### Backend

- Node.js
- Express 5
- MongoDB and Mongoose
- JWT and bcrypt
- Socket.IO
- Groq SDK
- Google Gemini embeddings
- Pinecone

## Project structure

```text
Vault/
├── frontend/
│   ├── src/
│   │   ├── components/      # Chat, navigation, and authentication components
│   │   ├── context/         # Authentication provider and hooks
│   │   ├── pages/           # Login, registration, and home pages
│   │   └── redux/           # Chat actions, reducer, and store
│   ├── public/              # Static frontend assets
│   └── vite.config.js       # Build configuration
└── backend/
    ├── public/              # Generated frontend build served in production
    ├── src/
    │   ├── controller/      # HTTP request handlers
    │   ├── db/              # MongoDB connection
    │   ├── middlewares/     # JWT authentication middleware
    │   ├── models/          # User, chat, and message schemas
    │   ├── routes/          # Authentication and chat routes
    │   ├── services/        # Groq, Gemini, and Pinecone integrations
    │   └── sockets/         # Authenticated Socket.IO chat server
    ├── .env                 # Backend environment variables
    └── server.js            # HTTP server entry point
```

## Prerequisites

- Node.js and npm
- A MongoDB database
- A Groq API key
- A Google Gemini API key
- A Pinecone account and an index named `chatgpt-index`
- Optional: a Google OAuth 2.0 Web application client ID

Pinecone vector data is configured for 768-dimensional vectors in `chatgpt-index`.

## Environment configuration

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

Create `frontend/.env` when Google Sign-In is enabled:

```dotenv
GOOGLE_CLIENT_ID=<the same google oauth web client id>
```

`GOOGLE_CLIENT_ID` is public client configuration and must be the same value in both environment files. The remaining backend values must be kept private.

To configure Google Sign-In:

1. Create or select a Google OAuth 2.0 Web application client.
2. Add `http://localhost:5173` to Authorized JavaScript origins for local development.
3. Set the same client ID in `backend/.env` and `frontend/.env`.

## Local development

Install dependencies:

```powershell
cd backend
npm install

cd ..\frontend
npm install
```

Start the backend:

```powershell
cd backend
node server.js
```

Start the Vite development server in a separate terminal:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173`.

During local development, the frontend sends HTTP requests to `http://localhost:3000`, while the backend listens on port `3000` by default. Socket.IO uses a WebSocket connection and requires the JWT authentication cookie.

## Available scripts

### Frontend

```powershell
cd frontend
npm run dev      # Start Vite development server
npm run build    # Build the frontend into ../backend/public
npm run preview  # Preview the production build
npm run lint     # Run ESLint
```

### Backend

```powershell
cd backend
npm test         # Run Node tests
node server.js   # Start the Express and Socket.IO server
```

## API overview

### Authentication

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register with name, email, and password |
| `POST` | `/api/auth/login` | Log in with email and password |
| `POST` | `/api/auth/google` | Log in or register with a Google credential |
| `GET` | `/api/auth/me` | Restore the authenticated user session |
| `POST` | `/api/auth/logout` | Clear the authentication cookie |

### Chats

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/chat` | Create a conversation |
| `GET` | `/api/chat` | List the authenticated user's conversations |
| `GET` | `/api/chat/:chatId/messages` | Load messages for one conversation |

### Socket.IO

Authenticated Socket.IO clients connect to the backend and exchange:

- `user-message`: Sends a chat ID and message to the assistant
- `ai-response`: Receives the generated assistant response
- `chat-error`: Receives validation or chat server errors

## How chat memory works

1. The user sends a message to an authenticated conversation.
2. Vault saves the message to MongoDB and creates a Gemini embedding.
3. The embedding is stored in the user's Pinecone memory, associated with the chat and message.
4. Vault retrieves related long-term memories and recent messages from the selected chat.
5. Groq generates an assistant response using the combined context.
6. Vault saves and embeds the assistant response, then sends it to the browser in real time.

## Production build and deployment

Build the frontend before starting or deploying the backend:

```powershell
cd frontend
npm run build
```

Vite writes the generated site to `backend/public`. The backend serves these files and handles SPA fallback routes. In production, the frontend uses same-origin API and Socket.IO URLs.

For a deployment where `backend` is the root directory:

- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `node server.js`
- Set `MONGODB_URI`, `JWT_SECRET`, `GROQ_API_KEY`, `GEMINI_API_KEY`, `PINECONE_API_KEY`, and optionally `GOOGLE_CLIENT_ID`
- Set `NODE_ENV=production`
- Configure your hosting provider's public origin in Google OAuth when Google Sign-In is enabled

The repository includes the generated `backend/public` assets, so they must be rebuilt and committed whenever frontend code changes before deploying the backend alone.
