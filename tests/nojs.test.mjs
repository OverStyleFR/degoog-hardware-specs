import assert from "node:assert/strict";
import test from "node:test";
import { withInlineStyle } from "../shared/card.js";
import command from "../plugins/cpu-specs-command/index.js";
import slotPlugin from "../plugins/cpu-specs-slot/index.js";

test("both plugins opt in to the no-JS environment", () => {
  assert.equal(command.supportsNojs, true);
  assert.equal(slotPlugin.slot.supportsNojs, true);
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
