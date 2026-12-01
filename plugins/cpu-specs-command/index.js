import { createCache } from "./cache.js";
import { loadLocalDb } from "./local-db.js";
import { lookupCpu } from "./lookup.js";
import { renderFound, renderNotFound, renderUsage } from "./cpu-render.js";
import { withInlineStyle } from "./card.js";

let template = "";
let style = "";
let official = false;
const MAX_QUERY_LENGTH = 200;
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
  supportsNojs: true,
  name: "CPU specs",
  description: "Main specs of a processor (Wikipedia, with a local copy): !cpu <model>",
  trigger: "cpu",
  aliases: ["processor"],
  settingsSchema,

  async init(ctx) {
    template = ctx.template;
    style = await ctx.readFile("style.css").catch(() => "");
  },

  configure(settings) {
    official = settings?.intelArk === true || settings?.intelArk === "true";
  },

  async execute(args, context) {
    try {
      const query = String(args ?? "").trim();
      const html = (value) => (context?.nojs ? withInlineStyle(value, style) : value);
      if (!query) return { title: "CPU specs", html: html(renderUsage()) };
      if (query.length > MAX_QUERY_LENGTH) {
        return { title: "CPU specs", html: html(renderNotFound(query)) };
      }
      const result = await lookupCpu(query, {
        doFetch: fetch,
        cache,
        inflight,
        localDb,
        official,
      });
      if (result.status === "found") {
        return { title: result.cpu.name, html: html(renderFound(result, template)) };
      }
      return { title: "CPU specs", html: html(renderNotFound(query)) };
    } catch {
      // The command should still produce a valid result if an upstream or
      // renderer unexpectedly throws; the host will not need to handle it.
      return { title: "CPU specs", html: "" };
    }
  },
};
