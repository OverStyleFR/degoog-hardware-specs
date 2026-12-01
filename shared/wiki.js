const API = "https://en.wikipedia.org/w/api.php";

export const WIKI_USER_AGENT =
  "degoog-hardware-specs/1.0 (https://github.com/OverStyleFR/degoog-hardware-specs)";

export const wikiPageUrl = (title, anchor = "") =>
  `https://en.wikipedia.org/wiki/${encodeURIComponent(String(title).replace(/ /g, "_"))}${
    anchor ? `#${encodeURIComponent(anchor)}` : ""
  }`;

export const renderedPageUrl = (title) =>
  `${API}?action=parse&page=${encodeURIComponent(title)}&prop=text&formatversion=2&redirects=1&format=json`;

export const fetchRenderedPage = async (title, doFetch = fetch) => {
  const res = await doFetch(renderedPageUrl(title), {
    headers: { "User-Agent": WIKI_USER_AGENT, Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Wikipedia HTTP ${res.status} for ${title}`);
  const data = await res.json();
  if (!data?.parse?.text) throw new Error(`Wikipedia: no content for ${title}`);
  return data.parse.text;
};
