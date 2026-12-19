export const DEFAULT_SETTINGS = {
  sites: [
    "https://mail.google.com/",
    "https://www.facebook.com/messages/",
    "https://calendar.google.com/",
    "https://www.linkedin.com/",
  ],
  // false = keep one set pinned in whichever window you're using.
  // true  = put the set in every new window (including windows made by dragging a tab out).
  everyWindow: false,
};

export async function getSettings() {
  const s = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  return { sites: Array.isArray(s.sites) ? s.sites : DEFAULT_SETTINGS.sites, everyWindow: !!s.everyWindow };
}

// Accepts "linkedin.com" or "https://www.linkedin.com/feed". Adds https:// if missing. Returns a normalized http(s) URL, or null if invalid.
export function normalizeUrl(input) {
  let text = String(input || "").trim();
  if (!text) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = "https://" + text;
  try {
    const u = new URL(text);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!u.hostname.includes(".")) return null;
    return u.href;
  } catch { return null; }
}

const bareHost = h => h.toLowerCase().replace(/^www\./, "");

// A tab counts as a site if it's on the same host (www. optional) and under the same path.
export function tabMatchesSite(tabUrl, siteUrl) {
  try {
    const t = new URL(tabUrl), s = new URL(siteUrl);
    if (bareHost(t.hostname) !== bareHost(s.hostname)) return false;
    const base = s.pathname.replace(/\/+$/, "");
    return base === "" || t.pathname === base || t.pathname.startsWith(base + "/");
  } catch { return false; }
}

// Access to a site's pages lets Chrome show the extension the URLs of tabs on that site,
// which is all it needs to tell whether the site is already pinned. www. is optional, so ask for both.
// IP addresses (like 10.0.0.5 or [::1]) get no www. variant: Chrome rejects "www.10.0.0.5" as invalid.
// Patterns without a port match every port, so http://10.0.0.5:7575/ is covered.
export function originsFor(siteUrl) {
  const h = bareHost(new URL(siteUrl).hostname);
  const isIp = h.startsWith("[") || /^\d+$/.test(h.split(".").pop());
  return isIp ? [`*://${h}/*`] : [`*://${h}/*`, `*://www.${h}/*`];
}

export const originsForSites = sites => [...new Set(sites.flatMap(originsFor))];

export const hasAccess = site =>
  chrome.permissions.contains({ origins: originsFor(site) }).catch(err => { console.error("Access check failed for", site, err); return false; });
