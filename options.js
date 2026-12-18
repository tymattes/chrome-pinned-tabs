import { DEFAULT_SETTINGS, getSettings, normalizeUrl } from "./shared.js";

const list = document.getElementById("list");
const everyWindow = document.getElementById("everyWindow");
const status = document.getElementById("status");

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
  li.append(input,
    mk("up", "↑", "Move up", () => { li.previousElementSibling?.before(li); refreshButtons(); }),
    mk("down", "↓", "Move down", () => { li.nextElementSibling?.after(li); refreshButtons(); }),
    mk("remove", "✕", "Remove", () => { li.remove(); refreshButtons(); }));
  list.append(li);
  refreshButtons();
  return input;
}

function render({ sites, everyWindow: ew }) {
  list.replaceChildren();
  sites.forEach(s => addRow(s));
  everyWindow.checked = ew;
}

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
  await chrome.storage.sync.set({ sites, everyWindow: everyWindow.checked });
  render({ sites, everyWindow: everyWindow.checked });
  setStatus("Saved.");
});

document.getElementById("reset").addEventListener("click", async () => {
  await chrome.storage.sync.set(DEFAULT_SETTINGS);
  render(DEFAULT_SETTINGS);
  setStatus("Back to the defaults.");
});

getSettings().then(render);
