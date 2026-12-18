import { getSettings, tabMatchesSite } from "./shared.js";

const urlOf = t => t.pendingUrl || t.url || "";
const hasSite = (tabs, site) => tabs.some(t => t.pinned && tabMatchesSite(urlOf(t), site));

async function addMissing(win, tabs, sites) {
  let index = 0;
  for (const site of sites) {
    if (!hasSite(tabs, site)) {
      await chrome.tabs.create({ windowId: win.id, url: site, pinned: true, active: false, index });
    }
    index++;
  }
}

async function ensurePinned() {
  const { sites, everyWindow } = await getSettings();
  if (!sites.length) return;
  const wins = (await chrome.windows.getAll({ windowTypes: ["normal"] }))
    .filter(w => !w.incognito);
  if (!wins.length) return;

  // Reading each pinned tab's URL is what the "tabs" permission is for.
  const pinnedTabs = (await chrome.tabs.query({ pinned: true, windowType: "normal" }))
    .filter(t => !t.incognito);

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

// Debounce so session restore has time to bring tabs back before we check.
let timer;
function schedule(delay = 1500) {
  clearTimeout(timer);
  timer = setTimeout(() => ensurePinned().catch(console.error), delay);
}

chrome.runtime.onStartup.addListener(() => schedule(3000));
chrome.runtime.onInstalled.addListener(() => schedule(500));
chrome.windows.onCreated.addListener(() => schedule());
chrome.windows.onRemoved.addListener(() => schedule());
chrome.storage.onChanged.addListener((_, area) => { if (area === "sync") schedule(300); });
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
