#!/usr/bin/env node
'use strict';
/**
 * Syncs ../app/ into ./chrome-app/app/ for the 100% offline standalone Chrome App (MV3).
 */
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '..', 'app');
const DST = path.resolve(__dirname, 'app');

function copyDir(src, dst) {
  if (!fs.existsSync(dst)) fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === '.nojekyll') continue;
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

if (fs.existsSync(DST)) fs.rmSync(DST, { recursive: true, force: true });
copyDir(SRC, DST);

/* Externalize inline theme init script for strict Chrome MV3 CSP compliance */
const idxPath = path.join(DST, 'index.html');
let html = fs.readFileSync(idxPath, 'utf8');
const inlineRe = /<script>\/\* apply saved theme\/lang[\s\S]*?<\/script>/i;
/* Remove page-level CSP meta (Chrome MV3 enforces strict manifest CSP without unsafe-inline) */
html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\r?\n?/i, '');
if (inlineRe.test(html)) {
  fs.writeFileSync(
    path.join(DST, 'js', 'init-theme.js'),
    "try{var l=localStorage.getItem('frmcc.lang')||'ar',t=localStorage.getItem('frmcc.theme')||'dark',r=document.documentElement;r.lang=l;r.dir=l==='ar'?'rtl':'ltr';r.dataset.theme=t}catch(e){}\n",
    'utf8'
  );
  html = html.replace(inlineRe, '<script src="js/init-theme.js"></script>');
  fs.writeFileSync(idxPath, html, 'utf8');
}
console.log('[chrome-app:sync] Synced ../app -> ./chrome-app/app (MV3 CSP compliant) successfully.');
