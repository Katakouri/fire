# Fire & Rescue Command Center V6 — Rebuild Plan

## Mission

Create a new, production-minded application architecture for Fire & Rescue operations. V5 is the functional reference and data-compatibility source; V6 is a new implementation, not a visual reskin.

## Guardrails

- Keep `main` unchanged during the rebuild; all V6 work happens on `feature/v6-rebuild`.
- Do not remove or silently rewrite V5 operational data.
- Preserve import paths for existing V5 backups and document every migration.
- Clearly label simulations, plume models, calculators, and reference content as training/support tools where they are not validated for live tactical decisions.
- Never present unverified equipment, personnel status, or telemetry as confirmed.
- Keep an auditable record of operationally significant changes.
- Treat client-side roles as workflow controls, not strong authentication.

## Product requirements

1. **Command dashboard:** incidents, unit availability, alerts, recent activity, and quick actions.
2. **Incident command:** incident lifecycle, command structure, objectives, assignments, timestamps, and handover.
3. **Fire & rescue operations:** fire, vehicle collision, technical rescue, confined space, water/marine rescue, and HazMat workflows.
4. **Personnel safety:** SCBA/BA entry and exit tracking, PAR/MAYDAY training workflows, PPE checks, and team accountability where configured.
5. **Equipment readiness:** apparatus and equipment inventory, inspections, defects, maintenance, and sign-off.
6. **Site intelligence:** facility maps, hydrants, monitors, pumps, ESD points, routes, pre-fire plans, and annotations.
7. **Reference and calculations:** HazMat/ERG references and transparent calculators with units, assumptions, and validation.
8. **Reports:** incident logs, ICS forms, shift handover, inspections, and after-action reviews.
9. **Offline-first:** local persistence, installable PWA, resilient startup, exportable backups, and explicit sync/conflict states.
10. **Bilingual UX:** Arabic-first RTL and English LTR with complete translation parity.
11. **Android delivery:** package the tested web application using a maintained Android wrapper after the PWA baseline is stable.

## Proposed V6 architecture

- TypeScript application with strict type checking.
- Component-based UI and a documented design system.
- Domain modules separated from presentation and persistence.
- IndexedDB repository layer with versioned migrations.
- Service worker for application-shell caching and offline startup.
- Explicit sync adapter; no assumption that devices are online.
- Schema validation at all import/export and persistence boundaries.
- Automated unit, integration, accessibility, and browser tests.

## Delivery phases

### Phase 0 — Discovery and safety baseline
Inventory V5 modules, data stores, user workflows, assets, and existing tests. Record what is preserved, redesigned, retired, or deferred.

### Phase 1 — V6 foundation
Set up the new app shell, design tokens, routing, i18n/RTL, typed domain models, persistence abstraction, and test pipeline.

### Phase 2 — Core operations
Implement dashboard, incidents, command assignments, equipment, SCBA/BA, inspections, and shift handover.

### Phase 3 — Site and specialist tools
Integrate facility maps, pre-fire plans, HazMat references, rescue workflows, and validated calculators.

### Phase 4 — Offline, sync, and reporting
Complete offline behavior, backup/restore, conflict handling, reports, and audit events.

### Phase 5 — Verification and release
Run regression, accessibility, security, offline, and real-device tests; then package Android builds and publish release documentation.

## Acceptance criteria

- V5 remains available and unchanged on `main`.
- V6 launches without a network connection after initial installation.
- Arabic and English have matching translation keys and correct RTL/LTR layout.
- No operational record is silently discarded during migration or sync.
- Backup restore is validated before committing imported data.
- All critical workflows have automated tests and documented manual test cases.
- Safety-critical values display units, source/assumptions, and validation state.
- Android packaging is produced only after browser/PWA acceptance tests pass.

## Known V5 baseline

The repository README documents a modular offline-first PWA, IndexedDB persistence, Arabic/English localization, ICS incident management, facility mapping, SCBA tracking, HazMat references, calculators, reports, backup/restore, and synchronization. The existing verification report claims 50/50 automated checks passed; this is a repository-reported result and must be rerun against the actual V6 implementation and current environment.
