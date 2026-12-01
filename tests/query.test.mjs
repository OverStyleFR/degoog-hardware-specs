import { test } from "node:test";
import assert from "node:assert/strict";
import { looksLikeCpu, parseCpuName, rankCandidates } from "../shared/query.js";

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
