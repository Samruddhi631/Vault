import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'GOOGLE_CLIENT_ID')

  return {
    plugins: [react()],
    define: {
      'import.meta.env.GOOGLE_CLIENT_ID': JSON.stringify(env.GOOGLE_CLIENT_ID ?? ''),
    },
    build: {
      outDir: '../backend/public',
      emptyOutDir: true,
    },
  }
})
