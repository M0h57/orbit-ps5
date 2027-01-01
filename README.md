# Orbit · PS5 game library

[Open Orbit](https://m0h57.github.io/orbit-ps5/) · [Check the latest sync](https://github.com/M0h57/orbit-ps5/actions/workflows/catalog.yml)

Orbit is an independent, mobile-friendly index of public metadata from [Pippo’s catalog](https://github.com/Pippo26442999/.exFAT). The interface and artwork for the header are original. Game cover images load from the upstream host. Orbit does not mirror game files, download URLs, passwords or the original site code.

## Access

The published app and catalog are encrypted before deployment. The unlock screen runs locally. **Remember this browser** stores a non-exportable key in IndexedDB on this browser profile. Use it only on a trusted device. **Lock** forgets this key and locks other open tabs for this site on the same browser. Clearing site data also removes saved games and settings.

The source repository and earlier commits remain public. The original data source is independently accessible. A static password lock cannot verify who is using the browser or limit offline guesses. Use a long, unique passphrase. Treat all content served under the same GitHub Pages origin as trusted when enabling browser storage.

The build uses a public key to seal each new version without a repository password or Actions secret. The private key in the envelope is wrapped locally. To rotate it, run the following in Bash on a trusted computer in the repository root, then commit only the updated envelope. This invalidates remembered keys on the next deployment. Old copies cannot be revoked.

```bash
read -rs -p "New Orbit passphrase " orbit_secret
printf '%s' "$orbit_secret" | node rotate.cjs
unset orbit_secret
```

## Using Orbit

- **Sleeve** is the default layout. Choose **Classic** in the header for the original night landscape. Switch back with **Sleeve**. The design and grid/list preference stay in this browser.
- Each page holds 25 games. Use the page selector above the games or the numbers below them. The URL keeps your current page, search and filters in its fragment. You can bookmark a filtered page or use Back and Forward. Saved games remain local to your browser.
- Search titles, tags or PPSA IDs. Press / to focus the search box.
- Filter by region, firmware tag, edition or size. Firmware filters match a listed tag and do not guarantee compatibility.
- Tap a heart to save on this browser. Shuffle picks from the filtered games.
- Open Updates to see additions and changes since the first snapshot. Times show when Orbit first detected each change. The initial snapshot does not mark existing listings as new.
- Open a listing and choose a host under the desired release type. Orbit reads the original protected links into browser memory during the live check. Each opens in a separate tab with Pippo’s access controls intact. If the live source is unavailable, use **Retry links** in the listing.

## Automatic updates

The [workflow](.github/workflows/catalog.yml) checks the source at minutes 13 and 43 of every hour. It writes only change fingerprints, timestamps and event labels to `site/catalog.json`, commits that file on main and publishes the site with GitHub Pages. No personal access token or server is required. UI changes stay independent of the upstream code.

When Pippo adds a game or changes a link in the source catalog, Orbit detects that record on the next successful check. New host names are detected automatically when they follow the current field naming pattern and use the original protected link formats. A different schema or destination needs a parser update. Links added only to other pages are outside this feed.

The browser starts with the published snapshot and checks the source on load and every ten minutes while visible. Tap the sync icon to check immediately. A failed live check leaves the last loaded catalog available. An upstream rename may appear as a new listing because some different titles share a PPSA ID.

GitHub may delay scheduled checks or disable schedules after 60 days without repository activity. To refresh or republish, open Actions, choose **Sync catalog and publish Orbit**, then **Run workflow** on main. Under Settings → Pages, keep Source set to GitHub Actions.

The job rejects malformed or empty data and stops if more than a quarter of the catalog disappears. Only select the large-removal override for a manual run after confirming the change upstream. If the source changes format, update `site/catalog.js` and run the tests before deploying.

## Local development

Use Node.js 22 or newer. No package installation is needed.

```sh
node --test test.cjs
node sync.cjs
python3 -m http.server 8000 --directory dist
```

Open [localhost](http://localhost:8000). The sync command writes a local snapshot and does not push anything.
