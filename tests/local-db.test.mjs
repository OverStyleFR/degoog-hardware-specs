import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLocalDb, lookupLocalCpu } from "../shared/local-db.js";

const DB = {
  generatedAt: "2026-12-01T00:00:00.000Z",
  records: [
    { name: "Intel Core i7-13700", url: "https://en.wikipedia.org/wiki/X#a", cores: 16 },
    { name: "Intel Core i7-13700K", url: "https://en.wikipedia.org/wiki/X#b", cores: 16 },
  ],
};

test("finds the model in the local copy and says it is local", () => {
  const result = lookupLocalCpu("i7 13700", DB);
  assert.equal(result.status, "found");
  assert.equal(result.source, "local");
  assert.equal(result.snapshot, "2026-12-01T00:00:00.000Z");
  assert.equal(result.cpu.name, "Intel Core i7-13700");
  assert.deepEqual(
    result.others.map((cpu) => cpu.name),
    ["Intel Core i7-13700K"],
  );
});

test("a missing or empty local copy answers not found", () => {
  assert.equal(lookupLocalCpu("i7 13700", undefined).status, "notfound");
  assert.equal(lookupLocalCpu("i7 13700", { records: [] }).status, "notfound");
});

test("loads an empty copy when the file is missing", () => {
  const db = loadLocalDb(new URL("file:///nonexistent/cpu-db.json"));
  assert.deepEqual(db, { records: [] });
});
