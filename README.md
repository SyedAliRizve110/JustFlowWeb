# JustFlowWeb

Modern, multi-tenant HRMS frontend built with **React 18**, **Vite**, **Tailwind CSS**, and **TanStack Query** — installable as a **PWA** on Android and iPhone straight from the browser.

- **Live App:** https://just-flow-pink.vercel.app
- **Backend Repo:** [EmpoAPI](https://github.com/SyedAliRizve110/EmpoAPI)

> **Note:** The backend runs on Render's free tier, so the first request after ~15 minutes of inactivity can take 30–50 seconds to wake up.

---

## What you can do with it

- **Company Onboarding (Multi-Tenant):** Register a brand-new company workspace with 2-step email OTP verification (`/register-company`) and follow a 5-step setup wizard (`/setup`) covering Company Profile, Org Structure, Leave & Holidays (skippable), Roles & Permissions, and adding your first team member.
- **Attendance & Location Tracking:** Clock in/out with optional browser GPS capture (never blocks clocking in if location is denied), IP logging, **"View on Google Maps"** links, and toggleable inline map previews inside session details.
- **Calendar-Aligned Attendance Logs:** Every day renders cleanly in priority order (`Logged / Regularized / Pending / Rejected` → `Approved Leave` → `Holiday` → `Weekend` → `No Record`), hiding days before an employee's joining date and flagging auto-closed sessions.
- **Attendance Regularization:** Employees can submit requests for missed weekdays or auto-closed sessions (local-to-UTC conversion with wrap-around protection); managers and HR review them in **My Team → Attendance Approvals** with self-approval blocked.
- **Leaves & Holidays:** Apply for full or half-day leaves with live working-day calculation (weekends/holidays excluded), date-range guardrails (today through end of year), balance cards, history, and admin leave/holiday management.
- **Company Feed & Media:** Share `General`, `Announcement`, and `Celebration` posts with images/videos, likes, and comments. Moderators (`Post.Moderate`) can pin announcements to the top.
- **Directory, Profiles & RBAC:** Searchable employee directory, onboarding drawer (auto-creates login credentials and routes straight to the employee's profile to finish details), bank/education/work history/document tabs, and a clean 19-permission role matrix.
- **Mobile & PWA Experience:** Installable via Chrome (**Install app**) or Safari (**Add to Home Screen**) with full-screen standalone mode, automatic updates, and a trimmed mobile home screen that puts **Today's Attendance** and the **Feed** front and center.

---

## Screenshots

### Home Feed & Live Attendance
![Home Feed](Docs/screenshots/desktop-home.png)

### Calendar-Aligned Attendance Logs & Google Maps Location
![Attendance Logs & Google Maps](Docs/screenshots/desktop-attendance.png)

### Leave Administration
![Leave Administration](Docs/screenshots/desktop-leave-admin.png)

### Roles & 19-Permission Matrix
![Roles & Permissions Matrix](Docs/screenshots/roles-matrix.png)

### Mobile View (Installable PWA)
<p align="center">
  <img src="Docs/screenshots/mobile-home.jpg" alt="JustFlow Mobile PWA Home" width="320" />
</p>

---

## Project Structure

Feature-based organization so API calls, hooks, and UI stay grouped by domain:

```text
src/
  app/            # Router, navigation config, canonical 19 permission constants
  layouts/        # AppShell (includes /setup guard), Sidebar, TopBar, MobileBottomNav
  shared/
    api/          # Axios clients with single-flight JWT refresh & error normalization
    auth/         # AuthContext, session storage, ownership helpers
    hooks/        # Shared hooks (e.g., live clock timer)
    lib/          # Query keys, enums, date utilities
    ui/           # Reusable primitives (Button, Card, DataTable, FormDrawer, DatePicker, etc.)
  features/
    attendance/   # Calendar logs, regularization modal, GPS/Maps utils, summary cards
    auth/         # Login, forgot/change password
    directory/    # Employee directory & onboarding drawer
    employees/    # Profile tabs (overview, bank, education, work history, documents)
    home/         # Dashboard (attendance widget + feed; secondary cards hidden on mobile)
    leave-admin/  # Leave types, balances, admin request & holiday management
    leaves/       # Employee leave dashboard, apply drawer, upcoming/history tables
    media-feed/   # Feed list, post composer, post cards, comments, pinning
    organization/ # Branches, departments, designations
    rbac/         # Roles, 19-permission matrix drawer, users table
    team/         # Today board, leave & attendance approvals, roster, active employees drawer
    tenant/       # Register company (OTP), 5-step setup wizard, company settings
```

---

## Tech Stack

- **UI:** React 18, Vite 6, Tailwind CSS 3, Lucide Icons, Radix Dialog
- **State & Data:** TanStack Query v5, Axios (with single-flight refresh token retry)
- **Forms & Validation:** React Hook Form, Zod
- **Tables & Dates:** TanStack Table v8, Day.js (plus a custom reusable `DatePicker` component)
- **Routing & PWA:** React Router v7, `vite-plugin-pwa`
- **Hosting:** Vercel (auto-deploys on push)

---

## Running Locally

### Prerequisites
- Node.js 18+
- Running instance of [EmpoAPI](https://github.com/SyedAliRizve110/EmpoAPI) (or leave defaults to hit the hosted Render API)

### Setup
```bash
git clone https://github.com/SyedAliRizve110/JustFlowWeb.git
cd JustFlowWeb
npm install
```

Create a `.env.local` file (see `.env.example`):

```env
VITE_EMPLOYEE_API_URL=http://localhost:5026
VITE_MEDIA_API_URL=http://localhost:5026
```

Start the dev server:

```bash
npm run dev
```

Open `http://localhost:5173`.

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server on port `5173` |
| `npm run build` | Build production bundle + PWA manifest & service worker |
| `npm run preview` | Preview the production build locally |

---

## Environment Variables (Vercel)

Set these under **Vercel → Project → Settings → Environment Variables** (no trailing slash):

- `VITE_EMPLOYEE_API_URL` — e.g. `https://empo-api.onrender.com`
- `VITE_MEDIA_API_URL` — e.g. `https://empo-api.onrender.com`

---

## Notes on PWA & Caching

- Static UI assets are precached by Workbox (`registerType: 'autoUpdate'`), so installed phones pick up new deployments automatically.
- API requests are **never** served from the offline navigation fallback, keeping attendance, leave, and permission data fresh.
