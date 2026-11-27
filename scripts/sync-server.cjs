#!/usr/bin/env node
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT) || 8787;
const TOKEN = process.env.SYNC_TOKEN || '';
const DATA_FILE = path.join(__dirname, '..', 'sync-store.json');

let state = { stores: {}, updatedAt: new Date().toISOString() };
if (fs.existsSync(DATA_FILE)) {
  try { state = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (e) { /* fresh */ }
}

const sseClients = new Set();

function saveState() {
  state.updatedAt = new Date().toISOString();
  try { fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf8'); } catch (e) { /* ignore */ }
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
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (TOKEN) {
    const auth = req.headers.authorization || '';
    const qToken = reqUrl.searchParams.get('token') || '';
    if (auth !== 'Bearer ' + TOKEN && qToken !== TOKEN) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Unauthorized' }));
    }
  }

  /* Real-time LAN push stream via Server-Sent Events (SSE) */
  if (req.method === 'GET' && reqUrl.pathname === '/events') {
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
    req.on('data', (chunk) => { body += chunk; if (body.length > 25e6) req.destroy(); });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const ops = Array.isArray(payload.ops) ? payload.ops : [];
        let applied = 0;
        for (const op of ops) {
          if (!op || !op.store || !op.id) continue;
          const storeMap = (state.stores[op.store] = state.stores[op.store] || {});
          if (op.op === 'delete') {
            delete storeMap[op.id];
            applied++;
          } else if (op.op === 'put' && op.record) {
            const existing = storeMap[op.id];
            if (!existing || !existing.rev || (op.record.rev || 0) >= existing.rev) {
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
        res.end(JSON.stringify({ error: e.message }));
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
