import { createCache } from "./cache.js";
import { loadLocalDb } from "./local-db.js";
import { lookupCpu } from "./lookup.js";
import { renderFound } from "./cpu-render.js";
import { looksLikeCpu } from "./query.js";

let template = "";
let official = false;
const cache = (globalThis.hwSpecsCache ??= createCache());
const inflight = (globalThis.hwSpecsInflight ??= new Map());
const localDb = (globalThis.hwSpecsLocalDb ??= loadLocalDb(new URL("./cpu-db.json", import.meta.url)));

const settingsSchema = [
  {
    key: "intelArk",
    label: "Use Intel ARK for Intel CPUs",
    type: "toggle",
    default: "false",
    description: "Off by default. Enable it only if this instance has Intel's written permission.",
  },
];

export const slot = {
  name: "CPU specs",
  description: "Shows the main specs of a processor above the results when the query looks like a processor model.",
  position: "above-results",
  timeoutMs: 30000,
  settingsSchema,

  init(ctx) {
    template = ctx.template;
  },

  configure(settings) {
    official = settings?.intelArk === true || settings?.intelArk === "true";
  },

  trigger(query) {
    const text = query.trim();
    return !text.startsWith("!") && looksLikeCpu(text);
  },

  async execute(query) {
    const result = await lookupCpu(query.trim(), { doFetch: fetch, cache, inflight, localDb, official });
    return { html: result.status === "found" ? renderFound(result, template) : "" };
  },
};

export default { slot };
