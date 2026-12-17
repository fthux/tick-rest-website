import { defineConfig } from 'vite';
import { renderDocument } from './src/document.js';
import { languageFromPath } from './src/seo.js';
export default defineConfig({
  build: { rollupOptions: { input: ['index.html', 'demo/index.html'] } },
  plugins: [{
    name: 'localized-static-preview',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        req.url = req.url.replace(/^\/(?:zh-CN\/)?demo(?:\/(?:index.html)?)?(?=\?|$)/, '/demo/index.html');
        next();
      });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        if (!context.server) return html;
        const path = context.originalUrl || context.path;
        return renderDocument(html, languageFromPath(path), context.path === '/demo/index.html');
      },
    },
  }],
});
