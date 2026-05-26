# Care-Pro Transportation Portal

Driver schedules synced from Google Sheets, with login, maintenance requests, admin replies, and English/Arabic UI.

## Pages

| Page | URL | Who |
|------|-----|-----|
| Login | `login.html` | Drivers & admin |
| Driver portal | `driver.html` | Drivers (requests, schedule, details) |
| Admin dashboard | `admin.html` | Admin (all requests, conversations) |
| Schedule hub | `index.html` | Public / staff schedule viewer |

## Default logins

- **Admin:** Login ID `admin` — Password `carepro2026`
- **Drivers:** After sheet sync (see **[SHEETS_SYNC_GUIDE.md](SHEETS_SYNC_GUIDE.md)**):
  - **Login ID** = driver name + contact number from sheet (digits only, lowercase) — e.g. `khanraheem0501234567`
  - **Password** = reverse of `contactNumber + loginId`

Accounts refresh on every sync (hub, login, driver, admin pages).

## Gmail sign-in

1. Open [Google Cloud Console](https://console.cloud.google.com)
2. Create OAuth 2.0 **Web** client ID
3. Add your site URL under **Authorized JavaScript origins**
4. Paste the Client ID in `config.js` → `GOOGLE_CLIENT_ID`

Without a Client ID, drivers can use **Sign in with Gmail** and pick their name from the driver list.

To link Gmail to a driver, store emails in local storage key `carepro_accounts` (field `email` per driver) or extend the sheet workflow later.

## Google Sheets sync

Full checklist: **[SHEETS_SYNC_GUIDE.md](SHEETS_SYNC_GUIDE.md)** (sharing, headers, contact column, troubleshooting).

Quick start:

```bash
npm run dev
```

Open `http://localhost:8080/index.html` → **Sync Live Sheets**. Sheet must be **Anyone with the link can view**.

## Live route distance (free)

Trip **Location** columns use **Nominatim + OSRM** (OpenStreetMap) for live driving km/min between clients. See **[SHEETS_SYNC_GUIDE.md](SHEETS_SYNC_GUIDE.md)** — put addresses in Location, not manual km/min.

## Language

Use **EN / عربي** on any page. Arabic flips the whole layout (RTL) and refreshes dynamic text (driver list, schedule, toasts) like a browser translation toggle.

## Run locally

**With Firebase (recommended):**

```bash
cd Transportation-main
npm install
npm run dev
```

Open `http://localhost:8080/login.html`

**Without npm** (schedule hub only — driver/admin cloud sync needs Vite):

```bash
python3 -m http.server 8080
```

> Without Firebase: data stays in one browser only. With Firebase: see **[FIREBASE_SETUP.md](FIREBASE_SETUP.md)** for cloud sync and mobile push.

### Fix `ERR_CONNECTION_REFUSED`

Nothing is listening on port 8080. Run:

```bash
cd Transportation-main
python3 -m http.server 8080
```

Keep the terminal open, then open `http://localhost:8080/login.html`.
