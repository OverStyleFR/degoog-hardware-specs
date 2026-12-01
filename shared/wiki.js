const API = "https://en.wikipedia.org/w/api.php";
const FETCH_TIMEOUT_MS = 8000;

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
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Wikipedia HTTP ${res.status} for ${title}`);
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error(`Wikipedia: invalid JSON for ${title}`);
  }
  if (data?.error) throw new Error(`Wikipedia API error for ${title}`);
  if (!data?.parse?.text) throw new Error(`Wikipedia: no content for ${title}`);
  return data.parse.text;
};
