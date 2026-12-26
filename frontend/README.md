# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## Shared application state

Redux Toolkit keeps chat action creators in `src/redux/actions`, reducers in `src/redux/reducers`, and the configured store in `src/redux/store`. The authenticated `GET /api/chat/` endpoint loads saved chat metadata when Home mounts, while `GET /api/chat/:chatId/messages` loads messages when a saved conversation is selected. A new conversation remains a frontend-only draft until its first message creates a backend chat. Short-lived UI state, such as the current composer text and sidebar visibility, remains local to its components.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
