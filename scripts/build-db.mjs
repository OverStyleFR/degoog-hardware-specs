import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchRenderedPage } from "../shared/wiki.js";
import { parseCpuPage, SOURCES } from "../shared/wikipedia-cpu.js";
import { XEON_SOURCES, parseXeonPage, dedupeXeons } from "../shared/xeon.js";
import { familyOf, validateDb } from "./validate-db.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const FIELD_ORDER = [
  "name",
  "url",
  "cores",
  "pCores",
  "eCores",
  "threads",
  "baseClock",
  "boostClock",
  "l3",
  "tdp",
  "tdpMax",
  "launched",
  "igpu",
  "architecture",
  "socket",
  "process",
];

const nameOf = (record) => String(record.name ?? "");
const compareText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const byVendorFamilyName = (a, b) =>
  compareText(nameOf(a).split(" ")[0], nameOf(b).split(" ")[0]) ||
  compareText(familyOf(nameOf(a)), familyOf(nameOf(b))) ||
  compareText(nameOf(a).toLowerCase(), nameOf(b).toLowerCase()) ||
  compareText(nameOf(a), nameOf(b));

const canonicalRecord = (record) => {
  const keys = [
    ...FIELD_ORDER.filter((key) => Object.hasOwn(record, key)),
    ...Object.keys(record)
      .filter((key) => !FIELD_ORDER.includes(key))
      .sort(),
  ];
  return Object.fromEntries(keys.map((key) => [key, record[key]]));
};

export const buildDocument = (records, generatedAt) => ({
  generatedAt,
  license: "CC BY-SA 4.0",
  attribution: "Data from Wikipedia (https://en.wikipedia.org), see each record's url",
  records: records.map(canonicalRecord).sort(byVendorFamilyName),
});

export const serializeDb = (document) => `${JSON.stringify(document)}\n`;

const main = async () => {
  const records = [];
  for (const source of Object.values(SOURCES)) {
    const html = await fetchRenderedPage(source.title);
    const parsed = parseCpuPage(html, source);
    console.log(`${source.title}: ${parsed.length} records`);
    records.push(...parsed);
  }
  const xeons = [];
  for (const source of XEON_SOURCES) {
    const html = await fetchRenderedPage(source.title);
    const parsed = parseXeonPage(html, source);
    console.log(`${source.title}: ${parsed.length} Xeon records`);
    xeons.push(...parsed);
  }
  records.push(...dedupeXeons(xeons));

  if (records.length < 500) {
    throw new Error(`Only ${records.length} records parsed: the local copy is not written`);
  }

  const document = buildDocument(records, new Date().toISOString());
  const { errors, warnings } = validateDb(document);
  for (const warning of warnings) console.warn(`warning: ${warning.message}`);
  if (errors.length > 0) {
    for (const error of errors) console.error(`error: ${error.message}`);
    throw new Error(`${errors.length} failing validator check(s): the local copy is not written`);
  }

  await mkdir(join(root, "data"), { recursive: true });
  await writeFile(join(root, "data", "cpu-db.json"), serializeDb(document));
  console.log(`data/cpu-db.json: ${document.records.length} records`);
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
