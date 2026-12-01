import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCard, buildNote, buildVariants, esc, safeUrl } from "../shared/card.js";

const TEMPLATE =
  '<a href="{{url}}">{{name}}</a><dd>{{cores}}</dd><dd>{{tdp}}</dd>{{variants}}<i>{{ t:cpu-specs.labels.kind }}</i>';

test("escapes markup and template braces", () => {
  assert.equal(
    esc('<b>"x" & {{ t:a }}</b>'),
    "&lt;b&gt;&quot;x&quot; &amp; &#123;&#123; t:a &#125;&#125;&lt;/b&gt;",
  );
});

test("only accepts https links to trusted hosts", () => {
  assert.equal(
    safeUrl("https://www.techpowerup.com/cpu-specs/core-i7-13700.c2957"),
    "https://www.techpowerup.com/cpu-specs/core-i7-13700.c2957",
  );
  assert.equal(safeUrl("https://en.wikipedia.org/wiki/Raptor_Lake"), "https://en.wikipedia.org/wiki/Raptor_Lake");
  assert.equal(safeUrl("javascript:alert(1)"), "#");
  assert.equal(safeUrl("https://evil.example.com/"), "#");
  assert.equal(safeUrl("http://www.techpowerup.com/"), "#");
});

test("fills the card and keeps translation tokens for degoog", () => {
  const html = buildCard(
    TEMPLATE,
    {
      name: "Core i7-13700K",
      url: "https://www.techpowerup.com/cpu-specs/a.c1",
      cores: "16 (8P+8E)",
    },
    [{ name: "Core i7-13700", url: "https://www.techpowerup.com/cpu-specs/b.c2" }],
  );
  assert.ok(html.includes(">Core i7-13700K</a>"));
  assert.ok(html.includes("<dd>16 (8P+8E)</dd>"));
  assert.ok(html.includes("Core i7-13700</a></li>"));
  assert.ok(html.includes("{{ t:cpu-specs.labels.kind }}"));
});

test("shows a dash for missing fields", () => {
  const html = buildCard(TEMPLATE, { name: "X", url: "https://www.techpowerup.com/cpu-specs/x.c9" });
  assert.ok(html.includes("<dd>—</dd>"));
  assert.ok(!html.includes("hwspec-variants"));
});

test("builds no variant block when there is nothing to list", () => {
  assert.equal(buildVariants([]), "");
});

test("escapes the query in not-found notes", () => {
  const html = buildNote({
    message: "notFound",
    query: "i7 <script>",
    searchUrl: "https://www.techpowerup.com/cpu-specs/?ajaxsrch=i7%20%3Cscript%3E",
  });
  assert.ok(html.includes("{{ t:cpu-specs.messages.notFound }}"));
  assert.ok(html.includes("i7 &lt;script&gt;"));
  assert.ok(!html.includes("<script>"));
});
