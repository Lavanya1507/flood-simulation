import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const apiProxyTarget = process.env.VITE_API_PROXY_TARGET || 'http://localhost:8000'

export default defineConfig({
    plugins: [react()],
    server: {
        host: '0.0.0.0',
        port: 5173,
        // Proxy all /api/* requests to the FastAPI backend.
        proxy: {
            '/api': {
                target: apiProxyTarget,
                changeOrigin: true,
            }
        }
    }
})
