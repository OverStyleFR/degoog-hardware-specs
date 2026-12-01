import { test } from "node:test";
import assert from "node:assert/strict";
import { dedupeXeons, parseXeonPage } from "../shared/xeon.js";

const source = (title, extra = {}) => ({ vendor: "intel", family: "xeon", brand: "Intel", title, ...extra });

const LEGACY = `<h2 id="Pentium_II_Xeon">Pentium II Xeon</h2><h3 id="Drake">"Drake" (250 nm)</h3>
<table><tr><th>Model number</th><th>Frequency</th><th>L2 cache</th><th>FSB</th><th>TDP</th><th>Socket</th><th>Release date</th></tr>
<tr><td>Pentium II Xeon 400</td><td>400 MHz</td><td>512 KB</td><td>100 MT/s</td><td>30.8 W</td><td>Slot 2</td><td>June 29, 1998</td></tr></table>`;

const STANDARD = `<h2 id="Rocket_Lake-S">"Rocket Lake-S" (14 nm)</h2><h3 id="Xeon_W-13xx">Xeon W-13xx</h3>
<table><tr><th>Model number</th><th>Cores (threads)</th><th>Frequency</th><th>Turbo</th><th>L3 cache</th><th>GPU model</th><th>TDP</th><th>Socket</th><th>Release date</th></tr>
<tr><td>Xeon W-1350</td><td>6 (12)</td><td>3.3 GHz</td><td>5.0 GHz</td><td>12 MB</td><td>UHD Graphics P750</td><td>80 W</td><td>LGA 1200</td><td>May 2021</td></tr></table>`;

const BRANDING = `<h2 id="Server_processors">Server processors</h2>
<table><tr><th rowspan="2">Processor branding</th><th rowspan="2">Model</th><th rowspan="2">Cores (threads)</th><th colspan="2">Clock rate (GHz)</th><th rowspan="2">Smart cache</th><th rowspan="2">TDP</th><th rowspan="2">Release date</th></tr>
<tr><th>Base</th><th>Turbo</th></tr>
<tr><td>Xeon E</td><td>2488</td><td>8 (16)</td><td>3.2</td><td>5.6</td><td>24 MB</td><td>95 W</td><td>Q4'23</td></tr></table>`;

const SCALABLE = `<h2 id="Sapphire_Rapids-WS">Sapphire Rapids-WS (Workstation)</h2>
<table><tr><th rowspan="3">Model</th><th rowspan="3">Cores (threads)</th><th colspan="3">Clock   rate (GHz)</th><th rowspan="3">Smart cache</th><th colspan="2">TDP</th><th rowspan="3">Release MSRP (USD)</th></tr>
<tr><th rowspan="2">Base</th><th colspan="2">Turbo Boost</th><th rowspan="2">Base</th><th rowspan="2">Turbo</th></tr>
<tr><th>2.0</th><th>3.0</th></tr>
<tr><th colspan="9"> Xeon   W-3400 (SPR-112L) </th></tr>
<tr><td>w9-3495X</td><td>56 (112)</td><td>1.9</td><td>4.6</td><td>4.8</td><td>105 MB</td><td>350 W</td><td>420 W</td><td>$5889</td></tr></table>`;

const XEON_SIX = `<h2 id="List_of_Xeon_6_processors">List of Xeon 6 processors</h2>
<table><tr><th rowspan="2">Processor Family</th><th rowspan="2">SKU</th><th rowspan="2">Cores (threads)</th><th colspan="2">Clock rate (GHz)</th><th rowspan="2">Cache L3</th><th rowspan="2">TDP</th><th rowspan="2">Release date</th></tr>
<tr><th>Base</th><th>Turbo</th></tr>
<tr><td>Xeon 6+</td><td>6990E+</td><td>288 (288)</td><td>2.2</td><td>3.2</td><td>576 MB</td><td>450 W</td><td>June 1, 2026</td></tr></table>`;

const GROUP_AND_RATIO = `<h2 id="Broadwell">Broadwell (14 nm)</h2><h3 id="Xeon_E5">Xeon E5</h3>
<table><tr><th>Model number</th><th>Cores</th><th>Frequency</th><th>Turbo</th><th>L3 cache</th><th>TDP</th></tr>
<tr><th colspan="6">Quad Core</th></tr>
<tr><td>Xeon E5-2690 v4</td><td>14</td><td>2.6 GHz</td><td>6/6/6/6/6/6/6/6/6/6/6/7/9/9</td><td>35 MB</td><td>135 W</td></tr></table>`;

const INVALID_VALUES = `<h2 id="Sapphire_Rapids">Sapphire Rapids</h2><h3 id="Xeon">Xeon</h3>
<table><tr><th>Model</th><th>Cores (threads)</th><th>Base clock</th><th>Boost</th><th>TDP</th></tr>
<tr><td>w9-3495X</td><td>56 (112)</td><td>1.9 GHz</td><td>4.6 GHz</td><td>350 W</td></tr>
<tr><td>w9-bogus</td><td>600 (1)</td><td>9 GHz</td><td>14 GHz</td><td>2000 W</td></tr></table>`;

test("keeps an old Xeon with only the fields Wikipedia actually states", () => {
  const [cpu] = parseXeonPage(LEGACY, source("List of Intel Xeon processors (P6-based)"));
  assert.deepEqual(cpu, {
    name: "Intel Pentium II Xeon 400",
    url: "https://en.wikipedia.org/wiki/List_of_Intel_Xeon_processors_(P6-based)#Drake",
    cores: null,
    pCores: null,
    eCores: null,
    threads: null,
    baseClock: "0.4 GHz",
    boostClock: null,
    l3: null,
    tdp: "30.8 W",
    tdpMax: null,
    socket: "Slot 2",
    launched: "June 29, 1998",
    igpu: null,
    architecture: "Drake",
    process: "250 nm",
  });
});

test("maps the standard Xeon schema", () => {
  const [cpu] = parseXeonPage(STANDARD, source("List of Intel Xeon processors (Rocket Lake-based)"));
  assert.equal(cpu.name, "Intel Xeon W-1350");
  assert.equal(cpu.cores, 6);
  assert.equal(cpu.threads, 12);
  assert.equal(cpu.baseClock, "3.3 GHz");
  assert.equal(cpu.boostClock, "5.0 GHz");
  assert.equal(cpu.l3, "12 MB");
  assert.equal(cpu.tdp, "80 W");
  assert.equal(cpu.socket, "LGA 1200");
  assert.equal(cpu.architecture, "Rocket Lake-S");
  assert.equal(cpu.process, "14 nm");
  assert.equal(cpu.igpu, "UHD Graphics P750");
});

test("joins branding and model with the Xeon hyphen", () => {
  const [cpu] = parseXeonPage(BRANDING, source("Raptor Lake", { architecture: "Raptor Lake" }));
  assert.equal(cpu.name, "Intel Xeon E-2488");
  assert.equal(cpu.cores, 8);
  assert.equal(cpu.threads, 16);
  assert.equal(cpu.baseClock, "3.2 GHz");
  assert.equal(cpu.boostClock, "5.6 GHz");
  assert.equal(cpu.l3, "24 MB");
  assert.equal(cpu.tdp, "95 W");
  assert.equal(cpu.launched, "Q4'23");
  assert.equal(cpu.architecture, "Raptor Lake");
});

test("uses the Xeon group heading for a bare scalable model", () => {
  const [cpu] = parseXeonPage(SCALABLE, source("Sapphire Rapids"));
  assert.equal(cpu.name, "Intel Xeon w9-3495X");
  assert.equal(cpu.cores, 56);
  assert.equal(cpu.threads, 112);
  assert.equal(cpu.baseClock, "1.9 GHz");
  assert.equal(cpu.boostClock, "4.6 GHz");
  assert.equal(cpu.l3, "105 MB");
  assert.equal(cpu.tdp, "350 W");
  assert.equal(cpu.tdpMax, "420 W");
  assert.equal(cpu.architecture, "Sapphire Rapids-WS");
  assert.equal(cpu.process, null);
  assert.equal(cpu.launched, null);
});

test("prefers the duplicate record with more known fields", () => {
  const [cpu] = dedupeXeons([
    { name: "Intel Xeon Gold 6230", cores: 20, threads: null },
    { name: "Intel Xeon Gold 6230", cores: 20, threads: 40, l3: "27.5 MB" },
  ]);
  assert.equal(cpu.threads, 40);
  assert.equal(cpu.l3, "27.5 MB");
});

test("joins the Xeon 6 family with a separate SKU", () => {
  const [cpu] = parseXeonPage(XEON_SIX, source("Clearwater Forest", { architecture: "Clearwater Forest" }));
  assert.equal(cpu.name, "Intel Xeon 6+ 6990E+");
  assert.equal(cpu.cores, 288);
  assert.equal(cpu.threads, 288);
  assert.equal(cpu.baseClock, "2.2 GHz");
  assert.equal(cpu.boostClock, "3.2 GHz");
  assert.equal(cpu.l3, "576 MB");
  assert.equal(cpu.tdp, "450 W");
  assert.equal(cpu.launched, "June 1, 2026");
  assert.equal(cpu.architecture, "Clearwater Forest");
});

test("skips repeated group headings and ratio lists", () => {
  const cpus = parseXeonPage(GROUP_AND_RATIO, source("List of Intel Xeon processors (Broadwell-based)"));
  assert.equal(cpus.length, 1);
  assert.equal(cpus[0].name, "Intel Xeon E5-2690 v4");
  assert.equal(cpus[0].boostClock, null);
});

test("drops implausible parsed values without dropping the record", () => {
  const cpus = parseXeonPage(INVALID_VALUES, source("Sapphire Rapids"));
  const [cpu] = cpus;
  assert.equal(cpu.name, "Intel Xeon w9-3495X");
  assert.equal(cpu.baseClock, "1.9 GHz");
  assert.equal(cpu.boostClock, "4.6 GHz");
  assert.equal(cpus.length, 1);
});
