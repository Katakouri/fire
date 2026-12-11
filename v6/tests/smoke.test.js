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

test("offline database uses a versioned V6 namespace", async () => {
  const source = await readFile(new URL("../src/db.js", import.meta.url), "utf8");
  assert.match(source, /frmcc-v6/);
  assert.match(source, /DB_VERSION\s*=\s*1/);
  assert.match(source, /indexedDB\.open/);
});

test("PWA shell precaches all local application modules", async () => {
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  for (const asset of ["./index.html","./styles.css","./src/main.js","./src/i18n.js","./src/db.js"]) {
    assert.ok(sw.includes(asset), "Missing offline asset " + asset);
  }
});

test("V6 entry point loads the new module and not V5 runtime scripts", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /src="\.\/src\/main\.js"/);
  assert.doesNotMatch(html, /app\.js|engine\.js/);
});
