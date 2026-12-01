import { test } from "node:test";
import assert from "node:assert/strict";
import { createCache } from "../shared/cache.js";
import { lookupCpu } from "../shared/lookup.js";
import { parseCpuPage, SOURCES } from "../shared/wikipedia-cpu.js";
import { AMD_PAGE, INTEL_PAGE } from "./fixtures.mjs";

const LOCAL = (() => {
  const records = [
    ...parseCpuPage(INTEL_PAGE, SOURCES.intel),
    ...parseCpuPage(AMD_PAGE, SOURCES.amd),
    {
      name: "Intel Core i9-14900K",
      url: "https://en.wikipedia.org/wiki/List_of_Intel_Core_desktop_processors#Raptor_Lake_Refresh",
      cores: 24,
      pCores: 8,
      eCores: 16,
      threads: 32,
      baseClock: "3.2 GHz (P) / 2.4 GHz (E)",
      boostClock: "5.8 GHz (P) / 4.4 GHz (E)",
      l3: "36 MB",
      tdp: "125 W",
      tdpMax: "253 W",
      launched: "October 2023",
      igpu: "UHD 770",
      architecture: "Raptor Lake Refresh",
      socket: "LGA 1700",
      process: "Intel 7",
    },
  ];
  return JSON.parse(
    JSON.stringify({ generatedAt: "2026-12-01T00:00:00.000Z", records }),
  );
})();

const fetching = (respond) => {
  const calls = [];
  const doFetch = async (url) => {
    calls.push(url);
    return respond(url);
  };
  return { doFetch, calls };
};

const page = (text) => () => ({ ok: true, status: 200, json: async () => ({ parse: { text } }) });
const failing = (status) => () => ({ ok: false, status, json: async () => ({}) });

const options = (doFetch, extra = {}) => ({
  doFetch,
  cache: createCache(),
  inflight: new Map(),
  localDb: LOCAL,
  ...extra,
});

test("uses the online source when it finds the model", async () => {
  const { doFetch } = fetching(page(INTEL_PAGE));
  const result = await lookupCpu("i7 13700", options(doFetch));
  assert.equal(result.status, "found");
  assert.equal(result.source, "wikipedia");
  assert.equal(result.cpu.name, "Intel Core i7-13700");
});

test("falls back to the local copy when the online source fails", async () => {
  const { doFetch, calls } = fetching(failing(500));
  const result = await lookupCpu("i7 13700", options(doFetch));
  assert.equal(result.status, "found");
  assert.equal(result.source, "local");
  assert.equal(result.cpu.name, "Intel Core i7-13700");
  assert.equal(calls.length, 1);
});

test("falls back to the local copy when the online list lacks the model", async () => {
  const { doFetch } = fetching(page(INTEL_PAGE));
  const result = await lookupCpu("i9 14900K", options(doFetch));
  assert.equal(result.source, "local");
  assert.equal(result.cpu.name, "Intel Core i9-14900K");
});

test("falls back to the local copy when the online source is too slow", async () => {
  const { doFetch } = fetching(() => new Promise(() => {}));
  const result = await lookupCpu("i7 13700", options(doFetch, { onlineTimeoutMs: 20 }));
  assert.equal(result.status, "found");
  assert.equal(result.source, "local");
});

test("asks the online source again on every query, with no pause after a failure", async () => {
  const { doFetch, calls } = fetching(failing(429));
  const settings = options(doFetch);
  await lookupCpu("i7 13700", settings);
  await lookupCpu("i7 13700", settings);
  assert.equal(calls.length, 2);
});

test("answers not found when neither source has the model", async () => {
  const { doFetch } = fetching(page(INTEL_PAGE));
  const result = await lookupCpu("i9 99999K", options(doFetch));
  assert.equal(result.status, "notfound");
});

test("Intel ARK is not called unless it is enabled", async () => {
  const { doFetch, calls } = fetching(page(INTEL_PAGE));
  await lookupCpu("i7 13700", options(doFetch));
  assert.ok(calls.every((url) => !url.includes("intel.com")));
});

test("with Intel ARK enabled, it is asked first and Wikipedia answers when ARK does not", async () => {
  const { doFetch, calls } = fetching((url) =>
    url.includes("intel.com") ? failing(404)() : page(INTEL_PAGE)(),
  );
  const result = await lookupCpu("i7 13700", options(doFetch, { official: true }));
  assert.equal(result.source, "wikipedia");
  assert.ok(calls[0].includes("intel.com"));
});
