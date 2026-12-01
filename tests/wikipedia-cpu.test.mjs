import { test } from "node:test";
import assert from "node:assert/strict";
import { createCache } from "../shared/cache.js";
import { lookupWikipediaCpu, parseCpuPage, sourceFor, SOURCES } from "../shared/wikipedia-cpu.js";
import {
  AMD_MOBILE_PAGE,
  AMD_PAGE,
  INTEL_MOBILE_PAGE,
  INTEL_PAGE,
} from "./fixtures.mjs";

const fakeFetch = (text) => {
  const calls = [];
  const doFetch = async (url) => {
    calls.push(url);
    return { ok: true, status: 200, json: async () => ({ parse: { text } }) };
  };
  return { doFetch, calls };
};

const byName = (records, name) => records.find((record) => record.name === name);

test("reads a hybrid Intel row: P and E cores, P and E clocks, no TVB", () => {
  const cpu = byName(parseCpuPage(INTEL_PAGE, SOURCES.intel), "Intel Core i7-13700K");
  assert.equal(cpu.cores, 16);
  assert.equal(cpu.pCores, 8);
  assert.equal(cpu.eCores, 8);
  assert.equal(cpu.threads, 24);
  assert.equal(cpu.baseClock, "3.4 GHz (P) / 2.5 GHz (E)");
  assert.equal(cpu.boostClock, "5.4 GHz (P) / 4.2 GHz (E)");
  assert.equal(cpu.l3, "30 MB");
  assert.equal(cpu.tdp, "125 W");
  assert.equal(cpu.tdpMax, "253 W");
  assert.equal(cpu.launched, "October 2022");
  assert.equal(cpu.igpu, "UHD 770");
  assert.equal(cpu.architecture, "Raptor Lake");
  assert.equal(cpu.socket, "LGA 1700");
  assert.equal(cpu.process, "Intel 7");
  assert.ok(cpu.url.endsWith("#Raptor_Lake-S"));
});

test("a row with a merged iGPU cell reads the iGPU as missing", () => {
  const cpu = byName(parseCpuPage(INTEL_PAGE, SOURCES.intel), "Intel Core i7-13700F");
  assert.equal(cpu.igpu, null);
  assert.equal(cpu.tdp, "65 W");
  assert.equal(cpu.launched, "January 2023");
  assert.equal(cpu.threads, 24);
});

test("a non-hybrid Intel row uses the single P clocks", () => {
  const cpu = byName(parseCpuPage(INTEL_PAGE, SOURCES.intel), "Intel Core i5-12400F");
  assert.equal(cpu.cores, 6);
  assert.equal(cpu.pCores, null);
  assert.equal(cpu.threads, 12);
  assert.equal(cpu.baseClock, "2.5 GHz");
  assert.equal(cpu.boostClock, "4.4 GHz");
  assert.equal(cpu.l3, "18 MB");
  assert.equal(cpu.igpu, null);
  assert.equal(cpu.architecture, "Alder Lake");
  assert.equal(cpu.process, null);
});

test("reads Intel mobile Core and Core Ultra SKU tables", () => {
  const records = parseCpuPage(INTEL_MOBILE_PAGE, SOURCES.intelMobile);
  const p = byName(records, "Intel Core i7-1360P");
  assert.equal(p.cores, 12);
  assert.equal(p.threads, 16);
  assert.equal(p.baseClock, "2.2 GHz (P) / 1.6 GHz (E)");
  assert.equal(p.tdp, "28 W");
  assert.equal(p.architecture, null);

  const hx = byName(records, "Intel Core i9-13980HX");
  assert.equal(hx.boostClock, "5.6 GHz (P) / 4.0 GHz (E)");
  assert.equal(hx.l3, "36 MB");

  const ultra = byName(records, "Intel Core Ultra 7-155H");
  assert.equal(ultra.cores, 14);
  assert.equal(ultra.igpu, "Intel Arc (8 Xe-cores)");
});

test("reads AMD rows with their own column order in each series", () => {
  const records = parseCpuPage(AMD_PAGE, SOURCES.amd);
  const zen3 = byName(records, "AMD Ryzen 9 5950X");
  assert.equal(zen3.cores, 16);
  assert.equal(zen3.threads, 32);
  assert.equal(zen3.baseClock, "3.4 GHz");
  assert.equal(zen3.boostClock, "4.9 GHz");
  assert.equal(zen3.l3, "64 MB");
  assert.equal(zen3.tdp, "105 W");
  assert.equal(zen3.launched, "Nov 5, 2020");
  assert.equal(zen3.architecture, "Zen 3");
  assert.equal(zen3.socket, "AM4");
  assert.equal(zen3.process, "TSMC N7");
  assert.ok(zen3.url.includes("#Vermeer"));

  const zen4 = byName(records, "AMD Ryzen 7 7800X3D");
  assert.equal(zen4.tdp, "120 W");
  assert.equal(zen4.l3, "96 MB");
  assert.equal(zen4.architecture, "Zen 4");
  assert.equal(zen4.socket, "AM5");
  assert.equal(zen4.process, "TSMC N5");
  assert.equal(zen4.launched, "Apr 6, 2023");
  assert.equal(zen4.igpu, null);
});

test("reads AMD mobile rows, using the model column and the section architecture", () => {
  const records = parseCpuPage(AMD_MOBILE_PAGE, SOURCES.amd);
  const cpu = byName(records, "AMD Ryzen 7 5800H");
  assert.equal(cpu.cores, 8);
  assert.equal(cpu.threads, 16);
  assert.equal(cpu.baseClock, "3.2 GHz");
  assert.equal(cpu.boostClock, "4.4 GHz");
  assert.equal(cpu.l3, "16 MB");
  assert.equal(cpu.tdp, "54 W");
  assert.equal(cpu.launched, "Jan 12, 2021");
  assert.equal(cpu.igpu, "Radeon Graphics");
  assert.equal(cpu.architecture, "Zen 3");
  assert.equal(cpu.socket, null);
  assert.equal(cpu.process, null);
  assert.ok(cpu.url.endsWith("#Cezanne_and_Barcel%C3%B3_(Zen_3%2FGCN5_based)"));

  const hx = byName(records, "AMD Ryzen 9 5900HX");
  assert.equal(hx.cores, 8);
  assert.equal(hx.boostClock, "4.6 GHz");
  assert.equal(hx.architecture, "Zen 3");

  // The GPU model column must never become the CPU model.
  assert.deepEqual(
    records.filter((record) => /Radeon|Graphics/.test(record.name)),
    [],
  );
});

test("a mobile generation can mix architectures, so the section wins over the series map", () => {
  const cpu = byName(parseCpuPage(AMD_MOBILE_PAGE, SOURCES.amd), "AMD Ryzen 7 7735HS");
  assert.equal(cpu.architecture, "Zen 3+");
  assert.equal(cpu.socket, null);
  assert.equal(cpu.process, null);
});

test("a mobile PRO model is found without the PRO qualifier", async () => {
  const { doFetch } = fakeFetch(AMD_MOBILE_PAGE);
  const result = await lookupWikipediaCpu("Ryzen 7 7730U", {
    doFetch,
    cache: createCache(),
    inflight: new Map(),
  });
  assert.equal(result.status, "found");
  assert.equal(result.cpu.name, "AMD Ryzen 7 PRO 7730U");
  assert.equal(result.cpu.architecture, "Zen 3");
});

test("routes queries to the right list page", () => {
  assert.equal(sourceFor("i7 13700"), SOURCES.intel);
  assert.equal(sourceFor("Intel Core i7-13700K"), SOURCES.intel);
  assert.equal(sourceFor("13700K"), SOURCES.intel);
  assert.equal(sourceFor("i7 1360P"), SOURCES.intelMobile);
  assert.equal(sourceFor("i9-13980HX"), SOURCES.intelMobile);
  assert.equal(sourceFor("Core Ultra 7 155H"), SOURCES.intelMobile);
  assert.equal(sourceFor("Ryzen 7 7800X3D"), SOURCES.amd);
  assert.equal(sourceFor("7800X3D"), SOURCES.amd);
  assert.equal(sourceFor("iphone 13"), null);
  assert.equal(sourceFor("ryzen"), null);
});

test("looks up Intel mobile SKUs through the mobile page", async () => {
  const { doFetch, calls } = fakeFetch(INTEL_MOBILE_PAGE);
  const cache = createCache();
  const inflight = new Map();
  for (const [query, name] of [
    ["i7 1360P", "Intel Core i7-1360P"],
    ["i9-13980HX", "Intel Core i9-13980HX"],
    ["Core Ultra 7 155H", "Intel Core Ultra 7-155H"],
  ]) {
    const result = await lookupWikipediaCpu(query, { doFetch, cache, inflight });
    assert.equal(result.status, "found");
    assert.equal(result.cpu.name, name);
  }
  assert.equal(calls.length, 1);
});

test("finds the plain model first and lists its variants", async () => {
  const { doFetch } = fakeFetch(INTEL_PAGE);
  const result = await lookupWikipediaCpu("i7 13700", {
    doFetch,
    cache: createCache(),
    inflight: new Map(),
  });
  assert.equal(result.status, "found");
  assert.equal(result.source, "wikipedia");
  assert.equal(result.cpu.name, "Intel Core i7-13700");
  assert.deepEqual(result.others.map((cpu) => cpu.name).sort(), [
    "Intel Core i7-13700F",
    "Intel Core i7-13700K",
  ]);
});

test("a suffix keeps the exact variant first and lists no other", async () => {
  const { doFetch } = fakeFetch(INTEL_PAGE);
  const result = await lookupWikipediaCpu("13700k", {
    doFetch,
    cache: createCache(),
    inflight: new Map(),
  });
  assert.equal(result.cpu.name, "Intel Core i7-13700K");
  assert.deepEqual(result.others, []);
});

test("caches the page: a second query makes no new request", async () => {
  const { doFetch, calls } = fakeFetch(INTEL_PAGE);
  const cache = createCache();
  const inflight = new Map();
  await lookupWikipediaCpu("i7 13700", { doFetch, cache, inflight });
  const second = await lookupWikipediaCpu("13700k", { doFetch, cache, inflight });
  assert.equal(calls.length, 1);
  assert.equal(second.status, "found");
});

test("reports an error and asks again on the next query", async () => {
  const calls = [];
  const doFetch = async (url) => {
    calls.push(url);
    return { ok: false, status: 429, json: async () => ({}) };
  };
  const cache = createCache();
  const inflight = new Map();
  const first = await lookupWikipediaCpu("i7 13700", { doFetch, cache, inflight });
  const second = await lookupWikipediaCpu("i7 13700", { doFetch, cache, inflight });
  assert.equal(first.status, "error");
  assert.equal(second.status, "error");
  assert.equal(calls.length, 2);
});

test("answers not found for an unknown model without any request", async () => {
  const { doFetch, calls } = fakeFetch(INTEL_PAGE);
  const result = await lookupWikipediaCpu("iphone 13", {
    doFetch,
    cache: createCache(),
    inflight: new Map(),
  });
  assert.equal(result.status, "notfound");
  assert.equal(calls.length, 0);
});
