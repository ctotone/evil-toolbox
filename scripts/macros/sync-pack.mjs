// Explicit DEV operation only. No hooks; never run automatically on world load.
const PACK_ID = "evil-toolbox.macros";
const SOURCE_ROOT = new URL("../../sources/macros/", import.meta.url);
let running = false;

async function readJson(file) {
  const response = await fetch(new URL(file, SOURCE_ROOT), { cache: "no-store" });
  if (!response.ok) throw new Error(`Impossible de lire la source ${file} (${response.status}).`);
  return response.json();
}

export async function readMacroSources(read = readJson) {
  const index = await read("index.json");
  if (!Array.isArray(index) || !index.length) throw new Error("Inventaire des macros invalide.");
  const seen = new Set();
  const records = [];
  for (const row of index) {
    if (!/^[a-z0-9-]+\.json$/.test(row.file) || !/^[a-zA-Z0-9]{16}$/.test(row.id) || seen.has(row.id)) {
      throw new Error("Identifiant ou fichier de macro invalide ou dupliqué.");
    }
    const data = await read(row.file);
    if (data._id !== row.id || data.name !== row.name || data.type !== "script" || typeof data.command !== "string") {
      throw new Error(`Source incohérente : ${row.file}`);
    }
    seen.add(row.id);
    records.push(data);
  }
  return records;
}

export function planMacroPack(records, existing) {
  const byId = new Map(existing.map(doc => [doc.id ?? doc._id, doc]));
  const update = [], create = [], unchanged = [];
  const desiredNames = new Set();
  const desiredIds = new Set();
  for (const record of records) {
    if (desiredNames.has(record.name) || desiredIds.has(record._id)) throw new Error(`Source en double : ${record.name}`);
    desiredNames.add(record.name);
    desiredIds.add(record._id);
    const doc = byId.get(record._id);
    if ((doc && doc.name !== record.name) || existing.some(other => other.name === record.name && (other.id ?? other._id) !== record._id)) {
      throw new Error(`Conflit de nom ou d'identifiant : ${record.name}. Aucune modification effectuée.`);
    }
    if (!doc) create.push({ folder: null, ...record });
    else if (doc.command !== record.command) update.push({ _id: record._id, command: record.command });
    else unchanged.push(record._id);
  }
  return { update, create, unchanged };
}

export async function syncMacroPack({ apply = false, context = game, read = readJson } = {}) {
  if (!context?.user?.isGM) throw new Error("Réservé au MJ.");
  if (running) throw new Error("Synchronisation déjà en cours.");
  running = true;
  try {
    const pack = context.packs.get(PACK_ID);
    if (!pack || pack.documentName !== "Macro") throw new Error(`Compendium introuvable : ${PACK_ID}`);
    const records = await readMacroSources(read);
    const docs = await pack.getDocuments();
    const plan = planMacroPack(records, docs);
    const report = { updates: plan.update.length, creations: plan.create.length, unchanged: plan.unchanged.length, applied: false };
    if (!apply || (!plan.update.length && !plan.create.length)) return report;
    const originalLock = pack.locked;
    const Macro = pack.documentClass;
    try {
      if (originalLock) await pack.configure({ locked: false });
      if (plan.update.length) await Macro.updateDocuments(plan.update, { pack: PACK_ID });
      if (plan.create.length) await Macro.createDocuments(plan.create, { pack: PACK_ID, keepId: true });
      const verified = await pack.getDocuments();
      for (const record of records) {
        const doc = verified.find(d => d.id === record._id);
        if (!doc || doc.name !== record.name || doc.command !== record.command) throw new Error(`Contrôle de synchronisation échoué : ${record.name}`);
      }
      report.applied = true;
      return report;
    } finally {
      if (originalLock && !pack.locked) await pack.configure({ locked: true });
    }
  } finally {
    running = false;
  }
}
