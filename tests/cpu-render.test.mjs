import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderFound, renderNotFound } from "../shared/cpu-render.js";

const TEMPLATE = readFileSync(new URL("../shared/card.html", import.meta.url), "utf8");

const CPU = {
  name: "Intel Core i7-13700",
  url: "https://en.wikipedia.org/wiki/List_of_Intel_Core_desktop_processors#Raptor_Lake-S",
  cores: 16,
  pCores: 8,
  eCores: 8,
  threads: 24,
  l3: "30 MB",
  baseClock: "2.1 GHz (P) / 1.5 GHz (E)",
  boostClock: "5.2 GHz (P) / 4.1 GHz (E)",
  tdp: "65 W",
  socket: "LGA 1700",
  architecture: "Raptor Lake",
  process: "Intel 7",
  launched: "January 2023",
  igpu: "UHD 770",
};

test("renders the card with the hybrid core count and the variants", () => {
  const html = renderFound(
    {
      status: "found",
      source: "wikipedia",
      cpu: CPU,
      others: [{ name: "Intel Core i7-13700K", url: "https://en.wikipedia.org/wiki/X" }],
    },
    TEMPLATE,
  );
  assert.ok(html.includes(">Intel Core i7-13700</a>"));
  assert.ok(html.includes("16 (8P + 8E)"));
  assert.ok(html.includes("2.1 GHz (P) / 1.5 GHz (E)"));
  assert.ok(html.includes("Intel Core i7-13700K</a>"));
  assert.ok(html.includes("{{ t:cpu-specs.labels.kind }}"));
});

test("omits a missing field instead of showing a dash", () => {
  const html = renderFound(
    { status: "found", source: "wikipedia", cpu: { ...CPU, igpu: null }, others: [] },
    TEMPLATE,
  );
  assert.ok(!html.includes("labels.igpu"));
  assert.ok(!html.includes("<dd>—</dd>"));
  assert.ok(!html.includes("hwspec-variants"));
});

test("keeps zero-valued fields instead of treating them as missing", () => {
  const html = renderFound(
    { status: "found", source: "wikipedia", cpu: { ...CPU, cores: 0, igpu: "" }, others: [] },
    TEMPLATE,
  );
  assert.ok(html.includes("<dd>0</dd>"));
  assert.ok(!html.includes("labels.igpu"));
});

test("labels an online result with its source", () => {
  const html = renderFound({ status: "found", source: "wikipedia", cpu: CPU, others: [] }, TEMPLATE);
  assert.ok(html.includes("{{ t:cpu-specs.sources.wikipedia }}"));
});

test("labels a local result as a local copy with its date", () => {
  const html = renderFound(
    {
      status: "found",
      source: "local",
      snapshot: "2026-12-01T10:00:00.000Z",
      cpu: CPU,
      others: [],
    },
    TEMPLATE,
  );
  assert.ok(html.includes("{{ t:cpu-specs.sources.local }} · 2026-12-01"));
});

test("falls back to a safe source label for unknown source metadata", () => {
  const html = renderFound(
    { status: "found", source: 'evil}}<script>', cpu: CPU, others: [] },
    TEMPLATE,
  );
  assert.ok(html.includes("{{ t:cpu-specs.sources.wikipedia }}"));
  assert.ok(!html.includes("evil"));
});

test("escapes the query in the not-found card", () => {
  const html = renderNotFound("i7 <b>");
  assert.ok(html.includes("i7 &lt;b&gt;"));
  assert.ok(html.includes("{{ t:cpu-specs.messages.notFound }}"));
  assert.ok(html.includes("search=i7%20%3Cb%3E"));
});
