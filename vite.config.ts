import { defineConfig } from 'vite';
const site = process.env.SITE_URL || 'https://sparekey.fun';
export default defineConfig({
  plugins: [{ name: 'site-url', transformIndexHtml: h => h.replaceAll('%SITE%', site) },
    { name: 'clean-urls', configureServer(s) { s.middlewares.use((q, _r, next) => { const [p, a] = q.url!.split('?'); if (/^\/(make|registry|check|badge|docs)$/.test(p)) q.url = `${p}.html${a ? `?${a}` : ''}`; next(); }); } }],
  build: { target: 'es2022', rollupOptions: { input: ['index', 'make', 'registry', 'check', 'badge', 'docs'].map(n => `${n}.html`) } },
});
