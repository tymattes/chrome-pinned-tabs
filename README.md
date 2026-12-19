# Keep My Pinned Tabs

A Chrome extension that keeps a list of sites pinned, so they come back even after you close the window that had them.

## How it works
- When Chrome starts, or a window opens or closes, the extension checks your open windows. If any site on your list isn't pinned anywhere, it pins the missing ones in the window you're using.
- It waits a moment after Chrome starts so session restore can bring tabs back first, which avoids duplicates.
- Incognito windows and popup windows are ignored.
- Sites you haven't allowed access to are skipped. Without access the extension can't see whether they're already pinned, so it leaves them alone rather than risk duplicates.
- Closing a single pinned tab doesn't bring it back right away. It returns the next time a window opens or closes.

## Settings
Click the toolbar icon, or go to `chrome://extensions` → **Details** → **Extension options**.

- **Sites:** add, remove and reorder them (drag the ⠿ handle, or use the arrow buttons). Type a full link or just a domain like `linkedin.com`. The first site is pinned in the left-most position.
- **Matching:** a tab counts if it's on the same site (`www.` optional) and under the same path. For example, `facebook.com/messages/` matches your Messenger chats but not your Facebook feed.
- **Pin these in every window:** off by default, which keeps one set pinned in whichever window you're using. Turn it on to give every new window its own set, including windows made by dragging a tab out.
- **Reset to defaults:** restores Gmail, Messenger, Google Calendar and LinkedIn.
- **Site access:** when you save, Chrome asks you to let the extension see tabs on the sites in your list. That's how it tells whether a site is already pinned. Sites you don't allow aren't re-pinned, and the settings page shows an **Allow access** button for them. The settings page opens on first install so you can allow the default sites. For a site at an IP address, like `http://10.0.0.5:7575/`, access covers every port on that address.

The settings page uses the [Dracula](https://draculatheme.com) colors, and the icon matches (Dracula purple `#bd93f9` with a `#282a36` pin).

Settings are saved with `chrome.storage.sync`, so they follow you to any computer where you're signed in to Chrome.

## Files
| File | What it does |
| --- | --- |
| `manifest.json` | Extension name, version, permissions (`storage`, plus optional per-site host access) |
| `background.js` | Watches windows and re-pins missing sites |
| `shared.js` | Default sites, settings loading, link cleanup and matching |
| `options.html`, `options.js` | The settings page |
| `icons/` | Toolbar and store icons (16, 32, 48, 128 px), Dracula purple |
| `STORE_LISTING.md` | Text to paste into the Chrome Web Store form |

## Try it locally
1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder.
3. After changing code, click the reload icon on the extension's card.

## Build the Web Store zip
```sh
mkdir -p dist && rm -f dist/keep-my-pinned-tabs.zip && \
zip -qrX dist/keep-my-pinned-tabs.zip manifest.json background.js shared.js options.html options.js icons -x '.*'
```
`dist/` is git-ignored.

## Publish
1. In the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole), click **New item** and upload the zip.
2. Fill in the **Store listing**, **Privacy practices** and **Distribution** tabs using `STORE_LISTING.md`, add a screenshot, and submit for review.

**Releasing an update:** raise `version` in `manifest.json` (the store rejects a zip with the same version), rebuild the zip, then on the item's **Package** page click **Upload new package** and submit. If you add a permission, add its justification to `STORE_LISTING.md` and to the Privacy practices tab.

**Why there's no `tabs` permission:** version 1.0.x requested `tabs` to read tab URLs, and the store's automated review rejected it twice as "requesting but not using" (violation "Purple Potassium"), even after switching to `chrome.tabs.query`. Version 1.1.0 instead asks for optional host access to just the sites on the user's list, which also makes Chrome include those tabs' URLs. Don't add `tabs` back.
