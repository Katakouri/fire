# Fire Rescue Mobile Command Center V5
## مركز القيادة المتنقل للإطفاء والإنقاذ – الإصدار الخامس (V5)

**Professional Bilingual (Arabic RTL & English LTR) Offline-First Emergency Management, Industrial Fire Safety & LNG Incident Command Platform.**

---

## 1. Overview

**Fire Rescue Mobile Command Center V5** is a complete architectural upgrade of **Fire Rescue Mobile Command Center V4** (`Fire_Rescue_Mobile_Command_Center_v4.html`). It preserves the Khor Samar LNG facility map geometry, equipment identifiers (`HYD-01`..`HYD-06`, `MON-01`..`MON-04`, `FWP-01`..`FWP-03`, `ESD-01`..`ESD-04`), road routing, NFPA 704 hazmat diamond cards, and NFPA 11 high/low-expansion foam calculator, while upgrading the platform into a modular, offline-first Progressive Web Application (PWA) backed by **IndexedDB (`frmcc-v5`)**. Worker tracking, muster roll calls, and worker evacuation simulation are not part of V5.

### Two Delivered Editions

1. **Modular Offline-First PWA (`app/` — primary deliverable)**
   - Service Worker precaching, installable desktop/mobile PWA, 17 IndexedDB stores (`frmcc-v5`, schema v4), SHA-256 & AES-256-GCM verified backups, O(1) hash-chained audit trail, conflict-safe sync queue, bilingual Arabic/English reports, and automatic V4-to-V5 data migration.
2. **Standalone Single-File Edition (`dist/Fire_Rescue_Mobile_Command_Center_v5.html`)**
   - Self-contained build of the same sources for environments where running a local HTTP server is not possible (opens directly from `file://`; no Service Worker / install support). It is generated, never edited by hand.

---

## 2. Project Structure & Engineering Workflow

```text
0-Fire_Rescue_Platform/
├── app/
│   ├── assets/                 # PWA icons (icon-192.png, icon-512.png, icon-maskable-512.png, icon.svg)
│   ├── css/
│   │   └── styles.css          # Industrial DCS/EOC themes (dark, light, field) & RTL/LTR responsive CSS
│   ├── js/
│   │   ├── app.js              # Core UI shell, ICS-207, SCBA QR control board, & shift checklists
│   │   ├── database.js         # IndexedDB (frmcc-v5), O(1) SHA-256 audit chain, & AES-256-GCM backups
│   │   ├── engine.js           # SVG CAD/GIS facility map, Dijkstra routing, 3-hydrant relay & plume dispersion
│   │   ├── reports.js          # ICS-201, ICS-214, Shift Handover, & AAR PDF/print/Excel/CSV/JSON generators
│   │   ├── tools.js            # NFPA 11 foam, API 2021 tank cooling, EPDP pump, SCBA & radiation calculators
│   │   ├── translations-ar.js  # Complete Arabic (RTL) localization dictionary (940 keys)
│   │   └── translations-en.js  # Complete English (LTR) localization dictionary (940 keys)
│   ├── legacy/
│   │   ├── v4-engine.html      # Preserved Khor Samar LNG SVG map & simulation (source of truth)
│   │   └── v4-engine-inline.js # GENERATED from v4-engine.html (iframe srcdoc loader)
│   ├── index.html              # Modular application entry point
│   ├── manifest.json           # PWA web app manifest
│   └── service-worker.js       # Offline cache-first service worker (frmcc-v5.2.0)
├── dist/
│   └── Fire_Rescue_Mobile_Command_Center_v5.html  # GENERATED standalone single-file portable bundle
├── docs/
│   ├── MIGRATION.md            # V4 localStorage / JSON -> V5 IndexedDB specification
│   └── TEST_REPORT.md          # Verification matrix (PASS / FAIL / NOT TESTED)
├── scripts/
│   ├── build-legacy-inline.cjs # v4-engine.html -> app/legacy/v4-engine-inline.js
│   ├── build-bundle.cjs        # Compiles modular app/ into standalone dist/ HTML
│   ├── sync-server.cjs         # Optional local/LAN synchronization server
│   └── test.cjs                # Automated 46-check validation & integrity test suite
├── package.json                # npm run serve | build | test | sync-server
└── README.md
```

### AI Website Builder & Iterative Engineering Workflow

```text
1. WEBSITE IDEA
       ↓
2. GENERATE A STRUCTURED PROMPT
       ↓
3. CHECK GOAL / AUDIENCE / SCOPE / FACTS
       ↓
4. SEND TO THE WEBSITE BUILDER OR CODING AGENT
       ↓
5. REVIEW THE ACTUAL PAGE
       ↓
6. ANALYZE / OPTIMIZE THE NEXT INSTRUCTION
       ↓
7. TEST & VERIFY THE CHANGE
```

### Build & Test
```bash
npm run build          # regenerates app/legacy/v4-engine-inline.js and dist/Fire_Rescue_Mobile_Command_Center_v5.html
npm test               # runs the 46-check verification suite (assets, syntax, i18n parity, crypto, calculators, map)
npm run serve          # serves app/ on http://localhost:8080 for full PWA + Service Worker support
npm run sync-server    # optional local/LAN sync server on http://127.0.0.1:8787
```
Run `npm run build` after editing anything in `app/`; `dist/` and `app/legacy/v4-engine-inline.js` are generated outputs.

---

## 3. Running & Installing the Application

### 3.1 Local HTTP Server / HTTPS Requirement (Important Browser Limitation)

Web browsers enforce a strict security policy for **Service Workers** and **PWA installation**:
- Service Workers **only** register over **`https://`** or **`http://localhost` / `http://127.0.0.1`**.
- Opening `index.html` directly via the **`file://`** protocol disables Service Worker registration and browser `fetch()` calls for sub-resources.

To run the full V5 PWA locally:

#### Option A — Node.js (`npx serve` or one-liner)
```bash
npx serve app -l 8080
```
Then open `http://localhost:8080` in Chrome, Edge, Firefox, or Safari.

#### Option B — Python 3 built-in HTTP server
```bash
cd app
python -m http.server 8080 --bind 127.0.0.1
```
Then open `http://127.0.0.1:8080`.

### 3.2 Installing as a Desktop or Mobile App (PWA)
1. Open the app over `https://` or `http://localhost:8080`.
2. Wait 2 seconds for the Service Worker to precache all local assets (`Offline Ready` indicator appears in the top bar).
3. Click **Settings (الإعدادات) → Install Application (تثبيت التطبيق)** or use the browser's address-bar install icon (**Install Fire Rescue Command V5** on Chrome/Edge, or **Share → Add to Home Screen** on iOS Safari).
4. Once installed, the application launches in standalone full-screen command mode and operates 100% offline.

---

## 4. Core Operational Capabilities

1. **Complete Bilingual System (Arabic RTL & English LTR)**
   - Instant header toggle (`عربي` / `EN`) without page reload or data loss.
   - Arabic (`ar`, `dir="rtl"`) is the default on first launch; user preference persists in IndexedDB.
2. **Offline-First IndexedDB Persistence (`frmcc-v5`)**
   - 16 object stores for incidents, equipment, inspections, actions, training, AAR, waste, HazMat, BA, annotations, logs, reports, settings, backups, sync queue, and conflicts.
   - Automatic revision (`rev`) tracking prevents silent local overwrites.
3. **Emergency Command Dashboard**
   - Real-time KPI cards, quick-action triggers, active incident feed, equipment readiness breakdown, recent activity audit trail, and pure-SVG offline charts.
   - **Load Demo Data** (`تحميل بيانات تجريبية`) populates clearly labeled `(demo)` records when the database is empty, with one-click **Remove Demo Data**.
4. **Interactive Facility Map & Simulation Engine**
   - Preserves the V4 Khor Samar LNG map geometry, layers, hydrants, monitors, pumps, ESD valves, road network routing, gas plume dispersion, and Scenario Director.
   - Adds persistent V5 map annotations (`Incident`, `Safety Note`, `Inspection Point`) and Incident, BA, and Pre-plan layer presets. The legacy asset-details popup and its editing controls are removed; site-file import/export continues to round-trip legacy `units` and `ksUnits` data.
   - *Safety Disclaimer*: Plume dispersion and fire growth visualizations are **training approximations only** and must not be used as real-time atmospheric or engineering predictions.
5. **Incident Management (ICS)**
   - Full lifecycle (`Open` → `Contained` → `Resolved` → `Closed`), severity levels, ICS commander/team assignments, chronological timestamped activity log, client-side compressed photo attachments (`<= 800px` JPEG), and mandatory closure summary before closing an incident.
6. **BA Control Board & SCBA Safety**
   - Tracks BA wearer entries, cylinder pressure, configurable low-pressure warning threshold (default `50 bar`), and expected exit time with automatic overdue visual alerts.
   - Retains BA-specific PAR/MAYDAY training and BA wearer emergency recall; worker/site-person registers and muster tracking are not included.
7. **Firefighting Resources, Apparatus Checklists, Hazmat & Calculators**
   - Interactive daily shift checklists for Fire Truck (`E-01`), Rescue Truck (`R-01`), and HazMat Trailer (`HM-TR-01`), plus full equipment readiness tracker and 12-Point NFPA Compliance Audit & CAPA tab. **Safety Rule**: Unverified equipment is explicitly marked `Unverified` (`غير متحقق`) and is never counted as available until verified.
   - Searchable Hazmat library with UN numbers, NFPA 704 ratings (Health, Flammability, Instability, Special), ERG 2024 Isolation Matrix, PPE, extinguishing media, and spill response.
   - **9 Technical Calculators**: Foam Concentrate & Solution (NFPA 11), Tank & Bund Fire Foam/Cooling, **Pump Discharge Pressure & Friction Loss (EPDP)**, SCBA Working Duration, **Thermal Radiation Hazard Zones (with 1-click CAD Map plotting)**, Fire Water Demand, Flow-Rate Converter, Hose Internal Volume, and Engineering Unit Converter with explicit formulas, assumptions, and CSV export.
8. **ICS-207 Command Organization, Training, AAR & Tablet-to-Tablet QR Sync**
   - Visual **ICS-207 Incident Command Organization Chart** on every incident, interactive Simulation & Drill Command Center, After-Action Reviews (AAR), and **Offline Tablet-to-Tablet QR Delta Sync**.
9. **Bilingual Reports & Cryptographically Verified Backups**
   - Generates 9 report types (including **ICS-214 Activity Log** and **Shift Handover Briefing**) in **Arabic**, **English**, or **Bilingual (Arabic + English)** with Print/PDF, Excel (`.xls`), CSV, and JSON export.
   - Full database backup export/import with **SHA-256 checksum verification**, **AES-256-GCM encrypted backups**, and selectable **Conflict-Safe Merge** or **Full Replace** restore modes.

---

## 5. Role-Based Access Control & Client-Side Security Notice

- V5 provides seven local operational roles selectable in **Settings → Security & Roles**: **Administrator (`admin`)**, **Incident Commander (`commander`)**, **Firefighter (`firefighter`)**, **HSE (`hse`)**, **Equipment (`equipment`)**, **Training (`training`)**, and **Read-Only (`readonly`)**. Permissions are scoped by role; the administrator has full access.
- Role changes can be protected by a **Supervisor PIN** hashed via **Web Crypto `PBKDF2-SHA256` (150,000 iterations + random 16-byte salt)** when Web Crypto is available.
- **Honest Security Limitation**: Because this application runs 100% offline in the client browser without a central authentication server, role gates and PIN hashes prevent accidental unauthorized operational edits on shared command tablets, but **cannot prevent a local user with browser DevTools access from inspecting or modifying client-side IndexedDB/localStorage**. Physical device security and OS-level screen locks remain mandatory.
