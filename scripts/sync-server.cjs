#!/usr/bin/env node
'use strict';
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT) || 8787;
const TOKEN = process.env.SYNC_TOKEN || '';
const ALLOWED_ORIGIN = process.env.SYNC_ALLOWED_ORIGIN || '';
const DATA_FILE = path.join(__dirname, '..', 'sync-store.json');

const ALLOWED_STORES = new Set([
  'incidents', 'equipment', 'inspections', 'actions', 'training',
  'drills', 'aar', 'waste', 'hazmat', 'ba', 'annotations'
]);
const MAX_BODY_BYTES = 10 * 1024 * 1024; /* 10 MB */
const MAX_OPS_PER_REQ = 500;
const MAX_SSE_CLIENTS = 100;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQ = 120;

const rateMap = new Map();
function isRateLimited(ip) {
  const now = Date.now();
  let rec = rateMap.get(ip);
  if (!rec || now - rec.start > RATE_WINDOW_MS) {
    rec = { start: now, count: 0 };
    rateMap.set(ip, rec);
  }
  rec.count++;
  return rec.count > RATE_MAX_REQ;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateMap.entries()) {
    if (now - v.start > RATE_WINDOW_MS) rateMap.delete(k);
  }
}, RATE_WINDOW_MS).unref();

function safeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
function hasUnsafeKey(val, depth) {
  if (!val || typeof val !== 'object' || (depth || 0) > 12) return false;
  if (Array.isArray(val)) return val.some((item) => hasUnsafeKey(item, (depth || 0) + 1));
  for (const k of Object.keys(val)) {
    if (UNSAFE_KEYS.has(k)) return true;
    if (hasUnsafeKey(val[k], (depth || 0) + 1)) return true;
  }
  return false;
}

function resolveAllowedOrigin(reqOrigin) {
  if (!reqOrigin) return '';
  if (ALLOWED_ORIGIN) {
    const list = ALLOWED_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean);
    return list.includes(reqOrigin) ? reqOrigin : '';
  }
  try {
    const u = new URL(reqOrigin);
    const h = u.hostname;
    if (h === 'localhost' || h === '127.0.0.1' || h === 'katakouri.github.io' ||
        /^192\.168\.\d{1,3}\.\d{1,3}$/.test(h) || /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) {
      return reqOrigin;
    }
  } catch (e) { /* invalid origin */ }
  return '';
}

let state = { stores: Object.create(null), updatedAt: new Date().toISOString() };
if (fs.existsSync(DATA_FILE)) {
  try {
    const loaded = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (loaded && typeof loaded === 'object' && loaded.stores && typeof loaded.stores === 'object') {
      state.updatedAt = typeof loaded.updatedAt === 'string' ? loaded.updatedAt : state.updatedAt;
      for (const s of Object.keys(loaded.stores)) {
        if (!ALLOWED_STORES.has(s) || !loaded.stores[s] || typeof loaded.stores[s] !== 'object') continue;
        const map = Object.create(null);
        for (const id of Object.keys(loaded.stores[s])) {
          if (!UNSAFE_KEYS.has(id)) map[id] = loaded.stores[s][id];
        }
        state.stores[s] = map;
      }
    }
  } catch (e) { /* fresh state */ }
}

const sseClients = new Set();

function saveState() {
  state.updatedAt = new Date().toISOString();
  try {
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmp, DATA_FILE);
  } catch (e) { /* ignore */ }
}

function broadcastUpdate(applied) {
  const payload = `event: sync-update\ndata: ${JSON.stringify({ updatedAt: state.updatedAt, applied })}\n\n`;
  for (const client of sseClients) {
    try { client.write(payload); } catch (e) { sseClients.delete(client); }
  }
}

setInterval(() => {
  for (const client of sseClients) {
    try { client.write(': keepalive\n\n'); } catch (e) { sseClients.delete(client); }
  }
}, 25000).unref();

const server = http.createServer((req, res) => {
  const clientIp = (req.socket && req.socket.remoteAddress) || 'unknown';
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');

  const origin = resolveAllowedOrigin(req.headers.origin || '');
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  if (isRateLimited(clientIp)) {
    res.writeHead(429, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: 'Too Many Requests' }));
  }

  let reqUrl;
  try {
    reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: 'Bad Request' }));
  }

  if (TOKEN) {
    const auth = req.headers.authorization || '';
    const qToken = reqUrl.pathname === '/events' ? (reqUrl.searchParams.get('token') || '') : '';
    const okHeader = safeCompare(auth, 'Bearer ' + TOKEN);
    const okSseQuery = reqUrl.pathname === '/events' && safeCompare(qToken, TOKEN);
    if (!okHeader && !okSseQuery) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Unauthorized' }));
    }
  }

  /* Real-time LAN push stream via Server-Sent Events (SSE) */
  if (req.method === 'GET' && reqUrl.pathname === '/events') {
    if (sseClients.size >= MAX_SSE_CLIENTS) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Too many SSE clients' }));
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write(`event: connected\ndata: ${JSON.stringify({ updatedAt: state.updatedAt, clients: sseClients.size + 1 })}\n\n`);
    sseClients.add(res);
    req.on('close', () => { sseClients.delete(res); });
    return;
  }

  if (req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(state));
  }

  if (req.method === 'POST') {
    let body = '';
    let aborted = false;
    req.on('data', (chunk) => {
      if (aborted) return;
      body += chunk;
      if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
        aborted = true;
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Payload Too Large' }));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (aborted) return;
      try {
        const payload = JSON.parse(body || '{}');
        if (!payload || typeof payload !== 'object' || hasUnsafeKey(payload)) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ error: 'Invalid payload' }));
        }
        const ops = Array.isArray(payload.ops) ? payload.ops : [];
        if (ops.length > MAX_OPS_PER_REQ) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ error: 'Too many operations' }));
        }
        let applied = 0;
        for (const op of ops) {
          if (!op || typeof op !== 'object') continue;
          if (typeof op.store !== 'string' || !ALLOWED_STORES.has(op.store)) continue;
          if (typeof op.id !== 'string' || !op.id || op.id.length > 128 || UNSAFE_KEYS.has(op.id)) continue;
          const storeMap = (state.stores[op.store] = state.stores[op.store] || Object.create(null));
          if (op.op === 'delete') {
            delete storeMap[op.id];
            applied++;
          } else if (op.op === 'put' && op.record && typeof op.record === 'object' && !Array.isArray(op.record)) {
            const existing = storeMap[op.id];
            if (!existing || !existing.rev || (Number(op.record.rev) || 0) >= Number(existing.rev)) {
              storeMap[op.id] = op.record;
              applied++;
            }
          }
        }
        saveState();
        if (applied > 0) broadcastUpdate(applied);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, applied, updatedAt: state.updatedAt }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Malformed JSON payload' }));
      }
    });
    return;
  }

  res.writeHead(405, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Method Not Allowed' }));
});

server.listen(PORT, HOST, () => {
  console.log(`[FRMCC V5 Sync Server] Listening on http://${HOST}:${PORT} (SSE stream: /events)`);
});
