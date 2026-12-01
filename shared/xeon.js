import * as cheerio from "cheerio";
import { expandTable } from "./tables.js";
import { clean, isMissing, parseCache, parseCoresThreads, parseGHz, parseWatts } from "./values.js";
import { wikiPageUrl } from "./wiki.js";

export const XEON_SOURCES = [
  "List of Intel Xeon processors (P6-based)",
  "List of Intel Xeon processors (NetBurst-based)",
  "List of Intel Xeon processors (Yonah-based)",
  "List of Intel Xeon processors (Core-based)",
  "List of Intel Xeon processors (Nehalem-based)",
  "List of Intel Xeon processors (Sandy Bridge–based)",
  "List of Intel Xeon processors (Ivy Bridge–based)",
  "List of Intel Xeon processors (Haswell-based)",
  "List of Intel Xeon processors (Broadwell-based)",
  "List of Intel Xeon processors (Skylake-based)",
  "List of Intel Xeon processors (Kaby Lake-based)",
  "List of Intel Xeon processors (Coffee Lake-based)",
  "List of Intel Xeon processors (Cascade Lake–based)",
  "List of Intel Xeon processors (Comet Lake-based)",
  "Cooper Lake (microprocessor)",
  "List of Intel Xeon processors (Ice Lake-based)",
  "List of Intel Xeon processors (Rocket Lake-based)",
  "Tiger Lake",
  "Raptor Lake",
  "Sapphire Rapids",
  "Emerald Rapids",
  "Sierra Forest",
  "Granite Rapids",
  "Clearwater Forest",
].map((title) => ({
  vendor: "intel",
  family: "xeon",
  brand: "Intel",
  title,
  ...(title === "Sierra Forest" ? { branding: "Xeon 6" } : {}),
  ...(title === "Sierra Forest" ? { architecture: "Sierra Forest", process: "Intel 3" } : {}),
  ...(title === "Clearwater Forest" ? { architecture: "Clearwater Forest" } : {}),
}));

const text = (row, index) => (index >= 0 && row[index] ? row[index].text : "");
const firstIndex = (labels, test) => labels.findIndex(test);
const allIndexes = (labels, test) => labels.flatMap((label, index) => (test(label) ? [index] : []));

const headerRowsOf = (grid) => {
  const headers = [];
  for (const row of grid) {
    const uniqueTexts = new Set(row.map((cell) => cell?.text ?? "").filter(Boolean));
    if (
      row.length === 0 ||
      !row.every((cell) => cell && cell.header) ||
      (headers.length > 0 && uniqueTexts.size === 1)
    ) {
      break;
    }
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
        parts.push(clean(cell.text));
      }
    }
    return parts.join(" ").toLowerCase();
  });
};

const columnsOf = (labels) => {
  const modelIndexes = allIndexes(
    labels,
    (label) => /(?:model(?: number)?|processor model|sku)$/.test(label) && !label.includes("gpu"),
  );
  const clockBase = firstIndex(
    labels,
    (label) =>
      !label.includes("gpu") &&
      (label.includes("frequency") || label.includes("clock")) &&
      (label.includes("base") || /^frequency$/.test(label)),
  );
  return {
    model: modelIndexes.at(-1) ?? -1,
    branding: firstIndex(labels, (label) => /processor branding|processor family|^branding$/.test(label)),
    coresThreads: firstIndex(labels, (label) => label.includes("cores") && label.includes("threads")),
    cores: firstIndex(labels, (label) => /^cores$/.test(label)),
    base: clockBase,
    boost: firstIndex(
      labels,
      (label) =>
        !label.includes("gpu") &&
        (label.includes("turbo") || label.includes("boost")) &&
        !label.includes("tdp"),
    ),
    l3: firstIndex(labels, (label) => /l3 cache|cache l3|smart ?cache/.test(label)),
    tdp: firstIndex(labels, (label) => /^tdp$|tdp.*base|processor base power/.test(label)),
    tdpMax: firstIndex(labels, (label) => /tdp.*turbo|maximum turbo power/.test(label)),
    socket: firstIndex(labels, (label) => /socket/.test(label)),
    release: firstIndex(
      labels,
      (label) => /release date|launch date|^release$/.test(label) && !/msrp|price/.test(label),
    ),
    igpu: firstIndex(labels, (label) => /gpu model|integrated gpu/.test(label)),
  };
};

const hasSpecColumns = (columns) =>
  columns.model >= 0 &&
  (columns.coresThreads >= 0 ||
    columns.cores >= 0 ||
    columns.base >= 0 ||
    columns.boost >= 0 ||
    columns.tdp >= 0);

const headingDetails = (heading) => {
  const raw = clean(heading).replace(/"/g, "");
  const process = raw.match(/(\d+(?:\.\d+)?\s*nm)/i)?.[1] ?? null;
  const architecture = clean(
    raw
      .replace(/\([^)]*\d+(?:\.\d+)?\s*nm[^)]*\)/i, "")
      .replace(/\s*\([^)]*(?:workstation|server)[^)]*\)\s*$/i, ""),
  );
  const architectureIsUseful =
    process !== null ||
    /(?:p6|netburst|yonah|core|nehalem|westmere|sandy|ivy|haswell|broadwell|skylake|kaby|coffee|comet|rocket|tiger|raptor|sapphire|emerald|sierra|granite|clearwater)\b/i.test(
      architecture,
    );
  return { architecture: architectureIsUseful ? architecture || null : null, process };
};

const makeName = ({ model, branding, group }) => {
  if (/xeon/i.test(model)) return model;
  if (/xeon/i.test(branding)) {
    return /(?:e|w|d)$/i.test(branding) ? `${branding}-${model}` : `${branding} ${model}`;
  }
  const normalizedGroup = clean(group);
  if (/xeon/i.test(normalizedGroup)) {
    const familyMatch = normalizedGroup.match(
      /\b(Xeon\s+(?:Bronze|Silver|Gold|Platinum|Max|W(?:-\d+)?|E(?:-\d+)?|D(?:-\d+)?))\b/i,
    );
    if (familyMatch) {
      const xeonFamily = clean(familyMatch[1]);
      return /^[ewd]\d/i.test(model) ? `Xeon ${model}` : `${xeonFamily} ${model}`;
    }
    if (/\bxeon\b/i.test(normalizedGroup)) return `Xeon ${model}`;
    return /^[ewd]\d/i.test(model) ? `Xeon ${model}` : `${normalizedGroup} ${model}`;
  }
  return null;
};

const validName = (name) =>
  name &&
  /\bxeon\b/i.test(name) &&
  !/^(xeon|xeon processors?)$/i.test(name) &&
  !/\b(?:uniprocessor|p-core|e-core|socket|skus?|standard power)\b/i.test(name);

const plausibleClock = (raw) => {
  const value = clean(raw);
  // Turbo tables sometimes contain per-core ratios (for example 6/6/7/9),
  // which parseGHz must not mistake for a 6 GHz clock.
  if (!value || /[\/–—]/.test(value)) return null;
  const clock = parseGHz(value);
  const number = clock ? Number.parseFloat(clock) : NaN;
  return Number.isFinite(number) && number > 0 && number <= 8 ? clock : null;
};

const plausibleCoreData = (coreData) =>
  coreData &&
  coreData.cores > 0 &&
  coreData.cores <= 512 &&
  (coreData.threads === null ||
    (coreData.threads >= coreData.cores && coreData.threads <= coreData.cores * 4))
    ? coreData
    : null;

const plausibleWatts = (raw) => {
  const value = parseWatts(raw);
  const number = value ? Number.parseFloat(value) : NaN;
  return Number.isFinite(number) && number > 0 && number <= 1000 ? value : null;
};

const recordOf = (row, columns, source, section, details, group) => {
  const model = clean(text(row, columns.model));
  const branding = clean(text(row, columns.branding)) || source.branding || "";
  const name = makeName({ model, branding, group })?.replace(/[()]/g, "");
  if (!validName(name) || isMissing(model)) return null;
  const coreData = plausibleCoreData(
    parseCoresThreads(text(row, columns.coresThreads >= 0 ? columns.coresThreads : columns.cores)),
  );
  const released = text(row, columns.release);
  const gpu = text(row, columns.igpu);
  const baseClock = plausibleClock(text(row, columns.base));
  const parsedBoost = plausibleClock(text(row, columns.boost));
  const boostClock =
    parsedBoost && (!baseClock || Number.parseFloat(parsedBoost) >= Number.parseFloat(baseClock))
      ? parsedBoost
      : null;
  const l3 = parseCache(text(row, columns.l3));
  const tdp = plausibleWatts(text(row, columns.tdp));
  if (!coreData && !baseClock && !boostClock && !l3 && !tdp) return null;
  return {
    name: `Intel ${name.replace(/^Intel\s+/i, "")}`,
    url: wikiPageUrl(source.title, section),
    cores: coreData?.cores ?? null,
    pCores: null,
    eCores: null,
    threads: coreData?.threads ?? null,
    baseClock,
    boostClock,
    l3,
    tdp,
     tdpMax: plausibleWatts(text(row, columns.tdpMax)),
    socket: isMissing(text(row, columns.socket)) ? null : clean(text(row, columns.socket)),
    launched: isMissing(released) ? null : clean(released),
    igpu: isMissing(gpu) ? null : clean(gpu),
    architecture: details.architecture,
    process: details.process,
  };
};

const score = (record) => Object.values(record).filter((value) => value !== null && value !== "").length;
const keyOf = (record) => record.name.toLowerCase().replace(/[^a-z0-9]/g, "");

export const dedupeXeons = (records) => {
  const byName = new Map();
  for (const record of records) {
    const key = keyOf(record);
    const existing = byName.get(key);
    if (key && (!existing || score(record) > score(existing))) byName.set(key, record);
  }
  return [...byName.values()];
};

export const parseXeonPage = (html, source) => {
  const $ = cheerio.load(html);
  const records = [];
  let section = "";
  let details = { architecture: source.architecture ?? null, process: source.process ?? null };
  let group = "";
  $("h2, h3, h4, table").each((_, element) => {
    if (element.name !== "table") {
      section = $(element).attr("id") ?? $(element).find("[id]").first().attr("id") ?? section;
      const next = headingDetails($(element).text());
      if (next.architecture || next.process) {
        details = {
          architecture: next.architecture ?? details.architecture,
          process: next.process ?? details.process,
        };
      }
      group = $(element).text();
      return;
    }
    const grid = expandTable($, element);
    const headers = headerRowsOf(grid);
    if (headers.length === 0) return;
    const columns = columnsOf(labelsOf(headers));
    if (!hasSpecColumns(columns)) return;
    let tableGroup = group;
    for (const row of grid.slice(headers.length)) {
      const nonEmpty = [...new Set(row.map((cell) => cell?.text ?? "").filter(Boolean))];
       // Wikipedia uses repeated-cell rows as visual group labels ("Quad
       // Core", "Xeon Gold", ...). They are not processor records.
       if (nonEmpty.length === 1) {
         tableGroup = nonEmpty[0];
         continue;
       }
      const candidate = recordOf(row, columns, source, section, details, tableGroup);
      if (candidate) {
        records.push(candidate);
      }
    }
  });
  return dedupeXeons(records);
};
