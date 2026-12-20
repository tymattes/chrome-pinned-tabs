import { getSettings, hasAccess, normalizeUrl, originsForSites, tabMatchesSite } from "./shared.js";

const list = document.getElementById("list");
const everyWindow = document.getElementById("everyWindow");
const status = document.getElementById("status");
const access = document.getElementById("access");
const accessText = document.getElementById("accessText");
const warn = document.getElementById("warn");
let savedSites = [];

function setStatus(text, isError = false) {
  status.textContent = text;
  status.className = isError ? "err" : "";
}

function refreshButtons() {
  const rows = [...list.children];
  rows.forEach((li, i) => {
    li.querySelector(".up").disabled = i === 0;
    li.querySelector(".down").disabled = i === rows.length - 1;
  });
}

function addRow(value = "") {
  const li = document.createElement("li");
  const input = Object.assign(document.createElement("input"), { type: "text", value, placeholder: "e.g. calendar.google.com" });
  input.setAttribute("aria-label", "Site link");
  input.addEventListener("input", () => input.classList.remove("bad"));
  const mk = (cls, text, label, fn) => {
    const b = Object.assign(document.createElement("button"), { className: "icon " + cls, textContent: text, title: label });
    b.setAttribute("aria-label", label);
    b.addEventListener("click", fn);
    return b;
  };
  const handle = Object.assign(document.createElement("span"), { className: "handle", textContent: "⠿", title: "Drag to reorder" });
  handle.setAttribute("aria-hidden", "true");
  // Only the handle starts a drag, so selecting text in the box still works.
  handle.addEventListener("pointerdown", () => { li.draggable = true; });
  li.addEventListener("dragstart", e => { e.dataTransfer.effectAllowed = "move"; li.classList.add("dragging"); });
  li.addEventListener("dragend", () => { li.draggable = false; li.classList.remove("dragging"); refreshButtons(); });
  li.append(handle, input,
    mk("up", "↑", "Move up", () => { li.previousElementSibling?.before(li); refreshButtons(); }),
    mk("down", "↓", "Move down", () => { li.nextElementSibling?.after(li); refreshButtons(); }),
    mk("remove", "✕", "Remove", () => { li.remove(); refreshButtons(); }));
  list.append(li);
  refreshButtons();
  return input;
}

function render({ sites, everyWindow: ew }) {
  savedSites = sites;
  list.replaceChildren();
  sites.forEach(s => addRow(s));
  everyWindow.checked = ew;
  document.getElementById("empty").hidden = sites.length > 0;
  refreshAccess();
}

const hostOf = s => new URL(s).hostname.replace(/^www\./, "");

// Show which saved sites the extension can't see yet, and offer to fix it.
async function refreshAccess() {
  const missing = [];
  for (const s of savedSites) if (!(await hasAccess(s))) missing.push(s);
  access.classList.toggle("show", missing.length > 0);
  if (missing.length) {
    accessText.textContent = `Chrome needs your OK before this extension can see tabs on ${missing.map(hostOf).join(", ")}. ` +
      "Until then those sites won't be re-pinned, because the extension can't tell whether they're already open.";
  }
}

// Must be called straight from a click: Chrome only shows the prompt in response to one.
function requestAccess(sites) {
  return sites.length ? chrome.permissions.request({ origins: originsForSites(sites) }).catch(err => { console.error("Access request failed:", err); return false; }) : Promise.resolve(true);
}

// Give back access to sites that are no longer on the list.
async function dropUnusedAccess(sites) {
  const needed = new Set(originsForSites(sites));
  const { origins = [] } = await chrome.permissions.getAll();
  const unused = origins.filter(o => !needed.has(o));
  if (unused.length) await chrome.permissions.remove({ origins: unused }).catch(err => console.error("Giving back access failed:", err));
}

async function saveSettings(settings, doneText) {
  const allowed = await requestAccess(settings.sites);
  await chrome.storage.sync.set(settings);
  await dropUnusedAccess(settings.sites);
  render(settings);
  setStatus(allowed ? doneText : "Saved, but without access some sites won't be re-pinned. Use Allow access above to fix that.", !allowed);
  await checkRedirects(settings.sites);
}

const short = u => u.replace(/^https?:\/\//, "").replace(/\/$/, "");

// Where a site really lands: null if it stays on the site (or can't be reached),
// the final URL if we can see it, or "elsewhere" if it redirects to a site we have no access to.
async function landing(site) {
  const opts = { credentials: "include", signal: AbortSignal.timeout(5000) };
  try {
    const r = await fetch(site, opts);
    return tabMatchesSite(r.url, site) ? null : r.url;
  } catch {
    try {
      const r = await fetch(site, { ...opts, redirect: "manual" });
      return r.type === "opaqueredirect" ? "elsewhere" : null;
    } catch { return null; }
  }
}

// A site that redirects never matches its saved address, so after a Chrome restart the extension
// can't recognize its tab and opens another. Point that out and offer the address it lands on.
async function checkRedirects(sites) {
  warn.replaceChildren();
  const results = await Promise.all(sites.map(async s => [s, (await hasAccess(s)) ? await landing(s) : null]));
  for (const [site, to] of results) {
    if (!to) continue;
    const li = document.createElement("li");
    if (to === "elsewhere") {
      li.textContent = `${short(site)} sends you to a different site. Open it in a tab and enter the address you end up on, so the extension can recognize the tab after Chrome restarts.`;
    } else {
      const u = new URL(to);
      const better = u.hostname === new URL(site).hostname ? u.origin + u.pathname : u.origin + "/";
      const use = Object.assign(document.createElement("button"), { textContent: `Use ${short(better)}` });
      use.addEventListener("click", () => {
        const input = [...list.querySelectorAll("input[type=text]")].find(i => i.value === site);
        if (input) input.value = better;
        document.getElementById("save").click();
      });
      li.append(`${short(site)} sends you to ${short(better)}, so the extension may not recognize its tab after Chrome restarts.`, use);
    }
    warn.append(li);
  }
}

document.getElementById("grant").addEventListener("click", async () => {
  const allowed = await requestAccess(savedSites);
  await refreshAccess();
  if (!allowed) setStatus("Access wasn't allowed, so those sites won't be re-pinned.", true);
  else setStatus("Access allowed.");
});

chrome.permissions.onAdded.addListener(refreshAccess);
chrome.permissions.onRemoved.addListener(refreshAccess);

// Move the dragged row to wherever the pointer is over the list.
list.addEventListener("dragover", e => {
  const dragging = list.querySelector("li.dragging");
  if (!dragging) return;
  e.preventDefault();
  const next = [...list.children].find(li => li !== dragging && e.clientY < li.getBoundingClientRect().top + li.offsetHeight / 2);
  if (next) { if (next !== dragging.nextElementSibling) next.before(dragging); }
  else if (list.lastElementChild !== dragging) list.append(dragging);
});
list.addEventListener("drop", e => e.preventDefault());
document.addEventListener("pointerup", () => list.querySelectorAll("li[draggable=true]:not(.dragging)").forEach(li => (li.draggable = false)));

document.getElementById("add").addEventListener("click", () => addRow().focus());

document.getElementById("save").addEventListener("click", async () => {
  const sites = [];
  let bad = 0;
  for (const input of list.querySelectorAll("input[type=text]")) {
    if (!input.value.trim()) continue;
    const url = normalizeUrl(input.value);
    input.classList.toggle("bad", !url);
    if (url) { sites.push(url); input.value = url; } else bad++;
  }
  if (bad) return setStatus(`${bad} link${bad > 1 ? "s don't" : " doesn't"} look right. Fix the red box${bad > 1 ? "es" : ""} and save again.`, true);
  await saveSettings({ sites, everyWindow: everyWindow.checked }, "Saved.");
});

getSettings().then(settings => {
  render(settings);
  // First visit: start with an empty box ready to type in.
  if (!settings.sites.length) addRow().focus();
});
