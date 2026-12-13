# Homebase

Your own start page that installs as an app on a Chromebook. Searches and sites
open in normal Chrome tabs.

## What's in this folder

| File | What it does |
|---|---|
| `index.html` | The page itself |
| `style.css` | Colors and layout |
| `app.js` | Search, speed dial, recent list, settings |
| `manifest.webmanifest` | Tells Chrome it's an installable app (name, icon, colors) |
| `sw.js` | Lets the app open even with no internet |
| `icons/` | The app icon |

Upload **everything in this folder** (keep the `icons` folder) to your site.

## Put it on your domain

Any static host works, as long as it uses **https** (Chrome only installs apps from https sites).

**GitHub Pages (free):**
1. Make a GitHub account and a new public repository.
2. Click **Add file → Upload files** and drag in everything from this folder.
3. Go to **Settings → Pages**, set Source to the `main` branch, and save.
4. Your app is at `https://<username>.github.io/<repo>/`.
5. To use your own domain: in **Settings → Pages → Custom domain**, type your domain,
   then add the DNS record GitHub shows you at your domain registrar. Tick **Enforce HTTPS**.

**Netlify (free, also easy):** sign up at netlify.com, drag this folder onto the
"Deploy" area, then add your domain under **Domain settings**.

## Install it on the Chromebook

1. Open your site in Chrome.
2. Click the **Install app** button at the top of the page, or the install icon at the
   right end of the address bar, or **⋮ menu → Cast, save and share → Install page as app**.
3. It now has its own icon in the launcher. Right-click it on the shelf → **Pin** to keep it there.

If there's no install option, the school may have turned off app installs. It still works
as a normal page, and you can set it as your homepage or bookmark it.

## Customize

- **⚙ Settings**: app name, your name for the greeting, dark/light theme, accent color.
- **+ Add site**: pin sites to the speed dial. Hover a tile and click ✎ to edit or delete it.
- Press **/** anywhere to jump to the search box.
- Your sites and settings are saved on that device only.

To change the name or icon shown in the launcher, edit `manifest.webmanifest` and the files in `icons/`.

## Updating the app

After changing any file, open `sw.js` and bump `VERSION` (for example `homebase-v2`),
then upload again. Installed copies update the next time they're opened twice.
