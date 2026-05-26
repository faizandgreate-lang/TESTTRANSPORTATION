# Google Sheets sync — setup checklist

Follow these steps if **Sync Live Sheets** fails or shows 0 drivers.

## 1. Share the spreadsheet (most common mistake)

1. Open your Google Sheet.
2. Click **Share** (top right).
3. Under **General access**, choose **Anyone with the link** → **Viewer**.
4. Click **Done**.

If the sheet is "Restricted", the app receives an HTML login page instead of CSV and sync fails.

## 2. Match sheet ID and tab IDs in `config.js`

```javascript
SHEET_ID: 'YOUR_SPREADSHEET_ID',      // from the URL: /d/THIS_PART/edit
DRIVER_TAB_GID: '0',                  // Drive Schedule tab
TRIP_TAB_GID: '495910966',            // Trip Schedule tab
```

**Find tab `gid`:** open each tab, look at the URL `#gid=123456789` — paste that number into `config.js`.

## 3. Drive Schedule tab — column layout (row 1 = headers)

Your tab uses this format (you can add/remove **rows**, keep the same **columns**):

`Driver` · `Start Time` · `End Time Time` · `Iqama` · `Vehicle` · `Day off` · `Replacement` · `Nationality` · `Date of Joining` · `Estimated Fuel Consumption` · `Actual Fuel Consumption` · `Driver Contact Info` · `Liscence Number` · `License Expiry` · `Vacation Plan` · `Vacation days` · `Last Service Date` · `Next Service Due`

| Column | Shown in app |
|--------|----------------|
| **Driver** | Name (required) |
| **Day off** | Weekday name (e.g. `MONDAY`, `FRIDAY`) |
| **Replacement** | Driver who covers on that day off (e.g. `AFTAB`, `MAHMOUD`, `MOSTAFA`, or `NO ONE`) |

On a driver's **day off**, their trips move to the **replacement** driver's schedule for that day. Example: `AFSAR` off `MONDAY` with replacement `AFTAB` → on Mondays, AFTAB sees AFSAR's trips marked **Covering: AFSAR**.

| Driver | Day off | Replacement |
|--------|---------|-------------|
| AFSAR | MONDAY | AFTAB |
| PAWAN / FARUKH | FRIDAY | MAHMOUD |
| JUMA / FAISAL / IBRAHIM / FAWAZ / ABDUL RASSAK | various | AFTAB |
| KAMIL / KHAN/RAHEEM | SUN / SAT | MOSTAFA |
| ISMAIL | FRIDAY | NO ONE |

| **Start Time** / **End Time Time** | Shift times |
| **Iqama**, **Vehicle** | Profile + sidebar |
| **Nationality**, **Date of Joining** | Details grid |
| **Estimated / Actual Fuel Consumption** | Details grid |
| **Driver Contact Info** | Details + **login ID** (add phone numbers here) |
| **License**, **Vacation**, **Service** columns | Details grid |

> **Start Point / End Point** are optional (older sheets). The app no longer requires them to sync.

Example:

| Driver | Iqama | Vehicle | Day off | Vacation Plan | Vacation days |
|--------|-------|---------|---------|---------------|---------------|
| ISMAIL | 2304402874 | 1244 | FRIDAY | Dec-25 | 32.74 |

## 4. Run with Vite (not plain Python server)

Browsers often block direct Google requests. Use:

```bash
cd Transportation-main
npm install
npm run dev
```

Open **http://localhost:8080/index.html** and click **Sync Live Sheets**.

You should see a success toast with the driver count (e.g. 14 drivers).

## 5. Driver login after sync

After a successful sync, accounts are saved in the browser:

| Field | Rule |
|-------|------|
| **Login ID** | `name` + `contact digits` (lowercase, no spaces) — e.g. `khanraheem0501234567` |
| **Password** | Reverse of `contact + loginId` — e.g. contact `0501234567` + id → reverse the full string |

**Admin:** `admin` / `carepro2026` (change in `config.js`).

## 6. Clear old cached logins

If you changed the password rules, clear stale data once:

1. Open browser DevTools → **Application** → **Local Storage**.
2. Delete keys `carepro_accounts` and optionally `carepro_schedule_data`.
3. Reload and sync again.

## 7. Trip Schedule tab

Row format (you can add/remove **rows**, same columns):

`Time` → `(Client | Location | Shift)` × up to 8 clients → `NOTE` → `Driver` → `Stop Location`

- Clients are read **left to right** (stop 1 → stop 2 → stop 3).
- **Driver** = second-to-last column. **Stop Location** = last column.

### Location column — live distance (recommended)

The app uses **free OpenStreetMap** services:

1. **Nominatim** — turns place name → coordinates  
2. **OSRM** — driving distance + time between stops (refreshes; cached ~10 minutes)

| Stop | What to put in **Location** | Result |
|------|-----------------------------|--------|
| **1st** client | Address or area | `Shangri-La, North Obhur, Jeddah` |
| **2nd+** client | Address or area (same) | Live **km · min** on the **arrow** from previous client |
| **Or** coordinates | `21.4858, 39.1925` | Skips geocoding (fastest) |

If **Location** is empty, the app **does not guess** from the client name (that caused wrong km). Arrows show **“Add address in Location”** until you fill addresses.

**Stop Location** (last column on each trip row) is shown on **every** time slot in the app. Fill it with depot/garage/end address; live route from last client → stop is calculated when both have real addresses.

**Do not type** `12 km · 18 min` unless OSRM fails (then it is used as fallback).

After fixing addresses, click **Refresh distances** and clear cache (button does both).

**Example row (3:00 PM ISMAIL):**

| Client | Location | Shift |
|--------|----------|-------|
| SHANGRILA | Shangri-La Hotel, Jeddah | SEND / BRING |
| TWINA MOHAMMADIA | Twina Mohammadia, Jeddah | SEND |
| TWINA YATCH CLUB | Twina Yacht Club, Obhur | SEND |

After sync, open the driver → arrows show **Calculating…** then **X km · Y min** with a green **live** tag.

Click **Refresh distances** to bypass cache and recalculate.

**FREE** rows: leave Location empty.

### Limits (free OSRM / Nominatim)

- Public servers are for **light use** (not thousands of requests per hour).
- Geocoding is **~1 request per second** (app queues automatically).
- Routes cache **10 minutes** (`config.js` → `ROUTING.cacheMinutes`).
- For heavy commercial use later: self-host OSRM or use Mapbox / Google Distance Matrix.

### Run the app

Use `npm run dev` so `/api/nominatim` and `/api/osrm` proxies work in development. Production build calls OSRM/Nominatim directly (browser).

## Quick test

```bash
npm run dev
```

1. Open http://localhost:8080/login.html — wait for sheet load.
2. Open http://localhost:8080/index.html — **Sync Live Sheets**.
3. Pick a driver with **Driver Contact Info** filled in.
4. Log in with the ID/password rules above.

## Still failing?

Check the red toast message:

- **"response is not CSV"** → sheet not public (step 1).
- **"No drivers parsed"** → wrong tab gid or row 1 must start with **Driver** + **Iqama** or **Vehicle**.
- **Network error** → use `npm run dev`, not `file://` or blocked port.
