import { copyFile, cp, mkdir, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const shared = join(root, "shared");
const plugins = ["plugins/cpu-specs-command", "plugins/cpu-specs-slot"];
const renamed = { "card.html": "template.html", "card.css": "style.css" };

for (const plugin of plugins) {
  const target = join(root, plugin);
  await mkdir(target, { recursive: true });
  for (const name of await readdir(shared)) {
    if (!/\.(js|html|css)$/.test(name)) continue;
    await copyFile(join(shared, name), join(target, renamed[name] ?? name));
  }
  await cp(join(shared, "locales"), join(target, "locales"), { recursive: true });
  await copyFile(join(root, "data", "cpu-db.json"), join(target, "cpu-db.json"));
}
