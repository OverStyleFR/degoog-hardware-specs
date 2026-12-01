import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { withInlineStyle } from "../shared/card.js";
import command from "../plugins/cpu-specs-command/index.js";
import slotPlugin from "../plugins/cpu-specs-slot/index.js";

test("both plugins opt in to the no-JS environment", () => {
  assert.equal(command.supportsNojs, true);
  assert.equal(slotPlugin.slot.supportsNojs, true);
});

test("plugin metadata matches the Degoog extension contract", () => {
  const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
  const manifests = new Map(manifest.plugins.map((plugin) => [plugin.path, plugin]));
  assert.equal(command.trigger, "cpu");
  assert.deepEqual(command.aliases, ["processor"]);
  assert.equal(command.isClientExposed, false);
  assert.equal(slotPlugin.slot.position, "above-results");
  assert.equal(slotPlugin.slot.timeoutMs, 30000);
  assert.deepEqual(command.settingsSchema, slotPlugin.slot.settingsSchema);
  assert.deepEqual(command.settingsSchema.map((field) => field.key), ["intelArk"]);
  assert.equal(command.settingsSchema[0].type, "toggle");
  assert.equal(manifests.get("plugins/cpu-specs-command").minDegoogVersion, "1.2.0");
  assert.equal(manifests.get("plugins/cpu-specs-slot").minDegoogVersion, "1.2.0");
});

test("plugin lifecycle hooks accept the container context and settings", async () => {
  let read;
  await command.init({
    template: "<main></main>",
    readFile: async (name) => {
      read = name;
      return "body{}";
    },
  });
  assert.equal(read, "style.css");
  await slotPlugin.slot.init({
    template: "<main></main>",
    readFile: async (name) => {
      read = name;
      return "body{}";
    },
  });
  assert.equal(read, "style.css");
  command.configure({ intelArk: "true" });
  slotPlugin.slot.configure({ intelArk: false });
});

test("slot trigger rejects empty, bang, and oversized queries", () => {
  assert.equal(slotPlugin.slot.trigger(""), false);
  assert.equal(slotPlugin.slot.trigger("   "), false);
  assert.equal(slotPlugin.slot.trigger("!cpu i7 13700"), false);
  assert.equal(slotPlugin.slot.trigger(`i7 ${"1".repeat(200)}`), false);
  assert.equal(slotPlugin.slot.trigger("i7 13700"), true);
});

test("execute methods return the declared result shapes on empty input", async () => {
  const commandResult = await command.execute("", { nojs: true });
  const slotResult = await slotPlugin.slot.execute("", { nojs: true });
  assert.equal(typeof commandResult.title, "string");
  assert.equal(typeof commandResult.html, "string");
  assert.deepEqual(Object.keys(slotResult), ["html"]);
  assert.equal(typeof slotResult.html, "string");
});

test("inlines the card stylesheet for no-JS pages", () => {
  const html = withInlineStyle('<div class="hwspec-card"></div>', ".hwspec-card{color:red}");
  assert.equal(
    html,
    '<style>.hwspec-card{color:red}</style><div class="hwspec-card"></div>',
  );
  assert.equal(withInlineStyle("<p>card</p>", ""), "<p>card</p>");
});

test("keeps a stylesheet from closing its own style element", () => {
  const html = withInlineStyle("<p>card</p>", "a{content:'</style>'}");
  assert.equal(html.match(/<\/style>/g)?.length, 1);
});
