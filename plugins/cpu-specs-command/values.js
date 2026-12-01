const SPACES = /[\u00a0\u202f\u2009]/g;

export const clean = (raw) =>
  String(raw ?? "")
    .replace(SPACES, " ")
    .replace(/\[[^\]\n]{1,12}\]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const isMissing = (raw) => {
  const text = clean(raw);
  return text === "" || /^[—–-]*\s*n\/a$/i.test(text) || /^[—–-]+$/.test(text);
};

const decimal = (text) => Number(text.replace(",", "."));

export const parseGHz = (raw, unit = "GHz") => {
  const match = clean(raw).match(/(\d+(?:[.,]\d+)?)\s*(GHz|MHz)?/i);
  if (!match) return null;
  const factor = (match[2] ?? unit).toLowerCase() === "mhz" ? 0.001 : 1;
  const value = Number((decimal(match[1]) * factor).toFixed(3));
  return `${Number.isInteger(value) ? value.toFixed(1) : value} GHz`;
};

export const parseWatts = (raw) => {
  const match = clean(raw).match(/(\d+(?:[.,]\d+)?)\s*W\b/);
  return match ? `${match[1].replace(",", ".")} W` : null;
};

export const parseCache = (raw) => {
  const match = clean(raw).match(/(\d+(?:[.,]\d+)?)\s*(M|K)i?B\b/i);
  return match ? `${match[1].replace(",", ".")} ${match[2].toUpperCase()}B` : null;
};

export const parseInteger = (raw) => {
  const match = clean(raw).match(/\d+/);
  return match ? Number(match[0]) : null;
};

export const parseHybrid = (raw) => {
  const match = clean(raw).match(/(\d+)\s*P\s*\+\s*(\d+)\s*E/i);
  if (!match) return null;
  const pCores = Number(match[1]);
  const eCores = Number(match[2]);
  return { pCores, eCores, cores: pCores + eCores };
};

export const parseCoresThreads = (raw) => {
  const text = clean(raw);
  const match = text.match(/^(\d+)\s*\(\s*(\d+)\s*\)$/);
  if (match) return { cores: Number(match[1]), threads: Number(match[2]) };
  return /^\d+$/.test(text) ? { cores: Number(text), threads: null } : null;
};
