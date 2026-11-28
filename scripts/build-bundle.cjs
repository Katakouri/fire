#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const APP = path.join(ROOT, 'app');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(DIST, 'Fire_Rescue_Mobile_Command_Center_v5.html');

if (!fs.existsSync(DIST)) fs.mkdirSync(DIST, { recursive: true });

const css = fs.readFileSync(path.join(APP, 'css', 'styles.css'), 'utf8') + '\n' +
  fs.readFileSync(path.join(APP, 'css', 'pro-ux.css'), 'utf8');
const scripts = [
  'js/map-core.js',
  'js/database.js',
  'js/translations-ar.js',
  'js/translations-en.js',
  'js/app.js',
  'js/engine.js',
  'js/map-builder.js',
  'js/tools.js',
  'js/reports.js',
  'js/shifts.js',
  'js/pro-ux.js'
];

const inlineScripts = scripts.map((rel) => {
  const code = fs.readFileSync(path.join(APP, rel), 'utf8');
  return '<script>\n' + code.replace(/<\/script/gi, '<\\/script') + '\n</script>';
}).join('\n');

const bundle = `<!doctype html>
<html lang="ar" dir="rtl" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Fire Rescue Mobile Command Center V5</title>
<meta name="theme-color" content="#0b1626">
<meta name="description" content="Offline-first bilingual fire rescue command and readiness platform (training and planning aid).">
<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 48 48%22><rect width=%2248%22 height=%2248%22 rx=%2210%22 fill=%22%23e8590c%22/><path d=%22M24 7c2 7 10 9 10 19a10 10 0 0 1-20 0c0-4 2-6 4-8 0 4 2 6 4 6-1-8-2-11 2-17z%22 fill=%22%23fff%22/></svg>">
<style>
${css}
</style>
<script>/* apply saved theme/lang before first paint to avoid a flash */
try{var l=localStorage.getItem('frmcc.lang')||'ar',t=localStorage.getItem('frmcc.theme')||'dark',r=document.documentElement;r.lang=l;r.dir=l==='ar'?'rtl':'ltr';r.dataset.theme=t}catch(e){}</script>
</head>
<body>
<div id="root"><p style="padding:2rem;font-family:system-ui">Loading… / جارٍ التحميل…</p></div>
<noscript>This application requires JavaScript. / يتطلب هذا التطبيق تفعيل جافاسكربت.</noscript>
${inlineScripts}
</body>
</html>
`;

fs.writeFileSync(OUT, bundle, 'utf8');
console.log('[build:bundle] Generated', path.relative(ROOT, OUT), '(' + bundle.length + ' bytes)');
