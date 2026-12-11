# Fire & Rescue Command Center V6

A greenfield rebuild workspace, developed separately from the existing V5 application.

## Run locally

Serve this folder over HTTP (service workers do not work from a `file://` URL):

```bash
cd v6
python -m http.server 8080
```

Open `http://localhost:8080` in a modern browser. The application shell is cached for offline startup after the first successful load. Incident and equipment data are stored locally in IndexedDB (`frmcc-v6`).

## Current foundation

- New responsive command-center interface.
- Arabic RTL / English LTR language switch.
- Dark and light themes.
- Dashboard, incident register, resource view, safety/readiness view, and reports area.
- Local incident creation and IndexedDB persistence.
- Local JSON backup export.
- Service-worker application-shell caching.

## Important current limitations

This is the first V6 foundation milestone, not a complete operational release. The equipment register currently displays records but does not yet include full create/edit/inspection workflows. There is no multi-device synchronization, user authentication, Android APK, or production deployment pipeline yet. Existing V5 data is not modified or migrated automatically.

All simulations, reference data, and future calculation tools must be validated for their intended use. This application does not replace approved emergency response procedures, site emergency plans, command authority, or manufacturer instructions. Local browser role controls, if later added, must not be described as server-grade security.

## Development sequence

See [V6 rebuild plan](../docs/V6_REBUILD_PLAN.md).
