# YaduSetu Admin

Web admin panel for the YaduSetu app (React + Vite). Editors write and review content, publish it to the app, handle reports and change app settings. Data and sign-in come from the same Firebase project the app uses.

## Live

https://iampritam0.github.io/yadusetu-admin/

## Pages

| Group | Page | What it does |
|---|---|---|
| Overview | Dashboard | Work waiting: review, reports, discovery, gaushalas due, today's broadcast |
| Content | App items | Every item the app has, per section: open any item (battle, soldier, place, festival, gaushala, seva, person, article…) with all its fields filled in, copy it as a new item, add a new item of any type, remove from the app and restore |
| | Sections & categories | Rename, reorder, add or remove a section's categories (name, icon), and the History timeline |
| | All content | Search, filters, bulk send-to-review / approve & publish, publish a module |
| | Editor | Bilingual fields, publish checklist, media picker, phone preview, autosave in the browser, duplicate warnings |
| | Population figures | Official / estimate figures with year and source; Recalculate app users (shown only at 50+) |
| | Gaushala verification | 12-month re-check list from the app catalog; verification goes through review |
| Workflow | Review queue | Changes against the published version, checklist, Approve & publish or Return with a note |
| | Discovery queue | Items found by the scheduled job, with duplicate hints |
| | Reports | Removal requests (Hide now), corrections, suggestions, feedback |
| Library | Media | Images with credit and licence; illustrations are labelled in the app |
| App | Home screen | Banner (text or poster, tribute style), festival hero, featured item, poll / quiz, thought of the day (live in the app within ~5 minutes) |
| | Special days | Yearly calendar (Shaurya Diwas, Kargil Vijay Diwas, festivals by tithi): Home banner and poster on the day, optional push on the day |
| | Push notifications | One broadcast a day, optional image; in-app inbox at once, phone push via the hourly sender |
| | App users | Add a number with a name, block (with a reason) / unblock, remove an account; masked list of signed-in users |
| | App config | Maintenance, update prompts, ads on/off, sponsor video, section order, shown sections and Home shortcuts, official links |
| | Branding | Logo, app name, splash and Home artwork, theme colours (with a readability check); the panel shows the same logo |
| | Texts | Every app text (544, English and Hindi), section names included; placeholders checked |
| | Privacy & terms | Rewrite the privacy policy and terms; mark the reviewed text final |
| | Ads | Ad-free screens and sections, optional AdMob unit ids from this app's account |
| Admin | Roles · Audit log · Settings | Admins and roles, every change logged, panel language (English / हिन्दी) |

The panel and the security rules (`firebase/firestore.rules` in the yadusetu repo) enforce the same rules:
four-eyes approval, one broadcast a day, audited writes, one poll vote per phone.

## Run locally

```bash
cp .env.example .env.local   # fill from Firebase console → Project settings → Web app
npm install
npm run dev                  # http://localhost:5175
```

## App catalog

App items and Sections & categories read the app's own data from `catalog/*` and `catalogFull/*`.
Upload it again whenever the app's bundled data changes (from the yadusetu repo):

```bash
node tools/catalog/build.mjs --upload
```

Bundled photos appear as "Photo inside the app"; the app keeps its own photo unless an editor
replaces it with an https image.

## Test locally without Firebase (₹0)

Start the emulators and seed test data from the yadusetu repo (see its `docs/firebase/SETUP.md`), then:

```bash
npm run dev:emulator         # http://localhost:5175, one-click test sign-ins (super / reviewer / editor)
```

## Deploy (GitHub Pages)

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the panel and publishes `dist/` to the `gh-pages` branch.

1. Settings → Secrets and variables → Actions: add `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
2. After the first run: Settings → Pages → Deploy from a branch → `gh-pages` / root.
3. Firebase console → Authentication → Settings → Authorized domains: add `iampritam0.github.io`.

Firestore rules, the Super Admin bootstrap script and the scheduled discovery job live in the main `yadusetu` repo (`firebase/`, `tools/`, `docs/firebase/SETUP.md`).

The logo is the app's own brand mark (`app/src/assets/brand/krishna_round.png` in the app repo); replace `public/logo.png` and `src/assets/logo.png` together if it changes.
