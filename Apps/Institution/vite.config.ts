import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { resolveEndpoints } from './src/config/endpoints'

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    const env = loadEnv(mode, process.cwd(), 'VITE_')
    resolveEndpoints(env.VITE_API_BASE_URL, false)
  }
  return {
    plugins: [react()],
    resolve: { dedupe: ['react', 'react-dom'] },
    server: { port: 5174, fs: { allow: ['.', '../shared/web'] } },
  }
})
