import { createCache } from "./cache.js";
import { loadLocalDb } from "./local-db.js";
import { lookupCpu } from "./lookup.js";
import { renderFound } from "./cpu-render.js";
import { looksLikeCpu } from "./query.js";
import { withInlineStyle } from "./card.js";

let template = "";
let style = "";
let official = false;
const cache = (globalThis.hwSpecsCache ??= createCache());
const inflight = (globalThis.hwSpecsInflight ??= new Map());
const localDb = (globalThis.hwSpecsLocalDb ??= loadLocalDb(new URL("./cpu-db.json", import.meta.url)));
const MAX_QUERY_LENGTH = 200;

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
  supportsNojs: true,
  timeoutMs: 30000,
  settingsSchema,

  async init(ctx) {
    template = ctx.template;
    style = await ctx.readFile("style.css").catch(() => "");
  },

  configure(settings) {
    official = settings?.intelArk === true || settings?.intelArk === "true";
  },

  trigger(query) {
    const text = String(query ?? "").trim();
    return (
      text.length > 0 &&
      text.length <= MAX_QUERY_LENGTH &&
      !text.startsWith("!") &&
      looksLikeCpu(text)
    );
  },

  async execute(query, context) {
    try {
      const text = String(query ?? "").trim();
      if (!text) return { html: "" };
      const result = await lookupCpu(text, {
        doFetch: fetch,
        cache,
        inflight,
        localDb,
        official,
      });
      const html = result.status === "found" ? renderFound(result, template) : "";
      return { html: context?.nojs ? withInlineStyle(html, style) : html };
    } catch {
      return { html: "" };
    }
  },
};

export default { slot };
