import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const shared = join(root, "shared");
const plugins = ["plugins/cpu-specs-command", "plugins/cpu-specs-slot"];
const renamed = { "card.html": "template.html", "card.css": "style.css" };
const handWritten = new Set(["index.js", "author.json"]);

const sourceFiles = async () => {
  const files = new Map();
  for (const name of await readdir(shared)) {
    if (/\.(js|html|css)$/.test(name)) {
      files.set(renamed[name] ?? name, await readFile(join(shared, name)));
    }
  }
  for (const name of await readdir(join(shared, "locales"))) {
    files.set(join("locales", name), await readFile(join(shared, "locales", name)));
  }
  files.set("cpu-db.json", await readFile(join(root, "data", "cpu-db.json")));
  return files;
};

const isGenerated = (name) =>
  !handWritten.has(name) && (name === "cpu-db.json" || /\.(js|html|css)$/.test(name));

const generatedIn = async (target) => {
  const top = (await readdir(target, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && isGenerated(entry.name))
    .map((entry) => entry.name);
  const locales = await readdir(join(target, "locales")).catch(() => []);
  return [...top, ...locales.filter((name) => name.endsWith(".json")).map((name) => join("locales", name))];
};

const readIfExists = async (path) => {
  try {
    return await readFile(path);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
};

const counts = { created: 0, updated: 0, removed: 0 };
const files = await sourceFiles();
for (const plugin of plugins) {
  const target = join(root, plugin);
  await mkdir(target, { recursive: true });
  for (const [name, data] of files) {
    const path = join(target, name);
    const current = await readIfExists(path);
    if (current?.equals(data)) continue;
    const action = current === null ? "created" : "updated";
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
    counts[action] += 1;
    console.log(`${action} ${relative(root, path)}`);
  }
  for (const name of await generatedIn(target)) {
    if (files.has(name)) continue;
    const path = join(target, name);
    await unlink(path);
    counts.removed += 1;
    console.log(`removed ${relative(root, path)}`);
  }
}
console.log(`sync: ${counts.created} created, ${counts.updated} updated, ${counts.removed} removed`);
