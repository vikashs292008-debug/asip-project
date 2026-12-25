import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import {
  checkRateLimit,
  getClientIp,
  getHealthPayload,
  handleAiTask,
  handleSend2faOtp,
  handleSendEmail,
  handleUpdatePortalCredentials,
  handleVerify2faOtp,
  handleVerifyPortalPasskey,
} from './server/atriaBackend.mjs';

function backendServicesPlugin(env: Record<string, string>): Plugin {
  const readJsonBody = async (req: any): Promise<any> => {
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 200_000) return null;
    }
    try {
      return raw ? JSON.parse(raw) : {};
    } catch {
      return null;
    }
  };

  const sendJson = (res: any, status: number, data: unknown) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };

  return {
    name: 'atria-community-backend-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '';
        const url = rawUrl.split('?')[0];
        if (!url.startsWith('/api/')) {
          return next();
        }

        const ip = getClientIp(req);
        if (url !== '/api/health' && url !== '/api/backend-status') {
          const limit = url === '/api/send-email' ? 20 : 50;
          if (!checkRateLimit(ip, url, limit, 60_000)) {
            return sendJson(res, 429, { error: 'Rate limit exceeded. Please wait before retrying.' });
          }
        }

        if (req.method === 'GET' && (url === '/api/health' || url === '/api/backend-status')) {
          return sendJson(res, 200, getHealthPayload(env));
        }

        if (req.method === 'POST') {
          const body = await readJsonBody(req);
          if (!body) {
            return sendJson(res, 400, { error: 'Invalid or oversized JSON body.' });
          }

          if (url === '/api/auth-portal') {
            const queryAction = new URLSearchParams(rawUrl.split('?')[1] || '').get('action') || body.action || 'verify';
            const act = String(queryAction).toLowerCase();
            const result =
              act === 'update' || act === 'update-credentials'
                ? await handleUpdatePortalCredentials(req, body, env)
                : act === 'send-otp'
                ? await handleSend2faOtp(req, body, env)
                : act === 'verify-otp'
                ? await handleVerify2faOtp(req, body, env)
                : await handleVerifyPortalPasskey(req, body, env);
            return sendJson(res, result.status, result.data);
          }

          if (url === '/api/verify-portal-passkey') {
            const result = await handleVerifyPortalPasskey(req, body, env);
            return sendJson(res, result.status, result.data);
          }

          if (url === '/api/update-portal-credentials') {
            const result = await handleUpdatePortalCredentials(req, body, env);
            return sendJson(res, result.status, result.data);
          }

          if (url === '/api/send-2fa-otp') {
            const result = await handleSend2faOtp(req, body, env);
            return sendJson(res, result.status, result.data);
          }

          if (url === '/api/verify-2fa-otp') {
            const result = await handleVerify2faOtp(req, body, env);
            return sendJson(res, result.status, result.data);
          }

          if (url === '/api/send-email') {
            const result = await handleSendEmail(req, body, env);
            return sendJson(res, result.status, result.data);
          }

          if (url === '/api/gemini-copilot' || url === '/api/ai-copilot') {
            const result = await handleAiTask('copilot', body, env);
            return sendJson(res, result.status, result.data);
          }

          if (url.startsWith('/api/ai-')) {
            const task = url.slice('/api/ai-'.length);
            const result = await handleAiTask(task, body, env);
            return sendJson(res, result.status, result.data);
          }

          if (url === '/api/ai') {
            const queryTask = new URLSearchParams(rawUrl.split('?')[1] || '').get('task');
            const result = await handleAiTask(queryTask || body.task || 'copilot', body, env);
            return sendJson(res, result.status, result.data);
          }
        }

        return next();
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), tailwindcss(), backendServicesPlugin(env)],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/recharts')) return 'vendor-charts';
            if (id.includes('node_modules/framer-motion')) return 'vendor-motion';
            if (id.includes('node_modules/@supabase')) return 'vendor-supabase';
            if (id.includes('node_modules/three')) return 'vendor-three';
            if (id.includes('node_modules/react')) return 'vendor-react';
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
        '@threeui-sylva-html': path.resolve(
          import.meta.dirname,
          './node_modules/@designcodeio/threeui/lib-dist/shaders/sylva-living-world/sources/inner-green-3d.html.js'
        ),
        '@threeui-sylva-three': path.resolve(
          import.meta.dirname,
          './node_modules/@designcodeio/threeui/lib-dist/shaders/sylva-living-world/sources/inner-green-assets/three.min.js'
        ),
      },
    },
  };
});
