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
const TRUSTED_HOSTS = ["techpowerup.com", "wikipedia.org"];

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

export const buildVariants = (items) => {
  if (items.length === 0) return "";
  const links = items
    .map(
      (item) =>
        `<li><a href="${safeUrl(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.name)}</a></li>`,
    )
    .join("");
  return `<div class="hwspec-variants"><div class="hwspec-variants-title">{{ t:cpu-specs.labels.otherMatches }}</div><ul>${links}</ul></div>`;
};

export const buildCard = (template, cpu, variants = []) => {
  const values = {
    name: esc(cpu.name),
    url: safeUrl(cpu.url),
    variants: buildVariants(variants),
    sourceLabel: cpu.sourceLabel ?? "",
  };
  for (const field of CARD_FIELDS) values[field] = esc(cpu[field] || "—");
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
