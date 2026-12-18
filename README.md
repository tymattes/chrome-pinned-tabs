# Keep My Pinned Tabs

A Chrome extension that keeps a list of sites pinned, so they come back even after you close the window that had them. Click the toolbar icon to choose the sites.

## Try it locally
1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder.

## Build the Web Store zip
```sh
mkdir -p dist && rm -f dist/keep-my-pinned-tabs.zip && \
zip -qrX dist/keep-my-pinned-tabs.zip manifest.json background.js shared.js options.html options.js icons -x '.*'
```

Listing and privacy text for the store form is in `STORE_LISTING.md`.
