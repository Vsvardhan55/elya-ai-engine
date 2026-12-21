import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

function getAllowedHosts(): string[] {
  const hosts = new Set<string>(['localhost', '127.0.0.1']);

  const ngAllowed = process.env.NG_ALLOWED_HOSTS;
  if (ngAllowed) {
    for (const raw of ngAllowed.split(',')) {
      const cleaned = raw.trim();
      if (cleaned) hosts.add(cleaned);
    }
  }

  const appUrl = process.env.APP_URL;
  if (appUrl) {
    try {
      const parsed = new URL(appUrl);
      if (parsed.hostname) hosts.add(parsed.hostname);
    } catch {
      // Ignore malformed APP_URL
    }
  }

  return Array.from(hosts);
}

function getProxyWsClientConfig(): { protocol?: 'ws' | 'wss'; clientPort?: number } {
  const appUrl = process.env.APP_URL;
  if (!appUrl) return {};

  try {
    const parsed = new URL(appUrl);
    if (parsed.protocol === 'https:') {
      return {
        protocol: 'wss',
        clientPort: parsed.port ? parseInt(parsed.port, 10) : 443,
      };
    }
  } catch {
    // Ignore malformed APP_URL
  }

  return {};
}

/**
 * Vite 8.3 still injects /@vite/client even when `server.hmr = false` and
 * `server.ws = false`, and its client falls back to `hmrPort = 24678` in
 * middlewareMode — causing repeated "WebSocket closed without opened" errors
 * in environments that explicitly set DISABLE_HMR=true (such as AI Studio).
 *
 * When DISABLE_HMR !== 'true', this plugin is a complete no-op and real Vite
 * WebSocket HMR runs over the shared HTTP server via `server.ws`.
 */
function skipDeadWsWhenHmrDisabled(disableHmr: boolean): Plugin | null {
  if (!disableHmr) return null;

  return {
    name: 'elya-skip-dead-hmr-ws-when-disabled',
    apply: 'serve',
    transform(code, id) {
      if (!id.includes('vite/dist/client/client.mjs')) return null;

      const updated = code.replace(
        /async connect\(handlers\)\s*\{[\s\S]*?throw e;\s*\}\s*\}/,
        `async connect() { return; }`
      );
      if (updated === code) return null;

      return {
        code: updated.replace(
          /console\.debug\("\[vite\] connecting\.\.\."\);/,
          '/* HMR WebSocket disabled by DISABLE_HMR=true */'
        ),
        map: null,
      };
    },
  };
}

export default defineConfig(() => {
  const disableHmr = process.env.DISABLE_HMR === 'true';
  const proxyWs = getProxyWsClientConfig();
  const wsGuardPlugin = skipDeadWsWhenHmrDisabled(disableHmr);

  return {
    plugins: [
      react(),
      tailwindcss(),
      ...(wsGuardPlugin ? [wsGuardPlugin] : []),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      host: true,
      allowedHosts: getAllowedHosts(),
      // Use Vite 8's native `server.ws` options so middlewareMode in server.ts
      // cleanly attaches WebSocket upgrades to the shared HTTP server instead of
      // spawning an unreachable standalone server on port 24678.
      hmr: disableHmr ? (false as const) : { overlay: true },
      ws: disableHmr ? (false as const) : proxyWs,
      watch: disableHmr ? null : {},
    },
  };
});
