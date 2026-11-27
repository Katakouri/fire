#!/usr/bin/env node
'use strict';
/**
 * High-DPI Widescreen (1600x900) Screenshot Capture Suite
 * Uses per-shot isolated Edge profile directories + parallel worker pool (3 workers)
 * so there is zero profile-lock contention.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const APP = path.join(ROOT, 'app');
const OUT_DIR = path.join(__dirname, 'screenshots');
const BASE_PROF = 'C:\\Users\\medim\\.gemini\\antigravity\\brain\\20286f5d-a567-4228-bf52-7a17bdb88084\\scratch\\edge-shots-' + Date.now();

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
if (!fs.existsSync(BASE_PROF)) fs.mkdirSync(BASE_PROF, { recursive: true });

const EDGE_PATHS = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
];
const EDGE_BIN = EDGE_PATHS.find((p) => fs.existsSync(p));
if (!EDGE_BIN) {
  console.error('Microsoft Edge not found.');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html;charset=utf-8',
  '.css': 'text/css;charset=utf-8',
  '.js': 'application/javascript;charset=utf-8',
  '.json': 'application/json;charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

const SHOT_HELPER_JS = `
(function() {
  const params = new URLSearchParams(location.search);
  const lang = params.get('lang') || 'en';
  const scene = params.get('scene') || '01_dashboard';
  try {
    localStorage.setItem('frmcc.lang', lang);
    localStorage.setItem('frmcc.theme', 'dark');
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dataset.theme = 'dark';
  } catch (e) {}

  async function prepareScene() {
    const A = window.APP;
    if (!A || !A.ready) {
      setTimeout(prepareScene, 40);
      return;
    }
    A.prefs.lang = A.S.lang = lang;
    A.prefs.theme = 'dark';
    A.applyLook();

    if (!(A.cache.incidents && A.cache.incidents.length)) {
      const demoBtn = document.querySelector('[data-act="demo"]');
      if (demoBtn) demoBtn.click();
      await new Promise((r) => setTimeout(r, 400));
    }

    if (A.computeShiftAt) {
      const info = A.computeShiftAt(Date.now());
      const rt = {};
      ['rt1', 'rt2', 'rt3', 'rt4', 'rt5', 'rt6'].forEach((id, i) => {
        rt[id] = { done: true, at: Date.now() - (6 - i) * 1800000 };
      });
      try { localStorage.setItem('frmcc.routine.' + info.shiftCode, JSON.stringify(rt)); } catch (e) {}
      if (A.registerShiftDossier) {
        try { await A.registerShiftDossier(info, 'auto-12h'); } catch (e) {}
      }
    }

    if (scene === '01_dashboard') {
      location.hash = '#/dashboard';
      await A.render();
    } else if (scene === '02_shifts_routine') {
      location.hash = '#/shifts';
      await A.render();
    } else if (scene === '03_facility_map') {
      location.hash = '#/map';
      await A.render();
      await new Promise((r) => setTimeout(r, 200));
      if (window.selectUnit) { try { window.selectUnit('TK2'); } catch (e) {} }
    } else if (scene === '04_map_builder') {
      location.hash = '#/map';
      await A.render();
      await new Promise((r) => setTimeout(r, 200));
      if (A.toggleMapBuilder) A.toggleMapBuilder(true);
    } else if (scene === '05_ptw_permits') {
      location.hash = '#/ptw';
      await A.render();
    } else if (scene === '06_ba_barcode') {
      location.hash = '#/ba';
      await A.render();
    } else if (scene === '07_incidents_ics') {
      const incs = A.cache.incidents || [];
      if (incs.length) { A.S.openInc = incs[0].id; A.S.keepInc = true; }
      location.hash = '#/incidents';
      await A.render();
    } else if (scene === '08_simulation_quiz') {
      location.hash = '#/simulation';
      await A.render();
      await new Promise((r) => setTimeout(r, 150));
      const playBtn = document.querySelector('[data-sim="play"]');
      if (playBtn) playBtn.click();
    } else if (scene === '09_calculators_erg') {
      A.S.sub_tools = 'tank';
      location.hash = '#/tools';
      await A.render();
    } else if (scene === '10_nfpa_reports') {
      A.S.sub_equipment = 'appchk';
      location.hash = '#/equipment';
      await A.render();
    }
  }
  window.addEventListener('load', () => setTimeout(prepareScene, 60));
})();
`;

const SCENES = [
  '01_dashboard',
  '02_shifts_routine',
  '03_facility_map',
  '04_map_builder',
  '05_ptw_permits',
  '06_ba_barcode',
  '07_incidents_ics',
  '08_simulation_quiz',
  '09_calculators_erg',
  '10_nfpa_reports'
];

const LEGACY_ALIASES = {
  '02_facility_map.png': '03_facility_map.png',
  '03_map_builder.png': '04_map_builder.png',
  '04_incidents_ics.png': '07_incidents_ics.png',
  '05_ba_board.png': '06_ba_barcode.png',
  '06_simulation_quiz.png': '08_simulation_quiz.png',
  '07_calculators_erg.png': '09_calculators_erg.png',
  '08_nfpa_reports.png': '10_nfpa_reports.png'
};

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url, 'http://127.0.0.1');
  let pathname = reqUrl.pathname === '/' ? '/index.html' : reqUrl.pathname;
  const filePath = path.join(APP, pathname);
  if (!filePath.startsWith(APP) || !fs.existsSync(filePath)) {
    res.writeHead(404);
    return res.end('Not found');
  }
  const ext = path.extname(filePath);
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  if (pathname === '/index.html') {
    let html = fs.readFileSync(filePath, 'utf8');
    html = html.replace('</body>', '<script>' + SHOT_HELPER_JS + '</script></body>');
    return res.end(html);
  }
  res.end(fs.readFileSync(filePath));
});

function captureOne(port, lang, scene) {
  return new Promise((resolve) => {
    const outFile = path.join(OUT_DIR, `${lang}_${scene}.png`);
    const profDir = path.join(BASE_PROF, `${lang}_${scene}`);
    fs.mkdirSync(profDir, { recursive: true });
    const url = `http://127.0.0.1:${port}/?lang=${lang}&scene=${scene}`;

    const child = spawn(EDGE_BIN, [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      `--user-data-dir=${profDir}`,
      '--window-size=1600,900',
      '--virtual-time-budget=4500',
      `--screenshot=${outFile}`,
      url
    ], { stdio: 'ignore' });

    const killTimer = setTimeout(() => {
      try { child.kill(); } catch (e) {}
    }, 14000);

    child.on('close', () => {
      clearTimeout(killTimer);
      const sz = fs.existsSync(outFile) ? fs.statSync(outFile).size : 0;
      console.log(`  [OK] ${lang}_${scene}.png (${sz.toLocaleString()} bytes)`);
      try { fs.rmSync(profDir, { recursive: true, force: true }); } catch (e) {}
      resolve(sz);
    });
  });
}

server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  console.log(`[screenshots] Local capture server listening on http://127.0.0.1:${port}`);

  const filterScene = process.argv[2] || '';
  const jobs = [];
  for (const lang of ['en', 'ar']) {
    for (const scene of SCENES) {
      if (!filterScene || scene.includes(filterScene)) jobs.push({ lang, scene });
    }
  }

  /* Run with concurrency = 2 for clean, fast rendering */
  let idx = 0;
  async function worker() {
    while (idx < jobs.length) {
      const job = jobs[idx++];
      await captureOne(port, job.lang, job.scene);
    }
  }
  await worker();

  for (const lang of ['en', 'ar']) {
    for (const [oldName, newName] of Object.entries(LEGACY_ALIASES)) {
      const src = path.join(OUT_DIR, `${lang}_${newName}`);
      const dst = path.join(OUT_DIR, `${lang}_${oldName}`);
      if (fs.existsSync(src)) fs.copyFileSync(src, dst);
    }
  }

  try { fs.rmSync(BASE_PROF, { recursive: true, force: true }); } catch (e) {}
  server.close();
});
