import { test } from "node:test";
import assert from "node:assert/strict";
import { createCache } from "../shared/cache.js";

test("returns a value until its TTL expires", async () => {
  const cache = createCache();
  cache.set("a", 1, 20);
  assert.equal(cache.get("a"), 1);
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(cache.get("a"), undefined);
});

test("evicts the oldest entry when full", () => {
  const cache = createCache(2);
  cache.set("a", 1, 60000);
  cache.set("b", 2, 60000);
  cache.set("c", 3, 60000);
  assert.equal(cache.get("a"), undefined);
  assert.equal(cache.get("b"), 2);
  assert.equal(cache.get("c"), 3);
});
