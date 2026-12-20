# Keep My Pinned Tabs

A Chrome extension that keeps a list of sites pinned, so they come back even after you close the window that had them.

<img src="icons/icon128.png" alt="Keep My Pinned Tabs icon" width="64">

## How it works
- When Chrome starts, or a window opens or closes, the extension checks your open windows. If a site on your list isn't pinned anywhere, it pins it in the window you're using.
- It waits a moment after Chrome starts so session restore can bring tabs back first, which avoids duplicates.
- Incognito and popup windows are ignored.
- Closing a single pinned tab doesn't bring it back right away. It returns the next time a window opens or closes.

## Settings
Click the toolbar icon, or go to `chrome://extensions` → **Details** → **Extension options**.

- **Sites:** add, remove and reorder them by dragging the ⠿ handle or using the arrow buttons. Type a full link or just a domain like `linkedin.com`. The first site is pinned left-most.
- **Matching:** a tab counts if it's on the same site (`www.` optional) and under the same path. For example, `facebook.com/messages/` matches your Messenger chats but not your Facebook feed. Tabs the extension opened itself always count, even if the site redirected them somewhere else. When you save, settings warns about any site that redirects (like `gmail.com` → `mail.google.com`) and offers the address it lands on, because after a Chrome restart only the address can identify the tab.
- **Pin these in every window:** off by default, which keeps one set pinned in whichever window you're using. Turn it on to give every new window its own set, including windows made by dragging a tab out.
- **Site access:** when you save, Chrome asks you to let the extension see tabs on the sites in your list. That's how it tells whether a site is already pinned. Sites you don't allow are skipped, and the settings page shows an **Allow access** button for them. The list starts empty, and settings opens on first install so you can add your sites. For a site at an IP address, like `http://10.0.0.5:7575/`, access covers every port on that address.

## Privacy
- The only permission granted at install is `storage`. Access to a site is requested only when you add it, and given back when you remove it.
- The extension reads the address of your pinned tabs on those sites, compares it locally, and never reads page content.
- Your site list is saved with `chrome.storage.sync`, so it follows you to other computers where you're signed in to Chrome. Nothing is sent anywhere else, and there's no analytics or remote code.

## Development
| File | What it does |
| --- | --- |
| `manifest.json` | Name, version and permissions (`storage`, plus optional per-site host access) |
| `background.js` | Watches windows and re-pins missing sites |
| `shared.js` | Settings loading, link cleanup, matching and site-access patterns |
| `options.html`, `options.js` | The settings page ([Dracula](https://draculatheme.com) colors) |
| `icons/` | Toolbar and store icons (16, 32, 48, 128 px) |
| `STORE_LISTING.md` | Text for the Chrome Web Store form |

There's no build step or dependencies. To try it:
1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder.
3. After changing code, click the reload icon on the extension's card.

## Publishing
Build the zip (`dist/` is git-ignored):
```sh
mkdir -p dist && rm -f dist/keep-my-pinned-tabs.zip && \
zip -qrX dist/keep-my-pinned-tabs.zip manifest.json background.js shared.js options.html options.js icons -x '.*'
```

- **First release:** in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole), click **New item**, upload the zip, fill in the **Store listing**, **Privacy practices** and **Distribution** tabs from `STORE_LISTING.md`, add a 1280×800 screenshot, and submit.
- **Updates:** raise `version` in `manifest.json` (the store rejects a repeated version), rebuild the zip, then click **Upload new package** on the item's **Package** page and submit. If you add a permission, add its justification to `STORE_LISTING.md` and the Privacy practices tab.
- **Why there's no `tabs` permission:** version 1.0.x requested `tabs` to read tab URLs. The store's automated review rejected it twice as "requesting but not using", even after the code switched to `chrome.tabs.query`. Version 1.1.0 asks for optional access to just the sites on the list instead, which also makes Chrome include those tabs' URLs. Don't add `tabs` back.
