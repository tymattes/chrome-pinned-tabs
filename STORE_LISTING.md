# Chrome Web Store listing

Upload: `dist/keep-my-pinned-tabs.zip`

## Store listing tab

**Name:** Keep My Pinned Tabs

**Summary (132 chars max):**
Choose the sites you always want pinned, and they come back even after you close the window that had them.

**Description:**
Pinned tabs disappear when you close the window that holds them. Keep My Pinned Tabs fixes that.

Pick the sites you always want pinned. Whenever none of your open windows has one of them pinned, the extension re-pins it in the window you're using. You can also have every new window get its own set.

• Add, remove and reorder sites from the settings page (click the toolbar icon)
• Starts with Gmail, Messenger, Google Calendar and LinkedIn; change them to anything you like
• Your list syncs across computers where you're signed in to Chrome
• Never duplicates tabs you already have pinned, and doesn't touch incognito windows
• Asks for access only to the sites on your list, so it can see whether each one is already pinned. Chrome shows the prompt when you save

No accounts and no data collection. Your site list is saved in your own Chrome settings.

**Category:** Productivity (Workflow & Planning)
**Language:** English

**Graphics:**
- Store icon (128x128): `icons/icon128.png`
- Screenshot (1280x800 or 640x400, at least one): take one of the settings page (click the toolbar icon), and optionally one of a window with the pinned tabs

## Privacy practices tab

**Single purpose:**
Keeps a user-chosen list of websites open as pinned tabs.

**Host permission justification (optional host permissions, `*://*/*`):**
Nothing is granted at install. When the user saves a site in the settings page, the extension asks Chrome for access to that one site only (for example `*://linkedin.com/*` and `*://www.linkedin.com/*`). That access lets it read the URL of the user's pinned tabs on that site, so it can tell whether the site is already pinned and re-open only the missing ones without duplicating tabs. Access to sites removed from the list is given back. The extension never injects scripts or reads page content. URLs are compared locally and are never stored or sent anywhere.

**Permission justification, `storage`:**
Saves the user's list of sites and their "pin in every window" choice in Chrome's own synced settings. Nothing is sent to any server.

**Remote code:** No, I am not using remote code.

**Data usage:** Check none of the data types. Then certify:
- I do not sell or transfer user data to third parties
- I do not use or transfer user data for purposes unrelated to the item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL:** Not required when no user data is collected.

## Distribution tab
**Visibility:** Unlisted (only people with the link can find it)
