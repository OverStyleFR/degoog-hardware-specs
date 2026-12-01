import { lookupArk } from "./ark.js";
import { lookupLocalCpu } from "./local-db.js";
import { lookupWikipediaCpu } from "./wikipedia-cpu.js";

const DEFAULT_ONLINE_TIMEOUT_MS = 10000;

const cleanText = (text) =>
  String(text ?? "")
    .replace(/[®™]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const arkName = (name) => cleanText(name).replace(/\s+Processor$/i, "");

const fromArk = async (query, options) => {
  const found = await lookupArk(query, options);
  if (!found || found.matches.length === 0) return { status: "notfound" };
  const [best, ...others] = found.matches;
  return {
    status: "found",
    source: "ark",
    cpu: {
      ...best,
      name: arkName(best.name),
      igpu: best.igpu ? cleanText(best.igpu) : null,
      architecture: best.architecture?.replace(/^Products formerly\s+/i, "") ?? null,
    },
    others: others.slice(0, 6).map((other) => ({ name: arkName(other.name), url: other.url })),
  };
};

const settleWithin = (promise, ms) =>
  new Promise((resolve) => {
    const timeout = Number.isFinite(ms) ? Math.max(0, ms) : DEFAULT_ONLINE_TIMEOUT_MS;
    const timer = setTimeout(() => resolve({ status: "error" }), timeout);
    Promise.resolve(promise).then(
      (result) => {
        clearTimeout(timer);
        resolve(result);
      },
      () => {
        clearTimeout(timer);
        resolve({ status: "error" });
      },
    );
  });

export const lookupCpu = async (
  query,
  { localDb, official = false, onlineTimeoutMs = DEFAULT_ONLINE_TIMEOUT_MS, ...options },
) => {
  const online = official ? [fromArk, lookupWikipediaCpu] : [lookupWikipediaCpu];
  for (const lookup of online) {
    const result = await settleWithin(
      Promise.resolve().then(() => lookup(query, options)),
      onlineTimeoutMs,
    );
    if (result.status === "found") return result;
  }
  return lookupLocalCpu(query, localDb);
};
