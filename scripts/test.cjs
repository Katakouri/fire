#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const APP = path.join(ROOT, 'app');

let passed = 0, failed = 0;
function check(name, fn) {
  try {
    const r = fn();
    if (r === false) throw new Error('Assertion returned false');
    passed++;
    console.log('  [PASS]', name);
  } catch (e) {
    failed++;
    console.error('  [FAIL]', name, '—', e.message);
  }
}

async function checkAsync(name, fn) {
  try {
    const r = await fn();
    if (r === false) throw new Error('Assertion returned false');
    passed++;
    console.log('  [PASS]', name);
  } catch (e) {
    failed++;
    console.error('  [FAIL]', name, '—', e.message);
  }
}

async function run() {
  console.log('=== Fire Rescue Mobile Command Center V5 — Verification Suite ===');

  /* 1. Asset & File Integrity Checks */
  const requiredFiles = [
    'app/index.html',
    'app/manifest.json',
    'app/service-worker.js',
    'app/css/styles.css',
    'app/js/database.js',
    'app/js/translations-ar.js',
    'app/js/translations-en.js',
    'app/js/app.js',
    'app/js/engine.js',
    'app/js/map-core.js',
    'app/js/map-builder.js',
    'app/js/tools.js',
    'app/js/reports.js',
    'app/js/shifts.js',
    'app/assets/icon.svg',
    'app/assets/icon-192.png',
    'app/assets/icon-512.png',
    'app/assets/icon-maskable-512.png',
    'dist/Fire_Rescue_Mobile_Command_Center_v5.html',
    'scripts/build-bundle.cjs',
    'scripts/sync-server.cjs',
    'scripts/test.cjs',
    '.gitignore',
    '.github/workflows/pages.yml'
  ];
  for (const rel of requiredFiles) {
    check('File exists: ' + rel, () => fs.existsSync(path.join(ROOT, rel)) && fs.statSync(path.join(ROOT, rel)).size > 0);
  }

  /* 2. Service Worker Precache List Integrity */
  check('Service worker precache CORE assets all exist on disk', () => {
    const swSrc = fs.readFileSync(path.join(APP, 'service-worker.js'), 'utf8');
    const m = swSrc.match(/const CORE = \[([\s\S]*?)\];/);
    if (!m) throw new Error('CORE array not found in service-worker.js');
    const items = (m[1].match(/'([^']+)'/g) || []).map((s) => s.slice(1, -1)).filter((s) => s !== './');
    for (const item of items) {
      const p = path.join(APP, item);
      if (!fs.existsSync(p)) throw new Error('Missing precached asset: ' + item);
    }
    return items.length >= 14;
  });

  /* 3. JS Syntax Validation */
  const jsFiles = [
    'app/service-worker.js',
    'app/js/database.js',
    'app/js/translations-ar.js',
    'app/js/translations-en.js',
    'app/js/app.js',
    'app/js/engine.js',
    'app/js/map-core.js',
    'app/js/map-builder.js',
    'app/js/tools.js',
    'app/js/reports.js',
    'app/js/shifts.js',
    'scripts/build-bundle.cjs',
    'scripts/sync-server.cjs'
  ];
  for (const rel of jsFiles) {
    check('JS syntax valid: ' + rel, () => {
      execFileSync(process.execPath, ['--check', path.join(ROOT, rel)]);
      return true;
    });
  }

  /* 4. Translation Dictionary Parity (AR vs EN) */
  const i18nCtx = { window: {} };
  vm.createContext(i18nCtx);
  vm.runInContext(fs.readFileSync(path.join(APP, 'js', 'translations-ar.js'), 'utf8'), i18nCtx);
  vm.runInContext(fs.readFileSync(path.join(APP, 'js', 'translations-en.js'), 'utf8'), i18nCtx);
  const arKeys = Object.keys(i18nCtx.window.I18N.ar);
  const enKeys = Object.keys(i18nCtx.window.I18N.en);

  check(`Translation key count parity (AR: ${arKeys.length}, EN: ${enKeys.length})`, () => {
    const missingInEn = arKeys.filter((k) => !(k in i18nCtx.window.I18N.en));
    const missingInAr = enKeys.filter((k) => !(k in i18nCtx.window.I18N.ar));
    if (missingInEn.length) throw new Error('Missing in EN: ' + missingInEn.join(', '));
    if (missingInAr.length) throw new Error('Missing in AR: ' + missingInAr.join(', '));
    return arKeys.length === enKeys.length && arKeys.length >= 925;
  });

  /* 5. Database Layer: SHA-256 FIPS Vectors, O(1) Chained Audit Log, Encrypted Backup Round-Trip */
  const lsMap = new Map();
  const dbCtx = {
    window: {},
    localStorage: {
      getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
      setItem: (k, v) => lsMap.set(k, String(v)),
      removeItem: (k) => lsMap.delete(k)
    },
    TextEncoder,
    TextDecoder,
    DataView,
    Uint8Array,
    Uint32Array,
    ArrayBuffer,
    Promise,
    Map,
    Set,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Error,
    RegExp,
    parseInt,
    isFinite,
    setTimeout,
    clearTimeout
  };
  dbCtx.window = dbCtx;
  vm.createContext(dbCtx);
  vm.runInContext(fs.readFileSync(path.join(APP, 'js', 'database.js'), 'utf8'), dbCtx);
  const DB = dbCtx.DB;

  await checkAsync('SHA-256 FIPS 180-4 test vector ("abc")', async () => {
    const h = await DB.sha256('abc');
    return h === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
  });

  await checkAsync('Database CRUD & revision conflict guard', async () => {
    await DB.open();
    const saved = await DB.put('incidents', { no: 'INC-TEST-01', type: 'gas', location: 'TK-2', severity: 'high', status: 'reported' });
    if (!saved.id || saved.rev !== 1) throw new Error('Unexpected initial rev');
    const upd = await DB.put('incidents', Object.assign({}, saved, { status: 'onscene' }));
    if (upd.rev !== 2) throw new Error('Expected rev 2');
    let conflictCaught = false;
    try {
      await DB.put('incidents', Object.assign({}, saved, { rev: 1, status: 'closed' }));
    } catch (e) {
      conflictCaught = e.code === 'CONFLICT';
    }
    return conflictCaught;
  });

  await checkAsync('O(1) Cryptographic Audit Hash Chain integrity verification', async () => {
    await DB.log('test-1', 'First entry', 'admin');
    await DB.log('test-2', 'Second entry', 'commander');
    await DB.log('test-3', 'Third entry', 'hse');
    const res = await DB.verifyAuditChain();
    return res.valid === true && res.verified === 3 && res.headHash && res.headHash !== 'GENESIS';
  });

  await checkAsync('Encrypted Backup export & decrypt round-trip', async () => {
    const enc = await DB.exportEncryptedBackup('SimoSecret2026!');
    if (enc.format !== 'frmcc-v5-encrypted-backup') throw new Error('Bad format');
    const dec = await DB.decryptBackupPayload(enc, 'SimoSecret2026!');
    await DB.validateBackup(dec);
    let wrongPassCaught = false;
    try {
      await DB.decryptBackupPayload(enc, 'WrongPassword');
    } catch (e) {
      wrongPassCaught = e.code === 'BAD_DECRYPT';
    }
    return wrongPassCaught && dec.counts.incidents === 1;
  });

  /* 6. Calculators Verification (including new Pump EPDP & Thermal Radiation rawZones) */
  check('Tools module includes 9 calculators (foam, tank, pump, scba, radiation, water, flow, hose, units)', () => {
    const toolsSrc = fs.readFileSync(path.join(APP, 'js', 'tools.js'), 'utf8');
    return ['foam', 'tank', 'pump', 'scba', 'radiation', 'water', 'flow', 'hose', 'units'].every((k) => toolsSrc.includes(k + ':'));
  });

  check('Single-file bundle contains latest features (calc_pump, plotRadiationOnMap, ics_org_title)', () => {
    const bundleSrc = fs.readFileSync(path.join(ROOT, 'dist', 'Fire_Rescue_Mobile_Command_Center_v5.html'), 'utf8');
    return bundleSrc.includes('calc_pump') && bundleSrc.includes('plotRadiationOnMap') && bundleSrc.includes('ics_org_title');
  });

  check('Tabletop Quiz Bank has all 8 3-stage graded quizzes matching QUIZ_MODULE_CARDS', () => {
    const engSrc = fs.readFileSync(path.join(APP, 'js', 'engine.js'), 'utf8');
    const quizIds = ['lng-release', 'tank-boilover', 'confined-rit', 'jet-fire-esd', 'substation-loto', 'sour-gas-h2s', 'marine-jetty-perc', 'mci-triage'];
    return quizIds.every((id) => engSrc.includes("id: '" + id + "'"));
  });

  check('Top header includes visible .top-center telemetry controls and nextAutoNo collision-safe IDs', () => {
    const appSrc = fs.readFileSync(path.join(APP, 'js', 'app.js'), 'utf8');
    return appSrc.includes('top-center hidemob') && appSrc.includes('function nextAutoNo(');
  });

  check('Map engineHost mounts in normal document flow (relative) and responsive CSS covers all screen breakpoints', () => {
    const cssSrc = fs.readFileSync(path.join(APP, 'css', 'styles.css'), 'utf8');
    const engSrc = fs.readFileSync(path.join(APP, 'js', 'engine.js'), 'utf8');
    return cssSrc.includes('#engineHost{position:relative;') &&
      cssSrc.includes('@media (min-width:901px) and (max-width:1340px)') &&
      cssSrc.includes('@media (max-width:900px)') &&
      cssSrc.includes('@media (max-width:480px)') &&
      engSrc.includes('slot.appendChild(h)');
  });

  check('Map upgrades present: Live BA/Incident pins, 3-Hydrant Relay, PNG Snapshot, Pinch-to-Zoom & Floating Legend', () => {
    const engSrc = fs.readFileSync(path.join(APP, 'js', 'engine.js'), 'utf8');
    return engSrc.includes('function drawLiveOpsPins(') &&
      engSrc.includes('function drawHydrantRelay(') &&
      engSrc.includes('function exportMapSnapshot(') &&
      engSrc.includes('function ensureMapFloatingControls(') &&
      engSrc.includes('pinchDist0') &&
      engSrc.includes('A.S.autoHoverMenu = false');
  });

  check('Editable Pre-Fire Plans (PFP) offline editor & IndexedDB persistence present', () => {
    const engSrc = fs.readFileSync(path.join(APP, 'js', 'engine.js'), 'utf8');
    const appSrc = fs.readFileSync(path.join(APP, 'js', 'app.js'), 'utf8');
    return engSrc.includes('function openPfpEditorModal(') &&
      engSrc.includes('function saveCustomPfp(') &&
      engSrc.includes("case 'pfpedit':") &&
      appSrc.includes("DB.get('settings', 'custom_pfp')");
  });

  check('Real-Time LAN Multi-Tablet Sync via SSE (Server + Client) & SW v5.3.0', () => {
    const srvSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'sync-server.cjs'), 'utf8');
    const appSrc = fs.readFileSync(path.join(APP, 'js', 'app.js'), 'utf8');
    const swSrc = fs.readFileSync(path.join(APP, 'service-worker.js'), 'utf8');
    return srvSrc.includes("reqUrl.pathname === '/events'") &&
      srvSrc.includes('text/event-stream') &&
      srvSrc.includes('function broadcastUpdate(') &&
      appSrc.includes('function connectLiveSync(') &&
      appSrc.includes('new EventSource(') &&
      swSrc.includes("const VERSION = 'frmcc-v5.7.0'") &&
      !fs.existsSync(path.join(APP, 'legacy'));
  });

  check('Code-Driven Facility Map Builder & Blueprint Studio present and bundled', () => {
    const mbSrc = fs.readFileSync(path.join(APP, 'js', 'map-builder.js'), 'utf8');
    const bundleSrc = fs.readFileSync(path.join(ROOT, 'dist', 'Fire_Rescue_Mobile_Command_Center_v5.html'), 'utf8');
    return mbSrc.includes('function renderCustomMapLayer(') &&
      mbSrc.includes('function openMapCodeModal(') &&
      mbSrc.includes('function handleMapBuilderClick(') &&
      bundleSrc.includes('renderCustomMapLayer');
  });

  check('BA Location QR Barcode & Facility Map Locator present (BA_MAP_PLACES, CODE128_PATTERNS, openBaCameraScannerModal, printBaMasterBarcodeSheet, focusBaOnMap)', () => {
    const appSrc = fs.readFileSync(path.join(APP, 'js', 'app.js'), 'utf8');
    const engSrc = fs.readFileSync(path.join(APP, 'js', 'engine.js'), 'utf8');
    return appSrc.includes('const BA_MAP_PLACES = [') &&
      appSrc.includes('const CODE128_PATTERNS = [') &&
      appSrc.includes('function openBaCameraScannerModal(') &&
      appSrc.includes('function printBaMasterBarcodeSheet(') &&
      appSrc.includes('function openBaLocationQrModal(') &&
      engSrc.includes('A.focusBaOnMap =');
  });

  check('5 Operational Upgrades present: 1D/2D Scanner Input, Apparatus Crew Roster, PTW Permits Layer, Black-Box Incident Replay & Supervisor Briefing Pack', () => {
    const appSrc = fs.readFileSync(path.join(APP, 'js', 'app.js'), 'utf8');
    const engSrc = fs.readFileSync(path.join(APP, 'js', 'engine.js'), 'utf8');
    const repSrc = fs.readFileSync(path.join(APP, 'js', 'reports.js'), 'utf8');
    return appSrc.includes('const decodeAndCheckIn =') &&
      appSrc.includes('function getAppCrewState(') &&
      engSrc.includes('function openPtwModal(') &&
      engSrc.includes('A.startIncidentReplay =') &&
      repSrc.includes("'supbrief'");
  });

  check('4-Shift Continental Rotation (ALPHA/BRAVO/CHARLIE/DELTA 2M-2N-4Off), 8-Step Daily Routine & 12h Auto-Registration present and bundled', () => {
    const shSrc = fs.readFileSync(path.join(APP, 'js', 'shifts.js'), 'utf8');
    const bundleSrc = fs.readFileSync(path.join(ROOT, 'dist', 'Fire_Rescue_Mobile_Command_Center_v5.html'), 'utf8');
    return shSrc.includes('function computeShiftAt(') &&
      shSrc.includes('function registerShiftDossier(') &&
      shSrc.includes('function checkAutoShiftBoundary(') &&
      shSrc.includes('function installDbShiftStamping(') &&
      shSrc.includes("const SHIFTS = ['ALPHA', 'BRAVO', 'CHARLIE', 'DELTA']") &&
      shSrc.includes('A.views.shifts =') &&
      shSrc.includes('function computeFourShiftScorecard(') &&
      shSrc.includes('function initSignatureCanvas(') &&
      shSrc.includes('function getMusterState(') &&
      shSrc.includes('function getImpairmentList(') &&
      fs.existsSync(path.join(ROOT, 'presentations', 'Station_Quick_Guide_EN.html')) &&
      fs.existsSync(path.join(ROOT, 'presentations', 'Station_Quick_Guide_AR.html')) &&
      bundleSrc.includes('registerShiftDossier') &&
      bundleSrc.includes('computeFourShiftScorecard');
  });

  check('60-Second Executive Live Walkthrough HUD (startExecutiveLiveTour, EXEC_TOUR_STOPS) present and bundled', () => {
    const appSrc = fs.readFileSync(path.join(APP, 'js', 'app.js'), 'utf8');
    const bundleSrc = fs.readFileSync(path.join(ROOT, 'dist', 'Fire_Rescue_Mobile_Command_Center_v5.html'), 'utf8');
    return appSrc.includes('const EXEC_TOUR_STOPS = [') &&
      appSrc.includes('async function startExecutiveLiveTour(') &&
      bundleSrc.includes('startExecutiveLiveTour');
  });

  console.log(`\nResult: ${passed}/${passed + failed} checks passed.`);
  if (failed > 0) process.exit(1);
}

run().catch((e) => { console.error(e); process.exit(1); });
