const COOKIE = 'sjx_admin_session';
const SESSION_SECONDS = 8 * 60 * 60;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';
    if (url.pathname.startsWith('/admin-api/')) {
      try { return await handleAdmin(request, env, url); }
      catch (error) { return json(error.status || 500, { message: error.message || 'Admin request failed.' }); }
    }

    if (url.pathname === '/sitemap.xml' && request.method === 'GET') {
      try {
        const origin = (env.PUBLIC_API_ORIGIN || env.ADMIN_API_ORIGIN || 'https://sjxtec.online/api/v1').replace(/\/$/, '');
        const [projects, articles] = await Promise.all(['projects', 'articles'].map(async (type) => {
          const response = await fetch(`${origin}/${type}?page=1&limit=100`, { headers: { Accept: 'application/json' } });
          if (!response.ok) throw new Error('Could not refresh sitemap');
          const body = await response.json();
          return Array.isArray(body.data) ? body.data : [];
        }));
        const routes = ['/', '/work', '/journal', '/services', '/about', '/contact', ...projects.map((x) => `/work/${x.slug}`), ...articles.map((x) => `/journal/${x.slug}`)];
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((route) => `<url><loc>${url.origin}${route.replaceAll('&', '&amp;')}</loc></url>`).join('')}</urlset>`;
        return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
      } catch { return env.ASSETS.fetch(request); }
    }

    const acceptsHtml = request.headers.get('accept')?.includes('text/html');
    if (!acceptsHtml || !['GET', 'HEAD'].includes(request.method)) return env.ASSETS.fetch(request);
    const staticRoutes = new Set(['/', '/work', '/journal', '/services', '/about', '/contact', '/admin']);
    if (staticRoutes.has(pathname)) {
      const assetUrl = new URL(request.url);
      assetUrl.pathname = pathname === '/' ? '/index.html' : `${pathname}/index.html`;
      assetUrl.search = '';
      return env.ASSETS.fetch(new Request(assetUrl, request));
    }
    const detail = /^\/(work|journal)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(pathname);
    if (detail) return renderDynamicDetail(request, env, url, detail[1], detail[2]);

    const notFoundUrl = new URL(request.url);
    notFoundUrl.pathname = '/404.html'; notFoundUrl.search = '';
    const notFound = await env.ASSETS.fetch(new Request(notFoundUrl, request));
    return new Response(notFound.body, { status: 404, headers: notFound.headers });
  },
};

async function renderDynamicDetail(request, env, url, section, slug) {
  const type = section === 'work' ? 'projects' : 'articles';
  const apiOrigin = (env.PUBLIC_API_ORIGIN || env.ADMIN_API_ORIGIN || 'https://sjxtec.online/api/v1').replace(/\/$/, '');
  let record;
  try {
    const response = await fetch(`${apiOrigin}/${type}/${encodeURIComponent(slug)}`, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('Not found');
    record = (await response.json()).data;
    if (Array.isArray(record)) record = record[0];
    if (!record || record.status === 'DRAFT') throw new Error('Not found');
  } catch {
    const assetUrl = new URL('/404.html', url.origin);
    const missing = await env.ASSETS.fetch(new Request(assetUrl, request));
    return new Response(missing.body, { status: 404, headers: missing.headers });
  }
  const shell = await env.ASSETS.fetch(new Request(new URL('/app-shell.html', url.origin), request));
  if (!shell.ok) return env.ASSETS.fetch(request);
  const project = type === 'projects';
  const title = record.seo_title || `${record.title} | ${project ? 'Project' : 'Journal'} by Sujith Alpts`;
  const description = record.seo_description || record.summary || record.excerpt || `${project ? 'Project' : 'Article'} by Sujith Alpts: ${record.title}.`;
  const canonical = `${url.origin}/${section}/${slug}`;
  const esc = (value) => String(value || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const schema = project
    ? { '@context': 'https://schema.org', '@type': 'CreativeWork', name: record.title, description, url: canonical, author: { '@type': 'Person', name: 'Sujith Alpts', url: url.origin } }
    : { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: record.title, description, url: canonical, author: { '@type': 'Person', name: record.author_name || 'Sujith Alpts', url: url.origin } };
  const image = record.cover_image_url ? new URL(record.cover_image_url, url.origin).href : '';
  const seoTags = `<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="index, follow"><link rel="canonical" href="${esc(canonical)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="article"><meta property="og:url" content="${esc(canonical)}">${image ? `<meta property="og:image" content="${esc(image)}">` : ''}<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`;
  const body = project
    ? `<main><article><a href="/work">All projects</a><h1>${esc(record.title)}</h1><p>${esc(record.summary)}</p>${image ? `<img src="${esc(image)}" alt="${esc(record.cover_image_alt || `${record.title} project preview`)}">` : ''}${record.problem_statement ? `<section><h2>The challenge</h2><p>${esc(record.problem_statement)}</p></section>` : ''}${record.solution_overview ? `<section><h2>The approach</h2><p>${esc(record.solution_overview)}</p></section>` : ''}</article></main>`
    : `<main><article><a href="/journal">All writing</a><h1>${esc(record.title)}</h1><p>${esc(record.excerpt)}</p><div>${esc(record.body || record.excerpt)}</div></article></main>`;
  const payload = JSON.stringify({ [`/${type}/${slug}`]: record }).replaceAll('<', '\\u003c');
  const shellHtml = (await shell.text()).replace(/<title>[\s\S]*?<\/title>/i, '').replace(/<meta\s+(?:name|property)="(?:description|robots|og:[^"]+|twitter:[^"]+)"[^>]*\/?\s*>/gi, '').replace(/<link\s+rel="canonical"[^>]*\/?\s*>/gi, '');
  const html = shellHtml.replace('</head>', `${seoTags}</head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div><script>window.__SJX_PRERENDER_DATA__=${payload}</script>`);
  return new Response(request.method === 'HEAD' ? null : html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' } });
}

async function handleAdmin(request, env, url) {
  if (request.headers.get('origin') && request.headers.get('origin') !== url.origin) return json(403, { message: 'Cross-origin admin request denied.' });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204 });

  const loginPassword = env.ADMIN_LOGIN_PASSWORD || '';
  const apiKey = env.ADMIN_API_KEY || '';
  const sessionSecret = env.ADMIN_SESSION_SECRET || '';
  if (loginPassword.length < 16 || apiKey.length < 32 || sessionSecret.length < 32) {
    return json(503, { message: 'Admin access is not configured on the site server.' });
  }

  if (url.pathname === '/admin-api/login' && request.method === 'POST') {
    const body = await readJson(request);
    if (typeof body.password !== 'string' || !await equalSecret(body.password, loginPassword)) return json(401, { message: 'Password is incorrect.' });
    const token = await signSession(sessionSecret);
    return json(200, { authenticated: true }, { 'Set-Cookie': `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/admin-api; Max-Age=${SESSION_SECONDS}` });
  }
  if (url.pathname === '/admin-api/logout' && request.method === 'POST') {
    return json(200, { authenticated: false }, { 'Set-Cookie': `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/admin-api; Max-Age=0` });
  }

  const token = cookieValue(request.headers.get('cookie') || '', COOKIE);
  if (!await validSession(token, sessionSecret)) return json(401, { message: 'Please sign in to the admin area.' });
  if (url.pathname === '/admin-api/session' && request.method === 'GET') return json(200, { authenticated: true });

  if (url.pathname === '/admin-api/contact-details' && request.method === 'GET') return forward(env, '/contact-details', 'GET');
  if (url.pathname === '/admin-api/contact-details' && request.method === 'PUT') return forward(env, '/admin/contact-details', 'PUT', await readJson(request));

  if (url.pathname === '/admin-api/uploads/projects' && request.method === 'POST') {
    if (!request.headers.get('content-type')?.startsWith('multipart/form-data;')) return json(415, { message: 'Send a project image upload.' });
    const body = await request.arrayBuffer();
    if (body.byteLength > 9 * 1024 * 1024) return json(413, { message: 'The upload is too large.' });
    return forward(env, '/admin/uploads/projects', 'POST', new Uint8Array(body), request.headers.get('content-type'));
  }
  const imageMatch = /^\/admin-api\/uploads\/projects\/([a-f0-9-]+\.(?:jpg|png|webp))$/i.exec(url.pathname);
  if (imageMatch && request.method === 'DELETE') return forward(env, `/admin/uploads/projects/${imageMatch[1]}`, 'DELETE');
  if (url.pathname === '/admin-api/uploads/articles' && request.method === 'POST') {
    if (!request.headers.get('content-type')?.startsWith('multipart/form-data;')) return json(415, { message: 'Send an article image upload.' });
    const body = await request.arrayBuffer();
    if (body.byteLength > 9 * 1024 * 1024) return json(413, { message: 'The upload is too large.' });
    return forward(env, '/admin/uploads/articles', 'POST', new Uint8Array(body), request.headers.get('content-type'));
  }
  const articleImageMatch = /^\/admin-api\/uploads\/articles\/([a-f0-9-]+\.(?:jpg|png|webp))$/i.exec(url.pathname);
  if (articleImageMatch && request.method === 'DELETE') return forward(env, `/admin/uploads/articles/${articleImageMatch[1]}`, 'DELETE');

  const match = /^\/admin-api\/content\/(projects|articles|services)(?:\/(\d+))?$/.exec(url.pathname);
  if (!match) return json(404, { message: 'Admin route not found.' });
  const [, type, id] = match;
  if (request.method === 'GET' && !id) {
    const query = new URLSearchParams(url.search);
    query.set('limit', '100');
    query.set('page', query.get('page') || '1');
    return forward(env, `/admin/content/${type}?${query}`, 'GET');
  }
  if (request.method === 'POST' && !id) return forward(env, `/${type}`, 'POST', await readJson(request));
  if (request.method === 'PUT' && id) return forward(env, `/admin/content/${type}/${id}`, 'PUT', await readJson(request));
  if (request.method === 'DELETE' && id) return forward(env, `/admin/content/${type}/${id}`, 'DELETE');
  return json(405, { message: 'Method not allowed.' });
}

async function forward(env, path, method, body, contentType) {
  const origin = (env.ADMIN_API_ORIGIN || 'https://sjxtec.online/api/v1').replace(/\/$/, '');
  let response;
  try {
    response = await fetch(`${origin}${path}`, {
      method,
      headers: { Accept: 'application/json', Authorization: `Bearer ${env.ADMIN_API_KEY}`, ...(body ? { 'Content-Type': contentType || 'application/json' } : {}) },
      ...(body ? { body: contentType ? body : JSON.stringify(body) } : {}),
    });
  } catch { return json(502, { message: 'Could not reach the portfolio API.' }); }
  return new Response(await response.text(), { status: response.status, headers: { 'Content-Type': response.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' } });
}

async function signSession(secret) {
  const payload = base64url(new TextEncoder().encode(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS, nonce: crypto.randomUUID() })));
  return `${payload}.${base64url(await hmac(secret, payload))}`;
}

async function validSession(token, secret) {
  if (!token || !secret) return false;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return false;
  const expected = await hmac(secret, payload);
  let provided;
  try { provided = unbase64url(signature); } catch { return false; }
  if (!constantTimeEqual(expected, provided)) return false;
  try { return JSON.parse(new TextDecoder().decode(unbase64url(payload))).exp > Math.floor(Date.now() / 1000); } catch { return false; }
}

async function hmac(secret, value) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value)));
}

async function equalSecret(value, expected) {
  const [a, b] = await Promise.all([digest(value), digest(expected)]);
  return value.length === expected.length && constantTimeEqual(a, b);
}

async function digest(value) { return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))); }

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a[i] ^ b[i];
  return result === 0;
}

function base64url(bytes) {
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function unbase64url(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

async function readJson(request) {
  if (!request.headers.get('content-type')?.includes('application/json')) throw Object.assign(new Error('Send JSON content.'), { status: 415 });
  try { return await request.json(); } catch { throw Object.assign(new Error('Invalid JSON body.'), { status: 400 }); }
}

function cookieValue(header, key) {
  const part = header.split(';').map((item) => item.trim()).find((item) => item.startsWith(`${key}=`));
  return part ? part.slice(key.length + 1) : '';
}

function json(status, value, extraHeaders = {}) {
  return new Response(JSON.stringify({ success: status < 400, ...value }), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extraHeaders } });
}
