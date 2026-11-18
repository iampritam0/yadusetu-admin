# YaduSetu Admin

Web admin panel for the YaduSetu app (React + Vite). Editors write and review content, publish it to the app, handle reports and change app settings. Data and sign-in come from the same Firebase project the app uses.

## Live

https://iampritam0.github.io/yadusetu-admin/

## Pages

| Group | Page | What it does |
|---|---|---|
| Overview | Dashboard | Work waiting: review, reports, discovery, gaushalas due, today's broadcast |
| Content | All content | Search, filters, bulk send-to-review / approve & publish, publish a module |
| | Editor | Bilingual fields, publish checklist, media picker, phone preview, autosave in the browser, duplicate warnings |
| | Population figures | Official / estimate figures with year and source; Recalculate app users (shown only at 50+) |
| | Gaushala verification | 12-month re-check list from the app catalog; verification goes through review |
| Workflow | Review queue | Changes against the published version, checklist, Approve & publish or Return with a note |
| | Discovery queue | Items found by the scheduled job, with duplicate hints |
| | Reports | Removal requests (Hide now), corrections, suggestions, feedback |
| Library | Media | Images with credit and licence; illustrations are labelled in the app |
| App | Home screen | Banner, festival hero, featured item, poll / quiz, thought of the day (live in the app within ~5 minutes) |
| | Push notifications | One broadcast a day; in-app inbox at once, phone push via the hourly sender |
| | App users | Masked list of signed-in users (once phone sign-in is live) |
| | App config | Maintenance, update prompts, ads, sponsor video, hide sections, official links |
| Admin | Roles · Audit log · Settings | Admins and roles, every change logged, panel language (English / हिन्दी) |

The panel and the security rules (`firebase/firestore.rules` in the yadusetu repo) enforce the same rules:
four-eyes approval, one broadcast a day, audited writes, one poll vote per phone.

## Run locally

```bash
cp .env.example .env.local   # fill from Firebase console → Project settings → Web app
npm install
npm run dev                  # http://localhost:5175
```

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
