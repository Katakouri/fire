import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { messages } from "../src/i18n.js";

test("Arabic and English dictionaries have identical keys", () => {
  assert.deepEqual(Object.keys(messages.ar).sort(), Object.keys(messages.en).sort());
});

test("both language dictionaries contain core command labels", () => {
  for (const language of ["ar","en"]) {
    for (const key of ["dashboard","incidents","resources","safety","reports","createIncident","disclaimer"]) {
      assert.ok(messages[language][key], language + " missing " + key);
    }
  }
});

test("offline database uses a versioned V6 namespace and new stores", async () => {
  const source = await readFile(new URL("../src/db.js", import.meta.url), "utf8");
  assert.match(source, /frmcc-v6/);
  assert.match(source, /DB_VERSION\s*=\s*5/);
  assert.match(source, /indexedDB\.open/);
  assert.match(source, /"crews"/);
  assert.match(source, /"baEntries"/);
});

test("PWA shell precaches all local application modules", async () => {
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  for (const asset of ["./index.html","./styles.css","./src/main.js","./src/i18n.js","./src/db.js","./src/operations.js","./src/equipment.js","./src/facility-map.js","./src/rescue-command.js"]) {
    assert.ok(sw.includes(asset), "Missing offline asset " + asset);
  }
});

test("V6 entry point loads the new module and not V5 runtime scripts", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /src="\.\/src\/main\.js"/);
  assert.doesNotMatch(html, /app\.js|engine\.js/);
});

test("firefighter and BA operation modules expose the expected workflows", async () => {
  const operations = await readFile(new URL("../src/operations.js", import.meta.url), "utf8");
  assert.match(operations, /renderCrews/);
  assert.match(operations, /renderBA/);
  assert.match(operations, /crew\.member\.created/);
  assert.match(operations, /ba\.entry\.logged/);
  assert.match(operations, /ba\.exit\.logged/);
});

test("Arabic and English dictionaries include team and BA safety labels", () => {
  for (const key of ["crews","baBoard","ba","addFirefighter","wearer","cylinderId","safetyCaution","markExit","rescueTech"]) {
    assert.ok(messages.ar[key], "Arabic missing " + key);
    assert.ok(messages.en[key], "English missing " + key);
  }
});

test("equipment inspection module is included in offline application cache", async () => {
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  const equipment = await readFile(new URL("../src/equipment.js", import.meta.url), "utf8");
  assert.ok(sw.includes("./src/equipment.js"));
  assert.match(equipment, /renderEquipment/);
  assert.match(equipment, /bindEquipment/);
  assert.match(equipment, /equipment\.inspection\.recorded/);
  assert.match(equipment, /status=data\.result==="pass"\?"available":"maintenance"/);
});

test("incident lifecycle writes command history and audit records", async () => {
  const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(main, /data-incident-status/);
  assert.match(main, /commandLog=\[\.\.\./);
  assert.match(main, /incident\.status\.changed/);
  for (const status of ["open","contained","resolved","closed"]) assert.ok(main.includes('"'+status+'"'));
});

test("equipment and incident command labels are translated in both languages", () => {
  for (const key of ["addEquipment","equipmentName","addInspection","inspector","inspectionResult","inspectionSaved","equipmentCaution","incidentStatusUpdated","updateStatus","routine","postUse","defect"]) {
    assert.ok(messages.en[key], "English missing " + key);
    assert.ok(messages.ar[key], "Arabic missing " + key);
  }
});

test("facility map has its own additive local store and offline module", async () => {
  const db = await readFile(new URL("../src/db.js", import.meta.url), "utf8");
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  const map = await readFile(new URL("../src/facility-map.js", import.meta.url), "utf8");
  assert.match(db, /"mapFeatures"/);
  assert.ok(sw.includes("./src/facility-map.js"));
  assert.match(map, /renderFacilityMap/);
  assert.match(map, /bindFacilityMap/);
  assert.match(map, /facility\.map\.feature\.created/);
  assert.match(map, /mapDisclaimer/);
});

test("facility map navigation is wired to the map workspace", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(html, /data-view="map"/);
  assert.match(main, /map:\(\)=>renderFacilityMap/);
});

test("rescue and resource allocation stores are versioned and precached", async () => {
  const db = await readFile(new URL("../src/db.js", import.meta.url), "utf8");
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  assert.ok(db.includes("const DB_VERSION = 5;"));
  assert.match(db, /"rescueRecords"/);
  assert.match(db, /"incidentResources"/);
  assert.ok(sw.includes("./src/rescue-command.js"));
});

test("rescue and incident resource workflows persist records and audit events", async () => {
  const module = await readFile(new URL("../src/rescue-command.js", import.meta.url), "utf8");
  const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(module, /renderRescue/);
  assert.match(module, /renderAssignments/);
  assert.ok(module.includes("rescue.record.created"));
  assert.ok(module.includes("incident.resource.assigned"));
  assert.ok(main.includes("rescue:()=>renderRescue"));
  assert.ok(main.includes("assignments:()=>renderAssignments"));
});

test("rescue and resource allocation labels exist in Arabic and English", () => {
  for (const key of ["rescueOps","rescueLead","rescueStatus","rescueSafetyNote","resourceAssignments","resourceName","assignmentStatus","assignmentSafetyNote","deployed","released","confinedSpace","ropeRescue"]) {
    assert.ok(messages.en[key], "English missing " + key);
    assert.ok(messages.ar[key], "Arabic missing " + key);
  }
});

test("rescue and resource workspaces are reachable from the application navigation", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /data-view="rescue"/);
  assert.match(html, /data-view="assignments"/);
});

test("incident reporting renders linked rescue and resource records and supports printing", async () => {
  const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(main, /async function renderIncidentReport/);
  assert.match(main, /rescueRecords/);
  assert.match(main, /incidentResources/);
  assert.match(main, /window\.print\(\)/);
  assert.match(main, /id="report-incident"/);
  assert.match(css, /@media print/);
  assert.match(css, /@page\{size:A4/);
});

test("incident report labels are translated in Arabic and English", () => {
  for (const key of ["incidentReport","reportDescription","selectIncident","incidentDetails","printReport","reportDisclaimer","generatedAt"]) {
    assert.ok(messages.en[key], "English missing " + key);
    assert.ok(messages.ar[key], "Arabic missing " + key);
  }
});

test("database schema test matches current additive version", async () => {
  const db = await readFile(new URL("../src/db.js", import.meta.url), "utf8");
  assert.ok(db.includes("const DB_VERSION = 5;"));
});


test("incident command workspace includes additive stores, offline module and navigation", async () => {
  const db = await readFile(new URL("../src/db.js", import.meta.url), "utf8");
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const module = await readFile(new URL("../src/incident-command.js", import.meta.url), "utf8");
  assert.ok(db.includes("const DB_VERSION = 5;"));
  for (const store of ["commandObjectives","commandActions","incidentSectors","handoverRecords","commandTimeline"]) assert.ok(db.includes(store));
  assert.ok(sw.includes("./src/incident-command.js"));
  assert.match(html, /data-view="command"/);
  for (const workflow of ["objective","action","sector","handover","timeline"]) assert.ok(module.includes('data-command-form="'+workflow+'"'));
});

test("incident command labels have Arabic and English translations", () => {
  for (const key of ["incidentCommand","objectives","actions","sectors","handovers","operationalTimeline","commandSafetyNote","addObjective","addAction","addSector","recordHandover","addTimelineEvent"]) {
    assert.ok(messages.en[key], "English missing " + key);
    assert.ok(messages.ar[key], "Arabic missing " + key);
  }
});


test("backup restore validates and restores every V6 store", async () => {
  const db = await readFile(new URL("../src/db.js", import.meta.url), "utf8");
  const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(db, /export async function importSnapshot/);
  assert.match(db, /snapshot\.format !== "frmcc-v6-backup"/);
  assert.match(db, /tx\.objectStore\(name\)/);
  assert.match(main, /importSnapshot\(snapshot\)/);
  assert.match(main, /confirmImport/);
});


test("Windows launcher and local HTTP instructions are included", async () => {
  const launcher = await readFile(new URL("../start-windows.bat", import.meta.url), "utf8");
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
  assert.match(launcher, /http\.server 8080/);
  assert.match(launcher, /127\.0\.0\.1:8080/);
  assert.match(readme, /start-windows\.bat/);
  assert.match(readme, /file:\/\//);
});

test("incident command records retain their store key for status updates", async () => {
  const module = await readFile(new URL("../src/incident-command.js", import.meta.url), "utf8");
  assert.match(module, /store:config\.store/);
  assert.match(module, /selected/);
});


test("facility map provides offline pan, zoom, marker placement and layer controls", async () => {
  const source = await readFile(new URL("../src/facility-map.js", import.meta.url), "utf8");
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  for (const control of ["map-zoom-in","map-zoom-out","map-place-mode","data-map-layer","pointermove","facility.map.feature.moved"]) {
    assert.ok(source.includes(control), "Missing map capability " + control);
  }
  assert.match(sw, /frmcc-v6-shell-12/);
  assert.ok(sw.includes("./src/facility-map.js"));
});


test("facility map seeds a clearly fictional gas plant demonstration layout", async () => {
  const source = await readFile(new URL("../src/facility-map.js", import.meta.url), "utf8");
  for (const feature of ["Fire & Rescue Station","Gas Process Train A","Compressor Station A","Storage Tank T-101","Firewater Tank A","Fire Pump House","Foam Store & Skid","Hydrant H-01","ESD Station E-01","Muster Point A","Truck Loading Area"]) {
    assert.ok(source.includes(feature), "Missing demo feature " + feature);
  }
  assert.match(source, /demo:true/);
  assert.match(source, /Fictional gas facility layout for presentation only/);
  assert.match(source, /SCHEMATIC · NOT TO SCALE/);
});

test("gas facility demo map includes Arabic and English labels for all facility categories", () => {
  for (const language of ["ar","en"]) {
    for (const key of ["fireStation","process","compressor","control","power","generator","firewater","foam","monitor","ambulance","parking","checkpoint","pipeRack","demoLayout","demoMapNotice"]) {
      assert.ok(messages[language][key], language + " missing " + key);
    }
  }
});
