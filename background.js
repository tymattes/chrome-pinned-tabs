import { getSettings, hasAccess, tabMatchesSite } from "./shared.js";

const urlOf = t => t.pendingUrl || t.url || "";

// Tabs this extension opened, by tab ID → site. A site that redirects (gmail.com → mail.google.com)
// never matches its saved URL, so without this it would be re-opened on every window change.
// Kept in session storage: it survives the service worker stopping, and tab IDs don't outlive Chrome anyway.
let opened = {};
const hasSite = (tabs, site) => tabs.some(t => t.pinned && (opened[t.id] === site || tabMatchesSite(urlOf(t), site)));

async function addMissing(win, tabs, sites) {
  let index = 0;
  for (const site of sites) {
    if (!hasSite(tabs, site)) {
      const tab = await chrome.tabs.create({ windowId: win.id, url: site, pinned: true, active: false, index });
      opened[tab.id] = site;
    }
    index++;
  }
}

async function ensurePinned() {
  const settings = await getSettings();
  // Without access to a site we can't see whether it's already pinned, so leave it alone rather than duplicate it.
  const sites = [];
  for (const s of settings.sites) if (await hasAccess(s)) sites.push(s);
  if (!sites.length) return;
  const { everyWindow } = settings;
  const wins = (await chrome.windows.getAll({ windowTypes: ["normal"] }))
    .filter(w => !w.incognito);
  if (!wins.length) return;

  // Chrome includes url/pendingUrl only for tabs on sites the user gave us access to.
  const pinnedTabs = (await chrome.tabs.query({ pinned: true, windowType: "normal" }))
    .filter(t => !t.incognito);

  // Forget tabs that were closed or unpinned.
  const { opened: saved = {} } = await chrome.storage.session.get("opened");
  const live = new Set(pinnedTabs.map(t => String(t.id)));
  opened = Object.fromEntries(Object.entries(saved).filter(([id]) => live.has(id)));
  try { await run(everyWindow, wins, pinnedTabs, sites); }
  finally { await chrome.storage.session.set({ opened }); }
}

async function run(everyWindow, wins, pinnedTabs, sites) {
  if (everyWindow) {
    for (const w of wins) await addMissing(w, pinnedTabs.filter(t => t.windowId === w.id), sites);
    return;
  }
  if (sites.every(s => hasSite(pinnedTabs, s))) return;
  let target;
  try { target = await chrome.windows.getLastFocused({ windowTypes: ["normal"] }); } catch {}
  if (!target || target.incognito) target = wins[wins.length - 1];
  await addMissing(target, pinnedTabs, sites);
}

// Debounce so session restore has time to bring tabs back before we check,
// and never run two checks at once (they could both open the same site).
let timer, running = Promise.resolve();
function schedule(delay = 1500) {
  clearTimeout(timer);
  timer = setTimeout(() => { running = running.then(ensurePinned).catch(onError); }, delay);
}

// Chrome locks the tab strip while the user drags a tab, and dragging one out into a new window
// is itself what triggers a check. Try again until they let go.
function onError(err) {
  if (/tabs cannot be edited right now/i.test(err?.message)) schedule(1000);
  else console.error(err);
}

chrome.runtime.onStartup.addListener(() => schedule(3000));
chrome.runtime.onInstalled.addListener(({ reason }) => {
  // Open settings on first install so the user can allow access to their sites.
  if (reason === "install") chrome.runtime.openOptionsPage();
  schedule(500);
});
chrome.permissions.onAdded.addListener(() => schedule(300));
chrome.windows.onCreated.addListener(() => schedule());
chrome.windows.onRemoved.addListener(() => schedule());
chrome.storage.onChanged.addListener((_, area) => { if (area === "sync") schedule(300); });
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
