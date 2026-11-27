# Fire Rescue Mobile Command Center V5 — AI Engineering Prompt & Review Workflow

This playbook follows the 7-step iterative engineering workflow for designing, building, reviewing, and verifying upgrades to **Fire Rescue Mobile Command Center V5 (Khor Samar LNG Terminal)**.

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

---

## Reusable Structured Prompt Template (Steps 1–4)

Use this template whenever requesting a new feature, UI pass, or module upgrade:

```markdown
### 1. Goal & Operational Objective
- **Feature**: <Name of capability, e.g., Shift Readiness Overview / Map Layer / Calculator>
- **Problem Solved**: <What operational pain point does this fix for Incident Commanders or Firefighters?>

### 2. Target Audience & Environment
- **Users**: Incident Commanders (IC), BA Entry Control Officers (ECO), Fire Brigade Firefighters, Safety Officers (ISO).
- **Devices**: Rugged command tablets (768px–1024px), mobile phones (360px–480px), EOC wallboards (1440px+), offline air-gapped desktops (`file://` or local PWA).
- **Languages & Themes**: Bilingual **Arabic (RTL)** & **English (LTR)**; **Dark**, **Light**, and high-contrast **Field** themes.

### 3. Scope & Technical Constraints
- **Zero external runtime CDN dependencies** (100% offline-first).
- **Persistence**: IndexedDB (`frmcc-v5`) via `window.DB` in `app/js/database.js` (with localStorage fallback).
- **Localization**: Add matching keys to BOTH `app/js/translations-en.js` and `app/js/translations-ar.js` (zero missing keys).
- **Safety & Security**: Escape all dynamic HTML with `esc()`; preserve safety disclaimers; never mark unverified equipment as `available`.
- **Single-File Parity**: Must bundle cleanly into `dist/Fire_Rescue_Mobile_Command_Center_v5.html` via `npm run build`.

### 4. Exact Files to Touch
- `app/js/...`
- `app/css/styles.css`
- `app/js/translations-en.js` & `app/js/translations-ar.js`
- `scripts/test.cjs`

### 5. Acceptance Criteria (Step 7 Verification)
- `npm run build` succeeds with 0 errors.
- `npm test` passes all automated checks (syntax, translation parity, crypto/DB, calculators, map).
- Zero horizontal overflow at `360px`, `768px`, `1024px`, and `1440px` in both Arabic RTL and English LTR.
```

---

## Step 5 & Step 6 Review Checklist (Actual Page Inspection)

After every change, open the app locally (`npm run serve` → `http://localhost:8080` or open `dist/Fire_Rescue_Mobile_Command_Center_v5.html`) and verify:

1. **Header & Navigation**
   - Top bar (`#top`) wraps cleanly on laptops (`901px–1340px`) and compacts cleanly on phones (`<= 480px`) with zero horizontal scrollbar.
   - Instant `العربية` / `EN` toggle flips `dir="rtl"` / `dir="ltr"` without page reload or broken icons.
2. **Facility CAD Map (`#/map`) & Simulation (`#/simulation`)**
   - Map container (`#engineHost`) stays inside its slot when scrolling (never floats over headers or cards).
   - Live Incident beacons, SCBA wearer pins, 3-Hydrant Water Relay lines, 3-Zone Cordon, and Floating Controls (`+`, `−`, `Fit`, `Relay`, `Cordon`, `Snapshot`, `Legend`) all respond cleanly.
   - Click opens the Tactical Action Popup (bottom sheet on mobile); 2-finger pinch-to-zoom and double-tap zoom work on touchscreens.
3. **Tables & Cards on Mobile (`<= 900px`)**
   - Every `<td>` has a `data-label` attribute so mobile stacked card rows display clear field labels.
4. **Offline & Portable Export**
   - Service worker caches all `CORE` assets including `app/assets/icon-*.png` and `icon.svg`.
   - `npm run build && npm test` passes 100%.
