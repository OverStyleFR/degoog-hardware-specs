import { buildCard, buildNote, esc } from "./card.js";

const SOURCE_KEYS = new Set(["wikipedia", "ark"]);

export const cardFields = (cpu) => ({
  name: cpu.name,
  url: cpu.url,
  cores: cpu.cores && cpu.pCores && cpu.eCores ? `${cpu.cores} (${cpu.pCores}P + ${cpu.eCores}E)` : cpu.cores,
  threads: cpu.threads,
  l3: cpu.l3,
  baseClock: cpu.baseClock,
  boostClock: cpu.boostClock,
  tdp: cpu.tdp,
  socket: cpu.socket,
  architecture: cpu.architecture,
  process: cpu.process,
  launched: cpu.launched,
  igpu: cpu.igpu,
});

const sourceOf = (result) => {
  if (result.source !== "local") {
    const source = SOURCE_KEYS.has(result.source) ? result.source : "wikipedia";
    return { label: `{{ t:cpu-specs.sources.${source} }}`, note: "" };
  }
  const date = result.snapshot ? ` · ${esc(String(result.snapshot).slice(0, 10))}` : "";
  // The local copy links to the Wikipedia page it was taken from.
  return { label: "{{ t:cpu-specs.sources.wikipedia }}", note: ` · {{ t:cpu-specs.sources.local }}${date}` };
};

export const searchUrlFor = (query) =>
  `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(query)}`;

export const renderFound = (result, template) => {
  const source = sourceOf(result);
  return buildCard(
    template,
    { ...cardFields(result.cpu), sourceLabel: source.label, sourceNote: source.note },
    result.others.map((other) => ({ name: other.name, url: other.url })),
  );
};

export const renderNotFound = (query) =>
  buildNote({ message: "notFound", query, searchUrl: searchUrlFor(query) });

export const renderUsage = () => buildNote({ message: "usage" });
