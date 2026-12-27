# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## Google sign-in setup

Google sign-in uses Google Identity Services in the frontend and verifies the returned ID token in the backend. Configure the same Google OAuth **Web application** client ID in both local environment files:

- `frontend/.env`: `VITE_GOOGLE_CLIENT_ID=<your Google client ID>`
- `frontend/.env`: `VITE_API_URL=http://localhost:3000` (the backend origin; an origin ending in `/api` is also accepted)
- `backend/.env`: `GOOGLE_CLIENT_ID=<the same Google client ID>`

In Google Cloud Console, add the frontend origin (for local development, `http://localhost:5173`) to **Authorized JavaScript origins** for that OAuth client. The backend must be reachable at the URL configured by `VITE_API_URL`, and its existing `MONGODB_URI` and `JWT_SECRET` settings must be configured. Restart both dev servers after editing environment files.

The backend verifies Google's signature, audience, and verified-email claim before creating or signing into a Vault account. A verified Google address matching an existing Vault email is linked to that account; Google-only accounts continue to sign in with Google. Successful sign-in uses the same HttpOnly session cookie as email/password login.

## Render deployment with `backend` as the root

Set the Render service's Root Directory to `backend`, Build Command to `npm ci`, and Start Command to `node server.js`. Before pushing frontend changes, run `npm run build` from `frontend`; Vite writes the generated site to `backend/public`, which must be committed so it is included in the backend-root deployment. The backend serves those files and uses same-origin API and Socket.IO URLs in production. The tracked `frontend/.env.production` intentionally leaves `VITE_API_URL` blank so local `.env` values cannot bake a localhost URL into the production bundle. If Google sign-in is enabled, set `VITE_GOOGLE_CLIENT_ID` in `frontend/.env` before building; that client ID is public and is included in the generated site.

## Shared application state

Redux Toolkit keeps chat action creators in `src/redux/actions`, reducers in `src/redux/reducers`, and the configured store in `src/redux/store`. The authenticated `GET /api/chat/` endpoint loads saved chat metadata when Home mounts, while `GET /api/chat/:chatId/messages` loads messages when a saved conversation is selected. A new conversation remains a frontend-only draft until its first message creates a backend chat. Short-lived UI state, such as the current composer text and sidebar visibility, remains local to its components.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
