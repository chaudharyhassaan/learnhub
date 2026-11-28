import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Allow checks to use process configuration only.
  envDir: process.env.LEARNHUB_ENV_ONLY === '1' ? false : undefined,
})
