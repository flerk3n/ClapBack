import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** Static hosts serve /app/ as /app/index.html. The dev server needs telling. */
const appIndex: Plugin = {
  name: 'app-index',
  configureServer(server) {
    server.middlewares.use((request, _response, next) => {
      request.url = request.url?.replace(/\/app\/(?=\?|$)/, '/app/index.html');
      next();
    });
  },
};

export default defineConfig({
  base: process.env.SITE_BASE ?? '/',
  plugins: [appIndex],
  resolve: {
    alias: {
      zod: at('./node_modules/zod'),
      '@clapback/ui': at('../../packages/ui/src/index.ts'),
      '@clapback/demo-data': at('../../packages/demo-data/src/index.ts'),
      '@clapback/phrase-matching': at('../../../backend/src/shared/phraseMatching.ts'),
    },
  },
  server: { fs: { allow: [at('../../..')] } },
  build: { rolldownOptions: { input: { site: at('./index.html'), notFound: at('./404.html'), review: at('./review/index.html') } } },
});
