const DB_NAME = "frmcc-v6";
const DB_VERSION = 5;
const STORES = ["incidents","equipment","inspections","audit","crews","baEntries","mapFeatures","rescueRecords","incidentResources","commandObjectives","commandActions","incidentSectors","handoverRecords","commandTimeline"];
let databasePromise;
function openDatabase() {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve,reject) => {
    if (!("indexedDB" in globalThis)) return reject(new Error("IndexedDB is unavailable in this browser."));
    const request = indexedDB.open(DB_NAME,DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of STORES) {
        if (!db.objectStoreNames.contains(name)) db.createObjectStore(name,{keyPath:"id"});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Unable to open local database."));
  });
  return databasePromise;
}
export async function getAll(store) {
  const db = await openDatabase();
  return new Promise((resolve,reject) => {
    const request = db.transaction(store,"readonly").objectStore(store).getAll();
    request.onsuccess = () => resolve(request.result ?? []);
    request.onerror = () => reject(request.error);
  });
}
export async function put(store,record) {
  const db = await openDatabase();
  return new Promise((resolve,reject) => {
    const tx = db.transaction(store,"readwrite");
    tx.objectStore(store).put(record);
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("Local save aborted."));
  });
}
export async function remove(store,id) {
  const db = await openDatabase();
  return new Promise((resolve,reject) => {
    const tx = db.transaction(store,"readwrite");
    tx.objectStore(store).delete(id);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}
export async function audit(action,detail) {
  return put("audit",{id:crypto.randomUUID(),action,detail,createdAt:new Date().toISOString()});
}
export async function exportSnapshot() {
  const snapshot = {format:"frmcc-v6-backup",version:1,exportedAt:new Date().toISOString(),stores:{}};
  for (const store of STORES) snapshot.stores[store] = await getAll(store);
  return snapshot;
}

export async function importSnapshot(snapshot) {
  if (!snapshot || snapshot.format !== "frmcc-v6-backup" || !snapshot.stores || typeof snapshot.stores !== "object") throw new Error("This is not a valid Fire & Rescue V6 backup.");
  for (const name of STORES) {
    const records = snapshot.stores[name] ?? [];
    if (!Array.isArray(records) || records.some(record => !record || typeof record.id !== "string")) throw new Error("Backup contains invalid records in " + name + ".");
  }
  const db = await openDatabase();
  await new Promise((resolve,reject) => {
    const tx = db.transaction(STORES,"readwrite");
    for (const name of STORES) {
      const store = tx.objectStore(name);
      store.clear();
      for (const record of (snapshot.stores[name] ?? [])) store.put(record);
    }
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error ?? new Error("Backup restore failed."));
    tx.onabort = () => reject(tx.error ?? new Error("Backup restore was cancelled."));
  });
  return true;
}
