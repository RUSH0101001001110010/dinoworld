import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Dev-only helper: the in-app marker compiler page (#/dev/markers) POSTs the
 * generated marker PNGs and the compiled MindAR target file here, so they can
 * be committed to /public/markers and served statically in production.
 */
function markerSaver(): Plugin {
  return {
    name: 'dinoworld-marker-saver',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__save-marker', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
        const url = new URL(req.url ?? '', 'http://x');
        const name = (url.searchParams.get('name') ?? '').replace(/[^a-z0-9.\-]/gi, '');
        if (!/^(marker-[1-9]\.png|targets\.mind)$/.test(name)) { res.statusCode = 400; res.end('bad name'); return; }
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', () => {
          const dir = path.resolve(__dirname, 'public/markers');
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, name), Buffer.concat(chunks));
          res.end('ok');
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), markerSaver(), ...(mode === 'phone' ? [basicSsl()] : [])],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
  },
}));
