import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'

// https://vite.dev/config/
export default defineConfig(({ command, mode, isPreview }) => {
  // The address is baked into the build, so a missing one can only be caught here.
  if (command === 'build' && !loadEnv(mode, process.cwd()).VITE_SERVER_URL) {
    throw new Error('VITE_SERVER_URL is not set. See .env.example.')
  }

  return {
    plugins: [react()],
    ...(command === 'serve' && !isPreview && {
      server: {
        port: 5174,
        https: {
          key: fs.readFileSync('./localhost+2-key.pem'),
          cert: fs.readFileSync('./localhost+2.pem')
        }
      }
    })
  }
})
