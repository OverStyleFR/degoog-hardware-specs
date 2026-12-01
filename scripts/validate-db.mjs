import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Every limit of the local copy. Change them here, not in the checks.
const LIMITS = {
  minCores: 1,
  minThreads: 1,
  maxCores: 512,
  maxThreads: 1024,
  maxClockGHz: 7,
  tdpWatts: { min: 1, max: 700 },
  modelDigits: 3,
  minRecordsPerFamily: { "Intel Core": 300, "AMD Ryzen": 250, "Intel Xeon": 1000 },
  examples: 3,
};

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// Early Xeon and Core mobile SKUs use decimal clocks (2.8B) and
// alphanumeric labels (M-5Y71), so requiring three consecutive digits
// would reject legitimate historical records. A model must still contain
// at least one digit.
const modelNumber = /\d/;
const tableLabel = /[\/&]|\b(?:SKUs?|series|socket|P-core|E-core)\b/i;

export const familyOf = (name) => {
  const text = String(name ?? "");
  if (/^Intel Core\b/.test(text)) return "Intel Core";
  if (/^AMD Ryzen\b/.test(text)) return "AMD Ryzen";
  if (/\bXeon\b/.test(text)) return "Intel Xeon";
  return "Other";
};

const isMissing = (value) => value === null || value === undefined;
const quote = (text) => JSON.stringify(String(text));
const ghzOf = (text) =>
  isMissing(text) ? [] : [...String(text).matchAll(/(\d+(?:\.\d+)?)\s*GHz/gi)].map((match) => Number(match[1]));
const wattsOf = (text) => {
  const match = String(text).match(/(\d+(?:\.\d+)?)\s*W\b/);
  return match ? Number(match[1]) : null;
};

const findings = () => {
  const groups = new Map();
  return {
    add(rule, text, example) {
      const group = groups.get(rule) ?? { rule, text, count: 0, examples: [] };
      group.count += 1;
      if (group.examples.length < LIMITS.examples) group.examples.push(example);
      groups.set(rule, group);
    },
    list: () =>
      [...groups.values()].map(({ rule, text, count, examples }) => ({
        rule,
        count,
        message: `${rule}: ${text} (${count}), e.g. ${examples.join(", ")}`,
      })),
  };
};

export const validateDb = (db) => {
  const errors = findings();
  const warnings = findings();
  if (!Array.isArray(db?.records)) {
    errors.add("shape", "records is not an array", typeof db?.records);
    return { errors: errors.list(), warnings: warnings.list() };
  }
  if (Number.isNaN(Date.parse(db.generatedAt))) {
    errors.add("shape", "generatedAt is not a date", quote(db.generatedAt));
  }

  const names = new Map();
  const families = new Map();
  for (const record of db.records) {
    const name = record?.name;
    if (typeof name !== "string" || name.trim() === "") {
      errors.add("name", "records without a name", quote(name));
      continue;
    }
    const family = familyOf(name);
    families.set(family, (families.get(family) ?? 0) + 1);

    const key = name.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (names.has(key)) {
      errors.add("unique-name", "names repeat after normalization", `${quote(names.get(key))} and ${quote(name)}`);
    } else {
      names.set(key, name);
    }
    if (name !== name.trim() || /\s{2}/.test(name)) {
      errors.add("spacing", "double or surrounding spaces", quote(name));
    }
    if (/[()]/.test(name)) errors.add("parentheses", "names with parentheses", quote(name));
    if (/uniprocessor/i.test(name)) errors.add("uniprocessor", "names with uniprocessor", quote(name));
    if (!modelNumber.test(name)) {
      errors.add("model-number", `names without a ${LIMITS.modelDigits}+ digit model number`, quote(name));
    }
    if (tableLabel.test(name)) warnings.add("table-label", "names that look like table headings", quote(name));

    const { cores, pCores, eCores, threads, baseClock, boostClock, tdp, tdpMax } = record;
    if (
      !isMissing(cores) &&
      !(Number.isInteger(cores) && cores >= LIMITS.minCores && cores <= LIMITS.maxCores)
    ) {
      errors.add("cores", `cores not between ${LIMITS.minCores} and ${LIMITS.maxCores}`, `${quote(name)} (${cores})`);
    }
    for (const [field, value] of [["pCores", pCores], ["eCores", eCores]]) {
      if (!isMissing(value) && !(Number.isInteger(value) && value >= 0 && value <= LIMITS.maxCores)) {
        errors.add("cores", `${field} is not a non-negative whole number`, `${quote(name)} (${value})`);
      }
    }
    if (
      Number.isInteger(cores) &&
      Number.isInteger(pCores) &&
      Number.isInteger(eCores) &&
      pCores + eCores > cores
    ) {
      errors.add("cores", "P-core and E-core counts exceed total cores", `${quote(name)} (${pCores} + ${eCores} > ${cores})`);
    }
    if (
      !isMissing(threads) &&
      !(Number.isInteger(threads) && threads >= LIMITS.minThreads && threads <= LIMITS.maxThreads)
    ) {
      errors.add("threads", `threads not between ${LIMITS.minThreads} and ${LIMITS.maxThreads}`, `${quote(name)} (${threads})`);
    }
    if (typeof cores === "number" && typeof threads === "number" && threads < cores) {
      errors.add("threads", "threads below cores", `${quote(name)} (${threads} < ${cores})`);
    }

    const base = ghzOf(baseClock);
    const boost = ghzOf(boostClock);
    for (const [field, value, values] of [
      ["baseClock", baseClock, base],
      ["boostClock", boostClock, boost],
    ]) {
      const outOfRange = values.some((ghz) => !(ghz > 0 && ghz <= LIMITS.maxClockGHz));
      if (!isMissing(value) && (values.length === 0 || outOfRange)) {
        errors.add("clock-range", `clocks not above 0 and at most ${LIMITS.maxClockGHz} GHz`, `${quote(name)} ${field} ${quote(value)}`);
      }
    }
    const pairs = Math.min(base.length, boost.length);
    if (base.slice(0, pairs).some((ghz, index) => boost[index] < ghz)) {
      errors.add("boost-below-base", "boost clock below base clock", `${quote(name)} (${baseClock} base, ${boostClock} boost)`);
    }

    for (const [field, value] of [
      ["tdp", tdp],
      ["tdpMax", tdpMax],
    ]) {
      if (isMissing(value)) continue;
      const watts = wattsOf(value);
      if (watts === null || watts < LIMITS.tdpWatts.min || watts > LIMITS.tdpWatts.max) {
        errors.add("tdp", `TDP not between ${LIMITS.tdpWatts.min} and ${LIMITS.tdpWatts.max} W`, `${quote(name)} ${field} ${quote(value)}`);
      }
    }

    if (isMissing(cores)) warnings.add("missing-cores", "records without a core count", quote(name));
    if (isMissing(threads)) warnings.add("missing-threads", "records without a thread count", quote(name));
    if (isMissing(baseClock)) warnings.add("missing-base-clock", "records without a base clock", quote(name));
    if (isMissing(tdp)) warnings.add("missing-tdp", "records without a TDP", quote(name));
  }

  for (const [family, minimum] of Object.entries(LIMITS.minRecordsPerFamily)) {
    const count = families.get(family) ?? 0;
    if (count < minimum) {
      errors.add("family-minimum", "families under their minimum record count", `${family} has ${count}, minimum ${minimum}`);
    }
  }
  return { errors: errors.list(), warnings: warnings.list() };
};

const main = async () => {
  const path = process.argv[2] ?? join(root, "data", "cpu-db.json");
  const db = JSON.parse(await readFile(path, "utf8"));
  const { errors, warnings } = validateDb(db);
  for (const warning of warnings) console.warn(`warning: ${warning.message}`);
  for (const error of errors) console.error(`error: ${error.message}`);
  console.log(`${path}: ${db.records?.length ?? 0} records, ${errors.length} failing check(s), ${warnings.length} warning check(s)`);
  process.exitCode = errors.length > 0 ? 1 : 0;
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
