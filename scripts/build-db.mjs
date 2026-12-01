import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchRenderedPage } from "../shared/wiki.js";
import { parseCpuPage, SOURCES } from "../shared/wikipedia-cpu.js";
import { XEON_SOURCES, parseXeonPage, dedupeXeons } from "../shared/xeon.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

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

await mkdir(join(root, "data"), { recursive: true });
await writeFile(
  join(root, "data", "cpu-db.json"),
  `${JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      license: "CC BY-SA 4.0",
      attribution: "Data from Wikipedia (https://en.wikipedia.org), see each record's url",
      records,
    },
    null,
    2,
  )}\n`,
);
console.log(`data/cpu-db.json: ${records.length} records`);
