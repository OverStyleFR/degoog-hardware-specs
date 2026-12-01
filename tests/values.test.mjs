import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clean,
  isMissing,
  parseCache,
  parseCoresThreads,
  parseGHz,
  parseHybrid,
  parseWatts,
} from "../shared/values.js";

test("cleans footnotes and spaces", () => {
  assert.equal(clean("3.4 GHz[a]\u00a0 "), "3.4 GHz");
});

test("treats dashes and N/a as missing", () => {
  assert.equal(isMissing("—N/a"), true);
  assert.equal(isMissing("—"), true);
  assert.equal(isMissing(""), true);
  assert.equal(isMissing("UHD 770"), false);
});

test("reads clocks in GHz or MHz and applies the default unit", () => {
  assert.equal(parseGHz("3.4 GHz"), "3.4 GHz");
  assert.equal(parseGHz("3,4 GHz"), "3.4 GHz");
  assert.equal(parseGHz("3400 MHz"), "3.4 GHz");
  assert.equal(parseGHz("5.4", "GHz"), "5.4 GHz");
  assert.equal(parseGHz("5 GHz"), "5.0 GHz");
  assert.equal(parseGHz("—"), null);
});

test("reads TDP and cache sizes", () => {
  assert.equal(parseWatts("125 W"), "125 W");
  assert.equal(parseWatts("65 W (PL1)"), "65 W");
  assert.equal(parseWatts("N/A"), null);
  assert.equal(parseCache("30 MB"), "30 MB");
  assert.equal(parseCache("32 MiB"), "32 MB");
  assert.equal(parseCache("36 MB shared"), "36 MB");
  assert.equal(parseCache("512 KB"), "512 KB");
});

test("reads core and thread notations", () => {
  assert.deepEqual(parseHybrid("8P+8E"), { pCores: 8, eCores: 8, cores: 16 });
  assert.deepEqual(parseCoresThreads("8 (16)"), { cores: 8, threads: 16 });
  assert.equal(parseCoresThreads("8P+8E"), null);
  assert.equal(parseCoresThreads("—N/a"), null);
});
