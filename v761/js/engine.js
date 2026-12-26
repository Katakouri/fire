

(function () {
  'use strict';
  const A = window.APP, { $, $$, esc, t } = A;
  let frame = null, ready = false, readyCbs = [], slot = null, lastTapEl = null;
  const LAYERS = ['tanks', 'trains', 'flares', 'bldgs', 'roads', 'fire', 'det', 'emg', 'haz', 'dist', 'legend'];
  const layerState = { tanks: true, trains: true, flares: true, bldgs: true, roads: true, fire: true, det: true, emg: true, haz: false, dist: false, legend: true };
  const LAYER_PRESETS = {
    incident: { tanks: true, trains: true, flares: true, bldgs: true, roads: true, fire: true, det: true, emg: true, haz: true, dist: true, legend: true },
    ba: { tanks: true, trains: true, flares: true, bldgs: true, roads: true, fire: true, det: false, emg: true, haz: true, dist: true, legend: true },
    preplan: { tanks: true, trains: true, flares: true, bldgs: true, roads: true, fire: true, det: false, emg: false, haz: true, dist: true, legend: true },
    minimal: { tanks: true, trains: false, flares: false, bldgs: true, roads: true, fire: true, det: false, emg: false, haz: false, dist: false, legend: false }
  };
  let assetCatalog = [];

  const doc=()=>null,v4=()=>null,whenReady=()=>{},place=()=>{};

  A.getMapSvgDoc=()=>$('#aerialMap')?.contentDocument;
  A.onMapReady = whenReady;
  A.openUnitPfpByName = name => openPfpEditorModal(name,'','');

  function boxOf(g) {
    try {
      const b = g.getBBox();
      if (b && (b.width > 0 || b.height > 0 || b.x > 0 || b.y > 0)) {
        return { cx: Math.round(b.x + b.width / 2), cy: Math.round(b.y + b.height / 2), w: Math.round(b.width), h: Math.round(b.height) };
      }
    } catch (e) { /* fallback below */ }
    const c = g.querySelector('circle[cx][cy]');
    if (c) {
      const r = Number(c.getAttribute('r')) || 12;
      return { cx: Math.round(Number(c.getAttribute('cx'))), cy: Math.round(Number(c.getAttribute('cy'))), w: r * 2, h: r * 2 };
    }
    const rc = g.querySelector('rect[x][y]');
    if (rc) {
      const w = Number(rc.getAttribute('width')) || 40, h = Number(rc.getAttribute('height')) || 30;
      return { cx: Math.round(Number(rc.getAttribute('x')) + w / 2), cy: Math.round(Number(rc.getAttribute('y')) + h / 2), w: Math.round(w), h: Math.round(h) };
    }
    const tx = g.querySelector('text[x][y]');
    if (tx) return { cx: Math.round(Number(tx.getAttribute('x'))), cy: Math.round(Number(tx.getAttribute('y'))), w: 32, h: 20 };
    return { cx: 500, cy: 350, w: 32, h: 32 };
  }

  function buildCatalog(d) {
    const svg = d.getElementById('m'); if (!svg) return;
    const seen = new Set();
    assetCatalog = [];
    svg.querySelectorAll('g[data-n]').forEach((g) => {
      const name = (g.getAttribute('data-n') || '').trim();
      if (!name || seen.has(name)) return;
      seen.add(name);
      const { cx, cy, w, h } = boxOf(g);
      const grid = 'ABCDEFGHIJ'[Math.max(0, Math.min(9, Math.floor((cx - 60) / 88)))] + (Math.max(0, Math.min(7, Math.floor((cy - 50) / 75))) + 1);
      assetCatalog.push({ name, cx, cy, w, h, grid, isBlk: g.classList.contains('blk'), el: g });
    });
    assetCatalog.sort((a, b) => (Number(b.isBlk) - Number(a.isBlk)) || a.name.localeCompare(b.name));
  }
  function populateJumpList() {
    const dl = $('#mapJumpList');
    if (!dl || !assetCatalog.length) return;
    dl.innerHTML = assetCatalog.map((a) => '<option value="' + esc(a.name) + '">' + esc(a.grid) + '</option>').join('');
  }

  function syncLook() {
    const d = doc(); if (!d || !ready) return;
    d.documentElement.dataset.theme = A.prefs.theme === 'dark' ? 'dark' : 'light';
    const wantRtl = A.prefs.lang === 'ar';
    if ((d.body.dir === 'rtl') !== wantRtl) { const b = d.getElementById('lang'); if (b) b.click(); }
    d.documentElement.dir = wantRtl ? 'rtl' : 'ltr';
    buildCatalog(d);
    populateJumpList();
    if (lastTapPt && $('#v5MapPopup') && !$('#v5MapPopup').hidden) {
      openMapPopup(lastTapPt, null, null, lastTapName, lastPopupMsg);
    }
  }
  A.hooks.push((ev) => { if (ev === 'look') setTimeout(syncLook, 60); });

  function tab(d, view) { const b = d.getElementById('tab-' + view); if (b) b.click(); }
  function goto(target) {
    whenReady(() => {
      const d = doc(); syncLook();
      const isCleanMap = target === 'map';
      const embeddedSearch=d.getElementById('v6-search');
      if(embeddedSearch)embeddedSearch.style.setProperty('display',isCleanMap&&document.getElementById('mpFinder')?'none':'','important');
      d.body.classList.toggle('v5-clean-map', isCleanMap);
      if (isCleanMap) {
        d.body.classList.add('v5-clean-map'); tab(d, 'map');
    tagPlaceLayers(d);
        syncLayerButtons(d);
        return;
      }
      let el = d.getElementById(target) || (target === 'drill' ? d.querySelector('.drill') : null);
      if (!el) { tab(d, target); return; }
      const v = el.closest('.app-view'); if (v) tab(d, v.id.replace('view-', ''));
      const det = el.tagName === 'DETAILS' ? el : el.closest('details'); if (det) det.open = true;
      setTimeout(() => el.scrollIntoView({ block: 'start' }), 120);
    });
  }

  function tagPlaceLayers(d) {
    const svg = d && d.getElementById('m');
    if (!svg) return;
    Array.from(svg.children).forEach((el) => {
      if (el.hasAttribute('data-l') || el.id || el.tagName === 'defs') return;
      const yAttr = Number(el.getAttribute('y') || el.getAttribute('y1') || el.getAttribute('cy') || 0);
      const dAttr = el.getAttribute('d') || '';
      if (yAttr >= 670 || /^M920 702/.test(dAttr)) {
        el.setAttribute('data-l', 'legend');
        return;
      }
      if (el.tagName === 'g' && el.hasAttribute('data-n')) {
        const n = el.getAttribute('data-n') || '';
        if (/LNG storage|TK-\d|Water tank|Fire water tank/i.test(n)) el.setAttribute('data-l', 'tanks');
        else if (/FLARE|KO DRUM|SLUG CATCHERS|CO2 PLANT|BOG-|WASTE MGMT|SHUTDOWN|LAND FARM|FUTURE EXPANSION|SS-6|SS-7|LCS-2|LCS-3|XK-6|XK-7|SIH-68|U-130/i.test(n)) el.setAttribute('data-l', 'flares');
        else if (/^MEGA TRAIN|^TRAIN \d|^U-[1-5][01]\d$|^SS-1\d$|^SS-20$|^SIH-2\d$|^XK-3\d$/i.test(n)) el.setAttribute('data-l', 'trains');
        else el.setAttribute('data-l', 'bldgs');
        return;
      }
      const fill = el.getAttribute('fill') || '';
      const stroke = el.getAttribute('stroke') || '';
      const style = el.getAttribute('style') || '';
      if (Number(el.getAttribute('x')) === 722 && Number(el.getAttribute('y')) === 305) {
        el.setAttribute('data-l', 'flares');
      } else if (stroke === '#2e7d4f' || fill === '#2e7d4f') {
        el.setAttribute('data-l', 'trains');
      } else if (fill === '#1e293b' || fill === '#17253b' || stroke === '#f59e0b' || stroke === '#38bdf8' || style.includes('paint-order:stroke')) {
        if (el.tagName !== 'text') el.setAttribute('data-l', 'roads');
      }
    });
  }

  function setLayerVisible(d, k, on) {
    d = d || doc();
    layerState[k] = !!on;
    if (d) {
      const b = d.querySelector('#tg button[data-l="' + k + '"]');
      if (b) b.setAttribute('aria-pressed', String(!!on));
      d.querySelectorAll('svg [data-l="' + k + '"]').forEach((g) => { g.style.display = on ? '' : 'none'; });
    }
    document.querySelectorAll('[data-v4l="' + k + '"]').forEach((v5b) => v5b.setAttribute('aria-pressed', String(!!on)));
    syncLayerPresetButtons();
  }

  function syncLayerButtons(d) {
    d = d || doc(); if (!d) return;
    LAYERS.forEach((k) => {
      const b = d.querySelector('#tg button[data-l="' + k + '"]');
      if (b) layerState[k] = b.getAttribute('aria-pressed') === 'true';
      document.querySelectorAll('[data-v4l="' + k + '"]').forEach((v5b) => v5b.setAttribute('aria-pressed', String(!!layerState[k])));
    });
    syncLayerPresetButtons();
  }
  function activeLayerPreset() {
    return Object.keys(LAYER_PRESETS).find((name) => LAYERS.every((k) => !!layerState[k] === LAYER_PRESETS[name][k])) || '';
  }
  function syncLayerPresetButtons() {mapCount();
    const active = activeLayerPreset();
    document.querySelectorAll('[data-layer-preset]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layerPreset === active)));
  }
  function applyLayerPreset(name) {
    const preset = LAYER_PRESETS[name], d = doc();
    if (!preset) return;
    LAYERS.forEach((k) => setLayerVisible(d, k, !!preset[k]));
  }
  function layerPresetControls() {
    const active = activeLayerPreset();
    return '<div class="cad-presets" role="group" aria-label="' + esc(t('map_preset_group')) + '" style="display:flex;flex-wrap:wrap;gap:5px;align-items:center">' +
      '<span class="cad-preset-label">' + esc(t('map_preset_group')) + '</span>' +
      Object.keys(LAYER_PRESETS).map((name) => '<button type="button" class="btn sm cad-preset" data-layer-preset="' + name + '" aria-pressed="' + (active === name) + '" title="' + esc(t('map_preset_' + name + '_hint')) + '">' + esc(t('map_preset_' + name)) + '</button>').join('') +
      '<span style="width:1px;height:20px;background:var(--line-hi);margin:0 4px"></span>' +
      LAYERS.map((k) => '<button type="button" class="chip2 cad-ly" data-v4l="' + k + '" aria-pressed="' + (layerState[k] !== false) + '">' + esc(t('ly_' + k)) + '</button>').join('') +
      '</div>';
  }

  /* ---------------- Weather / Wind Rose State & Control ---------------- */
  A.S.wx = A.S.wx || { dir: 315, spd: 18, temp: 34, stab: 'D' };
  const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  function degToCard(deg) { return CARDINALS[Math.round((((deg % 360) + 360) % 360) / 45) % 8]; }
  A.wxText = () => {
    const w = weatherState().wx || { dir: 315, spd: 18, temp: 34, stab: 'D' };
    const c = degToCard(w.dir);
    return A.prefs.lang === 'ar'
      ? ('رياح افتراضية أو يدوية · ' + c + ' ' + w.dir + '° · ' + w.spd + ' عقدة · ' + w.temp + '°م · ' + w.stab)
      : ('Preset / manual wind · ' + c + ' ' + w.dir + '° · ' + w.spd + ' kt · ' + w.temp + '°C · Stab ' + w.stab);
  };
  function drawWindOnMap() {
    const d = doc(); if (!d || !ready) return;
    const svg = d.getElementById('m'); if (!svg) return;
    const w = weatherState().wx || { dir: 315, spd: 18, temp: 34, stab: 'D' };
    const downDeg = (w.dir + 180) % 360;
    let wg = d.getElementById('v5WindRose');
    if (!wg) {
      wg = d.createElementNS('http://www.w3.org/2000/svg', 'g');
      wg.id = 'v5WindRose';
      svg.appendChild(wg);
    }
    wg.innerHTML =
      '<g transform="translate(963,115)" style="cursor:pointer" data-v5wx="1">' +
        '<circle cx="0" cy="0" r="24" fill="#0b1626" fill-opacity="0.88" stroke="#3898ec" stroke-width="1.5"/>' +
        '<text x="0" y="-15" font-size="6.5" fill="#94a3b8" text-anchor="middle" font-weight="700">N</text>' +
        '<g transform="rotate(' + downDeg + ')">' +
          '<line x1="0" y1="12" x2="0" y2="-11" stroke="#f97316" stroke-width="2.5"/>' +
          '<polygon points="0,-15 -4.5,-6 4.5,-6" fill="#f97316"/>' +
        '</g>' +
        '<text x="0" y="34" font-size="7.5" fill="#e2e8f0" text-anchor="middle" font-weight="700">' + degToCard(w.dir) + ' ' + w.dir + '° · ' + w.spd + 'kt</text>' +
      '</g>';
    /* Sync V4 internal wind inputs (#wdeg in degrees, #wsp in km/h) and trigger V4 setWind() */
    const wd = d.getElementById('wdeg'), ws = d.getElementById('wsp');
    if(w.spd===0&&v4())v4().WIND.sp=0;
    if (wd) { wd.value = String(w.dir); wd.dispatchEvent(new Event('input', { bubbles: true })); }
    if (ws) { ws.value = String(Math.round(w.spd * 1.852)); ws.dispatchEvent(new Event('input', { bubbles: true })); }
    setTimeout(syncAllMapHud, 30);
  }
  const PLANT_ROADS = [
    { label: 'Street 02 @ Avenue 50 (Fire Station North Spine · G6)', x: 600, y: 520 },
    { label: 'Street 02 @ Avenue 30 (Central Spine · Trains/Tanks · G4)', x: 600, y: 345 },
    { label: 'Street 02 @ Avenue 21 (TK-2 / TK-3 West Access · G3)', x: 600, y: 295 },
    { label: 'Street 02 @ Avenue 11 (TK-1 / TK-2 West Access · G2)', x: 600, y: 185 },
    { label: 'Avenue 60 @ Street 02 (Fire Station Exit · G7)', x: 600, y: 600 },
    { label: 'Avenue 50 @ Train 5 South (D6)', x: 350, y: 520 },
    { label: 'Avenue 40 @ Train 4 / 5 Corridor (D5)', x: 350, y: 435 },
    { label: 'Avenue 30 @ Train 3 / 4 Corridor (D4)', x: 350, y: 345 },
    { label: 'Avenue 20 @ Train 2 / 3 Corridor (D3)', x: 350, y: 255 },
    { label: 'Avenue 10 @ Train 1 / 2 Corridor (D2)', x: 350, y: 165 },
    { label: 'Avenue 01 North Perimeter Road (D1)', x: 350, y: 75 },
    { label: 'Avenue 11 @ TK-1 / TK-2 Tank Farm (H2)', x: 720, y: 185 },
    { label: 'Avenue 21 @ TK-2 / TK-3 Tank Farm (H3)', x: 720, y: 295 },
    { label: 'Avenue 31 @ TK-3 / TK-4 Tank Farm (H5)', x: 720, y: 405 },
    { label: 'Street 03 @ Avenue 21 (East Spine · CO2/Flare · I3)', x: 830, y: 295 },
    { label: 'Street 03 @ Avenue 50 (East Spine · Shutdown/Gate 5 · I6)', x: 830, y: 520 },
    { label: 'Street 01 @ Avenue 30 (West Perimeter · A4)', x: 80, y: 345 },
    { label: 'Street 04 @ Gate 3 East Access (J4)', x: 925, y: 345 }
  ];
  function toggleRoadAt(x, y) {
    const d = doc(), V = v4(), w = frame && frame.contentWindow;
    if (!d || !V || !V.NODE || !V.near) return null;
    const n = V.NODE[V.near(x, y)];
    if (!n) return null;
    const roadName = V.hroad(n) || 'Plant Road';
    const grid = V.gr(n[0], n[1]);
    const idx = V.PINS.close.findIndex((a) => Math.hypot(a[0] - n[0], a[1] - n[1]) < 16);
    let closedNow = false;
    if (idx >= 0) {
      V.PINS.close.splice(idx, 1);
      V.pinChanged('Road point reopened: ' + roadName + ' ' + grid);
      simLog('🟢 Road Reopened: ' + roadName + ' (' + grid + ')');
      A.toast('🟢 ' + roadName + ' (' + grid + ') — ' + t('mpop_road_st_open'), 'ok');
    } else {
      V.PINS.close.push([n[0], n[1]]);
      V.pinChanged('Road point CLOSED: ' + roadName + ' ' + grid);
      simLog('🚧 Road CLOSED: ' + roadName + ' (' + grid + ')');
      A.toast('🚧 ' + roadName + ' (' + grid + ') — ' + t('mpop_road_st_closed'), 'warn');
      closedNow = true;
    }
    drawClosedRoadsOverlay();
    /* If a point-to-point fire engine route (#rtl) is currently displayed, recalculate it around the closed road */
    const rtl = d.getElementById('rtl');
    if (!v4()?.active && rtl && rtl.innerHTML.includes('<path') && lastTapPt && typeof w.openPop === 'function' && typeof w.routeTo === 'function') {
      w.openPop(lastTapPt.x, lastTapPt.y);
      w.routeTo();
    }
    recalcDispatchedUnits();
    setTimeout(syncAllMapHud, 30);
    return { closedNow, roadName, grid, nx: n[0], ny: n[1] };
  }
  function drawClosedRoadsOverlay() {
    const d = doc(), V = v4();
    if (!d || !V || !V.PINS) return;
    const svg = d.getElementById('m'); if (!svg) return;
    let g = d.getElementById('v5ClosedRoadsLayer');
    if (!g) {
      g = d.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.id = 'v5ClosedRoadsLayer';
      svg.appendChild(g);
    }
    const list = V.PINS.close || [];
    g.innerHTML = list.map((p, idx) => {
      const rName = V.hroad(p) || 'Road';
      return '<g data-v5reopen="' + idx + '" style="cursor:pointer" transform="translate(' + p[0] + ',' + p[1] + ')">' +
        '<circle cx="0" cy="0" r="14" fill="rgba(239,68,68,0.28)" stroke="#ef4444" stroke-width="2" stroke-dasharray="3 2"/>' +
        '<rect x="-46" y="-24" width="92" height="14" rx="4" fill="#7f1d1d" stroke="#ef4444" stroke-width="1.3"/>' +
        '<text x="0" y="-15" font-size="6.8" fill="#fecaca" font-weight="800" text-anchor="middle">⛔ CLOSED: ' + esc(rName) + '</text>' +
      '</g>';
    }).join('');
  }
  function syncClosedRoadsUI() {
    drawClosedRoadsOverlay();
    const box = $('#cadClosedRoads'); if (!box) return;
    const d = doc(); if (!d) return;
    const chips = Array.from(d.querySelectorAll('#pl .chip[data-t="close"]'));
    if (!chips.length) {
      box.innerHTML = '<span class="muted sm">' + esc(t('road_none')) + '</span>';
      return;
    }
    box.innerHTML = '<span class="muted sm">' + esc(t('road_closed_list')) + '</span> ' +
      chips.map((c) => '<button type="button" class="bd bd-crit" style="cursor:pointer;border:1px solid #ef4444" data-act="reopenroad" data-idx="' + esc(c.dataset.i) + '">' + esc(c.textContent) + '</button>').join(' ') +
      ' <button type="button" class="btn sm" data-act="clearroads">' + esc(t('road_clear_all')) + '</button>';
  }

  /* ---------------- Upgrade 1: Out-of-Service Hydrant Selector & Failover ---------------- */
  function populateHydrantSelect() {
    const sel = $('#cadHydrantSelect'); if (!sel) return;
    const V = v4(); if (!V || !V.HY) return;
    const cur = V.HO || new Set();
    sel.innerHTML = '<option value="">' + esc(t('hyd_pick')) + '</option>' +
      V.HY.map((h) => {
        const id = h[2], isOut = cur.has(id);
        return '<option value="' + id + '">' + (isOut ? '✅ Restore ' : '🚫 Disable ') + 'FH-' + String(id).padStart(2, '0') + ' — ' + esc(V.hloc(h)) + '</option>';
      }).join('');
  }
  function toggleHydrantOos(idNum) {
    const V = v4(); if (!V || !V.HY) return;
    const id = Number(idNum); if (!id) return;
    if (V.HO.has(id)) V.HO.delete(id);
    else V.HO.add(id);
    V.pinChanged('Hydrant FH-' + id + (V.HO.has(id) ? ' OUT OF SERVICE' : ' back in service'));
    simLog((V.HO.has(id) ? '🚫 FH-' + id + ' marked OUT OF SERVICE' : '✅ FH-' + id + ' restored to service'));
    setTimeout(syncAllMapHud, 30);
  }
  function toggleHydrantNear(x, y) {
    const V = v4(); if (!V || !V.HY || !V.HY.length) return;
    const nearest = V.HY.reduce((best, h) => Math.hypot(h[0] - x, h[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? h : best, V.HY[0]);
    if (Math.hypot(nearest[0] - x, nearest[1] - y) > 32) {
      A.toast(t('hyd_hint'), 'info');
      return;
    }
    toggleHydrantOos(nearest[2]);
  }
  function syncImpairedHydrantsUI() {
    populateHydrantSelect();
    const box = $('#cadImpairedHydrants'); if (!box) return;
    const V = v4(); if (!V || !V.HO) return;
    const ids = Array.from(V.HO);
    if (!ids.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<span class="muted sm">' + esc(t('hyd_closed_list')) + '</span> ' +
      ids.map((id) => '<button type="button" class="bd bd-warn" style="cursor:pointer;border:1px solid #f59e0b" data-act="restorehyd" data-id="' + id + '">🚫 FH-' + id + ' ✕</button>').join(' ') +
      ' <button type="button" class="btn sm" data-act="clearhydrants">' + esc(t('hyd_clear_all')) + '</button>';
  }

  /* ---------------- Upgrade 2: Multi-Unit Apparatus Dispatch & Live ETA Tracker ---------------- */
  const UNITS_CATALOG = [
    { id: 'e1', code: 'E-1', icon: '🚒', color: '#ef4444', x: 579, y: 609, speed: 8.3, labelKey: 'disp_u_e1' },
    { id: 'ft2', code: 'FT-2', icon: '🧯', color: '#f97316', x: 579, y: 609, speed: 7.4, labelKey: 'disp_u_ft2' },
    { id: 'l1', code: 'L-1', icon: '🪜', color: '#eab308', x: 579, y: 609, speed: 6.8, labelKey: 'disp_u_l1' },
    { id: 'amb1', code: 'AMB-1', icon: '🚑', color: '#38bdf8', x: 896, y: 128, speed: 9.0, labelKey: 'disp_u_amb1' },
    { id: 'hm1', code: 'HM-1', icon: '☣️', color: '#a855f7', x: 250, y: 75, speed: 7.8, labelKey: 'disp_u_hm1' }
  ];
  A.S.dispatchedUnits = A.S.dispatchedUnits || [];
  function getTargetPt() {
    if (lastTapPt) return lastTapPt;
    const V = v4();
    if (V && V.LC && V.LC.s) return { x: V.LC.s.x, y: V.LC.s.y };
    return { x: 664, y: 240 };
  }
  // V6.12 — one shared staging decision per exercise, independent of map clicks.
  const fl=(ar,en)=>A.prefs.lang==='ar'?ar:en;
  const command612=()=>['admin','commander','chief'].includes(A.prefs.role);
  const text612=k=>({
    pending:fl('بانتظار الاعتماد','Pending approval'),review:fl('متوقف للمراجعة','Held for review'),
    blocked:fl('لا يوجد مسار متاح','No available route'),arrived:fl('وصلت','Arrived'),
    moving:fl('في الطريق','En route'),standby:fl('احتياط','Standby'),returning:fl('عودة','Returning')
  })[k]||k;
  let fleet612=null, last612=0,paint612='',save612=0;
  const base612=u=>[u.x,u.y];
  function event612(f,what){
    f.events.unshift({at:Date.now(),what,points:f.units.map(r=>[r.code,...r.pos]),stage:f.stage,wind:f.wind});
    f.events.length=Math.min(80,f.events.length);simLog(what);
  }
  function unit612(u){return {unitId:u.id,code:u.code,pos:base612(u),state:'pending',grid:'—',path:[]}}
  function model612(V){
    if(!V?.active||!V.LC?.s)return null;
    const c=V.LC,s=c.s;
    const id=[s.k,s.x,s.y,s.r].join('|');
    const wind=V.WIND.deg+'° · '+V.WIND.sp+' km/h';
    return {id,wind,key:JSON.stringify([id,wind,V.PINS.close,c.stages]),choices:V.WIND.sp>0?c.stages||[]:[]};
  }
  function update612(){
    if(!ready||restoringMapState||!v4()||frameKey610!==mapKey610())return;
    const V=v4(),m=model612(V),scope=mapKey610();
    if(!m){fleet612=null;A.S.dispatchedUnits=[];return}
    let f=fleet612;
    if(!f||f.scope!==scope||f.id!==m.id){
      f=fleet612={...m,scope,stage:m.choices[0]||null,approved:false,units:UNITS_CATALOG.map(unit612),events:[]};
      if(!f.stage)f.units.forEach(r=>r.state='blocked');
      event612(f,fl('بلاغ جديد · انتظار قرار القائد','New incident · awaiting command'));
    }else if(f.key!==m.key){
      const wind=f.wind!==m.wind;
      Object.assign(f,m,{stage:m.choices[0]||null,approved:false,review:true});
      for(const r of f.units){r.path=[];r.state=f.stage?'review':'blocked';r.grid='—'}
      event612(f,wind?fl('تغيّر الريح · توقف للمراجعة','Wind changed · review required'):fl('تغيّرت الطرق أو نقطة التجمع','Roads or staging changed'));
    }
    A.S.dispatchedUnits=f.units;
  }
  // Test the entire line segment against the diagram's circular and elliptical overlays.
  function intersects612(a,b){
    const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/(dx*dx+dy*dy||1)));
    return Math.hypot(a[0]+t*dx,a[1]+t*dy)<=1;
  }
  function route612(V,start,end){
    const {s,w,L}=V.LC;
    const circle=(p,x,y,r)=>[(p[0]-x)/r,(p[1]-y)/r];
    function ellipse(p){
      const x=p[0]-s.x,y=p[1]-s.y;
      return [(x*w[0]+y*w[1]-L/2)/(L/2),(-x*w[1]+y*w[0])/(L*.2)];
    }
    function blocked(a,b){
      return intersects612(circle(a,s.x,s.y,s.r),circle(b,s.x,s.y,s.r))||
        intersects612(ellipse(a),ellipse(b))||V.PINS.close.some(([x,y])=>intersects612(circle(a,x,y,12),circle(b,x,y,12)));
    }
    const src=V.near(...start),dst=V.near(...end);
    if(blocked(start,V.NODE[src])||blocked(V.NODE[dst],end))return [];
    const F=V.dij(src,(a,b)=>blocked(V.NODE[a],V.NODE[b])?Infinity:1);
    if(!(F.D[dst]<1e8))return [];
    return [start,...V.pth(F.P,dst).map(k=>V.NODE[k]),end].map(p=>p.slice());
  }
  function plan612(r,back=false){
    const f=fleet612,u=UNITS_CATALOG.find(x=>x.id===r.unitId),V=v4();
    const dest=back?base612(u):f.stage;
    r.path=dest?route612(V,r.pos,dest):[];
    r.state=r.path.length?(back?'returning':'moving'):'blocked';
    r.grid=dest?V.gr(...dest):'—';r.leg=1;r.back=back;
    if(!r.path.length)event612(f,r.code+' · '+text612('blocked'));
  }
  function dispatchUnit(id){
    update612();const f=fleet612,u=UNITS_CATALOG.find(x=>x.id===id);
    if(!f||!u)return A.toast(fl('ابدأ بلاغًا على الخريطة أولًا','Declare a map incident first'));
    if(!command612())return A.toast(fl('يتطلب قرار القائد','Command role required'));
    if(!f.units.some(r=>r.unitId===id)){
      const r=unit612(u);if(!f.stage)r.state='blocked';f.units.push(r);
      if(f.approved)plan612(r);
      event612(f,u.code+' · '+text612(r.state));
    }
    refresh612();
  }
  function recallUnit(id){
    update612();const f=fleet612;
    if(!f||!command612())return;
    const r=f.units.find(x=>x.unitId===id);if(!r)return;
    if(f.approved){plan612(r,true);event612(f,r.code+' · '+text612(r.state))}
    else if(r.state==='pending'){f.units=f.units.filter(x=>x!==r);event612(f,r.code+' · '+text612('standby'))}
    refresh612();
  }
  function clearUnits(){
    if(fleet612&&command612()){fleet612.units=[];fleet612.approved=false;event612(fleet612,fl('إلغاء التكليفات','Assignments cleared'))}
    A.S.dispatchedUnits=[];drawDispatchedUnits();syncAllMapHud();
  }
  function recalcDispatchedUnits(){update612();drawDispatchedUnits()}
  function advance612(r,d){
    if(!r.path.length)return;
    while(r.leg<r.path.length){
      const p=r.path[r.leg],dx=p[0]-r.pos[0],dy=p[1]-r.pos[1],len=Math.hypot(dx,dy);
      if(len>d){r.pos=[r.pos[0]+dx*d/len,r.pos[1]+dy*d/len];return}
      r.pos=p.slice();d-=len;r.leg++;
    }
    r.state=r.back?'standby':'arrived';r.path=[];r.back=false;
  }
  function eta612(r){
    if(!r.path.length)return '';
    let p=r.pos,len=0;
    for(const x of r.path.slice(r.leg)){len+=Math.hypot(p[0]-x[0],p[1]-x[1]);p=x}
    return ' · '+Math.ceil(len*2.5/UNITS_CATALOG.find(u=>u.id===r.unitId).speed)+fl(' ث تقديرية',' s est.');
  }
  function drawDispatchedUnits(){
    if(!ready||!doc())return;
    const svg=doc().getElementById('m');if(!svg)return;
    let g=svg.querySelector('#v5UnitsLayer');
    if(!g){g=doc().createElementNS('http://www.w3.org/2000/svg','g');g.id='v5UnitsLayer';g.style.pointerEvents='none';svg.append(g)}
    const f=fleet612;
    if(!f||f.scope!==mapKey610()){g.replaceChildren();return}
    let out='';
    if(f.stage){
      const [x,y]=f.stage,col=f.approved?'#16aa80':'#f59e0b';
      out+='<circle cx="'+x+'" cy="'+y+'" r="10" fill="'+col+'" fill-opacity=".42" stroke="'+col+'" stroke-width="2"/><text x="'+x+'" y="'+(y-14)+'" text-anchor="middle" font-size="8" fill="'+col+'" stroke="#102137" stroke-width="2" paint-order="stroke">'+(f.approved?'STAGING':'? STAGING')+'</text>';
    }
    f.units.forEach((r,i)=>{
      const u=UNITS_CATALOG.find(x=>x.id===r.unitId);
      if(r.path.length)out+='<polyline points="'+[r.pos,...r.path.slice(r.leg)].map(p=>p.join(',')).join(' ')+'" stroke="'+u.color+'" stroke-width="1.8" fill="none" stroke-dasharray="5 3"/>';
      const dy=(i-2)*10;
      out+='<g transform="translate('+r.pos.join(' ')+')"><circle r="3" fill="'+u.color+'"/><path d="M0 0L9 '+dy+'" stroke="'+u.color+'"/><rect x="9" y="'+(dy-4)+'" width="27" height="8" rx="2" fill="#102137" stroke="'+u.color+'"/><text x="22" y="'+(dy+2)+'" fill="white" font-size="6" text-anchor="middle">'+u.code+'</text></g>';
    });
    g.innerHTML=out;
  }
  function refresh612(){
    paint612='';syncAllMapHud();drawDispatchedUnits();

  }
  function syncDispatchedUnitsUI(){
    update612();
    const panel=$('#fleet612'),f=fleet612;
    const old=$('#cadDispatchedUnits');if(old)old.replaceChildren();
    if(!panel)return;
    if(!f||f.scope!==mapKey610()){panel.hidden=true;paint612='';drawDispatchedUnits();return}
    panel.hidden=false;
    if(!ready||!v4())return;
    const V=v4(),edit=command612(),grid=p=>V.gr(...p),ar=A.prefs.lang==='ar';
    const stamp=JSON.stringify([f.key,f.stage,f.approved,f.review,f.units.length,edit,ar,f.units.map(r=>r.state+r.code)]);
    if(stamp!==paint612||!panel.firstChild){
      paint612=stamp;
      const status=!f.stage?fl('لا توجد نقطة مناسبة في النموذج','No eligible point in model'):f.approved?fl('معتمد في المحاكاة','Approved in simulation'):text612(f.review?'review':'pending');
      panel.innerHTML='<div class="row wrap"><b>'+fl('تجميع المركبات','Fleet staging')+'</b><span class="bd '+(f.approved?'bd-ok':'bd-warn')+'">'+status+'</span><bdi>'+esc(f.wind)+'</bdi> · '+fl('رياح يدوية أو مفترضة','Manual or preset wind')+'</div>'+
        '<small>'+fl('محاكاة فقط · الموقع المقترح غير متحقق من حمايته ميدانيًا','Simulation only · protection at the proposed site is unverified')+'</small>'+
        '<div class="row wrap">'+(f.stage?'<select id="stage612" aria-label="Staging" '+(!edit||f.approved?'disabled':'')+'>'+f.choices.map((p,i)=>'<option value="'+i+'" '+(p===f.stage?'selected':'')+'>'+String.fromCharCode(65+i)+' · '+esc(grid(p))+'</option>').join('')+'</select>':'')+
        (edit&&f.stage?'<button class="btn sm pri" data-f612="approve">'+(f.approved?fl('إيقاف ومراجعة','Hold & review'):fl('اعتماد التجمع وتحريك المحدد','Approve & dispatch selected'))+'</button>':'')+
        (edit&&f.approved?'<button class="btn sm" data-f612="return">'+fl('عودة المجموعة','Return group')+'</button>':'')+
        '<button class="btn sm" data-f612="history">'+fl('السجل والإعادة','Log & replay')+'</button></div><div class="units612">'+
        UNITS_CATALOG.map(u=>{
          const r=f.units.find(x=>x.unitId===u.id);
          return '<div><bdi>'+u.code+'</bdi><span id="status612'+u.id+'"></span>'+(edit&&!f.approved&&!f.review?'<input type="checkbox" aria-label="'+u.code+'" data-pick612="'+u.id+'" '+(r?'checked':'')+'>':'')+'</div>';
        }).join('')+'</div>';
      panel.onchange=e=>{
        if(!command612()||fleet612!==f||f.approved)return;
        if(e.target.id==='stage612'){f.stage=f.choices[Number(e.target.value)];event612(f,fl('اختيار نقطة ','Selected ')+grid(f.stage))}
        else if(e.target.dataset.pick612){const id=e.target.dataset.pick612;if(e.target.checked)dispatchUnit(id);else recallUnit(id);return}
        refresh612();
      };
      panel.onclick=e=>{
        const op=e.target.closest('[data-f612]')?.dataset.f612;if(!op)return;
        if(op==='history')return replay612(f);
        if(!command612()||f!==fleet612||model612(v4())?.key!==f.key)return refresh612();
        if(op==='return'&&f.approved){f.units.forEach(r=>plan612(r,true));event612(f,fl('طلب عودة المجموعة','Group recall'))}
        else if(op==='approve'&&f.stage){
          if(f.approved){f.approved=false;f.review=true;f.units.forEach(r=>{r.state='review';r.path=[]});event612(f,text612('review'))}
          else{
            if(!f.units.length)return A.toast(fl('اختر مركبة','Select a vehicle'));
            f.approved=true;f.review=false;f.units.forEach(r=>plan612(r,r.back===true));
            event612(f,fl('اعتماد ','Approved ')+grid(f.stage)+' · '+A.prefs.role);
          }
        }
        refresh612();
      };
    }
    for(const u of UNITS_CATALOG){
      const r=f.units.find(x=>x.unitId===u.id),el=$('#status612'+u.id);
      if(el)el.textContent=r?text612(r.state)+eta612(r):text612('standby');
    }
  }
  function replay612(f){
    const events=f.events.slice().reverse();
    const m=A.modal('<h3>'+fl('إعادة سجل الحركة · محاكاة','Movement log replay · simulation')+'</h3><div id="frame612"></div><input style="width:100%" type="range" min="0" max="'+(events.length-1)+'" value="0"><button class="btn" id="play612">▶</button> <button class="btn" id="close612">'+esc(t('close'))+'</button><ol>'+events.slice().reverse().map(x=>'<li>'+esc(new Date(x.at).toLocaleTimeString()+' · '+x.what)+'</li>').join('')+'</ol>','wide');
    const range=m.querySelector('input'),frame=m.querySelector('#frame612');
    let timer;
    function draw(){
      const a=events[+range.value];frame.innerHTML='<p>'+esc(a.what+' · '+a.wind)+'</p><svg viewBox="0 0 1000 730" style="width:100%;max-height:260px;background:#12283b">'+
      (a.stage?'<circle cx="'+a.stage[0]+'" cy="'+a.stage[1]+'" r="16" fill="#ffbc44"/>':'')+
      a.points.map(([code,x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="7" fill="#78e5cf"/><text x="'+(x+10)+'" y="'+(y+18*(i-2))+'" fill="white" font-size="18">'+esc(code)+'</text>').join('')+'</svg>';
    }
    range.oninput=draw;draw();
    m.querySelector('#play612').onclick=()=>{clearInterval(timer);range.value=0;draw();timer=setInterval(()=>{if(!frame.isConnected||+range.value>=events.length-1)return clearInterval(timer);range.stepUp();draw()},600)};
    m.querySelector('#close612').onclick=()=>{clearInterval(timer);A.closeModal()};
  }
  setInterval(()=>{
    const now=performance.now(),dt=Math.min(.5,(now-last612)/1000);last612=now;
    if(!ready||!v4()||!$('#fleet612')||restoringMapState||frameKey610!==mapKey610())return;
    update612();const f=fleet612;
    if(!f){if(!$('#fleet612').hidden)syncDispatchedUnitsUI();return}
    const sim=location.hash.startsWith('#/simulation');
    let changed=false;
    if(f.approved&&!(sim&&simState.paused)){
      for(const r of f.units){
        if(!r.path.length)continue;
        const u=UNITS_CATALOG.find(x=>x.id===r.unitId);
        advance612(r,dt*u.speed/2.5*(sim?simState.speed||1:1));
        if(!r.path.length){event612(f,r.code+' · '+text612(r.state));changed=true}
      }
    }
    if(now-save612>3000||changed){
      if(f.units.some(r=>r.path.length)){
        f.events.unshift({at:Date.now(),what:fl('مواقع المركبات','Position sample'),points:f.units.map(r=>[r.code,...r.pos]),stage:f.stage,wind:f.wind});f.events.length=Math.min(80,f.events.length);
      }
      save612=now;saveMapTacticalState();
    }
    syncDispatchedUnitsUI();drawDispatchedUnits();
  },250);

  /* ---------------- Upgrade 3: Dynamic F&G (Fire & Gas) Detector Alarm Matrix ---------------- */
  function computeFgAlarms() {
    const d = doc(), V = v4();
    if (!d || !V || !V.active || !V.LC || !V.LC.s) return [];
    const svg = d.getElementById('m'); if (!svg) return [];
    const s = V.LC.s, c = V.LC, alarms = [];
    let gIdx = 0, fIdx = 0;
    svg.querySelectorAll('g[data-n*="Gas detector"], g[data-n*="Flame detector"], g[data-n*="كاشف"]').forEach((el) => {
      const nm = el.getAttribute('data-n') || '';
      const isFlame = /Flame|لهب/i.test(nm);
      if (isFlame) fIdx++; else gIdx++;
      const { cx, cy } = boxOf(el);
      const dist = Math.hypot(cx - s.x, cy - s.y);
      const inHot = dist <= s.r;
      const inPlume = !isFlame && V.inPl(cx, cy, c);
      if (!inHot && !inPlume) return;
      const innerCore = !isFlame && V.inPl(cx, cy, { s, w: c.w, L: c.L * 0.62 });
      const level = isFlame ? 'flame' : (inHot || innerCore ? 'esd' : 'warn');
      alarms.push({
        tag: isFlame ? ('FD-' + String(fIdx).padStart(2, '0')) : ('GD-' + String(gIdx).padStart(2, '0')),
        type: isFlame ? 'Flame' : 'Gas',
        level,
        cx, cy,
        grid: V.gr(cx, cy),
        distM: Math.round(dist * 2.5)
      });
    });
    return alarms;
  }
  function drawFgAlarms() {
    const d = doc(); if (!d) return;
    const svg = d.getElementById('m'); if (!svg) return;
    let g = d.getElementById('v5FgLayer');
    if (!g) {
      g = d.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.id = 'v5FgLayer';
      g.setAttribute('pointer-events', 'none');
      svg.appendChild(g);
    }
    const alarms = computeFgAlarms();
    g.innerHTML = alarms.map((a) => {
      const col = a.level === 'warn' ? '#f59e0b' : '#ef4444';
      return '<g>' +
        '<circle cx="' + a.cx + '" cy="' + a.cy + '" r="11" fill="' + col + '" fill-opacity="0.28" stroke="' + col + '" stroke-width="2" class="pu"/>' +
        '<text x="' + a.cx + '" y="' + (a.cy - 12) + '" font-size="6.5" fill="#fff" font-weight="800" text-anchor="middle" style="paint-order:stroke;stroke:#0f172a;stroke-width:2.2px">' + a.tag + (a.level === 'esd' ? ' 50%LFL' : a.level === 'warn' ? ' 25%LFL' : ' 🔥') + '</text>' +
      '</g>';
    }).join('');
    return alarms;
  }
  function syncFgStripUI() {
    const alarms = drawFgAlarms() || [];
    const strip = $('#cadFgStrip');
    if (strip) {
      if (!alarms.length) {
        strip.className = 'fg-alarm-strip ok';
        strip.innerHTML = '<span class="muted sm">🟢 ' + esc(t('fg_none')) + '</span>';
      } else {
        const esd = alarms.filter((a) => a.level === 'esd');
        const warn = alarms.filter((a) => a.level === 'warn');
        const flm = alarms.filter((a) => a.level === 'flame');
        strip.className = 'fg-alarm-strip';
        strip.innerHTML = '<b>' + esc(t('fg_strip_title')) + '</b> ' +
          (esd.length ? '<span class="bd bd-crit">' + esc(t('fg_esd')) + ': ' + esd.map((a) => a.tag + ' (' + a.grid + ')').join(', ') + '</span> ' : '') +
          (flm.length ? '<span class="bd bd-crit">' + esc(t('fg_flame')) + ': ' + flm.map((a) => a.tag + ' (' + a.grid + ')').join(', ') + '</span> ' : '') +
          (warn.length ? '<span class="bd bd-warn">' + esc(t('fg_warn')) + ': ' + warn.map((a) => a.tag + ' (' + a.grid + ')').join(', ') + '</span>' : '');
      }
    }
    return alarms;
  }
  let restoringMapState = false;
  const mapKey610=()=>location.hash.startsWith('#/simulation')?'station650.v6.practice610':'station650.v6.mapState';
  let frameKey610='';
  function getMapStateSnapshot() {
    if(frameKey610!==mapKey610()){
      try{return JSON.parse(localStorage.getItem(mapKey610())||'null')||{closedRoads:[],impairedHydrants:[],dispatchedUnits:[],casualties:[]}}catch{return {}}
    }
    const V = v4();
    if (!ready || !V) {
      try {
        const saved = JSON.parse(localStorage.getItem(mapKey610()) || 'null');
        if (saved && Array.isArray(saved.closedRoads) && Array.isArray(saved.impairedHydrants)) {
          return {...saved, wx:A.S.wx || saved.wx};
        }
      } catch { /* Continue with the current session state. */ }
    }
    const activeSc = (V && V.active && V.SC) ? V.SC[V.SC.length - 1] : null;
    return {
      wx: A.S.wx || { dir: 315, spd: 18, temp: 34, stab: 'D' },
      closedRoads: (V && V.PINS && Array.isArray(V.PINS.close)) ? V.PINS.close.slice() : [],
      casualties: (V && V.PINS && Array.isArray(V.PINS.cas)) ? V.PINS.cas.slice() : [],
      impairedHydrants: (V && V.HO) ? Array.from(V.HO) : [],
      fleet612:fleet612?.scope===mapKey610()&&V?.active?{id:fleet612.id,units:fleet612.units.map(r=>({unitId:r.unitId,pos:r.pos})),events:fleet612.events}:null,
      dispatchedUnits: (A.S.dispatchedUnits || []).map(u=>({unitId:u.unitId,state:u.state})),
      activeEmergency: (V && V.active && V.LC && V.LC.s)
        ? { k: (activeSc && activeSc.k) || 'lng', x: V.LC.s.x, y: V.LC.s.y }
        : null
    };
  }
  function saveMapTacticalState() {
    if (restoringMapState || !ready || frameKey610!==mapKey610()) return;
    try {
      localStorage.setItem(mapKey610(), JSON.stringify(getMapStateSnapshot()));
    } catch (e) { /* ignore quota */ }
  }
  function applyMapStateSnapshot(snap) {
    if (!snap || typeof snap !== 'object') return;
    if (snap.wx) A.S.wx = Object.assign({ dir: 315, spd: 18, temp: 34, stab: 'D' }, snap.wx);
    try { localStorage.setItem(mapKey610(), JSON.stringify(snap)); } catch (e) { /* ignore */ }
    whenReady(() => {
      restoringMapState = true;
      try {
        const V = v4(), w = frame && frame.contentWindow;
        if (V) {
          if (Array.isArray(snap.closedRoads) && V.PINS) {
            V.PINS.close.length = 0;
            snap.closedRoads.forEach((p) => { if (Array.isArray(p) && p.length >= 2) V.PINS.close.push([Number(p[0]), Number(p[1])]); });
          }
          if (Array.isArray(snap.casualties) && V.PINS) {
            V.PINS.cas.length = 0;
            snap.casualties.forEach((p) => { if (Array.isArray(p) && p.length >= 2) V.PINS.cas.push([Number(p[0]), Number(p[1])]); });
          }
          if (Array.isArray(snap.impairedHydrants) && V.HO) {
            V.HO.clear();
            snap.impairedHydrants.forEach((id) => V.HO.add(Number(id)));
          }
          V.pinChanged('Restored offline map state');
          if (snap.activeEmergency && snap.activeEmergency.x != null && typeof w.openPop === 'function' && typeof w.declare === 'function') {
            lastTapPt = { x: Number(snap.activeEmergency.x), y: Number(snap.activeEmergency.y) };
            w.openPop(lastTapPt.x, lastTapPt.y);
            w.declare(snap.activeEmergency.k || 'lng');
            drawCordon(lastTapPt.x, lastTapPt.y);
          }
          if(fleet612?.scope!==mapKey610())fleet612=null;
          if(!fleet612&&snap.fleet612&&V.active&&V.LC?.s){
            const saved=snap.fleet612;
            if(Array.isArray(saved.units)&&Array.isArray(saved.events)&&saved.units.every(r=>UNITS_CATALOG.some(u=>u.id===r.unitId)&&Array.isArray(r.pos)&&r.pos.length===2&&r.pos.every(Number.isFinite))){
              const m=model612(V);
              if(m&&saved.id===m.id){
                fleet612={...m,scope:mapKey610(),approved:false,review:true,stage:m.choices[0]||null,events:[],units:saved.units.map(r=>({...unit612(UNITS_CATALOG.find(u=>u.id===r.unitId)),pos:r.pos.slice(),state:'review'}))};
                fleet612.events=saved.events.filter(a=>a&&Array.isArray(a.points)&&a.points.every(p=>Array.isArray(p)&&Number.isFinite(p[1])&&Number.isFinite(p[2]))&&(!a.stage||Array.isArray(a.stage)&&a.stage.every(Number.isFinite))).slice(0,79);
                event612(fleet612,fl('استعادة · مراجعة مطلوبة','Restored · review required'));
              }
            }
          }
        }
      } finally {
        restoringMapState = false;
      }
      drawClosedRoadsOverlay();
      drawWindOnMap();
      drawDispatchedUnits();
      syncAllMapHud();
    });
  }
  function restoreMapTacticalState() {
    frameKey610=mapKey610();
    if(frameKey610==='station650.v6.mapState'&&!localStorage.getItem(frameKey610)){
      const previous=localStorage.getItem('station650.v5.mapState');
      if(previous)try{localStorage.setItem(frameKey610,previous)}catch{}
    }
    try {
      const raw = localStorage.getItem(mapKey610());
      if (raw) applyMapStateSnapshot(JSON.parse(raw));
      else applyMapStateSnapshot({wx:{dir:315,spd:18,temp:34,stab:'D'},closedRoads:[],casualties:[],impairedHydrants:[],dispatchedUnits:[]});
    } catch (e) { /* ignore */ }
  }
  A.getMapStateSnapshot = getMapStateSnapshot;
  A.applyMapStateSnapshot = applyMapStateSnapshot;

  function syncAllMapHud(){syncSimUI()}

  A.openWeatherModal = () => {
    const w = weatherState().wx || { dir: 315, spd: 18, temp: 34, stab: 'D' };
    const down = (w.dir + 180) % 360;
    const m = A.modal(
      '<h3>' + esc(t('wx_title')) + '</h3>' +
      '<form id="wxForm">' +
        '<div class="wx-compass-wrap">' +
          '<svg id="wxSvgPreview" viewBox="-70 -70 140 140" width="150" height="150">' +
            '<circle cx="0" cy="0" r="58" fill="#0a1322" stroke="#233554" stroke-width="2"/>' +
            '<circle cx="0" cy="0" r="42" fill="none" stroke="#1e293b" stroke-dasharray="3 3"/>' +
            '<text x="0" y="-46" fill="#94a3b8" font-size="9" text-anchor="middle" font-weight="700">N 0°</text>' +
            '<text x="48" y="3" fill="#94a3b8" font-size="8" text-anchor="middle">E</text>' +
            '<text x="0" y="53" fill="#94a3b8" font-size="8" text-anchor="middle">S</text>' +
            '<text x="-48" y="3" fill="#94a3b8" font-size="8" text-anchor="middle">W</text>' +
            '<g id="wxArrowG" transform="rotate(' + down + ')">' +
              '<polygon points="0,-40 -14,26 14,26" fill="rgba(249,115,22,0.22)" stroke="#f97316" stroke-width="1.2" stroke-dasharray="3 2"/>' +
              '<line x1="0" y1="30" x2="0" y2="-36" stroke="#38bdf8" stroke-width="3"/>' +
              '<polygon points="0,-42 -6,-28 6,-28" fill="#38bdf8"/>' +
            '</g>' +
            '<circle cx="0" cy="0" r="4.5" fill="#f97316"/>' +
          '</svg>' +
          '<div class="wx-meta">' +
            '<div><span class="muted sm">' + esc(t('wx_upwind')) + ':</span> <b id="wxUpTxt">' + degToCard(w.dir) + ' (' + w.dir + '°)</b></div>' +
            '<div><span class="muted sm">' + esc(t('wx_downwind')) + ':</span> <b id="wxDownTxt">' + degToCard(down) + ' (' + down + '°)</b></div>' +
            '<div class="row wrap" style="margin-top:.45rem">' +
              CARDINALS.map((c, idx) => '<button type="button" class="btn sm" data-wxcard="' + (idx * 45) + '">' + c + ' ' + (idx * 45) + '°</button>').join('') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="fgrid">' +
          '<div class="fl"><label>' + esc(t('wx_dir')) + '</label><input type="number" name="dir" id="wxDirIn" min="0" max="359" value="' + w.dir + '" required></div>' +
          '<div class="fl"><label>' + esc(t('wx_spd')) + '</label><input type="number" name="spd" min="1" max="80" value="' + w.spd + '" required></div>' +
          '<div class="fl"><label>' + esc(t('wx_temp')) + '</label><input type="number" name="temp" min="-10" max="60" value="' + w.temp + '" required></div>' +
          '<div class="fl"><label>' + esc(t('wx_stab')) + '</label><select name="stab">' +
            ['A', 'B', 'C', 'D', 'E', 'F'].map((s) => '<option value="' + s + '"' + (w.stab === s ? ' selected' : '') + '>Class ' + s + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="mact"><button type="button" class="btn" data-x="c">' + esc(t('cancel')) + '</button><button class="btn pri">' + esc(t('wx_apply')) + '</button></div>' +
      '</form>'
    );
    const updCompass = (deg) => {
      const d2 = ((Number(deg) || 0) % 360 + 360) % 360;
      const dn = (d2 + 180) % 360;
      const ag = $('#wxArrowG'); if (ag) ag.setAttribute('transform', 'rotate(' + dn + ')');
      const ut = $('#wxUpTxt'); if (ut) ut.textContent = degToCard(d2) + ' (' + d2 + '°)';
      const dt = $('#wxDownTxt'); if (dt) dt.textContent = degToCard(dn) + ' (' + dn + '°)';
    };
    const dirIn = $('#wxDirIn');
    if (dirIn) dirIn.addEventListener('input', () => updCompass(dirIn.value));
    m.onclick = (ev) => {
      if (ev.target.closest('[data-x=c]')) A.closeModal();
      const cb = ev.target.closest('[data-wxcard]');
      if (cb && dirIn) { dirIn.value = cb.dataset.wxcard; updCompass(dirIn.value); }
    };
    $('#wxForm').onsubmit = (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      weatherState().wx = {
        dir: ((Number(fd.get('dir')) || 0) % 360 + 360) % 360,
        spd: Math.max(1, Number(fd.get('spd')) || 18),
        temp: Number(fd.get('temp')),
        stab: fd.get('stab') || 'D'
      };
      const wb = $('#teleWindTxt'); if (wb) wb.textContent = A.wxText();
      drawWindOnMap();
      if (lastTapPt && dHasCordon()) drawCordon(lastTapPt.x, lastTapPt.y);
      A.closeModal();
      A.render();
    };
  };
  function dHasCordon() { const d = doc(); return !!(d && d.getElementById('v5Cordon')); }

  /* ---------------- Upgrade 4: One-Click ICS-201 / ICS-202 Tactical IAP Briefing ---------------- */
  A.openIapModal = () => {
    const V = v4(), w = weatherState().wx || { dir: 315, spd: 18, temp: 34, stab: 'D' };
    const downDeg = (w.dir + 180) % 360;
    const scName = (V && V.LC && V.LC.s) ? V.LC.s.n : (lastTapName || 'Khor Samar LNG Terminal — Standby Readiness');
    const scGrid = (V && V.LC && V.LC.s) ? V.gr(V.LC.s.x, V.LC.s.y) : (V && lastTapPt ? V.gr(lastTapPt.x, lastTapPt.y) : 'G3');
    const plumeM = (V && V.LC) ? Math.round(V.LC.L * 2.5) : Math.round((90 + w.spd * 7.4) * 2.5);
    const closedRoads = (V && V.PINS && V.PINS.close && V.PINS.close.length)
      ? V.PINS.close.map((p) => V.hroad(p) + ' (' + V.gr(p[0], p[1]) + ')').join(', ')
      : t('road_none');
    const impairedHyds = (V && V.HO && V.HO.size)
      ? Array.from(V.HO).map((id) => 'FH-' + id).join(', ')
      : 'None (82/82 Hydrants in Service)';
    const units = (A.S.dispatchedUnits || []);
    const fgAlarms = computeFgAlarms();
    const baTeams = (A.cache.ba || []).filter((b) => !b.actualExit);
    const m = A.modal(
      '<div class="row between wrap"><div><h3>' + esc(t('iap_title')) + '</h3><p class="muted sm">' + esc(t('iap_sub')) + '</p></div>' +
      '<button type="button" class="btn sm pri" data-act="pfpprint">' + esc(t('iap_print')) + '</button></div>' +
      '<div class="iap-sheet"><div class="iap-grid">' +
        '<div class="iap-block"><h4>' + esc(t('iap_b1')) + '</h4><ul>' +
          '<li><b>Incident / Scenario:</b> ' + esc(scName) + '</li>' +
          '<li><b>Grid Location:</b> Grid ' + esc(scGrid) + '</li>' +
          '<li><b>Emergency Posture:</b> LEVEL ' + (A.S.emergLevel || 0) + '</li>' +
          '<li><b>Timestamp:</b> ' + esc(new Date().toISOString().replace('T', ' ').slice(0, 19) + 'Z') + '</li>' +
        '</ul></div>' +
        '<div class="iap-block"><h4>' + esc(t('iap_b2')) + '</h4><ul>' +
          '<li><b>Wind From (Upwind):</b> ' + degToCard(w.dir) + ' (' + w.dir + '°) @ ' + w.spd + ' kt (' + Math.round(w.spd * 1.852) + ' km/h)</li>' +
          '<li><b>Plume Vector (Downwind):</b> ' + degToCard(downDeg) + ' (' + downDeg + '°) · Est. Extent ≈ ' + plumeM + ' m</li>' +
          '<li><b>Ambient / Pasquill Class:</b> ' + w.temp + '°C · Stability Class ' + esc(w.stab) + '</li>' +
        '</ul></div>' +
        '<div class="iap-block"><h4>' + esc(t('iap_b3')) + '</h4><ul>' +
          '<li><b>3-Zone Cordon:</b> Hot 50m (Exclusion) · Warm 100m (Decon) · Cold 200m (ICP)</li>' +
          '<li><b>Upwind Apparatus Staging:</b> Approach from ' + degToCard(w.dir) + ' (' + w.dir + '°) · Nose-out egress</li>' +
          '<li><b>Operational Area:</b> Keep staging, ICP, and approach routes upwind of the projected plume</li>' +
        '</ul></div>' +
        '<div class="iap-block"><h4>' + esc(t('iap_b4')) + '</h4><ul>' +
          '<li><b>Blocked Roads:</b> ' + esc(closedRoads) + '</li>' +
          '<li><b>Impaired Hydrants (OOS):</b> ' + esc(impairedHyds) + '</li>' +
          '<li><b>Fire Water Supply:</b> Ring Main 12.4 bar · 10,000 m³ Reserve (FW-1 / FW-2)</li>' +
        '</ul></div>' +
        '<div class="iap-block"><h4>' + esc(t('iap_b5')) + '</h4><ul>' +
          '<li><b>Dispatched Apparatus (' + units.length + '):</b> ' + (units.length ? esc(units.map(u=>u.code+' · '+text612(u.state)+eta612(u)).join(' · ')) : 'None dispatched') + '</li>' +
          '<li><b>Active F&G Alarms (' + fgAlarms.length + '):</b> ' + (fgAlarms.length ? esc(fgAlarms.map((a) => a.tag + ' [' + a.level.toUpperCase() + ' @ ' + a.grid + ']').join(', ')) : 'All detectors 0% LFL') + '</li>' +
          '<li><b>SCBA Teams in Hazard Zone (' + baTeams.length + '):</b> ' + (baTeams.length ? esc(baTeams.map((b) => b.team + ' (' + b.wearer + ' @ ' + b.pressure + ' bar)').join(' · ')) : 'No active BA entries') + '</li>' +
        '</ul></div>' +
        '<div class="iap-block"><h4>' + esc(t('iap_b6')) + '</h4><ul>' +
          '<li>1. Isolate fuel/gas source via remote ESD valves before extinguishing jet fires (NFPA 59A / ERG 115).</li>' +
          '<li>2. Maintain 2-in/2-out SCBA entry control with dedicated RIC standing by at Warm Zone perimeter (NFPA 1500).</li>' +
          '<li>3. Apply high-expansion foam (500:1) to LNG impoundment pools; never apply direct water streams to cryogenic pools.</li>' +
        '</ul></div>' +
      '</div></div>' +
      '<div class="mact"><button type="button" class="btn" data-x="c">' + esc(t('close')) + '</button><button type="button" class="btn pri" data-act="pfpprint">' + esc(t('iap_print')) + '</button></div>',
      'wide'
    );
    m.onclick = (e) => { if (e.target.closest('[data-x=c]')) A.closeModal(); };
  };

  /* ---------------- Rebuilt V6 Simulation & Drill Command Center (#/simulation) ---------------- */
  const SIM_SCENARIOS = [
    { idx: 0, x: 664, y: 240, k: 'lng', r: 60, ar: 'تسرب غاز مسال (LNG) — الخزان TK-2', en: 'LNG Cryogenic Spill & Vapor Cloud — Tank TK-2' },
    { idx: 1, x: 351, y: 299, k: 'proc', r: 45, ar: 'حريق غاز تبريد مضغوط — قطار التسييل 3', en: 'High-Pressure Mixed-Refrigerant Jet Fire — Train 3' },
    { idx: 2, x: 770, y: 432, k: 'flare', r: 55, ar: 'فيضان وعاء فصل الشعلة (KO Drum) وحريق حوض', en: 'Flare Knock-Out (KO) Drum Overflow & Bund Fire' },
    { idx: 3, x: 797, y: 626, k: 'jetty', r: 70, ar: 'انفصال ذراع التحميل البحري — رصيف الغاز المسال', en: 'Marine Jetty Berth-1 Loading Arm ERS Rupture' },
    { idx: 4, x: 760, y: 155, k: 'proc', r: 50, ar: 'انفجار شفة مصيدة السوائل (Slug Catcher) وسحابة غاز', en: 'Slug Catcher Condensate Flange Rupture & Gas Cloud' },
    { idx: 5, x: 605, y: 298, k: 'proc', r: 40, ar: 'حريق زيت محول كهربائي — المحطة الفرعية SS-01', en: 'Substation SS-01 Transformer Oil Fire & Switchgear Arc' }
  ];
  const SIM_DECISIONS = {
    lng: {
      q: ['رصدت كواشف الغاز 50% LFL في اتجاه الرياح من الخزان TK-2 مع تجمع سائل مبرد في الحوض. ما القرار التكتيكي الأول؟', 'F&G detectors read 50% LFL downwind of Tank TK-2 with cryogenic liquid pooling in the dike. What is your immediate command order?'],
      opts: [
        ['عزل صمامات ESD للخزان TK-2 عن بُعد، إيقاف مصادر الاشتعال والمركبات باتجاه الرياح، وبدء ضخ الرغوة عالية التمدد (500:1) مع تبريد الخزانات المجاورة', 'Trip TK-2 ESD valves remotely, kill downwind ignition sources, apply 500:1 High-Expansion Foam to dike & deluge adjacent tanks', 15, 'قرار قيادي ممتاز (NFPA 59A / ERG 115): الرغوة عالية التمدد تقلل التبخر وتدفئ البخار ليصعد بأمان.', 'Optimal Command (NFPA 59A / ERG 115): High-expansion foam blankets the cryogenic pool and warms vapor for buoyant dispersion.'],
        ['توجيه مدافع المياه مباشرة داخل حوض سائل الـ LNG لتبريده بسرعة', 'Direct high-volume fire water monitors straight into the LNG liquid pool to cool it', -10, 'خطأ كارثي: ضخ الماء على سائل LNG (-162°C) يضاعف معدل التبخر الانفجاري (RPT) ويوسع سحابة الغاز.', 'Critical Error: Water on cryogenic LNG (-162°C) causes Rapid Phase Transition (RPT) and violently accelerates vapor cloud growth.'],
        ['إرسال فرقة بدون أجهزة تنفس (SCBA) لإغلاق الصمام اليدوي قرب الحوض', 'Send an un-suited crew on foot to close the manual manifold valve inside the dike', -10, 'مخالفة جسيمة (NFPA 1500): البخار المبرد يسبب اختناقاً فورياً وحروقاً باردة قاتلة.', 'Severe Violation (NFPA 1500): Cryogenic methane displaces oxygen and causes lethal frostbite.']
      ]
    },
    proc: {
      q: ['لهب نفاث عالي الضغط يضرب هيكل قطار التسييل 3 وصمام العزل لم يُغلق بالكامل بعد. كيف توجه فرق الإطفاء؟', 'A high-pressure refrigerant jet fire is impinging on Train 3 structural steel and feed isolation is still in progress. Your command?'],
      opts: [
        ['تبريد الأوعية والهياكل المجاورة بكثافة (مدافع + رشاشات Deluge) لمنع انفجار BLEVE ريثما يكتمل العزل والتفريغ للشعلة', 'Apply intensive exposure cooling (monitors + deluge) on impinged vessels to prevent BLEVE while completing ESD isolation & blowdown', 15, 'ممتاز (NFPA 59A / ERG 115): لا تطفئ لهب الغاز المتدفق قبل إيقاف المصدر لمنع تكون سحابة متفجرة.', 'Textbook Command (NFPA 59A / ERG 115): Never extinguish a pressurized gas jet fire before isolating fuel flow, or an explosive vapor cloud will form.'],
        ['إطفاء اللهب النفاث فوراً بالمسحوق الكيميائي الجاف قبل إغلاق صمام الغاز', 'Extinguish the jet flame immediately with dry chemical powder before fuel isolation completes', -10, 'خطر انفجار سحابة بخارية (VCE): إطفاء اللهب مع استمرار التدفق يملأ الوحدة بغاز قابل للانفجار.', 'Vapor Cloud Explosion (VCE) Hazard: Extinguishing the flame while gas still flows creates an unignited explosive cloud.'],
        ['سحب جميع المياه من الشبكة وإيقاف مضخات الإطفاء لتوفير المخزون', 'Shut down the fire water ring main pumps to conserve tank water', -8, 'خطأ: فقدان التبريد يؤدي لانهيار الأوعية المضغوطة (BLEVE) خلال دقائق.', 'Error: Stopping cooling water under flame impingement leads to catastrophic vessel rupture (BLEVE).']
      ]
    }
  };
  // Communication prompts for table-top discussion, not operating procedures.
  function briefing(q,good,weak,reason){
    return {q,opts:[ [...good,1,...reason], [...weak,0,...reason] ]};
  }
  Object.assign(SIM_DECISIONS,{
    flare:briefing(
      ['البلاغ يذكر حريق حوض الشعلة. ماذا توثّق عن سبب الفيضان؟','A bund fire is reported at the flare. How do you log its cause?'],
      ['أسجل ما شوهد ومصدره وأترك سبب الفيضان قيد التحقق','Record observations and source, marking the cause unconfirmed'],
      ['أعتمد أول تفسير للفيضان سببًا نهائيًا','Record the first explanation as the final cause'],
      ['افصل المشاهدة عن تفسير سبب الفيضان.','Separate the observation from the proposed cause.']),
    jetty:briefing(
      ['اختلف رقم الرصيف بين بلاغ السفينة وبلاغ البر. كيف تغلق حلقة الاتصال؟','Ship and shore disagree on the berth number. How do you close the communication loop?'],
      ['أطلب من الطرفين إعادة تأكيد رقم الرصيف وأوثّق الرد','Ask both parties to read back the berth ID and document the reply'],
      ['أحتفظ بالرقم الأخير دون توضيح التعارض','Keep only the latest number without flagging the conflict'],
      ['يحتاج رقم الرصيف المتعارض إلى تأكيد موثّق.','Conflicting berth IDs require documented confirmation.']),
    slug:briefing(
      ['وصلت ملاحظتان مختلفتان عن السحابة قرب مصيدة السوائل. كيف تعرضهما؟','Two cloud observations near the slug catcher disagree. How do you present them?'],
      ['أرفق وقت ومكان ومصدر كل ملاحظة وأبيّن الاختلاف','Provide time, location and source for each observation and flag the discrepancy'],
      ['أجمعهما في وصف واحد بلا وقت أو مصدر','Merge both into one description without time or source'],
      ['وقت الرصد وموقعه ضروريان لمقارنة البلاغين.','Time and location are essential for comparing reports.']),
    substation:briefing(
      ['في تمرين SS-01 ورد طلب عزل المحول دون تأكيد تنفيذه. ماذا تسجّل؟','In the SS-01 drill, transformer isolation was requested but not confirmed. What do you log?'],
      ['طلب بانتظار تأكيد الجهة المخولة','Request pending confirmation by the authorized party'],
      ['عزل مكتمل بمجرد إرسال الطلب','Isolation complete as soon as the request was sent'],
      ['فرّق بين طلب العزل وتأكيده.','Distinguish an isolation request from its confirmation.'])
  });
  const QUIZ_BANK = [
    {
      id: 'lng-release',
      ar: '1. سحابة الغاز الطبيعي المسال وتطبيق الرغوة عالية التمدد', en: '1. LNG Cryogenic Vapor Cloud & Impoundment Foam Application',
      questions: [
        {
          stageAr: 'الحقنة 1 · الإنذار الأولي والعزل', stageEn: 'Inject 1 · Initial Alarm & Isolation',
          qAr: 'ورد إنذار 50% LFL قرب الخزان TK-2. ما أول إجراء قيادي؟',
          qEn: 'A 50% LFL high-high gas alarm triggers near Tank TK-2. What is your first command action?',
          optsAr: ['التنسيق الفوري مع غرفة التحكم لعزل صمامات ESD، إعلان الطوق الأمني عكس الرياح، ومنع أي مركبات في مسار السحابة', 'إرسال سيارة دورية عادية داخل السحابة للتحقق بالعين', 'انتظار 15 دقيقة قبل تفعيل خطة الطوارئ'],
          optsEn: ['Coordinate with Control Room to trip ESD isolation, establish upwind staging & 3-zone cordon, and halt all downwind vehicles/ignition', 'Drive a standard patrol vehicle into the vapor cloud to visually inspect the flange', 'Wait 15 minutes before activating the Incident Command System'],
          ans: 0,
          whyAr: 'العزل عن بُعد والتمركز عكس الرياح ومنع مصادر الاشتعال يحمي الأرواح ويمنع اشتعال السحابة (NFPA 59A).',
          whyEn: 'Remote ESD isolation, upwind staging, and ignition control prevent vapor cloud ignition and protect responders (NFPA 59A).'
        },
        {
          stageAr: 'الحقنة 2 · التعامل مع بركة LNG المبردة', stageEn: 'Inject 2 · Cryogenic Pool Control',
          qAr: 'تجمع سائل LNG في حوض الاحتواء. ما الوسيط الصحيح للسيطرة على التبخر؟',
          qEn: 'Cryogenic LNG liquid is pooling in the impoundment basin. What agent should be applied?',
          optsAr: ['ضخ المياه المباشرة بمدافع الإطفاء على بركة الـ LNG', 'ضخ رغوة عالية التمدد (High-Expansion Foam 500:1) لتغطية الحوض وتقليل التبخر مع تبريد الهياكل المحيطة فقط', 'عدم استخدام أي نظام والاكتفاء بالمراقبة من داخل المنطقة الساخنة'],
          optsEn: ['Apply direct high-velocity water streams into the LNG pool', 'Apply High-Expansion Foam (500:1) to blanket the impoundment pool while using water spray only on surrounding exposures', 'Enter the pool without SCBA to plug the pipe'],
          ans: 1,
          whyAr: 'الماء المباشر يسبب تبخراً انفجارياً (RPT)، بينما الرغوة عالية التمدد (NFPA 11 / 59A) تعزل السطح وتدفئ البخار المتصاعد.',
          whyEn: 'Direct water causes rapid phase transition (RPT); High-Expansion Foam (NFPA 11 / 59A) insulates the pool and warms rising vapor.'
        },
        {
          stageAr: 'الحقنة 3 · حماية الخزانات المجاورة', stageEn: 'Inject 3 · Exposure Cooling & Vapor Dispersion',
          qAr: 'اشتعل طرف السحابة وتحول إلى حريق حوض. كيف تحمي الخزان المجاور TK-1؟',
          qEn: 'The pool ignites into a high-radiation impoundment fire. How do you protect adjacent Tank TK-1?',
          optsAr: ['تشغيل حلقات الغمر المائي (Deluge Rings) ومدافع التبريد على غلاف وسقف TK-1 مع الحفاظ على طبقة الرغوة', 'إيقاف مياه التبريد عن الخزانات المجاورة لتوفير المياه', 'فتح صمامات تصريف حوض الاحتواء نحو البحر'],
          optsEn: ['Activate TK-1 roof/shell deluge rings and fixed monitors at ≥ 18,500 L/min while maintaining foam blanket on the dike', 'Shut off deluge rings on adjacent tanks to save water', 'Open impoundment basin storm drains to the sea'],
          ans: 0,
          whyAr: 'التبريد المستمر لغلاف وسقف الخزان المجاور يمنع ارتفاع الضغط الداخلي وانهيار المعدن بفعل الإشعاع الحراري (NFPA 59A).',
          whyEn: 'Continuous deluge cooling on adjacent cryogenic tank shells prevents thermal radiation overheating and night valve lifting (NFPA 59A).'
        }
      ]
    },
    {
      id: 'tank-boilover',
      ar: '2. حريق حافة سقف الخزان والوقاية من الفوران الحراري (Boilover)', en: '2. Hydrocarbon Storage Tank Rim-Seal & Boilover Prevention',
      questions: [
        {
          stageAr: 'الحقنة 1 · حريق ختم السقف العائم', stageEn: 'Inject 1 · Floating Roof Rim-Seal Fire',
          qAr: 'نشب حريق في ختم السقف العائم لخزان المكثفات. ما التكتيك الأولي؟',
          qEn: 'A rim-seal fire is detected on a floating-roof condensate storage tank. What is your primary attack tactic?',
          optsAr: ['تشغيل صبابات الرغوة الثابتة (Foam Pourers) على محيط الختم وتبريد جدار الخزان الخارجي بالمياه', 'ضخ مياه غزيرة وسط السقف العائم لإغراقه', 'الصعود فوق السقف العائم المشتعل بدون أجهزة تنفس'],
          optsEn: ['Activate fixed rim-seal foam pourers (AR-AFFF 3%) and apply cooling water to the tank shell', 'Direct heavy solid water streams onto the center of the floating roof to sink it', 'Send crew onto the burning floating roof without SCBA'],
          ans: 0,
          whyAr: 'صبابات الرغوة الثابتة تخمد حريق الختم دون إغراق السقف العائم، بينما تمنع مياه التبريد التواء جدار الخزان (NFPA 11 / 30).',
          whyEn: 'Fixed foam pourers extinguish the rim seal without sinking the pontoon roof, while shell cooling prevents buckling (NFPA 11 / 30).'
        },
        {
          stageAr: 'الحقنة 2 · حساب معدل تطبيق الرغوة للحريق الكامل', stageEn: 'Inject 2 · Full-Surface Tank Foam Demand',
          qAr: 'تطور الحريق إلى كامل سطح الخزان (قطر 42م). ما الحد الأدنى لمعدل وزمن ضخ الرغوة بالمدافع وفق NFPA 11؟',
          qEn: 'The roof sinks, exposing the full 42m diameter surface. What is the minimum NFPA 11 monitor foam application duration?',
          optsAr: ['10 دقائق فقط بدون احتياطي رغوة', '65 دقيقة متواصلة بمعدل لا يقل عن 4.1–6.5 لتر/دقيقة/م² مع تأمين مخزون رغوة كافٍ قبل البدء', 'ضخ الماء فقط بدون رغوة'],
          optsEn: ['10 minutes only with no reserve concentrate', '65 minutes continuous application at approved NFPA 11 rate after staging 100% required foam stock', 'Apply plain water streams only'],
          ans: 1,
          whyAr: 'لا يجوز بدء الهجوم الرغوي على خزان كامل السطح قبل تجميع مخزون الرغوة الكافي لمدة 65 دقيقة لضمان عدم انقطاع الغطاء الرغوي (NFPA 11).',
          whyEn: 'Never start a full-surface tank foam attack until enough concentrate and water for the full 65-minute NFPA 11 duration are staged.'
        },
        {
          stageAr: 'الحقنة 3 · مؤشرات خطر الفوران الحراري (Boilover)', stageEn: 'Inject 3 · Heat Wave & Boilover Warning',
          qAr: 'وصلت الموجة الحرارية لقاع الخزان وسمع صوت فوران وتغير لون اللهب. ما الأمر الفوري؟',
          qEn: 'Thermal imaging shows the hot zone approaching the bottom water layer accompanied by crackling/frothing sounds. Immediate command?',
          optsAr: ['إطلاق صافرة الإخلاء الفوري وسحب جميع الأفراد والآليات خارج منطقة الخطر الساخنة (≥ 300م)', 'تقريب سيارات الإطفاء إلى جدار الحوض', 'فتح صمامات الخزان السفلية يدوياً من داخل الحوض'],
          optsEn: ['Sound emergency evacuation horn and withdraw all personnel and apparatus beyond the boilover hazard radius (≥ 300m)', 'Move pumpers closer to the bund wall', 'Send personnel inside the dike to open drain valves'],
          ans: 0,
          whyAr: 'الفوران الحراري (Boilover) يقذف الوقود المشتعل لمئات الأمتار؛ عند وصول الموجة الحرارية للقاع يجب الإخلاء الفوري (API 2021).',
          whyEn: 'A boilover violently expels burning hydrocarbon hundreds of meters; immediate withdrawal is mandatory when bottom water superheats (API 2021).'
        }
      ]
    },
    {
      id: 'confined-rit',
      ar: '3. إنقاذ الأماكن المحصورة وتدخل فريق الإنقاذ السريع RIT', en: '3. Confined Space Vessel Entry & SCBA Man-Down RIT Rescue',
      questions: [
        {
          stageAr: 'الحقنة 1 · فقدان استجابة داخل وعاء', stageEn: 'Inject 1 · Unresponsive Entrant Inside Vessel',
          qAr: 'أبلغ المراقب عن سقوط عامل داخل وعاء صيانة. ما أول أمر تنظيمي؟',
          qEn: 'A standby attendant reports an unresponsive entrant inside a process vessel. What is your first command?',
          optsAr: ['منع أي دخول عشوائي بدون حماية، تفعيل فرقة الإنقاذ المختصة بـ SCBA وحبال الاستخراج، وقياس الغازات والتهوية القسرية', 'دخول المراقب فوراً بدون جهاز تنفس لسحب زميله', 'ضخ غاز النيتروجين داخل الوعاء'],
          optsEn: ['Forbid unplanned entry, deploy certified Confined-Space Rescue team on SCBA/supplied air with retrieval tripod & continuous gas monitoring', 'Have the standby attendant jump in without SCBA to pull him out', 'Purge the vessel with nitrogen while the worker is inside'],
          ans: 0,
          whyAr: 'أكثر من 60% من وفيات الأماكن المحصورة تقع لمنقذين دخلوا بدون SCBA؛ الدخول يتم فقط بفرقة إنقاذ مجهزة (NFPA 1670 / 350).',
          whyEn: 'Over 60% of confined-space fatalities are would-be rescuers entering without SCBA; only equipped rescue teams enter (NFPA 1670 / 350).'
        },
        {
          stageAr: 'الحقنة 2 · عدم الاستجابة لنداء الحصر (PAR)', stageEn: 'Inject 2 · Missed PAR Roll Call & MAYDAY',
          qAr: 'أثناء الإنقاذ، لم تستجب فرقة BA-1 لنداء الحصر وانخفض ضغط الهواء تحت 55 بار. ما القرار الفوري؟',
          qEn: 'Attack Team BA-1 fails to answer PAR roll call and cylinder pressure drops below 55 bar. Immediate action?',
          optsAr: ['إعلان حالة MAYDAY، إخلاء القناة اللاسلكية للطوارئ، ودفع فرقة التدخل السريع (RIC/RIT) الجاهزة بـ SCBA مع أسطوانة هواء إضافية (RIT Pack)', 'إرسال فرد واحد بدون جهاز تنفس للبحث عنهم بسرعة', 'الانتظار حتى انتهاء المهمة ثم البحث عنهم'],
          optsEn: ['Declare MAYDAY, clear tactical radio channel, and deploy the dedicated Rapid Intervention Crew (RIC/RIT) with spare RIT air pack', 'Send a single responder without SCBA to run inside and check', 'Wait until operations finish before checking accountability'],
          ans: 0,
          whyAr: 'يتطلب معيار NFPA 1500 / 1561 تفعيل بروتوكول MAYDAY ودفع فرقة التدخل السريع (RIC) فوراً مع منع الدخول الفردي.',
          whyEn: 'NFPA 1500 / 1561 mandates immediate MAYDAY declaration and RIC deployment while strictly prohibiting freelance single entry.'
        },
        {
          stageAr: 'الحقنة 3 · استخراج المصاب وتأمين الهواء', stageEn: 'Inject 3 · Air Transfill & Tripod Extraction',
          qAr: 'عثر فريق RIT على الإطفائي المصاب وضغط أسطوانته 20 بار. ما الإجراء الصحيح؟',
          qEn: 'The RIT crew locates the downed firefighter with 20 bar remaining. What is the correct procedure?',
          optsAr: ['توصيل حقيبة هواء الطوارئ (RIT Universal Air Connection)، تثبيته بحزام الاستخراج على الونش الثلاثي، وسحبه للخارج', 'نزع قناع التنفس عنه داخل الجو السام', 'تركه والعودة لإحضار نقالة عادية'],
          optsEn: ['Connect the RIT emergency air supply (UAC/RIC coupling), secure harness to the retrieval tripod winch, and hoist to fresh air', 'Remove his SCBA facepiece inside the IDLH atmosphere', 'Leave him alone to go fetch a stretcher'],
          ans: 0,
          whyAr: 'تزويد الهواء الفوري عبر وصلة RIC/UAC داخل النطاق الخطير (IDLH) قبل الرفع يحفظ حياة المصاب (NFPA 1407).',
          whyEn: 'Immediate emergency air transfill in the IDLH atmosphere prior to mechanical tripod extraction saves the wearer (NFPA 1407).'
        }
      ]
    },
    {
      id: 'jet-fire-esd',
      ar: '4. حريق اللهب النفاث لضواغط الغاز وعزل صمامات الطوارئ ESD', en: '4. High-Pressure Compressor Flange Jet Fire & ESD Isolation',
      questions: [
        {
          stageAr: 'الحقنة 1 · لهب نفاث يضرب أوعية الضغط', stageEn: 'Inject 1 · Jet Flame Impingement on Vessels',
          qAr: 'لهب نفاث عالي الضغط يضرب هيكل قطار التسييل 1 وصمام العزل لم يُغلق بعد. كيف توجه فرق الإطفاء؟',
          qEn: 'A high-pressure refrigerant jet fire is impinging on Train 1 vessels while ESD isolation is in progress. Your command?',
          optsAr: ['تبريد الأوعية والهياكل المعرضة للهب بكثافة (مدافع + رشاشات Deluge) لمنع انفجار BLEVE ريثما يكتمل العزل والتفريغ للشعلة', 'إطفاء اللهب النفاث فوراً بالمسحوق الكيميائي الجاف قبل إغلاق صمام الغاز', 'إيقاف مضخات الإطفاء لتوفير المياه'],
          optsEn: ['Apply intensive exposure cooling (monitors + deluge ≥ 10 L/min·m²) on impinged vessels to prevent BLEVE while completing ESD isolation & blowdown', 'Extinguish the jet flame immediately with dry chemical powder before fuel isolation completes', 'Shut down fire water pumps'],
          ans: 0,
          whyAr: 'لا تطفئ لهب الغاز المتدفق قبل إيقاف المصدر لمنع تكون سحابة غاز متفجرة (VCE)؛ الأولوية لتبريد الأوعية وعزل الوقود (NFPA 59A / ERG 115).',
          whyEn: 'Never extinguish a pressurized gas jet fire before isolating fuel flow, or an explosive vapor cloud will form (NFPA 59A / ERG 115).'
        },
        {
          stageAr: 'الحقنة 2 · تفعيل التفريغ الطارئ للشعلة (Blowdown)', stageEn: 'Inject 2 · ESD-2 Depressuring to Flare',
          qAr: 'أُغلقت صمامات العزل ESD، لكن الضغط داخل المقطع المعزول ما زال 45 بار. ما الخطوة التالية؟',
          qEn: 'ESD block valves have closed, but trapped inventory remains at 45 bar feeding the jet fire. Next step?',
          optsAr: ['تأكيد فتح صمامات التفريغ الطارئ (BDV Blowdown) إلى الشعلة لتخفيض الضغط مع استمرار التبريد المائي', 'إيقاف التبريد المائي فور إغلاق صمام العزل', 'الاقتراب لفتح الشفة المشتعلة بالمفاتيح'],
          optsEn: ['Confirm Emergency Depressuring Valves (BDV) open to the flare stack while maintaining continuous deluge cooling until pressure drops', 'Stop cooling water as soon as the block valve closes', 'Approach the burning flange with hand wrenches'],
          ans: 0,
          whyAr: 'تفريغ الغاز المحبوس إلى الشعلة يقلل زمن تعرض الأوعية للهب النفاث ويمنع انهيار المعدن تحت الضغط (API 521).',
          whyEn: 'Blowing down trapped inventory to flare rapidly reduces vessel internal stress and flame impingement duration (API 521).'
        },
        {
          stageAr: 'الحقنة 3 · الإخماد النهائي وحريق الزيت الثانوي', stageEn: 'Inject 3 · Lube Oil Skid Secondary Fire',
          qAr: 'انخفض ضغط الغاز للصفر وبقي حريق في حوض زيت التزييت أسفل الضاغط. كيف تخمده؟',
          qEn: 'Gas pressure has bled down and only a secondary lube-oil pool fire remains under the compressor skid. How do you extinguish it?',
          optsAr: ['تطبيق رغوة AFFF 3% والبودرة الجافة لإخماد حريق الزيت مع فحص الكاميرا الحرارية (TIC) لمنع إعادة الاشتعال', 'ترك حريق الزيت يشتعل دون تدخل', 'نزع أجهزة التنفس داخل الدخان الكثيف'],
          optsEn: ['Blanket the lube-oil skid with AFFF 3% foam and dry chemical, then verify cool-down with Thermal Imaging Camera (TIC)', 'Leave the oil fire burning unattended', 'Remove SCBA inside heavy hydrocarbon smoke'],
          ans: 0,
          whyAr: 'بعد عزل الغاز تماماً يُخمد حريق الزيت الثانوي بالرغوة مع التأكد بالكاميرا الحرارية من برودة الأسطح المعدنية.',
          whyEn: 'Once pressurized gas is isolated, extinguish secondary oil fires with AFFF foam and confirm metal cool-down via TIC.'
        }
      ]
    },
    {
      id: 'substation-loto',
      ar: '5. حريق محولات الجهد العالي وبروتوكول العزل الكهربائي LOTO', en: '5. High-Voltage Substation Transformer Fire & LOTO Protocol',
      questions: [
        {
          stageAr: 'الحقنة 1 · إنذار حريق في المحطة الفرعية SS-1', stageEn: 'Inject 1 · Substation SS-1 Fire & Clean-Agent Trip',
          qAr: 'انطلق إنذار الحريق ونظام الإطفاء بالغاز النظيف (FM-200) في غرفة القواطع 11kV. ما أول إجراء؟',
          qEn: 'Fire alarm and FM-200 clean-agent discharge trigger in the 11kV switchgear room at Substation SS-1. First action?',
          optsAr: ['إبقاء أبواب الغرفة مغلقة للحفاظ على تركيز غاز الإطفاء، والتنسيق مع مهندس الكهرباء لفصل القواطع الرئيسية وتطبيق العزل LOTO', 'فتح جميع الأبواب والنوافذ فوراً ودخول الغرفة بخرطوم مياه', 'الدخول بدون SCBA أثناء تفريغ الغاز'],
          optsEn: ['Keep room doors closed for clean-agent hold time, and coordinate with Senior Electrical Engineer to trip incoming feeders & apply LOTO', 'Prop open all doors immediately and spray solid water streams on live 11kV busbars', 'Enter the room without SCBA during gas discharge'],
          ans: 0,
          whyAr: 'الحفاظ على زمن احتجاز الغاز النظيف وفصل التغذية الكهربائية (LOTO) ضروري لمنع الصعق الكهربائي وإعادة الاشتعال (NFPA 70E / 2001).',
          whyEn: 'Maintaining clean-agent soak time and verifying LOTO de-energization prevents arc-flash electrocution and re-ignition (NFPA 70E / 2001).'
        },
        {
          stageAr: 'الحقنة 2 · حريق حوض زيت المحول الخارجي', stageEn: 'Inject 2 · Outdoor Transformer Oil Bund Fire',
          qAr: 'تم تأكيد فصل الكهرباء وتأريض المحول الخارجي المشتعل. كيف تسيطر على حريق زيت المحول؟',
          qEn: 'Electrical isolation and grounding of the outdoor power transformer are confirmed. How do you extinguish the transformer bund oil fire?',
          optsAr: ['تطبيق رغوة AFFF 3% على حوض الزيت ورذاذ الماء المشتت (Water Fog) لتبريد جسم المحول مع ارتداء SCBA كامل', 'استخدام تيار ماء مستقيم قبل فصل الكهرباء', 'الاقتراب بدون معدات وقاية من دخان الزيوت العازلة'],
          optsEn: ['Apply AFFF 3% foam blanket over the oil containment bund and water fog spray on the transformer casing in full SCBA', 'Use a solid water stream before de-energization is confirmed', 'Breathe transformer oil smoke without SCBA'],
          ans: 0,
          whyAr: 'بعد تأكيد العزل الكهربائي، تخمد الرغوة حوض الزيت بينما يبرد رذاذ الماء ملفات المحول بأمان (NFPA 15 / 850).',
          whyEn: 'Once de-energized, AFFF foam smothers the bund oil pool while water spray cools the transformer core (NFPA 15 / 850).'
        },
        {
          stageAr: 'الحقنة 3 · تهوية غرفة القواطع بعد الإخماد', stageEn: 'Inject 3 · Post-Fire Overhaul & Arc Byproducts',
          qAr: 'انطفأ الحريق داخل غرفة القواطع. ما الإجراء الآمن قبل السماح لفنيي الكهرباء بالدخول؟',
          qEn: 'The switchgear fire is out. What is required before allowing electrical technicians inside?',
          optsAr: ['تهوية الغرفة بمراوح سحب الدخان، قياس الغازات السامة (CO / HF) والأكسجين، وفحص النقاط الساخنة بالكاميرا الحرارية', 'إدخال الفنيين فوراً وسط الدخان والغازات المتحللة', 'إعادة توصيل التيار الكهربائي قبل التفتيش'],
          optsEn: ['Mechanically ventilate decomposition gases (CO/HF), verify atmosphere with multi-gas detector, and scan busbars with TIC', 'Send unmasked technicians into the smoke immediately', 'Re-energize the switchgear before inspection'],
          ans: 0,
          whyAr: 'تحلل غازات الإطفاء والعوازل بالقوس الكهربائي ينتج فلوريد الهيدروجين (HF) السام؛ تجب التهوية والقياس أولاً (NFPA 2001).',
          whyEn: 'Arc decomposition of clean agents and insulation produces toxic HF and CO; mechanical ventilation and gas clearance are mandatory (NFPA 2001).'
        }
      ]
    },
    {
      id: 'sour-gas-h2s',
      ar: '6. انحراف سحابة غاز H₂S السام وإخلاء نقاط التجمع', en: '6. Sour Gas (H₂S) Plume Shift & Downwind Muster Evacuation',
      questions: [
        {
          stageAr: 'الحقنة 1 · تسرب مكثفات حامضية وغاز H₂S', stageEn: 'Inject 1 · Sour Condensate & H₂S Release at Slug Catcher',
          qAr: 'رصدت الكواشف غاز كبريتيد الهيدروجين (H₂S > 50 ppm) عند مصيدة السوائل (Slug Catcher). ما أول إجراء؟',
          qEn: 'Detectors alarm at >50 ppm H₂S near the Slug Catcher (Grid D5). What is your immediate command?',
          optsAr: ['إلزام جميع الفرق بارتداء SCBA بضغط إيجابي فوراً، عزل المصدر، وتحديد منطقة عزل أولية وإجراء حماية باتجاه الرياح وفق دليل ERG 117', 'الاعتماد على حاسة الشم لتحديد مكان التسرب', 'الدخول بكمامات غبار ورقية'],
          optsEn: ['Mandate positive-pressure SCBA for all responders, trip ESD isolation, and establish ERG Guide 117 isolation & downwind protective zones', 'Rely on sense of smell to track the H₂S concentration', 'Use paper dust masks for entry'],
          ans: 0,
          whyAr: 'غاز H₂S يشل حاسة الشم سريعاً ويسبب الوفاة الفورية بتركيزات عالية؛ لا يُدخل إلا بـ SCBA ضغط إيجابي (ERG 117).',
          whyEn: 'H₂S rapidly deadens olfactory nerves and causes instant knockdown at high ppm; positive-pressure SCBA is mandatory (ERG 117).'
        },
        {
          stageAr: 'الحقنة 2 · انقلاب اتجاه الرياح نحو الطريق الرئيسي', stageEn: 'Inject 2 · 45° Wind Shift Across Access Route',
          qAr: 'تحولت الرياح 45° وأصبح طريق الوصول الأساسي داخل مسار سحابة H₂S. ماذا تأمر؟',
          qEn: 'A sudden 45° wind shift places the primary avenue inside the downwind H₂S plume. Your order?',
          optsAr: ['إغلاق الطريق المعرّض على الخريطة التكتيكية، نقل نقطة التمركز (ICP) إلى موقع جديد عكس الرياح، وتحويل الآليات لمسار بديل آمن', 'إبقاء الآليات على الطريق المعرض للسحابة', 'إيقاف أجهزة الكشف لإسكات الإنذار'],
          optsEn: ['Close the exposed road on the CAD map, relocate ICP/staging upwind/crosswind, and reroute apparatus via safe perimeter avenues', 'Keep apparatus parked inside the toxic plume', 'Turn off gas detectors to silence alarms'],
          ans: 0,
          whyAr: 'تغير الرياح يستوجب إعادة تموضع القيادة وإغلاق الطرق الواقعة تحت الرياح فوراً لمنع تعرض الفرق للغاز السام.',
          whyEn: 'Wind shifts require immediate upwind relocation of staging/ICP and roadblocks on downwind avenues.'
        },
        {
          stageAr: 'الحقنة 3 · استخدام ستائر المياه والتطهير', stageEn: 'Inject 3 · Water Spray Knockdown & Decon Corridor',
          qAr: 'كيف تقلل انتشار الأبخرة الحامضية وتتعامل مع فرقة HazMat بعد خروجها؟',
          qEn: 'How do you knock down acid-gas vapors and process the HazMat entry team upon exit?',
          optsAr: ['استخدام ستائر رذاذ المياه (Water Fog Curtains) لتشتيت الأبخرة بعيداً عن الأفراد، وتمرير الفرقة عبر ممر التطهير ثلاثي المراحل قبل نزع SCBA', 'نزع البدلة الكيميائية وقناع SCBA داخل المنطقة الساخنة', 'صرف مياه التلوث بدون احتواء'],
          optsEn: ['Deploy downwind water-fog curtains to disperse vapors and route the Level-A team through the 3-stage Decon Corridor before doffing SCBA', 'Remove Level-A suit and SCBA inside the Hot Zone', 'Skip decontamination'],
          ans: 0,
          whyAr: 'ستائر الرذاذ تحد من تركيز السحابة، والتطهير الكامل قبل خلع SCBA يمنع التسمم الثانوي (NFPA 472).',
          whyEn: 'Fog curtains knock down vapor concentration, and full decontamination prior to SCBA removal prevents secondary exposure (NFPA 472).'
        }
      ]
    },
    {
      id: 'marine-jetty-perc',
      ar: '7. طوارئ انفصال ذراع التحميل البحري PERC لناقلة الغاز', en: '7. Marine LNG Carrier Manifold PERC Breakaway Emergency',
      questions: [
        {
          stageAr: 'الحقنة 1 · انحراف الناقلة وتفعيل ESD-2 / PERC', stageEn: 'Inject 1 · Vessel Drift & PERC Emergency Release',
          qAr: 'تحركت ناقلة الغاز على الرصيف البحري وانفصل ذراع التحميل عبر صمام PERC مع انسكاب LNG على سطح الرصيف. ما أول أمر؟',
          qEn: 'Excessive vessel surge triggers Powered Emergency Release Coupler (PERC) breakaway at the Marine Jetty with cryogenic spill. First command?',
          optsAr: ['تأكيد إغلاق صمامات ESD-1/ESD-2 بين الشاطئ والناقلة، تفعيل ستائر المياه المروحية لحماية قشر الناقلة من التصدع الهش، وإغلاق الرصيف', 'إرسال أفراد بدون وقاية مبردة لربط الذراع يدوياً', 'تشغيل محركات قوارب عادية داخل سحابة البخار'],
          optsEn: ['Confirm shore-to-ship ESD-1/ESD-2 closure, activate jetty water curtains to protect the ship hull from brittle cryogenic fracture, and isolate the jetty', 'Send un-suited deckhands into the liquid spill', 'Run non-intrinsically safe boats into the vapor cloud'],
          ans: 0,
          whyAr: 'تلامس سائل LNG (-162°C) مع فولاذ السفينة العادي يسبب تصدعاً هشاً فورياً؛ ستائر المياه تحمي بدن الناقلة (SIGTTO / NFPA 59A).',
          whyEn: 'Cryogenic LNG (-162°C) causes immediate brittle fracture of carbon-steel ship hulls; water curtains protect the hull plating (SIGTTO / NFPA 59A).'
        },
        {
          stageAr: 'الحقنة 2 · التنسيق البحري على قناة VHF 16', stageEn: 'Inject 2 · Ship-Shore Link & Tug Standby',
          qAr: 'ما الإجراء التنسيقي الإلزامي مع قبطان الناقلة وقاطرات الإسناد البحري؟',
          qEn: 'What marine coordination is required with the LNG Carrier Master and harbor tugs?',
          optsAr: ['التواصل عبر القناة البحرية VHF 16 وقناة الطوارئ لإعلان منطقة حظر ملاحي حول الرصيف ووضع قاطرات الإطفاء البحرية عكس الرياح', 'قطع الاتصال اللاسلكي مع الناقلة', 'السماح للسفن الأخرى بالمرور داخل السحابة البخارية'],
          optsEn: ['Establish ship-shore comms on Marine VHF Ch 16 / tactical channel, enforce a marine exclusion zone, and stage fire-fighting tugs upwind', 'Cut off radio communications with the vessel Master', 'Allow passing vessels through the downwind vapor cloud'],
          ans: 0,
          whyAr: 'التنسيق الموحد بين قيادة الرصيف وقبطان الناقلة وقاطرات الإطفاء يمنع اشتعال السحابة فوق الماء ويؤمن سلامة الطاقم (SIGTTO).',
          whyEn: 'Unified ship-shore ICS command and upwind tug staging prevent vapor ignition over water and secure marine egress (SIGTTO).'
        },
        {
          stageAr: 'الحقنة 3 · السيطرة على حوض التجميع بالرصيف', stageEn: 'Inject 3 · Jetty Impoundment Sump Foam Blanket',
          qAr: 'تصرف سائل الـ LNG المنسكب إلى حوض التجميع الخرساني بالرصيف. كيف تتحكم في معدل التبخر؟',
          qEn: 'Spilled LNG drains into the concrete jetty impoundment sump. How do you control vapor generation?',
          optsAr: ['تفعيل مولدات الرغوة عالية التمدد في حوض التجميع ومراقبة تركيز الغاز (% LFL) حتى يتلاشى البخار تماماً', 'ضخ مياه البحر مباشرة داخل حوض سائل الـ LNG', 'دخول الحوض قبل عودة قراءات الغاز إلى 0% LFL'],
          optsEn: ['Activate the sump high-expansion foam generators and monitor downwind % LFL until all cryogenic liquid has safely vaporized', 'Pump seawater directly into the cryogenic sump', 'Enter the sump pit before gas detectors read 0% LFL and 20.9% O₂'],
          ans: 0,
          whyAr: 'الرغوة عالية التمدد في حوض الرصيف تحد من مدى السحابة البخارية، ولا يُرفع الطوق إلا بعد تأكيد 0% LFL.',
          whyEn: 'High-expansion foam in the jetty sump minimizes downwind LFL distance; cordon remains until 0% LFL is verified.'
        }
      ]
    },
    {
      id: 'mci-triage',
      ar: '8. فرز الإصابات المتعددة (START) وتأمين ممر الإخلاء الطبي', en: '8. Multi-Casualty Blast Triage (START) & Medevac Corridor',
      questions: [
        {
          stageAr: 'الحقنة 1 · تأمين الموقع قبل دخول المسعفين', stageEn: 'Inject 1 · Scene Safety & Warm-Zone Extraction',
          qAr: 'وقع انفجار محدود وأسفر عن 6 مصابين قرب حدود المنطقة الدافئة. ما القاعدة الأولى قبل إدخال طاقم الإسعاف AMB-1؟',
          qEn: 'A flash fire injures 6 workers near the process perimeter. What is the first rule before committing Ambulance AMB-1 medics?',
          optsAr: ['قيام فرق الإطفاء والإنقاذ المزودة بـ SCBA بسحب المصابين من المنطقة الساخنة وتطهيرهم، بينما يتمركز الإسعاف ونقطة الفرز في المنطقة الباردة عكس الرياح', 'إدخال سيارة الإسعاف والمسعفين بدون SCBA مباشرة داخل منطقة الغاز والدخان', 'ترك المصابين داخل المنطقة الساخنة دون إنقاذ'],
          optsEn: ['SCBA-equipped fire/rescue teams extract casualties from Hot/Warm zones to the Cold-Zone Triage Point upwind where AMB-1 is staged', 'Drive Ambulance AMB-1 and unmasked medics directly into the Hot Zone vapor cloud', 'Delay extraction until paperwork is completed'],
          ans: 0,
          whyAr: 'المسعفون وسيارات الإسعاف يتمركزون دائماً في المنطقة الباردة الآمنة؛ فرق الإنقاذ بـ SCBA هي المسؤولة عن الاستخراج من منطقة الخطر (NFPA 1561).',
          whyEn: 'EMS units and Triage stage strictly in the upwind Cold Zone; only SCBA-protected rescue crews operate in Hot/Warm zones (NFPA 1561).'
        },
        {
          stageAr: 'الحقنة 2 · تطبيق نظام فرز الإصابات START', stageEn: 'Inject 2 · START Triage Priority Classification',
          qAr: 'أثناء الفرز: مصاب يتنفس > 30 نفس/دقيقة وحروق شديدة بالوجه، ومصاب آخر يمشي ولديه جرح سطحي بالذراع. كيف تصنفهما؟',
          qEn: 'Using START triage: Casualty A has respirations >30/min and airway burns; Casualty B is walking with a minor forearm laceration. Tags?',
          optsAr: ['المصاب (أ) بطاقة حمراء فورية (Immediate Red) له الأولوية القصوى في الإخلاء، والمصاب (ب) بطاقة خضراء (Minor Green)', 'إعطاء المصاب (ب) الذي يمشي الأولوية الأولى في سيارة الإسعاف وترك المصاب (أ)', 'تصنيف الجميع باللون الأسود'],
          optsEn: ['Casualty A = RED (Immediate Priority 1 evacuation); Casualty B = GREEN (Walking Wounded / Minor Priority 3)', 'Transport Casualty B first because he is walking and loudest', 'Tag both as Delayed Yellow'],
          ans: 0,
          whyAr: 'في نظام START، اضطراب التنفس (>30/دقيقة) أو حروق مجرى الهواء تُصنف أحمر فوري (Immediate)، بينما القادر على المشي يُصنف أخضر.',
          whyEn: 'Under START triage, respiration >30/min or airway compromise is tagged RED (Immediate), while walking wounded are tagged GREEN.'
        },
        {
          stageAr: 'الحقنة 3 · تأمين ممر الإخلاء الطبي (Medevac Corridor)', stageEn: 'Inject 3 · Dedicated Medevac Egress Route',
          qAr: 'الطريق الأقرب للبوابة مغلق بخرطوم إمداد مياه قطر 100 ملم. كيف تؤمن خروج سيارات الإسعاف؟',
          qEn: 'A 100mm supply hose blocks Avenue 30. How do you maintain an unobstructed Medevac egress corridor?',
          optsAr: ['تخصيص مسار دخول وخروج مستقل للإسعاف عبر الجادة الخلفية المفتوحة إلى العيادة/البوابة مع تركيب جسور عبور خراطيم (Hose Ramps)', 'القيادة بسيارة الإسعاف بسرعة فوق خراطيم الإطفاء المضغوطة', 'إيقاف ضخ المياه عن الحريق لطي الخراطيم'],
          optsEn: ['Designate a dedicated one-way upwind Medevac corridor via unobstructed avenues and deploy hose bridges/ramps where crossings exist', 'Drive ambulances directly over charged fire hoses without ramps', 'Shut down fire water supply lines during active fire attack'],
          ans: 0,
          whyAr: 'القيادة فوق الخراطيم المضغوطة يتلفها ويقطع المياه عن فرق الهجوم؛ يجب تخصيص ممر إخلاء طبي مفتوح أو استخدام جسور الخراطيم.',
          whyEn: 'Driving over charged hoses ruptures lines and endangers interior crews; dedicated Medevac lanes and hose ramps are mandatory.'
        }
      ]
    }
  ];

  const simState = {
    on: false,
    paused: false,
    scIdx: 0,
    speed: 5,
    vt: 0,
    score: null, answers: new Map(), orders: new Map(), decisionResult: null, wx: null,
    dynWx: false,
    sound: true,
    tab: 'dir',
    dec: null,
    log: [],
    quizIdx: 0,
    quizStep: 0,
    quizScore: 0,
    quizTotal: 0,
  };
  function fmtMmSs(sec) {
    const s = Math.max(0, Math.floor(sec));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function weatherState() {
    if (!location.hash.startsWith('#/simulation')) return A.S;
    simState.wx ??= {...A.S.wx};
    return simState;
  }
  function resetAssessment() {
    Object.assign(simState,{quizStep:0,quizTotal:0,quizScore:0,
      score:null,response640:A.response640?.initial(),decisionResult:null,wx:{...A.S.wx}});
    simState.answers.clear();
    simState.orders.clear();
  }
  const questionKey = () => simState.quizIdx + ':' + simState.quizStep;
  function optionOrder(key, options) {
    if (!simState.orders.has(key)) {
      const order = options.map((_,i)=>i);
      for (let i=order.length-1;i>0;i--) {
        const j = Math.floor(Math.random()*(i+1));
        [order[i],order[j]]=[order[j],order[i]];
      }
      simState.orders.set(key,order);
    }
    return simState.orders.get(key);
  }
  const scoreLabel = () => simState.score == null ? '—' : simState.score + '% · ' + simGrade();
  function simGrade() {
    if (simState.score == null) return '';
    const sc = simState.score;
    return sc >= 90 ? 'A' : sc >= 75 ? 'B' : sc >= 60 ? 'C' : 'D';
  }
  function simLog(msg) {
    const stamp = 'T+' + fmtMmSs(simState.vt);
    simState.log.unshift({ t: stamp, msg });

  }
  // No matching question bank for flare or slug catcher. Require explicit selection.
  const scenarioQuiz = [0,3,-1,6,-1,4];
  function activateSimScenario(idx) {
    const sc = SIM_SCENARIOS[idx] || SIM_SCENARIOS[0];
    simState.scIdx = sc.idx;
    simState.quizIdx = scenarioQuiz[sc.idx];
    simState.quizStep = 0;
    A.render();

  }
  function simStart() {
    if (simState.on) return;
    fleet612=null;
    const info=A.computeShiftAt(Date.now());
    simState.period637=info.shiftCode;
    simState.roster637=(A.staff.team(info)?.present||[]).map(({id,name,badge})=>({id,name,badge}));
    simState.run68=DB.uid('sim');simState.saved68=false;
    simState.on = true;
    simState.paused = false;
    simState.vt = 0;
    resetAssessment();
    simState.dec = null;
    simState.log = [];
    simLog('▶ '+SIM_SCENARIOS[simState.scIdx][A.prefs.lang==='ar'?'ar':'en']);

  }
  A.launchSimScenario = (scIdx) => {
    if (simState.on) return A.go('simulation');
    simState.scIdx = Number(scIdx) || 0;
    simState.quizIdx=scenarioQuiz[simState.scIdx];
    simState.tab = 'dir';
    location.hash = '#/simulation';
    setTimeout(() => { simStart(); A.render(); }, 60);
  };
  A.launchSimQuiz = (qzIdx) => {
    simState.quizIdx = Number(qzIdx) || 0;
    simState.quizStep = 0;
    simState.tab = 'quiz';
    if (!simState.on) simStart();
    location.hash = '#/simulation';
    A.render();
  };
  function simReset() {
    simState.reduction639=0;
    simState.quizIdx=scenarioQuiz[simState.scIdx];
    fleet612=null;simState.run68=null;simState.saved68=false;
    simState.on = false;
    simState.paused = false;
    simState.vt = 0;
    resetAssessment();
    simState.dec = null;
    simState.log = [];
    const d = doc(), V = v4();
    if (d && d.getElementById('clr')) d.getElementById('clr').click();
    if (V) {
      V.PINS.close.length = 0;
      V.PINS.cas.length = 0;
      V.HO.clear();
      V.pinChanged('Simulation reset');
    }
    clearUnits();
    resetSvg();
    syncAllMapHud();
  }
  function simTriggerInject(kind) {
    if (!simState.on || simState.paused) return;

    const sc = SIM_SCENARIOS[simState.scIdx] || SIM_SCENARIOS[0];
    if (kind === 'wind') {
      const wx = weatherState().wx;
      const nw = (wx.dir + 45) % 360;
      const ns = Math.min(45, wx.spd + 6);
      simState.wx = {...wx,dir:nw,spd:ns};
      const wb = $('#teleWindTxt'); if (wb) wb.textContent = A.wxText();
      drawWindOnMap();
      if (dHasCordon()) drawCordon(sc.x, sc.y);
      simLog('🌬 ' + A.wxText());
      A.toast('🌬 ' + t('sim_inj_wind'), 'info');
    current?.options.windChange(nw);syncSimUI();return;

    } else if (kind === 'dec') {
      if (simState.decisionResult !== null) return;
      const dk = ['lng','proc','flare','jetty','slug','substation'][sc.idx];
      simState.dec = { key: dk, data: SIM_DECISIONS[dk] };
      simState.tab = 'dir';
      simLog('🧭 ' + t('sim_inj_dec'));
    }
    syncAllMapHud();
  }
  setInterval(() => {
    if (!location.hash.startsWith("#/simulation") || !simState.on || simState.paused) return;
    const dt = simState.speed;
    if(current?.options.isHeld?.())return;
    simState.vt += dt;
    if(current?.options.visual639)A.response640.advance(simState,current.options.visual639(),dt,simLog);
    const value=$('#aerialMap')?.contentDocument?.getElementById('drillStatus')?.textContent;
    if(value&&$('#simKpiFg'))$('#simKpiFg').textContent=value;
    if(simState.tab==='disp')renderSimConsole();
    if (simState.dynWx && simState.vt > 0 && simState.vt % 90 === 0) {
      const nw = ((weatherState().wx ? weatherState().wx.dir : 315) + 23) % 360;
      weatherState().wx = Object.assign({}, weatherState().wx || { temp: 34, stab: 'D' }, { dir: nw });
      drawWindOnMap();
      current?.options.windChange(nw);
      simLog('🌬 Dynamic Weather: Wind veered to ' + degToCard(nw) + ' (' + nw + '°)');
    }
    const clk = $('#simKpiClock'); if (clk) clk.textContent = 'T+' + fmtMmSs(simState.vt);
  }, 1000);

  function renderSimConsole() {
    const host = $('#simConsoleBody'); if (!host) return;
    const isAr = A.prefs.lang === 'ar';
    const d = doc(), V = v4();
    const tab = simState.tab || 'dir';
    if (tab === 'dir') {
      const decHtml = simState.dec ? (
        '<div class="sim-decision-card">' +
          '<div class="row between"><b>🧭 ' + esc(isAr ? 'قرار تدريبي للمناقشة' : 'Practice decision for discussion') + '</b></div>' +
          '<p style="margin:0;font-weight:700">' + esc(simState.dec.data.q[isAr ? 0 : 1]) + '</p>' +
          optionOrder("decision",simState.dec.data.opts).map(i => '<button type="button" class="sim-opt-btn" data-act="simdec" data-idx="' + i + '">' + esc(simState.dec.data.opts[i][isAr ? 0 : 1]) + '</button>').join('') +
        '</div>'
      ) : '';
      const outHtml='<p>'+scenarioSites[simState.scIdx]+'</p>';

      host.innerHTML =
        decHtml +
        '<div><b class="muted sm">' + esc(t('sim_inj_title')) + '</b>' +
        '<div class="sim-inject-grid" style="margin-top:6px">' +
          '<button type="button" class="sim-inj-btn" data-act="siminj" data-inj="wind">' + esc(t('sim_inj_wind')) + '</button>' +
          (simState.decisionResult === null ? '<button type="button" class="sim-inj-btn" data-act="siminj" data-inj="dec">' + esc(t('sim_inj_dec')) + '</button>' : '') +

        '</div></div>' +
        outHtml;
    } else if (tab === 'disp') {
      host.textContent=$('#aerialMap')?.contentDocument?.getElementById('drillStatus')?.textContent||'—';

    } else if (tab === 'quiz') {
      if(simState.quizIdx===-1){
        host.innerHTML='<label>'+esc(isAr?'لا توجد حزمة أسئلة مطابقة. اختر موضوعًا مستقلًا اختياريًا.':'No matching quiz. Choose a separate optional topic.')+
          '<select id="simQuizSelect"><option value="">—</option>'+QUIZ_BANK.map((b,i)=>'<option value="'+i+'">'+esc(isAr?b.ar:b.en)+'</option>').join('')+'</select></label>';
        host.querySelector('select').onchange=e=>{simState.quizIdx=Number(e.target.value);renderSimConsole()};
        return;
      }
      const qSc = QUIZ_BANK[simState.quizIdx] || QUIZ_BANK[0];
      const qObj = qSc.questions[simState.quizStep] || qSc.questions[0];
      host.innerHTML =
        '<div><b>🎯 ' + esc(t('sim_quiz_title')) + '</b>' +
        '<div class="row wrap" style="margin-top:6px">' +
          '<select id="simQuizSelect" class="grow">' +
            QUIZ_BANK.map((b, i) => '<option value="' + i + '"' + (i === simState.quizIdx ? ' selected' : '') + '>' + esc(isAr ? b.ar : b.en) + '</option>').join('') +
          '</select>' +
          '<span class="bd bd-info">' + (isAr?'الصحيحة من المجاب عنها':'Correct / answered') + ' ' + simState.quizScore + ' / ' + simState.quizTotal + '</span>' +
        '</div>' +
        '<div class="card" style="margin-top:8px;background:var(--navy)">' +
          '<div class="row between"><span class="bd bd-warn">' + esc(isAr ? qObj.stageAr : qObj.stageEn) + '</span><span class="muted sm">' + (simState.quizStep + 1) + ' / ' + qSc.questions.length + '</span></div>' +
          '<p style="font-weight:700;margin:8px 0">' + esc(isAr ? qObj.qAr : qObj.qEn) + '</p>' +
          '<div style="display:grid;gap:6px">' +
            optionOrder(questionKey(),qObj.optsEn).map(idx =>
              '<button type="button" class="sim-opt-btn" data-act="quizpick" ' + (!simState.on || simState.paused || simState.answers.has(questionKey()) ? 'disabled ' : '') + 'data-idx="' + idx + '">' + esc((isAr?qObj.optsAr:qObj.optsEn)[idx]) + '</button>'
            ).join('') +
          '</div>' +
          (simState.answers.has(questionKey()) ? '<div class="bn info" style="margin-top:8px">' + (simState.answers.get(questionKey()) ? '✅ ' : '⚠️ ') + esc(isAr?qObj.whyAr:qObj.whyEn) + '</div>' : '') +
          '<div class="row between wrap" style="margin-top:10px">' +
            '<button type="button" class="btn sm" data-act="quiznext">' + esc(t('sim_quiz_next')) + '</button>' +
            '<button type="button" class="btn sm pri" data-act="quizsave" ' + (!simState.on || !simState.quizTotal ? 'disabled' : '') + '>' + esc(t('sim_quiz_save')) + '</button>' +
          '</div>' +
        '</div></div>';
      const qs = $('#simQuizSelect');
      if (qs) qs.onchange = () => { simState.quizIdx = Number(qs.value) || 0; simState.quizStep = 0; renderSimConsole(); };
    } else if (tab === 'debrief') {
      const gr = simGrade();
      const v4Logs = (V && V.LOG) ? V.LOG.slice().reverse() : [];
      host.innerHTML =
        '<div><div class="row between wrap"><b>📊 ' + esc(t('sim_debrief_title')) + '</b>' +
        '<span class="bd ' + (gr === 'A' ? 'bd-ok' : gr === 'B' ? 'bd-info' : 'bd-warn') + '" style="font-size:14px">' + scoreLabel() + '</span></div>' +
        '<div class="row wrap" style="margin-top:8px">' +
        (A.training68.canRecord() && simState.run68 && A.training68.canReview() ? '<button type="button" class="btn sm pri" data-act="simsendaar">' + esc(t('sim_send_aar')) + '</button>'  : '') +
        (A.training68.canRecord() && simState.run68 && !simState.saved68 ? '<button type="button" class="btn sm" data-act="simsavedrill">' + esc(t('sim_save_drill')) + '</button>'  : '') +
          '<button type="button" class="btn sm" data-act="iapmodal">' + esc(t('iap_btn')) + '</button>' +
        '</div>' +
        '<div class="sim-log-list" style="margin-top:8px">' +
          (simState.log.length || v4Logs.length
            ? simState.log.map((l) => '<div><b style="color:var(--accent)">[' + esc(l.t) + ']</b> ' + esc(l.msg) + '</div>').join('') +
              v4Logs.map((l) => '<div class="muted">' + esc(l) + '</div>').join('')
            : '<div class="muted">No drill events logged yet. Start the drill or trigger an inject.</div>') +
        '</div></div>';
    }
  }
  function syncSimUI() {
    const scEl = $('#simKpiScore'); if (scEl) scEl.textContent = scoreLabel();
    const wxEl = $('#simKpiWind'); if (wxEl) wxEl.textContent = A.wxText();
    const fgEl=$('#simKpiFg');if(fgEl)fgEl.textContent=$('#aerialMap')?.contentDocument?.getElementById('drillStatus')?.textContent||'—';
    if ($('#simConsoleBody')) renderSimConsole();
  }

  function buildCadToolbarHtml(mode, w, isSim) {
    if (isSim) {
      return '<div class="cad-hud" style="padding:8px 10px;gap:6px">' +
        '<div class="cad-row">' +
          layerPresetControls() +
          '<div class="cad-wx-inline">' +
            '<label class="muted sm" for="cadWindSelect">' + esc(t('wind_quick')) + '</label>' +
            '<select id="cadWindSelect" aria-label="' + esc(t('wx_dir')) + '">' +
              COMPASS_16.map(([lbl, deg]) => '<option value="' + deg + '"' + (Math.abs(w.dir - deg) <= 11 ? ' selected' : '') + '>' + lbl + '</option>').join('') +
            '</select>' +
            '<input id="cadWindSpd" type="number" min="1" max="80" value="' + w.spd + '" style="width:52px;min-height:28px;padding:2px 5px">' +
            '<span class="muted sm">kt</span>' +
          '</div>' +
          '<select id="cadRoadSelect" aria-label="' + esc(t('road_pick')) + '" style="max-width:185px;min-height:30px;padding:3px 6px;font-size:11.5px">' +
            '<option value="">' + esc(t('road_pick')) + '</option>' +
            PLANT_ROADS.map((r, idx) => '<option value="' + idx + '">' + esc(r.label) + '</option>').join('') +
          '</select>' +
          '<select id="cadHydrantSelect" aria-label="' + esc(t('hyd_pick')) + '" style="max-width:180px;min-height:30px;padding:3px 6px;font-size:11.5px">' +
            '<option value="">' + esc(t('hyd_pick')) + '</option>' +
          '</select>' +
          '<select id="cadDispatchSelect" aria-label="' + esc(t('disp_pick')) + '" style="max-width:175px;min-height:30px;padding:3px 6px;font-size:11.5px">' +
            '<option value="">' + esc(t('disp_pick')) + '</option>' +
            UNITS_CATALOG.map((u) => '<option value="' + u.id + '">' + esc(t(u.labelKey)) + '</option>').join('') +
          '</select>' +
          '<button type="button" class="btn sm" data-act="mreset">' + esc(t('map_zoom_fit')) + '</button>' +
          '<button type="button" class="btn sm" data-act="iapmodal">' + esc(t('iap_btn')) + '</button>' +
        '</div>' +
        '<div class="cad-row" style="gap:8px;font-size:11.5px">' +
          '<span id="cadClosedRoads" class="row wrap"></span>' +
          '<span id="cadImpairedHydrants" class="row wrap"></span>' +
          '<span id="cadDispatchedUnits" class="row wrap"></span>' +
        '</div>' +
      '</div>';
    }
    return '<div class="cad-hud">' +
      '<div class="cad-row">' +
        '<div class="cad-layers" role="group" aria-label="Map Layers">' +
          LAYERS.map((k) => '<button type="button" class="chip2 cad-ly" data-v4l="' + k + '" aria-pressed="' + (layerState[k] !== false) + '">' + esc(t('ly_' + k)) + '</button>').join('') +
        '</div>' +
        '<div class="cad-search">' +
          '<input id="mapJumpInput" list="mapJumpList" type="search" placeholder="' + esc(t('map_jump')) + '" aria-label="' + esc(t('map_jump')) + '">' +
          '<datalist id="mapJumpList"></datalist>' +
        '</div>' +
        '<div class="cad-wx-inline">' +
          '<label class="muted sm" for="cadWindSelect">' + esc(t('wind_quick')) + '</label>' +
          '<select id="cadWindSelect" aria-label="' + esc(t('wx_dir')) + '">' +
            COMPASS_16.map(([lbl, deg]) => '<option value="' + deg + '"' + (Math.abs(w.dir - deg) <= 11 ? ' selected' : '') + '>' + lbl + '</option>').join('') +
          '</select>' +
          '<input id="cadWindSpd" type="number" min="1" max="80" value="' + w.spd + '" title="' + esc(t('wx_spd')) + '" aria-label="' + esc(t('wx_spd')) + '" style="width:58px;min-height:30px;padding:2px 5px">' +
          '<span class="muted sm">kt</span>' +
          '<button type="button" class="btn sm" data-act="wxmodal" title="' + esc(t('wx_title')) + '">🧭</button>' +
        '</div>' +
        (!isSim ? '<div class="tclock cad-coord"><span>' + esc(t('map_cursor')) + '</span><b id="mapCoord">GRID — · X:— Y:—</b></div>' : '') +
        '<div class="cad-zoom">' +
          '<button type="button" class="iconbtn" data-act="mzoom" data-zf="0.78" title="' + esc(t('map_zoom_in')) + '" aria-label="' + esc(t('map_zoom_in')) + '">＋</button>' +
          '<button type="button" class="iconbtn" data-act="mzoom" data-zf="1.28" title="' + esc(t('map_zoom_out')) + '" aria-label="' + esc(t('map_zoom_out')) + '">−</button>' +
          '<button type="button" class="btn sm" data-act="mreset">' + esc(t('map_zoom_fit')) + '</button>' +
          '<button type="button" class="btn sm" data-act="mrelay">' + esc(t('map_relay_btn')) + '</button>' +
          '<button type="button" class="btn sm" data-act="msnap">' + esc(t('map_snap_btn')) + '</button>' +
          '<button type="button" class="btn sm" data-act="iapmodal">' + esc(t('iap_btn')) + '</button>' +
          (!isSim ? '<button type="button" class="btn sm" data-act="mapfs">⛶ ' + esc(t('fullscreen')) + '</button>' : '') +
        '</div>' +
      '</div>' +
      '<div class="cad-row cad-row2">' +
        ['off', 'roadblock', 'hydrantoos', 'ruler', 'incident', 'safety', 'inspection'].map((m) => '<button type="button" class="btn sm' + (mode === m ? ' pri' : '') + '" data-annmode="' + m + '" aria-pressed="' + (mode === m) + '">' + esc(t('ann_' + m)) + '</button>').join('') +
        '<select id="cadRoadSelect" aria-label="' + esc(t('road_pick')) + '" style="max-width:225px;min-height:32px;padding:4px 7px;font-size:12px">' +
          '<option value="">' + esc(t('road_pick')) + '</option>' +
          PLANT_ROADS.map((r, idx) => '<option value="' + idx + '">' + esc(r.label) + '</option>').join('') +
        '</select>' +
        '<select id="cadHydrantSelect" aria-label="' + esc(t('hyd_pick')) + '" style="max-width:215px;min-height:32px;padding:4px 7px;font-size:12px">' +
          '<option value="">' + esc(t('hyd_pick')) + '</option>' +
        '</select>' +
        '<select id="cadDispatchSelect" aria-label="' + esc(t('disp_pick')) + '" style="max-width:210px;min-height:32px;padding:4px 7px;font-size:12px">' +
          '<option value="">' + esc(t('disp_pick')) + '</option>' +
          UNITS_CATALOG.map((u) => '<option value="' + u.id + '">' + esc(t(u.labelKey)) + '</option>').join('') +
        '</select>' +
        (!isSim ? '<button type="button" class="btn sm" data-act="annlist">' + esc(t('ann_list')) + ' (' + (A.cache.annotations || []).length + ')</button>' : '') +
        (rulerReadout ? '<span class="bd bd-info" id="rulerBadge">' + esc(rulerReadout) + '</span>' : '<span id="rulerBadge"></span>') +
        '<div class="grow"></div>' +
        '<button type="button" class="btn sm danger" data-act="mclear">' + esc(t('map_plume_clear')) + '</button>' +
      '</div>' +
      '<div class="cad-row" style="gap:10px">' +
        '<span id="cadClosedRoads" class="row wrap"></span>' +
        '<span id="cadImpairedHydrants" class="row wrap"></span>' +
        '<span id="cadDispatchedUnits" class="row wrap"></span>' +
      '</div>' +
      '<div id="cadFgStrip" class="fg-alarm-strip ok"><span class="muted sm">🟢 ' + esc(t('fg_none')) + '</span></div>' +
    '</div>';
  }

  function wireCadToolbarEvents() {
    const ji = $('#mapJumpInput');
    if (ji) {
      ji.addEventListener('change', () => jumpToAsset(ji.value));
      ji.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); jumpToAsset(ji.value); } });
    }
    const wsEl = $('#cadWindSelect'), wspEl = $('#cadWindSpd');
    const applyQuickWind = () => {
      weatherState().wx = Object.assign({}, weatherState().wx || { temp: 34, stab: 'D' }, {
        dir: Number(wsEl ? wsEl.value : 315) || 0,
        spd: Math.max(1, Number(wspEl ? wspEl.value : 18) || 18)
      });
      const wb = $('#teleWindTxt'); if (wb) wb.textContent = A.wxText();
      drawWindOnMap();
      if (lastTapPt && dHasCordon()) drawCordon(lastTapPt.x, lastTapPt.y);
    };
    if (wsEl) wsEl.addEventListener('change', applyQuickWind);
    if (wspEl) wspEl.addEventListener('change', applyQuickWind);
    const rsEl = $('#cadRoadSelect');
    if (rsEl) {
      rsEl.addEventListener('change', () => {
        const idx = rsEl.value;
        if (idx === '') return;
        const rd = PLANT_ROADS[Number(idx)];
        rsEl.value = '';
        if (rd) toggleRoadAt(rd.x, rd.y);
      });
    }
    const hsEl = $('#cadHydrantSelect');
    if (hsEl) {
      hsEl.addEventListener('change', () => {
        const id = hsEl.value;
        hsEl.value = '';
        if (id) toggleHydrantOos(Number(id));
      });
    }
    const dsEl = $('#cadDispatchSelect');
    if (dsEl) {
      dsEl.addEventListener('change', () => {
        const uid = dsEl.value;
        dsEl.value = '';
        if (uid) dispatchUnit(uid);
      });
    }
  }

  function mapIncidentStripHtml() {
    const active = (A.cache.incidents || []).filter((i) => i.status !== 'closed');
    const canCreate = A.can && A.can('incidents');
    const createButton = canCreate ? '<button type="button" class="btn sm pri" data-act="new" data-k="incidents">' + esc(t('new_incident')) + '</button>' : '';
    if (!active.length) {
      return '<section id="mapIncidentStrip" class="map-incident-strip is-clear" role="status" aria-label="' + esc(t('map_incident_strip')) + '">' +
        '<div class="map-inc-summary"><i class="map-inc-dot" aria-hidden="true"></i><b>' + esc(t('map_no_active_incident')) + '</b></div>' +
        (createButton ? '<div class="map-inc-actions">' + createButton + '</div>' : '') +
        '</section>';
    }
    const rank = { critical: 4, high: 3, medium: 2, low: 1 };
    const incident = active.slice().sort((a, b) => (rank[b.severity] || 0) - (rank[a.severity] || 0))[0];
    return '<section id="mapIncidentStrip" class="map-incident-strip" data-severity="' + esc(incident.severity || 'low') + '" role="status" aria-label="' + esc(t('map_incident_strip')) + '">' +
      '<div class="map-inc-summary">' +
        '<i class="map-inc-dot" aria-hidden="true"></i>' +
        '<span class="map-inc-count">' + esc(t('map_active_count', { n: active.length })) + '</span>' +
        '<strong>' + esc(incident.no || t('map_incident_unknown')) + '</strong>' +
        '<span class="map-inc-location">' + esc(t('e_incType_' + incident.type)) + ' · ' + esc(incident.location || '—') + '</span>' +
        A.badge('incStatus', incident.status) + A.badge('severity', incident.severity) +
      '</div>' +
      '<div class="map-inc-actions">' +
        '<a class="btn sm" href="#/incidents" data-open-inc="' + esc(incident.id) + '">' + esc(t('map_open_incident')) + '</a>' +
        createButton +
      '</div>' +
    '</section>';
  }

  /* ---------------- Clean CAD / GIS Map View ---------------- */
  const ANN = { incident: { l: 'I', c: '#ef4444' }, safety: { l: 'S', c: '#3b82f6' }, inspection: { l: 'N', c: '#a855f7' } };
  let rulerPtA = null, rulerReadout = '';
  const COMPASS_16 = [
    ['N (0°)', 0], ['NNE (23°)', 23], ['NE (45°)', 45], ['ENE (68°)', 68],
    ['E (90°)', 90], ['ESE (113°)', 113], ['SE (135°)', 135], ['SSE (158°)', 158],
    ['S (180°)', 180], ['SSW (203°)', 203], ['SW (225°)', 225], ['WSW (248°)', 248],
    ['W (270°)', 270], ['WNW (293°)', 293], ['NW (315°)', 315], ['NNW (338°)', 338]
  ];
  function mapFinder(pro,ml){
    const form=document.createElement('form');form.id='mpFinder';
    form.innerHTML='<input type="search" aria-label="'+ml('بحث الخريطة','Map search')+'" placeholder="'+ml('موقع، أصل، شبكة، رقم أمر أو رمز','Site, asset, grid, order or code')+'"><button class="btn pri">'+ml('بحث','Find')+'</button><label class="btn">QR<input hidden type="file" accept="image/*" capture="environment"></label><div class="mpMatches" aria-live="polite"></div>';
    pro.querySelector('.mpHead').after(form);
    const input=form.querySelector('input'),out=form.lastElementChild;
    const category=document.createElement('select');
    category.id='mpCategory';category.setAttribute('aria-label',ml('فئة العنصر','Asset category'));
    category.add(new Option(ml('الكل','All'),''));
    input.after(category);
    const group=name=>frame?.contentWindow?.mapCategory611?.(name)||'';
    whenReady(()=>{
      const names=new Set(assetCatalog.map(a=>group(a.name)).filter(Boolean));
      for(const name of names)category.add(new Option(name.split(' / ')[A.prefs.lang==='ar'?1:0]||name,name));
    });
    category.onchange=find;
    const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[\s_-]+/g,'');
    function find(){
      const needle=norm(input.value);out.replaceChildren();if(!needle&&!category.value)return;
      const hits=[];
      function add(title,keys,fn){
        const score=Math.min(...keys.map(k=>{const v=norm(k);return v===needle?0:v.startsWith(needle)?1:v.includes(needle)?2:3}));
        if(score<3)hits.push({title,score,fn});
      }
      for(const a of assetCatalog)if(!category.value||group(a.name)===category.value)add(a.name+' · '+a.grid,[a.name,a.grid],()=>jumpToAsset(a.name));
      for(const r of A.cache.equipment||[]){
        const site=assetCatalog.find(a=>a.name===r.site66)||assetCatalog.find(a=>A.floors.matches(a.name,r.eqId));
        if(category.value&&(!site||group(site.name)!==category.value))continue;
        const jobs=A.assets.orders().filter(o=>o.assetId===r.id);
        const fields=[r.eqId,r.name,r.serial64,r.id,r.barcode,r.qr,...jobs.map(o=>o.orderNo)];
        add([r.eqId,r.name,site?.name||ml('دون موقع','Unmapped'),...jobs.filter(o=>norm(o.orderNo).includes(needle)).map(o=>o.orderNo)].filter(Boolean).join(' · '),fields,()=>{
          if(site){jumpToAsset(site.name);return}
          A.S.asset64=r.id;A.S.assetFrom=location.hash;A.S.sub_equipment='detail';A.go('equipment');
        });
      }
      for(const item of hits.sort((a,b)=>a.score-b.score)){
        const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=item.title;
        b.onclick=()=>{out.replaceChildren();item.fn()};out.append(b);
      }
      if(!hits.length)out.textContent=t('no_match');
    }
    input.oninput=find;input.onkeydown=e=>{if(e.key==='Escape'){input.value='';category.value='';out.replaceChildren()}};
    form.onsubmit=e=>{e.preventDefault();find();if(out.children.length===1)out.firstChild.click()};
    const file=form.querySelector('[type=file]');
    file.onchange=async()=>{
      let bitmap;
      try{
        if(!file.files.length)return;
        if(!window.BarcodeDetector||file.files[0].size>10*1024*1024)throw Error();
        bitmap=await createImageBitmap(file.files[0]);
        const codes=await new BarcodeDetector().detect(bitmap);
        if(codes.length!==1||!codes[0].rawValue)throw Error();
        category.value='';input.value=codes[0].rawValue;find();
      }catch{out.textContent=ml('تعذرت القراءة. أدخل الرقم يدويًا.','Unable to scan. Enter the code manually.')}
      finally{bitmap?.close();file.value=''}
    };
    whenReady(()=>{if(input.value)find()});
  }
  function roleLayers(pro){
    const role=A.prefs.role,ar=A.prefs.lang==='ar',key='station650.map610.'+role;
    const mode=({ba:'ba',driver:'minimal',training:'preplan',equipment:'preplan',hse:'preplan',readonly:'minimal'})[role]||'incident';
    const defaults={...LAYER_PRESETS[mode]};
    if(role==='driver')Object.assign(defaults,{trains:true,tanks:true,flares:true,roads:true});
    if(role==='equipment')defaults.det=true;
    const row=document.createElement('div');row.className='row wrap';
    row.innerHTML='<b>'+esc(t('e_role_'+role))+'</b><button class="btn sm" data-save610>'+ (ar?'حفظ طبقاتي':'Save layers')+'</button><button class="btn sm" data-default610>'+(ar?'افتراضي الدور':'Role defaults')+'</button>';
    pro.querySelector('#mpLayers').append(row);
    function apply(state){if(pro.isConnected)LAYERS.forEach(k=>setLayerVisible(doc(),k,typeof state?.[k]==='boolean'?state[k]:defaults[k]))}
    whenReady(()=>{let saved;try{saved=JSON.parse(localStorage.getItem(key))}catch{}apply(saved)});
    row.querySelector('[data-default610]').addEventListener('reset610',()=>{let saved;try{saved=JSON.parse(localStorage.getItem(key))}catch{}apply(saved)});
    row.querySelector('[data-save610]').onclick=()=>{try{localStorage.setItem(key,JSON.stringify(layerState));A.toast(ar?'حُفظت الطبقات لهذا الدور':'Layers saved for this role','ok')}catch{A.toast(t('err_conflict'),'bad')}};
    row.querySelector('[data-default610]').onclick=()=>{try{localStorage.removeItem(key)}catch{}apply(defaults)};
  }
  function mapGroups(){
    const ar=A.prefs.lang==='ar';
    const bar=document.querySelector('#mpLayers .cad-presets');
    if(!bar)return;
    for(const [title,keys] of [[ar?'المنشأة':'Facility',LAYERS.slice(0,5)],[ar?'الأنظمة':'Systems',LAYERS.slice(5,8)],[ar?'معلومات إضافية':'Overlays',LAYERS.slice(8)]]){
      const group=document.createElement('div');group.className='mpGroup';group.innerHTML='<b>'+title+'</b>';
      for(const k of keys){const b=bar.querySelector('[data-v4l="'+k+'"]');if(b)group.append(b)}
      bar.append(group);
    }
    const count=document.createElement('span');count.id='mpCount';document.querySelector('#mpLayers summary').append(count);mapCount();
  }
  function mapCount(){
    const c=document.getElementById('mpCount');
    if(c)c.textContent=' · '+LAYERS.filter(k=>layerState[k]).length+' / '+LAYERS.length;
  }

  /* ---------------- Owner-Grade Split-Screen Simulation & Drill Command View ---------------- */
  A.views.simulation = async (h) => {
    const warn=document.createElement('div');warn.className='mpPractice';warn.textContent=A.prefs.lang==='ar'?'تدريب · SIMULATION':'SIMULATION · Practice';
    requestAnimationFrame(()=>{if(location.hash.startsWith('#/simulation'))h.prepend(warn)});
    const mode = A.S.annMode || 'off';
    const w = weatherState().wx || { dir: 315, spd: 18, temp: 34, stab: 'D' };
    const isAr = A.prefs.lang === 'ar';
    const tab = simState.tab || 'dir';
    h.innerHTML =
      '<div class="sim-deck">' +
        '<div class="row between wrap">' +
          '<div><h3 style="margin:0">🎬 ' + esc(t('sim_cmd_title')) + '</h3><p class="muted sm" style="margin:2px 0 0">' + esc(t('sim_cmd_sub')) + '</p></div>' +
          '<div class="row wrap">' +
            '<label class="muted sm" for="simScenarioSelect">' + esc(t('sim_sc_pick')) + '</label>' +
            '<select id="simScenarioSelect" ' + (simState.run68 ? "disabled" : "") + ' style="min-height:34px;padding:4px 8px;font-weight:700">' +
              SIM_SCENARIOS.map((s) => '<option value="' + s.idx + '"' + (s.idx === simState.scIdx ? ' selected' : '') + '>' + esc(isAr ? s.ar : s.en) + '</option>').join('') +
            '</select>' +
            '<button type="button" class="btn sm pri" data-act="simstart" ' + (simState.on?'disabled':'') + '>' + esc(t('sim_start')) + '</button>' +
            (simState.on ? '<button type="button" class="btn sm" data-act="simpause">' + esc(t(simState.paused ? 'sim_resume' : 'sim_pause')) + '</button>' : '') +
            '<button type="button" class="btn sm" data-act="simreset">' + esc(t('sim_reset')) + '</button>' +
            '<label class="muted sm">' + esc(t('sim_speed')) + ' <select id="simSpeedSelect" style="min-height:30px;padding:2px 6px">' +
              [1, 5, 10, 20].map((sp) => '<option value="' + sp + '"' + (simState.speed === sp ? ' selected' : '') + '>×' + sp + '</option>').join('') +
            '</select></label>' +
          '</div>' +
        '</div>' +
        '<div class="sim-kpis">' +
          '<div class="sim-kpi"><span>' + esc(t('sim_clock')) + '</span><b id="simKpiClock">T+' + fmtMmSs(simState.vt) + ' ' + (simState.on ? (simState.paused ? '⏸' : '🔴 LIVE') : '🟢 READY') + '</b></div>' +
          '<div class="sim-kpi"><span>' + (isAr?'دقة الإجابات':'Quiz accuracy') + '</span><b id="simKpiScore">' + scoreLabel() + '</b></div>' +
          '<div class="sim-kpi"><span>' + esc(t('wind_quick')) + '</span><b id="simKpiWind">' + esc(A.wxText()) + '</b></div>' +
          '<div class="sim-kpi"><span>E-01 – E-04</span><b id="simKpiFg">0 F&G · 0 Units</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="sim-split">' +
        '<div class="sim-map-col">' +

          '<div id="mapInfo"></div>' +
          '<div id="simMapCanvasWrap"></div>' +
        '</div>' +
        '<div class="sim-console">' +
          '<div class="sim-tabs" role="tablist">' +
            [['dir', 'sim_tab_dir'], ['disp', 'sim_tab_disp'], ['quiz', 'sim_tab_quiz'], ['debrief', 'sim_tab_debrief']].map(([k, tk]) =>
              '<button type="button" class="sim-tab' + (tab === k ? ' on' : '') + '" data-act="simtab" data-tab="' + k + '">' + esc(t(tk)) + '</button>'
            ).join('') +
          '</div>' +
          '<div id="simConsoleBody"></div>' +
        '</div>' +
      '</div>';
    mount($('#simMapCanvasWrap'),true);

    const scSel = $('#simScenarioSelect');
    if (scSel) scSel.addEventListener('change', () => { activateSimScenario(Number(scSel.value) || 0); syncAllMapHud(); });
    const spSel = $('#simSpeedSelect');
    if (spSel) spSel.addEventListener('change', () => { simState.speed = Number(spSel.value) || 5; current.options.setSpeed(simState.speed); });
    setTimeout(syncAllMapHud, 80);
  };

  function zoomSvg(factor, centerPt) {
    const d = doc(); if (!d) return;
    const svg = d.getElementById('m'); if (!svg) return;
    const vb = (svg.getAttribute('viewBox') || '0 0 1000 780').split(/\s+/).map(Number);
    const [x, y, w, h] = vb;
    const cx = centerPt ? centerPt.x : x + w / 2;
    const cy = centerPt ? centerPt.y : y + h / 2;
    const nw = Math.max(220, Math.min(1000, w * factor));
    const nh = nw * 780 / 1000;
    const nx = Math.max(0, Math.min(1000 - nw, cx - (cx - x) * (nw / w)));
    const ny = Math.max(0, Math.min(780 - nh, cy - (cy - y) * (nh / h)));
    svg.setAttribute('viewBox', [nx.toFixed(1), ny.toFixed(1), nw.toFixed(1), nh.toFixed(1)].join(' '));
  }
  function resetSvg() {
    const d = doc(); if (!d) return;
    const svg = d.getElementById('m'); if (!svg) return;
    svg.setAttribute('viewBox', '0 0 1000 780');
    ['v5TargetRing', 'v5Cordon', 'v5Ruler', 'v5RelayLayer'].forEach((id) => { const el = d.getElementById(id); if (el) el.remove(); });
    rulerPtA = null; rulerReadout = '';
    const rb = $('#rulerBadge'); if (rb) rb.textContent = '';
  }
  async function resetMapToDefault() {
    if(A.prefs.role!=='admin'||!confirm(A.prefs.lang==='ar'?'إعادة ضبط الخريطة ومسح التعديلات المخصصة؟':'Reset the map and clear custom edits?'))return;
    const d = doc(), V = v4();
    if (d) {
      if (d.getElementById('clr')) d.getElementById('clr').click();
      ['scn', 'rtl', 'hfl'].forEach((id) => { const el = d.getElementById(id); if (el) el.innerHTML = ''; });
      ['v5TargetRing', 'v5Cordon', 'v5Ruler', 'v5RelayLayer', 'v5HoverReticle', 'mapSearchHighlight'].forEach((id) => { const el = d.getElementById(id); if (el) el.remove(); });
    }
    if (V) {
      V.active = false;
      V.LC = null;
      if (V.PINS) { V.PINS.close.length = 0; V.PINS.cas.length = 0; }
      if (V.HO && typeof V.HO.clear === 'function') V.HO.clear();
      if (typeof V.pinChanged === 'function') V.pinChanged('Reset to default');
    }
    clearUnits();
    resetSvg();
    closeMapPopup();
    A.S.annMode = 'off';
    const infoBox = $('#mapInfo');
    if (infoBox) infoBox.innerHTML = '';
    applyLayerPreset('incident');
    if (A.resetMapBlueprintToDefault) await A.resetMapBlueprintToDefault();
    syncAllMapHud();
    A.toast(t('map_reset_default_toast'), 'ok');
  }

  function highlightPoint(cx, cy, r) {
    const d = doc(); if (!d) return;
    const svg = d.getElementById('m'); if (!svg) return;
    const old = d.getElementById('v5TargetRing'); if (old) old.remove();
    const g = d.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.id = 'v5TargetRing'; g.setAttribute('pointer-events', 'none');
    g.innerHTML = '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r || 22) + '" fill="none" stroke="#f97316" stroke-width="3" stroke-dasharray="6 3"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + ((r || 22) + 8) + '" fill="none" stroke="#3898ec" stroke-width="1.5" stroke-dasharray="3 4"/>';
    svg.appendChild(g);
  }
  function drawCordon(cx, cy, customZones) {
    const d = doc(); if (!d) return;
    const svg = d.getElementById('m'); if (!svg) return;
    const old = d.getElementById('v5Cordon'); if (old) old.remove();
    const g = d.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.id = 'v5Cordon'; g.setAttribute('pointer-events', 'none');
    /* 1 SVG unit ≈ 0.85m -> 50m = 59u, 100m = 118u, 200m = 235u */
    const rHotM = customZones && customZones.Rhot ? customZones.Rhot : 50;
    const rWarmM = customZones && customZones.Rwarm ? customZones.Rwarm : 100;
    const rColdM = customZones && customZones.Rcold ? customZones.Rcold : 200;
    const uHot = Math.min(340, Math.max(28, Math.round(rHotM / 0.85)));
    const uWarm = Math.min(390, Math.max(uHot + 24, Math.round(rWarmM / 0.85)));
    const uCold = Math.min(440, Math.max(uWarm + 28, Math.round(rColdM / 0.85)));
    const w = weatherState().wx || { dir: 315 };
    const upRad = ((w.dir - 90) * Math.PI) / 180;
    const sx = Math.max(75, Math.min(925, Math.round(cx + Math.cos(upRad) * Math.min(260, uCold * 0.9))));
    const sy = Math.max(65, Math.min(635, Math.round(cy + Math.sin(upRad) * Math.min(260, uCold * 0.9))));
    const lblCold = customZones ? ('COLD ≤0.5 kW/m² (' + rColdM + 'm)') : t('cordon_cold');
    const lblWarm = customZones ? ('WARM ≥1.6 kW/m² (' + rWarmM + 'm)') : t('cordon_warm');
    const lblHot = customZones ? ('HOT ≥4.7 kW/m² (' + rHotM + 'm)') : t('cordon_hot');
    g.innerHTML =
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + uCold + '" fill="rgba(34,197,94,0.05)" stroke="#22c55e" stroke-width="2" stroke-dasharray="8 5"/>' +
      '<text x="' + cx + '" y="' + Math.max(62, cy - uCold - 4) + '" fill="#4ade80" font-size="9" font-weight="800" text-anchor="middle">' + esc(lblCold) + '</text>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + uWarm + '" fill="rgba(245,158,11,0.08)" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="6 4"/>' +
      '<text x="' + cx + '" y="' + Math.max(62, cy - uWarm - 4) + '" fill="#fbbf24" font-size="9" font-weight="800" text-anchor="middle">' + esc(lblWarm) + '</text>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + uHot + '" fill="rgba(239,68,68,0.16)" stroke="#ef4444" stroke-width="2.6" stroke-dasharray="4 3"/>' +
      '<text x="' + cx + '" y="' + Math.max(62, cy - uHot - 4) + '" fill="#f87171" font-size="9.5" font-weight="800" text-anchor="middle">' + esc(lblHot) + '</text>' +
      '<g transform="translate(' + sx + ',' + sy + ')">' +
        '<rect x="-54" y="-12" width="108" height="22" rx="5" fill="#064e3b" stroke="#22c55e" stroke-width="1.8"/>' +
        '<text x="0" y="2" fill="#ecfdf5" font-size="8.5" font-weight="800" text-anchor="middle">▲ UPWIND ICP STAGE</text>' +
      '</g>';
    svg.appendChild(g);
  }
  A.plotRadiationOnMap = zones => {
    A.S.aerialRings={...zones};
    location.hash='#/map?rings=1';
  };
  /* ---------------- Map Upgrades: Live BA/Incident Pins, 3-Hydrant Relay, PNG Snapshot & Floating Controls ---------------- */
  function resolveLocationCoords(locStr, idxOffset) {
    const raw = String(locStr || '').trim();
    if (Array.isArray(A.BA_MAP_PLACES)) {
      const exact = A.BA_MAP_PLACES.find((p) => p.id === raw);
      if (exact) return { x: exact.x, y: exact.y };
    }
    const s = raw.toUpperCase();
    const off = (idxOffset || 0) * 16;
    if (/TK-1/.test(s)) return { x: 664, y: 130 };
    if (/TK-2/.test(s)) return { x: 664, y: 240 };
    if (/TK-3/.test(s)) return { x: 664, y: 350 };
    if (/TK-4/.test(s)) return { x: 664, y: 460 };
    if (/TRAIN\s*1/.test(s)) return { x: 350, y: 118 };
    if (/TRAIN\s*2/.test(s)) return { x: 350, y: 208 };
    if (/TRAIN\s*3/.test(s)) return { x: 350, y: 298 };
    if (/TRAIN\s*4/.test(s)) return { x: 350, y: 388 };
    if (/TRAIN\s*5/.test(s)) return { x: 350, y: 478 };
    if (/SLUG/.test(s)) return { x: 770, y: 156 };
    if (/CO2/.test(s)) return { x: 770, y: 220 };
    if (/FLARE/.test(s)) return { x: 770, y: 350 };
    if (/KO\s*DRUM/.test(s)) return { x: 770, y: 432 };
    if (/JETTY|BERTH|MARINE/.test(s)) return { x: 797, y: 626 };
    if (/XK-90|CONTROL BLDG|CONTROL BUILDING/.test(s)) return { x: 368, y: 626 };
    if (/\bECR\b|EMERGENCY CONTROL/.test(s)) return { x: 857, y: 128 };
    if (/FIRE STATION/.test(s)) return { x: 579, y: 626 };
    if (/SS-1|SUBSTATION/.test(s)) return { x: 130, y: 100 };
    const gm = s.match(/\b([A-J])([1-8])\b/);
    if (gm) {
      const gx = 'ABCDEFGHIJ'.indexOf(gm[1]);
      const gy = parseInt(gm[2], 10) - 1;
      return { x: 60 + gx * 88 + 44, y: 50 + gy * 75 + 37 };
    }
    if (assetCatalog.length) {
      const hit = assetCatalog.find((a) => s.includes(a.name.toUpperCase().split(' ')[0]));
      if (hit) return { x: hit.cx, y: hit.cy };
    }
    return { x: 664, y: 240 + (off % 60) };
  }

  function permitRows() {
    const rows = JSON.parse(localStorage.getItem('station650.v5.ptw') || '[]');
    if (!Array.isArray(rows)) throw new Error('Invalid PTW data');
    return rows.filter(p => !['ptw1','ptw2','ptw3'].includes(p.id));
  }
  function getActivePtwList() {
    return permitRows().filter(p => !p.closedAt);
  }
  function saveActivePtwList(list) {
    try {
      const previous = permitRows();
      const archived = previous.filter(p => p.closedAt || !list.some(v => v.id === p.id))
        .map(p => p.closedAt ? p : {...p,closedAt:Date.now()});
      localStorage.setItem('station650.v5.ptw',JSON.stringify([...list,...archived]));
    } catch {
      A.toast(A.prefs.lang === 'ar' ? 'تعذّر حفظ التصاريح' : 'Could not save permits','bad');
      return false;
    }
    drawLiveOpsPins();
    return true;
  }
  function addPermit(fd) {
    const fields = Object.fromEntries(['no','type','location','gas','watch'].map(k => [k,String(fd.get(k)||'').trim()]));
    if (!fields.no || !fields.location || permitRows().some(p => p.no.toUpperCase() === fields.no.toUpperCase())) {
      A.toast(A.prefs.lang === 'ar' ? 'أدخل رقم تصريح غير مكرر واختر الموقع' : 'Enter a unique permit number and select a location','bad');
      return false;
    }
    return saveActivePtwList([...getActivePtwList(),{...fields,id:DB.uid('ptw'),createdAt:Date.now()}]);
  }
  const unrecorded = () => A.prefs.lang === 'ar' ? 'غير مسجّل' : 'Not recorded';

  A.getActivePtwList = getActivePtwList;
  A.permitRows67=permitRows;
  function openPtwModal() {
    const list = getActivePtwList();
    const places = A.BA_MAP_PLACES || [];
    const ar = A.prefs.lang === 'ar';
    const placeOpts = places.map((p) => '<option value="' + esc(p.id) + '">📍 ' + esc(ar ? p.ar : p.en) + '</option>').join('');
    const m = A.modal(
      '<div class="row between wrap"><h3>' + esc(t('ptw_modal_title')) + '</h3><button type="button" class="btn sm" data-x="c">✕</button></div>' +
      '<div class="tw" style="margin:10px 0"><table class="tbl"><thead><tr><th>' + esc(t('ptw_no')) + '</th><th>' + esc(t('ptw_type')) + '</th><th>' + esc(t('f_location')) + '</th><th>' + esc(t('ptw_gas_test')) + '</th><th>' + esc(t('ptw_firewatch')) + '</th><th></th></tr></thead><tbody>' +
        (list.length ? list.map((p) => '<tr><td data-label="' + esc(t('ptw_no')) + '"><b>' + esc(p.no) + '</b></td><td data-label="' + esc(t('ptw_type')) + '"><span class="bd bd-warn">🔥 ' + esc(p.type) + '</span></td><td data-label="' + esc(t('f_location')) + '">' + esc(p.location) + '</td><td data-label="' + esc(t('ptw_gas_test')) + '"><span class="bd bd-info">' + esc(p.gas || unrecorded()) + '</span></td><td data-label="' + esc(t('ptw_firewatch')) + '">' + esc(p.watch || unrecorded()) + '</td><td class="ra"><button type="button" class="btn sm danger" data-delptw="' + esc(p.id) + '">' + esc((ar ? 'إغلاق' : 'Close')) + '</button></td></tr>').join('') : '<tr><td colspan="6" class="muted">No active permits</td></tr>') +
      '</tbody></table></div>' +
      '<form id="ptwAddForm" class="card" style="margin:0;background:var(--navy)">' +
        '<h4 style="margin:0 0 8px">' + esc(t('ptw_add_btn')) + '</h4>' +
        '<div class="fgrid">' +
          '<div class="fl"><label>' + esc(t('ptw_no')) + '</label><input name="no" maxlength="80" required></div>' +
          '<div class="fl"><label>' + esc(t('ptw_type')) + '</label><select name="type"><option value="Hot Work / Welding">' + esc(t('ptw_hotwork')) + '</option><option value="Confined Space Entry">' + esc(t('ptw_confined')) + '</option><option value="Heavy Crane / Excavation">' + esc(t('ptw_crane')) + '</option><option value="High-Voltage LOTO">' + esc(t('ptw_elec')) + '</option></select></div>' +
          '<div class="fl"><label>' + esc(t('f_location')) + '</label><select name="location" required><option value="">—</option>' + placeOpts + '</select></div>' +
          '<div class="fl"><label>' + esc(t('ptw_gas_test')) + '</label><input name="gas" placeholder="' + unrecorded() + '"></div>' +
          '<div class="fl"><label>' + esc(t('ptw_firewatch')) + '</label><input name="watch" placeholder="' + unrecorded() + '"></div>' +
        '</div>' +
        '<div class="mact"><button type="button" class="btn" data-x="c">' + esc(t('close')) + '</button><button class="btn pri">' + esc(t('ptw_add_btn')) + '</button></div>' +
      '</form>',
      'wide'
    );
    m.onclick = (e) => {
      if (e.target.closest('[data-x=c]')) { A.closeModal(); return; }
      const delBtn = e.target.closest('[data-delptw]');
      if (delBtn) {
        const id = delBtn.dataset.delptw;
        const cur = getActivePtwList();
        const hit = cur.find((x) => x.id === id);
        if (!saveActivePtwList(cur.filter((x) => x.id !== id))) return;
        A.closeModal();
        A.toast(t('ptw_closed_toast', { n: (hit && hit.no) || id }), 'info');
        openPtwModal();
      }
    };
    const f = $('#ptwAddForm');
    if (f) f.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(f);
      if (!addPermit(fd)) return;

      A.closeModal();
      A.toast(t('saved'), 'ok');
    };
  }
  A.openPtwModal = openPtwModal;
  A.focusPtwOnMap = (ptwId) => {
    const list = getActivePtwList();
    const p = list.find((x) => x.id === ptwId) || list[0];
    location.hash = '#/map';
    whenReady(() => {
      setLayerVisible(doc(), 'ptw', true);
      drawLiveOpsPins();
      if (!p) return;
      const pt = resolveLocationCoords(p.location, 0);
      const d = doc(), svg = d && d.getElementById('m');
      if (svg) {
        const vw = 380, vh = vw * 780 / 1000;
        const nx = Math.max(0, Math.min(1000 - vw, pt.x - vw / 2));
        const ny = Math.max(0, Math.min(780 - vh, pt.y - vh / 2));
        svg.setAttribute('viewBox', [nx.toFixed(1), ny.toFixed(1), vw.toFixed(1), vh.toFixed(1)].join(' '));
      }
      highlightPoint(pt.x, pt.y, 34);
      showEquip(p.location, pt);
      A.toast('🔥 ' + p.no + ' (' + p.type + ') @ ' + p.location, 'info');
    });
  };

  A.views.ptw = async (host) => {
    const list = getActivePtwList();
    const places = A.BA_MAP_PLACES || [];
    const ar = A.prefs.lang === 'ar';
    const placeOpts = (cur) => places.map((p) => '<option value="' + esc(p.id) + '"' + (p.id === cur ? ' selected' : '') + '>📍 ' + esc(ar ? p.ar : p.en) + '</option>').join('');
    host.innerHTML =
      '<section class="card" style="border:1.5px solid var(--accent);background:linear-gradient(160deg,var(--card),var(--navy))">' +
        '<div class="row between wrap"><div><h3>' + esc(t('ptw_modal_title')) + ' (' + list.length + ')</h3><p class="muted sm">' + esc(t('ptw_page_sub')) + '</p></div>' +
        '<div class="row wrap"><a class="btn sm" href="#/map">🗺️ ' + esc(t('n_map')) + '</a></div></div>' +
        '<form id="ptwPageAddForm" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)">' +
          '<h4 style="margin:0 0 8px">' + esc(t('ptw_add_btn')) + '</h4>' +
          '<div class="fgrid">' +
            '<div class="fl"><label>' + esc(t('ptw_no')) + '</label><input name="no" maxlength="80" required></div>' +
            '<div class="fl"><label>' + esc(t('ptw_type')) + '</label><select name="type"><option value="Hot Work / Welding">' + esc(t('ptw_hotwork')) + '</option><option value="Confined Space Entry">' + esc(t('ptw_confined')) + '</option><option value="Heavy Crane / Excavation">' + esc(t('ptw_crane')) + '</option><option value="High-Voltage LOTO">' + esc(t('ptw_elec')) + '</option></select></div>' +
            '<div class="fl"><label><b style="color:var(--accent)">' + esc(t('ba_pick_place')) + '</b></label><select name="location" required style="font-weight:700;border-color:var(--accent)"><option value="">—</option>' + placeOpts('') + '</select></div>' +
            '<div class="fl"><label>' + esc(t('ptw_gas_test')) + '</label><input name="gas" placeholder="' + unrecorded() + '"></div>' +
            '<div class="fl"><label>' + esc(t('ptw_firewatch')) + '</label><input name="watch" placeholder="' + unrecorded() + '"></div>' +
            '<div class="fl" style="align-self:flex-end"><button class="btn pri">' + esc(t('ptw_add_btn')) + '</button></div>' +
          '</div>' +
        '</form>' +
      '</section>' +
      '<div class="tw"><table class="tbl"><thead><tr><th>' + esc(t('ptw_no')) + '</th><th>' + esc(t('ptw_type')) + '</th><th>' + esc(t('f_location')) + '</th><th>' + esc(t('ptw_gas_test')) + '</th><th>' + esc(t('ptw_firewatch')) + '</th><th></th></tr></thead><tbody>' +
        (list.length ? list.map((p) => '<tr>' +
          '<td data-label="' + esc(t('ptw_no')) + '"><b>' + esc(p.no) + '</b>'+A.review67.fromPermit(p)+'</td>' +
          '<td data-label="' + esc(t('ptw_type')) + '"><span class="bd bd-warn">🔥 ' + esc(p.type) + '</span></td>' +
          '<td data-label="' + esc(t('f_location')) + '"><select data-ptwloc="' + esc(p.id) + '" style="width:100%;max-width:100%;min-width:0;min-height:34px;padding:4px 8px;font-size:12px">' + placeOpts(p.location) + '</select></td>' +
          '<td data-label="' + esc(t('ptw_gas_test')) + '"><span class="bd bd-info">' + esc(p.gas || unrecorded()) + '</span></td>' +
          '<td data-label="' + esc(t('ptw_firewatch')) + '"><b>' + esc(p.watch || unrecorded()) + '</b></td>' +
          '<td class="ra">' +
            '<button type="button" class="btn sm pri" data-ptwmap="' + esc(p.id) + '">' + esc(t('ba_see_map_btn')) + '</button> ' +
            (A.can('incidents') ? '<button type="button" class="btn sm" data-ptwinc="' + esc(p.id) + '">🚨 ' + esc(t('new_incident')) + '</button> '  : '') +
            '<button type="button" class="btn sm danger" data-ptwdel="' + esc(p.id) + '">' + esc((ar ? 'إغلاق' : 'Close')) + '</button>' +
          '</td></tr>').join('') : '<tr><td colspan="6" class="muted">' + (ar ? 'لا توجد تصاريح نشطة' : 'No active permits') + '</td></tr>') +
      '</tbody></table></div>' +
      '<details class="card"><summary>' + (ar?'أرشيف التصاريح المغلقة':'Closed permit archive') + '</summary>' +
      permitRows().filter(p=>p.closedAt).reverse().map(p=>'<p><b>'+esc(p.no)+'</b> · '+esc(p.location)+' · '+esc(A.fmtDate(p.closedAt,true))+A.review67.fromPermit(p)+'</p>').join('') + '</details>';
    const f = $('#ptwPageAddForm');
    if (f) f.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(f);
      if (!addPermit(fd)) return;

      A.toast(t('saved'), 'ok');
      A.render();
    };
    host.querySelectorAll('[data-ptwloc]').forEach((sel) => {
      sel.onchange = () => {
        const cur = getActivePtwList();
        const hit = cur.find((x) => x.id === sel.dataset.ptwloc);
        if (hit) { hit.location = sel.value; if (!saveActivePtwList(cur)) return A.render(); A.toast(t('saved'), 'ok'); }
      };
    });
    host.onclick = (e) => {
      const mb = e.target.closest('[data-ptwmap]');
      if (mb) { A.focusPtwOnMap(mb.dataset.ptwmap); return; }
      const ib = e.target.closest('[data-ptwinc]');
      if (ib) {
        const hit = getActivePtwList().find((x) => x.id === ib.dataset.ptwinc);
        if (hit && A.can('incidents')) { A.prefill = { permits67:[hit],location:hit.location,desc:t('ptw_no')+' '+hit.no+' ('+hit.type+')' }; A.openForm('incidents'); }
        return;
      }
      const db = e.target.closest('[data-ptwdel]');
      if (db) {
        const cur = getActivePtwList();
        const hit = cur.find((x) => x.id === db.dataset.ptwdel);
        if (!saveActivePtwList(cur.filter((x) => x.id !== db.dataset.ptwdel))) return;
        A.toast(t('ptw_closed_toast', { n: (hit && hit.no) || '' }), 'info');
        A.render();
      }
    };
  };

  /* Black-Box Incident Timeline Replay Engine */
  let _replayTimer = null;
  function stopIncidentReplay() {
    if (_replayTimer) { clearInterval(_replayTimer); _replayTimer = null; }
    const slotEl = $('#mapReplaySlot');
    if (slotEl) slotEl.innerHTML = '';
  }

  function drawLiveOpsPins() {
    const d = doc(); if (!d || !ready) return;
    const svg = d.getElementById('m'); if (!svg) return;
    let g = d.getElementById('v5LiveOpsLayer');
    if (!g) {
      g = d.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.id = 'v5LiveOpsLayer';
      svg.appendChild(g);
    }
    const activeIncs = (A.cache.incidents || []).filter((i) => i.status !== 'closed');
    const activeBa = (A.cache.ba || []);
    let html = '';
    activeIncs.forEach((inc, idx) => {
      const pt = resolveLocationCoords(inc.location, idx);
      const col = inc.severity === 'critical' ? '#ef4444' : '#f97316';
      html += '<g data-v5incpin="' + esc(inc.id) + '" style="cursor:pointer" transform="translate(' + pt.x + ',' + (pt.y - 18) + ')">' +
        '<circle cx="0" cy="0" r="16" fill="' + col + '" fill-opacity="0.28" stroke="' + col + '" stroke-width="2" class="pu"/>' +
        '<rect x="-44" y="-11" width="88" height="15" rx="4" fill="#0f172a" stroke="' + col + '" stroke-width="1.5"/>' +
        '<text x="0" y="-3" font-size="6.8" fill="#fff" font-weight="800" text-anchor="middle">🔥 ' + esc(inc.no) + '</text>' +
      '</g>';
    });
    activeBa.filter((b) => !b.actualExit).forEach((b, idx) => {
      const pt = resolveLocationCoords(b.location, idx + 1);
      const bx = Math.min(925, Math.max(75, pt.x + (idx % 2 === 0 ? -24 : 24)));
      const by = Math.min(640, Math.max(60, pt.y + 18 + (idx * 10)));
      const isMayday = !!b.mayday;
      const isLow = Number(b.pressure) <= Number(A.prefs.baLow || 55);
      const col = isMayday ? '#ef4444' : isLow ? '#f59e0b' : '#38bdf8';
      const shortName = String(b.wearer || '').split(' ').slice(0, 2).join(' ').slice(0, 14);
      const labelTxt = (isMayday ? '🆘 ' : '🫁 ') + (b.setId || 'BA') + (shortName ? ' · ' + shortName : '') + ' (' + b.pressure + 'b)';
      html += '<g data-v5bapin="' + esc(b.id) + '" style="cursor:pointer">' +
        '<line x1="' + pt.x + '" y1="' + pt.y + '" x2="' + bx + '" y2="' + by + '" stroke="' + col + '" stroke-width="1.5" stroke-dasharray="3 2"/>' +
        '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="7" fill="' + col + '" fill-opacity="0.35" stroke="#fff" stroke-width="1.5" class="pu"/>' +
        '<g transform="translate(' + bx + ',' + by + ')">' +
          (isMayday ? '<circle cx="0" cy="0" r="20" fill="rgba(239,68,68,0.35)" stroke="#ef4444" stroke-width="2" class="pu"/>' : '') +
          '<rect x="-64" y="-9" width="128" height="17" rx="5" fill="#07101d" stroke="' + col + '" stroke-width="1.6"/>' +
          '<text x="0" y="0" font-size="6.2" fill="#fff" font-weight="800" text-anchor="middle">' + esc(labelTxt) + '</text>' +
        '</g>' +
      '</g>';
    });
    g.innerHTML = html;
  }

  function showBaOnMapInspector(b, pt) {
    const box = $('#mapInfo'); if (!box || !b) return;
    const places = A.BA_MAP_PLACES || [];
    const ar = A.prefs.lang === 'ar';
    const opts = places.map((p) => '<option value="' + esc(p.id) + '"' + (p.id === b.location ? ' selected' : '') + '>📍 ' + esc(ar ? p.ar : p.en) + '</option>').join('');
    const grid = pt ? 'ABCDEFGHIJ'[Math.max(0, Math.min(9, Math.floor((pt.x - 60) / 88)))] + (Math.max(0, Math.min(7, Math.floor((pt.y - 50) / 75))) + 1) : 'G3';
    box.innerHTML = '<section class="card infopanel" style="border:1.5px solid var(--blue)">' +
      '<div class="row between wrap">' +
        '<h3>' + esc(t('ba_map_inspector_title')) + ' — <span style="color:var(--blue)">' + esc(b.setId + ' · ' + b.wearer) + '</span></h3>' +
        '<div class="row wrap">' +
          '<button type="button" class="btn sm pri" id="mapBaOpenQrBtn">' + esc(t('ba_qr_loc_btn')) + '</button>' +
          '<a class="btn sm" href="#/ba">🫁 ' + esc(t('n_ba')) + '</a>' +
          '<button type="button" class="iconbtn" data-act="closeinfo" aria-label="' + esc(t('close')) + '">' + A.ico('x') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="row wrap" style="gap:12px;margin:8px 0;padding:10px;background:var(--navy);border-radius:10px;border:1px solid var(--line-hi)">' +
        '<label style="flex:1;min-width:min(100%,240px)"><b>' + esc(t('ba_pick_place')) + '</b>' +
          '<select id="mapBaMovePlace" style="margin-top:4px;font-weight:700;border-color:var(--accent)">' + opts + '</select>' +
        '</label>' +
        '<div><span class="muted sm">' + esc(t('ba_pressure')) + '</span><div><b style="font-size:18px;color:#4ade80">' + esc(b.pressure + ' bar') + '</b></div></div>' +
        '<div><span class="muted sm">' + esc(t('f_team')) + '</span><div><b>🚒 ' + esc(b.team || 'Alpha-1') + '</b></div></div>' +
        '<div><span class="muted sm">GRID / COORDS</span><div><b style="color:var(--blue)">Grid ' + esc(grid) + ' (' + Math.round(pt.x) + ',' + Math.round(pt.y) + ')</b></div></div>' +
      '</div>' +
      buildPfpHtml(b.location || 'LNG Tank TK-2', pt, grid) +
    '</section>';
    const qrBtn = $('#mapBaOpenQrBtn');
    if (qrBtn) qrBtn.onclick = () => { if (A.openBaLocationQrModal) A.openBaLocationQrModal(b); };
    const mvSel = $('#mapBaMovePlace');
    if (mvSel) mvSel.onchange = async () => {
      b.location = mvSel.value;
      await window.DB.put('ba', b, { force: true });
      await A.load();
      A.focusBaOnMap(b.id);
    };
  }

  function drawHydrantRelay(targetPt) {
    const d = doc(), V = v4();
    if (!d || !V || !V.HY) return;
    const svg = d.getElementById('m'); if (!svg) return;
    const pt = targetPt || getTargetPt();
    const old = d.getElementById('v5RelayLayer'); if (old) old.remove();
    const g = d.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.id = 'v5RelayLayer'; g.setAttribute('pointer-events', 'none');
    const oos = V.HO || new Set();
    const nearest3 = V.HY
      .filter((h) => !oos.has(h[2]))
      .map((h) => {
        const distSvg = Math.hypot(h[0] - pt.x, h[1] - pt.y);
        const distM = Math.max(10, Math.round(distSvg * 0.85));
        const hoses = Math.max(1, Math.ceil(distM / 25));
        return { x: h[0], y: h[1], id: h[2], distM, hoses };
      })
      .sort((a, b) => a.distM - b.distM)
      .slice(0, 3);

    g.innerHTML = nearest3.map((h, i) => {
      const mx = Math.round((h.x + pt.x) / 2), my = Math.round((h.y + pt.y) / 2) + (i - 1) * 12;
      const col = i === 0 ? '#22c55e' : '#38bdf8';
      return '<g>' +
        '<line x1="' + h.x + '" y1="' + h.y + '" x2="' + pt.x + '" y2="' + pt.y + '" stroke="' + col + '" stroke-width="2.4" stroke-dasharray="5 3" opacity="0.92"/>' +
        '<circle cx="' + h.x + '" cy="' + h.y + '" r="10" fill="none" stroke="' + col + '" stroke-width="2.2" class="pu"/>' +
        '<g transform="translate(' + mx + ',' + my + ')">' +
          '<rect x="-54" y="-8" width="108" height="15" rx="4" fill="#07101d" stroke="' + col + '" stroke-width="1.2"/>' +
          '<text x="0" y="0" font-size="6.3" fill="#f8fafc" font-weight="800" text-anchor="middle">💧 FH-' + String(h.id).padStart(2, '0') + ' · ' + h.distM + 'm (' + h.hoses + '×25m)</text>' +
        '</g>' +
      '</g>';
    }).join('');
    svg.appendChild(g);
    A.toast(t('map_relay_toast'), 'ok');
    return nearest3;
  }

  async function exportMapSnapshot() {
    const d = doc(); if (!d) return;
    const svg = d.getElementById('m'); if (!svg) return;
    try {
      const clone = svg.cloneNode(true);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', '1600');
      clone.setAttribute('height', '1248');
      const svgXml = new XMLSerializer().serializeToString(clone);
      const svgBlob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = async () => {
        const cv = document.createElement('canvas');
        cv.width = 1600; cv.height = 1248;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#f7f9fb';
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        const pngDataUrl = cv.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngDataUrl;
        a.download = 'Khor_Samar_Tactical_Map_' + A.today() + '.png';
        document.body.appendChild(a); a.click(); a.remove();
        /* Also attach to the active open incident if any exists */
        const activeInc = (A.cache.incidents || []).find((i) => i.status !== 'closed');
        if (activeInc && window.DB) {
          const thumbCv = document.createElement('canvas');
          thumbCv.width = 800; thumbCv.height = 624;
          thumbCv.getContext('2d').drawImage(cv, 0, 0, 800, 624);
          const jpegUrl = thumbCv.toDataURL('image/jpeg', 0.78);
          activeInc.photos = (activeInc.photos || []).concat([jpegUrl]);
          await window.DB.put('incidents', activeInc, { force: true });
        }
        A.toast(t('map_snap_toast'), 'ok');
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        A.download('Khor_Samar_Tactical_Map_' + A.today() + '.svg', svgXml, 'image/svg+xml;charset=utf-8');
        A.toast(t('map_snap_toast'), 'ok');
      };
      img.src = url;
    } catch (e) {
      A.toast(e.message, 'bad');
    }
  }

  function ensureMapFloatingControls() {
    const h = host();
    let fc = $('#v5FloatCtrl', h);
    if (!fc) {
      fc = document.createElement('div');
      fc.id = 'v5FloatCtrl';
      fc.className = 'v5-float-ctrl';
      fc.innerHTML =
        '<div class="v5-fc-bar">' +
          '<button type="button" class="v5-fc-btn" data-fc="zin" title="Zoom In">＋</button>' +
          '<button type="button" class="v5-fc-btn" data-fc="zout" title="Zoom Out">−</button>' +
          '<button type="button" class="v5-fc-btn" data-fc="fit" title="Fit Full Plant">⟲</button>' +
          '<button type="button" class="v5-fc-btn" data-fc="relay" title="3-Hydrant Water Relay">💧</button>' +
          '<button type="button" class="v5-fc-btn" data-fc="cordon" title="3-Zone Hazard Cordon">⭕</button>' +
          '<button type="button" class="v5-fc-btn" data-fc="snap" title="Export PNG Snapshot">📸</button>' +
          '<button type="button" class="v5-fc-btn" data-fc="legend" title="Interactive Map Legend">📖</button>' +
        '</div>' +
        '<div id="v5FloatLegend" class="v5-fc-legend" hidden>' +
          '<div class="row between" style="margin-bottom:4px"><b>' + esc(t('map_legend_title')) + '</b><button type="button" class="v5-fc-btn" data-fc="legend" style="min-width:22px;min-height:22px;padding:0 4px">✕</button></div>' +
          '<div class="v5-leg-grid">' +
            '<button type="button" class="v5-leg-item" data-leg="Hydrant"><i style="color:#e53935">●</i> Hydrants (FH-01..82)</button>' +
            '<button type="button" class="v5-leg-item" data-leg="Monitor"><i style="color:#00acc1">◆</i> Foam/Water Monitors</button>' +
            '<button type="button" class="v5-leg-item" data-leg="Gas detector"><i style="color:#eab308">◆G</i> Gas Detectors (%LFL)</button>' +
            '<button type="button" class="v5-leg-item" data-leg="Flame detector"><i style="color:#f97316">▲F</i> Optical Flame Detectors</button>' +
            '<button type="button" class="v5-leg-item" data-leg="ESD"><i style="color:#dc2626">■E</i> ESD Shutdown Valves</button>' +
            '<button type="button" class="v5-leg-item" data-leg="TK-"><i style="color:#38bdf8">🛢️</i> Cryogenic LNG Tanks</button>' +
            '<button type="button" class="v5-leg-item" data-leg="TRAIN"><i style="color:#10b981">🏭</i> Liquefaction Trains 1-5</button>' +
            '<button type="button" class="v5-leg-item" data-leg="FIRE STATION"><i style="color:#facc15">🚒</i> Fire Station & ICP</button>' +
          '</div>' +
        '</div>';
      fc.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const b = ev.target.closest('[data-fc]');
        if (b) {
          const cmd = b.dataset.fc;
          if (cmd === 'zin') zoomSvg(0.78);
          else if (cmd === 'zout') zoomSvg(1.28);
          else if (cmd === 'fit') resetSvg();
          else if (cmd === 'relay') drawHydrantRelay();
          else if (cmd === 'cordon') { const pt = getTargetPt(); drawCordon(pt.x, pt.y); }
          else if (cmd === 'snap') exportMapSnapshot();
          else if (cmd === 'legend') { const lg = $('#v5FloatLegend', fc); if (lg) lg.hidden = !lg.hidden; }
          return;
        }
        const leg = ev.target.closest('[data-leg]');
        if (leg) {
          const kw = leg.dataset.leg;
          jumpToAsset(kw);
        }
      });
      h.appendChild(fc);
    }
    return fc;
  }
  function drawRuler(p1, p2) {
    const d = doc(); if (!d) return;
    const svg = d.getElementById('m'); if (!svg) return;
    const old = d.getElementById('v5Ruler'); if (old) old.remove();
    const g = d.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.id = 'v5Ruler'; g.setAttribute('pointer-events', 'none');
    if (!p2) {
      g.innerHTML = '<circle cx="' + p1.x + '" cy="' + p1.y + '" r="6" fill="#38bdf8" stroke="#fff" stroke-width="2"/>';
      svg.appendChild(g);
      return;
    }
    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    const distMeters = Math.max(1, Math.round(Math.hypot(dx, dy) * 0.85));
    const deg = Math.round(((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360);
    const hoses = Math.max(1, Math.ceil(distMeters / 25));
    const mx = Math.round((p1.x + p2.x) / 2), my = Math.round((p1.y + p2.y) / 2);
    rulerReadout = t('ruler_readout', { m: distMeters, deg, h: hoses });
    const rb = $('#rulerBadge');
    if (rb) { rb.className = 'bd bd-info'; rb.textContent = rulerReadout; }
    g.innerHTML =
      '<line x1="' + p1.x + '" y1="' + p1.y + '" x2="' + p2.x + '" y2="' + p2.y + '" stroke="#38bdf8" stroke-width="2.8" stroke-dasharray="6 3"/>' +
      '<circle cx="' + p1.x + '" cy="' + p1.y + '" r="5.5" fill="#0284c7" stroke="#fff" stroke-width="1.8"/>' +
      '<circle cx="' + p2.x + '" cy="' + p2.y + '" r="5.5" fill="#f97316" stroke="#fff" stroke-width="1.8"/>' +
      '<g transform="translate(' + mx + ',' + (my - 14) + ')">' +
        '<rect x="-86" y="-12" width="172" height="22" rx="5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>' +
        '<text x="0" y="2" fill="#f8fafc" font-size="8.5" font-weight="800" text-anchor="middle">' + distMeters + ' m · ' + deg + '° · ' + hoses + ' × 25m Hose</text>' +
      '</g>';
    svg.appendChild(g);
  }
  let lastTapPt = null, lastTapName = '';
  function jumpToAsset(query) {
    const norm = (s) => String(s || '').trim().toLowerCase().replace(/[-_\s]+/g, ' ');
    const q = norm(query); if (!q) return;
    const d = doc(); if (!d) return;
    if (!assetCatalog.length) buildCatalog(d);
    const hit =
      assetCatalog.find((a) => norm(a.name) === q) ||
      assetCatalog.find((a) => a.isBlk && norm(a.name).startsWith(q)) ||
      assetCatalog.find((a) => norm(a.name).startsWith(q)) ||
      assetCatalog.find((a) => a.isBlk && norm(a.name).includes(q)) ||
      assetCatalog.find((a) => norm(a.name).includes(q) || norm(a.grid) === q);
    if (!hit) return A.toast(t('no_match'), 'info');
    const svg = d.getElementById('m');
    const vw = 340, vh = vw * 780 / 1000;
    const nx = Math.max(0, Math.min(1000 - vw, hit.cx - vw / 2));
    const ny = Math.max(0, Math.min(780 - vh, hit.cy - vh / 2));
    svg.setAttribute('viewBox', [nx, ny, vw, vh].join(' '));
    highlightPoint(hit.cx, hit.cy, Math.max(18, Math.max(hit.w, hit.h) * 0.65));
    lastTapEl = hit.el;
    lastTapPt = { x: hit.cx, y: hit.cy };
    lastTapName = hit.name;
    showEquip(hit.name, lastTapPt);
  }

  document.addEventListener('click', async (e) => {
    const preset = e.target.closest('[data-layer-preset]');
    if (preset) { applyLayerPreset(preset.dataset.layerPreset); return; }
    const ly = e.target.closest('[data-v4l]');
    if (ly) {
      const k = ly.dataset.v4l, d = doc();
      setLayerVisible(d, k, !layerState[k]);
      return;
    }
    const b = e.target.closest('[data-annmode]');
    if (b) {
      if (!['off', 'ruler', 'roadblock', 'hydrantoos'].includes(b.dataset.annmode) && !A.can('annot')) return A.toast(t('err_denied'), 'bad');
      A.S.annMode = b.dataset.annmode;
      rulerPtA = null;
      A.render();
      return;
    }
    const a = e.target.closest('[data-act]'); if (!a) return;
    switch (a.dataset.act) {
      case 'mzoom': zoomSvg(Number(a.dataset.zf) || 0.8); break;
      case 'mreset': resetSvg(); break;
      case 'mrelay': drawHydrantRelay(); break;
      case 'msnap': exportMapSnapshot(); break;
      case 'mclear': {
        const d = doc(); if (d && d.getElementById('clr')) d.getElementById('clr').click();
        clearUnits();
        resetSvg();
        closeMapPopup();
        syncAllMapHud();
        break;
      }
      case 'reopenroad': {
        const V = v4();
        const idx = Number(a.dataset.idx);
        if (V && V.PINS && V.PINS.close[idx]) {
          V.PINS.close.splice(idx, 1);
          V.pinChanged('Road point reopened');
        } else {
          const d = doc(); if (d) { const ch = d.querySelector('#pl .chip[data-t="close"][data-i="' + a.dataset.idx + '"]'); if (ch) ch.click(); }
        }
        recalcDispatchedUnits();
        setTimeout(syncAllMapHud, 40);
        break;
      }
      case 'clearroads': {
        const V = v4();
        if (V && V.PINS) {
          V.PINS.close.length = 0;
          V.pinChanged('All roads reopened');
        }
        recalcDispatchedUnits();
        setTimeout(syncAllMapHud, 40);
        break;
      }
      case 'restorehyd': toggleHydrantOos(Number(a.dataset.id)); break;
      case 'clearhydrants': {
        const V = v4();
        if (V && V.HO) {
          V.HO.clear();
          V.pinChanged('All hydrants restored to service');
          simLog('✅ All hydrants restored to service');
          syncAllMapHud();
        }
        break;
      }
      case 'dispunit': dispatchUnit(a.dataset.id); break;
      case 'recallunit': recallUnit(a.dataset.id); break;
      case 'clearunits': if(command612())clearUnits(); break;
      case 'iapmodal': A.openIapModal(); break;
      case 'wxmodal': A.openWeatherModal(); break;
      case 'simstart': simStart(); A.render(); break;
      case 'simpause': simState.paused = !simState.paused; current?.options.pauseChange(simState.paused);syncSimUI();a.textContent=t(simState.paused?'sim_resume':'sim_pause');break;
      case 'simreset': simReset(); A.render(); break;
      case 'siminj': simTriggerInject(a.dataset.inj); break;
      case 'simdec': {
        if (!simState.on || simState.paused || !simState.dec) break;
        const idx = Number(a.dataset.idx) || 0;
        const o = simState.dec.data.opts[idx];
        if (o) {
          const pts = o[2];
          simState.decisionResult = {scenario:simState.dec.key,choice:idx,correct:pts>0};
          simLog(simState.dec.data.q[A.prefs.lang==='ar'?0:1]+' · '+o[A.prefs.lang==='ar'?0:1]);
          const msg = A.prefs.lang === 'ar' ? o[3] : o[4];
          simLog((pts > 0 ? '✔ ' : '✖ ') + msg);
          A.toast((pts > 0 ? '✔ ' : '✖ ') + msg, pts > 0 ? 'ok' : 'bad');
        }
        simState.dec = null;
        syncSimUI();
        break;
      }
      case 'simtab': {
        simState.tab = a.dataset.tab || 'dir';
        $$('.sim-tab').forEach((tb) => tb.classList.toggle('on', tb.dataset.tab === simState.tab));
        renderSimConsole();
        break;
      }
      case 'quizpick': {
        const qSc = QUIZ_BANK[simState.quizIdx] || QUIZ_BANK[0];
        const qObj = qSc.questions[simState.quizStep] || qSc.questions[0];
        const idx = Number(a.dataset.idx) || 0;
        const ok = idx === qObj.ans;
        if (!simState.on || simState.paused || simState.answers.has(questionKey())) break;
        simState.answers.set(questionKey(),ok);
        simState.quizTotal++;
        if (ok) simState.quizScore++;
        simState.score = Math.round(100*simState.quizScore/simState.quizTotal);
        simLog('🎯 ' + qSc.id + ' · ' + (simState.quizStep+1) + (ok?' ✅':' ✖'));
        syncSimUI();
        break;
      }
      case 'quiznext': {
        const qSc = QUIZ_BANK[simState.quizIdx] || QUIZ_BANK[0];
        simState.quizStep = (simState.quizStep + 1) % qSc.questions.length;
        renderSimConsole();
        break;
      }
      case 'quizsave':
      case 'simsavedrill':
      case 'simsendaar': {
        await A.training68.save(simState,SIM_SCENARIOS[simState.scIdx]||SIM_SCENARIOS[0],a.dataset.act==='simsendaar');
        break;
      }

      case 'cordon': {
        if (!lastTapPt) break;
        drawCordon(lastTapPt.x, lastTapPt.y);
        const d = doc();
        if (d && d.getElementById('m')) d.getElementById('m').setAttribute('viewBox', '0 0 1000 780');
        break;
      }
      case 'pfp': {
        const pfpEl = $('#pfpDrawer');
        if (pfpEl) pfpEl.hidden = !pfpEl.hidden;
        place();
        break;
      }
      case 'pfpedit': {
        openPfpEditorModal(a.dataset.name || lastTapName || 'UNIT', lastTapPt, '');
        break;
      }
      case 'pfpprint': {
        const pfpNode = $('#pfpDrawer') || $('#mapInfo');
        if (pfpNode && A.printHtml) {
          const dir = A.prefs && A.prefs.lang === 'ar' ? 'rtl' : 'ltr';
          const pTitle = 'Pre-Fire Plan — ' + (lastTapName || 'Khor Samar LNG Terminal');
          const pHtml = '<!doctype html><html dir="' + dir + '"><head><meta charset="utf-8"><title>' + esc(pTitle) + '</title>' +
            '<style>body{font:13px/1.55 "Segoe UI",Tahoma,Arial,sans-serif;color:#111;margin:14mm;background:#fff}h3,h4{color:#0f172a;margin:0 0 8px}.pfp-sheet{border:1px solid #94a3b8;border-inline-start:4px solid #ea580c;padding:12px;border-radius:8px;background:#fff}.pfp-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}.pfp-grid>div{border:1px solid #cbd5e1;border-radius:6px;padding:8px;background:#f8fafc}.pfp-grid span{display:block;font-size:11px;color:#475569;font-weight:700}.pfp-grid b{display:block;font-size:12.5px;color:#0f172a;margin-top:2px}button,.btn,.iconbtn{display:none!important}</style></head><body>' +
            '<h2 style="border-bottom:3px solid #ea580c;padding-bottom:6px;margin:0 0 12px">' + esc(pTitle) + '</h2>' +
            pfpNode.innerHTML + '</body></html>';
          A.printHtml(pHtml, pTitle);
        } else {
          window.print();
        }
        break;
      }
      case 'mapfs': { const h = $('#engineHost'); if (h.requestFullscreen) h.requestFullscreen().catch(() => A.toast(t('fs_fail'), 'bad')); else A.toast(t('fs_fail'), 'bad'); break; }
      case 'maphud': { const cur = !!A.S.mapHudOpen; A.S.mapHudOpen = !cur; A.render(); break; }
      case 'mapbuilder': { if (A.toggleMapBuilder) A.toggleMapBuilder(); break; }
      case 'ptwmodal': { openPtwModal(); break; }
      case 'mapdefault': { await resetMapToDefault(); break; }
      case 'annlist': annList(); break;
      case 'newfromMap': A.prefill = JSON.parse(a.dataset.pf); A.openForm('equipment'); break;
      case 'incfromMap': A.prefill = JSON.parse(a.dataset.pf); A.openForm('incidents'); break;
      case 'v4pop': {
        const d = doc(), w = frame && frame.contentWindow;
        if (!d || !w) break;
        if (a.dataset.cmd === 'close' && lastTapPt) {
          toggleRoadAt(lastTapPt.x, lastTapPt.y);
          break;
        }
        /* Trigger V4's built-in Dijkstra route / LNG plume / Process fire on the selected map asset */
        if (lastTapPt && typeof w.openPop === 'function') {
          w.openPop(lastTapPt.x, lastTapPt.y);
          if (a.dataset.cmd === 'route'){if(v4()?.active)dispatchUnit('e1');else w.routeTo?.()}
          else if (typeof w.declare === 'function'){fleet612=null;w.declare(a.dataset.cmd);syncAllMapHud();}
          setTimeout(syncAllMapHud, 40);
        }
        break;
      }
      case 'annedit': annEdit(a.dataset.id); break;
      case 'anndel': annDel(a.dataset.id); break;
      default: break;
    }
  });

  function svgPoint(svg, ev) { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }

  /* ---------------- Floating On-Map Tactical Action Menu (Hover / Click Any Location) ---------------- */
  let hoverTimer = null, popupHoverInside = false, lastPopupScreen = { x: 260, y: 180 }, lastPopupMsg = '';
  if (A.S.autoHoverMenu === undefined) A.S.autoHoverMenu = false;

  function ensureMapPopupEl() {
    const h = host();
    let p = $('#v5MapPopup', h);
    if (!p) {
      p = document.createElement('div');
      p.id = 'v5MapPopup';
      p.className = 'v5-mpop';
      p.hidden = true;
      p.addEventListener('mouseenter', () => { popupHoverInside = true; clearTimeout(hoverTimer); });
      p.addEventListener('mouseleave', () => { popupHoverInside = false; });
      p.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-mpop]');
        if (!b) return;
        ev.stopPropagation();
        handleMapPopupAction(b.dataset.mpop);
      });
      p.addEventListener('change', (ev) => {
        if (ev.target && ev.target.id === 'v5AutoHoverToggle') {
          A.S.autoHoverMenu = !!ev.target.checked;
        }
      });
      h.appendChild(p);
    }
    return p;
  }

  function closeMapPopup() {
    const p = $('#v5MapPopup');
    if (p) p.hidden = true;
    const d = doc();
    if (d) {
      const hr = d.getElementById('v5HoverReticle');
      if (hr) hr.remove();
    }
  }

  function drawHoverReticle(x, y, nx, ny, roadClosed) {
    const d = doc(); if (!d) return;
    const svg = d.getElementById('m'); if (!svg) return;
    let g = d.getElementById('v5HoverReticle');
    if (!g) {
      g = d.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.id = 'v5HoverReticle';
      g.setAttribute('pointer-events', 'none');
      svg.appendChild(g);
    }
    const rCol = roadClosed ? '#ef4444' : '#38bdf8';
    g.innerHTML =
      (nx != null ? '<line x1="' + x + '" y1="' + y + '" x2="' + nx + '" y2="' + ny + '" stroke="' + rCol + '" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.85"/>' +
      '<circle cx="' + nx + '" cy="' + ny + '" r="7" fill="none" stroke="' + rCol + '" stroke-width="2"/>' : '') +
      '<circle cx="' + x + '" cy="' + y + '" r="11" fill="rgba(56,189,248,0.14)" stroke="#f97316" stroke-width="2"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="2.5" fill="#f97316"/>';
  }

  function openMapPopup(pt, clientX, clientY, assetName, msgHtml) {
    const V = v4();
    if (!V || !V.NODE || !V.near) return;
    const p = ensureMapPopupEl();
    lastTapPt = { x: Math.round(pt.x), y: Math.round(pt.y) };
    const nKey = V.near(lastTapPt.x, lastTapPt.y);
    const n = V.NODE[nKey] || [lastTapPt.x, lastTapPt.y];
    const roadName = V.hroad(n) || 'Plant Road';
    const roadGrid = V.gr(n[0], n[1]);
    const grid = V.gr(lastTapPt.x, lastTapPt.y);
    const isRoadClosed = (V.PINS.close || []).some((a) => Math.hypot(a[0] - n[0], a[1] - n[1]) < 16);
    const nearHyd = (V.HY && V.HY.length)
      ? V.HY.reduce((best, h) => Math.hypot(h[0] - lastTapPt.x, h[1] - lastTapPt.y) < Math.hypot(best[0] - lastTapPt.x, best[1] - lastTapPt.y) ? h : best, V.HY[0])
      : null;
    const hydId = nearHyd ? nearHyd[2] : 1;
    const isHydOos = nearHyd && V.HO && V.HO.has(hydId);
    const titleStr = assetName ? assetName.split(' - ')[0] : (roadName + ' · Grid ' + grid);
    lastTapName = titleStr;
    if (msgHtml !== undefined) lastPopupMsg = msgHtml;

    drawHoverReticle(lastTapPt.x, lastTapPt.y, n[0], n[1], isRoadClosed);

    p.innerHTML =
      '<div class="v5-mpop-hdr">' +
        '<div>' +
          '<b>📍 ' + esc(titleStr) + '</b>' +
          '<span class="muted sm">Grid ' + esc(grid) + ' (X:' + lastTapPt.x + ' Y:' + lastTapPt.y + ') · ' + esc(roadName) + '</span>' +
        '</div>' +
        '<div class="row" style="gap:6px">' +
          '<label class="muted sm" style="display:flex;align-items:center;gap:3px;cursor:pointer;font-size:10.5px"><input id="v5AutoHoverToggle" type="checkbox"' + (A.S.autoHoverMenu ? ' checked' : '') + '> ' + esc(t('mpop_hover_auto')) + '</label>' +
          '<button type="button" class="iconbtn" data-mpop="close" aria-label="' + esc(t('close')) + '" style="min-width:26px;min-height:26px">✕</button>' +
        '</div>' +
      '</div>' +
      '<div>' +
        '<div class="v5-mpop-sec">' + esc(t('mpop_road_title')) + '</div>' +
        '<button type="button" class="v5-mpop-roadbtn ' + (isRoadClosed ? 'open-rd' : 'close-rd') + '" data-mpop="road">' +
          '<span>' + esc(t(isRoadClosed ? 'mpop_road_open' : 'mpop_road_close', { r: roadName + ' (' + roadGrid + ')' })) + '</span>' +
          '<span class="bd ' + (isRoadClosed ? 'bd-crit' : 'bd-ok') + '">' + esc(t(isRoadClosed ? 'mpop_road_st_closed' : 'mpop_road_st_open')) + '</span>' +
        '</button>' +
      '</div>' +
      '<div>' +
        '<div class="v5-mpop-sec">' + esc(t('mpop_emerg_title')) + '</div>' +
        '<div class="v5-mpop-grid">' +
          '<button type="button" class="v5-mpop-btn emg" data-mpop="lng">' + esc(t('mpop_lng')) + '</button>' +
          '<button type="button" class="v5-mpop-btn emg" data-mpop="proc">' + esc(t('mpop_proc')) + '</button>' +
          '<button type="button" class="v5-mpop-btn emg" data-mpop="flare">' + esc(t('mpop_flare')) + '</button>' +
          '<button type="button" class="v5-mpop-btn emg" data-mpop="jetty">' + esc(t('mpop_jetty')) + '</button>' +
        '</div>' +
      '</div>' +
      '<div>' +
        '<div class="v5-mpop-sec">' + esc(t('mpop_disp_title')) + '</div>' +
        '<div class="v5-mpop-grid">' +
          '<button type="button" class="v5-mpop-btn act" data-mpop="route">' + esc(t('mpop_route')) + '</button>' +
          '<button type="button" class="v5-mpop-btn act" data-mpop="ft2">' + esc(t('mpop_ft2')) + '</button>' +
          '<button type="button" class="v5-mpop-btn act" data-mpop="amb1">' + esc(t('mpop_amb1')) + '</button>' +
          '<button type="button" class="v5-mpop-btn act" data-mpop="hyd">' + esc(t(isHydOos ? 'mpop_hyd_ok' : 'mpop_hyd_oos', { id: String(hydId).padStart(2, '0') })) + '</button>' +
          '<button type="button" class="v5-mpop-btn act" data-mpop="cordon">' + esc(t('mpop_cordon')) + '</button>' +
          '<button type="button" class="v5-mpop-btn act" data-mpop="relay">' + esc(t('map_relay_btn')) + '</button>' +
          '<button type="button" class="v5-mpop-btn act" data-mpop="cas">' + esc(t('mpop_cas')) + '</button>' +
          '<button type="button" class="v5-mpop-btn act" data-mpop="pfp">' + esc(t('mpop_pfp')) + '</button>' +
          '<button type="button" class="v5-mpop-btn act" data-mpop="snap">' + esc(t('map_snap_btn')) + '</button>' +
          '<button type="button" class="v5-mpop-btn act" data-mpop="v5inc">📝 ' + esc(t('map_declare_inc')) + '</button>' +
        '</div>' +
      '</div>' +
      (lastPopupMsg ? '<div id="v5MapPopupMsg" class="v5-mpop-msg">' + lastPopupMsg + '</div>' : '');

    p.hidden = false;
    if (clientX != null && clientY != null) {
      lastPopupScreen = { x: clientX, y: clientY };
    }
    const hRect = host().getBoundingClientRect();
    const pw = 365, ph = p.offsetHeight || 310;
    let left = lastPopupScreen.x + 16;
    let top = lastPopupScreen.y - 24;
    if (left + pw > hRect.width - 8) left = Math.max(8, lastPopupScreen.x - pw - 16);
    if (top + ph > hRect.height - 8) top = Math.max(8, hRect.height - ph - 8);
    if (top < 8) top = 8;
    p.style.left = left + 'px';
    p.style.top = top + 'px';
  }

  function handleMapPopupAction(cmd) {
    if (cmd === 'close') { closeMapPopup(); return; }
    if (!lastTapPt) return;
    const d = doc(), V = v4(), w = frame && frame.contentWindow;
    if (!d || !V || !w) return;
    if (cmd === 'road') {
      const res = toggleRoadAt(lastTapPt.x, lastTapPt.y);
      if (A.playSound) A.playSound('road');
      const msg = res
        ? (res.closedNow ? '⛔ <b>' + esc(res.roadName) + ' (' + esc(res.grid) + ')</b> CLOSED — Routes recalculated' : '🟢 <b>' + esc(res.roadName) + ' (' + esc(res.grid) + ')</b> REOPENED')
        : '';
      openMapPopup(lastTapPt, null, null, lastTapName, msg);
      return;
    }
    if (['lng', 'proc', 'flare', 'jetty'].includes(cmd)) {
      if (A.playSound) A.playSound('siren');
      w.openPop(lastTapPt.x, lastTapPt.y);
      fleet612=null;w.declare(cmd);syncAllMapHud();
      highlightPoint(lastTapPt.x, lastTapPt.y, 24);
      drawCordon(lastTapPt.x, lastTapPt.y);
      drawHydrantRelay(lastTapPt);
      setTimeout(syncAllMapHud, 40);
      openMapPopup(lastTapPt, null, null, lastTapName, '🚨 <b>Emergency Declared (' + cmd.toUpperCase() + ')</b> @ Grid ' + esc(V.gr(lastTapPt.x, lastTapPt.y)) + ' — Wind plume, 3-Hydrant relay & F&G alarms updated.');
      return;
    }
    if (cmd === 'relay') {
      const h3 = drawHydrantRelay(lastTapPt) || [];
      const txt = h3.map((h) => 'FH-' + String(h.id).padStart(2, '0') + ' (' + h.distM + 'm · ' + h.hoses + '×25m)').join(' · ');
      openMapPopup(lastTapPt, null, null, lastTapName, '💧 <b>3-Hydrant Relay Plotted:</b> ' + esc(txt));
      return;
    }
    if (cmd === 'snap') {
      exportMapSnapshot();
      return;
    }
    if (cmd === 'route') {
      if (A.playSound) A.playSound('road');
      w.openPop(lastTapPt.x, lastTapPt.y);
      dispatchUnit('e1');
      closeMapPopup();
      return;
    }
    if (cmd === 'ft2' || cmd === 'amb1') {
      if (A.playSound) A.playSound('road');
      dispatchUnit(cmd);closeMapPopup();
      return;
    }
    if (cmd === 'hyd') {
      const nearHyd = V.HY.reduce((best, h) => Math.hypot(h[0] - lastTapPt.x, h[1] - lastTapPt.y) < Math.hypot(best[0] - lastTapPt.x, best[1] - lastTapPt.y) ? h : best, V.HY[0]);
      if (nearHyd) {
        toggleHydrantOos(nearHyd[2]);
        const isOut = V.HO.has(nearHyd[2]);
        openMapPopup(lastTapPt, null, null, lastTapName, (isOut ? '🚫 <b>FH-' + nearHyd[2] + ' Marked OUT OF SERVICE</b> — Failover active' : '✅ <b>FH-' + nearHyd[2] + ' Restored to Service</b>'));
      }
      return;
    }
    if (cmd === 'cordon') {
      drawCordon(lastTapPt.x, lastTapPt.y);
      openMapPopup(lastTapPt, null, null, lastTapName, '⭕ <b>3-Zone Cordon Placed</b> (Hot 50m / Warm 100m / Cold 200m + Upwind ICP)');
      return;
    }
    if (cmd === 'cas') {
      w.openPop(lastTapPt.x, lastTapPt.y);
      w.tapCas();
      setTimeout(syncAllMapHud, 40);
      openMapPopup(lastTapPt, null, null, lastTapName, '🩹 <b>Casualty Marker Placed</b> @ Grid ' + esc(V.gr(lastTapPt.x, lastTapPt.y)));
      return;
    }
    if (cmd === 'pfp') {
      showEquip(lastTapName || ('Grid ' + V.gr(lastTapPt.x, lastTapPt.y)), lastTapPt);
      const pfpEl = $('#pfpDrawer');
      if (pfpEl) pfpEl.hidden = false;
      place();
      return;
    }
    if (cmd === 'v5inc') {
      const grid = V.gr(lastTapPt.x, lastTapPt.y);
      A.prefill = { type: 'industrial', location: (lastTapName || 'Plant Area') + ' (Grid ' + grid + ')', severity: 'high', desc: 'Declared from tactical map at ' + (lastTapName || ('Grid ' + grid)) };
      closeMapPopup();
      A.openForm('incidents');
    }
  }

  function bindMap(d) {
    const svg = d.getElementById('m'); if (!svg || svg.dataset.v5) return; svg.dataset.v5 = '1';

    /* Live cursor Grid + Nearest Road + Hover Action Menu Emergence */
    svg.addEventListener('mousemove', (ev) => {
      const q = svgPoint(svg, ev);
      const V = v4();
      const gx = 'ABCDEFGHIJ'[Math.max(0, Math.min(9, Math.floor((q.x - 60) / 88)))];
      const gy = Math.max(0, Math.min(7, Math.floor((q.y - 50) / 75))) + 1;
      const n = (V && V.NODE && V.near) ? V.NODE[V.near(q.x, q.y)] : null;
      const rName = (V && n && V.hroad) ? V.hroad(n) : '';
      const badge = $('#mapCoord');
      if (badge) badge.textContent = 'GRID ' + (gx || '—') + gy + (rName ? ' · ' + rName : '') + ' · X:' + Math.round(q.x) + ' Y:' + Math.round(q.y);

      if (q.x < 55 || q.x > 945 || q.y < 45 || q.y > 655) return;
      if (!A.S.autoHoverMenu || (A.S.annMode && A.S.annMode !== 'off') || popupHoverInside) return;

      const gEl = ev.target.closest('g[data-n]');
      const hoverName = gEl ? gEl.dataset.n : (rName ? rName + ' · Grid ' + (gx || 'A') + gy : '');
      const cx = ev.clientX, cy = ev.clientY;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => {
        if (popupHoverInside) return;
        lastPopupMsg = '';
        openMapPopup({ x: q.x, y: q.y }, cx, cy, hoverName, '');
      }, 300);
    });

    /* Smooth Mouse-Wheel Zoom centered on cursor */
    svg.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      const q = svgPoint(svg, ev);
      zoomSvg(ev.deltaY < 0 ? 0.84 : 1.19, q);
    }, { passive: false });

    /* Smooth Click-and-Drag Panning + 2-Finger Pinch-to-Zoom + Double-Tap Zoom */
    let drag = null;
    const ptrs = new Map();
    let pinchDist0 = 0, pinchW0 = 1000, pinchCenter0 = null;

    svg.addEventListener('dblclick', (ev) => {
      ev.preventDefault();
      const q = svgPoint(svg, ev);
      zoomSvg(0.68, q);
    });

    svg.addEventListener('pointerdown', (ev) => {
      ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (ptrs.size === 2) {
        drag = null;
        const pts = Array.from(ptrs.values());
        pinchDist0 = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const vb = (svg.getAttribute('viewBox') || '0 0 1000 780').split(/\s+/).map(Number);
        pinchW0 = vb[2] || 1000;
        pinchCenter0 = svgPoint(svg, { clientX: (pts[0].x + pts[1].x) / 2, clientY: (pts[0].y + pts[1].y) / 2 });
        return;
      }
      if (ev.button !== 0 || (A.S.annMode && A.S.annMode !== 'off')) return;
      const vb = (svg.getAttribute('viewBox') || '0 0 1000 780').split(/\s+/).map(Number);
      drag = { x0: ev.clientX, y0: ev.clientY, vb, moved: false };
    });
    svg.addEventListener('pointermove', (ev) => {
      if (ptrs.has(ev.pointerId)) ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (ptrs.size === 2 && pinchDist0 > 0) {
        const pts = Array.from(ptrs.values());
        const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const vb = (svg.getAttribute('viewBox') || '0 0 1000 780').split(/\s+/).map(Number);
        const curW = vb[2] || 1000;
        const targetW = Math.max(220, Math.min(1000, pinchW0 * (pinchDist0 / dist)));
        if (Math.abs(targetW - curW) > 4) {
          zoomSvg(targetW / curW, pinchCenter0);
        }
        return;
      }
      if (!drag) return;
      const dx = ev.clientX - drag.x0, dy = ev.clientY - drag.y0;
      if (Math.hypot(dx, dy) > 6) drag.moved = true;
      if (!drag.moved) return;
      const r = svg.getBoundingClientRect();
      const [vx, vy, vw, vh] = drag.vb;
      const nx = Math.max(0, Math.min(1000 - vw, vx - dx * (vw / Math.max(1, r.width))));
      const ny = Math.max(0, Math.min(780 - vh, vy - dy * (vh / Math.max(1, r.height))));
      svg.setAttribute('viewBox', [nx.toFixed(1), ny.toFixed(1), vw.toFixed(1), vh.toFixed(1)].join(' '));
    });
    const clearPtr = (ev) => {
      if (ev && ev.pointerId != null) ptrs.delete(ev.pointerId);
      if (ptrs.size < 2) pinchDist0 = 0;
      if (ptrs.size === 0) drag = null;
    };
    window.addEventListener('pointerup', clearPtr);
    window.addEventListener('pointercancel', clearPtr);

    svg.addEventListener('click', (ev) => {
      if (drag && drag.moved) return;
      if (A.handleMapBuilderClick && A.handleMapBuilderClick(ev, svgPoint(svg, ev))) return;
      if (ev.target.closest('[data-v5wx]')) { ev.stopImmediatePropagation(); A.openWeatherModal(); return; }
      const incPin = ev.target.closest('[data-v5incpin]');
      if (incPin) {
        ev.stopImmediatePropagation(); ev.preventDefault();
        A.S.openInc = incPin.dataset.v5incpin; A.S.keepInc = true;
        location.hash = '#/incidents';
        return;
      }
      const baPin = ev.target.closest('[data-v5bapin]');
      if (baPin) {
        ev.stopImmediatePropagation(); ev.preventDefault();
        A.focusBaOnMap(baPin.dataset.v5bapin);
        return;
      }
      const reopenEl = ev.target.closest('[data-v5reopen]');
      if (reopenEl) {
        ev.stopImmediatePropagation(); ev.preventDefault();
        const V = v4();
        const idx = Number(reopenEl.dataset.v5reopen);
        if (V && V.PINS && V.PINS.close[idx]) {
          const [px, py] = V.PINS.close[idx];
          toggleRoadAt(px, py);
        }
        return;
      }
      const q = svgPoint(svg, ev);
      if (A.S.annMode === 'roadblock') {
        ev.stopImmediatePropagation(); ev.preventDefault();
        toggleRoadAt(Math.round(q.x), Math.round(q.y));
        return;
      }
      if (A.S.annMode === 'hydrantoos') {
        ev.stopImmediatePropagation(); ev.preventDefault();
        toggleHydrantNear(Math.round(q.x), Math.round(q.y));
        return;
      }
      if (A.S.annMode === 'ruler') {
        ev.stopImmediatePropagation(); ev.preventDefault();
        const pt = { x: Math.round(q.x), y: Math.round(q.y) };
        if (!rulerPtA) { rulerPtA = pt; drawRuler(pt, null); }
        else { drawRuler(rulerPtA, pt); rulerPtA = null; }
        return;
      }
      if (A.S.annMode && A.S.annMode !== 'off') {
        if (q.x < 60 || q.x > 940 || q.y < 50 || q.y > 650) return;
        ev.stopImmediatePropagation(); ev.preventDefault(); annNew(A.S.annMode, Math.round(q.x), Math.round(q.y)); return;
      }
      const ann = ev.target.closest('[data-ann]');
      if (ann) { ev.stopImmediatePropagation(); showAnn(ann.dataset.ann); return; }
      const g = ev.target.closest('g[data-n]');
      const pt = { x: Math.round(q.x), y: Math.round(q.y) };
      lastTapPt = pt;
      if (g) {
        lastTapEl = g;
        lastTapName = g.dataset.n;
        highlightPoint(pt.x, pt.y, 20);
      } else {
        const V = v4();
        const n = (V && V.NODE && V.near) ? V.NODE[V.near(pt.x, pt.y)] : null;
        lastTapName = (V && n && V.hroad) ? (V.hroad(n) + ' · Grid ' + V.gr(pt.x, pt.y)) : ('Grid ' + (V ? V.gr(pt.x, pt.y) : 'D4'));
      }
      clearTimeout(hoverTimer);
      lastPopupMsg = '';
      openMapPopup(pt, ev.clientX, ev.clientY, lastTapName, '');
    }, true);
  }

  function getCustomPfpStore() {
    if (!A.S.customPfp) {
      try { A.S.customPfp = JSON.parse(localStorage.getItem('station650.v5.customPfp') || '{}'); }
      catch (e) { A.S.customPfp = {}; }
    }
    return A.S.customPfp;
  }
  async function saveCustomPfp(key, data) {
    const store = getCustomPfpStore();
    if (data) store[key] = data;
    else delete store[key];
    try { localStorage.setItem('station650.v5.customPfp', JSON.stringify(store)); } catch (e) { /* ignore */ }
    if (window.DB) {
      try { await window.DB.put('settings', { id: 'custom_pfp', map: store }, { force: true }); } catch (e) { /* ignore */ }
    }
  }
  function defaultPfpFor(){return {hazard:'',esd:'',cooling:'',foam:'',source:'',reviewer:'',until:''}}

  function openPfpEditorModal(name, q, grid) {
    if(!['admin','chief','hse'].includes(A.prefs.role))return;
    const key = String(name || 'UNIT').split(' - ')[0].trim().toUpperCase();
    const def = defaultPfpFor(name);
    const cur = Object.assign({}, def, getCustomPfpStore()[key] || {});
    const m = A.modal(
      '<h3>✏️ ' + esc(t('pfp_edit_btn')) + ' — ' + esc(name) + '</h3>' +
      '<form id="pfpEditForm" class="fgrid" style="margin-top:8px">' +
        '<div class="fl wide"><label>' + esc(t('pfp_hazard')) + '</label><textarea name="hazard" rows="2" required>' + esc(cur.hazard) + '</textarea></div>' +
        '<div class="fl wide"><label>' + esc(t('pfp_esd')) + '</label><textarea name="esd" rows="2" required>' + esc(cur.esd) + '</textarea></div>' +
        '<div class="fl"><label>' + esc(t('pfp_cooling')) + '</label><input name="cooling" value="' + esc(cur.cooling) + '" required></div>' +
        '<div class="fl"><label>' + esc(t('pfp_foam')) + '</label><input name="foam" value="' + esc(cur.foam) + '" required></div>' +
        '<label class="fl wide">'+(A.prefs.lang==='ar'?'مرجع الوثيقة':'Document reference')+'<input name="source" required maxlength="180" value="'+esc(cur.source)+'"></label>'+
        '<label class="fl">'+(A.prefs.lang==='ar'?'المراجع':'Reviewer')+'<input name="reviewer" maxlength="90" value="'+esc(cur.reviewer)+'"></label>'+
        '<label class="fl">'+(A.prefs.lang==='ar'?'صالح حتى':'Valid through')+'<input type="date" name="until" value="'+esc(cur.until)+'"></label>'+
        '<div class="mact wide">' +
          '<button type="button" class="btn" id="pfpResetBtn">' + esc(t('pfp_reset_btn')) + '</button>' +
          '<button type="button" class="btn" data-x="c">' + esc(t('cancel')) + '</button>' +
          '<button class="btn pri">' + esc(t('save')) + '</button>' +
        '</div>' +
      '</form>',
      'wide'
    );
    m.onclick = async (e) => {
      if (e.target.closest('[data-x=c]')) A.closeModal();
      if (e.target.closest('#pfpResetBtn')) {
        await saveCustomPfp(key, null);
        A.closeModal();
        showEquip(name, q);
        const pfpEl = $('#pfpDrawer'); if (pfpEl) pfpEl.hidden = false;
      }
    };
    $('#pfpEditForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await saveCustomPfp(key, {
        source:fd.get('source').trim(),reviewer:fd.get('reviewer').trim(),until:fd.get('until'),edited:A.today(),
        hazard: String(fd.get('hazard') || '').trim(),
        esd: String(fd.get('esd') || '').trim(),
        cooling: String(fd.get('cooling') || '').trim(),
        foam: String(fd.get('foam') || '').trim()
      });
      await A.logAct('pfp-edit', key);
      A.closeModal();
      A.toast(t('pfp_saved_toast', { n: key }), 'ok');
      showEquip(name, q);
      const pfpEl = $('#pfpDrawer'); if (pfpEl) pfpEl.hidden = false;
    };
  }
  A.openPfpEditorModal = openPfpEditorModal;

  function buildPfpHtml(name, q, grid) {
    const key = String(name || 'UNIT').split(' - ')[0].trim().toUpperCase();
    const custom = getCustomPfpStore()[key];
    const { hazard, esd, cooling, foam } = Object.assign({}, defaultPfpFor(name), custom || {});
    const ar=A.prefs.lang==='ar',unknown=ar?'غير متوفر':'Unavailable';
    const state=!custom?(ar?'لا توجد خطة مسجلة':'No recorded plan'):custom.until&&custom.until<A.today()?(ar?'منتهية':'Expired'):custom.reviewer&&custom.source&&custom.until?(ar?'مراجعة مسجلة يدويًا':'Review entered manually'):(ar?'بانتظار المراجعة':'Pending review');
    const nearHydrants=unknown,staging=unknown;

    return '<div id="pfpDrawer" class="pfp-sheet">' +
      '<div class="row between wrap"><h4>📋 ' + esc(t('pfp_title')) + ' — ' + esc(name) + '' + '</h4>' +
      '<div class="row wrap"><button '+(['admin','chief','hse'].includes(A.prefs.role)?'':'hidden')+' type="button" class="btn sm" data-act="pfpedit" data-name="' + esc(name) + '">' + esc(t('pfp_edit_btn')) + '</button>' +
      '<button type="button" class="btn sm pri" data-act="pfpprint">' + esc(t('pfp_print')) + '</button></div></div>' +
      '<p class="bn warn" id="mpSource">'+esc([state,custom?.source,custom?.reviewer,custom?.edited,custom?.until].filter(Boolean).join(' · '))+'</p>'+
      '<div class="pfp-grid">' +
        '<div><span>' + esc(t('pfp_hazard')) + '</span><b>' + esc(hazard||unknown) + '</b></div>' +
        '<div><span>' + esc(t('pfp_esd')) + '</span><b>' + esc(esd||unknown) + '</b></div>' +
        '<div><span>' + esc(t('pfp_cooling')) + '</span><b>' + esc(cooling||unknown) + '</b></div>' +
        '<div><span>' + esc(t('pfp_foam')) + '</span><b>' + esc(foam||unknown) + '</b></div>' +
        '<div><span>' + esc(t('pfp_hydrants')) + '</span><b>' + esc(nearHydrants) + '</b></div>' +
        '<div><span>' + esc(t('pfp_staging')) + '</span><b>' + esc(staging) + '</b></div>' +
      '</div></div>';
  }

  function showEquip(name, q) {
    const ids = (name.match(/\b[A-Z]{1,4}-\d+[A-Z]?\b/g) || []).map((x) => x.toUpperCase());
    const eq = (A.cache.equipment || []).find(e=>A.floors.matches(name,e.eqId));
    const key = ids[0] || name.split(/\s+/)[0] || 'ASSET';
    const rel = [];
    (A.cache.inspections || []).forEach((i) => { if ((eq && i.assetId===eq.id) || A.floors.matches(JSON.stringify(i),key)) rel.push(t('m_inspections') + ': ' + i.ref); });
    (A.training68.split(A.cache).actions || []).forEach((i) => { if ((eq && i.assetId===eq.id) || A.floors.matches(JSON.stringify(i),key)) rel.push(t('m_actions') + ': ' + i.title); });
    (A.cache.incidents || []).forEach((i) => { if (A.floors.matches(JSON.stringify(i),key)) rel.push(t('m_incidents') + ': ' + i.no + ' [' + i.status + ']'); });
    (A.cache.ba || []).filter((b) => !b.actualExit).forEach((b) => { if (A.floors.matches(JSON.stringify(b),key)) rel.push('SCBA: ' + b.setId + ' ' + b.wearer + ' (' + b.pressure + ' bar)'); });
    const grid = q ? 'ABCDEFGHIJ'[Math.max(0, Math.min(9, Math.floor((q.x - 60) / 88)))] + (Math.max(0, Math.min(7, Math.floor((q.y - 50) / 75))) + 1) : '';
    const locLabel = (name.split(' - ')[0] || name) + (grid ? ' (Grid ' + grid + ')' : '');
    const box = $('#mapInfo'); if (!box) return;
    const row = (k, v) => '<div><dt>' + esc(t(k)) + '</dt><dd>' + (v || '—') + '</dd></div>';
    box.innerHTML = '<section class="card infopanel">' +
      '<div class="row between wrap"><h3>' + esc(eq ? eq.name : name) + A.demoTag(eq) + '</h3>' +
      '<div class="row wrap">' +
      A.floors.site(name,eq) +
        '<button type="button" class="btn sm pri" data-act="v4pop" data-cmd="route">' + esc(t('map_route_here')) + '</button>' +
        '<button type="button" class="btn sm" data-act="v4pop" data-cmd="lng">' + esc(t('map_plume_here')) + '</button>' +
        '<button type="button" class="btn sm" data-act="v4pop" data-cmd="proc">' + esc(t('map_fire_here')) + '</button>' +
        '<button type="button" class="btn sm" data-act="cordon">' + esc(t('map_cordon_here')) + '</button>' +
        '<button type="button" class="btn sm" data-act="pfp">' + esc(t('map_pfp_btn')) + '</button>' +
        '<button type="button" class="btn sm" data-act="v4pop" data-cmd="close">' + esc(t('map_block_road')) + '</button>' +
        (A.can('incidents') ? '<button type="button" class="btn sm" data-act="incfromMap" data-pf="' + esc(JSON.stringify({ type: /lng|tk-|gas/i.test(name) ? 'gas' : 'industrial', location: locLabel, severity: 'high', desc: 'Declared from facility map at ' + name })) + '">' + esc(t('map_declare_inc')) + '</button>' : '') +
        (!eq && A.can('equipment') ? '<button type="button" class="btn sm" data-act="newfromMap" data-pf="' + esc(JSON.stringify({ eqId: key, name: name.split(' - ')[0], location: grid ? t('grid') + ' ' + grid : '' })) + '">' + esc(t('create_record')) + '</button>' : '') +
        '<button type="button" class="iconbtn" data-act="closeinfo" aria-label="' + esc(t('close')) + '">' + A.ico('x') + '</button>' +
      '</div></div>' +
      '<dl class="dl">' +
        row('f_eqId', esc(eq ? eq.eqId : key)) +
        row('f_location', esc((eq && eq.location) || '') + (grid ? ' · ' + esc(t('grid')) + ' ' + grid + ' (' + Math.round(q.x) + ',' + Math.round(q.y) + ')' : '')) +
        row('f_category', eq ? esc(t('e_eqCat_' + eq.category)) : 'Facility / Map Feature') +
        row('status', eq ? A.badge('eqStatus', A.effStatus(eq)) : '<span class="bd bd-info"><i>ℹ</i>Map Feature</span>') +
        row('f_lastInsp', esc(eq ? A.fmtDate(eq.lastInsp) : '')) +
        row('related', esc(rel.join(' · '))) +
      '</dl>' +
      buildPfpHtml(eq ? eq.name : name, q, grid) +
      '</section>';
    place();
  }
  document.addEventListener('click', async (e) => { if (e.target.closest('[data-act=closeinfo]')) { const b = $('#mapInfo'); if (b) b.innerHTML = ''; place(); } });

  function drawAnn() {
    const d = doc(); if (!d || !ready) return; const svg = d.getElementById('m'); if (!svg) return;
    let g = d.getElementById('v5ann'); if (!g) { g = d.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'v5ann'; svg.appendChild(g); }
    g.innerHTML = (A.cache.annotations || []).map((a) => {
      const x = Number(a.x), y = Number(a.y);
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1000 || y < 0 || y > 780) return '';
      const s = ANN[a.type] || ANN.safety;
      return '<g data-ann="' + esc(a.id) + '" data-n="V6 ' + esc(t('ann_' + a.type)) + ': ' + esc(a.label) + '" style="cursor:pointer"><circle cx="' + x + '" cy="' + y + '" r="9" fill="' + s.c + '" stroke="#fff" stroke-width="1.8"' + (a.status === 'resolved' ? ' fill-opacity=".45"' : '') + '/><text x="' + x + '" y="' + y + '" font-size="8.5" fill="#fff" text-anchor="middle" dominant-baseline="central" style="font-weight:800;pointer-events:none">' + s.l + '</text></g>';
    }).join('');
  }
  A.hooks.push((ev) => { if (ev === 'render') drawAnn(); });

  function annNew(type, x, y) {
    const m = A.modal('<h3>' + esc(t('ann_' + type)) + ' · ' + x + ',' + y + '</h3><form id="af"><div class="fl"><label>' + esc(t('f_label')) + ' *</label><input name="label" required maxlength="80"></div><div class="fl"><label>' + esc(t('f_notes')) + '</label><textarea name="note" rows="3" maxlength="400"></textarea></div><div class="mact"><button type="button" class="btn" data-x="c">' + esc(t('cancel')) + '</button><button class="btn pri">' + esc(t('save')) + '</button></div></form>');
    m.onclick = (e) => { if (e.target.closest('[data-x=c]')) A.closeModal(); };
    $('#af').onsubmit = async (e) => { e.preventDefault(); const fd = new FormData(e.target); await DB.put('annotations', { map:'aerial',type, x, y, label: fd.get('label').trim(), note: fd.get('note').trim(), status: 'open', at: Date.now() }); await A.logAct('annotation', type + ' ' + fd.get('label')); A.closeModal(); await A.refresh(); };
  }
  function showAnn(id) {
    const a = A.rec('annotations', id); if (!a) return; const box = $('#mapInfo');
    box.innerHTML = '<section class="card infopanel"><div class="row between"><h3>' + esc(t('ann_' + a.type)) + ': ' + esc(a.label) + '</h3><button class="iconbtn" data-act="closeinfo" aria-label="' + esc(t('close')) + '">' + A.ico('x') + '</button></div><p>' + esc(a.note || '') + '</p><p class="muted sm">' + esc(A.fmtDate(a.at, true)) + ' · ' + esc(t(a.status === 'resolved' ? 'ann_resolved' : 'ann_open')) + '</p>' + (A.can('annot') ? '<div class="row"><button class="btn sm" data-act="annedit" data-id="' + esc(a.id) + '">' + esc(a.status === 'resolved' ? t('ann_reopen') : t('ann_resolve')) + '</button><button class="btn sm danger" data-act="anndel" data-id="' + esc(a.id) + '">' + esc(t('delete')) + '</button></div>' : '') + '</section>';
    place();
  }
  async function annEdit(id) { const a = A.rec('annotations', id); if (!a) return; a.status = a.status === 'resolved' ? 'open' : 'resolved'; await DB.put('annotations', a, { force: true }); await A.refresh(); showAnn(id); }
  async function annDel(id) { if (!(await A.confirm(t('confirm_delete')))) return; await DB.del('annotations', id); $('#mapInfo').innerHTML = ''; await A.refresh(); }
  function annList() {
    const list = A.cache.annotations || [];
    const m = A.modal('<h3>' + esc(t('ann_list')) + '</h3>' + (list.length ? '<ul class="alist">' + list.map((a) => '<li><b>[' + esc(t('ann_' + a.type)) + ']</b> ' + esc(a.label) + ' <small>(' + a.x + ',' + a.y + ' · ' + esc(t(a.status === 'resolved' ? 'ann_resolved' : 'ann_open')) + ')</small> <button class="btn sm" data-pick="' + esc(a.id) + '">' + esc(t('open')) + '</button></li>').join('') + '</ul>' : '<p class="muted">' + esc(t('no_data')) + '</p>') + '<div class="mact"><button class="btn" data-x="c">' + esc(t('close')) + '</button></div>');
    m.onclick = (e) => { if (e.target.closest('[data-x=c]')) A.closeModal(); const p = e.target.closest('[data-pick]'); if (p) { A.closeModal(); showAnn(p.dataset.pick); } };
  }
  let current;
  const scenarioSites=['TK-02','TR-03','FL-01','JT-01','MT-A','SS-01'];
  A.locate626=locate;
  function locate(value){
    const s=String(value||'').trim().toUpperCase();
    const m=s.match(/\b(TK|TANK|TR|TRAIN|FLARE|FL|SS|FS|E|JT|UT|BL|LNG)[ -]?0?(\d+)\b/);
    if(m)return ({TANK:'TK',TRAIN:'TR',FLARE:'FL'}[m[1]]||m[1])+'-'+m[2].padStart(2,'0');
    if(/JETTY|الرصيف/.test(s))return 'JT-01';
    if(/FIRE STATION|محطة الإطفاء/.test(s))return 'FS-01';
    return s;
  }
  function mount(slot,practice=false){
    const h=document.createElement('iframe');
    h.title=t('n_map');h.id='aerialMap';
    h.style.cssText='display:block;border:0;width:100%;height:'+(practice||slot.id==='splitSlot'?'max(530px,66dvh)':'max(500px,calc(100dvh - 150px))')+';border-radius:14px;background:#101922';
    slot.replaceChildren();slot.appendChild(h);
    const params=new URLSearchParams(practice?'':location.hash.split('?')[1]);
    const record=params.has('incident')?A.rec('incidents',params.get('incident')):params.has('ba')?A.rec('ba',params.get('ba')):null;
    const name=params.get('site66')||record?.location||(params.has('back610')?A.S.returnAerial:'');
    const key='station650.aerial.view.'+(practice?'practice.':'')+(A.prefs.role||'default');
    if(slot.id!=='splitSlot'){
      const bar=document.createElement('div');
      bar.className='map637';
      const ar=A.prefs.lang==='ar';
      const context=document.createElement('strong');
      context.textContent=practice?(ar?'تمرين · ':'Exercise · ')+scenarioSites[simState.scIdx]:(ar?'خريطة المحطة':'Station map');
      const expand=document.createElement('button');
      expand.className='btn sm';
      expand.type='button';
      const toggle=on=>{
        slot.classList.toggle('expanded637',on);
        expand.setAttribute('aria-expanded',String(on));
        expand.textContent=on?(ar?'العودة':'Back'):(ar?'تكبير الخريطة':'Expand map');
      };
      toggle(false);
      expand.onclick=()=>toggle(!slot.classList.contains('expanded637'));
      slot.onkeydown=e=>{if(e.key==='Escape')toggle(false)};
      bar.append(context,expand);
      slot.insertBefore(bar,h);
    }
    const options={twinCrew:A.crew641?.motion655,mapLayer:A.crew641?.mapLayer,image:A.plan616,ar:A.prefs.lang==='ar',connected:()=>h.isConnected,practice,
      wind:practice?weatherState().wx.dir:A.S.wx.dir,site:practice?scenarioSites[simState.scIdx]:locate(name),tour:params.has('tour619'),
      running:simState.on,paused:simState.paused,time:simState.vt,speed:simState.speed,

      editing:()=>A.S.mapBuilderOn,canNote:A.can('annot'),
      crew:id=>{
        if(practice)return [];
        const assignments=A.getAppCrewState?.()||{};
        const key=({ 'E-01':'firetruck','E-02':'rescuetruck' })[id];
        return Object.entries(assignments[id]||assignments[key]||{}).filter(([,v])=>v).map(([k,v])=>t('crew_'+k)+' · '+v)
      },
      baStatus:()=> (practice?[]:A.cache.ba||[]).filter(r=>!r.actualExit).map(r=>({
        site:locate(r.location),team:r.team||'BA',status:r.mayday?'MAYDAY':r.expectedExit&&Date.parse(r.expectedExit)<Date.now()?'OVERDUE':'IN'
      })),
      gas:practice&&[0,4].includes(simState.scIdx),
      roster:()=>{
        const water=(A.cache.equipment||[]).filter(e=>e.category==='hydrant');
        return {
          ready:water.filter(e=>e.status==='available').length,
          water:water.map(e=>[e.eqId,e.status,e.location].filter(Boolean).join(' · ')),
          ba:(practice?[]:A.cache.ba||[]).filter(r=>!r.actualExit).map(r=>[r.team,r.location,r.mayday?'MAYDAY':r.expectedExit&&Date.parse(r.expectedExit)<Date.now()?'OVERDUE':'IN',r.pressure!=null?r.pressure+' bar':''].filter(Boolean).join(' · '))
        }
      },
      hydrants:()=> (A.cache.equipment||[]).filter(e=>e.category==='hydrant').map(e=>({id:e.eqId,status:e.status,site:locate(e.site66||e.location)})),
      entities:()=>A.S.mapBlueprint?.space==='aerial-1536x864'?A.S.mapBlueprint.entities:[],
      people:(practice?[]:A.cache.ba||[]).filter(r=>!r.actualExit).map(r=>locate(r.location)),
      events:(practice?[]:A.cache.incidents||[]).filter(r=>r.status!=='closed').map(r=>locate(r.location)),
      allBA:params.has('allBA'),
      notes:(practice?[]:A.cache.annotations||[]).filter(n=>n.map==='aerial'&&n.status==='open'),
      save:v=>localStorage.setItem(key,JSON.stringify(v)),restore:()=>JSON.parse(localStorage.getItem(key)||'null'),
      planTab:['PIP','PDA'].includes(params.get('plan'))?params.get('plan'):null,
      canEditPlan:()=>!practice&&h.isConnected&&A.access635.admin()&&A.access635.allows('map'),
      validPlan:DB.validPlan,planCipher:DB.planCipher,
      readPlan:id=>DB.readPlan(id),
      savePlan:(id,draft,revision)=>{
        if(!options.canEditPlan())throw Error('ACCESS_DENIED');
        const saved=DB.savePlan(id,draft,revision);
        A.logAct('map','PIP/PDA '+id);
        return saved
      },
      planData:id=>{
        const pfp=getCustomPfpStore()[id]||{};
        return {hazard:pfp.hazard,source:pfp.source,assets:(A.cache.equipment||[]).filter(r=>locate(r.site66||r.location)===id).map(r=>r.eqId||r.name).filter(Boolean)}
      },
      isFull:()=>document.fullscreenElement===h,
      full:on=>{if(on!==false&&!document.fullscreenElement)h.requestFullscreen().catch(()=>A.toast(t('n_map')));else if(document.fullscreenElement)document.exitFullscreen()},
      select:p=>{if(p&&!practice)A.S.returnAerial=p.id},
      note:(x,y)=>{options.full(false);if(A.can('annot'))annNew('note',x,y)},
      details:p=>{
        options.full(false);
        if(!p)return A.toast(options.ar?'اختر موقعًا أولًا':'Select a location first');
        const links=(practice?[]:['incidents','ba']).map(k=>(A.cache[k]||[]).filter(r=>locate(r.site66||r.location)===p.id).map(r=>'<a class="btn sm" href="#/map?'+(k==='ba'?'ba':'incident')+'='+encodeURIComponent(r.id)+'">'+esc(r.title||r.name||r.location||r.id)+'</a>').join('')).join('');
        const modal=A.modal('<h3>'+esc(options.ar?p.a:p.b)+' · '+p.id+'</h3><div class="row wrap"><button class="btn" data-plan="PIP">PIP</button><button class="btn" data-plan="PDA">PDA</button>'+(['admin','chief','hse'].includes(A.prefs.role)?'<button class="btn" id="aerialPfp">PFP</button>':'')+''+links+'</div>'+(A.floors?.site(p.id)||'')+'<button class="btn" id="aerialClose">'+esc(t('back'))+'</button>');
        modal.addEventListener('click',e=>{if(e.target.closest('a,#aerialClose'))A.closeModal();if(e.target.dataset.plan){A.closeModal();options.openSitePlan(p.id,e.target.dataset.plan)}if(e.target.id==='aerialPfp'){A.closeModal();openPfpEditorModal(p.id,'',p.id)}})
      }
    };

    const primary=!practice&&slot.id!=='splitSlot';
    if(primary){
      const bar=document.createElement('div');bar.id='mapBuilderSlot';h.before(bar);
      if(A.prefs.role==='admin')options.edit=()=>{
        if(!h.contentDocument.querySelector('#exerciseBar').hidden)return A.toast(options.ar?'أنهِ التدريب أولاً':'Exit drill first','info');
        options.full(false);A.toggleMapBuilder();bar.scrollIntoView({block:'nearest'})};
      options.tap=(target,pt)=>A.handleMapBuilderClick?.({target,stopImmediatePropagation(){},preventDefault(){}},pt);
      options.calc=()=>{options.full(false);A.S.sub_tools='radiation';location.hash='#/tools'};
      if(params.has('rings')){
        options.rings=A.S.aerialRings;options.site=A.S.returnAerial;
        options.clear=()=>{delete A.S.aerialRings;location.hash='#/map'};
      }
    }
    h.onfullscreenchange=()=>{if(!document.fullscreenElement)options.exitPresentation?.()};
    current=window.mountAerial(h,options);
    if(practice)A.studio638.exercise(slot,h,options,simState,simLog,()=>{
      if(slot.classList.contains('expanded637'))slot.querySelector('.map637 button').click();
      if(!simState.dec)simTriggerInject('dec');
      simState.tab='dir';
      syncSimUI();
      $$('.sim-tab').forEach(b=>b.classList.toggle('on',b.dataset.tab==='dir'));
      $('.sim-decision-card')?.scrollIntoView({block:'center'});
    });
    if(primary)A.refreshWater629=()=>{if(h.isConnected&&options.drill?.().state==='ready')options.refreshWater?.()};
    A.renderCustomMapLayer?.();A.syncBuilderBar?.();
    current.options=options;
    if(!practice&&name&&!current.points.some(p=>p.id===options.site))A.toast((options.ar?'الموقع غير مربوط بالصورة':'Unmapped site')+' · '+name);
    if(record||params.has('allBA')){
      const panel=document.createElement('details');panel.open=true;
      const rows=record?(record.timeline||[]):(A.cache.ba||[]);
      panel.innerHTML='<summary>'+esc(record?.location||'BA')+'</summary>'+rows.map(r=>'<p>'+esc(r.note||r.status||r.what||r.location||r.name||'')+'</p>').join('');

      if(record&&rows.length){
        const replay=document.createElement('button');replay.className='btn sm';replay.textContent=options.ar?'تشغيل السجل ▶':'Play log ▶';
        const steps=[...panel.querySelectorAll('p')];let timer;
        replay.onclick=()=>{
          clearInterval(timer);let index=0;
          const next=()=>{if(!panel.isConnected||index===steps.length){clearInterval(timer);return}
            steps.forEach((p,i)=>p.hidden=i>index);steps[index++].style.fontWeight='bold'};
          timer=setInterval(next,1800);next()
        };panel.querySelector('summary').after(replay);
      }
      if(params.has('incident')&&record){
        const back=document.createElement('button');back.className='btn sm';back.textContent=record.no+' · '+(options.ar?'قيادة الحادث':'Incident command');
        back.onclick=()=>{A.S.openInc=record.id;A.S.keepInc=true;A.go('incidents')};
        panel.querySelector('summary').after(back);
        panel.open=false;panel.querySelector('summary').textContent=record.no+' · '+record.location;h.before(back)
      }
      h.before(panel);
    }
  }
  A.views.map=async h=>{
    mount(h);
  };
  A.views.engine=A.views.map;
  A.engineGo=target=>location.hash=target==='drill'?'#/simulation':'#/map';
  A.hooks.push(ev=>{const sp=$('#splitSlot');if(ev==='render'&&sp&&A.S.splitMap&&innerWidth>900)mount(sp)});
  A.startIncidentReplay = id=>location.hash='#/map?incident='+encodeURIComponent(id||A.cache.incidents?.[0]?.id||'');
  A.focusBaOnMap = id=>location.hash='#/map?ba='+encodeURIComponent(id);
  A.focusAllBaOnMap=()=>location.hash='#/map?allBA';
  A.resetMapToDefault=()=>current?.reset();

})();

