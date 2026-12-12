import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import react from '@vitejs/plugin-react';
import { createServer, loadEnv } from 'vite';

const root = process.cwd();
const env = loadEnv('production', root, '');
const apiBase = (env.SEO_API_BASE_URL || env.VITE_API_BASE_URL || 'https://sjxtec.online/api/v1').replace(/\/$/, '');
const origin = 'https://portfolio.sjxtec.online';
const cache = {};

async function api(pathname) {
  const response = await fetch(`${apiBase}${pathname}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`${pathname}: ${response.status}`);
  const body = await response.json();
  return body.data;
}
async function list(type, limit) {
  try {
    const data = await api(`/${type}?page=1&limit=${limit}`);
    const rows = Array.isArray(data) ? data : data ? [data] : [];
    cache[`/${type}?page=1&limit=${limit}`] = rows;
    return rows;
  } catch (error) {
    console.warn(`SEO pre-render could not load ${type}: ${error.message}`);
    return [];
  }
}

const [projects, articles, services] = await Promise.all([list('projects', 30), list('articles', 30), list('services', 30)]);
cache['/projects?page=1&limit=3'] = projects.slice(0, 3);
cache['/articles?page=1&limit=3'] = articles.slice(0, 3);
cache['/services?page=1&limit=3'] = services.slice(0, 3);
await Promise.all([...projects.map(async (item) => {
  try { cache[`/projects/${item.slug}`] = await api(`/projects/${encodeURIComponent(item.slug)}`); } catch { cache[`/projects/${item.slug}`] = item; }
}), ...articles.map(async (item) => {
  try { cache[`/articles/${item.slug}`] = await api(`/articles/${encodeURIComponent(item.slug)}`); } catch { cache[`/articles/${item.slug}`] = item; }
})]);
try { cache['/contact-details'] = await api('/contact-details'); } catch { /* contact links stay empty until the API is available */ }

const routerEntry = path.join(root, 'node_modules/react-router-dom/dist/index.mjs');
const server = await createServer({ configFile: false, root, mode: 'production', resolve: { alias: [{ find: /^react-router-dom$/, replacement: routerEntry }] }, plugins: [react()], appType: 'custom', server: { middlewareMode: true, hmr: false }, ssr: { noExternal: ['react-router-dom', '@phosphor-icons/react'] } });
try {
  const { MemoryRouter } = await server.ssrLoadModule('/node_modules/react-router-dom/dist/index.mjs');
  const { App } = await server.ssrLoadModule('/src/App.jsx');
  const { pageSEO, projectSEO, articleSEO } = await server.ssrLoadModule('/src/seo.js');
  const template = await readFile(path.join(root, 'dist/client/index.html'), 'utf8');
  await writeFile(path.join(root, 'dist/client/app-shell.html'), template);
  const pages = [
    { route: '/', meta: pageSEO.home }, { route: '/work', meta: pageSEO.work },
    { route: '/journal', meta: pageSEO.journal }, { route: '/services', meta: pageSEO.services },
    { route: '/about', meta: pageSEO.about }, { route: '/contact', meta: pageSEO.contact },
    { route: '/admin', meta: pageSEO.admin },
    ...projects.filter((x) => x.slug).map((x) => ({ route: `/work/${x.slug}`, meta: projectSEO(x), dataKey: `/projects/${x.slug}` })),
    ...articles.filter((x) => x.slug).map((x) => ({ route: `/journal/${x.slug}`, meta: articleSEO(x), dataKey: `/articles/${x.slug}` })),
    { route: '/__not_found__', meta: pageSEO.notFound, file: '/404.html' },
  ];
  const safeJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const esc = (value) => String(value || '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  function head(meta) {
    const canonical = `${origin}${meta.path || '/'}`;
    const image = meta.image ? new URL(meta.image, origin).href : '';
    const tags = [
      `<title>${esc(meta.title)}</title>`, `<meta name="description" content="${esc(meta.description)}">`,
      `<meta name="robots" content="${meta.noindex ? 'noindex, nofollow' : 'index, follow'}">`,
      `<link rel="canonical" href="${esc(canonical)}">`,
      `<meta property="og:title" content="${esc(meta.title)}"><meta property="og:description" content="${esc(meta.description)}">`,
      `<meta property="og:type" content="${esc(meta.type || 'website')}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:site_name" content="Sujith Alpts">`,
      `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}"><meta name="twitter:title" content="${esc(meta.title)}"><meta name="twitter:description" content="${esc(meta.description)}">`,
      image ? `<meta property="og:image" content="${esc(image)}">` : '',
      meta.structuredData?.length ? `<script id="portfolio-structured-data" type="application/ld+json">${safeJson(meta.structuredData.length === 1 ? meta.structuredData[0] : meta.structuredData)}</script>` : '',
    ].filter(Boolean).join('\n    ');
    return tags;
  }
  async function render(page) {
    globalThis.__SJX_PRERENDER_DATA__ = { ...cache, ...(page.dataKey ? { [page.dataKey]: cache[page.dataKey] } : {}) };
    const app = React.createElement(MemoryRouter, { initialEntries: [page.route] }, React.createElement(App));
    const html = renderToString(app);
    const script = `<script>window.__SJX_PRERENDER_DATA__=${safeJson(globalThis.__SJX_PRERENDER_DATA__)};document.documentElement.classList.add('prerendered')</script>`;
    const cleanTemplate = template.replace(/<title>[\s\S]*?<\/title>/i, '').replace(/<meta\s+(?:name|property)="(?:description|robots|og:[^"]+|twitter:[^"]+)"[^>]*\/?\s*>/gi, '').replace(/<link\s+rel="canonical"[^>]*\/?\s*>/gi, '');
    const output = cleanTemplate.replace('</head>', `    ${head(page.meta)}\n  </head>`)
      .replace('<div id="root"></div>', `<div id="root" data-prerendered="true">${html}</div>${script}`);
    const target = page.file || `${page.route.replace(/\/$/, '') || ''}/index.html`;
    const destination = path.join(root, 'dist/client', target.replace(/^\//, ''));
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, output);
  }
  for (const page of pages) await render(page);

  const sitemapRoutes = ['/', '/work', '/journal', '/services', '/about', '/contact', ...projects.map((x) => `/work/${x.slug}`), ...articles.map((x) => `/journal/${x.slug}`)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapRoutes.map((route) => `  <url><loc>${origin}${route.split('/').map(encodeURIComponent).join('/')}</loc></url>`).join('\n')}\n</urlset>\n`;
  await writeFile(path.join(root, 'dist/client/sitemap.xml'), xml);
} finally {
  await server.close();
}
