import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'
import { versionDefine } from './scripts/packageVersion.ts'
import { connectOrigins, contentSecurityPolicy } from './src/config/csp.ts'
import { PUBLIC_API_BASE_URL } from './src/config/defaults.ts'
import { parseEnv } from './src/config/parseEnv.ts'

const createApiProxy = (apiBaseUrl: string, target: string | undefined): Record<string, ProxyOptions> | undefined => {
  if (!target || !apiBaseUrl.startsWith('/')) return undefined
  return { [apiBaseUrl.replace(/\/+$/, '')]: { target, changeOrigin: true, ws: true } }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const { apiBaseUrl, tenant, configUrl } = parseEnv(env)
  const proxy = createApiProxy(apiBaseUrl, env.API_PROXY_TARGET?.trim())
  const csp = contentSecurityPolicy(connectOrigins([apiBaseUrl, tenant && PUBLIC_API_BASE_URL, configUrl]))

  return {
    plugins: [react()],
    define: versionDefine,
    server: { proxy },
    preview: { proxy, headers: { 'Content-Security-Policy': csp } },
    build: env.E2E_HARNESS ? { rollupOptions: { input: ['index.html', 'e2e/harness/features.html'] } } : undefined,
  }
})
