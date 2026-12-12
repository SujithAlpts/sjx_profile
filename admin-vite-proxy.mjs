import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { loadEnv } from 'vite';

const TYPES = new Set(['projects', 'articles', 'services']);
const SESSION_COOKIE = 'sjx_admin_session';
const SESSION_SECONDS = 8 * 60 * 60;

export function adminViteProxy() {
  let config;
  return {
    name: 'sjx-admin-vite-proxy',
    configResolved(resolved) {
      config = { ...loadEnv(resolved.mode, resolved.envDir, ''), ...process.env };
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
        if (!url.pathname.startsWith('/admin-api/')) return next();
        try {
          const response = await handleRequest(req, url, config);
          res.statusCode = response.status;
          response.headers.forEach((value, name) => res.setHeader(name, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          res.statusCode = error.status || 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: { message: error.message || 'Admin request failed.' } }));
        }
      });
    },
  };
}

async function handleRequest(req, url, env) {
  const method = req.method || 'GET';
  const origin = req.headers.origin;
  if (origin && origin !== `http://${req.headers.host}` && origin !== `https://${req.headers.host}`) return json(403, { message: 'Cross-origin admin request denied.' });
  if (method === 'OPTIONS') return new Response(null, { status: 204 });

  const password = env.ADMIN_LOGIN_PASSWORD || '';
  const apiKey = env.ADMIN_API_KEY || '';
  const sessionSecret = env.ADMIN_SESSION_SECRET || '';
  if (password.length < 16 || apiKey.length < 32 || sessionSecret.length < 32) {
    return json(503, { message: 'Admin server settings are missing. Set ADMIN_LOGIN_PASSWORD, ADMIN_API_KEY, and ADMIN_SESSION_SECRET in the local .env.local file.' });
  }

  if (url.pathname === '/admin-api/login' && method === 'POST') {
    const body = await readJson(req);
    if (typeof body.password !== 'string' || !equalSecret(body.password, password)) return json(401, { message: 'Password is incorrect.' });
    const token = signSession(sessionSecret);
    const secure = url.protocol === 'https:' ? '; Secure' : '';
    return json(200, { authenticated: true }, { 'Set-Cookie': `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/admin-api; Max-Age=${SESSION_SECONDS}${secure}` });
  }

  if (url.pathname === '/admin-api/logout' && method === 'POST') {
    return json(200, { authenticated: false }, { 'Set-Cookie': `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/admin-api; Max-Age=0` });
  }

  const token = cookieValue(req.headers.cookie || '', SESSION_COOKIE);
  if (!validSession(token, sessionSecret)) return json(401, { message: 'Please sign in to the admin area.' });
  if (url.pathname === '/admin-api/session' && method === 'GET') return json(200, { authenticated: true });

  if (url.pathname === '/admin-api/contact-details' && method === 'GET') return forward(env, '/contact-details', 'GET');
  if (url.pathname === '/admin-api/contact-details' && method === 'PUT') return forward(env, '/admin/contact-details', 'PUT', await readJson(req));

  if (url.pathname === '/admin-api/uploads/projects' && method === 'POST') {
    if (!String(req.headers['content-type'] || '').startsWith('multipart/form-data;')) return json(415, { message: 'Send a project image upload.' });
    return forward(env, '/admin/uploads/projects', 'POST', await readRawBody(req), req.headers['content-type']);
  }
  const imageMatch = /^\/admin-api\/uploads\/projects\/([a-f0-9-]+\.(?:jpg|png|webp))$/i.exec(url.pathname);
  if (imageMatch && method === 'DELETE') return forward(env, `/admin/uploads/projects/${imageMatch[1]}`, 'DELETE');
  if (url.pathname === '/admin-api/uploads/articles' && method === 'POST') {
    if (!String(req.headers['content-type'] || '').startsWith('multipart/form-data;')) return json(415, { message: 'Send an article image upload.' });
    return forward(env, '/admin/uploads/articles', 'POST', await readRawBody(req), req.headers['content-type']);
  }
  const articleImageMatch = /^\/admin-api\/uploads\/articles\/([a-f0-9-]+\.(?:jpg|png|webp))$/i.exec(url.pathname);
  if (articleImageMatch && method === 'DELETE') return forward(env, `/admin/uploads/articles/${articleImageMatch[1]}`, 'DELETE');

  const match = /^\/admin-api\/content\/(projects|articles|services)(?:\/(\d+))?$/.exec(url.pathname);
  if (!match || !TYPES.has(match[1])) return json(404, { message: 'Admin route not found.' });
  const [, type, id] = match;
  if (method === 'GET' && !id) {
    const query = new URLSearchParams(url.search);
    query.set('limit', '100');
    query.set('page', query.get('page') || '1');
    return forward(env, `/admin/content/${type}?${query}` , 'GET');
  }
  if (method === 'POST' && !id) {
    const body = await readJson(req);
    return forward(env, `/${type}`, 'POST', body);
  }
  if (method === 'PUT' && id) {
    const body = await readJson(req);
    return forward(env, `/admin/content/${type}/${id}`, 'PUT', body);
  }
  if (method === 'DELETE' && id) return forward(env, `/admin/content/${type}/${id}`, 'DELETE');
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
  } catch {
    return json(502, { message: 'Could not reach the portfolio API.' });
  }
  const text = await response.text();
  return new Response(text, { status: response.status, headers: { 'Content-Type': response.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' } });
}

function signSession(secret) {
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS, nonce: randomBytes(16).toString('hex') })).toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function validSession(token, secret) {
  if (!token || !secret) return false;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return false;
  const expected = createHmac('sha256', secret).update(payload).digest();
  let provided;
  try { provided = Buffer.from(signature, 'base64url'); } catch { return false; }
  if (provided.length !== expected.length || !timingSafeEqual(expected, provided)) return false;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Math.floor(Date.now() / 1000); } catch { return false; }
}

function equalSecret(value, expected) {
  const a = createHmac('sha256', 'sjx-admin-login').update(value).digest();
  const b = createHmac('sha256', 'sjx-admin-login').update(expected).digest();
  return timingSafeEqual(a, b) && value.length === expected.length;
}

function cookieValue(header, key) {
  const part = header.split(';').map((item) => item.trim()).find((item) => item.startsWith(`${key}=`));
  return part ? part.slice(key.length + 1) : '';
}

async function readJson(req) {
  if (!String(req.headers['content-type'] || '').includes('application/json')) throw Object.assign(new Error('Send JSON content.'), { status: 415 });
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString('utf8');
  try { return JSON.parse(text); } catch { throw Object.assign(new Error('Invalid JSON body.'), { status: 400 }); }
}

async function readRawBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 9 * 1024 * 1024) throw Object.assign(new Error('The upload is too large.'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function json(status, value, extraHeaders = {}) {
  return new Response(JSON.stringify({ success: status < 400, ...value }), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extraHeaders } });
}
