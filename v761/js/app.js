/* Fire Rescue Mobile Command Center V6 - application core: state, i18n, shell, router, CRUD engine, dashboard, BA, settings. */
(function () {
  'use strict';
  const VERSION = '7.6.1';
  const A = window.APP = { VERSION, views: {}, S: {}, cache: {}, hooks: [] };

  /* ================= utilities ================= */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safePhotoDataUrl = (v) => {
    const src = typeof v === 'string' ? v : '';
    return /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(src) ? src : '';
  };
  const pad = (n) => String(n).padStart(2, '0');
  const nowLocal = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const today = () => nowLocal().slice(0, 10);
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } };
  Object.assign(A, { $, $$, esc, safePhotoDataUrl, pad, nowLocal, today, lsGet, lsSet });

  /* ================= i18n ================= */
  function t(k, vars) {
    const L = A.S.lang || 'ar';
    let s = (window.I18N[L] && window.I18N[L][k]);
    if (s === undefined) s = window.I18N.en[k];
    if (s === undefined) return k;
    if (vars) Object.keys(vars).forEach((x) => { s = s.split('{' + x + '}').join(vars[x]); });
    return s;
  }
  /* label in both languages (for bilingual reports) */
  const tl = (k, L, vars) => { const o = A.S.lang; A.S.lang = L; const r = t(k, vars); A.S.lang = o; return r; };
  A.t = t; A.tl = tl;
  const isAr = () => A.S.lang === 'ar';

  function fmtDate(v, withTime) {
    if (!v) return '—';
    const d = typeof v === 'number' ? new Date(v) : new Date(String(v).length === 10 ? v + 'T00:00:00' : v);
    if (isNaN(d)) return esc(v);
    const p = A.prefs;
    const ds = p.dateFmt === 'dmy' ? pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() : d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    if (!withTime) return ds;
    let ts;
    if (p.timeFmt === '12') { const h = d.getHours(); ts = pad(h % 12 || 12) + ':' + pad(d.getMinutes()) + ' ' + (h < 12 ? 'AM' : 'PM'); } else ts = pad(d.getHours()) + ':' + pad(d.getMinutes());
    return ds + ' ' + ts;
  }
  A.fmtDate = fmtDate;

  /* ================= icons (inline SVG, no external deps) ================= */
  const IC = {
    people:'M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 10a4 4 0 1 0 0-8 4 4 0 1 0 0 8M17 3a4 4 0 0 1 0 7.5M22 20v-2a4 4 0 0 0-3-3.87',
    fleet:'M2 6h12v12H9m-5 0H2V6m12 4h5l3 4v4h-2m-5 0h-1M4 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0m11 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M5 10h6',
    calendar691:'M4 5h16v16H4zM4 10h16M8 3v5m8-5v5M8 14h2m4 0h2m-8 3h2',permit691:'M8 5H4v16h16V5h-4M8 3h8v5H8zM8 14l3 3 5-6',
    dash: 'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z',
    map: 'M9 3 3 5v16l6-2 6 2 6-2V3l-6 2zM9 3v16M15 5v16',
    inc: 'M12 2c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-9z',
    sim: 'M5 3v18l15-9z',
    eq: 'M4 7h16v13H4zM9 7V4h6v3M4 12h16',
    ba: 'M8 3h8v4H8zM6 7h12v14H6zM10 12h4',
    haz: 'M12 2 1 21h22zM12 9v5M12 17v1',
    calc: 'M5 3h14v18H5zM8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M16 15h0',
    hse: 'M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5zM9 12l2 2 4-4',
    trn: 'M2 9l10-5 10 5-10 5zM6 11v5c0 2 12 2 12 0v-5',
    aar: 'M5 3h10l4 4v14H5zM14 3v5h5M8 13h8M8 17h6',
    waste: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',
    rep: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
    set: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-2-4-2 1-2-1-1-2h-4l-1 2-2 1-2-1-2 4 2 1v2l-2 1 2 4 2-1 2 1 1 2h4l1-2 2-1 2 1 2-4-2-1z',
    search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
    bell: 'M6 9a6 6 0 0 1 12 0c0 6 2 7 2 8H4c0-1 2-2 2-8zM10 21h4',
    plus: 'M12 5v14M5 12h14', more: 'M5 12h.01M12 12h.01M19 12h.01', x: 'M6 6l12 12M18 6 6 18',
    edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',
    dl: 'M12 3v12M7 10l5 5 5-5M4 21h16', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5', moon: 'M20 14a8 8 0 1 1-10-10 7 7 0 0 0 10 10z',
    check: 'M5 12l5 5 9-10', menu: 'M4 6h16M4 12h16M4 18h16'
  };
  const ico = (n, cls) => '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + (IC[n] || IC.more) + '"/></svg>';
  A.ico = ico;

  /* ================= enums & module schema ================= */
  const ENUM = {
    incType: ['industrial', 'structural', 'vehicle', 'rta', 'gas', 'hazmat', 'confined', 'rescue', 'medical', 'marine', 'other'],
    incStatus: ['reported', 'confirmed', 'responding', 'onscene', 'control', 'monitoring', 'closed'],
    severity: ['low', 'medium', 'high', 'critical'],
    eqCat: ['engine', 'rescue', 'pump', 'hose', 'hydrant', 'extinguisher', 'monitor', 'foam', 'scba', 'cylinder', 'rescueeq', 'tic', 'ppe', 'comms'],
    eqStatus: ['available', 'inuse', 'maintenance', 'out', 'inspdue', 'unverified'],
    trType: ['fire', 'rescue', 'hazmat', 'confined', 'vehicle', 'ba', 'emergency', 'team'],
    trStatus: ['planned', 'completed', 'cancelled'],
    trResult: ['none', 'pass', 'needs', 'fail'],
    inspType: ['safety', 'prevention', 'hazard', 'risk', 'observation', 'audit', 'equipment', 'permit', 'preparedness'],
    inspResult: ['pass', 'obs', 'fail', 'pending'],
    actKind: ['corrective', 'preventive'],
    actStatus: ['open', 'progress', 'done'],
    wasteStatus: ['stored', 'awaiting', 'disposed'],
    baStatus: ['inside', 'exited'],
    role: ['admin', 'chief','commander','crewleader','driver','ba', 'firefighter', 'hse', 'equipment', 'training', 'readonly'],
    linkKind: ['none', 'incident', 'training']
  };
  /* tone: crit(red) warn(orange) caution(yellow) ok(green=verified) info(blue) mute(grey); glyph so colour is never the only cue */
  const TONE = {
    incStatus: { reported: 'warn', confirmed: 'warn', responding: 'warn', onscene: 'crit', control: 'caution', monitoring: 'info', closed: 'mute' },
    severity: { low: 'info', medium: 'caution', high: 'warn', critical: 'crit' },
    eqStatus: { available: 'ok', inuse: 'info', maintenance: 'caution', out: 'crit', inspdue: 'warn', unverified: 'mute' },
    trStatus: { planned: 'info', completed: 'ok', cancelled: 'mute' },
    trResult: { none: 'mute', pass: 'ok', needs: 'caution', fail: 'crit' },
    inspResult: { pass: 'ok', obs: 'caution', fail: 'crit', pending: 'mute' },
    actStatus: { open: 'warn', progress: 'info', done: 'ok' },
    wasteStatus: { stored: 'caution', awaiting: 'warn', disposed: 'ok' },
    baStatus: { inside: 'warn', exited: 'ok' }
  };
  const GLYPH = { crit: '▲', warn: '◆', caution: '■', ok: '✓', info: 'ℹ', mute: '○' };
  const badge = (en, v) => {
    const tone = (TONE[en] && TONE[en][v]) || 'mute';
    return '<span class="bd bd-' + tone + '"><i aria-hidden="true">' + GLYPH[tone] + '</i>' + esc(t('e_' + en + '_' + v)) + '</span>';
  };
  const demoTag = (r) => r && r.demo ? ' <span class="bd bd-demo" title="' + esc(t('demo_hint')) + '">' + esc(t('demo')) + '</span>' : '';
  const v4Tag = (r) => r && r.src === 'v4' ? ' <span class="bd bd-v4">V4</span>' : '';
  Object.assign(A, { ENUM, badge, TONE, demoTag });

  const F = (k, type, o) => Object.assign({ k, type: type || 'text' }, o || {});
  const MODS = {
    incidents: { icon: 'inc', perm: 'incidents', title: 'm_incidents', status: 'status', statusEnum: 'incStatus', primary: 'no', list: ['no', 'type', 'location', 'severity', 'status', 'datetime'],
      fields: [F('no', 'text', { req: 1, auto: 'incNo' }), F('type', 'enum', { en: 'incType', req: 1 }), F('location', 'text', { req: 1 }), F('datetime', 'datetime', { req: 1, def: 'now' }), F('severity', 'enum', { en: 'severity', req: 1 }), F('status', 'enum', { en: 'incStatus', req: 1, def: 'reported' }),
        F('desc', 'textarea'), F('reportedBy'), F('resources', 'textarea'), F('actions', 'textarea'), F('hazards', 'textarea'), F('precautions', 'textarea'), F('notes', 'textarea')] },
    equipment: { icon: 'eq', perm: 'equipment', title: 'm_equipment', status: 'status', statusEnum: 'eqStatus', cat: 'category', catEnum: 'eqCat', primary: 'name', list: ['eqId', 'name', 'category', 'location', 'qty', 'status', 'nextInsp'],
      fields: [F('eqId', 'text', { req: 1 }), F('name', 'text', { req: 1 }), F('category', 'enum', { en: 'eqCat', req: 1 }), F('location'), F('maker64'), F('model64'), F('serial64'), F('qty', 'number', { def: '1', min: 0, req:1 }), F('minStock','number',{min:0}), F('status', 'enum', { en: 'eqStatus', req: 1, def: 'unverified' }), F('lastInsp', 'date'), F('nextInsp', 'date'), F('responsible'), F('maintenance', 'textarea'), F('notes', 'textarea')] },
    inspections: { icon: 'hse', perm: 'hse', title: 'm_inspections', status: 'result', statusEnum: 'inspResult', primary: 'ref', list: ['ref', 'type', 'area', 'date', 'inspector', 'result'],
      fields: [F('ref', 'text', { req: 1, auto: 'inspNo' }), F('type', 'enum', { en: 'inspType', req: 1 }), F('area', 'text', { req: 1 }), F('date', 'date', { req: 1, def: 'today' }), F('inspector'), F('checklist', 'textarea'), F('findings', 'textarea'), F('result', 'enum', { en: 'inspResult', req: 1, def: 'pending' })] },
    actions: { icon: 'check', perm: 'hse', title: 'm_actions', status: 'status', statusEnum: 'actStatus', primary: 'title', list: ['title', 'kind', 'source', 'responsible', 'due', 'status'],
      fields: [F('title', 'text', { req: 1 }), F('kind', 'enum', { en: 'actKind', req: 1 }), F('source'), F('responsible'), F('due', 'date', { req: 1 }), F('status', 'enum', { en: 'actStatus', req: 1, def: 'open' }), F('notes', 'textarea')] },
    training: { icon: 'trn', perm: 'training', title: 'm_training', status: 'status', statusEnum: 'trStatus', cat: 'type', catEnum: 'trType', primary: 'title', list: ['title', 'type', 'date', 'instructor', 'status', 'result'],
      fields: [F('title', 'text', { req: 1 }), F('type', 'enum', { en: 'trType', req: 1 }), F('date', 'date', { req: 1, def: 'today' }), F('instructor'), F('objectives', 'textarea'), F('status', 'enum', { en: 'trStatus', req: 1, def: 'planned' }), F('result', 'enum', { en: 'trResult', def: 'none' }), F('score', 'number', { min: 0 }), F('comments', 'textarea')] },
    aar: { icon: 'aar', perm: 'aar', title: 'm_aar', primary: 'title', list: ['title', 'linkKind', 'date', 'responsible', 'deadline'],
      fields: [F('title', 'text', { req: 1 }), F('linkKind', 'enum', { en: 'linkKind', def: 'none' }), F('linkId', 'linkref'), F('date', 'date', { req: 1, def: 'today' }), F('summary', 'textarea'), F('objectives', 'textarea'), F('wentWell', 'textarea'), F('wentWrong', 'textarea'), F('challenges', 'textarea'), F('safety', 'textarea'), F('lessons', 'textarea'), F('correctiveActions', 'textarea'), F('responsible'), F('deadline', 'date')] },
    waste: { icon: 'waste', perm: 'hse', title: 'm_waste', status: 'status', statusEnum: 'wasteStatus', primary: 'type', list: ['type', 'desc', 'qty', 'unit', 'source', 'date', 'status'],
      fields: [F('type', 'text', { req: 1 }), F('desc', 'textarea'), F('qty', 'number', { req: 1, min: 0, step: 'any' }), F('unit', 'text', { req: 1 }), F('source'), F('storage'), F('date', 'date', { req: 1, def: 'today' }), F('responsible'), F('status', 'enum', { en: 'wasteStatus', req: 1, def: 'stored' }), F('disposal', 'textarea')] },
    hazmat: { icon: 'haz', perm: 'hse', title: 'm_hazmat', primary: 'name', list: ['name', 'un', 'hclass', 'source', 'edition', 'reviewed'],
      fields: [F('name', 'text', { req: 1 }), F('un', 'text'), F('hclass'), F('ident', 'textarea'), F('hazards', 'textarea'), F('ppe', 'textarea'), F('isolation', 'textarea'), F('response', 'textarea'), F('source', 'text', { req: 1 }), F('edition'), F('reviewed', 'date')] }
  };
  A.MODS = MODS;

  /* ================= roles / permissions ================= */
  const PERMS = {
    admin: '*',
    chief:['aar'],crewleader:['ba','incidents:timeline','personnel'],driver:['vehicle'],ba:['ba'],
    commander: ['incidents', 'ba', 'aar', 'annot','personnel'],
    firefighter: ['incidents:timeline','vehicle'],
    hse: ['hse', 'aar', 'annot'],
    equipment: ['equipment', 'annot'],
    training: ['training', 'aar'],
    readonly: []
  };
  const can = (perm) => { if(!A.access635?.writable(perm))return false; const p = PERMS[A.prefs.role]; return p === '*' || !!(p && p.includes(perm)); };
  A.can = can;
  /* destructive operations: administrator, or the module owner role */
  const canDelete = (perm) => A.prefs.role === 'admin' || (can(perm) && !['firefighter','ba','crewleader','chief'].includes(A.prefs.role));
  const deny = () => toast(t('err_denied'), 'bad');

  /* ================= toast / modal / confirm ================= */
  function toast(msg, kind) {
    let c = $('#toasts');
    const d = document.createElement('div');
    d.className = 'toast ' + (kind || 'info'); d.textContent = msg;
    c.appendChild(d); setTimeout(() => d.remove(), kind === 'bad' ? 7000 : 3800);
  }
  A.toast = toast;
  function modal(html, cls) {
    const m = $('#modal'); m.className = 'modal ' + (cls || ''); m.hidden = false;
    m.innerHTML = '<div class="mbox" role="dialog" aria-modal="true">' + html + '</div>';
    A.lastFocus = document.activeElement;
    const f = $('input,select,textarea,button', m.firstChild); if (f) f.focus();
    return m;
  }
  function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; if (A.lastFocus && A.lastFocus.focus) A.lastFocus.focus(); }
  A.modal = modal; A.closeModal = closeModal;
  function confirmBox(msg, typed) {
    return new Promise((res) => {
      const m = modal('<h3>' + esc(t('confirm')) + '</h3><p>' + esc(msg) + '</p>' + (typed ? '<label>' + esc(t('type_to_confirm', { w: typed })) + '<input id="cfi" autocomplete="off"></label>' : '') +
        '<div class="mact"><button class="btn" data-x="0">' + esc(t('cancel')) + '</button><button class="btn danger" data-x="1">' + esc(t('confirm')) + '</button></div>', 'sm');
      m.onclick = (e) => {
        const b = e.target.closest('[data-x]'); if (!b) return;
        if (b.dataset.x === '1' && typed && $('#cfi').value.trim() !== typed) { $('#cfi').classList.add('bad'); return; }
        closeModal(); res(b.dataset.x === '1');
      };
    });
  }
  A.confirm = confirmBox;
  function promptBox(msg, opts) {
    opts = opts || {};
    const type = opts.type || 'text';
    const defVal = opts.defaultValue != null ? String(opts.defaultValue) : '';
    const ph = opts.placeholder || '';
    return new Promise((res) => {
      const m = modal(
        '<form id="prmf"><p style="margin-top:0;font-weight:600">' + esc(msg) + '</p>' +
        '<div class="fl"><input id="prmi" type="' + esc(type) + '" value="' + esc(defVal) + '" placeholder="' + esc(ph) + '" autocomplete="off"></div>' +
        '<div class="mact"><button type="button" class="btn" data-x="0">' + esc(t('cancel')) + '</button><button type="submit" class="btn pri" data-x="1">' + esc(t('ok')) + '</button></div></form>',
        'sm'
      );
      const inp = $('#prmi', m);
      if (inp) setTimeout(() => { inp.focus(); inp.select(); }, 30);
      m.onclick = (e) => {
        if (e.target.closest('[data-x="0"]')) { closeModal(); res(null); }
      };
      const f = $('#prmf', m);
      if (f) f.onsubmit = (e) => { e.preventDefault(); const v = inp ? inp.value : ''; closeModal(); res(v); };
    });
  }
  A.prompt = promptBox;

  /* ================= data helpers ================= */
  async function load() {
    const names = ['incidents', 'equipment', 'inspections', 'actions', 'training', 'drills', 'aar', 'waste', 'hazmat', 'ba', 'annotations', 'logs'];
    const arr = await Promise.all(names.map((n) => DB.all(n)));
    names.forEach((n, i) => { A.cache[n] = arr[i]; });
    A.cache.notices699=(await DB.all('settings')).filter(r=>r.id?.startsWith?.('notice698-')&&Array.isArray(r.readers));
    A.assets.applyInspections(A.cache.equipment,A.cache.inspections);
    A.cache.syncq = await DB.count('syncq');
    const conflicts69=await DB.all('conflicts');
    A.cache.conflicts=conflicts69.filter(c=>!c.resolved69);
    A.cache.decisions69=conflicts69.filter(c=>c.resolved69).sort((a,b)=>b.decidedAt-a.decidedAt);
    try {
      const savedPfp = await DB.get('settings', 'custom_pfp');
      if (savedPfp && savedPfp.map && typeof savedPfp.map === 'object') A.S.customPfp = savedPfp.map;
      if(A.loadAerialLayer)await A.loadAerialLayer();
    } catch (e) { /* ignore */ }
  }
  A.load = load;
  const rec = (store, id) => (A.cache[store] || []).find((r) => r.id === id);
  const nameOf = (store, id) => { const r = rec(store, id); return r ? (r.name || r.title || r.no || id) : ''; };
  A.rec = rec; A.nameOf = nameOf;
  const logAct = (action, detail) => DB.log(action, detail, A.access635?.who()||t('e_role_' + A.prefs.role));
  A.logAct = logAct;

  /* ================= preferences ================= */
  const DEFAULTS = { lang: 'ar', theme: 'dark', dateFmt: 'iso', timeFmt: '24', units: 'metric', role: 'readonly', soundOn: true, notif: { inspection: true, maintenance: true, training: true, backup: true, sync: true }, backupDays: 7, baLow: 55, baGrace: 5, syncUrl: '', lastBackup: 0, lastSyncAt: 0, migrated: false, demoLoaded: false };
  async function loadPrefs() {
    let p = null;
    try { p = await DB.get('settings', 'prefs'); } catch (e) { /* first run */ }
    A.prefs = Object.assign({}, DEFAULTS, p || {});
    A.prefs.notif = Object.assign({}, DEFAULTS.notif, (p && p.notif) || {});
    A.prefs.lang = lsGet('station650.lang', A.prefs.lang); A.prefs.theme = lsGet('station650.theme', A.prefs.theme);
    if(!lsGet('station650.design616','')){A.prefs.theme='dark';lsSet('station650.theme','dark');lsSet('station650.design616','1')}
    A.S.lang = A.prefs.lang;
    if (A.sync) A.sync.lastSuccessAt = Number(A.prefs.lastSyncAt) || 0;
  }
  async function savePrefs() {
    lsSet('station650.lang', A.prefs.lang); lsSet('station650.theme', A.prefs.theme); 
    const {role,exercise634,person634,...prefs}=A.prefs;
    await DB.put('settings', {...prefs,id:'prefs'}, { force: true });
  }
  A.savePrefs = savePrefs;
  function applyLook() {
    const r = document.documentElement;
    r.lang = A.prefs.lang; r.dir = A.prefs.lang === 'ar' ? 'rtl' : 'ltr'; r.dataset.theme = A.prefs.theme;
    document.title = t('app_name');
    const mt = $('meta[name=theme-color]'); if (mt) mt.content = A.prefs.theme === 'dark' ? '#101113' : '#f3f6fa';
    A.hooks.forEach((h) => { try { h('look'); } catch (e) { /* ignore */ } });
  }
  A.applyLook = applyLook;

  /* ================= navigation ================= */
  const NAV = [
    ['dashboard', 'dash'], ['shifts', 'trn'], ['personnel','people'],['fleet','fleet'], ['map', 'map'], ['incidents', 'inc'], ['simulation', 'sim'], ['equipment', 'eq'], ['ba', 'ba'], ['hazmat', 'haz'], ['tools', 'calc'],
    ['training', 'trn'], ['aar', 'aar'], ['notices','aar'],['documents','aar'],['defects','hse'],['reports', 'rep'], ['settings', 'set']
  ];
  const MOBILE_MAIN = ['dashboard', 'map', 'incidents', 'ba'];
  A.NAV = NAV;
  function route() { return (location.hash.replace(/^#\/?/, '') || 'dashboard').split(/[/?]/)[0]; }
  function go(v) { if(!A.access635.permitted(v))v='dashboard'; location.hash = '#/' + v; }
  A.go = go;

  function shell() {
    document.body.innerHTML =
      '<a class="skip" href="#main">' + esc(t('skip')) + '</a>' +
      '<div id="app"><aside id="side" aria-label="' + esc(t('nav')) + '"></aside><div id="col">' +
      '<header id="top"></header><div id="tbar" role="region" aria-label="Telemetry"></div><div id="banner"></div><main id="main" tabindex="-1"><div id="viewPane"></div><aside id="splitPane"></aside></main></div></div>' +
      '<nav id="bnav" aria-label="' + esc(t('nav')) + '"></nav><div id="more" hidden></div><div id="modal" class="modal" hidden></div><div id="toasts" aria-live="polite"></div>';
  }
  const sections613=[
    ['dashboard','لوحة القيادة','Dashboard',['dashboard','notices']],
    ['shifts','الطاقم والمناوبات','Crew & shifts',['shifts','personnel']],
    ['fleet','المركبات','Vehicles',['fleet']],
    ['map','خريطة المنشأة','Facility map',['map','floors']],
    ['incidents','الاستجابة للطوارئ','Emergency response',['incidents','tools','aar']],
    ['ba','أجهزة التنفس','BA control',['ba']],
    ['equipment','المعدات والصيانة','Equipment & maintenance',['equipment','defects']],
    ['training','التدريب والكفاءات','Training & competency',['training','simulation','aar']],
    ['documents','المكتبة التشغيلية','Operational library',['documents','hazmat']],
    ['reports','التقارير','Reports',['reports']]
  ];
  function parent613(id){
    if(id==='aar')return A.S.reviewFrom613||'training';
    return sections613.find(x=>x[3].includes(id))?.[0]||id;
  }
  function nav691(active){
    const current=parent613(active),ar=isAr();
    const priority=({ba:'ba',driver:'fleet',training:'training',equipment:'equipment',chief:'reports',commander:'incidents',crewleader:'shifts',firefighter:'map',hse:'documents'})[A.prefs.role];
    const groups=[[ar?'المحطة':'Station',['dashboard','shifts','fleet']],[ar?'العمليات':'Operations',['map','incidents','ba','equipment']],[ar?'التدريب والمراجع':'Training & resources',['training','documents','reports']]];
    if(priority){for(const [,ids] of groups){const i=ids.indexOf(priority);if(i>=0)ids.splice(i,1)}groups[0][1].splice(1,0,priority)}
    return groups.map(([title,ids])=>[title,ids.filter(id=>A.desks634.visible(id))]).filter(([,ids])=>ids.length).map(([title,ids])=>'<div class="navGroup"><div class="navCap">'+title+'</div><ul>'+ids.map(id=>{
      const label=sections613.find(x=>x[0]===id)[ar?1:2],ic=id==='shifts'?'calendar691':NAV.find(n=>n[0]===id)[1];
      return '<li><a href="#/'+id+'" class="nl'+(current===id?' on':'')+'" '+(current===id?'aria-current="page"':'')+'>'+ico(ic)+'<span>'+esc(label)+'</span></a></li>';
    }).join('')+'</ul></div>').join('')+'<a class="prefs613" href="#/settings" '+(active==='settings'?'aria-current="page"':'')+'>'+ico('set')+esc(t('n_settings'))+'</a>';
  }
  function related613(v,vp){
    if(v==='incidents'||v==='training'||v==='simulation'||v==='ptw'||v==='tools')A.S.reviewFrom613=parent613(v);
    const section=sections613.find(x=>x[0]===parent613(v));
    if(v==='dashboard'&&vp.querySelector('.command631'))return;
    if(!section||section[3].length<2||section[0]==='map'||v==='dashboard'&&vp.querySelector('.role634'))return;
    const bar=document.createElement('nav');
    bar.className='related613';bar.setAttribute('aria-label',section[isAr()?1:2]);
    const names={dashboard:['نظرة عامة','Overview'],training:['التدريب','Training'],tools:['الأدوات الميدانية','Field tools'],aar:['مراجعة ما بعد الحادث','After-action review'],documents:['الوثائق','Documents'],hazmat:['المواد الخطرة','HazMat'],ptw:['التصاريح','Permits'],equipment:['المعدات','Equipment'],incidents:['البلاغات','Incidents']};
    bar.innerHTML=section[3].map(id=>'<a href="#/'+id+'" '+(v===id?'aria-current="page"':'')+'>'+esc(names[id]?.[isAr()?0:1]||t('n_'+id))+'</a>').join('');
    vp.querySelector('.related613')?.remove();vp.prepend(bar);
  }
  function tidyHeader691(){
    const top=$('#top'),end=top.querySelector('.top-end');
    const tools=document.createElement('div');tools.id='extras691';tools.setAttribute('popover','auto');
    for(const el of top.querySelectorAll('.twind,.siren-btn,[data-act=soundtoggle],#s_alert,[data-act=livetour],[data-act=demoguide],[data-act=kiosk],[data-act=shortcuts],[data-act=splitmap]')){
      el.classList.remove('hidemob');
      if(el.title&&el.classList.contains('iconbtn'))el.append(document.createTextNode(el.title));
      tools.append(el);
    }
    const btn=document.createElement('button');btn.className='iconbtn menu691';btn.setAttribute('popovertarget',tools.id);
    btn.setAttribute('aria-label',isAr()?'أدوات إضافية':'More controls');
    btn.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
    end.append(btn);top.append(tools);
    if(!tools.showPopover){
      tools.hidden=true;btn.onclick=()=>tools.hidden=!tools.hidden;
    }
    tools.addEventListener('click',e=>{if(e.target.closest('button')&&tools.hidePopover)tools.hidePopover()});
  }
  const fleet691=`<svg class="fleetArt" aria-hidden="true" viewBox="0 0 540 225" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="cabPaint" x2="0" y2="1"><stop stop-color="#ff6556"/><stop offset=".5" stop-color="#ec3d38"/><stop offset="1" stop-color="#a11724"/></linearGradient>
<linearGradient id="steelPaint" x2="0" y2="1"><stop stop-color="#e8eef6"/><stop offset=".5" stop-color="#9cafc0"/><stop offset="1" stop-color="#677e93"/></linearGradient>
<linearGradient id="glassPaint" x2="1" y2=".6"><stop stop-color="#55829c"/><stop offset=".4" stop-color="#233e57"/><stop offset="1" stop-color="#081728"/></linearGradient>
<pattern id="shutter" width="10" height="5" patternUnits="userSpaceOnUse"><rect width="10" height="5" fill="#bac8d1"/><path d="M0 1h10" stroke="#768da2"/></pattern>
<pattern id="grill" width="8" height="5" patternUnits="userSpaceOnUse"><rect width="8" height="5" fill="#172638"/><path d="M0 1h8" stroke="#52647a"/></pattern>
<g id="rescueWheel"><circle r="26" fill="#081323" stroke="#27394c" stroke-width="3"/><circle r="17" fill="url(#steelPaint)" stroke="#030c18" stroke-width="2"/><circle r="11" fill="#263749" stroke="#e3edf6" stroke-width="3" stroke-dasharray="2 5"/><circle r="6" fill="#91a3b2"/></g>
</defs>
<g fill="none" stroke="#82b9d9" opacity=".32"><path d="M5 182H536M31 196h487M62 209h410M27 181V92h52v89m-47-89V70h42v22M49 70V46h9v24m307 53V45h29v82m-32-82h35m-32 11h29m-29 10h29m-29 10h29M379 45V20m-5 15h10M422 152V83q40-20 80 0v69zm0-68h80m-83 14h87m-87 15h87m-87 15h87M96 155V57h14v98m-18-98h22m-21 8h21m-11-8V18M0 125h27m395-12h-30M73 42h56M310 26h137" /><circle cx="259" cy="134" r="129" stroke-dasharray="2 7"/><circle cx="259" cy="134" r="117" opacity=".55"/></g>
<ellipse cx="266" cy="192" rx="219" ry="11" fill="#040f1e" opacity=".7"/>
<g transform="translate(18 1)">
<g fill="none" stroke="#b6c9d8" stroke-width="3" stroke-linejoin="round"><path d="M128 76V56h307v20M128 68h307M144 56v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12m16-12v12"/><path stroke="#f6b759" d="M185 51h217"/></g>
<path fill="#07111f" d="M52 140h409v36H52z"/>
<path fill="url(#cabPaint)" stroke="#701e29" d="M198 75h253l9 7v79H190z"/>
<path fill="#af2430" d="M448 78l13 4v77h-13z"/>
<path d="M203 84h240v69H203z" fill="url(#shutter)"/>
<path d="M211 84v69m74-69v69m74-69v69m77-69v69" stroke="#c3212b" stroke-width="8"/>
<path d="M220 127h58m15 0h59m15 0h62" stroke="#f54338" stroke-width="7"/>
<path d="M239 144h18m54 0h22m55 0h21" stroke="#34495c" stroke-width="4"/>
<path d="M216 156h229" stroke="#ffdd77" stroke-width="4"/>
<path d="M76 76h121v85H52v-46L66 84z" fill="url(#cabPaint)"/>
<path d="M69 82l13-9h104l11 5v5H69" fill="#e0ebf1"/>
<path d="M69 87h39v31H56zm46 0h37v31h-37zm43 0h30v31h-30z" fill="url(#glassPaint)" stroke="#111f30" stroke-width="3"/>
<path d="M70 89h22l-21 27H58zm48 0h18l-19 24z" fill="#92bdcb" opacity=".25"/>
<path d="M110 83v75m45-75v75m36-75v75" stroke="#911e26" fill="none"/>
<path d="M54 127h142" stroke="#f8f2dc" stroke-width="6"/>
<path d="M54 134h142" stroke="#ffcb56" stroke-width="3"/>
<rect x="54" y="136" width="53" height="20" rx="2" fill="url(#grill)"/>
<path d="M50 157h61v12H50zm132 5h110v6H182zm257-1h27v9h-27z" fill="url(#steelPaint)"/>
<path stroke="#fce5af" stroke-width="6" d="M55 150h11m28 0h11m342-9h9"/>
<path stroke="#162738" stroke-width="4" d="M106 93H96v11m48 36h-9m51 0h-9"/>
<path d="M74 71h38m46 0h24" stroke="#ff4543" stroke-width="7"/>
<path d="M76 70h12m76 0h9" stroke="#ffb1a6" stroke-width="3"/>
<path d="M112 170a34 34 0 0 1 68 0m125 0a34 34 0 0 1 68 0m-6 0a34 34 0 0 1 68 0" fill="#121f2e" stroke="#d9433c" stroke-width="4"/>
<use href="#rescueWheel" x="146" y="167"/><use href="#rescueWheel" x="339" y="167"/><use href="#rescueWheel" x="401" y="167"/>
</g></svg>`;
  function renderSide() {
    if(A.access635)return;
    const cur = parent613(route());
    $('#side').innerHTML = '<div class="logo"><svg viewBox="0 0 44 48" aria-hidden="true"><path fill="#ef493e" d="M22 1 42 9v14q0 16-20 24Q2 39 2 23V9Z"/><path fill="white" d="M22 8c1 8-9 11-9 19a9 9 0 0 0 18 0c0-4-1-7-4-10 0 3-1 5-3 6 2-7 0-11-2-15Z"/><path fill="#ef493e" d="M22 24q-8 9 0 13 8-4 0-13"/></svg><div><b dir="ltr">FIRE &amp; RESCUE</b><small>'+(isAr()?'إدارة المحطة':'Station management')+' · V'+VERSION+'</small></div></div>' +
      nav691(cur) +
      '<div class="sidefoot">' + esc(t('disclaimer_short')) + '</div>';
    const mobile=({ba:['dashboard','ba','map','incidents'],driver:['dashboard','fleet','shifts','map'],training:['dashboard','training','shifts','documents'],equipment:['dashboard','equipment','ba','map'],hse:['dashboard','incidents','documents','equipment'],chief:['dashboard','reports','shifts','incidents'],crewleader:['dashboard','shifts','ba','incidents']})[A.prefs.role]||MOBILE_MAIN;
    const compact=isAr()?{documents:'المكتبة',fleet:'الأسطول',dashboard:'الرئيسية',map:'الخريطة',incidents:'الحوادث',ba:'التنفس',equipment:'المعدات',shifts:'المناوبة',personnel:'الطاقم',reports:'التقارير',training:'التدريب',simulation:'المحاكاة',aar:'المراجعة',ptw:'التصاريح',hazmat:'المواد'}:{documents:'Library',fleet:'Fleet',dashboard:'Home',map:'Map',incidents:'Incidents',ba:'SCBA',equipment:'Assets',shifts:'Shift',personnel:'Crew',reports:'Reports',training:'Training',simulation:'Drills',aar:'Review',ptw:'PTW',hazmat:'Hazmat'};
    $('#bnav').innerHTML = mobile.map(id=>'<a href="#/'+id+'" class="'+(cur===id?'on':'')+'">'+ico(NAV.find(n=>n[0]===id)[1])+'<span>'+esc(compact[id])+'</span></a>').join('') +
      '<button data-act="more" aria-label="' + esc(t('more')) + '">' + ico('more') + '<span>' + esc(t('more')) + '</span></button>';
  }
  function connState() {
    if (!navigator.onLine) return 'offline';
    if (A.sync && A.sync.state) return A.sync.state;
    return 'online';
  }
  const FRESHNESS_STORES = ['incidents', 'equipment', 'inspections', 'actions', 'training', 'aar', 'waste', 'hazmat', 'ba', 'annotations'];
  function latestDataUpdateAt() {
    let latest = 0;
    FRESHNESS_STORES.forEach((store) => (A.cache[store] || []).forEach((r) => {
      const value = r.updatedAt || r.createdAt || r.at;
      const stamp = typeof value === 'number' ? value : Date.parse(value || '');
      if (Number.isFinite(stamp)) latest = Math.max(latest, stamp);
    }));
    return latest;
  }
  function syncTimeLabel(stamp) {
    return new Intl.DateTimeFormat(A.S.lang === 'ar' ? 'ar' : 'en', {
      hour: '2-digit', minute: '2-digit', hour12: A.prefs.timeFmt === '12'
    }).format(new Date(stamp));
  }
  function syncDetailText(st, pending) {
    const lastSync = Number((A.sync && A.sync.lastSuccessAt) || A.prefs.lastSyncAt) || 0;
    const parts = [];
    if (st === 'offline') parts.push(t('sync_detail_offline'));
    else if (st === 'syncing') parts.push(t('sync_detail_syncing'));
    else if (st === 'error') parts.push(t('sync_detail_error'));
    else if (!A.prefs.syncUrl) parts.push(t('sync_detail_local'));
    else if (st === 'synced' && !lastSync) parts.push(t('sync_detail_no_pending'));
    else parts.push(lastSync ? t('sync_detail_last', { time: syncTimeLabel(lastSync) }) : t('sync_detail_never'));
    if ((st === 'offline' || st === 'error') && lastSync) parts.push(t('sync_detail_last', { time: syncTimeLabel(lastSync) }));
    const updated = latestDataUpdateAt();
    parts.push(updated ? t('sync_detail_updated', { time: syncTimeLabel(updated) }) : t('sync_detail_no_updates'));
    if (pending > 0) parts.push(t('sync_detail_pending', { n: pending }));
    return parts.join(' · ');
  }
  function fmtElapsed(ms) {
    if (!(ms > 0)) return '00:00:00';
    const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sc = s % 60;
    return pad(h) + ':' + pad(m) + ':' + pad(sc);
  }
  function tickClocks() {
    A.desks634?.clock();
    const now = new Date(), loc = $('#tcLocal'), utc = $('#tcUtc'), el = $('#tcElapsed');
    const par634=$('.scba-par-clock');
    if(par634&&A.S.parLastCheckedAt){
      const secs=Math.max(0,(Number(A.prefs.parInterval)||15)*60-Math.floor((Date.now()-A.S.parLastCheckedAt)/1000));
      const late=!secs&&(A.cache.ba||[]).some(r=>!r.actualExit);
      par634.textContent=late?t('par_overdue'):pad(Math.floor(secs/60))+':'+pad(secs%60);
      par634.closest('.scba-par-sticky').classList.toggle('overdue',late);
      const dot=par634.closest('.scba-par-sticky').querySelector('.scba-par-dot');
      if(late&&dot){dot.classList.remove('ok');dot.classList.add('crit')}
      const confirm=par634.closest('.scba-par-sticky').querySelector('.scba-par-confirm');
      if(confirm){confirm.classList.toggle('scba-btn-danger',late);confirm.classList.toggle('scba-btn-ok',!late)}
    }
    const consoleClock=$('#clock631');if(consoleClock)consoleClock.textContent=now.toTimeString().slice(0,8);
    if (loc) loc.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    if (utc) utc.textContent = pad(now.getUTCHours()) + ':' + pad(now.getUTCMinutes()) + ':' + pad(now.getUTCSeconds()) + 'Z';
    if (el) {
      const act = (A.cache.incidents || []).filter((i) => i.status !== 'closed');
      if (act.length) {
        const earliest = Math.min.apply(null, act.map((i) => new Date(i.datetime || Date.now()).getTime() || Date.now()));
        el.textContent = 'T+ ' + fmtElapsed(Math.max(0, Date.now() - earliest)) + ' (' + act[0].no + ')';
      } else el.textContent = t('tele_no_inc');
    }
  }
  function renderTop() {
    if(A.access635)return A.access635.top(route());
    const st = connState(), pend = A.cache.syncq || 0;
    const syncDetail = syncDetailText(st, pend);
    const ns = notifications(), v = route();
    document.body.dataset.page632=v;
    const act = (A.cache.incidents || []).filter((i) => i.status !== 'closed');
    const alv = A.prefs.alertLvl != null ? A.prefs.alertLvl : (act.some((i) => i.severity === 'critical') ? 2 : act.length ? 1 : null);
    const canSplit = !['map', 'simulation', 'engine'].includes(v);
    const soundOn = (A.prefs.soundOn !== false && !A.S.baMuted);

    $('#top').innerHTML =
      '<div class="top-start">' +
        (v==='dashboard'?'':'<a class="home632" href="#/dashboard" aria-label="'+esc(t('n_dashboard'))+'" title="'+esc(t('n_dashboard'))+'">'+ico('dash')+'</a>')+
        '<button class="iconbtn onlymob" data-act="search" aria-label="' + esc(t('search')) + '">' + ico('search') + '</button>' +
        '<div class="ttl"><h1>' + esc(v==='dashboard'?(isAr()?'لوحة القيادة':'Overview'):t('n_' + v)) + '</h1></div>' +
        '<div class="tclock tclock-badge' + (act.length ? ' mission-live' : '') + '"><span>' + esc(t('tele_elapsed')) + '</span><b id="tcElapsed">' + esc(t('tele_no_inc')) + '</b></div>' +
      '</div>' +
      '<div class="top-center hidemob">' +
        '<div class="tclock"><span>' + esc(t('tele_local')) + '</span><b id="tcLocal">--:--:--</b></div>' +
        '<button type="button" class="twind" data-act="wxmodal" title="' + esc(t('wx_title')) + '"><i aria-hidden="true">➤</i><span id="teleWindTxt">' + esc(A.wxText ? A.wxText() : t('tele_wind')) + '</span></button>' +
        '<button type="button" class="chip sm siren-btn" data-act="testsiren" title="' + esc(t('test_siren')) + '">' + esc(t('test_siren')) + '</button>' +
        '<button type="button" class="chip sm" data-act="soundtoggle" aria-pressed="' + soundOn + '">' + esc(t(soundOn ? 'sound_on' : 'sound_off')) + '</button>' +
        '<select id="s_alert" class="alert-sel alert-' + (alv ?? 'unknown') + '" aria-label="Site Alert Level">' +
          '<option value="auto"' + (alv==null?' selected':'') + '>' + (alv==null ? (isAr()?'المستوى غير محدد':'Level unconfirmed') : (isAr()?'تلقائي':'Automatic')) + '</option>' +
          [0, 1, 2, 3].map((lvl) => '<option value="' + lvl + '"' + (Number(alv) === lvl ? ' selected' : '') + '>' + esc(t('tele_alert_' + lvl)) + '</option>').join('') +
        '</select>' +
      '</div>' +
      '<div class="top-end">' +
        '<button type="button" class="chip sm hidemob" data-act="livetour" style="border-color:var(--accent);color:var(--accent);font-weight:800">' + esc(t('tour_btn')) + '</button>' +
        '<button type="button" class="chip sm hidemob" data-act="demoguide">' + esc(t('demo_guide_btn')) + '</button>' +
        (canSplit ? '<button class="iconbtn hidemob' + (A.S.splitMap ? ' on' : '') + '" data-act="splitmap" title="' + esc(t(A.S.splitMap ? 'split_close' : 'split_map')) + '">' + ico('map') + '</button>' : '') +
        '<button class="iconbtn hidemob' + (document.body.classList.contains('kiosk-mode') ? ' on' : '') + '" data-act="kiosk" title="' + esc(t('kiosk_btn')) + '"><span style="font-size:13px">⛶</span></button>' +
        '<button class="iconbtn" data-act="search" aria-label="' + esc(t('search')) + '" title="' + esc(t('search')) + '">' + ico('search') + '</button>' +
        '<button class="iconbtn hidemob" data-act="shortcuts" aria-label="' + esc(t('shortcuts_btn')) + '" title="' + esc(t('shortcuts_btn')) + '"><span style="font-family:var(--mono);font-size:11px;font-weight:700">⌨</span></button>' +
        '<button class="chip st st-' + st + '" data-act="goset" title="' + esc(t('sync_hint') + ' · ' + syncDetail) + '" aria-label="' + esc(t('sync_hint') + ': ' + t('st_' + st)) + '"><i class="dot"></i><b>' + esc(t('st_' + st)) + '</b></button>' +
        '<button class="iconbtn badgeable" data-act="notif" aria-label="' + esc(t('notifications')) + '">' + ico('bell') + (ns.length ? '<b class="cnt">' + ns.length + '</b>' : '') + '</button>' +
        '<div class="seg" role="group" aria-label="' + esc(t('language')) + '"><button data-lang="ar" aria-pressed="' + (A.prefs.lang === 'ar') + '">العربية</button><button data-lang="en" aria-pressed="' + (A.prefs.lang === 'en') + '">EN</button></div>' +
        '<button class="iconbtn" data-act="theme" aria-label="' + esc(t('theme')) + '" title="' + esc(t('theme')) + '">' + ico(A.prefs.theme === 'dark' ? 'sun' : 'moon') + '</button>' +
      '</div>';
    tidyHeader691();
    tickClocks();

    $('#banner').innerHTML = (A.prefs.role === 'readonly' ? '<div class="bn info">' + esc(t('role_ro_banner')) + '</div>' : '') +
      (A.cache.conflicts && A.cache.conflicts.length ? '<div class="bn warn">' + esc(t('conflicts_banner', { n: A.cache.conflicts.length })) + ' <a href="#/settings">' + esc(t('resolve')) + '</a></div>' : '') +
      (A.swWaiting ? '<div class="bn info">' + esc(t('update_ready')) + ' <button class="btn sm" data-act="applyupdate">' + esc(t('update_now')) + '</button></div>' : '');
  }
  A.renderTop = renderTop;

  async function render() {
    if(!A.access635.active())return;
    if(!A.access635.permitted(location.hash.slice(2)||'dashboard')||!A.access635.allows(route())){
      history.replaceState(null,'','#/dashboard');A.S.openInc=null;
      if(!$('#modal').hidden)closeModal();
    }
    const v = route(), fn = A.views[v] || A.views.dashboard;
    const eh = $('#engineHost');
    if (eh && eh.parentNode && eh.parentNode !== document.body) {
      eh.classList.remove('on');
      document.body.appendChild(eh);
    }
    const canSplit = A.S.splitMap && !['map', 'simulation', 'engine'].includes(v);
    document.body.classList.toggle('split-map', !!canSplit);
    if(v!=='dashboard')document.body.classList.remove('open631');
    renderSide(); renderTop();
    const main = $('#main');
    let vp = $('#viewPane'), sp = $('#splitPane');
    if (!vp) { main.innerHTML = '<div id="viewPane"></div><aside id="splitPane"></aside>'; vp = $('#viewPane'); sp = $('#splitPane'); }
    if (canSplit && sp) {
      sp.innerHTML = '<div class="row between" style="margin-bottom:8px"><b>' + ico('map') + ' ' + esc(t('n_map')) + '</b><button class="btn sm" data-act="splitmap">' + esc(t('split_close')) + '</button></div><div id="splitSlot" class="engineSlot"></div>';
    } else if (sp) sp.innerHTML = '';
    const jump = location.hash.split('?')[1];
    const routineJump=v==='shifts'&&new URLSearchParams(jump||'').get('routine');
    if(['all','pending','done','due','carry','unassigned'].includes(routineJump))A.S.tasks694=routineJump;
    if(v==='personnel' && ['current','ALPHA','BRAVO','CHARLIE','DELTA'].includes(jump)){
      A.S.staffShift=jump==='current'?null:jump; A.S.staffQuery=''; A.S.staffFilter='all';
      history.replaceState(null,'','#/personnel');
    }
    if(v==='equipment'&&A.access635.vehicleScope()&&!A.access635.checkVehicle(A.S.sub_equipment))A.S.sub_equipment=A.access635.vehicles()[0];
    if(v==='equipment' && jump==='orders'){A.S.sub_equipment='orders';A.S.workFilter='open';}
    if(v!=='ba'||jump)delete A.S.baFilter634;
    if(v==='ba'&&['scan','exitScan'].includes(jump)&&can('ba')){
      A.S.baScanMode=jump==='exitScan'?'out':'in';A.S.baConsoleId='__new__';A.S.sub_ba='scan'
    }
    if(v==='ba'&&jump==='labels'&&can('ba'))A.S.sub_ba='labels';
    if(v==='ba'&&['live','registry','scan'].includes(jump)){
      A.S.sub_ba=jump==='scan'&&!can('ba')?'live':jump;
      if(jump==='registry'){A.S.unit65=null;A.S.query65='';A.S.filter65='all'}
    }
    if(v==='equipment'&&['firetruck','rescuetruck','hazmattrailer'].includes(jump))A.S.sub_equipment=jump;
    if(v==='training'&&['sessions','planned','completed'].includes(jump)){
      A.S.sub_training='sessions';A.S.f_training={q:'',cat:'',status:jump==='sessions'?'':jump};
    }
    if(v==='aar'&&['training','followup'].includes(jump))A.S.review67=null;
    if(v==='ba' && jump==='certificates'){A.S.sub_ba='registry';A.S.filter65='due';A.S.query65='';A.S.unit65=null;}
    const preset = Object.hasOwn(reviewFilters,jump) ? reviewFilters[jump] : null;
    if (preset && preset.view === v) {
      A.S['f_'+preset.key] = {q:'', status:'', cat:'', review:jump};
      if (v==='equipment') A.S.sub_equipment = preset.key==='actions'?'nfpa':'inventory';
    }
    if(v==='equipment' && ['actions','checks635'].includes(jump)) A.S.sub_equipment='nfpa';
    if(v==='equipment' && jump==='inventory') {
      A.S.sub_equipment='inventory';
      A.S.f_equipment = {q:'',status:'',cat:''};
    }
    if(v==='dashboard' && jump==='alerts') { A.S.overview='watch'; A.S.alertFilter='all'; }
    if(jump&&['ba','training','equipment','aar','hazmat'].includes(v))history.replaceState(null,'','#/'+v);

    try {
      if(v==='map'&&['ba','readonly','firefighter','chief'].includes(A.prefs.role))A.desks634.mapPage(vp,baRows());
      else await fn(vp);
      if(route()===v)A.access635.prune(vp);
      if(v==='shifts'&&jump==='logbook'&&route()===v){vp.querySelector('#log615')?.scrollIntoView({block:'start'});history.replaceState(null,'','#/shifts')}
      if(routineJump&&route()===v){vp.querySelector('#tasks694')?.scrollIntoView({block:'start'});history.replaceState(null,'','#/shifts')}
      const target = location.hash.endsWith('?alerts') ? '#priorityAlerts' : (jump==='actions' || jump==='openActions') ? '#capaEqHost' : '';
      if(target) vp.querySelector(target)?.scrollIntoView({block:'start'});
      if (location.hash.includes('?') && (preset || (v==='equipment'&&['firetruck','rescuetruck','hazmattrailer','checks635'].includes(jump)) || ['alerts','actions','inventory','live','current','orders','certificates'].includes(jump))) history.replaceState(null,'','#/'+v);
    } catch (e) { console.error(e); vp.innerHTML = '<div class="card err"><b>' + esc(t('err_generic')) + '</b><p>' + esc(e.message) + '</p></div>'; }
    if(!A.access635.active())return;
    $('#more').hidden = true;
    A.hooks.forEach((h) => { try { h('render', v); } catch (e) { /* ignore */ } });
  }
  A.render = render;
  function resetStationCache() {
    for(const k of ['appCrew','appChecklist','shiftRosters','musterPoints','impairmentTags','customPfp']) delete A.S[k];
    const snap=lsGet(location.hash.startsWith('#/simulation')?'station650.v6.practice610':'station650.v6.mapState','');
    if(snap && A.applyMapStateSnapshot) A.applyMapStateSnapshot(JSON.parse(snap));
  }
  async function refresh() { await load(); await render(); }
  A.refresh = refresh;

  /* ================= generic CRUD view ================= */
  A.F = A.F || {};
  function nfpaDiamondSvg(str) {
    const s = String(str || '');
    const h = (s.match(/H\s*[:=]?\s*(\d)/i) || [])[1] || (s.match(/^(\d)/) || [])[1] || '2';
    const fl = (s.match(/F\s*[:=]?\s*(\d)/i) || [])[1] || '3';
    const r = (s.match(/[IR]\s*[:=]?\s*(\d)/i) || [])[1] || '0';
    const sp = (s.match(/(?:SP|W|OX|SA|COR|ACID)\b/i) || [])[0] || '';
    return '<span class="nfpa-wrap"><svg class="nfpa704" viewBox="0 0 100 100" role="img" aria-label="NFPA 704 H' + esc(h) + ' F' + esc(fl) + ' I' + esc(r) + '">' +
      '<polygon points="50,4 73,27 50,50 27,27" fill="#ef4444" stroke="#0f172a" stroke-width="2"/>' +
      '<polygon points="4,50 27,27 50,50 27,73" fill="#3b82f6" stroke="#0f172a" stroke-width="2"/>' +
      '<polygon points="96,50 73,27 50,50 73,73" fill="#facc15" stroke="#0f172a" stroke-width="2"/>' +
      '<polygon points="50,96 73,73 50,50 27,73" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
      '<text x="50" y="28" fill="#fff">' + esc(fl) + '</text>' +
      '<text x="27" y="50" fill="#fff">' + esc(h) + '</text>' +
      '<text x="73" y="50" fill="#111">' + esc(r) + '</text>' +
      '<text x="50" y="74" fill="#111" style="font-size:11px">' + esc(sp.toUpperCase()) + '</text>' +
      '</svg><span>' + esc(s || '—') + '</span></span>';
  }
  function cellVal(mod, f, r) {
    if (f.k === 'status' && mod.k === 'equipment') return effStatusBadge(r);
    const v = r[f.k];
    if (f.type === 'enum') return v ? badge(f.en, v) : '—';
    if (f.type === 'ref') return esc(nameOf(f.ref, v) || '—');
    if (f.type === 'multiref') return esc((v || []).map((id) => nameOf(f.ref, id)).filter(Boolean).join(', ') || '—');
    if (f.type === 'date') return esc(fmtDate(v));
    if (f.type === 'datetime') return esc(fmtDate(v, true));
    if (f.type === 'linkref') return esc(r.linkKind === 'incident' ? nameOf('incidents', v) : r.linkKind === 'training' ? nameOf('training', v) : '—');

    if ((f.k === 'hclass' || f.k === 'nfpa') && mod.k === 'hazmat') return nfpaDiamondSvg(v || r.nfpa);
    return esc(v === undefined || v === '' ? '—' : v);
  }
  function effStatus(r) {
    if (r.status==='available' && (r.qty===0 || r.qty==='0')) return 'unverified';
    if (r.status === 'available' && r.nextInsp && r.nextInsp <= today()) return 'inspdue';
    return r.status;
  }
  const effStatusBadge = (r) => badge('eqStatus', effStatus(r));
  A.effStatus = effStatus;

  const equipmentReview = (ar,en,test) => ({view:'equipment', key:'equipment',ar,en,test});
  const reviewFilters = {
    lowStock:equipmentReview('مخزون منخفض','Low stock',r=>A.assets.low(r)),
    due:equipmentReview('فحوص مستحقة أو متأخرة','Due or overdue',r=>r.nextInsp && r.nextInsp<=today()),
    missingDate:equipmentReview('بدون موعد فحص','No inspection date',r=>!r.nextInsp),
    unavailable:equipmentReview('معدات غير متاحة','Unavailable equipment',r=>effStatus(r)!=='available'),
    engines:equipmentReview('سيارات الإطفاء','Fire engines',r=>r.category==='engine'),
    pumps:equipmentReview('المضخات','Pumps',r=>r.category==='pump'),
    hydrants:equipmentReview('الهيدرنتات','Hydrants',r=>r.category==='hydrant'),
    training:{view:'aar',key:'aar',ar:'مراجعات التدريب',en:'Training reviews',test:r=>A.training68.exercise(r)},
    followup:{view:'aar',key:'aar',ar:'مراجعات لها إجراءات تدريب مفتوحة',en:'Reviews with open training actions',test:r=>A.training68.split(A.cache).practiceActions.some(a=>a.reviewId67===r.id&&a.status!=='done')},
    missingRefs:{view:'hazmat',key:'hazmat',ar:'مراجع ناقصة',en:'Incomplete references',test:x=>!x.source||!x.edition||!x.reviewed||x.reviewed>today()},
    openActions:{view:'equipment',key:'actions',ar:'إجراءات مفتوحة',en:'Open actions',test:r=>r.status!=='done'},
    openCases:{view:'incidents',key:'incidents',ar:'الحوادث النشطة',en:'Active incidents',test:r=>r.status!=='closed'}
  };
  function crudView(key, extra) {
    extra = extra || {};
    const mod = Object.assign({ k: key }, MODS[key]);
    return async function (host, opts) {
      opts = opts || {};
      const st = (A.S['f_' + key] = A.S['f_' + key] || { q: '', status: '', cat: '' });
      const all = (key==='actions'?A.training68.split(A.cache).actions:A.cache[key]) || [];
      const review = reviewFilters[st.review];
      let rows = all.filter((r) => {
        if (review && !review.test(r)) return false;
        if (st.q && !JSON.stringify(Object.values(r)).toLowerCase().includes(st.q.toLowerCase())) return false;
        if (st.status && (key === 'equipment' ? effStatus(r) : r[mod.status]) !== st.status) return false;
        if (st.cat && r[mod.cat] !== st.cat) return false;
        return true;
      });
      const cols = mod.list.map((k) => mod.fields.find((f) => f.k === k));
      const w = can(mod.perm);
      const html = (opts.head || '') +
        '<div class="toolbar"><div class="grow"><input type="search" data-q="' + key + '" value="' + esc(st.q) + '" placeholder="' + esc(t('search_here')) + '" aria-label="' + esc(t('search_here')) + '"></div>' +
        (mod.statusEnum ? '<select data-fs="' + key + '" aria-label="' + esc(t('filter_status')) + '"><option value="">' + esc(t('all_status')) + '</option>' + ENUM[mod.statusEnum].map((v) => '<option value="' + v + '"' + (st.status === v ? ' selected' : '') + '>' + esc(t('e_' + mod.statusEnum + '_' + v)) + '</option>').join('') + '</select>' : '') +
        (mod.catEnum ? '<select data-fc="' + key + '" aria-label="' + esc(t('filter_cat')) + '"><option value="">' + esc(t('all_cat')) + '</option>' + ENUM[mod.catEnum].map((v) => '<option value="' + v + '"' + (st.cat === v ? ' selected' : '') + '>' + esc(t('e_' + mod.catEnum + '_' + v)) + '</option>').join('') + '</select>' : '') +
        '<button class="btn" data-act="csv" data-k="' + key + '">' + ico('dl') + esc(t('export_csv')) + '</button>' +
        (w ? '<button class="btn pri" data-act="new" data-k="' + key + '">' + ico('plus') + esc(t('new')) + '</button>' : '') + '</div>' +
        (review ? '<div class="scope62"><b>' + esc(isAr()?review.ar:review.en) + '</b><button type="button" class="btn sm" data-act="reset-review" data-k="'+key+'">' + (isAr()?'عرض الكل':'Show all') + '</button></div>' : '') +
        '<div class="count">' + esc(t('showing', { a: rows.length, b: all.length })) + '</div>' +
        (rows.length ? '<div class="tw"><table class="tbl"><thead><tr>' + cols.map((f) => '<th scope="col">' + esc(t('f_' + f.k)) + '</th>').join('') + '<th scope="col"><span class="sr">' + esc(t('actions')) + '</span></th></tr></thead><tbody>' +
          rows.map((r) => '<tr>' + cols.map((f, i) => '<td data-label="' + esc(t('f_' + f.k)) + '">' + cellVal(mod, f, r) + (i === 0 ? A.training68.tag(key,r)+demoTag(r) + v4Tag(r) : '') + '</td>').join('') +
        '<td class="ra">' + A.review67.followup(key,r) +
        (key==='equipment' || r.assetId ? A.assets.button('detail',A.assets.label('detail'),r.assetId || r.id) : '') +
        (extra.open ? '<button class="iconbtn" data-act="open" data-k="' + key + '" data-id="' + esc(r.id) + '" aria-label="' + esc(t('open')) + '">' + ico('eye') + '</button>' : '') +


            (!r.assetId && w ? '<button class="iconbtn" data-act="edit" data-k="' + key + '" data-id="' + esc(r.id) + '" aria-label="' + esc(t('edit')) + '">' + ico('edit') + '</button>' : '') +
            (!r.assetId && canDelete(mod.perm) && !A.review67.protectedRow(key,r.id) ? '<button class="iconbtn dng" data-act="del" data-k="' + key + '" data-id="' + esc(r.id) + '" aria-label="' + esc(t('delete')) + '">' + ico('trash') + '</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>'
          : '<div class="empty">' + ico(mod.icon, 'big') + '<p>' + esc(all.length ? t('no_match') : t('empty_module')) + '</p></div>');
      if (opts.target) { opts.target.innerHTML = html; } else host.innerHTML = html;
    };
  }
  A.crudView = crudView;

  /* ----- form ----- */
  function nextAutoNo(prefix, list, field) {
    const yr = new Date().getFullYear();
    let maxN = 0;
    (list || []).forEach((r) => {
      const m = String((r && r[field]) || '').match(/(\d+)$/);
      if (m) maxN = Math.max(maxN, parseInt(m[1], 10) || 0);
    });
    return prefix + '-' + yr + '-' + String(maxN + 1).padStart(3, '0');
  }
  A.assetNumber = nextAutoNo;
  function defaultFor(mod, f) {
    if (f.auto === 'incNo') return nextAutoNo('INC', A.cache.incidents, 'no');
    if (f.auto === 'inspNo') return nextAutoNo('INS', A.cache.inspections, 'ref');
    if (f.def === 'now') return nowLocal();
    if (f.def === 'today') return today();
    return f.def || '';
  }
  function fieldHtml(mod, f, r, isNew) {
    const v = (r && r[f.k] != null && r[f.k] !== '') ? r[f.k] : (isNew ? defaultFor(mod, f) : r[f.k]);
    const id = 'ff_' + f.k, req = f.req ? ' required' : '', lbl = '<label for="' + id + '">' + esc(t('f_' + f.k)) + (f.req ? ' <b class="rq" aria-hidden="true">*</b>' : '') + '</label>';
    if (f.type === 'textarea') return '<div class="fl wide">' + lbl + '<textarea id="' + id + '" name="' + f.k + '" rows="3">' + esc(v || '') + '</textarea></div>';
    if (f.type === 'enum') return '<div class="fl">' + lbl + '<select id="' + id + '" name="' + f.k + '"' + req + '><option value=""></option>' + ENUM[f.en].map((o) => '<option value="' + o + '"' + (v === o ? ' selected' : '') + '>' + esc(t('e_' + f.en + '_' + o)) + '</option>').join('') + '</select></div>';
    if (f.type === 'ref') return '<div class="fl">' + lbl + '<select id="' + id + '" name="' + f.k + '"><option value=""></option>' + (A.cache[f.ref] || []).map((o) => '<option value="' + esc(o.id) + '"' + (v === o.id ? ' selected' : '') + '>' + esc(o.name || o.title) + '</option>').join('') + '</select></div>';
    if (f.type === 'multiref') return '<fieldset class="fl wide"><legend>' + esc(t('f_' + f.k)) + '</legend><div class="chk">' + ((A.cache[f.ref] || []).map((o) => '<label><input type="checkbox" name="' + f.k + '" value="' + esc(o.id) + '"' + ((v || []).includes(o.id) ? ' checked' : '') + '> ' + esc(o.name || o.title) + '</label>').join('') || '<small>' + esc(t('no_options')) + '</small>') + '</div></fieldset>';
    if (f.type === 'linkref') {
      const kind = (r && r.linkKind) || 'none';
      return '<div class="fl">' + lbl + '<select id="' + id + '" name="linkId"><option value=""></option>' + (A.cache.incidents || []).map((o) => '<option value="' + esc(o.id) + '"' + (v === o.id ? ' selected' : '') + '>' + esc(t('m_incidents') + ': ' + o.no) + '</option>').join('') + (A.cache.training || []).map((o) => '<option value="' + esc(o.id) + '"' + (v === o.id ? ' selected' : '') + '>' + esc(t('m_training') + ': ' + o.title) + '</option>').join('') + '</select></div>';
    }
    const type = f.type === 'datetime' ? 'datetime-local' : f.type;
    return '<div class="fl">' + lbl + '<input id="' + id + '" name="' + f.k + '" type="' + type + '" value="' + esc(v == null ? '' : v) + '"' + req + (f.type === 'number' ? ' inputmode="decimal" step="' + (f.step || '1') + '" min="' + (f.min == null ? '' : f.min) + '"' : '') + ' maxlength="300"></div>';
  }
  function openForm(key, id) {
    const mod = Object.assign({ k: key }, MODS[key]);
    if (!can(mod.perm)) return deny();
    const r = id ? rec(key, id) : null;
    const pf = !id && A.prefill ? A.prefill : {}; A.prefill = null;
    const m = modal('<h3>' + esc(t(id ? 'edit' : 'new')) + ' — ' + esc(t(mod.title)) + '</h3><form id="rf" novalidate><div class="fgrid">' + mod.fields.map((f) => fieldHtml(mod, f, r || pf, !r)).join('') + A.review67.fields(key,r||pf) + '</div><div id="rfe" class="ferr" role="alert"></div>' +
      '<div class="mact"><button type="button" class="btn" data-x="c">' + esc(t('cancel')) + '</button><button type="submit" class="btn pri">' + esc(t('save')) + '</button></div></form>');
    m.onclick = (e) => { if (e.target.closest('[data-x=c]')) closeModal(); };
    if(key==='equipment' && A.scba.registered(r||pf)){
      const cat=m.querySelector('[name=category]');
      cat.disabled=true;
      cat.insertAdjacentHTML('afterend','<input type="hidden" name="category" value="'+esc(cat.value)+'">');
      const qty=m.querySelector('[name=qty]');
      if(!r||Number(r.qty)===1){qty.value='1';qty.readOnly=true;}
      if(r && A.scba.uses(r).length)m.querySelector('[name=eqId]').readOnly=true;
    }
    if(key==='equipment' && r){
      if(r.qty!=='' && r.qty!=null) m.querySelector('[name=qty]').readOnly=true;
      if(A.assets.linked(id).length) for(const k of ['lastInsp','nextInsp']) m.querySelector('[name='+k+']').readOnly=true;
      m.querySelector('#rfe').before(Object.assign(document.createElement('p'),{className:'muted',textContent:isAr()?'عدّل الرصيد وسجل الفحوص من ملف الأصل.':'Use the asset file for stock movements and inspection logs.'}));
    }
    if(key==='incidents')A.ic626.intake(m,r);
    $('#rf').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target), out = Object.assign({}, r || {}), errs = [];
      mod.fields.forEach((f) => {
        let v;
        if (f.type === 'multiref') v = fd.getAll(f.k);
        else { v = (fd.get(f.k === 'linkId' ? 'linkId' : f.k) || '').toString().trim(); }
        if (f.type === 'number' && v !== '') { const n = key==='training'&&f.k==='score'?A.training68.decimal(v):Number(v); if (!isFinite(n) || (f.min != null && n < f.min)) { errs.push(t('err_number', { f: t('f_' + f.k) })); return; } v = n; }
        if (f.req && (v === '' || v == null)) errs.push(t('err_required', { f: t('f_' + f.k) }));
        if (f.type === 'linkref') { out.linkId = v; return; }
        out[f.k] = v;
      });
      if(key==='equipment' && A.scba.registered(out) && out.qty!==1 && (!r || !A.scba.registered(r))) errs.push(isAr()?'سجّل كل جهاز أو أسطوانة على حدة':'Register each set or cylinder individually');
      if (key === 'equipment' && out.eqId && (A.cache.equipment || []).some((x) => x.id !== out.id && String(x.eqId).toLowerCase() === String(out.eqId).toLowerCase())) errs.push(t('err_dup', { f: t('f_eqId') }));
      if(key==='equipment'){
        if(!Number.isSafeInteger(out.qty)||out.minStock!==''&&!Number.isSafeInteger(out.minStock))errs.push(isAr()?'أدخل عدداً صحيحاً للرصيد والحد الأدنى':'Enter whole numbers for quantity and minimum stock');
        if(out.lastInsp && out.nextInsp && out.nextInsp<=out.lastInsp)errs.push(isAr()?'راجع تواريخ الفحص':'Check inspection dates');
        if(out.serial64 && A.cache.equipment.some(x=>x.id!==out.id && String(x.serial64||'').toLowerCase()===out.serial64.toLowerCase()))errs.push(t('err_dup',{f:t('f_serial64')}));
      }
      if (out.linkId) out.linkKind = (A.cache.training || []).some((x) => x.id === out.linkId) ? 'training' : 'incident'; else if (key === 'aar') out.linkKind = 'none';
      A.review67.validate(key,out,r||pf,fd,errs);
      A.training68.validate(key,out,r||pf,errs);
      if(key==='incidents'){
        out.status=r?.status||'reported';
        if((A.cache.incidents||[]).some(v=>v.id!==out.id&&v.no===out.no))errs.push(isAr()?'رقم البلاغ مستخدم':'Incident number in use');
      }
      if (key === 'incidents' && out.status === 'closed' && !(out.closure || '').trim()) errs.push(t('err_closure'));
      if (errs.length) { $('#rfe').innerHTML = errs.map((x) => '<div>' + esc(x) + '</div>').join(''); return; }
      if (!r) out.id = undefined;
      try {
        const saved = await DB.put(key, out);
        if (key === 'incidents'){await addTimeline(saved, r ? 'edited' : 'created'); A.S.openInc=saved.id;if(route()!=='incidents'){A.S.keepInc=true;go('incidents')}}
        await logAct(r ? 'edit' : 'create', key + ': ' + (saved.no || saved.name || saved.title || saved.eqId || saved.ref || saved.type || saved.id));
        closeModal(); toast(t('saved'), 'ok'); await refresh();
      } catch (er) {
        if (er.code === 'CONFLICT') $('#rfe').textContent = t('err_conflict'); else $('#rfe').textContent = t('err_db') + ' ' + er.message;
      }
    };
  }
  async function addTimeline(inc, what, extra) {
    /* timeline entries are stored inside the incident record; every change appends, never rewrites */
    const fresh = await DB.get('incidents', inc.id) || inc;
    fresh.timeline = (fresh.timeline || []).concat([Object.assign({ at: Date.now(), what, who: t('e_role_' + A.prefs.role) }, extra || {})]);
    await DB.put('incidents', fresh, { force: true });
  }
  A.addTimeline = addTimeline;

  async function delRec(key, id) {
    const mod = MODS[key];
    if (!canDelete(mod.perm)) return deny();
    if(A.review67.protectedRow(key,id))return toast(isAr()?'السجل مرتبط بمتابعة':'Record linked to follow-up','bad');
    if(key==='equipment' && A.scba.registered(rec(key,id)) && (A.scba.uses(rec(key,id)).length||A.scba.events(rec(key,id)).length))
      return toast(isAr()?'الأصل مرتبط بسجل استخدام أو خدمة':'Asset has usage or service records','bad');
    if (key==='equipment' && (A.assets.linked(id).length || A.assets.orders().some(o=>o.assetId===id) || rec(key,id)?.stockLog?.length || A.cache.incidents.some(i=>i.assignedEq?.includes(id))))
      return toast(isAr()?'لا يمكن حذف أصل مرتبط بسجلات':'Cannot remove an asset with linked records','bad');
    if (rec(key,id)?.assetId) return;
    if (!(await confirmBox(t('confirm_delete')))) return;
    const r = rec(key, id);
    /* deleted records are kept in the activity log payload so they can be recovered */
    await DB.log('delete', key + ': ' + (r && (r.no || r.name || r.title || r.eqId || r.ref || r.type || id)) + ' ' + JSON.stringify(r || {}), t('e_role_' + A.prefs.role));
    await DB.del(key, id); toast(t('deleted'), 'ok'); await refresh();
  }

  function toCSV(rows, cols) {
    const q = (v) => { const s = String(v == null ? '' : v); const safe = /^[=+\-@\t\r]/.test(s) ? "'" + s : s; return '"' + safe.replace(/"/g, '""') + '"'; };
    return '\ufeff' + [cols.map((c) => q(c.label)).join(',')].concat(rows.map((r) => cols.map((c) => q(c.get(r))).join(','))).join('\r\n');
  }
  function download(name, text, type) {
    const b = new Blob([text], { type: type || 'text/plain;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
  }
  function printHtml(html, title) {
    const jobTitle = String(title || 'Fire Rescue Command V'+VERSION).trim();
    const docHtml = String(html || '');
    if (!docHtml) return toast(t('print_fail'), 'bad');
    if (window.AndroidPrint && typeof window.AndroidPrint.printHtml === 'function') {
      try { window.AndroidPrint.printHtml(docHtml, jobTitle); return; } catch (e) { /* fallback */ }
    }
    try {
      const old = document.getElementById('frmccPrintSheet');
      if (old) old.remove();
      const parsed = new DOMParser().parseFromString(docHtml, 'text/html');
      const dir = (parsed.documentElement && parsed.documentElement.getAttribute('dir')) || document.documentElement.dir || 'rtl';
      const sheet = document.createElement('div');
      sheet.id = 'frmccPrintSheet';
      sheet.setAttribute('dir', dir);
      const styles = Array.from(parsed.querySelectorAll('style')).map((s) => s.textContent || '').join('\n');
      if (styles) {
        const stEl = document.createElement('style');
        stEl.textContent = '@media print { #frmccPrintSheet { background:#fff !important; color:#111 !important; }\n' + styles + '\n}';
        sheet.appendChild(stEl);
      }
      const bodyWrap = document.createElement('div');
      bodyWrap.className = 'frmcc-print-body';
      bodyWrap.innerHTML = parsed.body ? parsed.body.innerHTML : docHtml;
      sheet.appendChild(bodyWrap);
      document.body.appendChild(sheet);
      document.body.classList.add('frmcc-printing');
      const prevTitle = document.title;
      if (jobTitle) document.title = jobTitle;
      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        document.title = prevTitle;
        document.body.classList.remove('frmcc-printing');
        const el = document.getElementById('frmccPrintSheet');
        if (el) el.remove();
      };
      window.addEventListener('afterprint', cleanup, { once: true });
      setTimeout(cleanup, 60000);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        try { window.print(); } catch (err) {
          cleanup();
          download(jobTitle.replace(/[^a-zA-Z0-9_-]+/g, '_') + '.html', docHtml, 'text/html;charset=utf-8');
          toast(t('print_fail'), 'bad');
        }
      }));
    } catch (e) { toast(t('print_fail'), 'bad'); }
  }
  const printBadgeDoc = printHtml;
  const isNativeApk = () => !!(window.AndroidPrint || (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()));
  A.toCSV = toCSV; A.download = download; A.printHtml = printHtml; A.isNativeApk = isNativeApk;
  function plain(mod, f, r) {
    const v = r[f.k];
    if (f.type === 'enum') return v ? t('e_' + f.en + '_' + v) : '';
    if (f.type === 'ref') return nameOf(f.ref, v);
    if (f.type === 'multiref') return (v || []).map((i) => nameOf(f.ref, i)).join('; ');
    if (f.type === 'linkref') return nameOf(r.linkKind === 'training' ? 'training' : 'incidents', v);
    return v == null ? '' : v;
  }
  A.plain = plain;
  function exportModule(key) {
    const mod = MODS[key];
    download(key + '-' + today() + '.csv', toCSV((key==='actions'?A.training68.split(A.cache).actions:A.cache[key]) || [], mod.fields.map((f) => ({ label: t('f_' + f.k), get: (r) => plain(mod, f, r) }))), 'text/csv;charset=utf-8');
  }

  /* ================= computed notifications ================= */
  function notifications() {
    const n = [], P = A.prefs, c = A.cache, td = today(), tag = (r) => (r.demo ? '[' + t('demo') + '] ' : '');
    (c.incidents || []).filter((i) => i.status !== 'closed' && i.severity === 'critical').forEach((i) => n.push({ lvl: 'crit', text: tag(i) + t('n_crit_inc', { n: i.no, l: i.location }), to: 'incidents' }));
    if (P.notif.maintenance) (c.equipment || []).forEach((e) => {
      if (e.status === 'out') n.push({ lvl: 'crit', text: tag(e) + t('n_eq_out', { n: e.eqId + ' ' + e.name }), asset:e.id, to: 'equipment', scope:'equipment?unavailable' });
      else if (e.status === 'maintenance') n.push({ lvl: 'warn', text: tag(e) + t('n_eq_maint', { n: e.eqId + ' ' + e.name }), asset:e.id, to: 'equipment', scope:'equipment?unavailable' });
    });
    if (P.notif.inspection) (c.equipment || []).filter((e) => e.nextInsp && e.nextInsp <= td).forEach((e) => n.push({ lvl: 'warn', text: tag(e) + t('n_insp_due', { n: e.eqId + ' ' + e.name, d: fmtDate(e.nextInsp) }), asset:e.id, to: 'equipment', scope:'equipment?due' }));
    (A.training68.split(c).actions || []).filter((a) => !a.phase697 && a.status !== 'done' && a.due && a.due < td).forEach((a) => n.push({ lvl: 'warn', text: tag(a) + t('n_act_over', { n: a.title }), to: 'equipment', scope:'equipment?openActions' }));
    if (P.notif.training) (c.training || []).filter((x) => x.status === 'planned' && x.date >= td && x.date <= new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10)).forEach((x) => n.push({ lvl: 'info', text: tag(x) + t('n_train_soon', { n: x.title, d: fmtDate(x.date) }), session:x.title,to: 'training' }));
    baRows().filter((b) => b.warn.length).forEach((b) => n.push({ lvl: 'crit', text: tag(b.r) + t('n_ba', { n: b.r.wearer, w: b.warn.map((w) => t('ba_w_' + w)).join(', ') }), to: 'ba' }));
    if (P.notif.backup && (!P.lastBackup || (Date.now() - P.lastBackup) / 864e5 >= P.backupDays) && ((c.incidents || []).length + (c.equipment || []).length > 0)) n.push({ lvl: 'info', text: t('n_backup'), to: 'settings' });
    if (P.notif.sync && A.sync && A.sync.state === 'error') n.push({ lvl: 'warn', text: t('n_sync_err', { m: A.sync.msg || '' }), to: 'settings' });
    if ((c.conflicts || []).length) n.push({ lvl: 'warn', text: t('conflicts_banner', { n: c.conflicts.length }), to: 'settings' });
    if(P.notif.maintenance) (c.actions||[]).filter(r=>r.phase697&&r.status!=='done').forEach(r=>{
      const overdue=A.defects.late(r,td),urgent=r.priority697==='urgent';
      n.push({lvl:urgent||overdue?'warn':'info',to:'defects',scope:'defects?'+encodeURIComponent(r.id),
        text:tag(r)+[urgent&&A.defects.label('urgent'),overdue&&A.defects.label('late'),r.orderNo,r.title,A.defects.label(r.phase697),r.due].filter(Boolean).join(' · '),
        focus:r.phase697==='review'?['chief','commander','hse']:['equipment','hse','driver']});
    });
    (c.notices699||[]).filter(r=>A.notices.active(r,td)).forEach(r=>{
      n.push({lvl:r.urgent?'warn':'info',to:'notices',notice:r.id,
        text:[r.urgent&&A.defects.label('urgent'),t('n_notices'),r.team,r.title].filter(Boolean).join(' · ')});
    });
    const roles={equipment:['equipment','driver','ba'],training:['training','firefighter','crewleader','ba'],incidents:['chief','commander','crewleader','hse'],ba:['ba','crewleader','commander'],settings:['admin'],notices:[]};
    for(const x of n)x.mine=x.lvl==='crit'||x.to==='notices'||P.role==='admin'||(x.focus||roles[x.to]||[]).includes(P.role);
    const order = { crit: 0, warn: 1, info: 2 };
    return n.sort((a,b)=>order[a.lvl]-order[b.lvl]||Number(b.mine)-Number(a.mine));

  }
  A.notifications = notifications;

  /* ================= BA control board ================= */
  function baEffBar(r) {
    const base = Number(r.pressure);
    if (!isFinite(base) || r.pressure === '') return NaN;
    return r.pressure==null?NaN:Math.max(0,base);
  }
  function playSound(kind, force) {
    if (!force && (A.S.baMuted || (A.prefs && A.prefs.soundOn === false))) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = A._audioCtx || (A._audioCtx = new Ctx());
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      if (kind === 'siren') {
        /* Dual-sweep emergency civil-defense / industrial wail siren */
        for (let c = 0; c < 2; c++) {
          const osc = ctx.createOscillator(), gain = ctx.createGain();
          osc.type = c === 0 ? 'sawtooth' : 'square';
          const t0 = now + c * 0.52;
          osc.frequency.setValueAtTime(580, t0);
          osc.frequency.exponentialRampToValueAtTime(1180, t0 + 0.26);
          osc.frequency.exponentialRampToValueAtTime(620, t0 + 0.50);
          gain.gain.setValueAtTime(0.11, t0);
          gain.gain.exponentialRampToValueAtTime(0.002, t0 + 0.51);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(t0); osc.stop(t0 + 0.52);
        }
      } else if (kind === 'qr' || kind === 'checkin') {
        /* Crisp 2-tone ascending QR check-in confirmation chime */
        [[880, 0, 0.11], [1320, 0.11, 0.24]].forEach(([freq, s, e]) => {
          const osc = ctx.createOscillator(), gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + s);
          gain.gain.setValueAtTime(0.12, now + s);
          gain.gain.exponentialRampToValueAtTime(0.001, now + e);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now + s); osc.stop(now + e + 0.01);
        });
      } else if (kind === 'road' || kind === 'dispatch') {
        /* Short tactical PTT double-chirp */
        [[1040, 0, 0.07], [1240, 0.08, 0.16]].forEach(([freq, s, e]) => {
          const osc = ctx.createOscillator(), gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + s);
          gain.gain.setValueAtTime(0.09, now + s);
          gain.gain.exponentialRampToValueAtTime(0.001, now + e);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now + s); osc.stop(now + e + 0.01);
        });
      } else {
        /* NFPA 1982 SCBA PASS shrill 3-pulse warble alarm */
        for (let p = 0; p < 3; p++) {
          const osc = ctx.createOscillator(), gain = ctx.createGain();
          osc.type = 'sawtooth';
          const t0 = now + p * 0.19;
          osc.frequency.setValueAtTime(2650, t0);
          osc.frequency.exponentialRampToValueAtTime(3250, t0 + 0.09);
          osc.frequency.exponentialRampToValueAtTime(2650, t0 + 0.17);
          gain.gain.setValueAtTime(0.10, t0);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(t0); osc.stop(t0 + 0.185);
        }
      }
    } catch (e) { /* audio context blocked until user gesture */ }
  }
  A.playSound = playSound;
  function playWhistleAlarm() {
    playSound('pass', false);
  }

  /* Pure-JS Offline ISO/IEC 18004 QR Code SVG Generator (Versions 1..10, ECC L) */
  function makeQrSvg(text) {
    try {
      const data = Array.from(new TextEncoder().encode(String(text || '')));
      const VTAB = [
        null,
        [26, 7, 1, 19, 0, 0], [44, 10, 1, 34, 0, 0], [70, 15, 1, 55, 0, 0],
        [100, 20, 1, 80, 0, 0], [134, 26, 1, 108, 0, 0], [172, 18, 2, 68, 0, 0],
        [196, 20, 2, 78, 0, 0], [242, 24, 2, 97, 0, 0], [292, 30, 2, 116, 0, 0],
        [346, 18, 2, 68, 2, 69]
      ];
      let ver = 1;
      for (; ver <= 10; ver++) {
        const cap = VTAB[ver][2] * VTAB[ver][3] + VTAB[ver][4] * VTAB[ver][5];
        if (data.length + (ver <= 9 ? 2 : 3) <= cap) break;
      }
      if (ver > 10) ver = 10;
      const vt = VTAB[ver], totalDataCw = vt[2] * vt[3] + vt[4] * vt[5];
      const bytes = data.slice(0, totalDataCw - (ver <= 9 ? 2 : 3));
      const bits = [];
      const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
      pushBits(4, 4);
      pushBits(bytes.length, ver <= 9 ? 8 : 16);
      bytes.forEach((b) => pushBits(b, 8));
      pushBits(0, Math.min(4, totalDataCw * 8 - bits.length));
      while (bits.length % 8 !== 0) bits.push(0);
      const cw = [];
      for (let i = 0; i < bits.length; i += 8) {
        let b = 0;
        for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
        cw.push(b);
      }
      for (let p = 0; cw.length < totalDataCw; p++) cw.push(p % 2 === 0 ? 0xEC : 0x11);

      const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
      for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; EXP[i + 255] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
      const gfMul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;
      const rsEncode = (msg, ecLen) => {
        let gen = [1];
        for (let i = 0; i < ecLen; i++) {
          const next = new Array(gen.length + 1).fill(0), r = EXP[i];
          for (let j = 0; j < gen.length; j++) { next[j] ^= gen[j]; next[j + 1] ^= gfMul(gen[j], r); }
          gen = next;
        }
        gen = gen.slice(1);
        const rem = new Array(ecLen).fill(0);
        for (const b of msg) {
          const f = b ^ rem.shift(); rem.push(0);
          for (let j = 0; j < ecLen; j++) rem[j] ^= gfMul(gen[j], f);
        }
        return rem;
      };
      const blocks = [], ecBlocks = [];
      for (let g = 0, off = 0; g < 2; g++) {
        const cnt = vt[2 + g * 2], len = vt[3 + g * 2];
        for (let b = 0; b < cnt; b++) {
          const sl = cw.slice(off, off + len); off += len;
          blocks.push(sl); ecBlocks.push(rsEncode(sl, vt[1]));
        }
      }
      const finalCw = [], maxD = Math.max.apply(null, blocks.map((b) => b.length));
      for (let i = 0; i < maxD; i++) for (const b of blocks) if (i < b.length) finalCw.push(b[i]);
      for (let i = 0; i < vt[1]; i++) for (const eb of ecBlocks) finalCw.push(eb[i]);

      const size = ver * 4 + 17;
      const mat = Array.from({ length: size }, () => new Int8Array(size));
      const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
      const setMod = (r, c, v, fn) => { if (r >= 0 && r < size && c >= 0 && c < size) { mat[r][c] = v ? 1 : 0; if (fn) isFunc[r][c] = 1; } };
      const drawFinder = (r0, c0) => {
        for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
          const on = (dr >= 0 && dr <= 6 && (dc === 0 || dc === 6)) || (dc >= 0 && dc <= 6 && (dr === 0 || dr === 6)) || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
          setMod(r0 + dr, c0 + dc, on, true);
        }
      };
      drawFinder(0, 0); drawFinder(0, size - 7); drawFinder(size - 7, 0);
      for (let i = 8; i < size - 8; i++) { setMod(6, i, i % 2 === 0, true); setMod(i, 6, i % 2 === 0, true); }
      const APOS = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]][ver];
      for (const ar of APOS) for (const ac of APOS) {
        if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) setMod(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1, true);
      }
      for (let i = 0; i < 9; i++) { if (i !== 6) { isFunc[8][i] = 1; isFunc[i][8] = 1; } }
      for (let i = 0; i < 8; i++) { isFunc[8][size - 1 - i] = 1; isFunc[size - 1 - i][8] = 1; }
      setMod(size - 8, 8, 1, true);
      if (ver >= 7) {
        let rem = ver;
        for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
        const vBits = (ver << 12) | rem;
        for (let i = 0; i < 18; i++) {
          const bit = (vBits >>> i) & 1, a = size - 11 + (i % 3), b = Math.floor(i / 3);
          setMod(a, b, bit, true); setMod(b, a, bit, true);
        }
      }
      let bitIdx = 0, totalBits = finalCw.length * 8;
      for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < size; vert++) {
          for (let j = 0; j < 2; j++) {
            const c = right - j, up = ((right + 1) & 2) === 0, r = up ? size - 1 - vert : vert;
            if (!isFunc[r][c]) {
              let bit = 0;
              if (bitIdx < totalBits) { bit = (finalCw[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1; bitIdx++; }
              if ((r + c) % 2 === 0) bit ^= 1;
              mat[r][c] = bit;
            }
          }
        }
      }
      const fmt = 0x77c4;
      const fPos1 = [[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[7,8],[8,8],[8,7],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0]];
      for (let i = 0; i < 15; i++) setMod(fPos1[i][0], fPos1[i][1], (fmt >>> i) & 1, true);
      for (let i = 0; i < 8; i++) setMod(8, size - 1 - i, (fmt >>> i) & 1, true);
      for (let i = 8; i < 15; i++) setMod(size - 15 + i, 8, (fmt >>> i) & 1, true);

      let pathD = '';
      for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (mat[r][c]) pathD += 'M' + (c + 2) + ',' + (r + 2) + 'h1v1h-1z';
      const vb = size + 4;
      return '<svg class="qr-svg" viewBox="0 0 ' + vb + ' ' + vb + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="QR Code"><rect width="' + vb + '" height="' + vb + '" fill="#fff"/><path d="' + pathD + '" fill="#000"/></svg>';
    } catch (e) {
      return '<svg class="qr-svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#fff"/></svg>';
    }
  }
  A.makeQrSvg = makeQrSvg;
  function baRows() {
    const now = Date.now();
    return (A.cache.ba || []).map((r) => {
      const warn = [];
      const inside = !r.actualExit;
      const effP = baEffBar(r);
      if (inside) {
        if (r.mayday) warn.push('mayday');
        const exp = r.expectedExit ? new Date(r.expectedExit).getTime() : 0;
        if (isFinite(effP) && effP <= Number(A.prefs.baLow)) warn.push('low');
        if (exp && now > exp) warn.push('overdue');
        if (exp && now > exp + Number(A.prefs.baGrace) * 60000) warn.push('noexit');
      }
      return { r, inside, warn, effP };
    });
  }

  /* ================= views ================= */
  function sub(view, tabs, def) {
    const cur = A.S['sub_' + view] || def;
    return '<div class="tabs" role="tablist">' + tabs.map((x) => '<button role="tab" aria-selected="' + (cur === x) + '" data-sub="' + view + ':' + x + '">' + esc(t('tab_' + x)) + '</button>').join('') + '</div>';
  }

  /* ---- dashboard ---- */
  const countBy = (arr, fn) => arr.reduce((m, x) => { const k = fn(x); m[k] = (m[k] || 0) + 1; return m; }, {});
  function barChart(data, labelFn, cls) {
    const max = Math.max(1, ...data.map((d) => d[1]));
    return '<div class="bars">' + (data.length ? data.map((d) => '<div class="brow"><span class="bl">' + esc(labelFn(d[0])) + '</span><span class="bt"><i class="' + (cls || '') + '" style="width:' + Math.round(d[1] / max * 100) + '%"></i></span><b>' + d[1] + '</b></div>').join('') : '<p class="muted">' + esc(t('no_data')) + '</p>') + '</div>';
  }
  function donut(parts) {
    const tot = parts.reduce((a, p) => a + p.v, 0);
    if (!tot) return '<p class="muted">' + esc(t('no_data')) + '</p>';
    let acc = 0; const R = 15.9155, segs = parts.filter((p) => p.v).map((p) => { const d = p.v / tot * 100, s = '<circle r="' + R + '" cx="21" cy="21" fill="none" stroke-width="6" class="tn-' + p.tone + '" stroke-dasharray="' + d + ' ' + (100 - d) + '" stroke-dashoffset="' + (25 - acc) + '"/>'; acc += d; return s; }).join('');
    return '<div class="donut"><svg viewBox="0 0 42 42" role="img" aria-label="' + esc(parts.map((p) => p.l + ' ' + p.v).join(', ')) + '">' + segs + '<text x="21" y="22.5" text-anchor="middle" class="dn">' + tot + '</text></svg><ul>' + parts.map((p) => '<li><i class="sw tn-' + p.tone + '"></i>' + esc(p.l) + ' <b>' + p.v + '</b></li>').join('') + '</ul></div>';
  }
  A.barChart = barChart; A.donut = donut;

  const mask692="<svg class=\"fleetArt\" viewBox=\"0 0 510 220\" aria-hidden=\"true\">\n<defs><linearGradient id=\"metal692\"><stop stop-color=\"#506c80\"/><stop offset=\".45\" stop-color=\"#e5f1f8\"/><stop offset=\"1\" stop-color=\"#577186\"/></linearGradient><linearGradient id=\"visor692\" x2=\".8\" y2=\"1\"><stop stop-color=\"#7dd3de\"/><stop offset=\".5\" stop-color=\"#25556a\"/><stop offset=\"1\" stop-color=\"#0d263a\"/></linearGradient></defs>\n<g fill=\"none\" stroke=\"#70c4d5\" opacity=\".32\"><circle cx=\"257\" cy=\"110\" r=\"97\"/><circle cx=\"257\" cy=\"110\" r=\"106\" stroke-dasharray=\"3 7\"/><path d=\"M40 72h415M40 148h415M65 40h382M65 180h382M112 23v173m292-173v173\"/></g>\n<ellipse fill=\"#08182d\" opacity=\".45\" cx=\"261\" cy=\"193\" rx=\"145\" ry=\"10\"/>\n<g transform=\"translate(162 17) rotate(-9 30 90)\"><rect x=\"20\" y=\"1\" width=\"20\" height=\"20\" rx=\"4\" fill=\"#93aabc\"/><rect x=\"4\" y=\"13\" width=\"52\" height=\"158\" rx=\"25\" fill=\"url(#metal692)\"/><path d=\"M4 45h52v90H4z\" fill=\"#e9b548\"/><path d=\"M4 52h52v11H4zm0 63h52v11H4z\" fill=\"#162438\"/><path d=\"M15 42v96\" stroke=\"#fff\" stroke-width=\"6\" opacity=\".25\"/><text x=\"30\" y=\"96\" text-anchor=\"middle\" fill=\"#101f33\" font-weight=\"900\" font-size=\"17\" direction=\"ltr\">BA</text></g>\n<path d=\"M181 26C233-7 214 203 275 175\" fill=\"none\" stroke=\"#081523\" stroke-width=\"9\"/>\n<g transform=\"translate(228 30)\" stroke-linejoin=\"round\"><path d=\"M24 57Q27 10 80 9t56 48l-7 65-31 34H61l-31-34Z\" fill=\"#0b1725\" stroke=\"#839cad\" stroke-width=\"4\"/>\n<path d=\"M37 55Q42 24 80 24t44 31l-4 45-24 12H63l-23-12Z\" fill=\"url(#visor692)\" stroke=\"#354c5e\" stroke-width=\"6\"/>\n<path d=\"m49 73 38-42m-31 57 44-50\" stroke=\"#d2f6ff\" opacity=\".26\" stroke-width=\"6\"/>\n<path d=\"M41 109 64 87h32l24 22-20 32H60Z\" fill=\"#172b3e\" stroke=\"#5c788c\" stroke-width=\"3\"/>\n<circle cx=\"80\" cy=\"127\" r=\"27\" fill=\"#cb4337\" stroke=\"#091520\" stroke-width=\"6\"/><circle cx=\"80\" cy=\"127\" r=\"16\" fill=\"#13283a\" stroke=\"#fc9472\" stroke-width=\"2\"/>\n<path d=\"M70 122h20m-20 5h20m-20 5h20\" stroke=\"#728b99\" stroke-width=\"2\"/><path d=\"M19 73h17v24H19zm106 0h17v24h-17z\" fill=\"#c1d3df\" stroke=\"#0b1926\" stroke-width=\"4\"/></g></svg>";
  const profiles692={
    admin:['set','إدارة المنصة','Platform administration',['incident','map','brief'],['inc','inside','staff','due']],
    chief:['rep','إشراف المحطة','Station leadership',['brief','reports','handover'],['inc','staff','actions','due']],
    commander:['inc','قيادة المناوبة','Shift command',['incident','map','live'],['inc','inside','warnings','staff']],
    crewleader:['people','قيادة الطاقم','Crew supervision',['crew','shifts','live'],['staff','inc','inside','warnings']],
    firefighter:['inc','المناوبة الميدانية','Field duty',['shifts','scan','map'],['staff','inside','inc','planned']],
    ba:['ba','متابعة أجهزة التنفس','BA entry control',['scan','live','registry'],['inside','warnings','sets','certs']],
    driver:['eq','فحص المركبات','Vehicle inspections',['fleet','crew','orders'],['firetruck','rescuetruck','hazmattrailer','orders']],
    equipment:['eq','المعدات والصيانة','Asset management',['inventory','orders','registry'],['due','low','orders','certs']],
    training:['trn','التدريب والتقييم','Training and assessment',['training','simulation','aar'],['planned','completed','reviews','followup']],
    hse:['haz','السلامة والمواد الخطرة','Safety and HazMat',['hazmat','actions','map'],['due','actions','refs','inc']],
    readonly:['dash','عرض سجلات المحطة','Station records',['map','reports','live'],['inc','inside','due','staff']]
  };
  const canVehicle692=()=>can('equipment')||can('vehicle');
  A.plan616='assets/view638.webp';
  function personalize632(host,wrap,{role,shortcuts,roleStats,baBoard,roleName,arTitle,enTitle}){
    const L=(a,b)=>isAr()?a:b;
    wrap.dataset.profile=role;
    const roleButton=host.querySelector('.profile692 [data-act="role692"]');
    const heading=wrap.querySelector('.nav631 strong');
    if(roleButton){
      roleButton.className='identity632';
      roleButton.innerHTML=ico(profiles692[role][0])+roleName+' ⌄';
      roleButton.title=L('تغيير الدور','Switch role');
      roleButton.setAttribute('aria-label',roleButton.textContent+' · '+roleButton.title);
      heading.after(roleButton)
    }
    const watch=host.querySelector('.watch616');
    if(watch)wrap.querySelector('.nav631').append(watch);
    host.querySelector('.profile692')?.remove();
    const actions=wrap.querySelector('.calls631');
    for(const el of [...actions.children].slice(2))el.remove();
    actions.insertAdjacentHTML('beforeend',shortcuts);
    for(const button of actions.querySelectorAll('.btn')){
      button.className='task632'+(button.dataset.k==='incidents'?' new632':'');
    }
    host.querySelector('.actions616')?.remove();
    host.querySelector('.heroact')?.remove();
    const extraLinks={
      admin:['simulation','بدء تمرين','Start drill'],
      commander:['incidents?openCases','قيادة الحادث','Incident command'],
      firefighter:['training?planned','التدريب المجدول','Planned training'],
      readonly:['notices','لوحة التعاميم','Notices']
    };
    if(extraLinks[role]){
      const [to,ar,en]=extraLinks[role];
      const link=actions.querySelector('a[href="#/map"]');
      if(link){link.href='#/'+to;link.textContent=L(ar,en)}
    }
    if(role==='admin'){
      actions.insertAdjacentHTML('beforeend','<a class="task632" href="#/personnel">'+ico('people')+L('تعيين لوحات الأفراد','Assign workspaces')+'</a>');
      return;
    }
    const status=wrap.querySelector('.status631');
    status.classList.add('stats632');
    status.innerHTML='<h2>'+esc(L(arTitle,enTitle))+'</h2>'+roleStats;
    for(const metric of status.querySelectorAll('.metric62')){
      metric.classList.replace('metric62','value632');
    }
    host.querySelector('.desk62 .metrics62')?.remove();
    if(!['driver','commander','chief'].includes(role))wrap.querySelector('.fleet631')?.remove();
    if(role==='ba'){
      host.querySelector('.ba692')?.remove();
      wrap.insertAdjacentHTML('beforeend',baBoard);
      const live=wrap.querySelector('.ba692');
      if(live.querySelector('.wear692'))wrap.querySelector('.grid631').before(live)
    }
  }
  function cockpit631(host,active,staff,demo,profile){
    const L=(a,b)=>isAr()?a:b;
    const vehicles=A.fleet.list(),sets=A.cache.equipment.filter(x=>x.category==='scba');
    const ready=x=>x&&effStatus(x)==='available';
    const available=vehicles.filter(v=>ready(v.asset)).length;
    const sample=!vehicles.some(v=>v.asset);const tiles=sample?[1,2,3,4].map(i=>({cfg:{code:"E-0"+i}})):vehicles;
    const rate=!sample&&vehicles.length?Math.round(100*available/vehicles.length):null;
    const row=(label,value,url,icon)=>'<a class="stat631" href="#/'+url+'">'+ico(icon)+'<span>'+label+'</span><bdi>'+value+'</bdi></a>';
    const wrap=document.createElement('section');wrap.className='command631';
    const nav=['incidents','fleet','equipment','reports','notices'];
    const shortcuts=L(['البلاغات','الأسطول','المعدات','التقارير','التعاميم'],['Incidents','Fleet','Equipment','Reports','Notices']);
    wrap.innerHTML='<div class="nav631"><strong>'+ico('dash')+L('مركز القيادة','Command center')+'</strong><nav>'+nav.map((n,i)=>'<a href="#/'+n+'">'+shortcuts[i]+'</a>').join('')+'</nav><time id="clock631" dir="ltr"></time>'+(demo||sample&&['admin','driver','commander','chief'].includes(profile.role)?'<b>DEMO</b>':'')+'</div>'+
    '<div class="grid631"><section class="status631"><h2>'+L('جاهزية المركبات','Fleet availability')+'</h2><a href="#/fleet" class="dial631" style="--arc:'+((rate||0)*3.6)+'deg"><bdi>'+(rate===null?'—':rate+'%')+'</bdi></a>'+
    row(L('المركبات','Vehicles'),sample?'—':available+'/'+vehicles.length,'fleet','fleet')+
    row(L('أفراد الوردية','Shift crew'),staff?.members?.length??'—','personnel?current','people')+
    row(L('أجهزة التنفس','BA sets'),sets.length?sets.filter(ready).length+'/'+sets.length:'—','ba','ba')+'</section>'+
    '<a class="scene631" href="#/map"><h2>'+L('خريطة المنشأة','Facility map')+'<span>⛶</span></h2><div></div></a>'+
    '<section class="calls631"><h2>'+L('البلاغات المفتوحة','Open incidents')+'</h2><a href="#/incidents" class="count631" style="color:'+(active.length?'#ff9178':'#fff')+'">'+active.length+'</a>'+
    (can('incidents')?'<button data-act="new" data-k="incidents">＋ '+L('بلاغ جديد','New incident')+'</button>':'')+
    '<a href="#/incidents">'+L('قيادة الحادث','Incident command')+'</a><a href="#/simulation">'+L('بدء تمرين','Start drill')+'</a></section></div>'+
    '<div class="fleet631" dir="ltr">'+tiles.slice(0,4).map((v,i)=>{
      const u=v.asset,photo=A.safePhotoDataUrl(u?.photo693),ok=ready(u);
      const state=sample?L('محاكاة','Demo'):u?L(ok?'متاحة':'غير متاحة',ok?'Available':'Unavailable'):L('غير مؤكدة','Unverified');
      return '<a href="#/'+(sample?'simulation':'fleet')+'" title="'+state+'">'+(photo?'<img alt="" src="'+esc(photo)+'">':'<div style="--offset:'+i*100/3+'%"></div>')+'<bdi><i style="color:'+(ok?'#3dfbad':u?'#ffae47':'#98acbb')+'"></i>'+esc(u?.eqId||v.cfg?.code||'—')+' <small>'+state+'</small></bdi></a>'
    }).join('')+'</div>';
    const menu=document.createElement('button');menu.className='menu631';menu.textContent='☰';menu.title=L('جميع الأقسام','All sections');menu.setAttribute('aria-label',menu.title);
    menu.setAttribute('aria-expanded',String(document.body.classList.contains('open631')));
    menu.onclick=()=>menu.setAttribute('aria-expanded',String(document.body.classList.toggle('open631')));
    wrap.querySelector('strong').prepend(menu);
    personalize632(host,wrap,profile);
    const demoBadge=wrap.querySelector('.nav631 > b');
    const present=document.createElement('button');
    present.className='btn sm show6330';
    present.textContent=L('عرض المشرف','Supervisor demo');
    present.onclick=()=>{stopExecutiveLiveTour(false);A.ic626.present()};
    if(demoBadge){present.prepend('DEMO · ');demoBadge.replaceWith(present)}
    else wrap.querySelector('.nav631').append(present);
    host.prepend(wrap);
    wrap.querySelector('#clock631').textContent=new Date().toTimeString().slice(0,8);
    host.querySelector('.cars616')?.remove();
    host.querySelector('.map616')?.remove();
  }
  function tactical616(host,active,staff,shift){
    const L=(a,b)=>isAr()?a:b;
    const station=host.querySelector('#station614'),hero=host.querySelector('.hero');
    if(!station||!hero)return;
    const metrics=station.querySelector('.metrics614'),items=[...metrics.children];
    const info=A.computeShiftAt(Date.now()),routine=A.routine694.summary(info,A.getShiftRoutineState(info.shiftCode));
    const cards=A.fleet.list();
    const heading=(icon,name,url)=>'<a class="cap616" href="#/'+url+'">'+ico(icon)+'<strong>'+esc(name)+'</strong><span aria-hidden="true">↗</span></a>';
    const incident=document.createElement('a');incident.href='#/incidents';
    incident.innerHTML='<span>'+L('البلاغات','Incidents')+'</span><bdi>'+active.length+'</bdi><small>'+L('بلاغات مفتوحة','Active incidents')+'</small>';
    if(active.length)incident.className='urgent616';
    const icons=['people','fleet','ba','calendar691','hse','inc'];
    const labels=[L('الأفراد','Crew'),L('المركبات','Vehicles'),L('شهادات التنفس','BA certificates'),L('فحوص المركبات','Vehicle checks'),L('أوامر الصيانة','Work orders'),L('البلاغات','Incidents')];
    const chosen=[items[0],items[1],items[3],items[2],items[4],incident];
    metrics.replaceChildren(...chosen);
    chosen.forEach((el,i)=>{
      const name=el.querySelector('span');el.title=name.textContent;
      name.innerHTML=ico(icons[i])+esc(labels[i]);
    });
    const board=document.createElement('div');board.className='board616';
    const people=staff?.members||[];
    const view=active.slice().sort((a,b)=>Number(b.severity==='critical')-Number(a.severity==='critical')).slice(0,2);
    board.innerHTML='<section class="panel616 map616"><div class="siteLaunch">'+heading('map',L('خريطة المنشأة','Facility map'),'map')+'<a href="#/map?tour619">'+L('جولة المنشأة','Site tour')+' ▶</a></div>'+
      '<a class="plan616" href="#/map" aria-label="'+esc(t('n_map'))+'"><img alt="" src="'+A.plan616+'"></a></section>'+
      '<div class="rail616"><section class="panel616">'+heading('inc',L('البلاغات النشطة','Active incidents'),'incidents')+
      (view.length?view.map(i=>'<a class="data616" href="#/incidents"><bdi>'+esc(i.no)+'</bdi><span>'+esc(i.location||'—')+'</span><strong>'+esc(i.type||'—')+'</strong></a>').join(''):'<p class="empty616">'+L('لا توجد بلاغات مفتوحة مسجلة','No open incidents on record')+'</p>')+'</section>'+
      '<section class="panel616">'+heading('people',L('طاقم المناوبة','Shift crew')+' · '+shift.name,'personnel?current')+
      (people.length?people.slice(0,4).map(p=>'<a class="data616" href="#/personnel?current"><bdi>'+esc(p.badge||'—')+'</bdi><span>'+esc(p.name)+'</span><strong>'+ (staff.present.includes(p)?L('حاضر','Present'):L('غير مؤكّد','Unconfirmed'))+'</strong></a>').join(''):'<a class="empty616" href="#/personnel?current">'+L('لا توجد قائمة أفراد مسجّلة · فتح الطاقم','No roster recorded · Open crew')+'</a>')+'</section>'+
      '<section class="panel616 tasks616">'+heading('calendar691',L('مهام المناوبة','Shift tasks')+' · '+String.fromCharCode(8294)+shift.progress+String.fromCharCode(8297),'shifts?routine=all')+'</section></div>'+
      '<section class="panel616 cars616">'+heading('fleet',L('حالة المركبات','Vehicle status'),'fleet')+'<div class="vehicles616">'+cards.slice(0,6).map(r=>{
        const unit=r.asset,photo=A.safePhotoDataUrl(unit?.photo693),status=unit?A.effStatus(unit):'unverified';
        return '<a href="#/fleet"><div><bdi>'+esc(unit?.eqId||r.cfg?.code||'—')+'</bdi><span class="'+(status==='available'?'ok616':'')+'">'+esc(unit?t('e_eqStatus_'+status):L('غير مرتبط','Unlinked'))+'</span></div>'+
          (photo?'<img alt="" src="'+photo+'">':A.fleet.illustration(r))+'<small>'+esc(unit?.name||(r.cfg&&L(r.cfg.nameAr,r.cfg.nameEn))||'—')+' · '+esc(r.checks[0]?.date||L('لا فحص مسجّل','No check recorded'))+'</small></a>';
      }).join('')+'</div></section>';
    const task=board.querySelector('.tasks616');
    station.querySelectorAll('.line614').forEach(el=>task.append(el));
    if(!routine.open.length)task.insertAdjacentHTML('beforeend','<p class="empty616">'+L('اكتملت المهام','All tasks complete')+'</p>');
    const actions=hero.querySelector('.heroact');actions.classList.add('actions616');
    hero.replaceWith(metrics,board,actions);
    station.querySelector('.links614').prepend(items[5]);
    items[5].className='btn sm';items[5].textContent=L('المهام','Tasks')+' · '+shift.progress;
    const profile=host.querySelector('.profile692');
    profile.insertAdjacentHTML('afterbegin','<bdi class="watch616">'+esc(shift.name+'  /  '+shift.hours)+'</bdi>');
  }

  A.views.dashboard = async (host) => {
    if(A.access635.admin())return A.access635.adminDesk(host);
    if(A.desks634.home(host,baRows()))return;
    const c = A.cache, td = today();

    const active = (c.incidents || []).filter((i) => i.status !== 'closed');
    const eqs = c.equipment || [];
    const engines = eqs.filter((e) => e.category === 'engine'), pumps = eqs.filter((e) => e.category === 'pump'), hyd = eqs.filter((e) => e.category === 'hydrant');

    const eqReady = eqs.length ? Math.round(eqs.filter((e) => effStatus(e) === 'available').length / eqs.length * 100) + '%' : '—';
    const tr = c.training || [];
    const ns = notifications();
    const lang = (ar,en) => isAr()?ar:en;
    const metric = (icon,label,value,to,tone='') =>
      '<a class="metric62 '+tone+'" href="#/'+to+'"><span>'+ico(icon)+esc(label)+'</span><strong dir="ltr">'+esc(String(value))+'</strong></a>';
    const resp = (c.incidents || []).map((i) => { const tl = (i.timeline || []).find((x) => x.status === 'onscene'); return tl && i.datetime ? Math.round((tl.at - new Date(i.datetime).getTime()) / 60000) : null; }).filter((x) => x !== null && x >= 0);

    const maint = countBy(eqs, (e) => effStatus(e));
    const demoCount = Object.values(c).flat().filter((r) => r && r.demo).length;
    const impList = eqs.filter((e) => effStatus(e) !== 'available').map((e) => e.eqId + ' ' + e.name + ' (' + t('e_eqStatus_' + effStatus(e)) + ')')
      .concat((A.training68.split(c).actions || []).filter((a) => a.status !== 'done').map((a) => a.title));
    const activeBa = baRows().filter((b) => b.inside);
    const v6Critical = ns.filter(x => x.lvl === 'crit').length;
    const v6BaWarnings = activeBa.filter(b => b.warn && b.warn.length).length;
    const v6Overdue = eqs.filter(e => e.nextInsp && e.nextInsp <= td).length;
    const v6Unavailable = eqs.filter(e => effStatus(e) !== 'available').length;
    const pumpEq = eqs.filter((e) => e.category === 'pump');
    const mapState = A.getMapStateSnapshot?.() || {};
    const closedRoads = mapState.closedRoads || [], impairedHyds = mapState.impairedHydrants || [];

    const shift = A.shiftSummary();
    const wbHtml = A.S.wallboard
      ? '<section class="card wb-panel">' +
          '<div class="row between wrap"><h3>🖥 ' + esc(t('wb_title')) + '</h3>' +
            '<div class="row wrap">' +
              '<span class="bd bd-info" style="font-size:12px">' + esc(A.wxText ? A.wxText() : t('tele_wind')) + '</span>' +
              '<button class="btn sm" data-act="handover">' + esc(t('handover_btn')) + '</button>' +
              '<button class="btn sm" data-act="kiosk">' + esc(t(document.body.classList.contains('kiosk-mode') ? 'kiosk_exit' : 'kiosk_btn')) + '</button>' +
              '<button class="btn sm pri" data-act="wallboard">' + esc(t('wb_exit')) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="wb-grid">' +
            '<div class="wb-box"><h4>💧 ' + esc(t('wb_pumps')) + '</h4>' +
              '<ul class="alist">' +
                (pumpEq.length ? pumpEq.map((p) => '<li>' + effStatusBadge(p) + ' <b>' + esc(p.eqId + ' · ' + p.name) + '</b> <small class="muted">' + esc(p.location || '') + '</small></li>').join('') :
                '<li class="muted">' + esc(isAr() ? 'لا توجد سجلات مضخات' : 'No pump records') + '</li>') +
                '<li class="muted">' + esc(isAr() ? 'مستوى الخزان: غير متاح' : 'Tank level: unavailable') + '</li>' +
              '</ul></div>' +
            '<div class="wb-box"><h4>🚨 ' + esc(t('wb_inc_title')) + ' (' + active.length + ')</h4>' +
              (active.length
                ? '<ul class="alist">' + active.map((i) => '<li><a href="#/incidents" data-open-inc="' + esc(i.id) + '"><b>' + esc(i.no) + '</b> · ' + esc(t('e_incType_' + i.type)) + '</a> ' + badge('severity', i.severity) + ' ' + badge('incStatus', i.status) + (i.assignedEq && i.assignedEq.length ? ' <span class="bd bd-info">🚒 ' + i.assignedEq.length + ' Units</span>' : '') + '</li>').join('') + '</ul>'
                : '<p class="muted">' + esc(t('no_active')) + '</p>') +
            '</div>' +
            '<div class="wb-box"><h4>🫁 ' + esc(t('wb_ba_title')) + ' (' + activeBa.length + ')</h4>' +
              (activeBa.length
                ? '<ul class="alist">' + activeBa.map(({ r, warn, effP }) => '<li class="' + (warn.includes('mayday') ? 'al-crit row-mayday' : warn.length ? 'al-warn' : 'al-info') + '">' +
                    '<div class="row between"><b>' + esc(r.setId + ' · ' + r.wearer) + '</b>' + cylGaugeHtml(r, A.prefs.baLow, effP) + '</div>' +
                    '<div class="muted sm">' + (warn.includes('mayday') ? '<b style="color:var(--red)">🆘 MAYDAY</b> · ' : '') + '🚒 ' + esc(r.team || '—') + ' · 📍 ' + esc(r.location || '—') + '</div>' +
                  '</li>').join('') + '</ul>'
                : '<p class="muted">' + esc(t('wb_ba_none')) + '</p>') +
            '</div>' +
            '<div class="wb-box"><h4>⚠️ ' + esc(t('wb_impairments')) + '</h4>' +
              '<ul class="alist">' +
                (closedRoads.length ? closedRoads.map((cr) => '<li class="al-crit"><i>⛔</i> <b>Road Closed:</b> ' + esc(Array.isArray(cr) ? 'Grid (' + cr.join(',') + ')' : cr) + '</li>').join('') : '') +
                (impairedHyds.length ? impairedHyds.map((id) => '<li class="al-warn"><i>🚫</i> <b>Hydrant Impaired:</b> FH-' + esc(id) + '</li>').join('') : '') +
                impList.slice(0, 6).map((x) => '<li class="al-warn"><i>◆</i> ' + esc(x) + '</li>').join('') +
                (!closedRoads.length && !impairedHyds.length && !impList.length ? '<li class="muted">' + esc(t('no_alerts')) + '</li>' : '') +
              '</ul>' +
            '</div>' +
          '</div></section>'
      : '';

    const trends = A.S.overview === 'trends';
    const filter = A.S.alertFilter || 'all';
    const alertRows = filter==='all' ? ns : ns.filter(x=>x.lvl===filter);
    const levels = {all:lang('الكل','All'),crit:lang('حرج','Critical'),warn:lang('تحذير','Warning'),info:lang('معلومات','Info')};
    const buttons = (labels,selected,attr) => Object.entries(labels).map(([id,label]) =>
      '<button type="button" data-'+attr+'="'+id+'" aria-pressed="'+(id===selected)+'">'+esc(label)+'</button>').join('');
    const resources = [
      [t('k_engines'),engines,'engines'],[t('k_pumps'),pumps,'pumps'],[t('k_hydrants'),hyd,'hydrants']
    ].map(([name,list,id]) => {
      const count = list.filter(e=>effStatus(e)==='available').length;
      return '<a href="#/equipment?'+id+'"><span>'+esc(name)+'</span><b dir="ltr">'+(list.length?count+' / '+list.length:'—')+'</b>' +
        '<progress max="'+(list.length||1)+'" value="'+count+'" aria-label="'+esc(name)+'"></progress></a>';
    }).join('');
    const staff = A.staff.team();
    const heading = lang('متابعة المناوبة','Shift overview');
    const role=Object.hasOwn(profiles692,A.prefs.role)?A.prefs.role:'readonly';
    const [roleIcon,arTitle,enTitle,links,metrics]=profiles692[role];
    const roleName=esc(t('e_role_'+role));
    const roleBar='<div class="profile692"><div>'+ico(roleIcon)+'<b>'+roleName+'</b><span>'+lang(arTitle,enTitle)+'</span></div><button class="btn sm" data-act="role692">'+lang('تغيير الدور','Switch role')+' '+ico('people')+'</button></div>';
    const routes={
      fleet:['fleet','fleet','أسطول المركبات','Vehicle fleet'],
      map:['map','map','خريطة المنشأة','Site map'],live:['ba?live','ba','متابعة الأفراد','BA monitor'],scan:['ba?scan','plus','تسجيل دخول','Check in'],
      registry:['ba?registry','ba','الأجهزة والأسطوانات','Sets & cylinders'],
      reports:['reports','rep','التقارير','Reports'],crew:['personnel?current','people','طاقم المناوبة','Shift crew'],
      shifts:['shifts','calendar691','مهام المناوبة','Shift tasks'],inventory:['equipment?inventory','eq','المخزون','Inventory'],
      orders:['equipment?orders','permit691','أوامر العمل','Work orders'],training:['training?sessions','trn','الجلسات','Sessions'],
      simulation:['simulation','sim','المحاكاة','Simulation'],aar:['aar','aar','المراجعات','Reviews'],
      hazmat:['hazmat','haz','المواد الخطرة','Hazmat'],actions:['equipment?actions','aar','الإجراءات','Actions'],
      firetruck:['equipment?firetruck','eq','سيارة الإطفاء','Fire engine'],rescuetruck:['equipment?rescuetruck','eq','سيارة الإنقاذ','Rescue truck'],
      hazmattrailer:['equipment?hazmattrailer','haz','مقطورة المواد','Hazmat trailer']
    };
    const shortcuts=links.map((key,index)=>{
      const css='btn'+(!index?' pri':'');
      if(key==='incident')return can('incidents')?'<button class="btn pri" data-act="new" data-k="incidents">'+ico('plus')+esc(t('new_incident'))+'</button>':'';
      if(key==='brief'||key==='handover')return '<button class="'+css+'" data-act="'+(key==='brief'?'supbrief':'handover')+'">'+ico('rep')+(key==='brief'?lang('إيجاز المشرف','Supervisor brief'):lang('التسليم','Handover'))+'</button>';
      const [to,icon,ar,en]=routes[key];
      return '<a class="'+css+'" href="#/'+to+'">'+ico(icon)+lang(ar,en)+'</a>';
    }).join('');
    const split=A.training68.split(c);
    const scoped={
      inc:()=>metric('inc',lang('حوادث نشطة','Active incidents'),active.length,'incidents?openCases',active.length?'attention':''),
      inside:()=>metric('ba',lang('أفراد التنفس بالداخل','BA personnel inside'),activeBa.length,'ba?live',v6BaWarnings?'urgent':''),
      warnings:()=>metric('haz',lang('أفراد لديهم تنبيهات','Wearers with alerts'),v6BaWarnings,'ba?live',v6BaWarnings?'urgent':''),
      sets:()=>metric('ba',lang('الأجهزة والأسطوانات','Sets & cylinders'),A.scba.all().length,'ba?registry'),
      certs:()=>metric('calendar691',lang('شهادات منتهية أو خلال 30 يومًا','Expired or due in 30 days'),A.scba.all().filter(x=>['expired','due'].includes(A.scba.certificate(x))).length,'ba?certificates'),

      due:()=>metric('eq',lang('فحوص مستحقة أو متأخرة','Inspections due'),v6Overdue,'equipment?due',v6Overdue?'attention':''),
      staff:()=>metric('people',lang('الحضور المسجّل','Confirmed / rostered'),staff?staff.present.length+' / '+staff.members.length:'—','personnel?current'),
      actions:()=>metric('aar',lang('إجراءات مفتوحة','Open actions'),split.actions.filter(a=>a.status!=='done').length,'equipment?openActions'),
      orders:()=>metric('permit691',lang('أوامر العمل المفتوحة','Open work orders'),split.actions.filter(a=>a.assetId&&a.orderNo&&a.status!=='done').length,'equipment?orders'),
      low:()=>metric('eq',A.assets.label('stock'),eqs.filter(A.assets.low).length,'equipment?lowStock'),
      refs:()=>metric('haz',lang('مراجع ناقصة','Incomplete references'),(c.hazmat||[]).filter(x=>!x.source||!x.edition||!x.reviewed||x.reviewed>td).length,'hazmat?missingRefs'),
      planned:()=>metric('calendar691',lang('تدريبات مجدولة','Planned training'),tr.filter(x=>x.status==='planned').length,'training?planned'),
      completed:()=>metric('trn',lang('تدريبات مكتملة','Completed training'),tr.filter(x=>x.status==='completed').length,'training?completed'),
      reviews:()=>metric('aar',lang('مراجعات التدريب','Training reviews'),split.practiceReviews.length,'aar?training'),
      followup:()=>metric('permit691',lang('مراجعات تحتاج متابعة','Reviews needing action'),split.practiceReviews.filter(r=>split.practiceActions.some(x=>x.reviewId67===r.id&&x.status!=='done')).length,'aar?followup')
    };
    const roleStats=metrics.map(key=>{
      if(scoped[key])return scoped[key]();
      const cfg=APPARATUS_CONFIGS[key],state=getAppChecklistState();
      const unit=A.fleet.match(cfg).asset;const {count}=A.fleet.progress(cfg,state,unit?A.assets.linked(unit.id):[]);
      return metric(routes[key][1],lang(routes[key][2],routes[key][3])+' · '+lang('بنود الفحص','Checks'),count+' / '+cfg.compartments.length,routes[key][0]);
    }).join('');
    const baBoard=role==='ba'?'<section class="card ba692"><div class="head62"><h3>'+lang('سجل الأفراد بالداخل','Active BA entries')+'</h3><a href="#/ba?live">'+lang('عرض الكل','View all')+'</a></div><p class="muted sm">'+lang('بيانات مسجّلة محليًا، وليست قراءات أجهزة مباشرة.','Local records, not live device readings.')+'</p>'+
      (activeBa.length?activeBa.slice().sort((a,b)=>Number(!!b.r.mayday)-Number(!!a.r.mayday)||Number(!!b.warn.length)-Number(!!a.warn.length)).slice(0,5).map(({r,warn})=>'<a href="#/ba?live" class="wear692"><b>'+esc(r.wearer||'—')+'</b><bdi>'+esc(r.setId||'—')+'</bdi><span>'+esc(r.team||'—')+'</span><span class="bd bd-'+(r.mayday||warn.length?'crit':'info')+'">'+(r.mayday?'MAYDAY':warn.length?lang('تنبيه','Alert'):lang('بالداخل','Inside'))+'</span></a>').join(''):'<p>'+lang('لا توجد سجلات دخول مفتوحة.','No open entries.')+'</p>')+'</section>':'';

    const overview =
      '<section class="metrics62">'+roleStats+'</section>'+baBoard+

      '<div class="work62"><div><section class="card" id="priorityAlerts" tabindex="-1"><div class="head62"><h3>'+lang('التنبيهات','Alerts')+' · '+ns.length+'</h3><span class="bd '+(v6Critical?'bd-crit':'bd-info')+'">'+levels.crit+' '+v6Critical+'</span></div>' +
      '<div class="switch62">'+buttons(levels,filter,'level')+'</div>' +
      (alertRows.length ? '<ul class="alerts62">'+alertRows.map(x=>'<li><a href="#/'+(x.to==='equipment'?(x.scope||'equipment?inventory'):x.to)+'"><span class="bd bd-'+x.lvl+'">'+levels[x.lvl]+'</span>'+esc(x.text)+'</a></li>').join('')+'</ul>' :
      '<p class="muted">'+lang('لا توجد تنبيهات ضمن هذا التصنيف.','No alerts in this category.')+'</p>')+'</section>' +
      '<div class="card"><h3>' + esc(t('active_incidents')) + '</h3>' + (active.length ? '<ul class="alist">' + active.map((i) => '<li><a href="#/incidents" data-open-inc="' + esc(i.id) + '">' + esc(i.no + ' · ' + t('e_incType_' + i.type) + ' · ' + i.location) + '</a> ' + badge('severity', i.severity) + ' ' + badge('incStatus', i.status) + demoTag(i) + '</li>').join('') + '</ul>' : '<p class="muted">' + esc(t('no_active')) + '</p>') + '</div>' +
      '<div class="card"><h3>' + esc(t('recent_activity')) + '</h3><div id="recent"></div></div>' +
      '</div><div><section class="card"><div class="head62"><h3>'+esc(t('equip_avail'))+'</h3><a href="#/equipment?inventory">'+eqReady+'</a></div>' +
      '<div class="resources62">'+resources+'</div><p class="muted sm">'+lang('المتاح من مجموع المسجّل. الشرطة تعني غياب السجلات.','Available out of recorded assets. A dash means no records.')+'</p></section>'+
      '<section class="card"><h3>'+lang('تحتاج متابعة','Review queue')+'</h3><div class="queue62">' +
      metric('ba',lang('شهادات تنفس منتهية أو خلال 30 يوماً','SCBA certificates expired or due in 30 days'),A.scba.all().filter(r=>['due','expired'].includes(A.scba.certificate(r))).length,'ba?certificates') +
      metric('people',lang('الحضور المسجّل من الطاقم','Confirmed / rostered'),staff ? staff.present.length+' / '+staff.members.length : '—','personnel?current') +
      metric('eq',A.assets.label('stock'),eqs.filter(A.assets.low).length,'equipment?lowStock') +
      metric('check',lang('أوامر صيانة غير مغلقة','Outstanding work orders'),A.assets.orders().filter(o=>o.status!=='done').length,'equipment?orders') +
      metric('eq',lang('معدات غير متاحة','Unavailable equipment'),v6Unavailable,'equipment?unavailable') +
      metric('eq',lang('بدون موعد فحص','No inspection date'),eqs.filter(e=>!e.nextInsp).length,'equipment?missingDate') +
      metric('trn',lang('إجراءات مفتوحة','Open actions'),(A.training68.split(c).actions||[]).filter(a=>a.status!=='done').length,'equipment?openActions') +
      metric('ba',lang('تحذيرات أجهزة التنفس','BA warnings'),v6BaWarnings,'ba?live') +
      metric('map',lang('طرق مغلقة مسجلة','Recorded road closures'),closedRoads.length,'map') +
      metric('map',lang('هيدرنتات معطلة مسجلة','Recorded hydrant impairments'),impairedHyds.length,'map') +
      '</div></section></div></div>';
    const analysis = '<section class="grid2">' +
      '<div class="card"><h3>' + esc(t('equip_avail')) + '</h3>' + donut(ENUM.eqStatus.map((s) => ({ l: t('e_eqStatus_' + s), v: maint[s] || 0, tone: TONE.eqStatus[s] }))) + '</div>' +
      '<div class="card"><h3>' + esc(t('chart_inc_cat')) + '</h3>' + barChart(Object.entries(countBy(c.incidents || [], (i) => i.type)), (k) => t('e_incType_' + k)) + '</div>' +
      '<div class="card"><h3>' + esc(t('chart_resp')) + '</h3>' + (resp.length ? '<div class="big">' + Math.round(resp.reduce((a, b) => a + b, 0) / resp.length) + ' <small>' + esc(t('min')) + '</small></div><p class="muted">' + esc(t('resp_note', { n: resp.length })) + '</p>' : '<p class="muted">' + esc(t('resp_none')) + '</p>') + '</div>' +
      '<div class="card"><h3>' + esc(t('chart_training')) + '</h3>' + donut(ENUM.trStatus.map((s) => ({ l: t('e_trStatus_' + s), v: tr.filter((x) => x.status === s).length, tone: TONE.trStatus[s] }))) + '</div>' +
      '<div class="card"><h3>' + esc(t('chart_maint')) + '</h3>' + barChart(Object.entries(maint).filter(([k]) => k !== 'available'), (k) => t('e_eqStatus_' + k), 'warnbar') + '</div>' +
      '</section>';
    host.innerHTML = '<div class="desk62" data-role692-active="'+role+'">'+roleBar +
      (demoCount ? '<div class="bn warn">' + esc(t('demo_banner', { n: demoCount })) + (admin69()?' <button class="btn sm" data-act="rmdemo">' + esc(t('remove_demo')) + '</button>':'')+'</div>' : '') +
      '<section class="hero ' + (active.some((i) => i.severity === 'critical') ? 'st-crit' : active.length || v6Critical ? 'st-warn' : 'st-unverified') + '">' + (role==='ba'?mask692:fleet691) + '<div class="heroCopy"><small>' + esc(role==='ba'?lang('مسؤول أجهزة التنفس · BA','BA entry control'):t('op_status')) + '</small><h2>' + esc(active.length ? t('op_active', { n: active.length }) : (isAr()?'لا حوادث نشطة مسجّلة':'No active incidents recorded')) + '</h2><p>' + esc(active.length ? t('op_active_sub') : (isAr()?'الجاهزية غير مؤكدة. راجع سجلات المناوبة والمعدات قبل الاعتماد.':'Readiness unconfirmed. Review the shift and equipment records.')) + '</p></div><div class="heroact">' +
      shortcuts+'</div></section>' +


      A.station614(shift,staff) +
      '<div class="head62 desk-nav"><div class="switch62">'+buttons({watch:heading,trends:lang('الإحصائيات','Analytics')},trends?'trends':'watch','overview')+'</div>' +
      '<small class="muted">'+lang('سجلات محلية · آخر عرض ','Local records · rendered ')+esc(new Date().toLocaleTimeString(isAr()?'ar-QA':'en-GB',{hour:'2-digit',minute:'2-digit'}))+'</small></div>' +
      wbHtml + (trends?analysis:overview) +
      '<div class="desk-tools">' +

      '<a class="btn" href="#/simulation">' + ico('sim') + esc(t('n_simulation')) + '</a>' +
      '<button class="btn' + (A.S.wallboard ? ' pri' : '') + '" data-act="wallboard">' + esc(t(A.S.wallboard ? 'wb_exit' : 'wb_btn')) + '</button>' +
      '<button class="btn" data-act="handover">' + esc(t('handover_btn')) + '</button>' +

      (admin69()&&!demoCount?'<button class="btn" data-act="demo">'+esc(t('load_demo'))+'</button>':'') + '</div></div>';
    if(A.prefs.theme==='dark'&&!A.S.wallboard)tactical616(host,active,staff,shift);
    if(!A.S.wallboard&&!A.S.splitMap)cockpit631(host,active,staff,demoCount,{role,shortcuts,roleStats,baBoard,roleName,arTitle,enTitle});
    host.querySelectorAll('[data-level],[data-overview]').forEach(button => {
      button.onclick = async () => {
        const group = button.hasAttribute('data-level')?'level':'overview';
        A.S[group==='level'?'alertFilter':'overview'] = button.dataset[group];
        await render();
        host.querySelector('[data-'+group+'][aria-pressed="true"]')?.focus({preventScroll:true});
      };
    });

    DB.all('logs').then((l) => { const e = $('#recent'); if (!e) return; l.sort((a, b) => b.at - a.at); e.innerHTML = l.length ? '<ul class="alist">' + l.slice(0, 7).map((x) => '<li><small>' + esc(fmtDate(x.at, true)) + '</small> ' + esc(x.action) + ' — ' + esc(String(x.detail).slice(0, 70)) + '</li>').join('') + '</ul>' : '<p class="muted">' + esc(t('no_data')) + '</p>'; });
  };

  /* ---- incidents ---- */
  const incList = crudView('incidents', { open: true });
  A.views.incidents = async (host) => {
    if (A.S.openInc) return incDetail(host, A.S.openInc);
    await incList(host);
    A.ic626.overview633(host);
  };
  async function incDetail(host, id) {
    const i = rec('incidents', id); if (!i) { A.S.openInc = null; return A.views.incidents(host); }
    const tlw = can('incidents') || can('incidents:timeline') || A.prefs.role === 'firefighter';
    const assignedList = (i.assignedEq || []).map((eqId) => (A.cache.equipment || []).find((e) => e.id === eqId)).filter(Boolean);
    const assigned626=A.ic626.busy('');
    const availEq = (A.cache.equipment || []).filter((e) => i.status!=='closed'&&!assigned626.has('u:'+e.id)&&effStatus(e) === 'available' && !(i.assignedEq || []).includes(e.id));
    const org = i.icsOrg || {};
    const orgFields = [
      ['ic', 'ics_ic', '👑', '#ea580c'],
      ['safety', 'ics_safety', '🛡', '#eab308'],
      ['ops', 'ics_ops', '🚒', '#ef4444'],
      ['ba_eco', 'ics_ba_eco', '🫁', '#3898ec'],
      ['hazmat', 'ics_hazmat', '☣️', '#a855f7'],
      ['staging', 'ics_staging', '💧', '#2cc974']
    ];
    host.innerHTML = A.ic626.alarm633(i)+'<div class="toolbar"><button class="btn" data-act="incback">' + esc(t('back')) + '</button><div class="grow"></div>' +
      (i.status!=='closed'?'<button class="btn" id="people634">'+ico('people')+(isAr()?'خريطة أفراد البلاغ':'Incident personnel map')+'</button>':'')+
      (can('incidents') ? '<button class="btn" data-act="edit" data-k="incidents" data-id="' + esc(i.id) + '">' + ico('edit') + esc(t('edit')) + '</button>' : '') +
      '<button class="btn pri" data-act="increplay" data-id="' + esc(i.id) + '">' + esc(t('replay_btn')) + '</button>' +
      '<button class="btn" data-act="ics214" data-id="' + esc(i.id) + '">' + ico('dl') + esc(t('ics214_btn')) + '</button>' +
      '<button class="btn" data-act="increp" data-id="' + esc(i.id) + '">' + ico('dl') + esc(t('closure_report')) + '</button></div>' +
      '<section class="card"><div class="row between"><h2>' + esc(i.no) + demoTag(i) + '</h2><div>' + badge('severity', i.severity) + ' ' + badge('incStatus', i.status) + '</div></div><dl class="dl">' +
      [['f_type', t('e_incType_' + i.type)], ['f_location', i.location], ['f_datetime', fmtDate(i.datetime, true)], ['f_reportedBy', i.reportedBy]].map((x) => '<div><dt>' + esc(t(x[0])) + '</dt><dd>' + esc(x[1] || '—') + '</dd></div>').join('') + '</dl>' +
      ['desc', 'resources', 'actions', 'hazards', 'precautions', 'notes'].map((k) => i[k] ? '<h4>' + esc(t('f_' + k)) + '</h4><p class="pre">' + esc(i[k]) + '</p>' : '').join('') + '</section>' +
      A.ic626.board(i,true) + A.review67.incident(i) +
      (can('incidents') ? '<section class="card"><h3>' + esc(t('status_change')) + '</h3><div class="row wrap">' + ENUM.incStatus.map((s) => '<button class="btn sm' + (i.status === s ? ' pri' : '') + '" data-act="incst" data-id="' + esc(i.id) + '" data-s="' + s + '" aria-pressed="' + (i.status === s) + '">' + esc(t('e_incStatus_' + s)) + '</button>').join('') + '</div></section>' : '') +
      '<section class="card"><h3>' + esc(t('ics_org_title')) + '</h3><p class="muted sm">' + esc(t('ics_org_sub')) + '</p>' +
        '<form id="icsOrgForm" class="fgrid" style="margin-top:8px">' +
          orgFields.map(([k, lbl, ic, col]) =>
            '<div class="fl" style="background:var(--navy);padding:8px 10px;border-radius:10px;border-inline-start:3px solid ' + col + '">' +
              '<label for="ics_' + k + '" style="font-size:11.5px;color:var(--muted)">' + ic + ' ' + esc(t(lbl)) + '</label>' +
              '<input id="ics_' + k + '" name="' + k + '" value="' + esc(org[k] || '') + '"' + (can('incidents') ? '' : ' readonly') + ' style="margin-top:3px;font-weight:700">' +
            '</div>'
          ).join('') +
          (can('incidents') ? '<div class="fl wide"><button class="btn sm pri">' + esc(t('ics_save_btn')) + '</button></div>' : '') +
        '</form>' +
      '</section>' +
      '<section class="card"><h3>' + esc(t('inc_res_title')) + '</h3><p class="muted sm">' + esc(t('inc_res_sub')) + '</p>' +
        (assignedList.length ? '<ul class="alist" style="margin-bottom:10px">' + assignedList.map((e) => '<li class="row between wrap"><span><b>' + esc(e.eqId + ' · ' + e.name) + '</b> <small class="muted">(' + esc(e.location || '') + ')</small> ' + badge('eqStatus', effStatus(e)) + '</span>' + (can('incidents') ? '<button type="button" class="btn sm" data-act="increlease" data-id="' + esc(i.id) + '" data-eq="' + esc(e.id) + '">' + esc(t('inc_res_release_btn')) + '</button>' : '') + '</li>').join('') + '</ul>' : '<p class="muted sm">' + esc(t('inc_res_none')) + '</p>') +
        (can('incidents') ? '<div class="row wrap"><select id="incEqPick" class="grow" aria-label="' + esc(t('inc_res_pick')) + '"><option value="">' + esc(t('inc_res_pick')) + '</option>' + availEq.map((e) => '<option value="' + esc(e.id) + '">' + esc(e.eqId + ' · ' + e.name + ' (' + (e.location || 'Ready') + ')') + '</option>').join('') + '</select><button type="button" class="btn pri sm" data-act="incassign" data-id="' + esc(i.id) + '">' + esc(t('inc_res_assign_btn')) + '</button></div>' : '') +
      '</section>' +
      '<section class="card"><h3>' + esc(t('timeline')) + '</h3>' + (tlw ? '<form id="tlf" class="row wrap"><input name="note" required maxlength="300" placeholder="' + esc(t('timeline_note')) + '" aria-label="' + esc(t('timeline_note')) + '" class="grow"><input name="res" maxlength="120" placeholder="' + esc(t('f_resource')) + '" aria-label="' + esc(t('f_resource')) + '"><button class="btn pri">' + ico('plus') + esc(t('add')) + '</button></form>' : '') +
      '<ol class="tline">' + (i.timeline || []).slice().reverse().map((x) => '<li><time>' + esc(fmtDate(x.at, true)) + '</time><div>' + esc(x.note || (x.status ? t('tl_status', { s: t('e_incStatus_' + x.status) }) : t('tl_' + x.what))) + (x.person ? ' <small>· ' + esc(x.person) + '</small>' : '') + (x.res ? ' <small>· ' + esc(x.res) + '</small>' : '') + '<small class="muted"> — ' + esc(x.who || '') + '</small></div></li>').join('') + '</ol></section>' +
      '<section class="card"><h3>' + esc(t('photos')) + '</h3>' + (can('incidents') ? '<label class="btn">' + ico('plus') + esc(t('add_photo')) + '<input type="file" accept="image/*" id="photo" hidden></label>' : '') + '<div class="photos">' + (Array.isArray(i.photos) ? i.photos.map((p, n) => ({ src: safePhotoDataUrl(p), n })).filter((p) => p.src).map((p) => '<figure><img src="' + esc(p.src) + '" alt="' + esc(t('photos') + ' ' + (p.n + 1)) + '"></figure>').join('') : '') + '</div></section>' +
      (can('incidents') ? '<section class="card"><h3>' + esc(t('closure')) + '</h3><textarea id="closure" rows="3" placeholder="' + esc(t('closure_hint')) + '">' + esc(i.closure || '') + '</textarea><button class="btn" data-act="saveclosure" data-id="' + esc(i.id) + '">' + esc(t('save')) + '</button></section>' : '');
    A.ic626.wire(host,i);
    const personnelMap=host.querySelector('#people634');
    if(personnelMap)personnelMap.onclick=()=>A.desks634.incidentMap(i,baRows());
    const f = $('#tlf');
    if (f) f.onsubmit = async (e) => { e.preventDefault(); const fd = new FormData(f); await addTimeline(i, 'note', { note: fd.get('note'), res: fd.get('res') }); await logAct('timeline', i.no + ': ' + fd.get('note')); await refresh(); };
    const orgF = $('#icsOrgForm');
    if (orgF) orgF.onsubmit = async (e) => {
      e.preventDefault();
      if (!can('incidents')) return deny();
      const fd = new FormData(orgF);
      const cur = await DB.get('incidents', i.id) || i;
      cur.icsOrg = Object.fromEntries(fd.entries());
      await DB.put('incidents', cur, { force: true });
      await addTimeline(cur, 'note', { note: 'ICS-207 Command Organization updated (IC: ' + (cur.icsOrg.ic || '—') + ')' });
      await logAct('ics-org', cur.no);
      toast(t('saved'), 'ok');
      await refresh();
    };
    const ph = $('#photo');
    if (ph) ph.onchange = () => { const file = ph.files[0]; if (!file) return; const img = new Image(); img.onload = async () => { const s = Math.min(1, 900 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = img.width * s; cv.height = img.height * s; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); const cur = await DB.get('incidents', i.id); cur.photos = (cur.photos || []).concat([cv.toDataURL('image/jpeg', .72)]); await DB.put('incidents', cur, { force: true }); await logAct('photo', i.no); await refresh(); }; img.onerror = () => toast(t('err_image'), 'bad'); img.src = URL.createObjectURL(file); };
  }

  /* ---- equipment & apparatus compartment shift checklists ---- */
  const APPARATUS_CONFIGS = {
    firetruck: {
      id: 'firetruck',
      code: 'FE-01',
      nameEn: 'Fire Truck E-01 (Industrial Foam Pumper)',
      nameAr: 'سيارة الإطفاء E-01 (مضخة مياه ورغوة صناعية)',
      category: 'engine',
      location: 'Bay 1 · Fire Station',
      specsEn: 'Scania P450 6x4 · 4,000 L/min Godiva Pump · 4,000L Water · 500L AR-AFFF · Roof Monitor',
      specsAr: 'سكانيا P450 6x4 · مضخة جوديفا 4000 ل/د · 4000 لتر ماء · 500 لتر رغوة · مدفع علوي',
      compartments: [
        { zoneEn: 'Cab & Driver Zone', zoneAr: 'كابينة القيادة وضابط النوبة', itemEn: 'SCBA 6.8L Carbon Comp 300 bar (Integrated in seats)', itemAr: 'أجهزة تنفس 6.8 لتر كربون 300 بار (مدمجة بالمقاعد)', qty: '2 sets' },
        { zoneEn: 'Cab & Driver Zone', zoneAr: 'كابينة القيادة وضابط النوبة', itemEn: 'Thermal Imaging Camera (TIC Bullard / FLIR)', itemAr: 'كاميرا تصوير حراري تكتيكية', qty: '1 unit' },
        { zoneEn: 'Cab & Driver Zone', zoneAr: 'كابينة القيادة وضابط النوبة', itemEn: 'Intrinsically Safe Multi-Gas Detector (LEL / O2 / H2S / CO)', itemAr: 'كاشف غازات رباعي آمن ضد الانفجار', qty: '1 unit' },
        { zoneEn: 'Cab & Driver Zone', zoneAr: 'كابينة القيادة وضابط النوبة', itemEn: 'Handheld Radios UHF Intrinsically Safe (Shift Ch 1)', itemAr: 'أجهزة اتصال لاسلكي UHF آمنة جوهرياً', qty: '4 units' },
        { zoneEn: 'Driver Compartment 1 (D-1)', zoneAr: 'الخزانة اليسرى D-1', itemEn: '65mm Synthetic Layflat Fire Hose (25m lengths)', itemAr: 'خراطيم حريق مطاطية 65 ملم (طول 25م)', qty: '8 lengths' },
        { zoneEn: 'Driver Compartment 2 (D-2)', zoneAr: 'الخزانة اليسرى D-2', itemEn: '38mm Attack Hose (30m with Pistol Grip Nozzle)', itemAr: 'خراطيم هجوم 38 ملم (طول 30م مع قاذف)', qty: '4 lengths' },
        { zoneEn: 'Driver Compartment 2 (D-2)', zoneAr: 'الخزانة اليسرى D-2', itemEn: 'Turbojet Combination Fire Nozzles (475 L/min)', itemAr: 'قواذف مياه نفاثة ورذاذية متغيرة التدفق', qty: '2 units' },
        { zoneEn: 'Driver Compartment 2 (D-2)', zoneAr: 'الخزانة اليسرى D-2', itemEn: 'Hydrant Storz Wrenches & Standpipe Adapters', itemAr: 'مفاتيح صنابير الحريق ووصلات تحويل Storz', qty: '2 sets' },
        { zoneEn: 'Officer Compartment 1 (O-1)', zoneAr: 'الخزانة اليمنى O-1', itemEn: 'AR-AFFF 3% Inline Foam Inductor & Branchpipe', itemAr: 'حاقن رغوة 3% مدمج مع قاذف رغوة متخصص', qty: '1 unit' },
        { zoneEn: 'Officer Compartment 1 (O-1)', zoneAr: 'الخزانة اليمنى O-1', itemEn: 'Foam Pickup Hose & 20L Jerrycan Adapters', itemAr: 'خرطوم سحب الرغوة ومحولات أوعية 20 لتر', qty: '2 units' },
        { zoneEn: 'Officer Compartment 2 (O-2)', zoneAr: 'الخزانة اليمنى O-2', itemEn: 'Portable Dry Chemical ABC Extinguisher 9kg', itemAr: 'طفايات بودرة كيميائية جافة 9 كجم', qty: '2 units' },
        { zoneEn: 'Officer Compartment 2 (O-2)', zoneAr: 'الخزانة اليمنى O-2', itemEn: 'Carbon Dioxide (CO2) Extinguisher 5kg', itemAr: 'طفاية غاز ثاني أكسيد الكربون 5 كجم', qty: '1 unit' },
        { zoneEn: 'Rear Pump Panel', zoneAr: 'لوحة المضخة الخلفية', itemEn: 'Main Pump Transmission & Primer Churn Test (10 bar)', itemAr: 'فحص تشغيل مضخة الحريق والتحضير الفراغي (10 بار)', qty: '1 test' },
        { zoneEn: 'Rear Pump Panel', zoneAr: 'لوحة المضخة الخلفية', itemEn: 'Water Tank Level Verification (≥ 95% / 4,000 L)', itemAr: 'مستوى خزان مياه الإطفاء (≥ 95% / 4000 لتر)', qty: 'Full' },
        { zoneEn: 'Rear Pump Panel', zoneAr: 'لوحة المضخة الخلفية', itemEn: 'Foam Concentrate Tank Verification (≥ 95% / 500 L)', itemAr: 'مستوى خزان الرغوة المركزة (≥ 95% / 500 لتر)', qty: 'Full' },
        { zoneEn: 'Hose Bed / Roof', zoneAr: 'سطح الآلية وسرير الخراطيم', itemEn: 'Roof Monitor Flow & Rotation Check (3,000 L/min)', itemAr: 'فحص حركة وتدفق المدفع العلوي (3000 ل/د)', qty: '1 unit' }
      ]
    },
    rescuetruck: {
      id: 'rescuetruck',
      code: 'RT-01',
      nameEn: 'Rescue Truck R-01 (Heavy Extrication & Technical Rescue)',
      nameAr: 'شاحنة الإنقاذ R-01 (إنقاذ فني ومعدات هيدروليكية)',
      category: 'rescue',
      location: 'Bay 2 · Fire Station',
      specsEn: 'Mercedes Actros 4x4 · 720 bar Hydraulic Extrication · 24T Air Bags · Confined Space Tripod',
      specsAr: 'مرسيدس أكتروس 4x4 · هيدروليك 720 بار · وسائد هوائية 24 طن · حامل إنقاذ ثلاثي',
      compartments: [
        { zoneEn: 'Hydraulic Extrication (R-1)', zoneAr: 'خزانة الهيدروليك R-1', itemEn: 'Heavy-Duty Hydraulic Spreader (Lukas 720 bar)', itemAr: 'فتاحة هيدروليكية ثقيلة (720 بار)', qty: '1 unit' },
        { zoneEn: 'Hydraulic Extrication (R-1)', zoneAr: 'خزانة الهيدروليك R-1', itemEn: 'Heavy-Duty Hydraulic Shear / Cutter (Guillotine)', itemAr: 'مقص هيدروليكي عالي القوة لقطع الفولاذ', qty: '1 unit' },
        { zoneEn: 'Hydraulic Extrication (R-1)', zoneAr: 'خزانة الهيدروليك R-1', itemEn: 'Telescopic Hydraulic Rams & Extension Tubes', itemAr: 'أسطوانات مباعدة تلسكوبية هيدروليكية', qty: '2 units' },
        { zoneEn: 'Hydraulic Extrication (R-1)', zoneAr: 'خزانة الهيدروليك R-1', itemEn: 'High-Pressure Coaxial Hydraulic Hose Reels (20m)', itemAr: 'بكرات خراطيم هيدروليكية متحدة المحور 20م', qty: '2 reels' },
        { zoneEn: 'Lifting & Stabilization (R-2)', zoneAr: 'خزانة الرفع والتثبيت R-2', itemEn: 'High-Pressure Pneumatic Air Lifting Bags (24 Ton)', itemAr: 'وسائد رفع هوائية عالية الضغط (حمولة 24 طن)', qty: '2 units' },
        { zoneEn: 'Lifting & Stabilization (R-2)', zoneAr: 'خزانة الرفع والتثبيت R-2', itemEn: 'Vehicle Stabilization Struts & Ratchet Straps', itemAr: 'دعامات تثبيت المركبات وأحزمة شد', qty: '4 struts' },
        { zoneEn: 'Lifting & Stabilization (R-2)', zoneAr: 'خزانة الرفع والتثبيت R-2', itemEn: 'Hardwood & Polyethylene Step Chocks / Cribbing', itemAr: 'قطع تدعيم وأوتاد تثبيت متنوعة', qty: '8 blocks' },
        { zoneEn: 'Cutting & Breaching (R-3)', zoneAr: 'خزانة القطع والاختراق R-3', itemEn: 'Heavy Rotary Rescue Saw with Diamond Rescue Blade', itemAr: 'منشار إنقاذ دائري بمحرك بنزين وقرص ألماس', qty: '1 unit' },
        { zoneEn: 'Cutting & Breaching (R-3)', zoneAr: 'خزانة القطع والاختراق R-3', itemEn: 'Cordless Reciprocating Saw with Metal/Glass Blades', itemAr: 'منشار ترددي لاسلكي مع شفرات معادن وزجاج', qty: '1 unit' },
        { zoneEn: 'Cutting & Breaching (R-3)', zoneAr: 'خزانة القطع والاختراق R-3', itemEn: 'Forcible Entry Set (Halligan Bar + 8lb Flathead Axe)', itemAr: 'طقم اقتحام يدوي (عتلة هاليجان + فأس رأس مسطح)', qty: '2 sets' },
        { zoneEn: 'Confined Space & Rope (R-4)', zoneAr: 'خزانة الأماكن المحصورة والحبال R-4', itemEn: 'Confined Space Aluminum Rescue Tripod & 30m Winch', itemAr: 'حامل ثلاثي القوائم من الألومنيوم مع ونش 30م', qty: '1 unit' },
        { zoneEn: 'Confined Space & Rope (R-4)', zoneAr: 'خزانة الأماكن المحصورة والحبال R-4', itemEn: 'Full-Body Technical Rescue Harnesses & Kernmantle Ropes', itemAr: 'أحزمة إنقاذ كاملة وحبال تسلق وإنقاذ 50م', qty: '4 sets' },
        { zoneEn: 'Confined Space & Rope (R-4)', zoneAr: 'خزانة الأماكن المحصورة والحبال R-4', itemEn: 'Spare 300 bar SCBA Cylinders (Charged & Tagged)', itemAr: 'أسطوانات أجهزة تنفس احتياطية 300 بار مشحونة', qty: '6 cyl' },
        { zoneEn: 'Patient Handling (R-5)', zoneAr: 'خزانة نقل المصابين R-5', itemEn: 'Stokes Basket Litter Stretcher with Lifting Bridle', itemAr: 'نقالة سلة صلبة (ستوكس) مع حبال رفع هوائي', qty: '1 unit' }
      ]
    },
    hazmattrailer: {
      id: 'hazmattrailer',
      code: 'HM-TR-01',
      nameEn: 'HazMat Trailer HM-TR-01 (Chemical Spill & Cryogenic Response)',
      nameAr: 'مقطورة المواد الخطرة HM-TR-01 (استجابة انسكاب كيميائي وغاز مسال)',
      category: 'rescueeq',
      location: 'Bay 3 · Fire Station',
      specsEn: 'Heavy Tandem Trailer · Level A/B Chemical Suits · Cryo PPE · Spill Containment · 3-Stage Decon',
      specsAr: 'مقطورة مزدوجة المحاور · بدل المستوى A/B كيميائية · وقاية غاز مبرد · احتواء الانسكاب · خيمة تطهير',
      compartments: [
        { zoneEn: 'Chemical Suits & PPE (H-1)', zoneAr: 'بدل الوقاية الكيميائية H-1', itemEn: 'Level A Gas-Tight Encapsulated Suits (Trellchem)', itemAr: 'بدل وقاية كيميائية غازية مغلقة المستوى A', qty: '4 suits' },
        { zoneEn: 'Chemical Suits & PPE (H-1)', zoneAr: 'بدل الوقاية الكيميائية H-1', itemEn: 'Level B Chemical Splash Protective Suits (Tychem)', itemAr: 'بدل حماية من الرذاذ الكيميائي المستوى B', qty: '6 suits' },
        { zoneEn: 'Chemical Suits & PPE (H-1)', zoneAr: 'بدل الوقاية الكيميائية H-1', itemEn: 'Cryogenic Protection Aprons & Insulated Gloves (LNG -162°C)', itemAr: 'مآزر وقفازات حماية مبردة من سائل LNG (-162°م)', qty: '4 pairs' },
        { zoneEn: 'Chemical Suits & PPE (H-1)', zoneAr: 'بدل الوقاية الكيميائية H-1', itemEn: 'Chemical Resistant Overboots & Heavy Butyl Gloves', itemAr: 'أحذية مطاطية كيميائية وقفازات بوتيل سميكة', qty: '8 pairs' },
        { zoneEn: 'Gas Detection & Recon (H-2)', zoneAr: 'أجهزة الكشف والاستطلاع H-2', itemEn: 'Photoionization Detector (PID / VOC Volatiles 10.6eV)', itemAr: 'جهاز تأين ضوئي PID لرصد المركبات العضوية المتطايرة', qty: '1 unit' },
        { zoneEn: 'Gas Detection & Recon (H-2)', zoneAr: 'أجهزة الكشف والاستطلاع H-2', itemEn: 'Colorimetric Draeger Gas Tubes Kit & Hand Pump', itemAr: 'أنابيب كواشف الغاز اللونية ومضخة سحب يدوية', qty: '1 kit' },
        { zoneEn: 'Gas Detection & Recon (H-2)', zoneAr: 'أجهزة الكشف والاستطلاع H-2', itemEn: 'Optical Infrared Hydrocarbon Gas Leak Camera', itemAr: 'كاميرا بصرية بالأشعة تحت الحمراء لرصد الغازات', qty: '1 unit' },
        { zoneEn: 'Leak Sealing & Tooling (H-3)', zoneAr: 'أدوات سد ومنع التسرب H-3', itemEn: 'Non-Sparking Beryllium Copper Hand Tools Kit', itemAr: 'طقم أدوات يدوية نحاسية مقاومة للشرر (بريليوم)', qty: '1 kit' },
        { zoneEn: 'Leak Sealing & Tooling (H-3)', zoneAr: 'أدوات سد ومنع التسرب H-3', itemEn: 'Pipe Flange Magnetic & Inflatable Sealing Clamps', itemAr: 'مشابك ووسائد مغناطيسية وهيدروليكية لسد شفة الأنابيب', qty: '4 clamps' },
        { zoneEn: 'Spill Containment (H-4)', zoneAr: 'احتواء الانسكاب والمخلفات H-4', itemEn: 'Hydrocarbon Absorbent Floating Booms (100m total)', itemAr: 'حواجز عائمة ماصة للمواد الهيدروكربونية (100م)', qty: '4 bales' },
        { zoneEn: 'Spill Containment (H-4)', zoneAr: 'احتواء الانسكاب والمخلفات H-4', itemEn: 'Chemical Neutralizing Absorbent Granules (Acid/Base)', itemAr: 'حبيبات معادلة وامتصاص للمواد الحمضية والقلوية', qty: '6 bags' },
        { zoneEn: 'Spill Containment (H-4)', zoneAr: 'احتواء الانسكاب والمخلفات H-4', itemEn: 'Overpack Salvage Drums 200L Polyethylene', itemAr: 'براميل احتواء طوارئ بوليمرية سعة 200 لتر', qty: '4 drums' },
        { zoneEn: 'Decontamination Corridor (H-5)', zoneAr: 'ممر التطهير وإزالة التلوث H-5', itemEn: 'Inflatable 3-Stage HazMat Decon Shower Shelter & Sump', itemAr: 'خيمة تطهير هوائية ثلاثية المراحل مع حوض تجميع', qty: '1 unit' },
        { zoneEn: 'Decontamination Corridor (H-5)', zoneAr: 'ممر التطهير وإزالة التلوث H-5', itemEn: 'Decon Neutralizing Solution Wand & Waste Water Bladder', itemAr: 'مضخة رش محلول التطهير وخزان مرن لمياه الصرف', qty: '1 unit' }
      ]
    }
  };
  A.APPARATUS_CONFIGS = APPARATUS_CONFIGS;
  A.checklist693=getAppChecklistState;A.art693=fleet691;

  function getAppChecklistState() {
    if (!A.S.appChecklist) {
      try {
        A.S.appChecklist = JSON.parse(localStorage.getItem('station650.appChecklist') || '{}');
      } catch (e) {
        A.S.appChecklist = {};
      }
    }
    const period=A.computeShiftAt(Date.now()).shiftCode;
    if(A.S.appChecklist.period!==period)A.S.appChecklist={period};
    return A.S.appChecklist;
  }
  function saveAppChecklistState() {
    try {
      localStorage.setItem('station650.appChecklist', JSON.stringify(A.S.appChecklist || {}));
    } catch (e) { /* ignore */ }
  }

  function printApparatusChecklist(appId) {
    const cfg = APPARATUS_CONFIGS[appId]; if (!cfg) return;
    const ar = isAr();
    const st = getAppChecklistState();
    const inspector = ($('#appInspector') ? $('#appInspector').value.trim() : '') || '—';
    let ok = 0;
    cfg.compartments.forEach((_, idx) => { if ((st[appId + '_' + idx] || 'pending') === 'ok') ok++; });
    const pct = Math.round((ok / cfg.compartments.length) * 100);
    const html = '<!doctype html><html dir="' + (ar ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8">' +
      '<title>' + esc(ar ? cfg.nameAr : cfg.nameEn) + ' — Shift Checklist</title>' +
      '<style>body{font:12px/1.5 "Segoe UI",Arial,sans-serif;margin:15mm;color:#111}' +
      '.hdr{border-bottom:3px solid #ea580c;padding-bottom:8px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center}' +
      'table{width:100%;border-collapse:collapse;margin-top:10px;font-size:11.5px}' +
      'th,td{border:1px solid #94a3b8;padding:6px 8px;text-align:start}' +
      'th{background:#e2e8f0;font-weight:700}.sig{margin-top:30px;display:flex;justify-content:space-between;font-size:12px}' +
      '</style></head><body>' +
      '<div class="hdr"><div><h2 style="margin:0 0 4px">KHOR SAMAR LNG TERMINAL — INDUSTRIAL FIRE BRIGADE</h2>' +
      '<b>' + esc(ar ? cfg.nameAr : cfg.nameEn) + ' · Code ' + esc(cfg.code) + '</b></div>' +
      '<div style="text-align:end"><b>Date: ' + A.fmtDate(Date.now(), true) + '</b><br>Items marked OK: <b>' + pct + '%</b></div></div>' +
      '<p><b>Technical Specs:</b> ' + esc(ar ? cfg.specsAr : cfg.specsEn) + ' | <b>Inspector:</b> ' + esc(inspector) + '</p>' +
      '<table><thead><tr><th>' + esc(t('app_chk_col_comp')) + '</th><th>' + esc(t('app_chk_col_item')) + '</th><th>' + esc(t('app_chk_col_qty')) + '</th><th>' + esc(t('app_chk_col_status')) + '</th></tr></thead><tbody>' +
      cfg.compartments.map((c, idx) => {
        const itemSt = st[appId + '_' + idx] || 'pending';
        const curQty = st[appId + '_qty_' + idx] != null ? st[appId + '_qty_' + idx] : c.qty;
        const stLabel = itemSt === 'pending' ? (ar?'غير مفحوص':'Not checked') : itemSt === 'ok' ? '✓ Ready' : itemSt === 'warn' ? '◆ Missing / Refill' : '▲ Defective';
        return '<tr><td><b>' + esc(ar ? c.zoneAr : c.zoneEn) + '</b></td><td>' + esc(ar ? c.itemAr : c.itemEn) + '</td><td><b>' + esc(curQty) + '</b></td><td><b>' + stLabel + '</b></td></tr>';
      }).join('') +
      '</tbody></table>' +
      '<div class="sig"><div><b>Inspecting Firefighter Signature:</b> ' + esc(inspector) + '<br>Date: ______________________</div>' +
      '<div><b>Shift Commander Endorsement:</b> ___________________________<br>Date: ______________________</div></div>' +
      '</body></html>';
    printBadgeDoc(html);
  }

  const DEFAULT_APP_CREW = Object.fromEntries(['firetruck','rescuetruck','hazmattrailer'].map(k => [k,{officer:'',driver:'',ff1:'',ff2:''}]));

  function getAppCrewState() {
    return A.staff.team()?.crew || DEFAULT_APP_CREW;
  }

  A.getAppCrewState = getAppCrewState;
  function renderApparatusView(host, appId, tabsHtml) {
    const cfg = APPARATUS_CONFIGS[appId];
    if (!cfg) return;
    const ar = isAr();
    const st = getAppChecklistState();
    let ok = 0, warn = 0, fail = 0;
    cfg.compartments.forEach((_, idx) => {
      const v = st[appId + '_' + idx] || 'pending';
      if (v === 'ok') ok++;
      else if (v === 'warn') warn++;
      else if(v==='fail') fail++;
    });
    const total = cfg.compartments.length;
    const vehicle=A.fleet.match(cfg);
    const progress=A.fleet.progress(cfg,st,vehicle.asset?A.assets.linked(vehicle.asset.id):[]);
    const pct = Math.round((progress.entered / total) * 100);
    const draft=A.S.vehicleDraft || {};
    const same=draft.appId===appId && draft.period===st.period;
    const inspectorName=same?draft.inspector:'';
    const outstanding=total-ok-warn-fail;

    host.innerHTML =
      (tabsHtml || '') +
      A.fleet.receipt(progress.signed)+
      '<section class="app-deck">' +
        '<div class="app-deck-hdr">' +
          '<div class="app-meta">' +
      '<div class="row wrap"><span class="bd bd-info">'+esc(cfg.code)+'</span><span class="bd bd-warn">'+(ar?'غير مفحوص · ':'Unchecked · ')+outstanding+'</span></div>' +
            '<b>' + esc(ar ? cfg.nameAr : cfg.nameEn) + '</b>' +
            '<small>📍 ' + esc(cfg.location) + ' · 🛠 ' + esc(ar ? cfg.specsAr : cfg.specsEn) + '</small>' +
          '</div>' +
          '<div class="app-prog-box">' +
            '<div class="app-prog-lbl"><span>' + esc(t('app_chk_progress')) + '</span><b>' + progress.entered + ' / ' + total + ' (' + pct + '%)</b></div>' +
            '<div class="app-prog-track"><i class="app-prog-fill" style="width:' + pct + '%"></i></div>' +
          '</div>' +
        '</div>' +
        '<div class="row wrap between" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)">' +
          '<div class="row wrap" style="flex:1;min-width:min(100%,220px)">' +
            '<label style="display:flex;align-items:center;gap:6px;font-size:12px"><b>' + esc(t('app_chk_inspector')) + ':</b>' +
              '<input '+(canVehicle692()?'':'disabled ')+'id="appInspector" value="' + esc(inspectorName) + '" style="max-width:180px;min-height:30px;padding:3px 7px;font-size:12px">' +
      '</label><label>'+esc(t('f_nextInsp'))+' <input '+(canVehicle692()?'':'disabled ')+'type="date" id="vehicleNext" value="'+esc(same?draft.next:'')+'"></label>' +
          '</div>' +
          '<div class="row wrap">' +

            '<button type="button" class="btn sm" data-appprint="' + appId + '">' + esc(t('app_chk_print')) + '</button>' +
      (canVehicle692()&&A.prefs.role!=='firefighter' ? '<button type="button" class="btn sm" data-appreset="' + appId + '">' + esc(t('app_chk_reset')) + '</button>'  : '') +
      (canVehicle692()&&A.prefs.role!=='firefighter'&&!vehicle.ambiguous?'<button type="button" class="btn sm pri" data-period="'+esc(st.period)+'" data-appsign="'+appId+'">'+esc(t('app_chk_signoff'))+'</button>':'') +
          '</div>' +        '</div>' +
        '<div style="margin-top:10px;padding:10px 12px;background:var(--navy);border-radius:10px;border:1px solid var(--line-hi)">' +
      '<div class="head62"><b>'+esc(t('crew_roster_title'))+'</b><a class="btn sm" href="#/personnel?current">'+esc(t('n_personnel'))+'</a></div>'+
      '<p class="muted sm">'+(isAr()?'الحضور المسجّل للمناوبة الحالية فقط':'Confirmed attendance this period only')+'</p>'+
      '<div class="fgrid">'+Object.entries(getAppCrewState()[appId]||{}).map(([k,v])=>'<div><small class="muted">'+esc(t('crew_'+k))+'</small><div>'+esc(v||'—')+'</div></div>').join('')+'</div>' +

        '</div>' +
      (canVehicle692()?'<label class="fl">'+(ar?'ملاحظات التسليم':'Handover notes')+'<textarea id="handover693" maxlength="600">'+esc(same?draft.notes693||'':'')+'</textarea></label>':'')+
      '</section>' +
      '<div class="tw"><table class="tbl"><thead><tr>' +
        '<th>' + esc(t('app_chk_col_comp')) + '</th>' +
        '<th>' + esc(t('app_chk_col_item')) + '</th>' +
        '<th>' + esc(t('app_chk_col_qty')) + '</th>' +
        '<th>' + esc(t('app_chk_col_status')) + '</th>' +
      '</tr></thead><tbody>' +
        cfg.compartments.map((c, idx) => {
          const curSt = st[appId + '_' + idx] || 'pending';
          const curQty = st[appId + '_qty_' + idx] != null ? st[appId + '_qty_' + idx] : c.qty;
          return '<tr>' +
            '<td data-label="' + esc(t('app_chk_col_comp')) + '"><span class="comp-tag">' + esc(ar ? c.zoneAr : c.zoneEn) + '</span></td>' +
            '<td data-label="' + esc(t('app_chk_col_item')) + '"><b>' + esc(ar ? c.itemAr : c.itemEn) + '</b></td>' +
            '<td data-label="' + esc(t('app_chk_col_qty')) + '"><input '+(canVehicle692()?'':'readonly ')+'type="text" class="app-qty-in" data-appqty="' + appId + '" data-idx="' + idx + '" value="' + esc(curQty) + '" aria-label="' + esc(t('app_chk_col_qty')) + '"></td>' +
            '<td data-label="' + esc(t('app_chk_col_status')) + '"><div class="row wrap" style="gap:4px">' +
              [['ok', t('app_chk_st_ok'), 'st-ok'], ['warn', t('app_chk_st_warn'), 'st-warn'], ['fail', t('app_chk_st_fail'), 'st-fail']].map(([val, lbl, cls]) =>
                '<button '+(canVehicle692()?'':'disabled ')+'type="button" class="chk-status-btn' + (curSt === val ? ' ' + cls : '') + '" data-apppick="' + appId + '" data-idx="' + idx + '" data-st="' + val + '">' + lbl + '</button>'
              ).join('') +
            '</div></td>' +
          '</tr>';
        }).join('') +
      '</tbody></table></div>';
  }

  const eqList = crudView('equipment');
  A.views.equipment = async (host) => {
    const curSub = A.S.sub_equipment || 'firetruck';
    if(A.access635.vehicleScope()){
      if(!A.access635.checkVehicle(curSub))return deny();
      return renderApparatusView(host,curSub,'');
    }
    const appTabs = [
      ['firetruck', t('app_firetruck')],
      ['rescuetruck', t('app_rescuetruck')],
      ['hazmattrailer', t('app_hazmattrailer')],
    ];
    const checking=appTabs.some(([id])=>id===curSub);
    const tabsHtml=A.fleet.hub635(checking?'checks':curSub==='detail'?'inventory':curSub)+(checking?'<div class="tabs vehicleTabs635" role="tablist" style="margin-bottom:12px">' +
      appTabs.map(([k, label]) => '<button type="button" role="tab" class="btn sm' + (curSub === k ? ' pri' : '') + '" data-apptab="' + k + '" aria-selected="' + (curSub === k) + '">' + esc(label) + '</button>').join('') +
    '</div>':'');
    if(curSub==='orders')return A.assets.desk(host,tabsHtml);
    if(curSub==='detail')return A.assets.detail(host,tabsHtml);
    if (curSub === 'inventory') {
      const eqs = A.cache.equipment || [], st = A.S.f_equipment = A.S.f_equipment || { q: '', status: '', cat: '' };
      const counts = countBy(eqs, (e) => effStatus(e));
      const head = tabsHtml + A.fleet.inventory635(eqs,st.review) +
        '<div class="chips">' + ENUM.eqStatus.map((s) => '<button class="chip2 tn-b-' + TONE.eqStatus[s] + '" data-chipst="' + s + '" aria-pressed="' + (st.status === s) + '"><i aria-hidden="true">' + GLYPH[TONE.eqStatus[s]] + '</i>' + esc(t('e_eqStatus_' + s)) + ' <b>' + (counts[s] || 0) + '</b></button>').join('') + '</div><p class="muted sm">' + esc(t('eq_honest')) + '</p>';
      await eqList(host, { head });
    } else if (curSub === 'nfpa') {
      host.innerHTML = tabsHtml + '<div id="nfpaEqHost"></div><div id="capaEqHost" style="margin-top:14px"></div>';
      renderNfpaView($('#nfpaEqHost'));
      await crudView('actions')(host, { target: $('#capaEqHost'), head: '<h3>' + esc(t('m_actions')) + '</h3>' });
    } else {
      renderApparatusView(host, curSub, tabsHtml);
    }
  };

  /* ---- BA board ---- */
  function cylGaugeHtml(r, lowThr) {
    if(r.pressure==null||String(r.pressure).trim()===''||!Number.isFinite(Number(r.pressure)))return '—';
    const p=Number(r.pressure),ar=isAr(),limit=Math.max(350,Math.ceil(p/50)*50);
    const level=Math.max(0,Math.round(104*p/limit));
    const low=p<=Number(lowThr),color=low?'#ff6969':'#4fd5dc';
    const stamp=r.readAt647?fmtDate(r.readAt647,true):(ar?'وقت القياس غير مسجّل':'Reading time unknown');
    return '<div class="air647"><svg viewBox="0 0 70 154" aria-hidden="true">'+
      '<path d="M28 24V10h14v14M42 15h12M54 9v12M24 7h22" stroke="#bccbda" stroke-width="5" fill="none"/>'+
      '<rect x="9" y="23" width="52" height="126" rx="20" stroke="#c3d5e6" stroke-width="3" fill="#132434"/>'+
      '<rect x="15" y="'+(138-level)+'" width="40" height="'+level+'" rx="7" fill="'+color+'"/>'+
      '<path d="M10 59h14M10 85h19M10 111h14" stroke="white" stroke-width="2"/></svg>'+
      '<div><bdi dir="ltr" style="color:'+color+'">'+esc(p)+' bar</bdi><small>'+esc(stamp)+'</small>'+
      '<small>'+(ar?'تدريج الرسم':'Scale')+' · 0–'+limit+' bar</small>'+
      (low?'<strong class="txt-crit">'+(ar?'عند حد التنبيه المضبوط أو دونه':'At or below configured threshold')+'</strong>':'')+
      '<small>'+(ar?'قراءة يدوية · لا يوجد اتصال بحساس':'Manual reading · No sensor link')+'</small></div></div>';
  }
  function labelDesk647(host){
    const L=(ar,en)=>isAr()?ar:en;
    const sets=A.scba.all().filter(r=>r.category==='scba');
    host.innerHTML='<section class="card label647"><h2>'+L('ملصق جهاز التنفّس','Breathing apparatus label')+'</h2>'+
      '<label>'+L('اختر الجهاز المسجّل','Select registered set')+'<select id="set647" class="scba-input"></select></label>'+
      '<div id="preview647"></div><div class="row wrap"><button class="btn pri" id="svg647">SVG ↓</button><button class="btn" id="png647">PNG ↓</button>'+
      '<button class="btn" id="print647">'+L('طباعة / PDF','Print / PDF')+'</button></div>'+
      '<p>'+L('الرمز يحمل رقم الجهاز فقط. اختبر المسح بعد الطباعة واتبع تعليمات المصنّع لتركيب الملصق دون حجب علامات السلامة.','Set ID only. Test the printed code. Follow the manufacturer’s placement instructions and keep safety markings visible.')+'</p>'+
      '<a class="btn" href="#/ba?registry">'+L('سجل الأجهزة','Set registry')+'</a></section>';
    const select=host.querySelector('#set647'),preview=host.querySelector('#preview647');
    sets.forEach(r=>select.add(new Option([r.eqId,r.name,r.serial64].filter(Boolean).join(' · '),r.id)));
    select.value=sets.some(r=>r.id===A.S.label647)?A.S.label647:sets[0]?.id||'';
    select.onchange=()=>{
      A.S.label647=select.value;
      const set=sets.find(r=>r.id===select.value),id=String(set?.eqId||'').trim();
      const valid=/^[A-Za-z0-9][A-Za-z0-9._/-]{0,39}$/.test(id)&&sets.filter(r=>String(r.eqId).trim().toUpperCase()===id.toUpperCase()).length===1;
      host.querySelectorAll('.label647 button').forEach(b=>b.disabled=!valid);
      if(!valid){
        preview.textContent=sets.length?L('يلزم رقم جهاز فريد بحروف لاتينية وأرقام أو . _ / -','Use a unique set ID with letters, numbers or . _ / -'):L('لا توجد أجهزة مسجّلة. اطلب تسجيل الجهاز من مسؤول المعدات.','No sets registered. Ask equipment staff to register a set.');
        return
      }
      const width=((id.length+3)*11+22)*4,height=264;
      const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><rect width="100%" height="100%" fill="white"/><g transform="translate(0 20)">'+makeLinearBarcodeSvg(id,width,158)+'</g><text x="50%" y="234" text-anchor="middle" font-family="monospace" font-size="36" font-weight="bold" fill="black">'+esc(id)+'</text></svg>';
      preview.innerHTML=svg;
      const file='SCBA-'+id.replace(/[^a-z0-9_-]/ig,'_');
      $('#svg647').onclick=()=>download(file+'.svg',svg,'image/svg+xml');
      $('#print647').onclick=()=>printHtml('<!doctype html><html><head><style>svg{max-width:100%;height:auto}</style></head><body>'+svg+'</body></html>',file);
      $('#png647').onclick=async()=>{
        const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
        try{
          const img=new Image();img.src=url;await img.decode();
          const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
          canvas.getContext('2d').drawImage(img,0,0);
          canvas.toBlob(b=>b?download(file+'.png',b,'image/png'):toast(t('print_fail'),'bad'))
        }catch{toast(t('print_fail'),'bad')}finally{URL.revokeObjectURL(url)}
      }
    };
    select.onchange()
  }
  const BA_MAP_PLACES = [
    { id: 'LNG Tank TK-1 (Grid G2)', en: 'LNG Tank TK-1 (Grid G2)', ar: 'خزان الغاز المسال TK-1 (مربع G2)', x: 664, y: 130, grid: 'G2' },
    { id: 'LNG Tank TK-2 (Grid G3)', en: 'LNG Tank TK-2 (Grid G3)', ar: 'خزان الغاز المسال TK-2 (مربع G3)', x: 664, y: 240, grid: 'G3' },
    { id: 'LNG Tank TK-3 (Grid G4)', en: 'LNG Tank TK-3 (Grid G4)', ar: 'خزان الغاز المسال TK-3 (مربع G4)', x: 664, y: 350, grid: 'G4' },
    { id: 'LNG Tank TK-4 (Grid G6)', en: 'LNG Tank TK-4 (Grid G6)', ar: 'خزان الغاز المسال TK-4 (مربع G6)', x: 664, y: 460, grid: 'G6' },
    { id: 'Process Train 1 (Grid D2)', en: 'Process Train 1 (Grid D2)', ar: 'خط الإنتاج الأول Train 1 (مربع D2)', x: 350, y: 118, grid: 'D2' },
    { id: 'Process Train 2 (Grid D3)', en: 'Process Train 2 (Grid D3)', ar: 'خط الإنتاج الثاني Train 2 (مربع D3)', x: 350, y: 208, grid: 'D3' },
    { id: 'Process Train 3 (Grid D4)', en: 'Process Train 3 (Grid D4)', ar: 'خط الإنتاج الثالث Train 3 (مربع D4)', x: 350, y: 298, grid: 'D4' },
    { id: 'Process Train 4 (Grid D5)', en: 'Process Train 4 (Grid D5)', ar: 'خط الإنتاج الرابع Train 4 (مربع D5)', x: 350, y: 388, grid: 'D5' },
    { id: 'Process Train 5 (Grid D6)', en: 'Process Train 5 (Grid D6)', ar: 'خط الإنتاج الخامس Train 5 (مربع D6)', x: 350, y: 478, grid: 'D6' },
    { id: 'Slug Catchers (Grid I2)', en: 'Slug Catchers (Grid I2)', ar: 'مصائد السوائل Slug Catchers (مربع I2)', x: 770, y: 156, grid: 'I2' },
    { id: 'CO2 Plant (Grid I3)', en: 'CO2 Plant (Grid I3)', ar: 'وحدة ثاني أكسيد الكربون CO2 (مربع I3)', x: 770, y: 220, grid: 'I3' },
    { id: 'Flare Area 1-3 (Grid I4)', en: 'Flare Area 1-3 (Grid I4)', ar: 'منطقة المشاعل Flare 1-3 (مربع I4)', x: 770, y: 350, grid: 'I4' },
    { id: 'KO Drum (Grid I5)', en: 'KO Drum (Grid I5)', ar: 'وعاء الفصل KO Drum (مربع I5)', x: 770, y: 432, grid: 'I5' },
    { id: 'Marine LNG Jetty (Grid I8)', en: 'Marine LNG Jetty (Grid I8)', ar: 'الرصيف البحري للغاز المسال (مربع I8)', x: 797, y: 626, grid: 'I8' },
    { id: 'Control Building XK-90 (Grid D8)', en: 'Control Building XK-90 (Grid D8)', ar: 'مبنى التحكم الرئيسي XK-90 (مربع D8)', x: 368, y: 626, grid: 'D8' },
    { id: 'Emergency Control Room ECR (Grid J2)', en: 'Emergency Control Room ECR (Grid J2)', ar: 'غرفة تحكم الطوارئ ECR (مربع J2)', x: 857, y: 128, grid: 'J2' },
    { id: 'Fire Station (Grid F8)', en: 'Fire Station (Grid F8)', ar: 'مركز الإطفاء Fire Station (مربع F8)', x: 579, y: 626, grid: 'F8' },
    { id: 'Substation SS-11 (Grid B2)', en: 'Substation SS-11 (Grid B2)', ar: 'محطة الكهرباء الفرعية SS-11 (مربع B2)', x: 130, y: 100, grid: 'B2' }
  ];
  A.BA_MAP_PLACES = BA_MAP_PLACES;
  function baPlaceOptionsHtml(curVal) {
    const ar = isAr();
    const cur = String(curVal || '').trim();
    const matched = BA_MAP_PLACES.some((p) => p.id === cur);
    return (cur && !matched ? '<option value="' + esc(cur) + '" selected>📍 ' + esc(cur) + '</option>' : '') +
      BA_MAP_PLACES.map((p) => '<option value="' + esc(p.id) + '"' + (p.id === cur ? ' selected' : '') + '>📍 ' + esc(ar ? p.ar : p.en) + '</option>').join('');
  }
  /* ISO/IEC 15417 Code-128B Pattern Table (Values 0..106) for authentic industrial 1D laser/CCD scanning */
  const CODE128_PATTERNS = [
    '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
    '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
    '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
    '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
    '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
    '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
    '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
    '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
    '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
    '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
    '114131','311141','411131','211412','211214','211232','2331112'
  ];
  function makeLinearBarcodeSvg(codeStr, width, height) {
    const clean = String(codeStr || 'BA-01|G3|300').replace(/[^\x20-\x7E]/g, '');
    const codes = [104]; // Start Code B
    let checksum = 104;
    for (let i = 0; i < clean.length; i++) {
      const val = Math.max(0, Math.min(94, clean.charCodeAt(i) - 32));
      codes.push(val);
      checksum += val * (i + 1);
    }
    const mod103 = checksum % 103;
    codes.push(mod103);
    codes.push(106); // Stop Code

    const bars = [];
    codes.forEach((c) => {
      const pat = CODE128_PATTERNS[c] || CODE128_PATTERNS[0];
      for (let i = 0; i < pat.length; i++) bars.push(Number(pat[i]) || 1);
    });
    const quietModules = 10;
    const totalUnits = bars.reduce((a, b) => a + b, 0) + quietModules * 2;
    const uW = width / totalUnits;
    let x = quietModules * uW, rects = '';
    for (let i = 0; i < bars.length; i++) {
      const w = bars[i] * uW;
      const isGuard = (i < 6 || i >= bars.length - 7);
      const h = isGuard ? height + 3 : height;
      if (i % 2 === 0) rects += '<rect x="' + x.toFixed(2) + '" y="0" width="' + w.toFixed(2) + '" height="' + h + '" fill="#07101d"/>';
      x += w;
    }
    return rects;
  }
  function generateBaLocationBadgeSvg(item) {
    const place = BA_MAP_PLACES.find((p) => p.id === item.location) || BA_MAP_PLACES[1];
    const setId = esc(item.setId || 'BA-01');
    const wearer = esc(item.wearer || 'Firefighter');
    const pNum = Number(item.pressure);
    const pressure = esc(pNum);
    const lowThr = Number(A.prefs && A.prefs.baLow) || 55;
    const team = esc(item.team || 'Alpha-1');
    const locStr = esc(item.location || place.id);
    const shiftInfo = A.computeShiftAt ? A.computeShiftAt(Date.now()) : { activeShift: 'BRAVO', hoursStr: '06:00–18:00' };
    const shiftName = esc(item.shiftName || shiftInfo.activeShift || 'BRAVO');
    const linCode = (item.setId || 'BA-01') + '|' + place.grid + '|' + pNum + 'BAR|' + shiftName;
    const serialTag = 'KS-SCBA-' + (item.setId || 'BA01').replace(/[^A-Z0-9]/gi, '') + '-' + place.grid;
    const qrPayload = JSON.stringify({
      v: 'FRMCC-V6',
      tag: serialTag,
      setId: item.setId || 'BA-01',
      wearer: item.wearer || 'Firefighter',
      pressure: pNum,
      team: item.team || 'Alpha-1',
      shift: item.shiftName || shiftInfo.activeShift,
      location: item.location || place.id,
      grid: place.grid,
      x: place.x,
      y: place.y
    });
    const qrSvgRaw = makeQrSvg(qrPayload);
    const statusCol = pNum <= lowThr ? '#ef4444' : pNum <= 150 ? '#f59e0b' : '#4ade80';
    return '<svg xmlns="http://www.w3.org/2000/svg" dir="ltr" style="direction:ltr" viewBox="0 0 640 400" width="100%" height="100%">' +
      '<defs>' +
        '<linearGradient id="baHdrGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ea580c"/><stop offset="100%" stop-color="#c2410c"/></linearGradient>' +
        '<linearGradient id="baBgGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0d1829"/><stop offset="100%" stop-color="#07101d"/></linearGradient>' +
      '</defs>' +
      '<rect width="640" height="400" rx="16" fill="#050b14"/>' +
      '<rect x="8" y="8" width="624" height="384" rx="13" fill="url(#baBgGrad)" stroke="#3898ec" stroke-width="2.5"/>' +
      '<path d="M10 22c0-7 5-12 12-12h596c7 0 12 5 12 12v48H10z" fill="url(#baHdrGrad)"/>' +
      '<text x="26" y="39" fill="#fff" font-family="Segoe UI,sans-serif" font-weight="800" font-size="13.5">KHOR SAMAR LNG — ISO CODE-128B &amp; 2D QR SCBA TELEMETRY PASS (NFPA 1561 / 1852)</text>' +
      '<text x="26" y="58" fill="#fed7aa" font-family="monospace" font-weight="700" font-size="10.5">TAG ID: ' + esc(serialTag) + '  ·  SHIFT: ' + shiftName + '  ·  CAD SECTOR: GRID ' + esc(place.grid + ' (' + place.x + ',' + place.y + ')') + '</text>' +
      '<rect x="518" y="22" width="96" height="26" rx="6" fill="#07101d" stroke="#fed7aa" stroke-width="1.2"/>' +
      '<text x="566" y="39" fill="#38bdf8" font-family="monospace" font-weight="800" font-size="11" text-anchor="middle">🛡️ ' + shiftName + '</text>' +
      '<g transform="translate(26,82)">' +
        '<rect x="0" y="0" width="116" height="34" rx="7" fill="#13233a" stroke="#38bdf8" stroke-width="1.6"/>' +
        '<text x="58" y="22" fill="#38bdf8" font-family="monospace" font-size="15.5" font-weight="800" text-anchor="middle">' + setId + '</text>' +
        '<rect x="126" y="0" width="268" height="34" rx="7" fill="#0b1729" stroke="' + statusCol + '" stroke-width="1.5"/>' +
        '<text x="138" y="22" fill="' + statusCol + '" font-family="Segoe UI,sans-serif" font-size="12.2" font-weight="800">● ' + pressure + ' BAR  ·  RECORDED</text>' +
        '<text x="0" y="62" fill="#fff" font-family="Segoe UI,sans-serif" font-size="20.5" font-weight="800">' + wearer + '</text>' +
        '<text x="0" y="88" fill="#94a3b8" font-family="Segoe UI,sans-serif" font-size="10" font-weight="700">ASSIGNED FACILITY MAP SECTOR &amp; TELEMETRY PIN</text>' +
        '<rect x="0" y="96" width="394" height="36" rx="7" fill="#0b1729" stroke="#f97316" stroke-width="1.8"/>' +
        '<text x="12" y="119" fill="#fdba74" font-family="Segoe UI,sans-serif" font-size="12.8" font-weight="800">📍 ' + locStr + '</text>' +
        '<text x="0" y="152" fill="#94a3b8" font-family="Segoe UI,sans-serif" font-size="10.8" font-weight="700">CREW: <tspan fill="#e2e8f0">🚒 ' + team + '</tspan>   ·   COORDS: <tspan fill="#38bdf8">GRID ' + esc(place.grid) + ' (X:' + place.x + ' Y:' + place.y + ')</tspan></text>' +
        '<rect x="0" y="166" width="394" height="82" rx="8" fill="#ffffff" stroke="#38bdf8" stroke-width="1.8"/>' +
        '<text x="197" y="179" fill="#475569" font-family="monospace" font-size="8.5" font-weight="700" text-anchor="middle">ISO/IEC 15417 CODE-128B · MOD-103 CHECKSUM VERIFIED</text>' +
        '<g transform="translate(14,184)">' + makeLinearBarcodeSvg(linCode, 366, 40) + '</g>' +
        '<text x="197" y="241" fill="#0f172a" font-family="monospace" font-size="10.2" font-weight="800" letter-spacing="1" text-anchor="middle">' + esc(linCode) + '</text>' +
      '</g>' +
      '<g transform="translate(448,86)">' +
        '<rect x="-10" y="-6" width="154" height="154" rx="11" fill="#fff" stroke="#3898ec" stroke-width="2.2"/>' +
        '<g transform="translate(3,7) scale(1.24)">' + qrSvgRaw.replace('<svg ', '<svg width="112" height="112" ') + '</g>' +
        '<rect x="-10" y="156" width="154" height="28" rx="6" fill="#0b1729" stroke="#38bdf8" stroke-width="1.4"/>' +
        '<text x="67" y="174" fill="#38bdf8" font-family="monospace" font-size="10.5" font-weight="800" text-anchor="middle">GRID ' + esc(place.grid) + ' · ' + setId + '</text>' +
        '<rect x="-10" y="192" width="154" height="50" rx="6" fill="#0b1729" stroke="#1e3a5f" stroke-width="1.2"/>' +
        '<text x="67" y="210" fill="#94a3b8" font-family="Segoe UI,sans-serif" font-size="9.5" font-weight="700" text-anchor="middle">2D QR + 1D LASER READY</text>' +
        '<text x="67" y="226" fill="#4ade80" font-family="monospace" font-size="10" font-weight="800" text-anchor="middle">✓ AUTO-MAP SYNC</text>' +
      '</g>' +
      '<text x="26" y="378" fill="#64748b" font-family="monospace" font-size="9.5">SCAN WITH 1D LASER, 2D IMAGER, OR TABLET CAMERA TO CHECK-IN / RELOCATE WEARER ON TACTICAL CAD MAP</text>' +
    '</svg>';
  }

  /* Print a Master Multi-Badge A4/Letter Sheet with all active BA tags + 12 Key Facility Sector Barcodes */
  function printBaMasterBarcodeSheet(rows) {
    const sampleItems=rows.filter(x=>!x.r.actualExit).map(x=>x.r);
    if(!sampleItems.length)return toast(isAr()?'لا توجد سجلات دخول مفتوحة':'No open entries','info');

    const badgesHtml = sampleItems.map((it) => '<div class="bcard">' + generateBaLocationBadgeSvg(it) + '</div>').join('');
    const sectorCardsHtml = BA_MAP_PLACES.slice(0, 12).map((pl, idx) => {
      const code='GRID-'+pl.grid;
      return '<div class="scard">' +
        '<div class="shdr"><b>📍 ' + esc(pl.en) + '</b><span>GRID ' + esc(pl.grid) + '</span></div>' +
        '<svg viewBox="0 0 280 48" width="100%" height="44"><g transform="translate(6,4)">' + makeLinearBarcodeSvg(code, 268, 36) + '</g></svg>' +
        '<div class="scode">' + esc(code) + '</div>' +
      '</div>';
    }).join('');

    const html = '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(t('ba_sheet_title')) + '</title>' +
      '<style>' +
        'body{font-family:"Segoe UI",Tahoma,sans-serif;margin:10mm;color:#0f172a;background:#fff}' +
        'h1{font-size:17px;margin:0 0 2px;color:#0f172a}p{margin:0 0 10px;font-size:11.5px;color:#475569}' +
        '.hdr{border-bottom:3px solid #ea580c;padding-bottom:8px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center}' +
        '.bgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px}' +
        '.bcard{border:1px solid #94a3b8;border-radius:10px;overflow:hidden;page-break-inside:avoid}' +
        'h2{font-size:14px;margin:12px 0 8px;border-bottom:2px solid #0284c7;padding-bottom:4px}' +
        '.sgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}' +
        '.scard{border:1.5px solid #cbd5e1;border-radius:8px;padding:6px 8px;background:#f8fafc;page-break-inside:avoid}' +
        '.shdr{display:flex;justify-content:space-between;font-size:10.5px;margin-bottom:4px}.shdr span{background:#0284c7;color:#fff;padding:1px 6px;border-radius:4px;font-weight:700}' +
        '.scode{font-family:monospace;font-size:9.5px;font-weight:800;text-align:center;color:#0f172a;margin-top:2px}' +
      '</style></head><body>' +
      '<div class="hdr"><div><h1>' + esc(t('ba_sheet_title')) + '</h1><p>ISO/IEC 15417 Code-128B 1D Linear &amp; ISO 18004 2D QR Accountability Sheet — Khor Samar LNG Terminal</p></div><div style="text-align:right;font-size:11px"><b>Generated:</b> ' + esc(A.fmtDate(Date.now(), true)) + '</div></div>' +
      '<div class="bgrid">' + badgesHtml + '</div>' +
      '<h2>📍 Rapid Facility Sector Check-In Barcodes (Scan Sector to Assign/Relocate Active BA Team)</h2>' +
      '<div class="sgrid">' + sectorCardsHtml + '</div>' +
      '</body></html>';
    printHtml(html, t('ba_sheet_title'));
  }

  /* Optical Camera / Quick-Preset Scanner Modal HUD */
  function openBaCameraScannerModal(onScanDecode) {
    let streamRef = null;
    let detectTimer = null;
    const stopCam = () => {
      if (detectTimer) { clearInterval(detectTimer); detectTimer = null; }
      if (streamRef) { try { streamRef.getTracks().forEach((tr) => tr.stop()); } catch (e) {} streamRef = null; }
    };
    const presets = [
      { code: 'BA-01 | GRID-G3 | 300BAR | Capt. Tariq Al-Dosari', label: '🫁 BA-01 · Capt. Tariq Al-Dosari → LNG Tank TK-2 (Grid G3 · 300 bar)' },
      { code: 'BA-02 | GRID-D2 | 285BAR | FF. Fahad Al-Harbi', label: '🫁 BA-02 · FF. Fahad Al-Harbi → Process Train 1 (Grid D2 · 285 bar)' },
      { code: 'BA-03 | GRID-I8 | 290BAR | Sgt. Omar Al-Zahrani', label: '🫁 BA-03 · Sgt. Omar Al-Zahrani → Marine LNG Jetty (Grid I8 · 290 bar)' },
      { code: 'BA-04 | GRID-I2 | 275BAR | WO. Salem Al-Qahtani', label: '🫁 BA-04 · WO. Salem Al-Qahtani → Slug Catchers (Grid I2 · 275 bar)' },
      { code: 'BA-05 | GRID-I4 | 295BAR | FF. Nasser Al-Otaibi', label: '🫁 BA-05 · FF. Nasser Al-Otaibi → Flare Area 1-3 (Grid I4 · 295 bar)' },
      { code: 'BA-06 | GRID-B2 | 280BAR | Eng. Yasser Al-Ghamdi', label: '🫁 BA-06 · Eng. Yasser Al-Ghamdi → Substation SS-11 (Grid B2 · 280 bar)' }
    ];
    const m = modal(
      '<div class="row between wrap"><div><h3>' + esc(t('ba_cam_modal_title')) + '</h3><p class="muted sm">' + esc(t('ba_cam_modal_sub')) + '</p></div><button type="button" class="btn sm" data-x="c">✕</button></div>' +
      '<div style="position:relative;background:#040a14;border:2px solid var(--blue);border-radius:12px;height:230px;margin:10px 0;overflow:hidden;display:grid;place-items:center">' +
        '<video id="baCamVideo" autoplay playsinline muted style="width:100%;height:100%;object-fit:cover;opacity:0.75"></video>' +
        '<div style="position:absolute;inset:24px 18%;border:2px dashed #38bdf8;border-radius:10px;pointer-events:none;box-shadow:0 0 0 999px rgba(4,10,20,0.45)">' +
          '<div style="position:absolute;left:6%;right:6%;top:50%;height:2px;background:#ef4444;box-shadow:0 0 10px #ef4444"></div>' +
        '</div>' +
        '<div id="baCamStatusTxt" style="position:absolute;bottom:8px;left:12px;right:12px;text-align:center;font-family:monospace;font-size:11.5px;color:#38bdf8;background:rgba(7,16,29,0.85);padding:4px 8px;border-radius:6px">OPTICAL RETICLE ACTIVE — READY FOR CODE-128B / QR TRANSPONDER</div>' +
      '</div>' +
      '<div style="margin-top:8px"><b style="font-size:12.5px;color:var(--accent)">' + esc(t('ba_quick_presets_lbl')) + '</b>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:8px;margin-top:6px">' +
          presets.map((p) => '<button type="button" class="btn sm" data-camscan="' + esc(p.code) + '" style="text-align:start;justify-content:flex-start;padding:8px 10px">' + esc(p.label) + '</button>').join('') +
        '</div>' +
      '</div>' +
      '<div class="mact"><button type="button" class="btn" data-x="c">' + esc(t('close')) + '</button></div>',
      'wide'
    );
    m.onclick = (e) => {
      if (e.target.closest('[data-x=c]')) { stopCam(); closeModal(); return; }
      const b = e.target.closest('[data-camscan]');
      if (b) {
        const code = b.dataset.camscan;
        stopCam();
        closeModal();
        onScanDecode(code);
      }
    };
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then((str) => {
        streamRef = str;
        const v = $('#baCamVideo');
        if (v) v.srcObject = str;
        if ('BarcodeDetector' in window) {
          try {
            const det = new window.BarcodeDetector({ formats: ['code_128', 'code_39', 'qr_code'] });
            detectTimer = setInterval(async () => {
              if (!v || v.readyState < 2) return;
              try {
                const hits = await det.detect(v);
                if (hits && hits.length && hits[0].rawValue) {
                  const val = hits[0].rawValue;
                  stopCam();
                  closeModal();
                  onScanDecode(val);
                }
              } catch (e) {}
            }, 350);
          } catch (e) {}
        }
      }).catch(() => {
        const st = $('#baCamStatusTxt');
        if (st) st.textContent = 'USB / LASER / TRANSPONDER PRESET MODE ACTIVE (NO CAMERA DETECTED)';
      });
    }
  }

  function openBaLocationQrModal(r) {
    if (!r) return;
    if (!r.location) r.location = BA_MAP_PLACES[1].id;
    const svgCode = generateBaLocationBadgeSvg(r);
    const m = modal(
      '<div class="row between wrap"><div><h3>' + esc(t('ba_qr_modal_title')) + '</h3><p class="muted sm">' + esc(t('ba_qr_modal_sub')) + '</p></div><button type="button" class="btn sm" data-x="c">✕</button></div>' +
      '<div class="fl" style="margin:10px 0"><label><b>' + esc(t('ba_pick_place')) + '</b></label>' +
        '<select id="baBadgeLocSelect" style="min-height:38px;font-weight:700;border-color:var(--blue)">' + baPlaceOptionsHtml(r.location) + '</select>' +
      '</div>' +
      '<div id="baBadgeSvgHost" style="background:#07101d;padding:12px;border-radius:12px;border:1.5px solid var(--blue);margin:10px 0;display:grid;place-items:center"><div style="max-width:580px;width:100%">' + svgCode + '</div></div>' +
      '<div class="row wrap" style="justify-content:flex-end;gap:8px">' +
        '<button type="button" class="btn sm pri" id="baQrSeeMapBtn">' + esc(t('ba_see_map_btn')) + '</button>' +
        '<button type="button" class="btn sm" id="baQrPrintBtn">' + esc(t('ba_print_qr')) + '</button>' +
        '<button type="button" class="btn sm" id="baQrDlSvgBtn">' + esc(t('ba_dl_qr_svg')) + '</button>' +
        '<button type="button" class="btn sm" data-x="c">' + esc(t('close')) + '</button>' +
      '</div>',
      'wide'
    );
    m.onclick = (e) => { if (e.target.closest('[data-x=c]')) closeModal(); };
    const locSel = $('#baBadgeLocSelect');
    if (locSel) {
      locSel.onchange = async () => {
        r.location = locSel.value;
        await DB.put('ba', r, { force: true });
        await logAct('ba-location', r.setId + ' → ' + r.location);
        await load();
        const hostEl = $('#baBadgeSvgHost');
        if (hostEl) hostEl.innerHTML = '<div style="max-width:580px;width:100%">' + generateBaLocationBadgeSvg(r) + '</div>';
        if (route() === 'ba') render();
      };
    }
    const mapBtn = $('#baQrSeeMapBtn');
    if (mapBtn) mapBtn.onclick = () => { closeModal(); if (A.focusBaOnMap) A.focusBaOnMap(r.id); else go('map'); };
    const dlBtn = $('#baQrDlSvgBtn');
    if (dlBtn) dlBtn.onclick = () => download('BA-Location-Barcode-' + (r.setId || 'BA') + '.svg', generateBaLocationBadgeSvg(r), 'image/svg+xml;charset=utf-8');
    const prBtn = $('#baQrPrintBtn');
    if (prBtn) prBtn.onclick = () => {
      const bHtml = '<!doctype html><html><head><meta charset="utf-8"><title>BA Barcode ' + esc(r.setId) + '</title><style>body{margin:15mm;display:flex;justify-content:center;align-items:center;background:#fff;font-family:sans-serif}</style></head><body><div style="width:165mm;max-width:100%">' + generateBaLocationBadgeSvg(r) + '</div></body></html>';
      printHtml(bHtml, 'BA Barcode ' + (r.setId || 'SCBA'));
    };
  }
  A.openBaLocationQrModal = openBaLocationQrModal;

  function getBaScanLog() {
    if (!A.S.baScanLog) {
      try { A.S.baScanLog = JSON.parse(lsGet('station650.baScanLog', 'null')); } catch (e) {}
      if (!Array.isArray(A.S.baScanLog) || !A.S.baScanLog.length) {
        A.S.baScanLog=[];

      }
    }
    return A.S.baScanLog;
  }
  function pushBaScanLog(entry) {
    const list = getBaScanLog();
    list.unshift(entry);
    if (list.length > 20) list.length = 20;
    lsSet('station650.baScanLog', JSON.stringify(list));
  }

  function renderBaLocationConsoleHtml(rows) {
    const ar = isAr();
    const activeList=rows.filter(x=>x.inside).map(x=>x.r);
    const selId=activeList.some(x=>x.id===A.S.baConsoleId)?A.S.baConsoleId:'__new__';
    const curRec = activeList.find((x) => x.id === selId) || {
      id: '__new__',
      setId:'',wearer:'',pressure:'',team:'',location:''

    };
    const scanMode = A.S.baScanMode || 'in';
    const durMin = curRec.id==='__new__'?'':Math.max(0,Math.round((new Date(curRec.expectedExit)-new Date(curRec.entry))/60000));

    return '<div class="scba-stack">' +
      /* 2A. Barcode / QR Optical Scanner Studio */
      '<section class="card scba-card scba-scan-card">' +
        '<div class="scba-card-head">' +
          '<div><h3>' + esc(t('ba_console_title')) + '</h3><p class="muted sm">' + esc(t('ba_console_sub')) + '</p></div>' +
          '<button type="button" class="btn scba-btn scba-btn-pri" id="baConCamBtn">' + esc(t('ba_cam_scan_btn')) + '</button>' +
        '</div>' +
        '<div class="scba-scan-box">' +
          '<div class="fl"><label for="baConScanInput"><b>' + esc(t('ba_scan_input_lbl')) + '</b></label>' +
            '<input id="baConScanInput" class="scba-input mono" placeholder="' + esc(t('ba_scan_input_ph')) + '">' +
          '</div>' +
          '<div class="scba-btn-grid-2">' +
            '<button type="button" class="btn scba-btn ' + (scanMode === 'out' ? 'scba-btn-danger' : 'scba-btn-ok') + '" id="baConModeBtn">' + esc(t(scanMode === 'out' ? 'ba_scan_mode_out' : 'ba_scan_mode_in')) + '</button>' +
            '<button type="button" class="btn scba-btn scba-btn-pri" id="baConScanBtn">' + esc(t('ba_scan_btn')) + '</button>' +
          '</div>' +
      '<p class="muted sm">'+(ar?'المسح يعبّئ الحقول للمراجعة قبل تسجيل الدخول.':'Scans prefill the form. Review before saving.')+'</p>' +

        '</div>' +
        '<div class="scba-secondary-row">' +
          '<button type="button" class="btn scba-btn scba-btn-sec" id="baConSeeMapBtn">' + esc(t('ba_see_map_btn')) + '</button>' +
          '<button type="button" class="btn scba-btn scba-btn-sec" id="baConModalBtn">' + esc(t('ba_qr_loc_btn')) + '</button>' +
          '<button type="button" class="btn scba-btn scba-btn-sec" id="baConBatchPrintBtn">' + esc(t('ba_batch_print_btn')) + '</button>' +
        '</div>' +
      '</section>' +

      /* 2B. Structured Entry Form + Quick Pressure Presets + Primary Check-In CTA */
      '<section class="card scba-card">' +
        '<div class="scba-card-head">' +
          '<div><h3>' + esc(ar ? 'بيانات تسجيل الدخول الميداني' : 'Field Entry & Cylinder Check-In') + '</h3>' +
          '<p class="muted sm">' + esc(ar ? 'أدخل رقم الجهاز، الضغط، المدة، والموقع ثم أكد الدخول بلمسة واحدة' : 'Configure set ID, bar pressure, duration, and sector location') + '</p></div>' +
          (can('ba') ? '<button type="button" class="btn scba-btn scba-btn-sec" data-act="baform">' + ico('plus') + esc(ar ? 'نموذج كامل' : 'Full Form') + '</button>' : '') +
        '</div>' +

        '<div class="scba-form-grid">' +
          '<div class="fl scba-span-2"><label for="baConPickWearer">' + esc(t('ba_pick_wearer')) + '</label>' +
            '<select id="baConPickWearer" class="scba-input" style="font-weight:700">' +
              activeList.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === selId ? ' selected' : '') + '>' + esc(x.setId + ' — ' + x.wearer + ' (' + (x.location || 'No Loc') + ')') + '</option>').join('') +
              '<option value="__new__"' + (selId === '__new__' ? ' selected' : '') + '>' + esc(t('ba_new_entry_opt')) + '</option>' +
            '</select></div>' +
          '<div class="fl scba-span-2"><label for="baConLoc"><b style="color:var(--accent)">' + esc(t('ba_pick_place')) + '</b></label>' +
            '<select id="baConLoc" class="scba-input" style="font-weight:700;border-color:var(--accent)"><option value="">—</option>' + baPlaceOptionsHtml(curRec.location) + '</select></div>' +
          '<div class="fl"><label for="baConSet">' + esc(t('ba_set')) + '</label><input list="sets65" id="baConSet" class="scba-input" value="' + esc(curRec.setId) + '"></div>' +
      A.scba.pickers(curRec.cylinderId) +
          '<div class="fl"><label for="baConBar">' + esc(t('ba_pressure')) + ' (bar)</label><input id="baConBar" class="scba-input mono" type="number" inputmode="numeric" min="0" max="350" value="' + esc(curRec.pressure) + '"></div>' +
          '<div class="fl"><label for="baConDur">' + esc(ar ? 'المدة لموعد الخروج حسب الإجراء (دقيقة)' : 'Planned exit interval per SOP (min)') + '</label><input id="baConDur" '+(selId==='__new__'?'':'readonly')+' class="scba-input mono" type="number" inputmode="numeric" min="5" max="120" value="' + esc(durMin) + '"></div>' +
          '<div class="fl"><label for="baConTeam">' + esc(t('f_team')) + '</label><input id="baConTeam" class="scba-input" value="' + esc(curRec.team || '') + '"></div>' +
          '<div class="fl scba-span-2"><label for="baConWearer">' + esc(t('ba_wearer')) + '</label><input id="baConWearer" '+(selId==='__new__'?'':'readonly')+' class="scba-input" value="' + esc(curRec.wearer) + '"></div>' +
        '</div>' +
        '<details class="scba-accordion" style="margin-top:12px">' +
          '<summary>' + esc(ar ? 'معاينة بطاقة الباركود الذكية (Code-128B & QR)' : 'Smart Barcode Pass Preview (Code-128B & QR)') + '</summary>' +
          '<div class="scba-acc-body">' +
            '<div id="baConBadgePreview" class="scba-badge-wrap">' + (curRec.setId?generateBaLocationBadgeSvg(curRec):'') + '</div>' +
          '</div>' +
        '</details>' +
        '<div class="scba-primary-cta-wrap">' +
          '<button type="button" class="btn scba-btn scba-btn-pri scba-btn-cta" id="baConSaveBtn">' + esc(selId==='__new__'?t('ba_checkin_loc_btn'):(ar?'تحديث السجل':'Update record')) + '</button>' +
        '</div>' +
      '</section>' +
    '</div>';
  }
  A.views.ba = async (host) => {
    const ar = isAr();
    const rows = baRows(), P = A.prefs, w = can('ba');
    const activeRows = rows.filter((x) => x.inside);
    const exitedRows = rows.filter((x) => !x.inside);
    const anyAlarm = activeRows.some((x) => x.warn.length);
    // Prioritize recorded distress and warnings without changing operational thresholds.
    const priorityRows = activeRows.slice().sort((a,b) =>
      Number(Boolean(b.r.mayday))-Number(Boolean(a.r.mayday)) ||
      Number(Boolean(b.warn.length))-Number(Boolean(a.warn.length)));
    const distressCount = activeRows.filter(x => x.r.mayday).length;
    const warningCount = activeRows.filter(x => x.warn.length).length;
    if (anyAlarm) playWhistleAlarm();

    const curTab = !w && A.S.sub_ba==="scan" ? "live" : ['live', 'registry', 'scan', 'settings', ...(w?['labels']:[])].includes(A.S.sub_ba) ? A.S.sub_ba : 'live';

    // Each active entry keeps its own deadline across reloads and shift changes.
    // New arrivals cannot extend the deadline of a team already inside.
    let confirmed = {};
    try { confirmed = JSON.parse(localStorage.getItem('station650.par.confirmed') || '{}') || {}; } catch {}
    const nowPar = Date.now();
    A.S.parLastCheckedAt = activeRows.reduce((earliest,{r}) => {
      const mark = confirmed[r.id];
      const entered = Date.parse(r.entry);
      const checked = mark?.entry === r.entry && Number.isFinite(mark.at) && mark.at <= nowPar;
      return Math.min(earliest, checked ? mark.at : (Number.isFinite(entered) ? entered : 1));
    }, nowPar);
    const parIntervalMin = Number(P.parInterval) || 15;
    const parElapsedSec = Math.floor((Date.now() - A.S.parLastCheckedAt) / 1000);
    const parRemainSec = Math.max(0, parIntervalMin * 60 - parElapsedSec);
    const parOverdue = parRemainSec === 0 && activeRows.length > 0;
    const parClockStr = pad(Math.floor(parRemainSec / 60)) + ':' + pad(parRemainSec % 60);

    const fmtRemainTime = (r) => {
      if (!r.expectedExit) return '—';
      const diffMin = Math.round((new Date(r.expectedExit).getTime() - Date.now()) / 60000);
      if (diffMin < 0) return (ar ? 'متأخر ' : 'Overdue ') + Math.abs(diffMin) + (ar ? ' د' : 'm');
      return diffMin + (ar ? ' دقيقة متبقية' : ' min left');
    };

    const renderWearerCard = ({ r, inside, warn, effP }) => {
      const isCrit = r.mayday || warn.length > 0;
      const isWarn = !isCrit && isFinite(effP) && effP <= Number(P.baLow || 60) + 45;
      const cardTone = !inside ? 'scba-tone-mute' : isCrit ? 'scba-tone-crit' : isWarn ? 'scba-tone-warn' : 'scba-tone-ok';
      return '<article class="scba-wearer-card ' + cardTone + (inside && r.mayday ? ' is-mayday' : '') + '">' +
        '<div class="scba-w-head">' +
          '<div class="scba-w-id">' +
            '<span class="scba-set-pill">' + esc(r.setId) + '</span>' +
            '<div><b>' + esc(r.wearer) + '</b>' + demoTag(r) +
            '<small>'+esc(t('ba_cylinder65'))+' · '+esc(r.cylinderCode||'—')+'</small>'+
              '<small class="muted">' + esc(r.team || '—') + (r.safety ? ' · ECO: ' + esc(r.safety) : '') + '</small>' +
            '</div>' +
          '</div>' +
          '<div class="scba-w-badges">' +
            badge('baStatus', inside ? 'inside' : 'exited') +
            warn.map((x) => '<span class="bd bd-crit">▲ ' + esc(t('ba_w_' + x)) + '</span>').join('') +
          '</div>' +
        '</div>' +
        '<div class="scba-w-gauge"><small class="source634">'+(ar?'آخر ضغط مسجّل':'Last recorded pressure')+'</small>'+cylGaugeHtml(r,P.baLow)+
        (inside&&w?'<button class="btn" data-reading647="'+esc(r.id)+'">'+(ar?'تحديث الضغط':'Update pressure')+'</button>':'')+'</div>'+
        '<div class="scba-w-meta">' +
          '<div><span>' + esc(t('ba_entry')) + '</span><b class="mono">' + esc(fmtDate(r.entry, true)) + '</b></div>' +
          '<div><span>' + esc(inside ? (ar ? 'الوقت لموعد الخروج · ليس مدة الهواء' : 'To planned exit · not air time') : t('ba_act')) + '</span><b class="mono' + (warn.includes('overdue') ? ' txt-crit' : '') + '">' + (inside?'<bdi dir="ltr" data-exit647="'+esc(r.expectedExit||'')+'">'+esc(fmtRemainTime(r))+'</bdi>':esc(fmtDate(r.actualExit,true))) + '</b></div>' +
        '</div>' +
        '<div class="fl scba-w-loc">' +
          '<label>' + esc(t('ba_loc')) + '</label>' +
          '<select '+(w&&inside?'':'disabled ')+'class="scba-input" data-baloc="' + esc(r.id) + '">' + (r.location?'':'<option value="">-</option>') + baPlaceOptionsHtml(r.location) + '</select>' +
        '</div>' +
        '<div class="scba-w-actions">' +
          (w && inside ? '<button type="button" class="btn scba-btn scba-btn-danger scba-act-exit" data-act="baexit" data-id="' + esc(r.id) + '">' + esc(t('ba_record_exit')) + '</button>' : '') +
          '<button type="button" class="btn scba-btn scba-btn-sec" data-act="bamap" data-id="' + esc(r.id) + '">' + ico('map') + esc(ar ? 'الخريطة' : 'Map') + '</button>' +
          '<button type="button" class="btn scba-btn scba-btn-sec" data-act="babadge" data-id="' + esc(r.id) + '">1D/2D</button>' +
          (w && inside ? (r.mayday
            ? '<button type="button" class="btn scba-btn scba-btn-ok" data-act="baclearmayday" data-id="' + esc(r.id) + '">' + esc(t('ba_mayday_clear')) + '</button>'
            : '<button type="button" class="btn scba-btn scba-btn-danger" data-act="bamayday" data-id="' + esc(r.id) + '">' + esc(t('ba_mayday_btn')) + '</button>') : '') +
          (w && inside && (warn.length||r.recall647) ? '<button type="button" class="btn scba-btn scba-btn-danger" data-act="baevac" data-id="' + esc(r.id) + '">' + esc(r.recall647?(ar?'الاستدعاء مسجّل · بانتظار الخروج':'Recall logged · awaiting exit'):(ar?'تسجيل استدعاء':'Log recall')) + '</button>' : '') +
          (canDelete('ba') ? '<button type="button" class="btn scba-btn scba-btn-sec scba-btn-del" data-act="del" data-k="ba" data-id="' + esc(r.id) + '" aria-label="' + esc(t('delete')) + '">' + ico('trash') + '</button>' : '') +
        '</div>' +
      '</article>';
    };

    const scanLogs = getBaScanLog();

    /* Tab 1: Live Monitor */
    const maydays634=priorityRows.filter(x=>x.r.mayday);
    const filters634=[
      [ar?'بالداخل':'Inside',activeRows.length],
      ['MAYDAY',distressCount],
      [ar?'أفراد لديهم تنبيهات':'With alerts',warningCount],
      [ar?'سجلات الخروج':'Recorded exits',exitedRows.length]
    ];
    const query634=ar?'الاسم أو الفريق أو الجهاز أو الموقع':'Name, team, set or location';
    const summary634='<section class="summary634"><div class="filters634">'+filters634.map(([label,count],k)=>
      '<button type="button" data-view634="'+k+'" class="'+(count&&k===1?'distress634':count&&k===2?'warn634':'')+'"><b>'+count+'</b>'+label+'</button>').join('')+
      '</div><div class="find634"><input type="search" autocomplete="off" placeholder="'+esc(query634)+'" aria-label="'+esc(query634)+'">'+
      '<button type="button" class="btn sm">'+(ar?'عرض الكل':'Reset')+'</button><output aria-live="polite"></output></div>'+
      '<small>'+esc(ar?'سجلات محلية وليست قراءات مباشرة. تشمل التنبيهات نداءات MAYDAY.':'Local records, not telemetry. Alerts include MAYDAY.')+'</small></section>';
    function bind634(){
      const root=host.querySelector('.summary634');
      const input=root.querySelector('input'),buttons=root.querySelectorAll('[data-view634]');
      const cards=[...host.querySelectorAll('.roster634 article')];
      const entries=priorityRows.concat(exitedRows);
      const values=entries.map(({r})=>[r.wearer,r.team,r.setId,r.location,r.cylinderCode,r.safety].join(' ').toLowerCase());
      const state=A.S.baFilter634??={mode:0,q:''};
      function apply(){
        const q=input.value.trim().toLowerCase();state.q=input.value;
        let n=0;
        buttons.forEach((button,k)=>button.setAttribute('aria-pressed',String(state.mode===k)));
        entries.forEach(({r,inside,warn},k)=>{
          const ok=[inside,inside&&r.mayday,inside&&warn.length,!inside][state.mode]&&values[k].includes(q);
          cards[k].hidden=!ok;if(ok)n++
        });
        root.querySelector('output').textContent=(ar?'المعروض ':'Showing ')+n+' / '+filters634[state.mode][1];
        host.querySelector('.empty634').hidden=n>0;
      }
      function change(k){state.mode=k;input.value='';apply()}
      buttons.forEach((button,k)=>button.onclick=()=>change(k));
      input.value=state.q;input.oninput=apply;
      root.querySelector('.find634 button').onclick=()=>change(0);
      apply()
    }
    const liveHtml =
      '<div class="scba-stack">'+summary634+
        '<div class="scba-live-bar">' +
      (w ? '<button type="button" class="btn scba-btn scba-btn-pri" data-sub="ba:scan">' + ico('plus') + esc(ar ? 'تسجيل دخول / مسح باركود' : 'Check-In / Scan') + '</button>'  : '') +
          '<button type="button" class="btn scba-btn scba-btn-sec" data-act="bamapall">' + ico('map') + esc(t('ba_see_all_map')) + '</button>' +
        '</div>' +
        '<p class="empty634">'+(ar?'لا توجد سجلات مطابقة':'No matching records')+'</p>'+
        '<div class="scba-cards-grid roster634">'+priorityRows.concat(exitedRows).map(renderWearerCard).join('')+'</div></div>';

    /* Tab 2: Check-In & Scan */
    const scanHtml=curTab==='scan'?renderBaLocationConsoleHtml(rows):'';

    /* Tab 3: Settings & Logs */
    const settingsHtml =
      '<div class="scba-stack">' +
        '<details class="scba-accordion" open>' +
          '<summary>' + esc(t('ba_thresholds')) + '</summary>' +
          '<div class="scba-acc-body">' +
            '<div class="scba-btn-grid-2" style="margin-bottom:12px">' +
              '<button type="button" class="btn scba-btn scba-btn-danger" data-act="batestalarm">' + esc(t('ba_test_pass')) + '</button>' +
              '<button type="button" class="btn scba-btn scba-btn-sec" data-act="bamute">' + esc(t(A.S.baMuted ? 'ba_mute' : 'ba_unmute')) + '</button>' +
              '<button type="button" class="btn scba-btn scba-btn-sec" data-act="scbacalc">' + ico('calc') + esc(t('calc_scba')) + '</button>' +
            '</div>' +
            '<form id="baset" class="scba-form-grid">' +
              '<div class="fl"><label>' + esc(t('ba_low')) + '</label><input class="scba-input mono" type="number" name="baLow" min="0" step="1" value="' + esc(P.baLow) + '"></div>' +
              '<div class="fl"><label>' + esc(t('ba_grace')) + '</label><input class="scba-input mono" type="number" name="baGrace" min="0" step="1" value="' + esc(P.baGrace) + '"></div>' +
              '<div class="fl scba-span-2"><button class="btn scba-btn scba-btn-pri" style="width:100%">' + esc(t('save')) + '</button></div>' +
            '</form>' +
            '<small class="muted" style="display:block;margin-top:8px">' + esc(t('ba_thr_note')) + '</small>' +
          '</div>' +
        '</details>' +
        '<section class="card scba-card">' +
          '<div class="scba-card-head">' +
            '<h3>' + esc(t('ba_scan_log_title')) + ' (' + scanLogs.length + ')</h3>' +
            '<span class="bd bd-ok">CODE-128B · ISO QR</span>' +
          '</div>' +
          (scanLogs.length
            ? '<div class="scba-log-list">' +
                scanLogs.map((lg) =>
                  '<div class="scba-log-row">' +
                    '<div class="scba-log-top">' +
                      '<span class="bd ' + (lg.mode === 'EXIT' ? 'bd-crit' : 'bd-ok') + '">' + esc(lg.mode) + '</span>' +
                      '<b>' + esc(lg.setId) + ' · ' + esc(lg.wearer) + '</b>' +
                      '<code class="mono muted">' + esc(lg.at) + '</code>' +
                    '</div>' +
                    '<div class="scba-log-sub muted sm">' + esc(lg.loc) + ' · <b class="mono" style="color:var(--ink)">' + esc(lg.bar) + ' bar</b></div>' +
                  '</div>'
                ).join('') +
              '</div>'
            : '<p class="muted">' + esc(t('no_data')) + '</p>') +
        '</section>' +
        '<div class="bn warn" style="margin:0">' + esc(t('ba_disclaimer')) + '</div>' +
      '</div>';

    host.innerHTML =
      '<div class="scba-root">' +
        (distressCount?'<div class="alarm633 banner634" role="alert"><bdi>MAYDAY · '+distressCount+'</bdi> <span>'+maydays634.map(({r})=>esc([r.wearer,r.team,r.setId,r.location].filter(Boolean).join(' · '))).join(' / ')+'</span><button type="button" class="btn sm">'+(ar?'عرض النداءات':'Show calls')+'</button></div>':'')+
        /* 1. Sticky PAR Emergency Header */
        '<div class="scba-par-sticky' + (parOverdue ? ' overdue' : '') + '">' +
          '<div class="scba-par-info">' +
            '<div class="scba-par-meta">' +
              '<span class="scba-par-dot' + (parOverdue ? ' crit' : activeRows.length ? ' ok' : '') + '"></span>' +
              '<b>' + esc(t('par_title')) + '</b>' +
              '<span class="bd ' + (activeRows.length ? 'bd-ok' : 'bd-mute') + '">' + esc(ar ? 'نشط: ' + activeRows.length : 'Active: ' + activeRows.length) + '</span>' +
            '</div>' +
            '<div class="scba-par-clock mono">' + (parOverdue ? esc(t('par_overdue')) : parClockStr) + '</div>' +
          '</div>' +
      (w ? '<div class="scba-par-acts">' +
            '<button type="button" class="btn scba-btn ' + (parOverdue ? 'scba-btn-danger' : 'scba-btn-ok') + ' scba-par-confirm" data-act="parconfirm">' + esc(t('par_confirm_btn')) + '</button>' +
'</div>'  : '') +
        '</div>' +
        (anyAlarm ? '<div class="ba-alarm-banner" style="margin-top:10px"><b>' + esc([...new Set(priorityRows.flatMap(x=>x.warn))].map(key=>key==='mayday'?'MAYDAY':t('ba_w_'+key)).join(' · ')) + '</b><button type="button" class="btn scba-btn scba-btn-sec" data-act="bamute">' + esc(t(A.S.baMuted ? 'ba_unmute' : 'ba_mute')) + '</button></div>' : '') +

        /* 2. 3-Tab Mobile-First Sub-Navigation */
        '<nav class="scba-subtabs" role="tablist" aria-label="' + esc(t('n_ba')) + '">' +
          '<button type="button" role="tab" class="scba-tab' + (curTab === 'live' ? ' on' : '') + '" aria-selected="' + (curTab === 'live') + '" data-sub="ba:live">' +
            '<span>' + esc(ar ? 'المراقبة الحية' : 'Live Monitor') + '</span>' +
            '<b class="scba-tab-cnt">' + activeRows.length + '</b>' +
          '</button>' +
      (w ? '<button type="button" role="tab" class="scba-tab' + (curTab === 'scan' ? ' on' : '') + '" aria-selected="' + (curTab === 'scan') + '" data-sub="ba:scan">' +
            '<span>' + esc(ar ? 'الدخول والمسح' : 'Check-In & Scan') + '</span>' +
'</button>'  : '') +
        (w?'<a role="tab" aria-selected="'+(curTab==='labels')+'" class="scba-tab'+(curTab==='labels'?' on':'')+'" href="#/ba?labels">'+(ar?'ملصقات الأجهزة':'Set labels')+'</a>':'')+
        '<button type="button" role="tab" class="scba-tab'+(curTab==='registry'?' on':'')+'" aria-selected="'+(curTab==='registry')+'" data-sub="ba:registry">'+esc(t('ba_register65'))+'</button>'+
          '<button type="button" role="tab" class="scba-tab' + (curTab === 'settings' ? ' on' : '') + '" aria-selected="' + (curTab === 'settings') + '" data-sub="ba:settings">' +
            '<span>' + esc(ar ? 'الإعدادات والسجل' : 'Settings & Logs') + '</span>' +
          '</button>' +
        '</nav>' +

        /* 3. Active Tab Content */
        '<div class="scba-panel">' +
          (curTab === 'live' ? liveHtml : curTab === 'scan' ? scanHtml : curTab==='registry' ? '' : settingsHtml) +
        '</div>' +
      '</div>';
    if(curTab==='live'){bind634();A.desks634?.clock()}
    const calls634=host.querySelector('.banner634 button');
    if(calls634)calls634.onclick=()=>{A.S.baFilter634={mode:1,q:''};A.S.sub_ba='live';render()};
    if(!w)host.querySelectorAll('#baset input,#baset button,[data-act="balive"],[data-act="batestalarm"]').forEach(el=>el.disabled=true);
    if(curTab==='labels')return labelDesk647(host.querySelector('.scba-panel'));
    host.querySelectorAll('[data-reading647]').forEach(button=>button.onclick=async()=>{
      if(!can('ba'))return;
      const record=await DB.get('ba',button.dataset.reading647);
      if(!record||record.actualExit)return toast(t('err_conflict'),'bad');
      const value=await promptBox(record.setId+' · '+record.wearer+' — '+(ar?'قراءة المانومتر الآن بالبار':'Current gauge reading in bar'),{type:'number'});
      if(value==null||!can('ba')||!button.isConnected)return;
      if(!/^\d{1,3}$/.test(value)||+value>350)return toast(ar?'أدخل قراءة من 0 إلى 350 بار':'Enter 0–350 bar','bad');
      try{
        const latest=await DB.get('ba',record.id);
        if(!latest||latest.actualExit||latest.rev!==record.rev)throw Error(t('err_conflict'));
        await DB.put('ba',{...latest,pressure:+value,readAt647:Date.now()});
        await logAct('ba-pressure',record.setId+' · '+value+' bar');await refresh()
      }catch(e){toast(e.message,'bad')}
    });
    if(curTab==='registry')return A.scba.render(host.querySelector('.scba-panel'));
    A.desks634?.staffPicker(host.querySelector('#baConWearer'));
    /* Event bindings (preserved 100% — guarded per active sub-tab) */
    const baseForm = $('#baset');
    if (baseForm) {
      baseForm.onsubmit = async (e) => {
        e.preventDefault();
        if (!can('ba')) return deny();
        const fd = new FormData(e.target);
        const lo = Number(fd.get('baLow')), gr = Number(fd.get('baGrace'));
        if (!(lo >= 0) || !(gr >= 0)) return toast(t('err_number', { f: t('ba_thresholds') }), 'bad');
        P.baLow = lo; P.baGrace = gr;
        await savePrefs();
        toast(t('saved'), 'ok');
        render();
      };
    }

    const getConDraft = () => ({
      id: $('#baConPickWearer') ? $('#baConPickWearer').value : '__new__',
      setId:$('#baConSet').value.trim(), wearer:$('#baConWearer').value.trim(),
      cylinderId:host.querySelector('[name=cylinderId]').value,
      pressure:$('#baConBar').value,


      duration: Number($('#baConDur').value),
      team:$('#baConTeam').value.trim(),location:$('#baConLoc').value

    });
    const updateConPreview = () => {
      const d = getConDraft();

      const pv = $('#baConBadgePreview');
      if(pv)pv.innerHTML=d.setId&&d.wearer&&d.pressure!==''&&d.location?generateBaLocationBadgeSvg(d):'';
    };
    if ($('#baConPickWearer')) $('#baConPickWearer').onchange = (e) => { A.S.baConsoleId = e.target.value; render(); };
    ['baConLoc', 'baConSet', 'baConBar', 'baConDur', 'baConWearer', 'baConTeam'].forEach((id) => {
      const el = $('#' + id); if (el) { el.oninput = updateConPreview; el.onchange = updateConPreview; }
    });

    const saveConRecord = async () => {
      if(!can('ba'))return deny();
      if(A.S.savingBA)return;
      A.S.savingBA=true;
      try {
      const d=getConDraft();
      if(!d.location||d.pressure===''||!$('#baConBar').checkValidity()||!$('#baConDur').value||!$('#baConDur').checkValidity())
        throw Error(isAr()?'راجع الموقع والضغط والمدة':'Check location, reading and duration');
      d.pressure=Number(d.pressure);
      let recObj=d.id!=='__new__'?await DB.get('ba',d.id):null;
      if(d.id!=='__new__'&&(!recObj||recObj.actualExit))throw Error(t('err_conflict'));
      const links=A.scba.link(d,await DB.all('equipment'),await DB.all('ba'),recObj);

      const expDef = new Date(Date.now() + d.duration * 60000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      if (recObj) {
        Object.assign(recObj, { readAt647:recObj.pressure===d.pressure?recObj.readAt647:Date.now(), ...links, wearer: d.wearer, pressure: d.pressure, team: d.team, location: d.location, expectedExit: recObj.expectedExit, actualExit: '' });
        recObj = await DB.put('ba', recObj);
      } else {
        recObj = await DB.put('ba', { ...links, readAt647:Date.now(), wearer: d.wearer, entry: nowLocal(), pressure: d.pressure, location: d.location, team: d.team, safety: '', expectedExit: expDef });
      }
      A.S.baConsoleId='__new__';
      const nowTime = new Date().toTimeString().slice(0, 8);
      pushBaScanLog({ at: nowTime, mode: d.id==='__new__'?'CHECK-IN':'UPDATE', setId: recObj.setId, wearer: recObj.wearer, bar: recObj.pressure, loc: recObj.location });
      await logAct('ba-location-barcode', recObj.setId + ' (' + recObj.wearer + ') @ ' + recObj.location);
      toast(t('saved'), 'ok');
      A.S.sub_ba = 'live';
      await refresh();
      return recObj;
      }catch(error){toast(error.message,'bad');}finally{A.S.savingBA=false;}
    };
    if ($('#baConSaveBtn')) $('#baConSaveBtn').onclick = saveConRecord;
    if ($('#baConModeBtn')) {
      $('#baConModeBtn').onclick = () => {
        A.S.baScanMode = (A.S.baScanMode === 'out') ? 'in' : 'out';
        render();
      };
    }
    const decodeAndCheckIn = async (rawStr) => {
      const str = String(rawStr || '').trim();
      if (!str) return;
      if(!can('ba'))return deny();
      const grid=BA_MAP_PLACES.find(p=>'GRID-'+p.grid===str.toUpperCase());
      if(grid){$('#baConLoc').value=grid.id;updateConPreview();return;}
      let setId='',wearer='',pressure='',team='',loc='';
      try {
        if (str.startsWith('{')) {
          const j = JSON.parse(str);
          setId = j.setId || j.set || setId;
          wearer = j.wearer || j.name || wearer;
          pressure=j.pressure??j.bar??'';
          team = j.team || team;
          if (j.location) loc = j.location;
          else if (j.grid) { const hp = BA_MAP_PLACES.find((p) => p.grid === String(j.grid).toUpperCase()); if (hp) loc = hp.id; }
        } else if (str.includes('|')) {
          const parts = str.split('|').map((x) => x.trim());
          if (parts[0]) setId = parts[0];
          for (const p of parts.slice(1)) {
            const gm = p.match(/^(?:GRID[-\s]*)?([A-J][1-8])$/i);
            const bm = p.match(/(\d{2,3})\s*BAR/i);
            if (gm) { const hp = BA_MAP_PLACES.find((pl) => pl.grid === gm[1].toUpperCase()); if (hp) loc = hp.id; }
            else if (bm) { pressure = Number(bm[1]); }
            else if (!/\d+,\d+/.test(p) && !/^(ALPHA|BRAVO|CHARLIE|DELTA)$/i.test(p) && p.length > 2) {
              const hp = BA_MAP_PLACES.find((pl) => pl.id.toLowerCase().includes(p.toLowerCase()));
              if (hp) loc = hp.id; else wearer = p;
            }
          }
        } else {
          setId=str;
        }
      } catch { return toast(isAr()?'رمز غير صالح':'Invalid code','bad'); }
      if(typeof setId!=='string'||!setId.trim())return toast(isAr()?'رقم الجهاز مفقود':'Missing set ID','bad');

      if (A.S.baScanMode === 'out') {
        const activeMatch=(await DB.all('ba')).find(x=>!x.actualExit&&x.setId.trim().toUpperCase()===setId.trim().toUpperCase());
        if (activeMatch) {
          if(!await confirmBox((isAr()?'تأكيد خروج ':'Confirm exit for ')+activeMatch.wearer+' · '+activeMatch.setId+' · '+activeMatch.location)||!can('ba'))return;
          const latest=await DB.get('ba',activeMatch.id);
          if(!latest||latest.actualExit||latest.rev!==activeMatch.rev)return toast(t('err_conflict'),'bad');
          A.S.baScanMode='in';
          activeMatch.actualExit = nowLocal();
          await DB.put('ba',activeMatch);await A.ic626.baExit(activeMatch);
          const nowTime = new Date().toTimeString().slice(0, 8);
          pushBaScanLog({ at: nowTime, mode: 'EXIT', setId: activeMatch.setId, wearer: activeMatch.wearer, bar: activeMatch.pressure, loc: activeMatch.location });
          await logAct('ba-barcode-exit', activeMatch.setId + ' ' + activeMatch.wearer);
          playSound('qr', true);
          toast(t('ba_exit_scan_toast', { s: activeMatch.setId, n: activeMatch.wearer, loc: activeMatch.location }), 'ok');
          A.S.sub_ba = 'live';
          await refresh();
          return;
        }
        return toast(isAr()?'لا يوجد دخول مفتوح لهذا الجهاز':'No open entry for this set','info');
      }

      if ($('#baConSet')) $('#baConSet').value = setId;
      if ($('#baConWearer')) $('#baConWearer').value = wearer;
      if ($('#baConBar')) $('#baConBar').value = '';
      if ($('#baConLoc')) $('#baConLoc').value = loc;
      $('#baConTeam').value=team;
      $('#baConPickWearer').value='__new__';
      host.querySelector('[name=cylinderId]').value='';
      $('#baConWearer').readOnly=false;$('#baConDur').readOnly=false;$('#baConDur').value='';
      A.S.baConsoleId='__new__';
      updateConPreview();$('#baConSet').focus();
      toast(isAr()?'راجع البيانات ثم احفظ الدخول':'Review details before saving','info');

    };
    if ($('#baConScanBtn')) $('#baConScanBtn').onclick = () => { const inp = $('#baConScanInput'); if (inp) { decodeAndCheckIn(inp.value); inp.value = ''; } };
    if ($('#baConScanInput')) $('#baConScanInput').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); decodeAndCheckIn(e.target.value); e.target.value = ''; } };
    if ($('#baConCamBtn')) $('#baConCamBtn').onclick = () => openBaCameraScannerModal(decodeAndCheckIn);
    if ($('#baConBatchPrintBtn')) $('#baConBatchPrintBtn').onclick = () => printBaMasterBarcodeSheet(rows);
    host.querySelectorAll('[data-quickscan]').forEach((b) => {
      b.onclick = () => decodeAndCheckIn(b.dataset.quickscan);
    });
    const picked=()=>activeRows.find(x=>x.r.id===$('#baConPickWearer').value)?.r;
    const pickFirst=()=>toast(isAr()?'اختر سجلاً مفتوحاً أولاً':'Select an open entry first','info');
    if($('#baConSeeMapBtn'))$('#baConSeeMapBtn').onclick=()=>picked()?A.focusBaOnMap?.(picked().id):pickFirst();
    if($('#baConModalBtn'))$('#baConModalBtn').onclick=()=>picked()?openBaLocationQrModal(picked()):pickFirst();

  };
  MODS.ba = { perm: 'ba', title: 'n_ba', primary: 'setId', fields: [] };
  function baForm() {
    const expDef = '';
    const m = modal('<h3>' + esc(t('ba_new')) + '</h3><form id="baf"><div class="fgrid"><div class="fl"><label>' + esc(t('ba_set')) + ' *</label><input name="setId" list="setsModal65" required maxlength="40"></div>' + A.scba.pickers().replace('sets65','setsModal65') + '<div class="fl"><label>' + esc(t('ba_wearer')) + ' *</label><input name="wearer" required maxlength="80"></div><div class="fl"><label>' + esc(t('ba_entry')) + ' *</label><input type="datetime-local" name="entry" required value="' + nowLocal() + '"></div><div class="fl"><label>' + esc(t('ba_pressure')) + ' (bar) *</label><input type="number" name="pressure" required min="0" step="1" inputmode="numeric"></div><div class="fl"><label>' + esc(t('ba_loc')) + ' *</label><select name="location" required><option value="">—</option>' + baPlaceOptionsHtml("") + '</select></div><div class="fl"><label>' + esc(t('f_team')) + '</label><input name="team" maxlength="60"></div><div class="fl"><label>' + esc(t('ba_safety')) + '</label><input name="safety" maxlength="80"></div><div class="fl"><label>' + esc(t('ba_exp')) + ' *</label><input type="datetime-local" name="expectedExit" required value="' + expDef + '"></div></div><div id="rfe" class="ferr"></div><div class="mact"><button type="button" class="btn" data-x="c">' + esc(t('cancel')) + '</button><button class="btn pri">' + esc(t('save')) + '</button></div></form>');
    m.onclick = (e) => { if (e.target.closest('[data-x=c]')) closeModal(); };
    A.desks634?.staffPicker(m.querySelector('[name=wearer]'));
    $('#baf').onsubmit = async (e) => {
      e.preventDefault(); const fd = new FormData(e.target), o = Object.fromEntries(fd.entries());
      if (!(Number(o.pressure) >= 0)) return ($('#rfe').textContent = t('err_number', { f: t('ba_pressure') }));
      if (o.expectedExit <= o.entry) return ($('#rfe').textContent = t('err_exit_before'));
      if(!can('ba')||A.S.savingBA)return;
      A.S.savingBA=true;
      try{
        Object.assign(o,A.scba.link(o,await DB.all('equipment'),await DB.all('ba')));
        o.pressure=Number(o.pressure);o.readAt647=Date.now();
      const saved = await DB.put('ba', o); await logAct('ba-entry', o.setId + ' ' + o.wearer + ' @ ' + o.location); closeModal(); toast(t('saved'), 'ok'); await refresh(); openBaLocationQrModal(saved);
      }catch(err){$('#rfe').textContent=err.message;}finally{A.S.savingBA=false;}
    };
  }

  /* ---- generic module views + Native ERG Matrix, NFPA Self-Audit & Scenario Launchpad ---- */
  const ERG_TABLE = [
    { un: 'UN1972', nameEn: 'LNG / Liquefied Natural Gas (Cryogenic Methane)', nameAr: 'الغاز الطبيعي المسال (ميثان مبرد -162°م)', guide: '115', smIso: '100 m', smDay: '0.2 km', smNight: '0.3 km', lgIso: '800 m', lgDay: '1.6 km', lgNight: '2.2 km', ppe: 'SCBA + Cryogenic Splash Apron / Full Bunker' },
    { un: 'UN1978', nameEn: 'Propane / LPG Refrigerant Make-Up', nameAr: 'البروبان / غاز البترول المسال (تبريد)', guide: '115', smIso: '100 m', smDay: '0.2 km', smNight: '0.2 km', lgIso: '800 m', lgDay: '1.6 km', lgNight: '1.9 km', ppe: 'SCBA + Structural Turnout Gear (Approach Upwind)' },
    { un: 'UN1053', nameEn: 'Hydrogen Sulfide (H₂S — Sour Acid Gas)', nameAr: 'كبريتيد الهيدروجين (غاز حامضي سام H₂S)', guide: '117', smIso: '30 m', smDay: '0.1 km', smNight: '0.4 km', lgIso: '300 m', lgDay: '1.7 km', lgNight: '5.3 km', ppe: 'Positive-Pressure SCBA + Gas-Tight Level A/B' },
    { un: 'UN1017', nameEn: 'Chlorine (Water Treatment Dosing)', nameAr: 'غاز الكلور المضغوط (معالجة المياه)', guide: '124', smIso: '60 m', smDay: '0.4 km', smNight: '1.5 km', lgIso: '500 m', lgDay: '3.0 km', lgNight: '7.8 km', ppe: 'Level A Encapsulated Vapor Suit + SCBA' },
    { un: 'UN1005', nameEn: 'Ammonia, Anhydrous', nameAr: 'الأمونيا اللامائية', guide: '125', smIso: '30 m', smDay: '0.1 km', smNight: '0.2 km', lgIso: '150 m', lgDay: '0.8 km', lgNight: '2.3 km', ppe: 'Level A / B Chemical Splash + SCBA + Water Fog' },
    { un: 'UN1267', nameEn: 'Stabilized Condensate / Crude Oil', nameAr: 'المكثفات البترولية / النفط الخام', guide: '128', smIso: '50 m', smDay: '0.1 km', smNight: '0.1 km', lgIso: '300 m', lgDay: '0.8 km', lgNight: '1.0 km', ppe: 'Full Bunker + SCBA + AR-AFFF 3% Foam Blanket' },
    { un: 'UN1791', nameEn: 'Sodium Hypochlorite Solution', nameAr: 'محلول هيبوكلوريت الصوديوم', guide: '154', smIso: '25 m', smDay: '0.1 km', smNight: '0.1 km', lgIso: '50 m', lgDay: '0.2 km', lgNight: '0.3 km', ppe: 'Chemical Goggles, Gloves, Respiratory Protection' }
  ];
  function openErgModal() {
    const ar = isAr();
    const m = modal(
      '<h3>☣️ ' + esc(t('erg_title')) + '</h3>' +
      '<div class="tw"><table class="tbl"><thead><tr>' +
        '<th>UN</th><th>' + esc(t('f_name')) + '</th><th>ERG</th>' +
        '<th>' + esc(ar ? 'عزل تسرب صغير' : 'Small Iso') + '</th>' +
        '<th>' + esc(ar ? 'حماية نهاراً/ليلاً (صغير)' : 'Small PAD (Day / Night)') + '</th>' +
        '<th>' + esc(ar ? 'عزل تسرب كبير' : 'Large Iso') + '</th>' +
        '<th>' + esc(ar ? 'حماية نهاراً/ليلاً (كبير)' : 'Large PAD (Day / Night)') + '</th>' +
        '<th>' + esc(t('f_ppe')) + '</th>' +
      '</tr></thead><tbody>' +
      ERG_TABLE.map((r) => '<tr>' +
        '<td data-label="UN"><b>' + esc(r.un) + '</b></td>' +
        '<td data-label="' + esc(t('f_name')) + '">' + esc(ar ? r.nameAr : r.nameEn) + '</td>' +
        '<td data-label="ERG"><span class="bd bd-warn">Guide ' + esc(r.guide) + '</span></td>' +
        '<td data-label="' + esc(ar ? 'عزل تسرب صغير' : 'Small Iso') + '"><b>' + esc(r.smIso) + '</b></td>' +
        '<td data-label="' + esc(ar ? 'حماية نهاراً/ليلاً (صغير)' : 'Small PAD') + '">' + esc(r.smDay + ' / ' + r.smNight) + '</td>' +
        '<td data-label="' + esc(ar ? 'عزل تسرب كبير' : 'Large Iso') + '"><b style="color:var(--crit)">' + esc(r.lgIso) + '</b></td>' +
        '<td data-label="' + esc(ar ? 'حماية نهاراً/ليلاً (كبير)' : 'Large PAD') + '"><b>' + esc(r.lgDay + ' / ' + r.lgNight) + '</b></td>' +
        '<td data-label="' + esc(t('f_ppe')) + '"><small>' + esc(r.ppe) + '</small></td>' +
      '</tr>').join('') +
      '</tbody></table></div>' +
      '<div class="mact"><a class="btn pri" href="#/map" data-x="c">🗺 ' + esc(t('n_map')) + '</a><button type="button" class="btn" data-x="c">' + esc(t('close')) + '</button></div>',
      'wide'
    );
    m.onclick = (e) => { if (e.target.closest('[data-x=c]')) closeModal(); };
  }

  // Candidate references only. Each entry is a local assessment of one scoped item.
  const review651 = [
    ['1550','قيادة الحوادث ومحاسبة الأفراد','Command and personnel accountability'],
    ['470','كفاءات المواد الخطرة','HAZMAT competencies'],
    ['704','تعريف أخطار المواد','Hazard identification'],
    ['1660','التخطيط المسبق للموقع','Pre-incident planning'],
    ['1970','معدات الوقاية وأجهزة التنفس','PPE and breathing apparatus'],
    ['1850','العناية بمعدات الوقاية والتنفس','PPE and SCBA care'],
    ['1400','تدريب فرق الإطفاء','Fire service training'],
    ['1910','صيانة وفحص الآليات','Vehicle maintenance and inspection'],
    ['600','فرق المنشآت الصناعية','Facility fire brigades'],
    ['20','تركيب مضخات الحريق','Fire pump installation'],
    ['24','شبكات مياه الحريق الخاصة','Private fire service mains'],
    ['25','فحص أنظمة الحماية المائية','Water system inspections'],
    ['291','اختبارات تدفق الصنابير','Hydrant flow testing'],
    ['11','أنظمة الرغوة','Foam systems'],
    ['15','الرش المائي الثابت','Fixed water spray'],
    ['10','الطفايات المحمولة','Portable extinguishers'],
    ['72','الإنذار والإشارات','Alarm and signaling'],
    ['30','السوائل القابلة للاشتعال','Flammable liquids'],
    ['58','الغاز البترولي المسال','LP gas'],
    ['59A','الغاز الطبيعي المسال','LNG'],
    ['70E','السلامة الكهربائية','Electrical safety'],
    ['2001','الإطفاء بالعوامل النظيفة','Clean agent systems']
  ];
  function renderNfpaView(tgt){
    const l=(a,b)=>isAr()?a:b,admin=A.access635.admin();
    const labels={none:l('لم يُقيّم','Unassessed'),obs:l('يحتاج مراجعة','Review needed'),fail:l('فجوة مسجّلة','Gap recorded'),pass:l('تحقق محلي للبند','Item verified locally')};
    const records=A.cache.inspections.filter(r=>r.review651).sort((a,b)=>b.createdAt-a.createdAt);
    const history=code=>records.filter(r=>r.review651.code===code);
    function overall(code){
      const newest=new Map();
      for(const r of history(code)){
        const key=JSON.stringify([r.review651.edition,r.review651.clause,r.checklist]);
        if(!newest.has(key))newest.set(key,status(r));
      }
      const values=[...newest.values()];
      return values.includes('fail')?'fail':values.includes('obs')?'obs':values.length?'pass':'none';
    }
    function status(r){
      if(!r)return 'none';
      const d=r.review651;
      if(!d.next||d.next<=today()||!d.evidence||!d.clause||!d.edition||!r.inspector||!r.checklist)return r.result==='fail'?'fail':'obs';
      return ['pass','fail','obs'].includes(r.result)?r.result:'obs';
    }
    const ref=([code,a,b])=>'NFPA '+code+' · '+l(a,b);
    const names={edition:l('الإصدار المعتمد محلياً','Locally adopted edition'),clause:l('البند','Clause'),scope:l('المتطلب ونطاق التحقق','Requirement and scope'),evidence:l('مرجع الدليل أو سجل الفحص','Evidence or inspection reference'),owner:l('المراجع المسؤول','Responsible reviewer'),next:l('المراجعة المقبلة','Next review'),action:l('الإجراء التصحيحي والمسؤول عنه','Corrective action and owner')};
    tgt.innerHTML='<section class="card" id="standards651"><h2>'+l('مركز مراجعة المعايير','Standards review center')+'</h2><p class="bn warn">'+l('مراجع مقترحة. تحقّق من الإصدار والبند مع الجهة المختصة. مراجعة بند واحد لا تثبت مطابقة المعيار أو اعتماد المنصة.','Candidate references. Check editions and clauses with the local authority. Reviewing one item does not certify a standard or this platform.')+'</p>'+
      '<div class="row wrap">'+Object.entries(labels).map(([k,v])=>'<strong class="bd">'+v+' '+review651.filter(([c])=>overall(c)===k).length+'</strong>').join(' ')+'</div>'+
      '<p><a href="https://www.nfpa.org/codes-and-standards" target="_blank" rel="noopener noreferrer">'+l('دليل المعايير الرسمي','Official NFPA catalog')+'</a></p>'+
      review651.map(row=>{
        const code=row[0],rows=history(code),s=overall(code);
        return '<details class="card" data-standard="'+code+'"><summary style="cursor:pointer;font-weight:700">'+ref(row)+' — <span style="color:'+({none:'inherit',obs:'#e6a93d',pass:'#19b99e',fail:'#f06060'})[s]+'">'+labels[s]+'</span></summary>'+
          rows.map(r=>'<p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc([r.date,r.inspector,r.checklist,r.findings,labels[r.result]||labels.obs].join('\n'))+'</p>').join('')+
          (admin?'<form style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:12px;margin-top:1em">'+Object.entries(names).map(([key,name])=>'<label>'+name+'<input style="width:100%" name="'+key+'" '+(key==='next'?'type="date" min="'+today()+'"':'maxlength="400"')+(key==='action'?'':' required')+'></label>').join('')+
            '<label>'+l('تقييم البند','Item assessment')+'<select name="result">'+['obs','fail','pass'].map(k=>'<option value="'+k+'">'+labels[k]+'</option>').join('')+'</select></label><button class="btn pri" type="submit">'+l('حفظ مراجعة جديدة','Save new review')+'</button></form>':
            '<button class="btn" data-act="nfpacapa" data-code="NFPA '+code+'" data-txt="'+esc(ref(row))+'">'+esc(t('nfpa_add_capa'))+'</button>')+'</details>'
      }).join('')+'</section>';
    for(const form of tgt.querySelectorAll('form'))form.onsubmit=async e=>{
      e.preventDefault();
      if(!form.isConnected||!A.access635.admin())return;
      const code=form.closest('details').dataset.standard;
      const d=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
      if(Object.keys(names).some(k=>!d[k]&&(k!=='action'||d.result==='fail'))||d.next<=today())return toast(l('أكمل الأدلة وحدد تاريخاً مستقبلياً وإجراءً لكل فجوة','Complete evidence, choose a future date and record an action for each gap'),'warn');
      form.querySelector('button').disabled=true;
      try{
        const r=await DB.put('inspections',{type:'audit',ref:'REV-'+code+'-'+Date.now(),area:'NFPA '+code,date:today(),inspector:d.owner,checklist:d.scope,findings:[d.edition,d.clause,d.evidence,d.next,d.action].join(' · '),result:d.result,review651:{...d,code}});
        A.cache.inspections.push(r);
        if(!form.isConnected||!A.access635.admin())return;
        renderNfpaView(tgt);
        tgt.querySelector('[data-standard="'+code+'"]').open=true;
        toast(t('saved'),'ok');
        await logAct('standards-review',r.ref);
      }catch(err){form.querySelector('button').disabled=false;toast(err.message,'warn')}
    };
  }
  A.standards651=renderNfpaView;
  const LIVE_DRILL_CARDS = [
    { idx: 0, code: 'SC-01', grid: 'C2', en: 'LNG Tank TK-2 Roof Ring / Vapor Leak', ar: 'تسرب غاز مسال / حريق حلقة سقف الخزان TK-2', units: 'E-1 + FT-2 + L-1', std: 'NFPA 59A / ERG 115' },
    { idx: 1, code: 'SC-02', grid: 'E3', en: 'Process Train 1 High-Pressure Refrigerant Fire', ar: 'حريق غاز تبريد عالي الضغط — خط الإنتاج Train 1', units: 'E-1 + FT-2 + HM-1', std: 'NFPA 15 / API 2021' },
    { idx: 2, code: 'SC-03', grid: 'G4', en: 'LPG Truck Loading Rack Hose Rupture & Pool Fire', ar: 'انفجار خرطوم منصة تعبئة الصهاريج وحريق بركة', units: 'E-1 + FT-2 + AMB-1', std: 'NFPA 58 / ERG 115' },
    { idx: 3, code: 'SC-04', grid: 'B6', en: 'Marine LNG Jetty Loading Arm Cryogenic Spill', ar: 'انسكاب غاز مسال في ذراع التحميل البحري (الرصيف)', units: 'E-1 + FT-2 + HM-1', std: 'SIGTTO / NFPA 59A' },
    { idx: 4, code: 'SC-05', grid: 'F2', en: 'Main Substation SS-1 Transformer Oil & Switchgear Fire', ar: 'حريق محول كهربائي وقواطع المحطة الفرعية SS-1', units: 'E-1 + HM-1', std: 'NFPA 70E / 2001' },
    { idx: 5, code: 'SC-06', grid: 'D5', en: 'Slug Catcher Sour Condensate & H₂S Toxic Cloud', ar: 'تسرب مكثفات وغاز كبريتيد الهيدروجين السام — Slug Catcher', units: 'HM-1 + E-1 + AMB-1', std: 'ERG 117 / NFPA 1561' }
  ];
  const QUIZ_MODULE_CARDS = [
    { idx: 0, code: 'QZ-01', en: 'LNG Cryogenic Vapor Cloud & Impoundment Foam Application', ar: 'سحابة الغاز الطبيعي المسال وتطبيق الرغوة عالية التمدد', stages: '3 Graded Stages' },
    { idx: 1, code: 'QZ-02', en: 'Hydrocarbon Storage Tank Rim-Seal & Boilover Prevention', ar: 'حريق حافة سقف الخزان والوقاية من الفوران الحراري (Boilover)', stages: '3 Graded Stages' },
    { idx: 2, code: 'QZ-03', en: 'Confined Space Vessel Entry & SCBA Man-Down RIT Rescue', ar: 'إنقاذ الأماكن المحصورة وتدخل فريق الإنقاذ السريع RIT', stages: '3 Graded Stages' },
    { idx: 3, code: 'QZ-04', en: 'High-Pressure Compressor Flange Jet Fire & ESD Isolation', ar: 'حريق اللهب النفاث لضواغط الغاز وعزل صمامات الطوارئ ESD', stages: '3 Graded Stages' },
    { idx: 4, code: 'QZ-05', en: 'High-Voltage Substation Transformer Fire & LOTO Protocol', ar: 'حريق محولات الجهد العالي وبروتوكول العزل الكهربائي LOTO', stages: '3 Graded Stages' },
    { idx: 5, code: 'QZ-06', en: 'Sour Gas (H₂S) Plume Shift & Downwind Muster Evacuation', ar: 'انحراف سحابة غاز H₂S السام وإخلاء نقاط التجمع', stages: '3 Graded Stages' },
    { idx: 6, code: 'QZ-07', en: 'Marine LNG Carrier Manifold PERC Breakaway Emergency', ar: 'طوارئ انفصال ذراع التحميل البحري PERC لناقلة الغاز', stages: '3 Graded Stages' },
    { idx: 7, code: 'QZ-08', en: 'Multi-Casualty Blast Triage (START) & Medevac Corridor', ar: 'فرز الإصابات المتعددة (START) وتأمين ممر الإخلاء الطبي', stages: '3 Graded Stages' }
  ];
  function renderScenariosLaunchpad(tgt) {
    const ar = isAr();
    tgt.innerHTML =
      '<div class="bn sim"><b>' + esc(t('sim_label')) + '</b> ' + esc(t('sim_disclaimer')) + '</div>' +
      '<section class="card">' +
        '<div class="row between wrap"><h3>🎬 ' + esc(t('trn_live_title')) + '</h3><a class="btn sm pri" href="#/simulation">' + esc(t('open_director')) + '</a></div>' +
        '<p class="muted sm">' + esc(t('scenarios_text')) + '</p>' +
        '<div class="grid2" style="margin-top:10px">' +
          LIVE_DRILL_CARDS.map((s) =>
            '<div class="card" style="margin:0;background:var(--navy)">' +
              '<div class="row between"><span class="bd bd-crit">' + esc(s.code + ' · Grid ' + s.grid) + '</span><span class="bd bd-info">' + esc(s.std) + '</span></div>' +
              '<h4 style="margin:8px 0 4px">' + esc(ar ? s.ar : s.en) + '</h4>' +
              '<p class="muted sm" style="margin:0 0 10px">🚒 Recommended Units: <b>' + esc(s.units) + '</b></p>' +
              '<button type="button" class="btn sm pri" data-act="launchsim" data-sc="' + s.idx + '">' + esc(t('trn_launch_sim')) + '</button>' +
            '</div>'
          ).join('') +
        '</div>' +
      '</section>' +
      '<section class="card">' +
        '<div class="row between wrap"><h3>🎯 ' + esc(t('trn_quiz_title')) + '</h3></div>' +
        '<div class="grid2" style="margin-top:10px">' +
          QUIZ_MODULE_CARDS.map((q) =>
            '<div class="card" style="margin:0;background:var(--navy)">' +
              '<div class="row between"><span class="bd bd-warn">' + esc(q.code) + '</span><span class="muted sm">' + esc(q.stages) + '</span></div>' +
              '<h4 style="margin:8px 0 10px">' + esc(ar ? q.ar : q.en) + '</h4>' +
              '<button type="button" class="btn sm" data-act="launchquiz" data-qz="' + q.idx + '">' + esc(t('trn_launch_quiz')) + '</button>' +
            '</div>'
          ).join('') +
        '</div>' +
      '</section>';
  }

  A.views.hazmat = async (host) => {
    await crudView('hazmat')(host, { head: A.training68.header('hazmat')+'<div class="bn info">' + esc(t('hazmat_note')) + ' <button class="btn sm pri" data-act="ergmodal">' + esc(t('erg_btn')) + '</button> <a class="btn sm" href="#/map">🗺 ' + esc(t('n_map')) + '</a></div>' });
  };
  A.views.training = async (host) => {
    const cur = A.S.sub_training || 'sessions';
    host.innerHTML = '<div class="training639">'+sub('training', ['sessions','skills639','certs639','scenarios'], 'sessions') + '<div id="subc"></div></div>';
    const tgt = $('#subc');
    if (cur === 'scenarios') renderScenariosLaunchpad(tgt);
    else if(cur==='certs639') A.training68.certificates(tgt);
    else if(cur==='skills639') A.training68.skills(tgt,ENUM.trType);
    else {
      await crudView('training')(host, { target: tgt,head:A.training68.header('training') });
      A.training68.assessments(tgt);
    }
  };
  A.views.aar = async (host) => { await crudView('aar')(host, {head:A.review67.panel()}); };

  /* ================= global search ================= */
  function openSearch() {
    if(!A.access635.admin())return;
    const m = modal('<h3>' + esc(t('search')) + '</h3><input id="gs" type="search" placeholder="' + esc(t('search_all')) + '" aria-label="' + esc(t('search_all')) + '" autocomplete="off"><div id="gsr" class="gsr"></div><div class="mact"><button class="btn" data-x="c">' + esc(t('close')) + '</button></div>', 'wide');
    m.onclick = (e) => {
      if (e.target.closest('[data-x=c]')) closeModal();
      const a = e.target.closest('[data-go]'); if (!a) return;
      const [mod, id] = a.dataset.go.split(':');
      const target = { incidents: 'incidents', equipment: 'equipment', inspections: 'equipment', actions: 'equipment', training: 'training', aar: 'aar', waste: 'equipment', hazmat: 'hazmat', reports: 'reports', annotations: 'map' }[mod];
      closeModal();
      if (mod === 'inspections' || mod === 'actions') A.S.sub_equipment = 'nfpa';
      A.S['f_' + mod] = { q: a.dataset.q || '', status: '', cat: '' };
      if (mod === 'incidents') { A.S.openInc = id; A.S.keepInc = true; }
      if (route() === target) render(); else go(target);
    };
    $('#gs').oninput = async (e) => {
      const q = e.target.value.trim().toLowerCase(), out = $('#gsr'); if (q.length < 2) { out.innerHTML = ''; return; }
      const hits = [];
      Object.keys(MODS).filter((k) => k !== 'ba').forEach((k) => (A.cache[k] || []).forEach((r) => { if (JSON.stringify(Object.values(r)).toLowerCase().includes(q)) hits.push({ k, r }); }));
      (A.cache.annotations || []).forEach((r) => { if (JSON.stringify(Object.values(r)).toLowerCase().includes(q)) hits.push({ k: 'annotations', r }); });
      const reps = (await DB.all('reports')).filter((r) => JSON.stringify([r.title, r.type]).toLowerCase().includes(q));
      reps.forEach((r) => hits.push({ k: 'reports', r }));
      const locs = $$('#engine-none').length;
      out.innerHTML = hits.length ? hits.slice(0, 40).map((h) => '<button class="hit" data-go="' + h.k + ':' + esc(h.r.id) + '" data-q="' + esc(q) + '"><small>' + esc(t(MODS[h.k] ? MODS[h.k].title : 'n_' + (h.k === 'reports' ? 'reports' : 'map'))) + '</small> ' + esc(h.r.no || h.r.name || h.r.title || h.r.eqId || h.r.ref || h.r.type || h.r.label || h.r.id) + demoTag(h.r) + '</button>').join('') : '<p class="muted">' + esc(t('no_results')) + '</p>';
    };
  }
  function openNotif() {
    const ns = notifications();
    const L=(ar,en)=>A.prefs.lang==='ar'?ar:en;
    const levels={crit:L('حرج','Critical'),warn:L('تنبيه','Warning'),info:L('معلومة','Info')};
    const groups={all:L('الكل','All'),mine:L('حسب دوري','My role'),...levels};
    const m=modal('<section id="alerts699"><h3>'+esc(t('notifications'))+' · '+ns.length+'</h3><div class="row wrap">'+
      Object.entries(groups).map(([k,v])=>'<button class="btn sm" data-filter699="'+k+'">'+v+' '+ns.filter(x=>k==='all'||(k==='mine'?x.mine:x.lvl===k)).length+'</button>').join('')+
      '</div><input type="search" placeholder="'+L('ابحث في التنبيهات','Search alerts')+'" aria-label="'+L('بحث','Search')+'"><div data-list699></div><div class="mact"><button class="btn" data-close699>'+esc(t('close'))+'</button></div></section>','wide');
    const root=m.querySelector('#alerts699'),input=root.querySelector('input');
    let filter='all';
    function draw(){
      for(const b of root.querySelectorAll('[data-filter699]')){
        b.classList.toggle('pri',b.dataset.filter699===filter);
        b.setAttribute('aria-pressed',String(b.dataset.filter699===filter));
      }
      const q=input.value.trim().toLowerCase();
      root.querySelector('[data-list699]').innerHTML=ns.map((x,i)=>{
        if(!(filter==='all'||(filter==='mine'?x.mine:x.lvl===filter))||!x.text.toLowerCase().includes(q))return '';
        return '<button class="row699 '+x.lvl+'" data-row699="'+i+'"><b>'+levels[x.lvl]+'</b><span>'+esc(x.text)+'</span></button>';
      }).join('')||'<p>'+esc(t('no_alerts'))+'</p>';
    }
    input.oninput=draw;
    root.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.filter699){filter=b.dataset.filter699;draw();return}
      const x=ns[b.dataset.row699];closeModal();if(!x)return;
      let dest=x.scope||x.to;
      if(x.asset){A.S.asset64=x.asset;A.S.assetFrom='inventory';A.S.sub_equipment='detail';dest='equipment'}
      if(x.notice){A.S.team698='';A.S.archive698=false;A.S.notice699=x.notice}
      if(x.session){A.S.sub_training='sessions';A.S.f_training={q:x.session,status:'planned',cat:''}}
      if(location.hash==='#/'+dest)render();else location.hash='#/'+dest;
    };
    draw();

  }

  /* ================= demo data (clearly flagged) ================= */
  async function loadDemo() {
    const D = { demo: true }, pr = [];
    const mk = (s, o) => pr.push(DB.put(s, Object.assign({}, D, o)));
    const ago = (m) => new Date(Date.now() - m * 60000).toISOString().slice(0, 16);
    const inc = await DB.put('incidents', Object.assign({ no: 'INC-DEMO-001', type: 'gas', location: 'Tank farm TK-2', datetime: ago(95), severity: 'high', status: 'control', desc: 'Demo record for training only.', timeline: [{ at: Date.now() - 95 * 60000, what: 'created', who: 'demo' }, { at: Date.now() - 88 * 60000, status: 'onscene', who: 'demo' }] }, D));
    mk('equipment', { eqId: 'FE-01', name: 'Fire Truck E-01 (Industrial Foam Pumper)', category: 'engine', location: 'Bay 1 · Fire Station', qty: 1, status: 'available', lastInsp: '2026-10-20', nextInsp: '2026-11-20', maintenance: 'Daily shift check verified' });
    mk('equipment', { eqId: 'RT-01', name: 'Rescue Truck R-01 (Heavy Extrication)', category: 'rescue', location: 'Bay 2 · Fire Station', qty: 1, status: 'available', lastInsp: '2026-10-18', nextInsp: '2026-11-18', maintenance: 'Hydraulic extrication & air bags checked' });
    mk('equipment', { eqId: 'HM-TR-01', name: 'HazMat Trailer HM-TR-01', category: 'rescueeq', location: 'Bay 3 · Fire Station', qty: 1, status: 'available', lastInsp: '2026-10-15', nextInsp: '2026-11-15', maintenance: 'Level A chemical suits pressure tested' });
    mk('equipment', { eqId: 'FP-01', name: 'Diesel fire pump A', category: 'pump', location: 'FW pumps', qty: 1, status: 'maintenance', lastInsp: '2026-09-01', nextInsp: '2026-11-01', maintenance: 'Demo: seal replacement pending' });
    mk('equipment', { eqId: 'FH-12', name: 'Hydrant FH-12', category: 'hydrant', location: 'Avenue 10', qty: 1, status: 'available', lastInsp: '2026-10-01', nextInsp: '2026-12-01' });
    mk('equipment', { eqId: 'SC-07', name: 'SCBA set 7', category: 'scba', location: 'Fire station', qty: 1, status: 'unverified' });
    mk('hazmat', { name: 'Liquefied Natural Gas (LNG)', un: 'UN1972', hclass: '2.1 Cryogenic · H:3 F:4 I:0 SA', source: 'ERG Guide 115 / SDS', edition: '2024', reviewed: '2026-10-15' });
    mk('hazmat', { name: 'Propane (Refrigerant Make-Up)', un: 'UN1978', hclass: '2.1 Flammable Gas · H:2 F:4 I:0', source: 'ERG Guide 115 / NFPA 59A', edition: '2024', reviewed: '2026-10-15' });
    mk('hazmat', { name: 'Sodium Hypochlorite Solution', un: 'UN1791', hclass: '8 Corrosive · H:3 F:0 I:1 OX', source: 'ERG Guide 154 / SDS', edition: '2024', reviewed: '2026-10-10' });
    const expFuture = new Date(Date.now() + 24 * 60000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    mk('ba', { setId: 'BA-01', wearer: 'Omar Hassan (demo)', entry: nowLocal(), pressure: 270, location: 'TK-2 Manifold Deck', team: 'Alpha (demo)', safety: 'Ahmed Nasser (demo)', expectedExit: expFuture });
    mk('ba', { setId: 'BA-02', wearer: 'Yusuf Ibrahim (demo)', entry: nowLocal(), pressure: 135, location: 'TK-2 Dike Valve Pit', team: 'Alpha (demo)', safety: 'Ahmed Nasser (demo)', expectedExit: expFuture });
    mk('inspections', { ref: 'INS-DEMO-001', type: 'equipment', area: 'Train 3', date: '2026-11-01', inspector: 'Demo', findings: 'Demo finding', result: 'obs' });
    mk('actions', { title: 'Replace pump seal (demo)', kind: 'corrective', source: 'INS-DEMO-001', responsible: 'Demo', due: '2026-11-03', status: 'open' });
    mk('training', { title: 'Gas-leak tabletop (demo)', type: 'hazmat', date: today(), instructor: 'Demo', status: 'planned', result: 'none' });
    mk('waste', { type: 'Used foam concentrate', desc: 'Demo', qty: 200, unit: 'L', source: 'Foam test', storage: 'Bund 2', date: today(), status: 'stored' });
    await Promise.all(pr); A.staff.demoRoster('load'); A.prefs.demoLoaded = true; await savePrefs(); await logAct('demo', 'loaded'); toast(t('demo_loaded'), 'ok'); await refresh(); A.loadDemo = loadDemo;
  }
  async function removeDemo() {
    if (!(await confirmBox(t('confirm_rm_demo')))) return;
    for (const s of Object.keys(A.cache).filter((k) => Array.isArray(A.cache[k]))) for (const r of A.cache[s]) if (r.demo) await DB.del(s, r.id);
    A.staff.demoRoster('remove'); A.prefs.demoLoaded=false; await savePrefs();
    await logAct('demo', 'removed'); await refresh();
  }

  /* ================= sync architecture ================= */
  A.sync = { state: navigator.onLine ? 'online' : 'offline', msg: '', lastSuccessAt: 0, live: false };
  const admin69=()=>A.access635.admin();
  function conflicts69(){
    const L=(ar,en)=>isAr()?ar:en;
    const label=c=>esc(c.store+' · '+(c.local.no||c.local.name||c.local.title||c.local.eqId||c.rid));
    const diff=c=>{
      const keys=[...new Set([...Object.keys(c.local),...Object.keys(c.incoming)])].filter(k=>DB.canonical69(c.local[k])!==DB.canonical69(c.incoming[k]));
      const value=(r,k)=>esc(String(DB.canonical69(r[k])??'—').slice(0,350));
      return '<details><summary>'+L('الحقول المختلفة','Different fields')+' · '+keys.length+'</summary>'+
        keys.map(k=>'<div style="overflow-wrap:anywhere;margin-block:10px"><b>'+esc(k)+'</b>'+(c.store==='settings'||c.store==='station'?'':'<div>'+L('محلي','Local')+' · '+value(c.local,k)+'</div><div>'+L('وارد','Incoming')+' · '+value(c.incoming,k)+'</div>')+'</div>').join('')+'</details>';
    };
    const button=(c,w,key)=>'<button type="button" class="btn sm" data-act="cres" data-id="'+esc(c.id)+'" data-w="'+w+'">'+esc(t(key))+'</button>';
    return '<section class="card"><h3>'+esc(t('conflicts'))+' · '+A.cache.conflicts.length+'</h3>'+
      (A.cache.conflicts.map(c=>'<article class="card"><b>'+label(c)+'</b>'+diff(c)+'<div class="row wrap">'+button(c,'local','keep_local')+button(c,'incoming','take_incoming')+'</div></article>').join('')||esc(t('no_conflicts')))+
      '<details><summary>'+L('سجل القرارات المحلي','Local decision history')+'</summary>'+A.cache.decisions69.map(c=>'<article><b>'+label(c)+'</b> · '+esc(t(c.resolved69==='local'?'keep_local':'take_incoming'))+' · '+esc(fmtDate(c.decidedAt,true))+diff(c)+'</article>').join('')+'</details></section>';
  }
  async function syncNow() {
    if(!admin69())return deny();
    if(A.sync.state==='syncing')return;
    if((await DB.all('conflicts')).some(c=>!c.resolved69))return toast(isAr()?'راجع التعارضات قبل الإرسال':'Resolve conflicts before pushing','bad');
    const P = A.prefs;
    if (!navigator.onLine) { A.sync.state = 'offline'; return renderTop(); }
    if (!P.syncUrl) { toast(t('sync_none'), 'info'); return; }
    A.sync.state = 'syncing'; renderTop();
    try {
      const q = await DB.all('syncq');
      if (q.length) {
        const latest=new Map();
        q.sort((a,b)=>a.at-b.at).forEach(x=>{
          const key=JSON.stringify([x.store,x.rid]);
          const previous=latest.get(key);
          latest.set(key,{...x,base69:previous&&!x.resolved69?previous.base69:x.base69});
        });
        const payload=[];
        for(const x of latest.values()){
          const record=await DB.get(x.store,x.rid);
          payload.push({store:x.store,base69:x.base69,op:record?'put':'delete',id:x.rid,rev:record?.rev||0,record:record||null});
        }


        const headers = { 'Content-Type': 'application/json' };
        if (P.syncToken) headers['Authorization'] = 'Bearer ' + P.syncToken;
        const r = await fetch(P.syncUrl, { method: 'POST', headers, body: JSON.stringify({ app: 'frmcc-v6', ops: payload }) });
        if(r.status===409){
          const reply=await r.json();
          await DB.pull69(reply.stores,true);
          await refresh();
          throw Error(isAr()?'تعارض في الخادم، راجع النسختين قبل إعادة الإرسال':'Server conflict. Review both versions before retrying.');
        }
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const ack = await r.json();
        if (ack?.ok !== true || ack.applied !== payload.length) {
          throw Error(isAr()?'لم يؤكد الخادم حفظ جميع السجلات. بقيت في قائمة الانتظار.':'Incomplete server confirmation. Records remain queued.');
        }
        for (const x of q) await DB.del('syncq', x.id);
        A.sync.lastSuccessAt = Date.now();
        A.prefs.lastSyncAt = A.sync.lastSuccessAt;
        await savePrefs();
      }
      A.sync.state = 'synced'; A.sync.msg = ''; await logAct('sync', 'ok'); await load();
    } catch (e) { A.sync.state = 'error'; A.sync.msg = e.message; await logAct('sync-error', e.message); }
    renderTop();
  }
  async function syncPull(opts) {
    const silent = !!(opts && opts.silent);
    if(!admin69())return silent?undefined:deny();
    if(A.sync.state==='syncing')return;
    const P = A.prefs;
    if (!navigator.onLine) { A.sync.state = 'offline'; return renderTop(); }
    if (!P.syncUrl) { if (!silent) toast(t('sync_none'), 'info'); return; }
    A.sync.state = 'syncing'; renderTop();
    try {
      const headers = { 'Accept': 'application/json' };
      if (P.syncToken) headers['Authorization'] = 'Bearer ' + P.syncToken;
      const r = await fetch(P.syncUrl, { method: 'GET', headers, cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const res = await r.json();
      if (!res?.stores || typeof res.stores !== 'object' || Array.isArray(res.stores)) {
        throw Error(isAr()?'استجابة المزامنة غير صالحة':'Invalid sync response');
      }
      if(!admin69())throw Error(t('err_denied'));
      const {added:imported,conflicts,skipped}=await DB.pull69(res?.stores);

      A.sync.state = 'synced'; A.sync.msg = '';
      A.sync.lastSuccessAt = Date.now();
      A.prefs.lastSyncAt = A.sync.lastSuccessAt;
      await savePrefs();
      if(imported||conflicts||!silent){
        const msg=(isAr()?'السجلات المستلمة ':'Received ')+imported+' · '+t('conflicts')+' '+conflicts+' · '+(isAr()?'تخطي ':'Skipped ')+skipped;
        await logAct('sync-pull',msg);toast(msg,conflicts?'info':'ok');await refresh();
      }
    } catch (e) {
      A.sync.state = 'error'; A.sync.msg = e.message;
      if (!silent) { await logAct('sync-pull-error', e.message); toast(e.message, 'bad'); }
    }
    renderTop();
  }
  A.syncPull = syncPull;
  let _sseSrc = null;
  let _ssePullTimer = null;
  function disconnectLiveSync() {
    if (_sseSrc) { try { _sseSrc.close(); } catch (e) { /* ignore */ } _sseSrc = null; }
    if (_ssePullTimer) { clearTimeout(_ssePullTimer); _ssePullTimer = null; }
    A.sync.live = false;
  }
  function connectLiveSync() {
    if(!A.access635?.admin())return;
    disconnectLiveSync();
    const P = A.prefs;
    if (!admin69() || !P.syncUrl || !navigator.onLine || typeof EventSource === 'undefined') return;
    try {
      const base = P.syncUrl.replace(/\/+$/, '');
      const url = base + '/events' + (P.syncToken ? '?token=' + encodeURIComponent(P.syncToken) : '');
      const es = new EventSource(url);
      _sseSrc = es;
      es.addEventListener('open', () => { A.sync.live = true; renderTop(); });
      es.addEventListener('sync-update', () => {
        clearTimeout(_ssePullTimer);
        _ssePullTimer = setTimeout(() => { syncPull({ silent: true }); }, 400);
      });
      es.addEventListener('error', () => { A.sync.live = false; renderTop(); });
    } catch (e) { A.sync.live = false; }
  }
  A.connectLiveSync = connectLiveSync;
  window.addEventListener('online', () => { A.sync.state = A.prefs.syncUrl ? A.sync.state : 'online'; if (A.sync.state === 'offline') A.sync.state = 'online'; connectLiveSync(); renderTop(); toast(t('back_online'), 'ok'); });
  window.addEventListener('offline', () => { disconnectLiveSync(); A.sync.state = 'offline'; renderTop(); toast(t('went_offline'), 'info'); });

  /* ================= settings ================= */
  async function hashPin(pin, salt) {
    try {
      if (window.crypto && window.crypto.subtle) {
        const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
        const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 150000 }, k, 256);
        return Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* fallback for offline file:// or non-HTTPS LAN */ }
    const saltHex = Array.from(salt).map((b) => b.toString(16).padStart(2, '0')).join('');
    return DB.sha256('frmcc-pin-v5:' + saltHex + ':' + pin);
  }
  const hex2buf = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
  async function exportPortableHtml() {
    if (!admin69()) return deny();
    try {
      const state = {
        snapshotId: DB.uid('snap'),
        exportedAt: new Date().toISOString(),
        backup: await DB.exportAll(),
        prefs: DB.portablePrefs(A.prefs),
        nfpaAudit: A.S.nfpaAudit || null,
        mapState: A.getMapStateSnapshot ? A.getMapStateSnapshot() : null
      };
      if (!A._cleanTemplateHtml) throw Error('Template unavailable');
      const doc = new DOMParser().parseFromString(A._cleanTemplateHtml, 'text/html');
      const read = async path => {
        const response = await fetch(path);
        if (!response.ok) throw Error('Missing resource');
        return response;
      };
      const image = async path => {
        const blob = await (await read(path)).blob();
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      };
      // A portable copy must be self-contained, even when exported from the web or extension.
      doc.querySelectorAll('meta[http-equiv="Content-Security-Policy"], link[rel="manifest"], link[rel="apple-touch-icon"], link[rel="icon"], #v5EmbeddedState').forEach(node => node.remove());
      for (const node of doc.querySelectorAll('link[rel="stylesheet"]')) {
        let css = await (await read(node.getAttribute('href'))).text();
        for (const [ref, file] of css.matchAll(/\.\.\/(assets\/[\w-]+\.(?:jpg|webp|png))/g)) {
          css = css.replaceAll(ref, await image(file));
        }
        const style = doc.createElement('style');
        style.textContent = css;
        node.replaceWith(style);
      }
      for (const node of doc.querySelectorAll('script[src]')) {
        const path = node.getAttribute('src');
        let code = await (await read(path)).text();
        if (path === 'js/app.js') code = code.replace('assets/view638.webp', await image('assets/view638.webp'));
        node.removeAttribute('src');
        node.textContent = code.replace(/<\/script/gi, '<\\/script');
      }
      const embedded = doc.createElement('script');
      embedded.id = 'v5EmbeddedState';
      embedded.textContent = 'window.__EMBEDDED_V5_STATE__=' + JSON.stringify(state).replace(/</g, '\\u003c') + ';';
      doc.head.append(embedded);
      if (!admin69()) return deny();
      const fn = 'Fire_Rescue_Command_Portable_' + today() + '.html';
      download(fn, '<!doctype html>\n' + doc.documentElement.outerHTML, 'text/html;charset=utf-8');
      await logAct('portable-html', fn);
      toast(t('portable_done'), 'ok');
    } catch {
      toast(isAr()?'تعذّر إنشاء نسخة كاملة. تحقق من ملفات التطبيق والمساحة المتاحة.':'Cannot create a complete copy. Check app files and available space.', 'bad');
    }
  }
  A.exportPortableHtml = exportPortableHtml;
  async function backupNow() {
    const b = await DB.exportAll();
    download('frmcc-v6-backup-' + b.createdAt.slice(0, 19).replace(/[:T]/g, '-') + '.json', JSON.stringify(b, null, 1), 'application/json');
    A.prefs.lastBackup = Date.now(); await savePrefs();
    await DB.put('backups', { id: undefined, at: Date.now(), counts: b.counts, checksum: b.checksum, kind: 'export' });
    await logAct('backup', JSON.stringify(b.counts)); toast(t('backup_done'), 'ok'); render();
  }
  async function backupEncrypted() {
    const pass = await promptBox(t('enc_pass_prompt'), { type: 'password' });
    if (!pass) return;
    if (pass.length < 4) return toast(t('pin_short'), 'bad');
    try {
      const enc = await DB.exportEncryptedBackup(pass);
      const fn = 'frmcc-v6-encrypted-backup-' + enc.createdAt.slice(0, 19).replace(/[:T]/g, '-') + '.frmcc-enc.json';
      download(fn, JSON.stringify(enc, null, 1), 'application/json');
      A.prefs.lastBackup = Date.now();
      await savePrefs();
      await DB.put('backups', { id: undefined, at: Date.now(), counts: {}, checksum: 'ENCRYPTED', kind: 'export-encrypted' });
      await logAct('backup-encrypted', fn);
      toast(t('enc_done'), 'ok');
      render();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }
  async function restoreEncryptedFile(file) {
    if(!admin69())return deny();
    let encObj;
    try { encObj = JSON.parse(await file.text()); } catch (e) { return toast(t('err_bad_json'), 'bad'); }
    const pass = await promptBox(t('enc_dec_prompt'), { type: 'password' });
    if (!pass) return;
    try {
      const plainObj = await DB.decryptBackupPayload(encObj, pass);
      await DB.validateBackup(plainObj);
      const snap = await DB.exportAll();
      download('frmcc-v6-pre-restore-snapshot-' + Date.now() + '.json', JSON.stringify(snap), 'application/json');
      const r = await DB.importBackup(plainObj, 'merge'); resetStationCache();
      await logAct('restore-encrypted', JSON.stringify(r));
      toast(t('restore_done', r), 'ok');
      await refresh();
    } catch (err) {
      toast(t(err.code || 'err_BAD_DECRYPT'), 'bad');
    }
  }
  async function restoreFile(file, mode) {
    if(!admin69())return deny();
    let j; try { j = JSON.parse(await file.text()); } catch (e) { return toast(t('err_bad_json'), 'bad'); }
    try { await DB.validateBackup(j, mode); } catch (e) { return toast(e.code==='PARTIAL_BACKUP' ? (isAr()?'الاستبدال يتطلب نسخة كاملة. استخدم الدمج للنسخة الجزئية.':'Replace requires a full backup. Merge partial backups instead.') : t('err_' + (e.code || 'BAD_FORMAT')), 'bad'); }
    if (mode === 'replace') {
      if (!(await confirmBox(t('confirm_replace', { n: Object.values(j.counts || {}).reduce((a, b) => a + b, 0) })))) return;
      const snap = await DB.exportAll(); download('frmcc-v6-pre-restore-snapshot-' + Date.now() + '.json', JSON.stringify(snap), 'application/json');
    }
    const r = await DB.importBackup(j, mode); resetStationCache(); await logAct('restore', mode + ' ' + JSON.stringify(r)); toast(t('restore_done', r), 'ok'); await refresh();
  }
  function openShortcutsModal() {
    const m = modal(
      '<h3>' + esc(t('shortcuts_title')) + '</h3>' +
      '<p class="muted sm">' + esc(t('shortcuts_sub')) + '</p>' +
      '<div class="tw" style="margin-top:10px"><table class="tbl"><thead><tr><th>Key</th><th>Command Action</th></tr></thead><tbody>' +
      [
        ['Alt + 1', t('n_dashboard')],
        ['Alt + 2', t('n_map')],
        ['Alt + 3', t('n_incidents')],
        ['Alt + 4', t('n_simulation')],
        ['Alt + 5', t('n_equipment')],
        ['Alt + 6', t('n_ba')],
        ['Alt + 7', t('n_hazmat')],
        ['Alt + 8', t('n_tools')],
        ['Alt + 9', t('n_reports')],
        ['Alt + 0', t('n_settings')],
        ['/', t('search')],
        ['Alt + K', t('kiosk_btn')],
        ['?', t('shortcuts_btn')],
        ['Esc', t('close')]
      ].map(([k, desc]) => '<tr><td data-label="Key"><span class="kbd-chip">' + esc(k) + '</span></td><td data-label="Command Action"><b>' + esc(desc) + '</b></td></tr>').join('') +
      '</tbody></table></div>' +
      '<div class="mact"><button type="button" class="btn pri" data-x="c">' + esc(t('close')) + '</button></div>',
      'wide'
    );
    m.onclick = (e) => { if (e.target.closest('[data-x=c]')) closeModal(); };
  }
  A.openShortcutsModal = openShortcutsModal;

  let settingsRender613=0;
  A.views.settings = async (host) => {
    const ticket=++settingsRender613;
    const P = A.prefs, est = await DB.estimate(), logs = (await DB.all('logs')).sort((a, b) => b.at - a.at).slice(0, 150), backups = (await DB.all('backups')).sort((a, b) => b.at - a.at).slice(0, 5);
    if(ticket!==settingsRender613||route()!=='settings')return;
    const tabs613=admin69()?['general','data','sync','activity','about']:['general','about'];
    const cur=tabs613.includes(A.S.sub_settings)?A.S.sub_settings:'general';
    const sw = 'serviceWorker' in navigator ? (navigator.serviceWorker.controller ? t('sw_active') : t('sw_notyet')) : t('sw_unsupported');
    const sel = (id, opts, v) => '<select id="' + id + '">' + opts.map((o) => '<option value="' + o[0] + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
    const panels = {
      general: '<section class="card"><h3>' + esc(t('s_general')) + '</h3><div class="fgrid">' +
        '<div class="fl"><label>' + esc(t('language')) + '</label>' + sel('s_lang', [['ar', 'العربية'], ['en', 'English']], P.lang) + '</div>' +
        '<div class="fl"><label>' + esc(t('theme')) + '</label>' + sel('s_theme', [['dark', t('theme_dark')], ['light', t('theme_light')], ['field', t('theme_field')]], P.theme) + '</div>' +
        '<div class="fl"><label>' + esc(t('date_format')) + '</label>' + sel('s_df', [['iso', 'YYYY-MM-DD'], ['dmy', 'DD/MM/YYYY']], P.dateFmt) + '</div>' +
        '<div class="fl"><label>' + esc(t('time_format')) + '</label>' + sel('s_tf', [['24', '24h'], ['12', '12h']], P.timeFmt) + '</div>' +
        '<div class="fl"><label>' + esc(t('units')) + '</label>' + sel('s_un', [['metric', t('units_metric')], ['imperial', t('units_imperial')]], P.units) + '</div>' +
        '<div class="fl"><label>' + esc(t('par_interval')) + '</label><input ' + (can("ba")?"":"disabled ") + 'id="s_pari" type="number" min="5" max="60" value="' + esc(P.parInterval || 15) + '"></div>' +
        '</div>' +
        '<h4>' + esc(t('notifications')) + '</h4><div class="chk">' + ['inspection', 'maintenance', 'training', 'backup', 'sync'].map((k) => '<label><input type="checkbox" data-nf="' + k + '"' + (P.notif[k] ? ' checked' : '') + '> ' + esc(t('nf_' + k)) + '</label>').join('') + '</div>' +
        '<div class="row wrap"><button class="btn pri" data-act="saveset">' + esc(t('save')) + '</button><button class="btn" data-act="shortcuts">' + esc(t('shortcuts_btn')) + '</button><button class="btn" data-act="resetprefs">' + esc(t('reset_prefs')) + '</button></div><small class="muted">' + esc(t('reset_note')) + '</small></section>' +
        '<section class="card"><h3>' + esc(t('s_roles')) + '</h3><div class="row wrap">'+
        '<a class="btn" href="#/access">'+(isAr()?'كلمات المرور والصلاحيات':'Passwords & permissions')+'</a><a class="btn" href="#/personnel">'+esc(t('n_personnel'))+'</a></div></section>',
      data: !admin69()?'<section class="card">'+esc(t('err_denied'))+'</section>':'<section class="card"><h3>' + esc(t('s_backup')) + '</h3><p class="muted">' + esc(t('last_backup')) + ': ' + (P.lastBackup ? esc(fmtDate(P.lastBackup, true)) : esc(t('never'))) + '</p>' +
        '<div class="row wrap"><button class="btn pri" data-act="portable">' + ico('dl') + esc(t('portable_btn')) + '</button><button class="btn" data-act="backup">' + ico('dl') + esc(t('backup_now')) + '</button><button class="btn" data-act="encbackup">' + ico('dl') + esc(t('enc_backup_btn')) + '</button><label class="btn">' + esc(t('restore_merge')) + '<input type="file" accept="application/json,.json" hidden data-restore="merge"></label><label class="btn">' + esc(t('enc_restore_btn')) + '<input type="file" accept="application/json,.json,.frmcc-enc" hidden data-restore="encrypted"></label><label class="btn danger">' + esc(t('restore_replace')) + '<input type="file" accept="application/json,.json" hidden data-restore="replace"></label></div>' +
        '<div class="row wrap"><label>' + esc(t('backup_days')) + ' <input id="s_bd" type="number" min="1" value="' + esc(P.backupDays) + '" style="width:5em"></label><button class="btn" data-act="savebd">' + esc(t('save')) + '</button></div><small class="muted">' + esc(t('backup_note')) + '</small>' +
        (backups.length ? '<ul class="alist">' + backups.map((b) => '<li>' + esc(fmtDate(b.at, true)) + ' · sha256 ' + esc((b.checksum || '').slice(0, 12)) + '…</li>').join('') + '</ul>' : '') + '</section>' +
        '<section class="card"><h3>' + esc(t('s_manage')) + '</h3><div class="row wrap"><button class="btn" data-act="demo">' + esc(t('load_demo')) + '</button><button class="btn" data-act="rmdemo">' + esc(t('remove_demo')) + '</button><button class="btn danger" data-act="wipe">' + esc(t('wipe')) + '</button></div></section>',
      sync: !admin69()?'<section class="card">'+esc(t('err_denied'))+'</section>':'<section class="card"><h3>' + esc(t('s_sync')) + (A.sync.live ? ' <span class="bd bd-ok">' + esc(t('sync_live_badge')) + '</span>' : '') + '</h3><p>' + esc(t('sync_text')) + '</p><p>' + esc(t('sync_state')) + ': <b>' + esc(t('st_' + connState())) + '</b> · ' + esc(t('pending')) + ': <b>' + (A.cache.syncq || 0) + '</b>' + (A.sync.live ? ' · <span class="muted sm">' + esc(t('sync_live_on')) + '</span>' : '') + '</p>' +
        '<div class="row wrap"><input id="s_su" type="url" placeholder="https://" value="' + esc(P.syncUrl) + '" class="grow" aria-label="' + esc(t('sync_url')) + '"><input id="s_st" type="password" placeholder="' + esc(t('sync_token')) + '" value="' + esc(P.syncToken || '') + '" style="max-width:240px" aria-label="' + esc(t('sync_token')) + '"><button class="btn" data-act="savesync">' + esc(t('save')) + '</button><button class="btn pri" data-act="syncnow">' + esc(t('sync_now')) + '</button><button class="btn" data-act="syncpull">' + esc(t('sync_pull_btn')) + '</button><button class="btn" data-act="syncpkt">📡 ' + esc(t('pkt_title')) + '</button></div></section>' +
        conflicts69(),
      activity: '<section class="card"><h3>' + esc(t('s_activity')) + '</h3><div class="row wrap" style="margin-bottom:10px"><button type="button" class="btn sm pri" data-act="verifyaudit">' + esc(t('audit_verify_btn')) + '</button></div>' + (logs.length ? '<div class="tw"><table class="tbl"><thead><tr><th>' + esc(t('time')) + '</th><th>' + esc(t('role')) + '</th><th>' + esc(t('action')) + '</th><th>' + esc(t('detail')) + '</th></tr></thead><tbody>' + logs.map((l) => '<tr><td data-label="' + esc(t('time')) + '">' + esc(fmtDate(l.at, true)) + '</td><td data-label="' + esc(t('role')) + '">' + esc(l.who) + '</td><td data-label="' + esc(t('action')) + '">' + esc(l.action) + '</td><td data-label="' + esc(t('detail')) + '">' + esc(String(l.detail).slice(0, 140)) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">' + esc(t('no_data')) + '</p>') + '<small class="muted">' + esc(t('activity_note')) + '</small></section>',
      about: '<section class="card"><h3>' + esc(t('s_about')) + '</h3><dl class="dl"><div><dt>' + esc(t('version')) + '</dt><dd>' + VERSION + '</dd></div><div><dt>' + esc(t('offline_status')) + '</dt><dd>' + esc(navigator.onLine ? t('st_online') : t('st_offline')) + '</dd></div><div><dt>Service worker</dt><dd>' + esc(sw) + '</dd></div><div><dt>' + esc(t('storage')) + '</dt><dd>' + (est ? esc((est.usage / 1048576).toFixed(2) + ' MB / ' + (est.quota / 1048576).toFixed(0) + ' MB') : '—') + '</dd></div><div><dt>' + esc(t('secure_ctx')) + '</dt><dd>' + esc(window.isSecureContext ? t('yes') : t('no')) + '</dd></div></dl><div class="row wrap"><button class="btn" data-act="install" id="installbtn">' + esc(t('install_app')) + '</button>' +  '<button class="btn" data-act="checkupdate">' + esc(t('check_update')) + '</button></div></section>' +
        '<section class="card"><h3>' + esc(t('s_help')) + '</h3><p>' + esc(t('help_1')) + '</p><p>' + esc(t('help_2')) + '</p><div class="bn warn">' + esc(t('disclaimer_full')) + '</div></section>'
    };
    host.innerHTML = '<div class="tabs" role="tablist">' + tabs613.map((x) => '<button role="tab" aria-selected="' + (cur === x) + '" data-sub="settings:' + x + '">' + esc(t('tab_s_' + x)) + '</button>').join('') + '</div>' + panels[cur];
  };

  function openSyncPacketModal() {
    const pkt = {
      app: 'FRMCC-V6-FIELD-PACKET',
      version: VERSION,
      exportedAt: new Date().toISOString(),
      wx: A.S.wx || { dir: 315, spd: 18, temp: 34, stab: 'D' },
      mapState: A.getMapStateSnapshot ? A.getMapStateSnapshot() : null,
      stores: {
        incidents: (A.cache.incidents || []).filter((i) => i.status !== 'closed'),
        ba: (A.cache.ba || []).filter((b) => !b.actualExit),
        annotations: A.cache.annotations || []
      }
    };
    const jsonStr = JSON.stringify(pkt, null, 2);
    const actIncs = pkt.stores.incidents || [];
    const actBa = pkt.stores.ba || [];
    const qrPayload = JSON.stringify({
      wx: [pkt.wx.dir, pkt.wx.spd, pkt.wx.temp],
      inc: actIncs.slice(0, 1).map((i) => [i.no, i.type, i.severity, i.status]),
      ba: actBa.slice(0, 3).map((b) => [b.setId, b.wearer, b.pressure])
    });
    const qrSvg = makeQrSvg(qrPayload);
    const m = modal(
      '<h3>📡 ' + esc(t('pkt_title')) + '</h3>' +
      '<p class="muted sm">' + esc(t('pkt_desc')) + '</p>' +
      '<div class="row wrap" style="gap:14px;align-items:center;background:var(--navy);padding:10px 14px;border-radius:10px;border:1px solid var(--line-hi);margin-bottom:10px">' +
        '<div style="width:118px;height:118px;background:#fff;padding:6px;border-radius:8px;flex:none">' + qrSvg + '</div>' +
        '<div style="flex:1;min-width:min(100%,200px)"><h4 style="margin:0 0 4px">' + esc(t('pkt_qr_title')) + '</h4><p class="muted sm" style="margin:0">' + esc(actIncs.length + ' Active Incidents · ' + actBa.length + ' Active BA Wearers · Wind ' + pkt.wx.dir + '° @ ' + pkt.wx.spd + 'kt') + '</p></div>' +
      '</div>' +
      '<div class="fl"><textarea id="pktOut" rows="5" readonly style="font-family:monospace;font-size:.78rem">' + esc(jsonStr) + '</textarea></div>' +
      '<div class="row wrap" style="margin:.5rem 0 1rem">' +
        '<button type="button" class="btn pri" id="pktCopyBtn">' + esc(t('pkt_copy')) + '</button>' +
        '<button type="button" class="btn" id="pktDlBtn">' + esc(t('pkt_download')) + '</button>' +
        '<label class="btn">' + esc(t('pkt_load_file')) + '<input type="file" id="pktFileIn" accept=".json,application/json" hidden></label>' +
      '</div>' +
      '<form id="pktMergeForm">' +
        '<div class="fl"><label>' + esc(t('pkt_merge_btn')) + '</label>' +
        '<textarea id="pktIn" rows="4" placeholder="' + esc(t('pkt_paste_ph')) + '" style="font-family:monospace;font-size:.78rem" required></textarea></div>' +
        '<div class="mact"><button type="button" class="btn" data-x="c">' + esc(t('close')) + '</button><button class="btn pri">' + esc(t('pkt_merge_btn')) + '</button></div>' +
      '</form>',
      'wide'
    );
    m.onclick = (ev) => { if (ev.target.closest('[data-x=c]')) closeModal(); };
    $('#pktCopyBtn').onclick = async () => {
      try { await navigator.clipboard.writeText(jsonStr); toast(t('pkt_copied'), 'ok'); }
      catch (e) { $('#pktOut').select(); document.execCommand('copy'); toast(t('pkt_copied'), 'ok'); }
    };
    $('#pktDlBtn').onclick = () => download('frmcc-field-sync-packet-' + today() + '.json', jsonStr, 'application/json');
    const applyIncomingPacket = async (rawStr) => {
      let incoming;
      try { incoming = JSON.parse(rawStr.trim()); } catch (e) { return toast(t('err_bad_json'), 'bad'); }
      if (!incoming || !['FRMCC-V5-FIELD-PACKET','FRMCC-V6-FIELD-PACKET'].includes(incoming.app) || !incoming.stores) return toast(t('err_BAD_FORMAT'), 'bad');
      let count = 0;
      for (const [store, arr] of Object.entries(incoming.stores)) {
        if (!Array.isArray(arr)) continue;
        for (const r of arr) {
          if (r && r.id) { await DB.put(store, r, { force: true }); count++; }
        }
      }
      if (incoming.wx) A.S.wx = incoming.wx;
      if (incoming.mapState && A.applyMapStateSnapshot) A.applyMapStateSnapshot(incoming.mapState);
      await logAct('field-sync', 'merged ' + count + ' records');
      closeModal();
      toast(t('pkt_merged', { n: count }), 'ok');
      await refresh();
    };
    $('#pktFileIn').onchange = async (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (!f) return;
      const txt = await f.text();
      $('#pktIn').value = txt;
      await applyIncomingPacket(txt);
    };
    $('#pktMergeForm').onsubmit = async (ev) => {
      ev.preventDefault();
      await applyIncomingPacket($('#pktIn').value);
    };
  }
  A.openSyncPacketModal = openSyncPacketModal;

  const DEMO_GUIDE_STEPS = [
    {
      step: 1,
      badge: '01 · COMMAND DASHBOARD & DEMO DATA',
      enTitle: '1. Load Operational Demo Data & Test Emergency Siren',
      arTitle: '1. تحميل البيانات التجريبية واختبار صافرة الإنذار الميدانية',
      enDesc: 'Populates realistic LNG plant incidents, firefighting apparatus, hazmat SDS cards, and active SCBA wearers, then sounds the dual-sweep emergency siren.',
      arDesc: 'يقوم بتحميل حوادث تجريبية واقعية لمنشأة الغاز المسال، آليات الإطفاء، المواد الخطرة، وحاملي أجهزة التنفس، مع إطلاق صافرة الإنذار الميدانية.',
      enHow: 'Click "Load Demo Data" on the Dashboard (or Settings) and click "🚨 Alert Siren" in the top bar.',
      arHow: 'اضغط على «تحميل البيانات التجريبية» في لوحة التحكم، واضغط «🚨 صافرة إنذار» في الشريط العلوي.'
    },
    {
      step: 2,
      badge: '02 · INTERACTIVE LNG MAP & ROAD CLOSURE',
      enTitle: '2. Interactive Facility Map: Close Roads, Set Wind & Declare Emergency',
      arTitle: '2. خريطة المنشأة التفاعلية: إغلاق الطرق، اتجاه الرياح، وإعلان الطوارئ',
      enDesc: 'Move your mouse or click anywhere on the Khor Samar LNG Plant map. A floating tactical menu emerges instantly allowing you to close/reopen the nearest road, declare an LNG leak/fire, route Engine E-1 around closed roads, or place a 3-zone cordon.',
      arDesc: 'مرّر الماوس أو اضغط على أي موقع في خريطة محطة خور سمر للغاز المسال لتظهر قائمة تكتيكية فورية تتيح إغلاق/فتح الطريق الأقرب، إعلان تسرب غاز أو حريق مع سحابة الرياح، وتوجيه سيارة الإطفاء E-1.',
      enHow: 'Open Facility Map (#/map) → Click any road/unit → Click "🚧 Close Road Here" or "💨 LNG / Gas Leak & Plume".',
      arHow: 'افتح خريطة المنشأة (#/map) ← اضغط على أي موقع ← اختر «🚧 إغلاق الطريق هنا» أو «💨 تسرب غاز مسال وسحابة».'
    },
    {
      step: 3,
      badge: '03 · BA ENTRY CONTROL BOARD & PAR',
      enTitle: '3. Breathing Apparatus (SCBA) Entry Control Board & PASS Alarm',
      arTitle: '3. لوحة تحكم أجهزة التنفس (BA) وعدّاد التمام الميداني PAR',
      enDesc: 'Track active SCBA wearers with manual pressure readings, planned exit timers, PAR roll-call countdowns, MAYDAY alerts, and audible PASS distress alarms.',
      arDesc: 'تابع حاملي أجهزة التنفس بقراءات يدوية لضغط الأسطوانة وعدّاد موعد الخروج وعدّاد التمام (PAR) وتنبيهات الخطر (MAYDAY) وصافرة PASS.',
      enHow: 'Open Breathing Apparatus (#/ba) → Click "+ Add BA Entry" or "🔊 Test PASS Alarm".',
      arHow: 'افتح جهاز التنفس (#/ba) ← اضغط «+ تسجيل دخول BA» أو «🔊 اختبار إنذار الخطر (PASS)».'
    },
    {
      step: 4,
      badge: '04 · LIVE SIMULATION & TABLETOP DRILL CENTER',
      enTitle: '4. Simulation & Drill Command Center (6 Live Drills + 8 Graded Quizzes)',
      arTitle: '4. مركز المحاكاة والتمارين (6 فرضيات حية + 8 اختبارات تقييم مكتبية)',
      enDesc: 'Run full-physics plant emergency scenarios (T+00 to T+15 progression, auto-dispatch, ICS checklist, and wind plume) or test commanders with 8 multi-stage graded tabletop certification quizzes.',
      arDesc: 'شغّل 6 سيناريوهات طوارئ ميدانية حية بتدرج زمني (T+00 إلى T+15) مع قائمة تحقق قيادة الحوادث، أو اختبر القادة عبر 8 تمارين طاولة تقييمية متعددة المراحل.',
      enHow: 'Open Simulation & Drill (#/simulation) → Select Scenario SC-01..SC-06 → Click "▶ Play" or switch to "🎯 Tabletop Quiz".',
      arHow: 'افتح المحاكاة والتمارين (#/simulation) ← اختر الفرضية SC-01..SC-06 ← اضغط «▶ تشغيل» أو اختر «🎯 تقييم الطاولة».'
    },
    {
      step: 5,
      badge: '05 · FOAM / SCBA CALCULATORS & ERG 2024',
      enTitle: '5. NFPA 11 Foam, Firewater & SCBA Calculators + ERG 2024 Isolation Matrix',
      arTitle: '5. حاسبات الرغوة ومياه الإطفاء ومدة العمل (NFPA 11) + جداول العزل ERG 2024',
      enDesc: 'Calculate foam concentrate demand, hydraulic hose friction loss, tank/bund foam requirements, SCBA cylinder working duration, thermal radiation zones, and ERG 2024 Day/Night Protective Action Distances.',
      arDesc: 'احسب احتياج الرغوة المركزة، فاقد الاحتكاك الهيدروليكي، رغوة الخزانات وأحواض الاحتواء، مدة عمل أسطوانات التنفس، ونطاقات العزل الأولي (ERG 2024) ليلاً ونهاراً.',
      enHow: 'Open Foam & Fire Calculators (#/tools) to switch between 9 calculators, or Hazardous Materials (#/hazmat) → "☣️ ERG 2024 Isolation Matrix".',
      arHow: 'افتح حاسبة الرغوة والتدفق (#/tools) للتنقل بين 9 حاسبات هندسية، أو المواد الخطرة (#/hazmat) ← «☣️ جدول مسافات العزل ERG 2024».'
    },
    {
      step: 6,
      badge: '06 · NFPA REVIEW',
      enTitle: '6. Standards and evidence',
      arTitle: '6. المعايير وأدلة المراجعة',
      enDesc: 'Review candidate references and track gaps. Evidence applies only to the recorded scope.',
      arDesc: 'راجع المراجع المرشحة وتابع الفجوات. يقتصر التحقق على النطاق المسجّل.',
      enHow: 'Open NFPA review from the administrator dashboard.',
      arHow: 'افتح مراجعة NFPA من لوحة المسؤول.'
    },
    {
      step: 7,
      badge: '07 · 100% OFFLINE PORTABLE HTML & USB SYNC',
      enTitle: '7. Air-Gapped / USB Offline Portability (Save Portable HTML + Sync Packet)',
      arTitle: '7. العمل الكامل بدون إنترنت (حفظ نسخة HTML محمولة + حزمة مزامنة USB)',
      enDesc: 'Click "💾 Save Portable HTML (App + Data)" to pack the entire application AND all current incidents, BA board, and closed roads into a single .html file for any offline PC/tablet, or exchange .json Field Sync Packets via USB.',
      arDesc: 'اضغط «💾 حفظ نسخة HTML محمولة (التطبيق + البيانات)» لحفظ التطبيق بالكامل مع جميع الحوادث وإغلاقات الطرق في ملف HTML واحد يعمل على أي جهاز بدون إنترنت.',
      enHow: 'Click "💾 Save Portable HTML (App + Data)" or "📡 Field Sync Packet" in the top bar.',
      arHow: 'اضغط «💾 حفظ نسخة HTML محمولة» أو «📡 حزمة مزامنة ميدانية» في الشريط العلوي.'
    }
  ];

  function openDemoGuideModal() {
    const ar = isAr();
    const m = modal(
      '<div class="row between wrap">' +
        '<div><h3>' + esc(t('demo_guide_title')) + '</h3><p class="muted sm">' + esc(t('demo_guide_sub')) + '</p></div>' +
        '<div class="row wrap">' +
          '<button type="button" class="btn sm" id="demoPrintBtn">' + esc(t('demo_print_guide')) + '</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:grid;gap:10px;margin-top:10px">' +
        DEMO_GUIDE_STEPS.map((s) =>
          '<div class="card" style="margin:0;background:var(--navy);border-inline-start:4px solid var(--accent)">' +
            '<div class="row between wrap">' +
              '<span class="bd bd-info">' + esc(s.badge) + '</span>' +
              '<button type="button" class="btn sm pri" data-demostep="' + s.step + '">' + esc(t('demo_run_step')) + '</button>' +
            '</div>' +
            '<h4 style="margin:6px 0 4px">' + esc(ar ? s.arTitle : s.enTitle) + '</h4>' +
            '<p class="muted sm" style="margin:0 0 6px">' + esc(ar ? s.arDesc : s.enDesc) + '</p>' +
            '<div style="font-size:12px;background:var(--card2);padding:6px 10px;border-radius:7px;border:1px solid var(--line)">' +
              '<b>💡 ' + (ar ? 'كيفية التنفيذ:' : 'How to Demo:') + '</b> ' + esc(ar ? s.arHow : s.enHow) +
            '</div>' +
          '</div>'
        ).join('') +
      '</div>' +
      '<div class="mact"><button type="button" class="btn pri" data-x="c">' + esc(t('close')) + '</button></div>',
      'wide'
    );
    const pb = $('#demoPrintBtn');
    if (pb) pb.onclick = () => {
      const dir = ar ? 'rtl' : 'ltr';
      const gHtml = '<!doctype html><html dir="' + dir + '"><head><meta charset="utf-8"><title>' + esc(t('demo_guide_title')) + '</title>' +
        '<style>body{font:13px/1.55 "Segoe UI",Tahoma,Arial,sans-serif;color:#111;margin:14mm;background:#fff}h1{font-size:19px;border-bottom:3px solid #ea580c;padding-bottom:6px;margin:0 0 12px}.step{border:1px solid #cbd5e1;border-inline-start:4px solid #ea580c;border-radius:8px;padding:10px 12px;margin-bottom:10px;page-break-inside:avoid}.bdg{display:inline-block;background:#e0f2fe;color:#0369a1;font-weight:700;font-size:11px;padding:2px 8px;border-radius:99px;margin-bottom:4px}h3{margin:2px 0 4px;font-size:14.5px}p{margin:0 0 6px;color:#334155}.how{background:#f8fafc;border:1px solid #cbd5e1;padding:6px 10px;border-radius:6px;font-size:12px}</style></head><body>' +
        '<h1>' + esc(t('demo_guide_title')) + '</h1>' +
        DEMO_GUIDE_STEPS.map((s) => '<div class="step"><span class="bdg">' + esc(s.badge) + '</span><h3>' + esc(ar ? s.arTitle : s.enTitle) + '</h3><p>' + esc(ar ? s.arDesc : s.enDesc) + '</p><div class="how"><b>' + (ar ? 'كيفية التنفيذ:' : 'How to Demo:') + '</b> ' + esc(ar ? s.arHow : s.enHow) + '</div></div>').join('') +
        '</body></html>';
      printHtml(gHtml, t('demo_guide_title'));
    };
    m.onclick = async (ev) => {
      if (ev.target.closest('[data-x=c]')) { closeModal(); return; }
      const sb = ev.target.closest('[data-demostep]');
      if (!sb) return;
      const st = Number(sb.dataset.demostep);
      closeModal();
      if (st === 1) {
        if (!A.prefs.demoLoaded) await loadDemo();
        playSound('siren', true);
        go('dashboard');
      } else if (st === 2) {
        go('map');
        playSound('road', true);
      } else if (st === 3) {
        go('ba');
        playSound('pass', true);
      } else if (st === 4) {
        if (A.launchSimScenario) A.launchSimScenario(0);
        else go('simulation');
      } else if (st === 5) {
        A.S.sub_tools = 'tank';
        go('tools');
      } else if (st === 6) {
        A.S.sub_equipment = 'nfpa';
        go('equipment');
      } else if (st === 7) {
        openSyncPacketModal();
      }
    };
  }
  A.openDemoGuideModal = openDemoGuideModal;

  /* ================= 60-Second Executive Live Walkthrough HUD ================= */
  const EXEC_TOUR_STOPS = [
    {
      route: 'dashboard',
      enTitle: '1/6 · Unified Command Dashboard & Live Telemetry',
      arTitle: '1/6 · لوحة القيادة الموحدة وشريط القياسات الحية',
      enTalk: 'Point to the top Shift Countdown pill, wind vector, real-time readiness KPIs, and 1-click ECC Wallboard Kiosk Mode (Alt+K). Everything runs 100% offline.',
      arTalk: 'أشِر إلى شارة عدّاد الوردية النشطة في الأعلى، متجه الرياح، مؤشرات الجاهزية الفورية، ووضع شاشة غرفة التحكم (ECC Wallboard) — كل ذلك يعمل 100% بدون إنترنت.',
      enAct: '🔊 Test Alert Siren', arAct: '🔊 اختبار صافرة الإنذار',
      actFn: () => { playSound('siren', true); toast(t('siren_triggered'), 'warn'); }
    },
    {
      route: 'shifts',
      enTitle: '2/6 · 4-Shift Rotation (Alpha–Delta) & 12h Auto-Archiving',
      arTitle: '2/6 · نظام الـ 4 ورديات (ألفا–دلتا) والأرشفة التلقائية كل 12 ساعة',
      enTalk: 'Show the 8-day Continental cycle (2 Morning 06–18, 2 Night 18–06, 4 Off), 4-Shift Scorecard, Dual-Commander Digital Signature Pad, Muster Headcount & NFPA 25 Impairments.',
      arTalk: 'استعرض دورة الـ 8 أيام (2 صباحي، 2 ليلي، 4 راحة)، بطاقة أداء الورديات الأربع، التوقيع الرقمي للقائدين، حصر نقاط التجمع، والأرشفة التلقائية للوثائق كل 12 ساعة.',
      enAct: '⚡ Auto-Register Shift Now', arAct: '⚡ تسجيل ملف الوردية الآن',
      actFn: async () => { const b = $('#shAutoRegNowBtn'); if (b) b.click(); }
    },
    {
      route: 'map',
      enTitle: '3/6 · Facility map',
      arTitle: '3/6 · خريطة المنشأة',
      enTalk: 'Select a site to review its pre-incident plan and predefined response.',
      arTalk: 'اختر موقعاً لمراجعة خطة ما قبل الحادث والاستجابة المحددة مسبقاً.',
      enAct: 'Open tank plan', arAct: 'فتح خطة الخزان',
      actFn: () => { location.hash='#/map?site66=TK-02&plan=PIP'; }
    },
    {
      route: 'ba',
      enTitle: '4/6 · ISO Code-128B & 2D QR SCBA Barcode Studio + Map Locator',
      arTitle: '4/6 · استوديو باركود SCBA (Code-128B و QR) والعرض بالخريطة',
      enTalk: 'Show the ISO Code-128B 1D/2D Smart Tag with Shift Stamp, Optical Camera Scanner HUD, Check-In/Exit toggle, and 1-click "See on Map" recorded locations.',
      arTalk: 'استعرض بطاقة الباركود الاحترافية (Code-128B و QR) المختومة بالوردية، نافذة المسح بالكاميرا، القوالب الفورية، وزر «عرض بالخريطة» لتتبع الإطفائي.',
      enAct: '⚡ Demo Laser Scan (BA-01)', arAct: '⚡ محاكاة مسح باركود (BA-01)',
      actFn: () => { const b = document.querySelector('[data-quickscan]'); if (b) b.click(); }
    },
    {
      route: 'fleet',
      enTitle: '5/6 · Fleet and shift crew',
      arTitle: '5/6 · الأسطول وطاقم المناوبة',
      enTalk: 'Review vehicle checks and crew assignments before opening the facility map.',
      arTalk: 'راجع فحوص الآليات وتوزيع الطاقم قبل فتح خريطة المنشأة.',
      enAct: 'Open facility map', arAct: 'فتح خريطة المنشأة',
      actFn: () => { go('map'); }
    },
    {
      route: 'tools',
      enTitle: '6/6 · 9 NFPA Calculators, Live Drills & Portable Offline HTML',
      arTitle: '6/6 · 9 حاسبات هندسية (NFPA)، التمارين الحية، والنسخة المحمولة',
      enTalk: 'Conclude with Tank/Bund Foam (NFPA 11), Pump EPDP, Thermal Radiation (1-click plot to map), 8 Graded Quizzes, and 1-click Bilingual PDF/Excel Reports.',
      arTalk: 'اختم العرض بحاسبة رغوة الخزانات (NFPA 11)، ضغط المضخات EPDP، رسم الإشعاع الحراري على الخريطة، 8 اختبارات قيادية، والتقارير الرسمية ثنائية اللغة.',
      enAct: '📋 Supervisor Briefing Pack', arAct: '📋 حزمة إيجاز المشرف',
      actFn: () => { if (A.reportFor) A.reportFor('supbrief'); }
    }
  ];

  let _tourIdx = -1;
  let _tourTimer = null;
  let _tourAuto = false;

  function stopExecutiveLiveTour(completed) {
    if (_tourTimer) { clearInterval(_tourTimer); _tourTimer = null; }
    _tourAuto = false;
    _tourIdx = -1;
    const hud = document.getElementById('execTourHud');
    if (hud) hud.remove();
    if (completed) toast(t('tour_done_toast'), 'ok');
  }

  function renderExecutiveTourHud() {
    if (_tourIdx < 0 || _tourIdx >= EXEC_TOUR_STOPS.length) return;
    const st = EXEC_TOUR_STOPS[_tourIdx];
    const ar = isAr();
    const pct = Math.round(((_tourIdx + 1) / EXEC_TOUR_STOPS.length) * 100);
    let hud = document.getElementById('execTourHud');
    if (!hud) {
      hud = document.createElement('div');
      hud.id = 'execTourHud';
      hud.style.cssText = 'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:9999;width:min(780px,94vw);background:rgba(10,20,36,0.96);backdrop-filter:blur(12px);border:2px solid var(--accent);border-radius:14px;padding:12px 16px;box-shadow:0 18px 46px rgba(0,0,0,0.75);color:var(--ink)';
      document.body.appendChild(hud);
    }
    hud.innerHTML =
      '<div style="height:4px;background:#1e3a5f;border-radius:99px;overflow:hidden;margin-bottom:8px"><div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#ea580c,#38bdf8);transition:width .3s"></div></div>' +
      '<div class="row between wrap" style="gap:8px;align-items:flex-start">' +
        '<div style="flex:1;min-width:min(100%,240px)">' +
          '<div style="font-size:11px;font-weight:800;color:var(--accent)">' + esc(t('tour_title')) + '</div>' +
          '<b style="font-size:15px;display:block;margin:2px 0;color:#fff">' + esc(ar ? st.arTitle : st.enTitle) + '</b>' +
          '<p style="margin:0;font-size:12.5px;color:#cbd5e1;line-height:1.45">' + esc(ar ? st.arTalk : st.enTalk) + '</p>' +
        '</div>' +
        '<button type="button" class="btn sm" id="tourCloseBtn" style="min-height:26px;padding:2px 8px">✕</button>' +
      '</div>' +
      '<div class="row between wrap" style="margin-top:10px;padding-top:8px;border-top:1px solid #1e3a5f;gap:8px">' +
        '<div class="row wrap" style="gap:6px">' +
          '<button type="button" class="btn sm" id="tourActBtn" style="border-color:var(--blue);color:var(--blue)">' + esc(ar ? st.arAct : st.enAct) + '</button>' +
          '<button type="button" class="btn sm" id="tourAutoBtn">' + esc(t(_tourAuto ? 'tour_pause' : 'tour_auto')) + '</button>' +
        '</div>' +
        '<div class="row wrap" style="gap:6px">' +
          '<button type="button" class="btn sm" id="tourPrevBtn"' + (_tourIdx === 0 ? ' disabled' : '') + '>' + esc(t('tour_prev')) + '</button>' +
          '<button type="button" class="btn sm pri" id="tourNextBtn">' + esc(t(_tourIdx === EXEC_TOUR_STOPS.length - 1 ? 'tour_finish' : 'tour_next')) + '</button>' +
        '</div>' +
      '</div>';

    const cb = $('#tourCloseBtn'); if (cb) cb.onclick = () => stopExecutiveLiveTour(false);
    const ab = $('#tourActBtn'); if (ab) ab.onclick = () => { if (st.actFn) st.actFn(); };
    const pb = $('#tourPrevBtn'); if (pb) pb.onclick = () => goExecutiveTourStep(_tourIdx - 1);
    const nb = $('#tourNextBtn'); if (nb) nb.onclick = () => { if (_tourIdx >= EXEC_TOUR_STOPS.length - 1) stopExecutiveLiveTour(true); else goExecutiveTourStep(_tourIdx + 1); };
    const aub = $('#tourAutoBtn');
    if (aub) {
      aub.onclick = () => {
        _tourAuto = !_tourAuto;
        if (_tourTimer) { clearInterval(_tourTimer); _tourTimer = null; }
        if (_tourAuto) {
          _tourTimer = setInterval(() => {
            if (_tourIdx >= EXEC_TOUR_STOPS.length - 1) stopExecutiveLiveTour(true);
            else goExecutiveTourStep(_tourIdx + 1);
          }, 10000);
        }
        renderExecutiveTourHud();
      };
    }
  }

  async function goExecutiveTourStep(idx) {
    if (idx < 0 || idx >= EXEC_TOUR_STOPS.length) return;
    _tourIdx = idx;
    const st = EXEC_TOUR_STOPS[idx];
    if (st.route === 'tools') A.S.sub_tools = 'tank';
    if (route() !== st.route) go(st.route);
    else await render();
    setTimeout(renderExecutiveTourHud, 80);
  }

  async function startExecutiveLiveTour(startIdx) {
    await goExecutiveTourStep(typeof startIdx === 'number' ? startIdx : 0);
  }
  A.startExecutiveLiveTour = startExecutiveLiveTour;
  A.hooks.push((ev) => { if ((ev === 'render' || ev === 'look') && _tourIdx >= 0) renderExecutiveTourHud(); });

  /* ================= events ================= */
  function bindEvents() {
    document.addEventListener('click', async (ev) => {
      // Signing out removes the shell before the click bubbles to document.
      if(!A.access635.active())return;
      const el = ev.target.closest('[data-act],[data-lang],[data-sub],[data-chipst],[data-open-inc],[data-apptab],[data-apppick],[data-appall],[data-appreset],[data-appprint],[data-appsign]');
      if (!el) { const mo = ev.target.closest('#more'); if (!mo && !ev.target.closest('[data-act=more]')) $('#more').hidden = true; return; }
      const vehicleKey=el.dataset.apptab||el.dataset.apppick||el.dataset.appreset||el.dataset.appsign||el.dataset.appprint;
      if(vehicleKey&&!A.access635.checkVehicle(vehicleKey))return deny();
      if((el.dataset.appsign||el.dataset.appreset)&&A.prefs.role==='firefighter')return deny();
      if (el.dataset.apptab) { A.S.sub_equipment = el.dataset.apptab; return render(); }

      if (el.dataset.apppick) {
        const appId = el.dataset.apppick, idx = el.dataset.idx, stVal = el.dataset.st;
        if(!canVehicle692())return deny();
        const st=getAppChecklistState();
        A.S.vehicleDraft={appId,period:st.period,notes693:$('#handover693')?.value||'',inspector:$('#appInspector').value,next:$('#vehicleNext').value};
        st[appId+'_'+idx]=stVal;saveAppChecklistState();return render();

      }
      if (el.dataset.appreset) {
        if(!canVehicle692())return deny();
        A.S.vehicleDraft=null;
        const appId = el.dataset.appreset, cfg = APPARATUS_CONFIGS[appId];
        if (cfg) { const st = getAppChecklistState(); cfg.compartments.forEach((_, idx) => { delete st[appId + '_' + idx];delete st[appId+'_qty_'+idx]; }); saveAppChecklistState(); return render(); }
      }
      if (el.dataset.appprint) {
        printApparatusChecklist(el.dataset.appprint); return;
      }
      if (el.dataset.appsign) {
        const appId = el.dataset.appsign, cfg = APPARATUS_CONFIGS[appId];
        if (cfg) {
          const st = getAppChecklistState();
          if(!canVehicle692())return deny();
          if(el.disabled)return;
          const checks=cfg.compartments.map((c,i)=>({item:c.itemEn,itemAr:c.itemAr,result:st[appId+'_'+i],qty:st[appId+'_qty_'+i]??c.qty}));
          if(st.period!==el.dataset.period || checks.some(c=>!['ok','warn','fail'].includes(c.result)))
            return toast(isAr()?'سجّل نتيجة كل بند في الفترة الحالية':'Record every item in the current shift','bad');
          const inspector=$('#appInspector').value.trim(),next=$('#vehicleNext').value;
          if(!inspector||next<=today())return toast(isAr()?'أدخل اسم الفاحص وموعد الفحص القادم':'Enter the inspector and a future inspection date','bad');
          el.disabled=true;
          try {
            const match=A.fleet.match(cfg,await DB.all('equipment'));
            if(match.ambiguous)throw Error(isAr()?'تكرار في أرقام المركبات':'Ambiguous vehicle identifiers');
            let eq=match.asset;
            if(!eq)eq=await DB.put('equipment',{vehicle693:appId,eqId:cfg.code,name:isAr()?cfg.nameAr:cfg.nameEn,category:cfg.category,location:cfg.location,qty:1,status:'unverified'});
            const result=checks.some(c=>c.result==='fail')?'fail':checks.some(c=>c.result==='warn')?'obs':'pass';
            await DB.put('inspections',{period693:st.period,crew693:getAppCrewState()[appId],handover693:$('#handover693')?.value.trim()||'',assetId:eq.id,demo:!!eq.demo,type:'equipment',area:cfg.code,ref:nextAutoNo('INS',A.cache.inspections,'ref'),
              date:today(),next,inspector,result,vehicleChecks:checks,findings:checks.filter(c=>c.result!=='ok').map(c=>c.item+' · '+c.result).join(', ')||t('e_inspResult_pass')});
            await logAct('apparatus-inspection',cfg.code+' · '+result+' · '+inspector);
            checks.forEach((_,i)=>{delete st[appId+'_'+i];delete st[appId+'_qty_'+i];});
            saveAppChecklistState();A.S.vehicleDraft=null;
            toast(t('saved'),'ok');await refresh();
          } catch(err){el.disabled=false;toast(err.message,'bad');}
          return;

        }
      }
      if (el.dataset.lang) { A.prefs.lang = A.S.lang = el.dataset.lang; await savePrefs(); applyLook(); return render(); }
      if (el.dataset.sub) { const [v, s] = el.dataset.sub.split(':'); if(v==='ba'&&s==='scan')A.S.baScanMode='in'; A.S['sub_' + v] = s; return render(); }
      if (el.dataset.chipst !== undefined) { const st = A.S.f_equipment = A.S.f_equipment || { q: '', status: '', cat: '' }; st.status = st.status === el.dataset.chipst ? '' : el.dataset.chipst; return render(); }
      if (el.dataset.openInc) { A.S.openInc = el.dataset.openInc; A.S.keepInc = true; if (route() === 'incidents') render(); return; }
      const k = el.dataset.k, id = el.dataset.id;
      if(['cres','syncpkt','syncpull','syncnow','savesync','wipe','demo','rmdemo'].includes(el.dataset.act)&&!admin69())return deny();
      if(['baform','batestalarm','baexit','baevac','bamayday','baclearmayday','parconfirm'].includes(el.dataset.act)&&!can('ba'))return deny();
      switch (el.dataset.act) {

        case 'asset64': return A.assets.handle(el);
        case 'theme': A.prefs.theme = A.prefs.theme === 'dark' ? 'light' : A.prefs.theme === 'light' ? 'field' : 'dark'; await savePrefs(); applyLook(); render(); break;
        case 'splitmap': A.S.splitMap = !A.S.splitMap; render(); break;
        case 'reset-review': A.S['f_'+k]={q:'',cat:'',status:''}; return render();
        case 'wallboard': A.S.wallboard = !A.S.wallboard; render(); break;
        case 'portable': await exportPortableHtml(); break;
        case 'syncpkt': openSyncPacketModal(); break;
        case 'demoguide': openDemoGuideModal(); break;
        case 'livetour': startExecutiveLiveTour(0); break;
        case 'more': { const mo = $('#more'); mo.hidden = !mo.hidden; mo.innerHTML = nav691(route()); break; }
        case 'search': openSearch(); break;
        case 'notif': openNotif(); break;
        case 'goset': A.S.sub_settings = 'sync'; go('settings'); break;
        case 'new': if (k === 'incidents') A.S.openInc = null; openForm(k); break;
        case 'edit': openForm(k, id); break;
        case 'del': await delRec(k, id); break;
        case 'csv': exportModule(k); break;
        case 'open': A.S.openInc = id; render(); break;
        case 'incback': A.S.openInc = null; render(); break;
        case 'incst': {
          const i = rec('incidents', id); if (!can('incidents')) return deny();
          const fresh=await DB.get('incidents',id);
          if(!fresh||fresh.rev!==i.rev)return toast(t('err_conflict'),'bad');
          if(el.dataset.s===fresh.status)break;
          if(el.dataset.s==='closed')fresh.closure=$('#closure')?.value.trim()||fresh.closure;
          let cur;
          try{cur=A.ic626.transition(fresh,el.dataset.s)}catch(error){return toast(error.message,'bad')}
          await DB.put('incidents',cur); await logAct('status', cur.no + ' → ' + el.dataset.s); await refresh(); break;
        }
        case 'saveclosure': { const cur = await DB.get('incidents', id); cur.closure = $('#closure').value.trim(); await DB.put('incidents', cur, { force: true }); await logAct('closure', cur.no); toast(t('saved'), 'ok'); await refresh(); break; }
        case 'increp': A.reportFor && A.reportFor('incident', id); break;
        case 'baform': baForm(); break;
        case 'bamute': A.S.baMuted = !A.S.baMuted; A.prefs.soundOn = !A.S.baMuted; await savePrefs(); renderTop(); render(); break;
        case 'testsiren': playSound('siren', true); toast(t('siren_triggered'), 'warn'); break;
        case 'soundtoggle': {
          const on = (A.prefs.soundOn === false || A.S.baMuted);
          A.prefs.soundOn = on;
          A.S.baMuted = !on;
          await savePrefs();
          if (on) playSound('road', true);
          renderTop();
          if (route() === 'ba') render();
          break;
        }
        case 'batestalarm': playSound('pass', true); break;
        case 'babadge': { const br = rec('ba', id); if (br) openBaLocationQrModal(br); break; }
        case 'bamap': { if (A.focusBaOnMap) A.focusBaOnMap(id); else go('map'); break; }
        case 'bamapall': { if (A.focusAllBaOnMap) A.focusAllBaOnMap(); else go('map'); break; }
        case 'baevac':
        case 'baexit': {
          const r=await DB.get('ba',id);
          if(!r||r.actualExit)break;
          const recall=el.dataset.act==='baevac';
          if(recall&&r.recall647)break;
          const msg=recall?(isAr()?'تسجيل الاستدعاء فقط. لا يُرسل نداء ولا يسجّل الخروج.':'Log recall only. No transmission or exit.'):
            (isAr()?'تأكيد خروج الفرد من منطقة البلاغ':'Confirm the person has exited the incident area');
          if(!await confirmBox(msg+' · '+r.setId+' · '+r.wearer)||!can('ba'))break;
          try{
            if(recall)r.recall647=Date.now();else r.actualExit=nowLocal();
            await DB.put('ba',r);
            if(!recall)await A.ic626.baExit(r);
            await logAct(recall?'ba-evac-recall':'ba-exit',r.setId+' '+r.wearer);
            await refresh()
          }catch(e){toast(e.message,'bad')}
          break;
        }
        case 'scbacalc': A.S.sub_tools = 'scba'; go('tools'); break;
        case 'ergmodal': openErgModal(); break;
        case 'nfpacapa': {
          const due = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
          A.prefill = { title: '[' + el.dataset.code + '] ' + el.dataset.txt.slice(0, 90), kind: 'corrective', source: el.dataset.code + ' Self-Audit', due, status: 'open' };
          openForm('actions');
          break;
        }
        case 'launchsim': {
          const scIdx = Number(el.dataset.sc) || 0;
          if (A.launchSimScenario) A.launchSimScenario(scIdx);
          else go('simulation');
          break;
        }
        case 'launchquiz': {
          const qzIdx = Number(el.dataset.qz) || 0;
          if (A.launchSimQuiz) A.launchSimQuiz(qzIdx);
          else go('simulation');
          break;
        }
        case 'engine': A.engineGo && A.engineGo(el.dataset.el); break;
        case 'demo': await loadDemo(); break;
        case 'rmdemo': await removeDemo(); break;
        case 'saveset': {
          const P = A.prefs; P.lang = $('#s_lang').value; P.theme = $('#s_theme').value; P.dateFmt = $('#s_df').value; P.timeFmt = $('#s_tf').value; P.units = $('#s_un').value;
          $$('[data-nf]').forEach((c) => { P.notif[c.dataset.nf] = c.checked; }); A.S.lang = P.lang; await savePrefs(); applyLook(); toast(t('saved'), 'ok'); render(); break;
        }
        case 'resetprefs': if (await confirmBox(t('confirm_reset_prefs'))) { const keep = { id: 'prefs', lastBackup: A.prefs.lastBackup, migrated: A.prefs.migrated, role: A.prefs.role, pinHash: A.prefs.pinHash, pinSalt: A.prefs.pinSalt }; A.prefs = Object.assign({}, DEFAULTS, keep); A.S.lang = A.prefs.lang; await savePrefs(); applyLook(); render(); } break;

        case 'backup': await backupNow(); break;
        case 'savebd': A.prefs.backupDays = Math.max(1, Number($('#s_bd').value) || 7); await savePrefs(); toast(t('saved'), 'ok'); break;
        case 'wipe': if (await confirmBox(t('confirm_wipe'), 'DELETE')) { const snap = await DB.exportAll(); download('frmcc-v6-pre-wipe-snapshot-' + Date.now() + '.json', JSON.stringify(snap), 'application/json'); for (const s of DB.BACKUP_STORES) if (s !== 'settings') await DB.clear(s); await DB.log('wipe', 'all operational data (snapshot downloaded)'); await refresh(); } break;
        case 'savesync': {
          const rawUrl = $('#s_su').value.trim();
          if (rawUrl) {
            let validUrl = false;
            try {
              const u = new URL(rawUrl);
              const h = u.hostname;
              validUrl = u.protocol === 'https:' || (u.protocol === 'http:' && (h === 'localhost' || h === '127.0.0.1' || /^192\.168\.\d{1,3}\.\d{1,3}$/.test(h) || /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)));
            } catch (err) { validUrl = false; }
            if (!validUrl) { toast(t('err_url') || 'Invalid Sync URL (use https:// or local LAN http://)', 'bad'); break; }
          }
          A.prefs.syncUrl = rawUrl; if ($('#s_st')) A.prefs.syncToken = $('#s_st').value.trim(); A.sync.state = navigator.onLine ? 'online' : 'offline'; await savePrefs(); connectLiveSync(); toast(t('saved'), 'ok'); renderTop(); render(); break;
        }
        case 'syncnow': await syncNow(); render(); break;
        case 'cres': {
          const c=A.cache.conflicts.find(x=>x.id===id);if(!c)break;
          const choice=el.dataset.w;
          if(!await confirmBox(t(choice==='local'?'keep_local':'take_incoming')+' · '+c.store+' · '+c.rid))break;
          if(!admin69())return deny();
          try {
            await DB.resolve69(id,choice);
            if(c.store==='station')resetStationCache();
            await logAct('conflict',c.store+' '+c.rid+' '+choice);
          }catch(err){toast(err.message==='CONFLICT'?t('err_conflict'):err.message,'bad')}
          await refresh();break;
        }

        case 'install': if (A.installEvt) { A.installEvt.prompt(); } else toast(t('install_hint'), 'info'); break;
        case 'checkupdate': if ('serviceWorker' in navigator) { const rg = await navigator.serviceWorker.getRegistration(); if (rg) { await rg.update(); toast(t('update_checked'), 'info'); } else toast(t('sw_notyet'), 'info'); } break;
        case 'applyupdate': { const rg = await navigator.serviceWorker.getRegistration(); if (rg && rg.waiting) rg.waiting.postMessage({ type: 'SKIP_WAITING' }); break; }
        case 'kiosk': { const isKiosk = document.body.classList.toggle('kiosk-mode'); toast(t(isKiosk ? 'kiosk_btn' : 'kiosk_exit'), 'info'); render(); break; }
        case 'shortcuts': { openShortcutsModal(); break; }
        case 'verifyaudit': {
          const res = await DB.verifyAuditChain();
          if (res.valid) toast(t('audit_chain_ok', { v: res.verified, h: (res.headHash || '').slice(0, 12) }), 'ok');
          else toast(t('audit_chain_bad', { id: res.brokenAt }), 'bad');
          break;
        }
        case 'encbackup': { await backupEncrypted(); break; }
        case 'syncpull': { await syncPull(); break; }
        case 'ics214': { A.reportFor && A.reportFor('ics214', id); break; }
        case 'handover': { A.reportFor && A.reportFor('handover'); break; }
        case 'supbrief': { A.reportFor && A.reportFor('supbrief'); break; }
        case 'increplay': { if (A.startIncidentReplay) A.startIncidentReplay(id); else go('map'); break; }
        case 'incassign': {
          const eqId = $('#incEqPick') ? $('#incEqPick').value : '';
          if (!eqId) break;
          const inc = rec('incidents', id);
          const eq = rec('equipment', eqId);
          if (!inc || !eq) break;
          if(!can('incidents')||inc.status==='closed'||A.ic626.busy('').has('u:'+eqId)||effStatus(eq)!=='available')break;
          inc.assignedEq = (inc.assignedEq || []).concat([eqId]);
          await DB.put('incidents', inc, { force: true });
          eq.status = 'inuse';
          eq.assignedInc = inc.id;
          await DB.put('equipment', eq, { force: true });
          await addTimeline(inc, 'note', { note: 'Apparatus Assigned: ' + eq.eqId + ' ' + eq.name });
          await logAct('resource-assign', inc.no + ' → ' + eq.eqId);
          toast(t('inc_res_assigned_toast', { n: eq.eqId + ' ' + eq.name }), 'ok');
          await refresh();
          break;
        }
        case 'increlease': {
          const eqId = el.dataset.eq;
          const inc = rec('incidents', id);
          const eq = rec('equipment', eqId);
          if (!inc || !eq) break;
          if(!can('incidents')||eq.assignedInc!==inc.id)break;
          inc.assignedEq = (inc.assignedEq || []).filter((x) => x !== eqId);
          await DB.put('incidents', inc, { force: true });
          if(eq.status==='inuse')eq.status = 'available';
          delete eq.assignedInc;
          await DB.put('equipment', eq, { force: true });
          await addTimeline(inc, 'note', { note: 'Apparatus Released: ' + eq.eqId + ' ' + eq.name });
          await logAct('resource-release', inc.no + ' ← ' + eq.eqId);
          toast(t('inc_res_released_toast', { n: eq.eqId + ' ' + eq.name }), 'ok');
          await refresh();
          break;
        }
        case 'bamayday': {
          const br = await DB.get('ba', id);
          if (!br) break;
          br.mayday = true;
          await DB.put('ba', br, { force: true });
          playSound('siren', true);
          await logAct('mayday-declare', br.setId + ' ' + br.wearer);
          toast(t('ba_mayday_toast', { n: br.wearer }), 'bad');
          await refresh();
          break;
        }
        case 'baclearmayday': {
          const br = await DB.get('ba', id);
          if (!br) break;
          br.mayday = false;
          await DB.put('ba', br, { force: true });
          await logAct('mayday-clear', br.setId + ' ' + br.wearer);
          toast(t('saved'), 'ok');
          await refresh();
          break;
        }
        case 'parconfirm': {
          const active = baRows().filter(x => x.inside);
          if (!active.length) break;
          const at = Date.now();
          const marks = Object.fromEntries(active.map(({r}) => [r.id,{entry:r.entry,at}]));
          try { localStorage.setItem('station650.par.confirmed', JSON.stringify(marks)); }
          catch { toast(isAr()?'تعذر حفظ الحصر':'Could not save roll call','bad'); break; }
          await logAct('par-rollcall', JSON.stringify({at,entries:Object.keys(marks)}));
          toast(t('par_logged_toast'), 'ok');
          render();
          break;
        }

        default: break;
      }
    });
    document.addEventListener('input', (e) => {
      const q = e.target.dataset && e.target.dataset.q;
      if (q) {
        (A.S['f_' + q] = A.S['f_' + q] || { status: '', cat: '' }).q = e.target.value;
        clearTimeout(A.qt);
        A.qt = setTimeout(async () => {
          const pos = e.target.selectionStart;
          await render();
          const n = $('[data-q="' + q + '"]');
          if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) { /* search input */ } }
        }, 160);
      }
      if (e.target && e.target.dataset && e.target.dataset.appqty) {
        if(!canVehicle692()||!A.access635.checkVehicle(e.target.dataset.appqty))return;
        const appId = e.target.dataset.appqty, idx = e.target.dataset.idx;
        const st = getAppChecklistState();
        st[appId + '_qty_' + idx] = e.target.value;
        saveAppChecklistState();
      }
    });
    document.addEventListener('change', async (e) => {
      const d = e.target.dataset;
      if((d.restore!==undefined||['s_st','s_alert'].includes(e.target.id))&&!admin69())return deny();
      if (d.baloc) {
        if(!can('ba'))return deny();
        const br = await DB.get('ba', d.baloc);
        if (br) { br.location = e.target.value; await DB.put('ba', br, { force: true }); await logAct('ba-location', br.setId + ' → ' + br.location); toast(t('saved'), 'ok'); await refresh(); }
        return;
      }
      if (d.appqty) {
        if(!canVehicle692()||!A.access635.checkVehicle(d.appqty))return;
        const appId = d.appqty, idx = d.idx;
        const st = getAppChecklistState();
        st[appId + '_qty_' + idx] = e.target.value.trim();
        saveAppChecklistState();
        return;
      }
      if (d.fs) { (A.S['f_' + d.fs] = A.S['f_' + d.fs] || { q: '', cat: '' }).status = e.target.value; render(); }
      else if (d.fc) { (A.S['f_' + d.fc] = A.S['f_' + d.fc] || { q: '', status: '' }).cat = e.target.value; render(); }
      else if (d.restore === 'encrypted') { if (e.target.files[0]) await restoreEncryptedFile(e.target.files[0]); e.target.value = ''; }
      else if (d.restore !== undefined) { if (e.target.files[0]) await restoreFile(e.target.files[0], d.restore); e.target.value = ''; }
      else if (e.target.id === 's_st') { A.prefs.syncToken = e.target.value.trim(); await savePrefs(); }
      else if (e.target.id === 's_pari') { if(!can("ba"))return deny(); A.prefs.parInterval = Math.max(5, Number(e.target.value) || 15); await savePrefs(); }
      else if (e.target.id === 's_alert') { A.prefs.alertLvl = e.target.value==='auto' ? null : Number(e.target.value); if (A.prefs.alertLvl >= 2) playSound('siren'); await savePrefs(); renderTop(); }
    });
    document.addEventListener('keydown', (e) => {
      if (!A.access635.active())return;
      if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); $('#more').hidden = true; }
      if(e.altKey&&e.key==='1'){e.preventDefault();go('dashboard')}
    });
    window.addEventListener('hashchange', async () => {
      if (!A.S.keepInc) A.S.openInc = null;
      A.S.keepInc = false;
      render();
    });
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); A.installEvt = e; });
    setInterval(tickClocks, 1000);
    setInterval(() => { const v = route(); if ((v === 'ba' && A.S.sub_ba!=='scan') || v === 'dashboard') { if ($('#modal').hidden && !(document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) render(); } renderTop(); }, 30000);
  }
  A.openForm = openForm;

  /* ================= service worker ================= */
  function registerSW() {
    if (!('serviceWorker' in navigator) || !document.querySelector('link[rel="manifest"][href="manifest.json"]')) return;
    if (!(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) { A.swNote = 'insecure'; return; }
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('service-worker.js').then((reg) => {
      const watch = (w) => { w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { A.swWaiting = true; renderTop(); } }); };
      if (reg.waiting && navigator.serviceWorker.controller) { A.swWaiting = true; }
      reg.addEventListener('updatefound', () => reg.installing && watch(reg.installing));
    }).catch((e) => { A.swNote = e.message; });
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadController || reloading) return; reloading = true; location.reload(); });
  }

  /* ================= start ================= */
  A.start = async function () {
    if (!A._cleanTemplateHtml) {
      try {
        const clone = document.documentElement.cloneNode(true);
        const oldEmb = clone.querySelector('#v5EmbeddedState');
        if (oldEmb) oldEmb.remove();
        const bodyEl = clone.querySelector('body');
        const scripts = Array.from(bodyEl.querySelectorAll('script'));
        bodyEl.innerHTML = '<div id="root"><p style="padding:2rem;font-family:system-ui">Loading… / جارٍ التحميل…</p></div>\n' +
          scripts.map((s) => s.outerHTML).join('\n');
        A._cleanTemplateHtml = '<!doctype html>\n' + clone.outerHTML;
      } catch (e) { /* ignore */ }
    }
    try {
      await DB.open();
    } catch (e) { /* DB.open now auto-falls back to localStorage/in-memory */ }
    await loadPrefs();
    A.prefs.role='readonly';
    const login635=await A.access635.enter(async pin=>await hashPin(pin,hex2buf(A.prefs.pinSalt))===A.prefs.pinHash);
    let restoredEmbCount = 0;
    if (login635.role==='admin' && window.__EMBEDDED_V5_STATE__ && typeof window.__EMBEDDED_V5_STATE__ === 'object') {
      const emb = window.__EMBEDDED_V5_STATE__;
      if (emb.snapshotId && lsGet('station650.lastEmbeddedSnap', '') !== emb.snapshotId) {
        try {
          if (emb.backup && emb.backup.data) {
            const r = await DB.importBackup(emb.backup, 'merge');
            restoredEmbCount = (r && r.added) || 0;
          }
          if (emb.prefs) {
            Object.assign(A.prefs, DB.portablePrefs(emb.prefs));
            A.S.lang = A.prefs.lang;
            await savePrefs();
          }
          if (emb.nfpaAudit) {
            A.S.nfpaAudit = emb.nfpaAudit;
            lsSet('station650.nfpaAudit', JSON.stringify(A.S.nfpaAudit));
          }
          if (emb.mapState && A.applyMapStateSnapshot) {
            A.applyMapStateSnapshot(emb.mapState);
          }
          lsSet('station650.lastEmbeddedSnap', emb.snapshotId);
        } catch (e) { /* ignore */ }
      }
    }
    A.prefs.role=login635.role;A.prefs.person634=login635.profile?.id||'';A.prefs.exercise634=false;
    A.S.baScanMode='in';A.S.sub_ba='live';A.S.sub_equipment=login635.profile?.vehicle||'firetruck';
    shell(); applyLook(); bindEvents(); registerSW();
    try {
      const added=A.staff.demoRoster();
      if(added)await logAct('staff-demo-roster',String(added));
    } catch(err){toast(err.message,'bad')}
    try {
      const savedPfp = await DB.get('settings', 'custom_pfp');
      if (savedPfp && savedPfp.map && typeof savedPfp.map === 'object') {
        A.S.customPfp = savedPfp.map;
        lsSet('station650.customPfp', JSON.stringify(savedPfp.map));
      }
    } catch (e) { /* ignore */ }
    connectLiveSync();
    await load();
    A.S.preview634=login635.preview?A.desks634.activeKey():'';
    A.prefs.exercise634=login635.preview&&!A.S.preview634;
    await render();
    if (restoredEmbCount > 0) toast(t('portable_restored', { n: restoredEmbCount }), 'ok');
    A.ready = true;
  };
  window.addEventListener('load', () => A.start());
})();
