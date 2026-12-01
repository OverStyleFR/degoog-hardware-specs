export const createCache = (maxEntries = 500) => {
  const entries = new Map();
  const limit = Number.isFinite(maxEntries) ? Math.max(0, Math.floor(maxEntries)) : 500;
  const removeExpired = (now) => {
    for (const [key, entry] of entries) {
      if (entry.staleUntil <= now) entries.delete(key);
    }
  };
  return {
    get(key, { allowStale = false } = {}) {
      const hit = entries.get(key);
      if (hit === undefined) return undefined;
      const now = Date.now();
      if (hit.staleUntil <= now) {
        entries.delete(key);
        return undefined;
      }
      if (!allowStale && hit.expires <= now) return undefined;
      // Refresh recency for both fresh and explicitly requested stale reads.
      entries.delete(key);
      entries.set(key, hit);
      return hit.value;
    },
    // Stale values are retained for one TTL so callers can serve them while
    // refreshing in the background. `get` keeps its original fresh-only API.
    getStale(key) {
      return this.get(key, { allowStale: true });
    },
    set(key, value, ttlMs, staleTtlMs = ttlMs) {
      const ttl = Math.max(0, Number(ttlMs) || 0);
      const staleTtl = Math.max(ttl, Number(staleTtlMs) || 0);
      const now = Date.now();
      removeExpired(now);
      if (limit === 0) return;
      if (entries.has(key)) entries.delete(key);
      if (entries.size >= limit) {
        entries.delete(entries.keys().next().value);
      }
      entries.set(key, { value, expires: now + ttl, staleUntil: now + staleTtl });
    },
  };
};
