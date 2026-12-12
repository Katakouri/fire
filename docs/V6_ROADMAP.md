# Fire Rescue Command Center V6
Status: development; not approved for operational use.
Preserve main, existing facility geometry, asset IDs, Arabic RTL/English LTR and offline support. Treat app/ as source; synchronize packaged editions after tests.

| Phase | Scope | Acceptance |
|---|---|---|
| 1 | Baseline and map selection | Existing tests, keyboard selection, no geometry changes |
| 2 | Map visual language and inspector | Distinct vector symbols, readable labels, no invented telemetry |
| 3 | Dashboard and navigation | Responsive command overview, real stored data, clear empty states |
| 4 | Map tools | Pan/zoom/reset, layer controls, search, annotations, undo, separate edit mode |
| 5 | SCBA | Personnel accountability, entry/exit, manually entered pressures and timestamps, explicit unknown/stale states; no unvalidated safe-time claims |
| 6 | Incident command | Assignments, timeline, audit trail, incident status and handover |
| 7 | Equipment and shifts | Inspection, availability, defects, roster and handover |
| 8 | HazMat and calculators | Source/version/units, input validation, qualified technical review |
| 9 | Training simulation | Clearly marked training mode, isolated from operational records |
| 10 | Reports and release | Export, backup/restore, offline and RTL checks, browser tests, bundle and Chrome sync |

## Release gates
Run npm test and npm run build; add regression tests for each changed module. Test touch, keyboard, desktop, tablet, RTL, offline, and data migration. Do not claim zero defects or operational readiness. All fire engineering calculations, map accuracy and SCBA procedures require independent site-specific validation. No live equipment control or sensor claims without a verified integration.
