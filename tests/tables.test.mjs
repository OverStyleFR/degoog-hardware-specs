import { test } from "node:test";
import assert from "node:assert/strict";
import * as cheerio from "cheerio";
import { expandTable } from "../shared/tables.js";

test("expands rowspan and colspan into a grid", () => {
  const $ = cheerio.load(`<table>
    <tr><th rowspan="2">Model</th><th colspan="2">Clock</th></tr>
    <tr><th>Base</th><th>Boost</th></tr>
    <tr><td>Core i7-13700K</td><td>3.4 GHz</td><td>5.4 GHz</td></tr>
    <tr><td>Core i7-13700</td><td>2.1 GHz</td><td>5.2 GHz</td></tr>
  </table>`);
  const rows = expandTable($, $("table").get(0));
  assert.equal(rows.length, 4);
  assert.deepEqual(
    rows[0].map((cell) => cell.text),
    ["Model", "Clock", "Clock"],
  );
  assert.deepEqual(
    rows[1].map((cell) => cell.text),
    ["Model", "Base", "Boost"],
  );
  assert.equal(rows[2][0].text, "Core i7-13700K");
  assert.equal(rows[3][2].text, "5.2 GHz");
});

test("a rowspan cell repeats in every row it covers", () => {
  const $ = cheerio.load(`<table>
    <tr><th>Series</th><th>Model</th></tr>
    <tr><td rowspan="3">Raptor Lake</td><td>i7-13700K</td></tr>
    <tr><td>i7-13700</td></tr>
    <tr><td>i5-13600K</td></tr>
    <tr><td>Zen 4</td><td>7800X3D</td></tr>
  </table>`);
  const rows = expandTable($, $("table").get(0));
  assert.deepEqual(
    rows.map((row) => row[0].text),
    ["Series", "Raptor Lake", "Raptor Lake", "Raptor Lake", "Zen 4"],
  );
  assert.deepEqual(
    rows.map((row) => row[1].text),
    ["Model", "i7-13700K", "i7-13700", "i5-13600K", "7800X3D"],
  );
});

test("ignores the rows of nested tables", () => {
  const $ = cheerio.load(
    "<table><tr><td>outer<table><tr><td>inner</td></tr></table></td></tr></table>",
  );
  const rows = expandTable($, $("table").get(0));
  assert.equal(rows.length, 1);
});

test("line breaks inside cells read as spaces", () => {
  const $ = cheerio.load(
    "<table><tr><th>Cores<br>(Threads)</th><th>Release<br>date</th></tr></table>",
  );
  const rows = expandTable($, $("table").get(0));
  assert.deepEqual(
    rows[0].map((cell) => cell.text),
    ["Cores (Threads)", "Release date"],
  );
});
