# V4 to V5 Data Migration Guide
## دليل ترحيل البيانات من الإصدار الرابع (V4) إلى الإصدار الخامس (V5)

---

## 1. Overview & Non-Destructive Guarantee

**Fire Rescue Mobile Command Center V4** persisted operational records inside browser `localStorage` under two primary keys:
- `ksOpsV2` — Operational Center data (`resources`, `readiness`, `waste`, `aar`, `tasks`)
- `ksTrainingV1` — Tabletop exercise & training history array
- Additional map state keys (`ksPins`, `ksUnits`, `ksBA`, `ksLayers`, `ksScale`); the obsolete `ksPeople` cache is removed by the legacy engine

**Fire Rescue Mobile Command Center V5** upgrades persistence to an **IndexedDB database (`frmcc-v5`, schema version `3`)** with 16 object stores. Automatic migration reads supported V4 operational and training data while preserving remaining source keys; retired personnel/muster stores, reports, and accountability training records are discarded. The legacy site-file import/export path retains the `units` payload and existing `ksUnits` map data while ignoring the removed `people` payload.

---

## 2. Migration Modes

### 2.1 Automatic First-Launch Migration
When V5 starts for the first time (`prefs.migrated === false`):
1. `app.js` (`autoMigrate()`) inspects `localStorage.getItem('ksOpsV2')` and `localStorage.getItem('ksTrainingV1')`.
2. If either key exists and contains valid JSON, V5 maps and imports records into the corresponding IndexedDB stores. V5 generates its own record IDs, sets `src: 'v4'`, and records a `v4id` migration marker (`res:<id>`, `rdy:<id>`, `w:<id>`, `aar:<date><title>`, or `tr:<id>`). Re-scans skip records whose `v4id` marker has already been imported.
3. V5 sets `prefs.migrated = true` in IndexedDB `settings` and writes an audit entry (`action: 'migration'`) to the `logs` object store.
4. The embedded V4 map engine (`app/legacy/v4-engine.html`) continues to read the supported map keys. It removes the obsolete `ksPeople` cache and filters the removed accountability drill from `ksTrainingV1`; BA data and site-file `units` remain supported.

### 2.2 Manual Re-Scan from `localStorage`
Users can re-trigger local migration at any time via:
- **Settings (الإعدادات) → Backup & Migration (النسخ الاحتياطي والترحيل) → Migrate V4 from Browser Storage (ترحيل بيانات V4 من المتصفح)**.
- Deterministic record IDs prevent duplicate creation when re-running migration.

### 2.3 Manual V4 JSON File Import
Users who exported a JSON snapshot from V4 (`khor-samar-command-v4-*.json`) can import it directly via:
- **Settings (الإعدادات) → Backup & Migration (النسخ الاحتياطي والترحيل) → Import V4 JSON File (استيراد ملف JSON من V4)**.
- The importer accepts top-level V4 export wrappers (`{ operations: {...}, training: [...] }`, `{ state: {...} }`, or raw `ksOpsV2` objects) and validates structure before importing.

---

## 3. Field-by-Field Mapping Specification

### 3.1 `ksOpsV2.resources[]` → IndexedDB `equipment` Store
| V4 Field (`ksOpsV2.resources`) | V5 Field (`equipment` store) | Transformation / Safety Rule |
|---|---|---|
| `id` | `v4id` | Migration marker `res:<id>`; V5 record `id` is generated |
| `id` | `eqId` | Prefixed as `V4-<id>` |
| `name` | `name` | Direct string copy |
| — | `category` | Set to `rescueeq` |
| `location` | `location` | Direct string copy |
| `qty` | `qty` | Converted to a non-negative number; invalid/zero values become `0` |
| `status` | `status` | Mapped to `out`, `maintenance`, `inuse`, `inspdue`, `available` (only when marked ready and verified), or `unverified` |
| `verified` | `lastInsp` | Preserved if valid `YYYY-MM-DD`; otherwise `""` |
| `notes` | `notes` | Direct string copy |
| — | `src` | Set to `'v4'` |

### 3.2 `ksOpsV2.readiness[]` → IndexedDB `equipment` Store
| V4 Field (`ksOpsV2.readiness`) | V5 Field (`equipment` store) | Transformation / Safety Rule |
|---|---|---|
| `id` | `v4id` | Migration marker `rdy:<id>`; V5 record `id` is generated |
| `name` | `name` | Direct string copy |
| `location` | `location` | Direct string copy |
| `status` | `status` | Uses the same conservative status mapping described above |
| `verified` | `lastInsp` | Preserved if valid `YYYY-MM-DD`; otherwise `""` |
| `notes` | `notes` | Direct string copy |
| — | `src` | Set to `'v4'` |

### 3.3 `ksOpsV2.waste[]` → IndexedDB `waste` Store
| V4 Field (`ksOpsV2.waste`) | V5 Field (`waste` store) | Transformation |
|---|---|---|
| `id` | `v4id` | Migration marker `w:<id>`; V5 record `id` is generated |
| `name` | `type` | Preserved (up to 100 characters) |
| `qty` | `qty`, `unit` | Numeric quantity parsed into `qty`; unit (`kg`, `L`, `drums`, `t`) parsed into `unit` |
| `origin` | `source` | Direct string copy |
| `container` | `desc` | Included with `ref`; also copied to `storage` |
| `date` | `date` | Preserved if `YYYY-MM-DD`, else current date |
| `status` | `status` | Only disposed status maps to `disposed`; all other statuses map to `stored` |
| `status` + `approval` | `disposal` | Preserved as descriptive text |
| — | `src` | Set to `'v4'` |

### 3.4 `ksOpsV2.aar` → IndexedDB `aar` Store
| V4 Field (`ksOpsV2.aar`) | V5 Field (`aar` store) | Transformation |
|---|---|---|
| — | `v4id` | Marker `aar:<date><title>`; V5 record `id` is generated |
| `title` | `incident` | Direct string copy |
| `date` | `date` | Preserved if valid `YYYY-MM-DD` |
| `outcome` | `summary` | Direct string copy |
| `strengths` | `wentWell` | Direct string copy |
| `improvements` | `improve` | Direct string copy |
| `actions` | `actions` | Direct string copy |
| — | `status` | `'open'` |
| — | `src` | Set to `'v4'` |

### 3.5 `ksTrainingV1[]` → IndexedDB `training` Store
| V4 Field (`ksTrainingV1`) | V5 Field (`training` store) | Transformation |
|---|---|---|
| `id` / `savedAt` / array index | `v4id` | Marker `tr:<id>`; V5 record `id` is generated |
| `scenario` / `title` | `title` | Preserved (up to 100 characters) |
| — | `type` | `'emergency'` |
| `savedAt` / `date` | `date` | First 10 characters (`YYYY-MM-DD`) |
| whole supported legacy record | `comments` | JSON copy, truncated to 1,500 characters; removed personnel-accountability drill records are skipped |
| — | `result` | `'none'` |
| — | `status` | `'completed'` |
| — | `src` | Set to `'v4'` |

---

## 4. Safety Rule on Unverified Equipment (`effStatus`)

In accordance with operational safety requirements:
- **V5 never marks unverified V4 equipment as `available` (`متاح`)**.
- A ready/available V4 record maps to `available` only when `verified` contains a valid `YYYY-MM-DD` calendar date, optionally followed by a valid ISO timestamp. Missing or invalid dates map to **`unverified` (`غير متحقق`)**, excluding the item from available readiness percentages until it is verified with a valid inspection date.
