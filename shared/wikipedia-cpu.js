import * as cheerio from "cheerio";
import { expandTable } from "./tables.js";
import {
  clean,
  isMissing,
  parseCache,
  parseCoresThreads,
  parseGHz,
  parseInteger,
  parseWatts,
} from "./values.js";
import { parseCpuName, rankCandidates } from "./query.js";
import { fetchRenderedPage, wikiPageUrl } from "./wiki.js";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const SOURCES = {
  intel: { vendor: "intel", brand: "Intel", title: "List of Intel Core desktop processors" },
  intelMobile: {
    vendor: "intel",
    brand: "Intel",
    title: "List of Intel Core mobile processors",
    mobile: true,
  },
  amd: { vendor: "amd", brand: "AMD", title: "List of AMD Ryzen processors" },
};

const INTEL_GENERATIONS = {
  12: { architecture: "Alder Lake", socket: "LGA 1700", process: null },
  13: { architecture: "Raptor Lake", socket: "LGA 1700", process: "Intel 7" },
  14: { architecture: "Raptor Lake Refresh", socket: "LGA 1700", process: "Intel 7" },
};

const AMD_SERIES = {
  3: { architecture: "Zen 2", socket: "AM4", process: null },
  5: { architecture: "Zen 3", socket: "AM4", process: "TSMC N7" },
  7: { architecture: "Zen 4", socket: "AM5", process: "TSMC N5" },
  9: { architecture: "Zen 5", socket: "AM5", process: "TSMC N4X" },
};

const NO_DETAILS = { architecture: null, socket: null, process: null };

const MOBILE_SECTION = "Mobile_processors";
const MOBILE_INTEL_MODEL = /(?:u|p|h|hx|hk)$/i;

// AMD mobile tables name their architecture in the section heading
// (for example "Cezanne and Barceló (Zen 3/GCN5 based)"), while one
// generation can mix several architectures. Read it from there instead of
// reusing the desktop series map.
const architectureOf = (section) => {
  if (!section) return null;
  const text = section.replace(/_/g, " ");
  const zen = text.match(/\bZen\s*(\d+)(\s*\+)?/i);
  if (zen) return `Zen ${zen[1]}${zen[2] ? "+" : ""}`;
  if (/\bZen\s*\+/i.test(text)) return "Zen+";
  if (/\bZen\b/i.test(text)) return "Zen";
  return null;
};

const amdDetails = (model, section, mobile) => {
  if (mobile) return { architecture: architectureOf(section), socket: null, process: null };
  const generation = Math.floor((parseInteger(model) ?? 0) / 1000);
  return AMD_SERIES[generation] ?? NO_DETAILS;
};

export const sourceFor = (query) => {
  const { family, model } = parseCpuName(query);
  if (model === null) return null;
  if (family !== null) {
    if (/^(i[3579]|ultra)\b/.test(family)) {
      return MOBILE_INTEL_MODEL.test(model) ? SOURCES.intelMobile : SOURCES.intel;
    }
    if (/^ryzen\b/.test(family)) return SOURCES.amd;
    if (family === "xeon") return null;
    return null;
  }
  if (/^1[0-4]\d{3}/.test(model)) {
    return MOBILE_INTEL_MODEL.test(model) ? SOURCES.intelMobile : SOURCES.intel;
  }
  if (/^[3-9]\d{3}x/.test(model)) return SOURCES.amd;
  return null;
};

const labelIndex = (labels, test, last = false) => {
  const hits = labels.flatMap((label, index) => (test(label) ? [index] : []));
  if (hits.length === 0) return -1;
  return last ? hits.at(-1) : hits[0];
};

const columnsOf = (labels) => ({
  // "Model" alone, or the model half of a merged "Branding and model" header.
  // Never the GPU model column, which the AMD mobile tables also call "GPU model".
  model: labelIndex(
    labels,
    (l) => l.includes("branding and model") || (/^model\b/.test(l) && !/\bgpu\b/.test(l)),
    true,
  ),
  pCores: labelIndex(labels, (l) => l.includes("p-core") && l.includes("cores")),
  eCores: labelIndex(labels, (l) => l.includes("e-core") && l.includes("cores")),
  coresThreads: labelIndex(
    labels,
    (l) => l.includes("cores") && l.includes("threads") && !l.includes("-core"),
  ),
  pBase: labelIndex(labels, (l) => l.includes("p-core") && l.includes("base")),
  pBoost: labelIndex(labels, (l) => l.includes("p-core") && l.includes("turbo") && !l.includes("tvb")),
  eBase: labelIndex(labels, (l) => l.includes("e-core") && l.includes("base")),
  eBoost: labelIndex(labels, (l) => l.includes("e-core") && l.includes("turbo") && !l.includes("tvb")),
  base: labelIndex(labels, (l) => l.includes("clock") && l.includes("base") && !l.includes("-core")),
  boost: labelIndex(labels, (l) => l.includes("clock") && l.includes("boost") && !l.includes("-core")),
  l3: labelIndex(labels, (l) => /smart ?cache|l3/.test(l)),
  tdp: labelIndex(labels, (l) => l.includes("tdp") && !l.includes("turbo")),
  tdpMax: labelIndex(labels, (l) => l.includes("tdp") && l.includes("turbo")),
  release: labelIndex(labels, (l) => l.includes("release")),
  igpu: labelIndex(
    labels,
    (l) => (l.includes("integrated gpu") && l.includes("model")) || l.startsWith("gpu model"),
  ),
});

const isSkuTable = (columns) =>
  columns.model >= 0 &&
  columns.release >= 0 &&
  (columns.pCores >= 0 || columns.coresThreads >= 0) &&
  (columns.pBase >= 0 || columns.base >= 0);

const headerRowsOf = (grid) => {
  const headers = [];
  for (const row of grid) {
    if (row.length === 0 || !row.every((cell) => cell && cell.header)) break;
    headers.push(row);
  }
  return headers;
};

const labelsOf = (headers) => {
  const width = Math.max(...headers.map((row) => row.length));
  return Array.from({ length: width }, (_, column) => {
    const seen = new Set();
    const parts = [];
    for (const row of headers) {
      const cell = row[column];
      if (cell && !seen.has(cell)) {
        seen.add(cell);
        parts.push(cell.text);
      }
    }
    return parts.join(" ").toLowerCase();
  });
};

const isBrandingOf = (source, branding) =>
  source.vendor === "intel" ? /^Core\b/.test(branding) : /^Ryzen \d\b/.test(branding);

const pairLabel = (p, e) => (p && e ? `${p} (P) / ${e} (E)` : p);

const sectionIdOf = ($, element) =>
  $(element).attr("id") ?? $(element).find("[id]").first().attr("id") ?? null;

const skuRecord = (row, columns, source, section, mobile = false) => {
  const text = (index) => (index >= 0 && row[index] ? row[index].text : "");
  const branding = text(0);
  const model = text(columns.model).replace(/\s+/g, "").replace(/[()]/g, "");
  if (!model || isMissing(model) || !isBrandingOf(source, branding)) return null;
  // Mobile tables fold the PRO variant into the model cell ("(PRO) 7730U").
  // Keep a space so the record name parses back into family + model.
  const shownModel = mobile
    ? model.replace(/^\(PRO\)/i, "PRO ").replace(/^PRO(?=\d)/i, "PRO ")
    : model;
  const main = parseCoresThreads(text(columns.pCores >= 0 ? columns.pCores : columns.coresThreads));
  if (!main) return null;
  const extra = columns.eCores >= 0 ? parseCoresThreads(text(columns.eCores)) : null;
  const hybrid = extra !== null;
  const clock = (index) => (index >= 0 ? parseGHz(text(index)) : null);
  const details =
    source.vendor === "intel"
      ? source.mobile
        ? NO_DETAILS
        : (INTEL_GENERATIONS[Math.floor((parseInteger(model) ?? 0) / 1000)] ?? NO_DETAILS)
      : amdDetails(model, section, mobile);
  const launched = text(columns.release);
  const igpu = text(columns.igpu);
  return {
    name: `${source.brand} ${branding}${source.vendor === "intel" ? "-" : " "}${shownModel}`,
    url: wikiPageUrl(source.title, section),
    cores: hybrid ? main.cores + extra.cores : main.cores,
    pCores: hybrid ? main.cores : null,
    eCores: hybrid ? extra.cores : null,
    threads: hybrid ? main.threads + extra.threads : main.threads,
    baseClock: hybrid
      ? pairLabel(clock(columns.pBase), clock(columns.eBase))
      : (clock(columns.base) ?? clock(columns.pBase)),
    boostClock: hybrid
      ? pairLabel(clock(columns.pBoost), clock(columns.eBoost))
      : (clock(columns.boost) ?? clock(columns.pBoost)),
    l3: parseCache(text(columns.l3)),
    tdp: parseWatts(text(columns.tdp)),
    tdpMax: parseWatts(text(columns.tdpMax)),
    launched: isMissing(launched) ? null : clean(launched),
    igpu: isMissing(igpu) ? null : clean(igpu),
    architecture: details.architecture,
    socket: details.socket,
    process: details.process,
  };
};

export const parseCpuPage = (html, source) => {
  const $ = cheerio.load(html);
  const records = [];
  let section = "";
  let topSection = "";
  $("h2, h3, h4, table").each((_, element) => {
    if (element.name !== "table") {
      const id = sectionIdOf($, element);
      if (id !== null) {
        section = id;
        if (element.name === "h2") topSection = id;
      }
      return;
    }
    const grid = expandTable($, element);
    const headers = headerRowsOf(grid);
    if (headers.length === 0) return;
    const columns = columnsOf(labelsOf(headers));
    if (!isSkuTable(columns)) return;
    const mobile = source.mobile || (source.vendor === "amd" && topSection === MOBILE_SECTION);
    for (const row of grid.slice(headers.length)) {
      const record = skuRecord(row, columns, source, section, mobile);
      if (record) records.push(record);
    }
  });
  const seen = new Set();
  return records.filter((record) => {
    if (seen.has(record.name)) return false;
    seen.add(record.name);
    return true;
  });
};

const loadRows = async (source, { doFetch, cache, inflight }) => {
  const key = `wikipedia-cpu:${source.title}`;
  const cached = cache.get(key);
  if (cached) return cached;
  if (inflight.has(key)) return inflight.get(key);
  const pending = (async () => {
    try {
      const html = await fetchRenderedPage(source.title, doFetch);
      const rows = parseCpuPage(html, source);
      cache.set(key, rows, WEEK_MS);
      return rows;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, pending);
  return pending;
};

export const lookupWikipediaCpu = async (query, { doFetch, cache, inflight = new Map() }) => {
  const source = sourceFor(query);
  if (source === null) return { status: "notfound" };
  let rows;
  try {
    rows = await loadRows(source, { doFetch, cache, inflight });
  } catch {
    return { status: "error" };
  }
  const [cpu, ...others] = rankCandidates(query, rows);
  if (!cpu) return { status: "notfound" };
  return { status: "found", source: "wikipedia", cpu, others: others.slice(0, 6) };
};
