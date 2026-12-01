import { test } from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { looksLikeCpu, parseCpuName, rankCandidates } from "../shared/query.js";
import cpuDb from "../data/cpu-db.json" with { type: "json" };

const CANDIDATES = [
  { name: "Core i7-13700K", url: "https://www.techpowerup.com/cpu-specs/a.c1" },
  { name: "Core i7-13700", url: "https://www.techpowerup.com/cpu-specs/b.c2" },
  { name: "Core i7-13700F", url: "https://www.techpowerup.com/cpu-specs/c.c3" },
  { name: "Core i7-13700KF", url: "https://www.techpowerup.com/cpu-specs/d.c4" },
  { name: "Core i5-13600K", url: "https://www.techpowerup.com/cpu-specs/e.c5" },
];

test("parses family and model from common spellings", () => {
  assert.deepEqual(parseCpuName("Intel Core i7-13700K"), { family: "i7", model: "13700k" });
  assert.deepEqual(parseCpuName("i7 13700 k"), { family: "i7", model: "13700k" });
  assert.deepEqual(parseCpuName("Core Ultra 7 265K"), { family: "ultra 7", model: "265k" });
  assert.deepEqual(parseCpuName("Ryzen 7 7800X3D"), { family: "ryzen 7", model: "7800x3d" });
  assert.deepEqual(parseCpuName("Pentium Gold G7400"), { family: "pentium", model: "g7400" });
  assert.deepEqual(parseCpuName("13700K"), { family: null, model: "13700k" });
  assert.deepEqual(parseCpuName("Intel Xeon E5-2690 v4"), {
    family: "xeon",
    model: "e5-2690-v4",
  });
  assert.deepEqual(parseCpuName("Xeon Gold 6230"), { family: "xeon", model: "gold-6230" });
  assert.deepEqual(parseCpuName("Xeon W-2295"), { family: "xeon", model: "w-2295" });
  assert.deepEqual(parseCpuName("Xeon 6+ 6990E+"), { family: "xeon", model: "6990e+" });
});

test("detects processor queries for the automatic card", () => {
  const cpuQueries = [
    "i7 13700",
    "I7-13700K",
    "Intel Core i7-13700K",
    "Core Ultra 7 265K",
    "Ryzen 7 7800X3D",
    "ryzen 9 5950x",
    "5950X3D",
    "13700K",
    "intel 13700",
    "i7 13700 k",
    "Xeon 6154",
    "Xeon E5-2690 v4",
    "Xeon Gold 6230",
    "Xeon W-2295",
    "Xeon 6+ 6990E+",
  ];
  for (const query of cpuQueries) assert.ok(looksLikeCpu(query), query);

  const otherQueries = [
    "iphone 13",
    "rtx 4070 ti",
    "weather paris",
    "i7 bluetooth",
    "ryzen 7",
    "intel 2024",
    "12345",
    "windows 10",
    "5950",
  ];
  for (const query of otherQueries) assert.equal(looksLikeCpu(query), false, query);
});

test("keeps a broad detection corpus accurate", () => {
  const trueQueries = [
    "i3 10100", "i5-10400F", "i7 10700K", "i9-10900KF", "Core i5 12400",
    "Intel Core i7-12700K", "core i9 13900ks", "Core Ultra 7 265K", "ultra 5 245K",
    "Intel 14900K", "intel 13700", "13700K", "12700", "Core i7 9700",
    "Ryzen 3 3100", "Ryzen 5 3600", "Ryzen 7 5800X", "Ryzen 9 5950X",
    "AMD Ryzen 7 5800H", "Ryzen 5800H", "Ryzen 7-5800HS", "ryzen 9 7945HX",
    "Ryzen 7 7800X3D", "AMD 7950X3D", "5950X3D", "7800X3D",
    "Xeon 6154", "Intel Xeon E5-2690 v4", "Xeon E5 2690 v4",
    "Xeon Gold 6230", "Xeon Silver 4314", "Xeon W-2295", "Xeon W 2295",
    "Xeon D-2141I", "Xeon 6+ 6990E+", "Intel Xeon 6990E+",
    "Pentium G7400", "Celeron N5105", "Athlon 3000G", "Threadripper 3990X",
    "Ryzen 5/5600G", "Intel_Core_i5_12600K", "i7, 13700, K", "AMD Ryzen™ 5 5600",
    "Intel® Core i5-13600K",
  ];
  const falseQueries = [
    "5800H", "6990E+", "5950", "12345", "12000", "13000", "14999", "15000",
    "2024", "1234", "99999", "iphone 13", "rtx 4070 ti", "weather paris",
    "i7 bluetooth", "ryzen 7", "intel 2024", "amd", "intel", "core",
    "core ultra", "xeon", "pentium", "windows 10", "macbook pro",
    "graphics 7800", "firmware 12345", "socket am5", "model 5800H",
    "seven 5800H", "Intel Core", "Intel Core 2 Duo", "Core 2 Duo E8400",
    "six 6990E+", "Xeon 6+", "Xeon Gold", "Xeon revision", "Ryzen 7 5",
    "AMD 5800H", "AMD 99999", "Intel 15000", "Intel 2024K", "Core i7",
    "i7 12", "Ryzen 7 model", "Ryzen 7 12", "not a cpu 7800",
  ];
  assert.ok(trueQueries.length >= 40);
  assert.ok(falseQueries.length >= 40);
  for (const query of trueQueries) assert.equal(looksLikeCpu(query), true, query);
  for (const query of falseQueries) assert.equal(looksLikeCpu(query), false, query);
});

test("detects a bare modern Intel model number", () => {
  const bareModels = [
    "13700",
    "12700",
    "14700",
    "14900",
    "12400",
    "13600",
    "10700",
  ];
  for (const query of bareModels) assert.ok(looksLikeCpu(query), query);

  const numericNonCpus = [
    "12345",
    "12000",
    "13000",
    "14999",
    "15000",
    "2024",
    "1234",
    "99999",
  ];
  for (const query of numericNonCpus) assert.equal(looksLikeCpu(query), false, query);
});

test("ranks Xeon product lines and revisions precisely", () => {
  const xeons = [
    { name: "Intel Xeon E5-2690 v4" },
    { name: "Intel Xeon E5-2690 v3" },
    { name: "Intel Xeon Gold 6230" },
    { name: "Intel Xeon Silver 6230" },
    { name: "Intel Xeon W-2295" },
  ];
  assert.deepEqual(rankCandidates("Xeon E5-2690 v4", xeons).map((cpu) => cpu.name), [
    "Intel Xeon E5-2690 v4",
  ]);
  assert.deepEqual(rankCandidates("Xeon Gold 6230", xeons).map((cpu) => cpu.name), [
    "Intel Xeon Gold 6230",
  ]);
  assert.deepEqual(rankCandidates("Xeon 6230", xeons).map((cpu) => cpu.name).sort(), [
    "Intel Xeon Gold 6230",
    "Intel Xeon Silver 6230",
  ]);
});

test("ranks the plain model first and keeps only the requested family", () => {
  const ranked = rankCandidates("i7 13700", CANDIDATES).map((c) => c.name);
  assert.equal(ranked[0], "Core i7-13700");
  assert.equal(ranked.length, 4);
  assert.ok(!ranked.includes("Core i5-13600K"));
});

test("an explicit suffix keeps the exact variant first", () => {
  const ranked = rankCandidates("i7 13700k", CANDIDATES).map((c) => c.name);
  assert.deepEqual(ranked, ["Core i7-13700K", "Core i7-13700KF"]);
});

test("reparses a candidate when its name changes", () => {
  const candidate = { name: "Core i7-13700" };
  assert.deepEqual(rankCandidates("i7 13700", [candidate]), [candidate]);
  candidate.name = "Core i5-13600K";
  assert.deepEqual(rankCandidates("i5 13600K", [candidate]), [candidate]);
});

test("a bare model number matches every family", () => {
  const ranked = rankCandidates("13600k", CANDIDATES).map((c) => c.name);
  assert.deepEqual(ranked, ["Core i5-13600K"]);
  assert.equal(rankCandidates("13700", CANDIDATES)[0].name, "Core i7-13700");
});

test("a bare Ryzen family matches every Ryzen tier", () => {
  const tiers = [
    { name: "AMD Ryzen 3 5800H" },
    { name: "AMD Ryzen 5 5800H" },
    { name: "AMD Ryzen 7 5800H" },
    { name: "AMD Ryzen 9 5800H" },
  ];
  assert.deepEqual(
    rankCandidates("Ryzen 5800H", tiers).map((cpu) => cpu.name).sort(),
    [
      "AMD Ryzen 3 5800H",
      "AMD Ryzen 5 5800H",
      "AMD Ryzen 7 5800H",
      "AMD Ryzen 9 5800H",
    ],
  );
  assert.deepEqual(
    rankCandidates("Ryzen 7 5800H", tiers).map((cpu) => cpu.name),
    ["AMD Ryzen 7 5800H"],
  );
});

test("finds the right Ryzen mobile CPU", () => {
  const mobile = [
    { name: "AMD Ryzen 7 5800H" },
    { name: "AMD Ryzen 7 5800HS" },
    { name: "AMD Ryzen 9 5900HX" },
    { name: "AMD Ryzen 7 7800X3D" },
    { name: "AMD Ryzen 9 7900X3D" },
  ];
  for (const query of ["Ryzen 5800H", "AMD Ryzen 5800H", "Ryzen 7 5800H"]) {
    assert.equal(rankCandidates(query, mobile)[0].name, "AMD Ryzen 7 5800H", query);
  }
  assert.equal(rankCandidates("Ryzen 9 5900HX", mobile)[0].name, "AMD Ryzen 9 5900HX");
  assert.deepEqual(
    rankCandidates("Ryzen 7 7800X3D", mobile).map((cpu) => cpu.name),
    ["AMD Ryzen 7 7800X3D"],
  );
});

test("returns nothing without a model number", () => {
  assert.deepEqual(rankCandidates("i7", CANDIDATES), []);
});

test("ranks the full local DB in 1,000 calls", () => {
  assert.ok(cpuDb.records.length >= 2000);
  const started = performance.now();
  let matches = 0;
  for (let i = 0; i < 1000; i += 1) {
    matches += rankCandidates(i % 2 ? "Ryzen 7 5800H" : "Xeon 6+ 6990E+", cpuDb.records).length;
  }
  const elapsedMs = performance.now() - started;
  assert.ok(matches > 0);
  console.log(`query benchmark: 1,000 calls over ${cpuDb.records.length} records: ${elapsedMs.toFixed(2)} ms`);
});
