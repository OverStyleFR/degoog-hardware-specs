const FAMILY_RE = /^(i[3579]|ultra|ryzen|xeon|pentium|celeron|athlon|threadripper)$/;
const MODEL_RE = /^[a-z]?\d{3,5}[a-z0-9]{0,4}\+?$/;
const MODEL_SUFFIX_RE = /^(k|kf|f|x|3d|x3d|t)$/;
const MODEL_ONLY_RE = /^(?:1[0-4]\d{3}(?:kf?|f)|1[0-4][1-9]00|[3-9]\d{3}x(?:3d)?|\d{3}k)$/;
const VENDOR_MODEL_RE = /^(?:1[0-4]\d{3}|[3-9]\d{3}x?(?:3d)?)$/;
const VENDOR_RE = /\b(?:intel|amd)\b/i;

const normalize = (text) =>
  String(text ?? "")
    .toLowerCase()
    .replace(/[™®©]|\((?:tm|r|c)\)/g, " ")
    .replace(/[-_\/,]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const parseCpuName = (text) => {
  const tokens = normalize(text).split(" ").filter(Boolean);
  let family = null;
  let model = null;
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (family === null && FAMILY_RE.test(token)) {
      family = token;
      if ((token === "ryzen" || token === "ultra") && /^\d$/.test(tokens[i + 1] ?? "")) {
        family = `${token} ${tokens[i + 1]}`;
        i += 1;
      }
      if (token === "xeon") {
        const parts = [];
        const series = tokens[i + 1] ?? "";
        const sku = tokens[i + 2] ?? "";
        if (/^(?:e|w|d)\d?$/.test(series) && /^\d{3,5}[a-z]*$/.test(sku)) {
          parts.push(series, sku);
          i += 2;
        } else if (/^(?:bronze|silver|gold|platinum|max)$/.test(series) && /^\d{3,5}[a-z]*$/.test(sku)) {
          parts.push(series, sku);
          i += 2;
        } else if (/^[a-z]?\d{3,5}[a-z]*$/.test(series)) {
          parts.push(series);
          i += 1;
        }
        if (/^v\d+$/.test(tokens[i + 1] ?? "")) {
          parts.push(tokens[i + 1]);
          i += 1;
        }
        model = parts.length > 0 ? parts.join("-") : null;
      }
    } else if (model === null && MODEL_RE.test(token)) {
      model = token;
      if (MODEL_SUFFIX_RE.test(tokens[i + 1] ?? "")) {
        model += tokens[i + 1];
        i += 1;
      }
    }
  }
  return { family, model };
};

export const looksLikeCpu = (query) => {
  const { family, model } = parseCpuName(query);
  if (model === null) return false;
  if (family !== null) return true;
  if (MODEL_ONLY_RE.test(model)) return true;
  return VENDOR_RE.test(String(query)) && VENDOR_MODEL_RE.test(model);
};

const suffixRank = (model, wanted) => (model === wanted ? 0 : 1 + model.length - wanted.length);

const RYZEN_SUBFAMILY_RE = /^ryzen [3579]$/;
const familyMatches = (wantedFamily, candidateFamily) =>
  wantedFamily === candidateFamily ||
  (wantedFamily === "ryzen" && RYZEN_SUBFAMILY_RE.test(candidateFamily));

// Cache by the name value rather than record identity: records are reused by
// the local DB, but a changed name must never retain a stale parse.
const parsedCandidateNames = new Map();
const parseCandidate = (candidate) => {
  const name = String(candidate?.name ?? "");
  let parsed = parsedCandidateNames.get(name);
  if (parsed === undefined) {
    parsed = parseCpuName(name);
    parsedCandidateNames.set(name, parsed);
  }
  return parsed;
};

export const rankCandidates = (query, candidates) => {
  const wanted = parseCpuName(query);
  if (wanted.model === null) return [];
  return candidates
    .map((candidate) => ({ candidate, parsed: parseCandidate(candidate) }))
    .filter(
      ({ parsed }) =>
        parsed.model !== null &&
        (parsed.model.startsWith(wanted.model) || parsed.model.endsWith(`-${wanted.model}`)) &&
        (wanted.family === null || familyMatches(wanted.family, parsed.family)),
    )
    .sort(
      (a, b) =>
        suffixRank(a.parsed.model, wanted.model) - suffixRank(b.parsed.model, wanted.model) ||
        a.candidate.name.length - b.candidate.name.length,
    )
    .map(({ candidate }) => candidate);
};
