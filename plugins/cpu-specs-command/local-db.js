import { readFileSync } from "node:fs";
import { rankCandidates } from "./query.js";

export const loadLocalDb = (fileUrl) => {
  try {
    return JSON.parse(readFileSync(fileUrl, "utf8"));
  } catch {
    return { records: [] };
  }
};

export const lookupLocalCpu = (query, db) => {
  const [cpu, ...others] = rankCandidates(query, db?.records ?? []);
  if (!cpu) return { status: "notfound" };
  return {
    status: "found",
    source: "local",
    snapshot: db.generatedAt ?? null,
    cpu,
    others: others.slice(0, 6),
  };
};
