import { createCache } from "./cache.js";
import { loadLocalDb } from "./local-db.js";
import { lookupCpu } from "./lookup.js";
import { renderFound, renderNotFound, renderUsage } from "./cpu-render.js";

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

export default {
  isClientExposed: false,
  name: "CPU specs",
  description: "Main specs of a processor (Wikipedia, with a local copy): !cpu <model>",
  trigger: "cpu",
  aliases: ["processor"],
  settingsSchema,

  init(ctx) {
    template = ctx.template;
  },

  configure(settings) {
    official = settings?.intelArk === true || settings?.intelArk === "true";
  },

  async execute(args) {
    const query = args.trim();
    if (!query) return { title: "CPU specs", html: renderUsage() };
    const result = await lookupCpu(query, { doFetch: fetch, cache, inflight, localDb, official });
    if (result.status === "found") {
      return { title: result.cpu.name, html: renderFound(result, template) };
    }
    return { title: "CPU specs", html: renderNotFound(query) };
  },
};
