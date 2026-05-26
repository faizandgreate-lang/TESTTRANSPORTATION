# Care-Pro login credentials

> **Change the admin password** in `config.js` before going live.  
> Driver logins are built from the **Driver Contact Info** column in Google Sheets.

## Admin

| Role | Login ID | Password |
|------|----------|----------|
| Administrator | `admin` | `carepro2026` |

---

## Drivers (after Sync Live Sheets)

| Field | Rule |
|-------|------|
| **Login ID** | `driver name` + `contact digits` (lowercase, no spaces/symbols) |
| **Password** | Reverse of `contact digits` + `login ID` |

### Example

| Driver | Contact in sheet | Login ID | Password |
|--------|------------------|----------|----------|
| KHAN/RAHEEM | 0501234567 | `khanraheem0501234567` | reverse(`0501234567khanraheem0501234567`) |

If **Driver Contact Info** is empty, login ID is name only (e.g. `ismail`) and password is the reversed name.

Fill the **Driver Contact Info** column for every driver, then sync and clear old `carepro_accounts` in browser storage if you changed rules.

See **[SHEETS_SYNC_GUIDE.md](SHEETS_SYNC_GUIDE.md)** for setup and troubleshooting.
