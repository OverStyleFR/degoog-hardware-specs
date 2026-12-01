import { readFileSync } from "node:fs";
import { rankCandidates } from "./query.js";

export const loadLocalDb = (fileUrl) => {
  let loaded = false;
  let value = { records: [] };
  const load = () => {
    if (loaded) return;
    loaded = true;
    try {
      const parsed = JSON.parse(readFileSync(fileUrl, "utf8"));
      if (parsed && Array.isArray(parsed.records)) value = parsed;
    } catch {
      // The local copy is an optional fallback.
    }
  };
  return new Proxy({ records: [] }, {
    get(target, property, receiver) {
      load();
      return Reflect.get(value, property, receiver);
    },
    has(target, property) {
      load();
      return property in value;
    },
    ownKeys() {
      load();
      return Reflect.ownKeys(value);
    },
    getOwnPropertyDescriptor(target, property) {
      load();
      return Object.getOwnPropertyDescriptor(value, property);
    },
  });
};

export const lookupLocalCpu = (query, db) => {
  const [cpu, ...others] = rankCandidates(query, db?.records ?? []);
  if (!cpu) return { status: "notfound" };
  return {
    status: "found",
    source: "local",
    snapshot: db?.generatedAt ?? null,
    cpu,
    others: others.slice(0, 6),
  };
};
