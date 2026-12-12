const COOKIE = 'sjx_admin_session';
const SESSION_SECONDS = 8 * 60 * 60;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/admin-api/')) {
      try { return await handleAdmin(request, env, url); }
      catch (error) { return json(error.status || 500, { message: error.message || 'Admin request failed.' }); }
    }

    const response = await env.ASSETS.fetch(request);
    const acceptsHtml = request.headers.get('accept')?.includes('text/html');
    if (response.status !== 404 || !acceptsHtml || !['GET', 'HEAD'].includes(request.method)) return response;
    const indexUrl = new URL(request.url);
    indexUrl.pathname = '/index.html';
    indexUrl.search = '';
    return env.ASSETS.fetch(new Request(indexUrl, request));
  },
};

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

  if (url.pathname === '/admin-api/uploads/projects' && request.method === 'POST') {
    if (!request.headers.get('content-type')?.startsWith('multipart/form-data;')) return json(415, { message: 'Send a project image upload.' });
    const body = await request.arrayBuffer();
    if (body.byteLength > 9 * 1024 * 1024) return json(413, { message: 'The upload is too large.' });
    return forward(env, '/admin/uploads/projects', 'POST', new Uint8Array(body), request.headers.get('content-type'));
  }
  const imageMatch = /^\/admin-api\/uploads\/projects\/([a-f0-9-]+\.(?:jpg|png|webp))$/i.exec(url.pathname);
  if (imageMatch && request.method === 'DELETE') return forward(env, `/admin/uploads/projects/${imageMatch[1]}`, 'DELETE');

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
