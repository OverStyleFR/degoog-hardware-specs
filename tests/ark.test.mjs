import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ARK_USER_AGENT,
  arkSeriesUrlFor,
  lookupArk,
  parseArkSeriesPage,
  parseArkSkuPage,
} from "../shared/ark.js";

const HOUR = 60 * 60 * 1000;
const SERIES_URL =
  "https://www.intel.com/content/www/us/en/products/sku/series/230486/13th-generation-intel-core-i7-processors.html";
const SKU_PREFIX = "https://www.intel.com/content/www/us/en/products/sku/";
const SKU_URL = `${SKU_PREFIX}900001/intel-core-i713700k-processor/specifications.html`;
const KF_URL =
  "https://www.intel.com/content/www/us/en/products/sku/900002/intel-core-i713700kf-processor/specifications.html";

const SERIES_HTML = `<table id="product-table" class="table table-sorter">
  <thead>
    <tr>
      <th class="product-name-col"><div class="header-text-space">Product Name</div></th>
      <th><div class="header-text-space">Launch Date</div></th>
      <th><div class="header-text-space">Total Cores</div></th>
      <th><div class="header-text-space">Max Turbo Frequency</div></th>
      <th><div class="header-text-space">Cache</div></th>
      <th><div class="header-text-space">GPU Name &#8225;</div></th>
    </tr>
  </thead>
  <tbody>
    <tr data-codename="Raptor Lake" data-filter="Desktop" data-product-id="900001">
      <td class="ark-product-name"><a href="/content/www/us/en/products/sku/900001/intel-core-i713700k-processor/specifications.html">Intel® Core™ i7-13700K Processor</a></td>
      <td>Q4'22</td>
      <td data-value="16">16</td>
      <td data-value="5400">5.40 GHz</td>
      <td data-value="30720">30 MB Intel® Smart Cache</td>
      <td>Intel® UHD Graphics 770</td>
    </tr>
    <tr data-codename="Raptor Lake" data-filter="Desktop" data-product-id="900002">
      <td class="ark-product-name"><a href="/content/www/us/en/products/sku/900002/intel-core-i713700kf-processor/specifications.html">Intel® Core™ i7-13700KF Processor</a></td>
      <td>Q4'22</td>
      <td data-value="16">16</td>
      <td data-value="5400">5.40 GHz</td>
      <td data-value="30720">30 MB Intel® Smart Cache</td>
      <td></td>
    </tr>
    <tr data-codename="Raptor Lake" data-filter="Mobile" data-product-id="900003">
      <td class="ark-product-name"><a href="/content/www/us/en/products/sku/900003/intel-core-i71355u-processor/specifications.html">Intel® Core™ i7-1355U Processor</a></td>
      <td>Q1'23</td>
      <td data-value="10">10</td>
      <td data-value="5000">5 GHz</td>
      <td data-value="12288">12 MB Intel® Smart Cache</td>
      <td>Intel® Iris® Xe Graphics eligible</td>
    </tr>
    <tr data-filter="Desktop" data-product-id="900004">
      <td class="ark-product-name"><a href="/content/www/us/en/ark/compare.html">Compare</a></td>
      <td>Q1'23</td>
      <td data-value="4">4</td>
      <td data-value="4000">4 GHz</td>
      <td data-value="6144">6 MB Intel® Smart Cache</td>
      <td>Intel® UHD Graphics</td>
    </tr>
  </tbody>
</table>`;

const specRow = (label, value, copy = value) =>
  `<tr><th scope="row" class="key"><div class="row-key">${label}<button class="info-icon" data-search-title="${label}"></button></div></th>` +
  `<td class="value"><div class="row-value">${value}<button class="copy-icon" data-copy-text="${copy}"></button></div></td></tr>`;

const SKU_HTML = `<!doctype html><html><head>
<link rel="canonical" href="${SKU_URL}">
</head><body>
<h1 class="cmp-teaser__title">Intel® Core™ i7-13700K Processor<span class="cmp-teaser__description">Specifications</span></h1>
<table><tbody>
${specRow("Code Name", "Products formerly Raptor Lake")}
${specRow("Total Cores", "16")}
${specRow("# of Performance-cores", "8")}
${specRow("# of Efficient-cores", "8")}
${specRow("Total Threads", "24")}
${specRow("Max Turbo Frequency", "5.40 GHz")}
${specRow("Performance-core Base Frequency", "3.40 GHz")}
<tr><th scope="row" class="key"><div class="row-key">Efficient-core Base Frequency<small><sup>‡</sup></small></div></th>
<td class="value"><div class="row-value">2.50 GHz<button class="copy-icon" data-copy-text="2.50 GHz"></button></div></td></tr>
${specRow("Cache", "30 MB Intel® Smart Cache")}
${specRow("Total L2 Cache", "24 MB")}
<tr><th scope="row" class="key"><div class="row-key">Processor Base<small><sup>‡</sup></small> Power</div></th>
<td class="value"><div class="row-value">125 W<button class="copy-icon" data-copy-text="125 W"></button></div></td></tr>
${specRow("Maximum Turbo Power", "253 W")}
${specRow("Launch Date", "Q4'22")}
${specRow("Lithography", "Intel 7")}
<tr><th scope="row" class="key"><div class="row-key">Sockets Supported</div></th>
<td class="value"><div class="row-value">FCLGA1700</div></td></tr>
<tr><th scope="row" class="key"><div class="row-key">GPU Name<small><sup>‡</sup></small></div></th>
<td class="value"><div class="row-value">Intel® UHD Graphics 770<button class="copy-icon" data-copy-text="Intel® UHD Graphics 770"></button></div></td></tr>
<tr><th scope="row" class="key"><div class="row-key">T<sub>JUNCTION</sub></div></th>
<td class="value"><div class="row-value">100°C<button class="copy-icon" data-copy-text="100°C"></button></div></td></tr>
</tbody></table>
</body></html>`;

const NON_HYBRID_HTML = `<h1 class="cmp-teaser__title">Intel® Core™ Test Processor<span class="cmp-teaser__description">Specifications</span></h1>
<table><tbody>
${specRow("Code Name", "Products formerly Example Lake")}
${specRow("Total Cores", "6")}
${specRow("Total Threads", "12")}
${specRow("Processor Base Frequency", "2.90 GHz")}
${specRow("Max Turbo Frequency", "4.30 GHz")}
${specRow("Cache", "12 MB Intel® Smart Cache")}
${specRow("Processor Base Power", "65 W")}
${specRow("Maximum Turbo Power", "95 W")}
${specRow("Launch Date", "Q2'20")}
${specRow("Lithography", "14 nm")}
${specRow("Sockets Supported", "FCLGA1200")}
${specRow("GPU Name", "N/A")}
</tbody></table>`;

const GPU_HTML = `<h1 class="cmp-teaser__title">Intel® Arc™ Test Graphics<span class="cmp-teaser__description">Specifications</span></h1>
<table><tbody>
${specRow("Model Number", "A000")}
${specRow("Microarchitecture", "Xe HPG")}
${specRow("TBP", "225 W")}
</tbody></table>`;

const PAGES = {
  [SERIES_URL]: { body: SERIES_HTML },
  [SKU_URL]: { body: SKU_HTML },
};

const fakeFetch = (pages = {}) => {
  const calls = [];
  const doFetch = async (url, init) => {
    calls.push({ url, headers: init.headers });
    const { status = 200, body = "" } = pages[url] ?? { status: 404 };
    return { ok: status >= 200 && status < 300, status, text: async () => body };
  };
  return { doFetch, calls };
};

const fakeCache = (now) => {
  const entries = new Map();
  return {
    get(key) {
      const hit = entries.get(key);
      if (hit === undefined) return undefined;
      if (hit.expires <= now()) {
        entries.delete(key);
        return undefined;
      }
      return hit.value;
    },
    set(key, value, ttlMs) {
      entries.set(key, { value, expires: now() + ttlMs });
    },
  };
};

test("maps 13th gen Core i7 models to the i7 series page", () => {
  assert.equal(arkSeriesUrlFor("13700k", "i7"), SERIES_URL);
  assert.equal(arkSeriesUrlFor("1355u", "i7"), SERIES_URL);
});

test("returns null for other families, generations and a missing family", () => {
  assert.equal(arkSeriesUrlFor("13600k", "i5"), null);
  assert.equal(arkSeriesUrlFor("12700k", "i7"), null);
  assert.equal(arkSeriesUrlFor("13700k"), null);
  assert.equal(arkSeriesUrlFor("7800x3d", "ryzen 7"), null);
});

test("parses the series rows with absolute SKU links", () => {
  const rows = parseArkSeriesPage(SERIES_HTML);
  assert.deepEqual(rows[0], {
    name: "Intel® Core™ i7-13700K Processor",
    url: SKU_URL,
    launched: "Q4'22",
    cores: 16,
    turbo: "5.4 GHz",
    cache: "30 MB",
    gpu: "Intel® UHD Graphics 770",
  });
  assert.deepEqual(
    rows.map((row) => row.name),
    [
      "Intel® Core™ i7-13700K Processor",
      "Intel® Core™ i7-13700KF Processor",
      "Intel® Core™ i7-1355U Processor",
    ],
  );
});

test("keeps an empty GPU cell as null and skips rows without a SKU link", () => {
  const rows = parseArkSeriesPage(SERIES_HTML);
  assert.equal(rows[1].gpu, null);
  assert.equal(rows[1].url, KF_URL);
  assert.ok(rows.every((row) => row.url.startsWith(SKU_PREFIX)));
  assert.deepEqual(parseArkSeriesPage("<p>Access denied</p>"), []);
});

test("parses a hybrid CPU page into a full record", () => {
  assert.deepEqual(parseArkSkuPage(SKU_HTML, SKU_URL), {
    name: "Intel® Core™ i7-13700K Processor",
    url: SKU_URL,
    cores: 16,
    pCores: 8,
    eCores: 8,
    threads: 24,
    l2: "24 MB",
    l3: "30 MB",
    baseClock: "3.4 GHz (P) / 2.5 GHz (E)",
    boostClock: "5.4 GHz",
    tdp: "125 W",
    maxTurboPower: "253 W",
    socket: "FCLGA1700",
    launched: "Q4'22",
    process: "Intel 7",
    igpu: "Intel® UHD Graphics 770",
    architecture: "Products formerly Raptor Lake",
    source: "Intel ARK",
  });
  assert.equal(parseArkSkuPage(SKU_HTML).url, SKU_URL);
});

test("uses null for missing P and E fields and reads the non-hybrid base clock", () => {
  const record = parseArkSkuPage(NON_HYBRID_HTML, SKU_URL);
  assert.equal(record.cores, 6);
  assert.equal(record.threads, 12);
  assert.equal(record.pCores, null);
  assert.equal(record.eCores, null);
  assert.equal(record.baseClock, "2.9 GHz");
  assert.equal(record.boostClock, "4.3 GHz");
  assert.equal(record.igpu, null);
  assert.equal(record.l2, null);
});

test("returns null for a page without processor specifications", () => {
  assert.equal(parseArkSkuPage(GPU_HTML, SKU_URL), null);
});

test("does not query for non-Intel families or models without a series page", async () => {
  const { doFetch, calls } = fakeFetch(PAGES);
  const queries = ["Ryzen 7 7800X3D", "Pentium Gold G7400", "Xeon 6154", "i5 13600K", "13700K"];
  for (const query of queries) {
    const cache = fakeCache(() => 0);
    assert.equal(await lookupArk(query, { doFetch, cache, now: () => 0 }), null, query);
  }
  assert.equal(calls.length, 0);
});

test("fetches the series and best SKU pages, and returns the others as summaries", async () => {
  const { doFetch, calls } = fakeFetch(PAGES);
  const result = await lookupArk("Intel Core i7-13700K", {
    doFetch,
    cache: fakeCache(() => 0),
    now: () => 0,
  });
  assert.deepEqual(calls.map((call) => call.url), [SERIES_URL, SKU_URL]);
  assert.equal(result.listUrl, SERIES_URL);
  assert.equal(result.matches[0].name, "Intel® Core™ i7-13700K Processor");
  assert.equal(result.matches[0].pCores, 8);
  assert.equal(result.matches[0].source, "Intel ARK");
  assert.deepEqual(result.matches[1], {
    name: "Intel® Core™ i7-13700KF Processor",
    url: KF_URL,
    launched: "Q4'22",
    cores: 16,
    turbo: "5.4 GHz",
    cache: "30 MB",
    gpu: null,
  });
  assert.equal(result.matches.length, 2);
});

test("sends the descriptive User-Agent on every request", async () => {
  const { doFetch, calls } = fakeFetch(PAGES);
  await lookupArk("i7 13700k", { doFetch, cache: fakeCache(() => 0), now: () => 0 });
  assert.equal(
    ARK_USER_AGENT,
    "degoog-hardware-specs/1.0 (https://github.com/OverStyleFR/degoog-hardware-specs)",
  );
  assert.equal(calls.length, 2);
  for (const call of calls) assert.equal(call.headers["User-Agent"], ARK_USER_AGENT);
});

test("repeated lookups are served from the cache without any request", async () => {
  const cache = fakeCache(() => 0);
  const first = fakeFetch(PAGES);
  const a = await lookupArk("i7 13700k", { doFetch: first.doFetch, cache, now: () => 0 });
  const second = fakeFetch({});
  const b = await lookupArk("i7 13700k", { doFetch: second.doFetch, cache, now: () => 0 });
  assert.equal(first.calls.length, 2);
  assert.equal(second.calls.length, 0);
  assert.deepEqual(b, a);
});

test("a cached series page costs only the SKU request", async () => {
  const cache = fakeCache(() => 0);
  const warm = fakeFetch({ [SERIES_URL]: { body: SERIES_HTML } });
  await lookupArk("i7 13900k", { doFetch: warm.doFetch, cache, now: () => 0 });
  assert.equal(warm.calls.length, 1);
  const { doFetch, calls } = fakeFetch({ [SKU_URL]: { body: SKU_HTML } });
  const result = await lookupArk("i7 13700k", { doFetch, cache, now: () => 0 });
  assert.deepEqual(calls.map((call) => call.url), [SKU_URL]);
  assert.equal(result.matches[0].cores, 16);
});

test("a series without the requested model returns no matches and no SKU request", async () => {
  const { doFetch, calls } = fakeFetch({ [SERIES_URL]: { body: SERIES_HTML } });
  const cache = fakeCache(() => 0);
  const result = await lookupArk("i7 13900k", { doFetch, cache, now: () => 0 });
  assert.deepEqual(result, { matches: [], listUrl: SERIES_URL });
  assert.equal(calls.length, 1);
});

test("a 429 on the series page is not remembered: the next query asks again", async () => {
  const cache = fakeCache(() => 0);
  const limited = fakeFetch({ [SERIES_URL]: { status: 429 } });
  assert.equal(await lookupArk("i7 13700k", { doFetch: limited.doFetch, cache, now: () => 0 }), null);
  assert.equal(limited.calls.length, 1);

  const retried = fakeFetch(PAGES);
  const result = await lookupArk("i7 13700k", { doFetch: retried.doFetch, cache, now: () => 0 });
  assert.equal(retried.calls.length, 2);
  assert.equal(result.matches[0].name, "Intel® Core™ i7-13700K Processor");
});

test("a refused SKU page is not remembered: the series stays cached and the SKU is asked again", async () => {
  for (const status of [403, 500, 503]) {
    const cache = fakeCache(() => 0);
    const refused = fakeFetch({ [SERIES_URL]: { body: SERIES_HTML }, [SKU_URL]: { status } });
    assert.equal(await lookupArk("i7 13700k", { doFetch: refused.doFetch, cache, now: () => 0 }), null);
    assert.equal(refused.calls.length, 2, String(status));

    const again = fakeFetch(PAGES);
    await lookupArk("i7 13700k", { doFetch: again.doFetch, cache, now: () => 0 });
    assert.deepEqual(again.calls.map((call) => call.url), [SKU_URL], String(status));
  }
});

test("a network error returns null", async () => {
  const doFetch = async () => {
    throw new Error("offline");
  };
  const cache = fakeCache(() => 0);
  assert.equal(await lookupArk("i7 13700k", { doFetch, cache, now: () => 0 }), null);
});
