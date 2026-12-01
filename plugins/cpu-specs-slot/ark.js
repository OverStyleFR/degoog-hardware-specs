import * as cheerio from "cheerio";
import { createCache } from "./cache.js";
import { parseCpuName, rankCandidates } from "./query.js";
import { expandTable } from "./tables.js";
import { clean, isMissing, parseCache, parseGHz, parseInteger, parseWatts } from "./values.js";

export const ARK_USER_AGENT =
  "degoog-hardware-specs/1.0 (https://github.com/OverStyleFR/degoog-hardware-specs)";

const ORIGIN = "https://www.intel.com";
const SKU_PATH = "/content/www/us/en/products/sku/";
const HOUR = 60 * 60 * 1000;
const SERIES_TTL = 7 * 24 * HOUR;
const SKU_TTL = 30 * 24 * HOUR;
const FETCH_TIMEOUT_MS = 8000;
const INTEL_FAMILIES = new Set([
  "i3",
  "i5",
  "i7",
  "i9",
  "ultra 5",
  "ultra 7",
  "ultra 9",
  "xeon",
  "pentium",
  "celeron",
]);
const SERIES_COLUMNS = {
  name: /^product name/i,
  launched: /^launch date/i,
  cores: /^total cores/i,
  turbo: /^max turbo/i,
  cache: /^cache$/i,
  gpu: /^gpu name/i,
};
const defaultCache = createCache();

// Key: "<family> <first two digits of the model>". Only the generations seen in saved samples.
const SERIES_PAGES = new Map([
  [
    "i7 13",
    `${ORIGIN}/content/www/us/en/products/sku/series/230486/13th-generation-intel-core-i7-processors.html`,
  ],
]);

export const arkSeriesUrlFor = (model, family) => {
  const generation = String(model ?? "").match(/^\d{2}/)?.[0];
  if (!generation) return null;
  return SERIES_PAGES.get(`${String(family ?? "").toLowerCase()} ${generation}`) ?? null;
};

const skuUrl = (href) => {
  if (!href) return null;
  try {
    const url = new URL(href, ORIGIN);
    return url.hostname === "www.intel.com" && url.pathname.startsWith(SKU_PATH)
      ? `${ORIGIN}${url.pathname}`
      : null;
  } catch {
    return null;
  }
};

export const parseArkSeriesPage = (html) => {
  const $ = cheerio.load(String(html ?? ""));
  for (const table of $("table").toArray()) {
    const [header = [], ...body] = expandTable($, table);
    const column = Object.fromEntries(
      Object.entries(SERIES_COLUMNS).map(([key, pattern]) => [
        key,
        header.findIndex((cell) => pattern.test(cell?.text ?? "")),
      ]),
    );
    if (column.name < 0) continue;
    const text = (row, key) => row[column[key]]?.text ?? "";
    return body.flatMap((row) => {
      const link = $(row[column.name]?.el).find("a[href]").first();
      const url = skuUrl(link.attr("href"));
      const name = clean(link.text());
      if (!url || !name) return [];
      return [
        {
          name,
          url,
          launched: text(row, "launched") || null,
          cores: parseInteger(text(row, "cores")),
          turbo: parseGHz(text(row, "turbo")),
          cache: parseCache(text(row, "cache")),
          gpu: text(row, "gpu") || null,
        },
      ];
    });
  }
  return [];
};

const specValues = ($) => {
  const values = new Map();
  $("th").each((_, th) => {
    const td = $(th).next("td.value");
    if (td.length === 0) return;
    const key = $(th).find(".row-key").first();
    const label = clean((key.length ? key : $(th)).text().replace(/[‡†]/g, ""));
    const copy = td.find("[data-copy-text]").first().attr("data-copy-text");
    const value = clean(copy ?? (td.find(".row-value").text() || td.text()));
    if (label && !values.has(label)) values.set(label, value);
  });
  return values;
};

export const parseArkSkuPage = (html, url) => {
  const $ = cheerio.load(String(html ?? ""));
  const specs = specValues($);
  if (!specs.has("Total Cores") && !specs.has("Total Threads")) return null;
  const text = (label) => {
    const value = specs.get(label) ?? "";
    return isMissing(value) ? "" : value;
  };
  const title = $("h1").first().clone();
  title.find("span").remove();
  const pCores = parseInteger(text("# of Performance-cores"));
  const eCores = parseInteger(text("# of Efficient-cores"));
  const pBase = parseGHz(text("Performance-core Base Frequency"));
  const eBase = parseGHz(text("Efficient-core Base Frequency"));
  return {
    name: clean(title.text()) || null,
    url: url ?? $('link[rel="canonical"]').attr("href") ?? null,
    cores:
      parseInteger(text("Total Cores")) ??
      (pCores !== null && eCores !== null ? pCores + eCores : null),
    pCores,
    eCores,
    threads: parseInteger(text("Total Threads")),
    l2: parseCache(text("Total L2 Cache")),
    l3: parseCache(text("Cache")),
    baseClock:
      pBase || eBase
        ? [pBase && `${pBase} (P)`, eBase && `${eBase} (E)`].filter(Boolean).join(" / ")
        : parseGHz(text("Processor Base Frequency")),
    boostClock: parseGHz(text("Max Turbo Frequency")),
    tdp: parseWatts(text("Processor Base Power")),
    maxTurboPower: parseWatts(text("Maximum Turbo Power")),
    socket: text("Sockets Supported") || null,
    launched: text("Launch Date") || null,
    process: text("Lithography") || null,
    igpu: text("GPU Name") || null,
    architecture: text("Code Name") || null,
    source: "Intel ARK",
  };
};

const fetchHtml = async (url, { doFetch }) => {
  try {
    const res = await doFetch(url, {
      headers: { "User-Agent": ARK_USER_AGENT, Accept: "text/html" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
};

// Returns { matches, listUrl }: matches[0] is the full record of the best match, the others are
// series summaries. Returns null for non-Intel or unmapped models, or when the site failed.
export const lookupArk = async (
  query,
  { doFetch = fetch, cache = defaultCache, now = Date.now } = {},
) => {
  const { family, model } = parseCpuName(query);
  if (!model || !INTEL_FAMILIES.has(family)) return null;
  const listUrl = arkSeriesUrlFor(model, family);
  if (!listUrl) return null;
  const deps = { doFetch, cache, now };

  const seriesKey = `ark:series:${listUrl}`;
  let rows = cache.get(seriesKey);
  if (rows === undefined) {
    const html = await fetchHtml(listUrl, deps);
    if (html === null) return null;
    rows = parseArkSeriesPage(html);
    if (rows.length > 0) cache.set(seriesKey, rows, SERIES_TTL);
  }

  const [best, ...others] = rankCandidates(query, rows);
  if (!best) return { matches: [], listUrl };

  const skuKey = `ark:sku:${best.url}`;
  let record = cache.get(skuKey);
  if (record === undefined) {
    const html = await fetchHtml(best.url, deps);
    if (html === null) return null;
    record = parseArkSkuPage(html, best.url);
    if (record === null) return null;
    cache.set(skuKey, record, SKU_TTL);
  }
  const full = { ...record, name: record.name ?? best.name };
  return { matches: [full, ...others.map((row) => ({ ...row }))], listUrl };
};
