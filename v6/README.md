# Fire & Rescue Command Center V6

A greenfield rebuild workspace, developed separately from the existing V5 application.

## Run locally on Windows

1. Extract the downloaded ZIP file.
2. Open the extracted project folder, then open the `v6` folder.
3. Double-click `start-windows.bat`.
4. Keep the black server window open while using the app. Your browser opens at `http://127.0.0.1:8080`.

Python 3 must be installed. If the launcher says Python was not found, install it from [python.org](https://www.python.org/downloads/) and enable **Add Python to PATH**.

## Run locally with a command

Serve this folder over HTTP (service workers do not work from a `file://` URL):

```bash
cd v6
python -m http.server 8080
```

Open `http://localhost:8080` in a modern browser. The application shell and local modules are cached for offline startup after the first successful load. Incident, command, firefighter, SCBA, rescue, resource assignment and equipment data use the local IndexedDB database `frmcc-v6`.

## Implemented foundation

- New responsive command-centre interface with Arabic RTL and English LTR.
- Dark and light themes.
- Dashboard, incident register, incident command workspace, firefighter teams, SCBA control, rescue logs, incident resource assignments, resources, facility map, safety and reports views.
- Incident creation with priority, incident commander and assigned team fields.
- Incident lifecycle updates (open, contained, resolved, closed) with timestamped command-log entries and audit events.
- Incident command workspace for incident-linked objectives, assigned actions, sectors, commander handovers and significant timeline events, with status updates and audit entries.
- Firefighter roster with team and role records.
- SCBA wearer entry log with wearer, cylinder identifier, recorded starting pressure, entry time, planned check-in time and explicit exit recording.
- Rescue activity log linked to local incidents, with team, lead, work area, notes, status and timestamped status history.
- Incident resource assignment register for personnel, vehicles, equipment and support, with quantity, assigned-to field and status history.
- Interactive offline facility schematic with a fictional gas-plant demonstration layout: internal fire station and appliance bay, ambulance bay, gas process trains, compressor stations, separator and dehydration areas, storage and loading areas, control room, power and utility buildings, generators, workshops, warehouses, firewater tanks and pumps, foam equipment, hydrants, fixed monitors, ESD points, muster areas, security gates, roads and pipe-rack corridors. Users can pan, zoom, toggle layers, move markers and add or remove assets.
- Equipment register with conservative unverified-by-default status.
- Inspection records with inspector, inspection type, result, notes and history; a recorded pass marks an item available, while a fail marks it for maintenance.
- Local IndexedDB persistence and audit events.
- Backup restore validates the V6 backup structure and record identifiers before replacing the device's local stores in a single IndexedDB transaction. Restore is destructive to current local records and requires confirmation.
- Printable incident reports for a selected incident, including incident details, command-log history, linked rescue records and resource assignments. Browser print dialog supports printing or saving the report as PDF.\n- Portable JSON backup export and validated restore, with an explicit replacement warning.
- Installable PWA manifest and service-worker application-shell caching.
- Initial Node.js smoke tests and GitHub Actions workflow.

## Safety and data limitations

The SCBA board is a record-keeping and accountability aid only. It does not calculate safe working duration, remaining air, or evacuation time; it does not replace the designated BA Entry Control Officer, BA control board, radio communications, PAR/MAYDAY procedures, emergency plans, manufacturer instructions, or organizational rules. Pressure values are recorded as entered and are not interpreted as safe/unsafe.

The facility map initially displays a clearly labeled fictional gas-facility demonstration layout for presentation and concept review only. It is schematic and not to scale; all locations, assets and routes are illustrative, not a survey, real facility drawing, geospatial navigation aid, or approved site emergency plan. Replace and verify every feature against current approved facility drawings before any operational use.

Equipment inspection outcomes are entered by the user and are not independent certification. The application does not enforce an organization's inspection checklist, frequencies or competency requirements.

Incident reports are generated from locally stored records and should be checked for accuracy before official use. PDF output uses the browser print dialog and its Save as PDF option.\n\nRescue records and resource allocations are local documentation only. They do not dispatch or track live resources, verify personnel or equipment availability, or provide rescue tactics. Confirm all real-world assignments through approved command and communication systems.

The incident lifecycle and command workspace are local records only. They do not replace formal incident command, dispatch, communications, accountability, approved action plans, or formal handover procedures.

The roster and incident assignments are local records, not live personnel tracking or dispatch integration. No multi-device synchronization, central authentication, production deployment, or Android APK is included in this foundation milestone. Existing V5 data is not modified or migrated automatically.

Never treat missing, stale or unverified data as confirmed. This application does not replace approved emergency response procedures, site emergency plans, command authority, formal inspections, or manufacturer instructions.

## Development

```bash
npm test
npm run serve
```

See the [V6 rebuild plan](../docs/V6_REBUILD_PLAN.md) for the full roadmap.
