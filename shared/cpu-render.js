import { buildCard, buildNote, esc } from "./card.js";

export const cardFields = (cpu) => ({
  name: cpu.name,
  url: cpu.url,
  cores: cpu.pCores && cpu.eCores ? `${cpu.cores} (${cpu.pCores}P + ${cpu.eCores}E)` : cpu.cores,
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

const sourceLabelOf = (result) => {
  if (result.source === "local") {
    const date = result.snapshot ? ` · ${esc(String(result.snapshot).slice(0, 10))}` : "";
    return `{{ t:cpu-specs.sources.local }}${date}`;
  }
  return `{{ t:cpu-specs.sources.${result.source ?? "wikipedia"} }}`;
};

export const searchUrlFor = (query) =>
  `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(query)}`;

export const renderFound = (result, template) =>
  buildCard(
    template,
    { ...cardFields(result.cpu), sourceLabel: sourceLabelOf(result) },
    result.others.map((other) => ({ name: other.name, url: other.url })),
  );

export const renderNotFound = (query) =>
  buildNote({ message: "notFound", query, searchUrl: searchUrlFor(query) });

export const renderUsage = () => buildNote({ message: "usage" });
