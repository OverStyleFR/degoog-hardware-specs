import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { buildDocument, serializeDb } from "../scripts/build-db.mjs";
import { validateDb } from "../scripts/validate-db.mjs";

const DB_PATH = fileURLToPath(new URL("../data/cpu-db.json", import.meta.url));
const GENERATED_AT = "2026-12-01T00:00:00.000Z";

const cpu = (name, overrides = {}) => ({
  name,
  url: "https://en.wikipedia.org/wiki/Test",
  cores: 8,
  pCores: null,
  eCores: null,
  threads: 16,
  baseClock: "3.0 GHz",
  boostClock: "4.5 GHz",
  l3: "16 MB",
  tdp: "65 W",
  tdpMax: null,
  launched: "2024",
  igpu: null,
  architecture: null,
  socket: null,
  process: null,
  ...overrides,
});

const rulesOf = (records) =>
  validateDb({ generatedAt: GENERATED_AT, records }).errors.map((error) => error.rule);

test("data/cpu-db.json has no failing validator check", async () => {
  const db = JSON.parse(await readFile(DB_PATH, "utf8"));
  const { errors } = validateDb(db);
  assert.deepEqual(errors.map((error) => error.message), []);
});

test("a set of valid records passes every check", () => {
  const records = [
    ...Array.from({ length: 300 }, (_, index) => cpu(`Intel Core i7-${1000 + index}`)),
    ...Array.from({ length: 250 }, (_, index) => cpu(`AMD Ryzen 7 ${1000 + index}`)),
    ...Array.from({ length: 1000 }, (_, index) => cpu(`Intel Xeon Gold ${6000 + index}`)),
  ];
  assert.deepEqual(validateDb({ generatedAt: GENERATED_AT, records }).errors, []);
});

test("each rule flags the record it is meant to catch", () => {
  const cases = {
    "unique-name": [cpu("Intel Core i7-13700"), cpu("intel core i7 13700")],
    spacing: [cpu("Intel Core  i7-13700")],
    parentheses: [cpu("Intel Core i7-13700 (ES)")],
    uniprocessor: [cpu("Intel Xeon 5110 uniprocessor")],
    "model-number": [cpu("Intel Xeon model")],
    cores: [cpu("Intel Core i7-13700", { cores: 0 })],
    threads: [cpu("Intel Core i7-13700", { threads: 4 })],
    "clock-range": [cpu("Intel Core i7-13700", { boostClock: "8.0 GHz" })],
    "boost-below-base": [cpu("Intel Core i7-13700", { baseClock: "3.0 GHz", boostClock: "1.0 GHz" })],
    tdp: [cpu("Intel Core i7-13700", { tdp: "0 W" }), cpu("Intel Core i7-13701", { tdp: "750 W" })],
  };
  for (const [rule, records] of Object.entries(cases)) {
    assert.ok(rulesOf(records).includes(rule), rule);
  }
  assert.ok(rulesOf([cpu("Intel Core i7-13700")]).includes("family-minimum"));
});

test("hybrid core fields are non-negative whole numbers within the total", () => {
  assert.ok(rulesOf([cpu("Intel Core i9-12900K", { pCores: -1 })]).includes("cores"));
  assert.ok(rulesOf([cpu("Intel Core i9-12900K", { pCores: 9, eCores: 8, cores: 16 })]).includes("cores"));
});

test("paired hybrid clocks are compared core by core", () => {
  const hybrid = cpu("Intel Core i9-12900K", {
    cores: 16,
    threads: 24,
    baseClock: "3.2 GHz (P) / 2.4 GHz (E)",
    boostClock: "5.2 GHz (P) / 3.9 GHz (E)",
  });
  assert.ok(!rulesOf([hybrid]).includes("boost-below-base"));
});

test("the writer sorts by vendor, family and name, and writes minified JSON", () => {
  const records = [
    cpu("Intel Xeon Gold 6230"),
    cpu("AMD Ryzen 7 5800H"),
    cpu("Intel Core Ultra 7 265K"),
    cpu("Intel Core i9-13900K"),
    cpu("Intel Core i3-10100"),
    cpu("AMD Ryzen 3 3100"),
  ];
  const text = serializeDb(buildDocument(records, GENERATED_AT));
  const parsed = JSON.parse(text);
  assert.deepEqual(
    parsed.records.map((record) => record.name),
    [
      "AMD Ryzen 3 3100",
      "AMD Ryzen 7 5800H",
      "Intel Core i3-10100",
      "Intel Core i9-13900K",
      "Intel Core Ultra 7 265K",
      "Intel Xeon Gold 6230",
    ],
  );
  const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  assert.deepEqual([...parsed.records].sort(byName), [...records].sort(byName));
  assert.equal(text, serializeDb(buildDocument([...records].reverse(), GENERATED_AT)));
  assert.equal(text, `${JSON.stringify(parsed)}\n`);
});
