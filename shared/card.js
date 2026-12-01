export const CARD_FIELDS = [
  "cores",
  "threads",
  "l3",
  "baseClock",
  "boostClock",
  "tdp",
  "socket",
  "architecture",
  "process",
  "launched",
  "igpu",
];

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "{": "&#123;", "}": "&#125;" };
const TRUSTED_HOSTS = ["techpowerup.com", "wikipedia.org", "intel.com"];

export const esc = (value) => String(value ?? "").replace(/[&<>"'{}]/g, (char) => ENTITIES[char]);

export const safeUrl = (raw) => {
  try {
    const url = new URL(String(raw));
    const trusted = TRUSTED_HOSTS.some(
      (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
    );
    return url.protocol === "https:" && trusted ? esc(url.href) : "#";
  } catch {
    return "#";
  }
};

export const fill = (template, values) =>
  template.replace(/\{\{(\w+)\}\}/g, (_, key) => (Object.hasOwn(values, key) ? values[key] : ""));

const trustedTranslation = /\{\{ t:cpu-specs\.[\w.]+ \}\}/g;
const escapeTextWithTranslations = (value) => {
  const parts = String(value ?? "").split(trustedTranslation);
  const tokens = String(value ?? "").match(trustedTranslation) ?? [];
  return parts.reduce(
    (result, part, index) => result + esc(part) + (tokens[index] ?? ""),
    "",
  );
};

export const buildVariants = (items) => {
  if (items.length === 0) return "";
  const links = items
    .map(
      (item) =>
        `<li><a href="${safeUrl(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.name)}</a></li>`,
    )
    .join("");
  return `<div class="hwspec-variants"><div class="hwspec-variants-title">{{ t:cpu-specs.labels.otherMatches }}</div><ul role="list">${links}</ul></div>`;
};

const buildRows = (cpu) =>
  CARD_FIELDS.filter((field) => {
    const value = cpu[field];
    return value !== null && value !== undefined && String(value).trim() !== "";
  })
    .map(
      (field) =>
        `<div class="hwspec-item"><dt>{{ t:cpu-specs.labels.${field} }}</dt><dd>${esc(cpu[field])}</dd></div>`,
    )
    .join("");

export const buildCard = (template, cpu, variants = []) => {
  const sourceLabel = String(cpu.sourceLabel ?? "");
  const trustedSourceToken = /^{{ t:cpu-specs\.sources\.\w+ }}$/.test(sourceLabel);
  const values = {
    name: esc(cpu.name),
    url: safeUrl(cpu.url),
    rows: buildRows(cpu),
    variants: buildVariants(variants),
    sourceLabel: trustedSourceToken ? sourceLabel : esc(sourceLabel),
    sourceNote: escapeTextWithTranslations(cpu.sourceNote),
  };
  return fill(template, values);
};

export const withInlineStyle = (html, css) =>
  css ? `<style>${String(css).replace(/<\/style/gi, "<\\/style")}</style>${html}` : html;

export const buildNote = ({ message, query = "", searchUrl = "" }) => {
  const subject = query ? ` <strong>${esc(query)}</strong>` : "";
  const link = searchUrl
    ? `<div class="hwspec-foot"><a href="${safeUrl(searchUrl)}" target="_blank" rel="noopener noreferrer">{{ t:cpu-specs.messages.searchOn }}</a></div>`
    : "";
  return `<div class="hwspec-card"><div class="hwspec-note">{{ t:cpu-specs.messages.${message} }}${subject}</div>${link}</div>`;
};
