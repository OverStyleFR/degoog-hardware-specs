import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCard, buildNote, buildVariants, esc, safeUrl } from "../shared/card.js";

const TEMPLATE =
  '<a href="{{url}}">{{name}}</a><dl>{{rows}}</dl>{{variants}}<i>{{sourceLabel}}{{sourceNote}}</i><b>{{ t:cpu-specs.labels.kind }}</b>';
const CPU_URL = "https://www.techpowerup.com/cpu-specs/x.c9";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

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
  assert.equal(
    safeUrl("https://www.intel.com/content/www/us/en/products/sku/192437/specifications.html"),
    "https://www.intel.com/content/www/us/en/products/sku/192437/specifications.html",
  );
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
  assert.ok(html.includes("<dt>{{ t:cpu-specs.labels.cores }}</dt><dd>16 (8P+8E)</dd>"));
  assert.ok(html.includes("Core i7-13700</a></li>"));
  assert.ok(html.includes("{{ t:cpu-specs.labels.kind }}"));
});

test("escapes untrusted source labels at the final render boundary", () => {
  const html = buildCard(TEMPLATE, {
    name: "Core i7-13700K",
    url: CPU_URL,
    sourceLabel: '<img src=x onerror="alert(1)">',
  });
  assert.doesNotMatch(html, /<img/i);
  assert.match(html, /&lt;img/);
});

test("omits the rows whose value is missing and never prints a dash", () => {
  const html = buildCard(TEMPLATE, { name: "X", url: CPU_URL, cores: "4", tdp: null, igpu: "" });
  assert.ok(html.includes("<dd>4</dd>"));
  assert.ok(!html.includes("labels.tdp"));
  assert.ok(!html.includes("labels.igpu"));
  assert.ok(!html.includes("—"));
});

test("keeps the row order fixed when rows are omitted", () => {
  const html = buildCard(TEMPLATE, { name: "X", url: CPU_URL, igpu: "UHD 770", cores: "16", tdp: "65 W" });
  const at = ["labels.cores", "labels.tdp", "labels.igpu"].map((key) => html.indexOf(key));
  assert.ok(at[0] > 0 && at[0] < at[1] && at[1] < at[2]);
});

test("builds no rows when no field has a value", () => {
  const html = buildCard(TEMPLATE, { name: "X", url: CPU_URL });
  assert.ok(!html.includes('class="hwspec-item"'));
});

test("builds no variant block when there is nothing to list", () => {
  assert.equal(buildVariants([]), "");
});

test("opens variant links in a new tab without a referrer", () => {
  const html = buildVariants([{ name: "Core i7-13700", url: "https://en.wikipedia.org/wiki/X" }]);
  assert.ok(html.includes('<ul role="list">'));
  assert.ok(html.includes('target="_blank" rel="noopener noreferrer"'));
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

test("builds the usage note without a search link", () => {
  const html = buildNote({ message: "usage" });
  assert.ok(html.includes("{{ t:cpu-specs.messages.usage }}"));
  assert.ok(!html.includes("<a "));
});

test("every stylesheet selector targets markup the card produces", () => {
  const markup = read("../shared/card.html") + read("../shared/card.js");
  const produced = new Set([...markup.matchAll(/class="([^"]*)"/g)].flatMap(([, names]) => names.split(/\s+/)));
  const selectors = [...read("../shared/card.css").matchAll(/\.(hwspec-[\w-]+)/g)].map(([, name]) => name);
  assert.ok(selectors.length > 0);
  for (const name of selectors) assert.ok(produced.has(name), `${name} is never rendered`);
});

test("every theme variable in the stylesheet has a fallback", () => {
  const bare = [...read("../shared/card.css").matchAll(/var\(--[\w-]+\)/g)].map(([name]) => name);
  assert.deepEqual(bare, []);
});

test("English and French locales have the same translation keys", () => {
  const en = JSON.parse(read("../shared/locales/en.json"));
  const fr = JSON.parse(read("../shared/locales/fr.json"));
  const paths = (value, prefix = []) =>
    Object.entries(value).flatMap(([key, child]) =>
      child && typeof child === "object" ? paths(child, [...prefix, key]) : [[...prefix, key].join(".")],
    );
  assert.deepEqual(paths(fr), paths(en));
});
