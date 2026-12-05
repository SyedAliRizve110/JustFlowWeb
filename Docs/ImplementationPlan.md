# JustFlow × EmpoAPI — Phase-Wise Implementation Plan

**Document Version:** `1.0.0`  
**Product Name:** **JustFlow** (`React 18 + Vite JS`, Aqua Light UI, Desktop & Mobile Responsive)  
**Backend:** `EmpoAPI` (`Empo.EmloyeeService.Api` + `Empo.MediaService.Api`)  
**References:** [api-reference.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Docs/api-reference.md) · [Architecture.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Docs/Architecture.md) · [EdgeCases.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Docs/EdgeCases.md) · [Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md)

---

## 1. Execution Strategy & Parallel Backend Sequencing

**JustFlow** is delivered in **5 structured phases**. Crucially, **Phases 1 and 2 build immediately against the existing live endpoints** of `EmpoAPI` so frontend velocity is never blocked while backend improvements and critical fixes run in parallel. All backend-dependent features (`GET /api/attendence/{id}/today`, `/api/auth/refresh`, `change-password`, enriched `EmployeeModel`, `UserController`, Media author hydration, and YARP Gateway) are deliberately scheduled **after Phase 2 (Phase 3+)**.

```text
JUSTFLOW MASTER ROADMAP (React + Vite JS · Aqua Crisp Light UI)
│
├── Phase 1: Foundation, Aqua UI Kit, Auth & Mobile-First Shell (Live APIs Only)
│   ├── 1.1. Vite + Tailwind Aqua Light Design Tokens & Tooling Setup
│   ├── 1.2. HTTP Client Factory, Error Normalizer, Permissions & Date/File Helpers
│   ├── 1.3. Shared Aqua Primitives (DataTable + Mobile Cards, 100dvh FormDrawer)
│   ├── 1.4. Auth Flow (Login, Session Sync, Single-Flight 401 Handler, Route Guards)
│   └── 1.5. Responsive AppShell (Desktop Sidebar, TopBar, Mobile Bottom Nav)
│
├── Phase 2: Home (Clock In/Out + Today Attendance + Media Feed) & Self-Service
│   ├── 2.1. Attendance Layer, UTC Live Timer & TodayAttendanceWidget
│   ├── 2.2. Company Media Feed (PostComposer, Optimistic Likes, Comments, Fallbacks)
│   ├── 2.3. JustFlow Home Composition (Mobile Priority Stack vs Desktop 2-Col)
│   ├── 2.4. Self-Service Attendance History & Leaves Portal (Apply + Live Calc)
│   └── 2.5. Employee Profile Vault (Overview, Bank 404 Guard, Edu, Work, Docs)
│
│   ══════════ CONCURRENT BACKEND SYNC CHECKPOINT (Post-Phase 2) ══════════
│   [Backend Critical Fixes + EmpoAPI Phase 1/2 APIs land in parallel]
│
├── Phase 3: Post-Phase-2 Backend Sync, Manager Portal & Org Management
│   ├── 3.1. Auth Refresh Queue, Change Password, /today Endpoint & Gateway Switch
│   ├── 3.2. HR Employee Directory, Onboarding & Lifecycle Status Toggle
│   ├── 3.3. Manager Portal (Team Approvals, Balance Sync, Team Roster, Active List)
│   └── 3.4. Organization Structure CRUD (Branches, Departments, Designations)
│
├── Phase 4: HR Leave Administration, Document Verification & RBAC Governance
│   ├── 4.1. Leave Types, Yearly Balance Initialization/Adjustments & Holiday Admin
│   ├── 4.2. HR Document Verification Workflow
│   └── 4.3. Roles, Permission Matrix & User Account Governance
│
└── Phase 5: Automated Testing, Edge-Case Hardening & Release Readiness
    ├── 5.1. Vitest Unit & Hook Test Suite
    ├── 5.2. React Testing Library + MSW Component Integration Suite
    └── 5.3. Playwright Desktop & Mobile (390x844) E2E Suite & Build Audit
```

---

## 2. Phase 1 — Foundation, Aqua UI Kit, Auth & Mobile-Responsive Shell

> **Objective:** Establish a clean, modular React + Vite (JavaScript) codebase styled in JustFlow's Aqua Light palette, wire dual-service Axios interceptors and RBAC route guards against live `EmployeeService` Auth, and deliver a mobile-ready multi-portal shell.

### Task 1.1: Vite Scaffold, Tailwind Aqua Tokens & Project Tooling (Status: PLANNED)
- **Deliverables:**
  - Initialize `JustFlow` with `Vite` + React (plain JS), configure `@/` path alias in `vite.config.js`, and install core packages: `tailwindcss`, `@radix-ui/react-dialog`, `lucide-react`, `react-router-dom`, `@tanstack/react-query`, `@tanstack/react-table`, `axios`, `react-hook-form`, `zod`, `@hookform/resolvers`, `dayjs`.
  - Configure `tailwind.config.js` & `index.css` with **Aqua Light tokens** (`slate-50` canvas `#F8FAFC`, white surfaces `#FFFFFF`, `cyan-600` primary `#0891B2`, `teal-500` accent `#14B8A6`, `tabular-nums`, semantic Emerald/Amber/Rose/Sky status classes).
  - Add `.env.example` with `VITE_EMPLOYEE_API_URL=https://localhost:7208` and `VITE_MEDIA_API_URL=https://localhost:7286`.
- **Target Files:** `JustFlow/package.json`, `JustFlow/vite.config.js`, `JustFlow/tailwind.config.js`, `JustFlow/.env.example`, `JustFlow/src/index.css`.

### Task 1.2: Shared Infrastructure, Error Normalizer, Permissions & Helpers (Status: PLANNED)
- **Deliverables:**
  - Create `createHttpClient.js` factory building `employeeHttp` and `mediaHttp` with automatic `Authorization: Bearer <token>` header attachment and `ErrorResponse` / RFC 7807 extraction in `errorNormalizer.js`.
  - Define `src/app/permissions.js` mirroring every constant from [Permissions.cs](file:///c:/Users/aliri/source/repos/EmpoAPI/Empo.EmloyeeService.Api/Authorization/Permissions.cs) and [MediaPermissions.cs](file:///c:/Users/aliri/source/repos/EmpoAPI/Empo.MediaService.Api/Authorization/MediaPermissions.cs) verbatim (including `"Attendence.*"` spelling).
  - Implement `queryKeys.js`, `enums.js`, `dateUtils.js` (UTC `TimeOnly` parser + weekday detection + `"YYYY-MM-DD"` formatters), and `fileValidators.js` (`0`-byte guard + `50 MB` post vs `10 MB` doc MIME checks).
- **Target Files:** `src/shared/api/createHttpClient.js`, `src/shared/api/employeeHttp.js`, `src/shared/api/mediaHttp.js`, `src/shared/api/errorNormalizer.js`, `src/app/permissions.js`, `src/shared/lib/queryKeys.js`, `src/shared/lib/dateUtils.js`, `src/shared/lib/fileValidators.js`.

### Task 1.3: Reusable Aqua UI Primitives Library (Status: PLANNED)
- **Deliverables:**
  - Build lightweight, accessible components with strict single responsibility: `Button`, `Card`, `StatusBadge`, `ConfirmDialog`, `EmptyState`, `SkeletonLoader`, `PageHeader`.
  - Build `<FormDrawer />` using `100dvh` height with sticky header/footer so mobile virtual keyboards never obscure submit CTAs.
  - Build `<DataTable mode="client" | "server" />` powered by TanStack Table on `>= md` screens and automatic stacked **Mobile Summary Cards** on `< 768px` viewports.
- **Target Files:** `src/shared/ui/*.jsx`, `src/shared/hooks/useMediaQuery.js`, `src/shared/hooks/useDebounce.js`.

### Task 1.4: Authentication, Multi-Tab Session Sync & Route Guards (Status: PLANNED)
- **Deliverables:**
  - Implement `auth.api.js` (`POST /api/auth/login` + guarded dev Forgot Password modal pointing to `PATCH /api/auth/forgot-password`).
  - Implement `AuthContext.jsx` exposing `{ user, permissions, isAuthenticated, login, logout, hasPermission, hasAnyPermission }`: flush `queryClient.clear()` on login/logout, sync tabs via `window` `storage` event, and gate `401` auto-logout with a single-flight lock (`isLoggingOut`).
  - Build `LoginPage.jsx` with clean Aqua branding, validation feedback, and password visibility toggle; build `RequireAuth.jsx` and `RequirePermission.jsx` route boundaries.
- **Target Files:** `src/features/auth/*`, `src/shared/auth/AuthContext.jsx`, `src/shared/auth/RequireAuth.jsx`, `src/shared/auth/RequirePermission.jsx`.

### Task 1.5: Responsive Multi-Portal `AppShell` (Status: PLANNED)
- **Deliverables:**
  - Build `AppShell.jsx` combining Desktop collapsible `Sidebar.jsx` (Home, Me, My Team*, Directory, Org*, Admin*), sticky `TopBar.jsx` (brand mark, compact clock status pill, user menu), and `< 768px` fixed `MobileBottomNav.jsx` (`Home`, `Attendance`, `Leaves`, `More` navigation sheet).
  - Configure lazy-loaded `router.jsx` routing scaffold with placeholder views for Phase 2–4 routes.
- **Target Files:** `src/layouts/AppShell.jsx`, `src/layouts/Sidebar.jsx`, `src/layouts/TopBar.jsx`, `src/layouts/MobileBottomNav.jsx`, `src/app/router.jsx`.

### Phase 1 Acceptance Criteria & Verification
- [ ] Seeded admin (`admin@empo.com` / `admin@123`) logs in against `EmployeeService` and lands on `/`.
- [ ] Parallel `401` responses trigger logout + redirect **once**, clearing cached state across tabs.
- [ ] Users missing a permission cannot view restricted nav links and see a clean `403` state if navigating directly by URL.
- [ ] At `390×844` mobile viewport, `MobileBottomNav` renders without horizontal overflow (`scrollWidth <= innerWidth`), and `<FormDrawer />` fits within `100dvh`.

---

## 3. Phase 2 — JustFlow Home (Attendance + Media Feed) & Employee Self-Service

> **Objective:** Deliver the signature daily experience on `/` (**Clock In/Out**, **Today's Attendance**, **Company Media Feed**) plus complete Employee Self-Service (`Attendance Logs`, `Apply Leave`, `Leave Balances`, `Holidays`, and `My Profile Vault`) using exclusively existing live backend APIs.

### Task 2.1: Attendance Layer, Live Timer & `TodayAttendanceWidget` (Status: PLANNED)
- **Deliverables:**
  - Implement `attendance.api.js` wrapping `POST /api/attendence/clockIn`, `POST /api/attendence/clockOut` (both handling empty `200 OK` bodies cleanly), and `POST /api/attendence/list`.
  - Build `useTodayAttendance.js` (Phases 1–2 query: `POST /api/attendence/list` with `{ employeeId, date: todayYYYYMMDD }`) and `useClockTimer.js` (recalculates UTC elapsed `HH:MM:SS` from epoch on interval and `visibilitychange`, clamped `>= 0`).
  - Build `TodayAttendanceWidget.jsx` displaying: Not Clocked In (`Clock In` Aqua button), Active Shift (live timer + local check-in time + `Clock Out`), Shift Completed (`clockIn`, `clockOut`, `workedHours`), and Sat/Sun disabled weekday notice; prevent double-clicks via `isPending` lock and handle `409` conflict recovery.
- **Target Files:** `src/features/attendance/api/attendance.api.js`, `src/features/attendance/hooks/useTodayAttendance.js`, `src/features/attendance/hooks/useAttendanceActions.js`, `src/shared/hooks/useClockTimer.js`, `src/features/home/components/TodayAttendanceWidget.jsx`.

### Task 2.2: Company Media Feed (`MediaService` Integration) (Status: PLANNED)
- **Deliverables:**
  - Implement `media.api.js` for `GET /api/post/feed`, `POST /api/post` (`multipart/form-data`), `POST /api/post/{id}/like`, `POST /api/post/{id}/comment`, `GET /api/post/{id}/comments`, and `DELETE /api/post/{id}`.
  - Build `PostComposer.jsx` (`Post.Create` gated) with client-side validation blocking `0`-byte files, enforcing `<= 50 MB` limit and `jpeg/png/gif/mp4/quicktime/webm` MIME types.
  - Build `PostCard.jsx`, `<ResilientMedia />` (`onError` preview placeholder if `/files` URL fails), optimistic Like toggle with rollback on failure, expandable `CommentSection.jsx`, optimistic `CreatePost` user patching, and `"Team Member"` author fallback.
- **Target Files:** `src/features/media-feed/api/media.api.js`, `src/features/media-feed/hooks/useMediaFeed.js`, `src/features/media-feed/hooks/usePostActions.js`, `src/features/media-feed/components/*.jsx`.

### Task 2.3: JustFlow Home Composition (`HomePage`) (Status: PLANNED)
- **Deliverables:**
  - Compose `HomePage.jsx` with **Desktop 2-Column Layout** (`MediaFeed` ~65% left + Sticky Right Action Rail containing `TodayAttendanceWidget`, `QuickLeaveSnapshot`, `UpcomingHolidaysCard`) and **Mobile Priority Stack** (`TodayAttendanceWidget` top hero -> horizontal `QuickLeaveSnapshot` strip -> `PostComposer` + `MediaFeedList`).
  - Ensure TopBar live shift badge stays synchronized with `TodayAttendanceWidget` via shared TanStack Query cache (`queryKeys.attendance.today(employeeId)`).
- **Target Files:** `src/features/home/pages/HomePage.jsx`, `src/features/home/components/QuickLeaveSnapshot.jsx`, `src/features/home/components/UpcomingHolidaysCard.jsx`.

### Task 2.4: Employee Self-Service Attendance Logs & Leaves Portal (Status: PLANNED)
- **Deliverables:**
  - Build `AttendancePage.jsx` with date filter and log rows highlighting missed previous-day clock-outs (`status === 0 && date < today`) safely.
  - Build `LeavesPage.jsx`: `LeaveBalanceStrip` (Available / Used / Allocated progress bars via `GET /api/leave-balance/{id}`), `LeaveRequestsTable` (`upcoming` + `history` + Cancel button reverting Approved balance cache), and read-only `HolidaysPanel`.
  - Build `ApplyLeaveDrawer.jsx` integrating `GET /api/leave-type/active` and live `GET /api/leave-request/calculate-days` breakdown (`workingDays`, weekend/holiday exclusions), locking `endDate = startDate` when Half-Day is toggled, preserving inputs on `409` overlap error, and disabling Submit on `0` working days or insufficient paid balance.
- **Target Files:** `src/features/attendance/pages/AttendancePage.jsx`, `src/features/attendance/components/AttendanceLogsTable.jsx`, `src/features/leaves/api/*.js`, `src/features/leaves/hooks/*.js`, `src/features/leaves/components/*.jsx`, `src/features/leaves/pages/LeavesPage.jsx`.

### Task 2.5: My Profile & Document Vault (`EmployeeProfilePage`) (Status: PLANNED)
- **Deliverables:**
  - Build tabbed `EmployeeProfilePage.jsx` (scrollable horizontal tabs on mobile): `Overview` (`GET`/`PUT /api/employee`), `Bank Details`, `Education`, `Work History`, `Documents`.
  - In `BankDetailsTab.jsx`, intercept `404` on `GET /api/bank/{employeeId}` as an empty state to present `"Add Bank Details"` (`POST /api/bank`) instead of an error screen.
  - Preserve nested IDs (`id`, `addressId`, `address.id`, `phone.id`, `isActive`) during `PUT /api/employee` updates.
  - Build `DocumentsTab.jsx` with `10 MB` MIME validation, `DocumentType` enum selector, authenticated Axios `{ responseType: 'blob' }` downloads (`URL.revokeObjectURL` cleanup), and self-delete.
- **Target Files:** `src/features/employees/api/*.js`, `src/features/employees/hooks/useEmployeeProfile.js`, `src/features/employees/components/*.jsx`, `src/features/employees/pages/EmployeeProfilePage.jsx`.

### Phase 2 Acceptance Criteria & Verification
- [ ] Landing on `/` displays **Clock In/Out**, **Today's Attendance**, and **Media Feed** immediately on both Desktop and Mobile (`390×844` has Attendance above Feed).
- [ ] Weekday Clock-In starts a live timer updating accurately across mobile tab sleep/wake; weekend displays weekday-only state cleanly.
- [ ] Creating a feed post, toggling Likes optimistically, and adding Comments updates Home smoothly without blank-author crashes or unguarded `0`-byte uploads.
- [ ] Apply Leave dynamically shows working days from `calculate-days`, prevents half-day multi-date ranges, retains inputs on `409`, and cancelling an Approved request refreshes balances immediately.
- [ ] Opening an employee with no Bank record shows `"Add Bank Details"` cleanly (`404` handled without crashing), and Document Download succeeds with Bearer auth.

---

> [!IMPORTANT]
> **Concurrent Backend Sync Gate (Between Phase 2 and Phase 3):**  
> While `JustFlow` Phases 1–2 are executed, backend critical fixes & [Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md) items (`EmployeeModel` enrichment, `GET /api/attendence/{id}/today`, `PATCH employee/{id}/status`, `GET employee/manager/{id}`, `UserController` list/status, `POST /api/auth/refresh`, `POST /api/auth/change-password`, `MediaService` author/edit/comment-delete + `/files` static host, `Empo.ApiGateway`) are implemented simultaneously before Phase 3 integration begins.

---

## 4. Phase 3 — Post-Phase-2 Backend Integration, Manager Portal & Org Management

> **Objective:** Wire all newly landed backend APIs and security fixes from the concurrent backend track, then deliver Manager approval workflows, HR Employee Directory & Onboarding, and Org Structure management.

### Task 3.1: Concurrent Backend Fix & Gateway Sync (Status: PLANNED)
- **Deliverables:**
  - Upgrade `createHttpClient.js` `401` interceptor with a single-flight `refreshPromise` queue hitting `POST /api/auth/refresh` (retrying queued requests seamlessly) + wire `logout` call on sign-out.
  - Add `"Change Password"` dialog inside TopBar user menu wired to `POST /api/auth/change-password`.
  - Switch `useTodayAttendance.js` from `/api/attendence/list` to `GET /api/attendence/{employeeId}/today` and update `ResilientMedia` / author rendering for hydrated `postedByName` + post Edit (`PUT /api/post/{id}`) + comment Delete (`DELETE .../comment/{commentId}`).
  - Add optional single-origin `VITE_GATEWAY_URL` env support pointing both Axios clients to `Empo.ApiGateway` (YARP).
- **Target Files:** `src/shared/api/createHttpClient.js`, `src/features/auth/components/ChangePasswordModal.jsx`, `src/features/attendance/hooks/useTodayAttendance.js`, `src/features/media-feed/*`.

### Task 3.2: HR Directory, Onboarding & Lifecycle Status (Status: PLANNED)
- **Deliverables:**
  - Build `DirectoryPage.jsx` (`POST /api/employee/list` with client pagination, search `""` sanitization, Department/Branch/Designation columns enabled from enriched `EmployeeModel`).
  - Build `CreateEmployeeDrawer.jsx` validating `EmployeeRoleEnum`, nested Address, and Phone limits (`maxLength`), displaying onboarding confirmation explaining that the backend auto-provisions the user login account.
  - Add employee activate/deactivate lifecycle toggle using `PATCH /api/employee/{id}/status` (`Employee.Update`).
- **Target Files:** `src/features/employees/pages/DirectoryPage.jsx`, `src/features/employees/components/CreateEmployeeDrawer.jsx`, `src/features/employees/components/ProfileHeaderCard.jsx`.

### Task 3.3: Manager Team Portal & Live Shift Roster (Status: PLANNED)
- **Deliverables:**
  - Build Manager `TeamApprovalsList.jsx` consuming `GET /api/leave-request/manager/{managerId}` (`LeaveRequest.Manager`) with one-tap `Approve` (`PATCH .../approve`) and `Reject` reason modal (`PATCH .../reject`), invalidating both leave requests and balances.
  - Build Team Roster view (`GET /api/employee/manager/{managerId}`) and live `ActiveEmployeesDrawer.jsx` (`POST /api/attendence/active-employee`) showing currently clocked-in colleagues.
- **Target Files:** `src/features/leaves/components/TeamApprovalsList.jsx`, `src/features/employees/pages/MyTeamPage.jsx`, `src/features/attendance/components/ActiveEmployeesDrawer.jsx`.

### Task 3.4: Organization Structure Administration (Status: PLANNED)
- **Deliverables:**
  - Build `OrganizationPage.jsx` with tabs for **Branches**, **Departments**, and **Designations**.
  - Build shared config-driven `OrgCrudModal.jsx` avoiding duplicated form boilerplate across all 3 entity types while accurately mapping `employeesId` (Department assign) vs `employeeId` (Branch assign) and preserving Branch `address` via `GET /api/branch/{id}` on edit.
  - Build Assign Manager & Bulk Assign Employees drawers (`branch/assign-*`, `department/assign-*`, `designation/assign-designation`).
- **Target Files:** `src/features/organization/api/org.api.js`, `src/features/organization/components/OrgCrudModal.jsx`, `src/features/organization/components/OrgAssignDrawer.jsx`, `src/features/organization/pages/OrganizationPage.jsx`.

### Phase 3 Acceptance Criteria & Verification
- [ ] Expired `accessToken` refreshes silently mid-session without losing form state or throwing duplicate login redirects.
- [ ] Enriched Employee Directory & Profile display Department, Branch, and Designation cleanly and support Activate/Deactivate offboarding.
- [ ] Managers can filter team roster, view active clocked-in team members, and Approve/Reject team leave requests with reason capture.
- [ ] Org CRUD + Bulk Assign Employees work reliably for Branches, Departments (`employeesId`), and Designations without field mismatches.

---

## 5. Phase 4 — HR Leave Governance, Document Verification & RBAC Admin

> **Objective:** Complete enterprise HR administrative control panels for company-wide Leave & Holiday policies, Document Verification (`Document.Manage`), and Role/Permission/User Governance.

### Task 4.1: HR Leave Types, Balance Initialization & Holiday Calendar (Status: PLANNED)
- **Deliverables:**
  - Build Leave Types CRUD drawer + `PATCH /api/leave-type/{id}/status` quick active toggle.
  - Build Yearly Leave Initialization Wizard (`POST /api/leave-balance/initialize` scoped optionally by Dept/Branch/LeaveTypes) handling `409 ALREADY_EXISTS` cleanly by directing HR to individual `POST /api/leave-balance` for new joiners, plus `PUT /api/leave-balance/adjust` delta/override form and server-paginated Org Balance table (`POST /api/leave-balance/list`).
  - Build `POST /api/leave-request/list` server-paginated/sortable Admin Leave Console (filtering by Status, Dept, Branch, LeaveType, DateRange, Search).
  - Build Holiday Calendar Admin actions (`Create` batch, `Update`, `Delete`) disabling edits/deletes on past holidays (`date < today`).
- **Target Files:** `src/features/leaves/components/LeaveTypesAdminPanel.jsx`, `src/features/leaves/components/InitializeBalancesModal.jsx`, `src/features/leaves/components/AdjustBalanceDrawer.jsx`, `src/features/leaves/pages/LeaveAdminPage.jsx`.

### Task 4.2: HR Document Verification Console (Status: PLANNED)
- **Deliverables:**
  - Extend `DocumentsTab.jsx` & HR profile drawer for `Document.Manage` holders to review, download, delete, or verify (`POST .../verify`) employee KYC/onboarding documents (`Verified` Emerald badge).
- **Target Files:** `src/features/employees/components/DocumentsTab.jsx`.

### Task 4.3: Roles, Permission Matrix & User Account Governance (Status: PLANNED)
- **Deliverables:**
  - Build `RolesPermissionsPage.jsx` listing Roles (`POST /api/role/list`) & Permissions (`POST /api/permission/list`), creating/updating Roles (`Role.Status` toggle), and toggling permissions via `RolePermissionMatrix.jsx` (`assign-permission` / `revoke-permission`).
  - Display clear banner advising that updated permissions apply to affected users on their next token refresh / login.
  - Build User Account Management tab using post-Phase-2 `POST /api/user/list`, `PATCH /api/user/{userId}/status`, and `POST /api/role/assign-user`.
- **Target Files:** `src/features/rbac/api/rbac.api.js`, `src/features/rbac/components/RolePermissionMatrix.jsx`, `src/features/rbac/components/UsersTable.jsx`, `src/features/rbac/pages/RolesPermissionsPage.jsx`.

### Phase 4 Acceptance Criteria & Verification
- [ ] HR can create/toggle Leave Types, initialize annual balances once per year, adjust individual credits, and paginate org-wide Leave Requests & Balances.
- [ ] Past holidays block edits/deletes cleanly in UI; future holidays support batch creation, update, and deletion.
- [ ] HR with `Document.Manage` can download and mark an employee's uploaded document `Verified`.
- [ ] Admin can create roles, assign/revoke granular permissions, assign roles to users, and suspend/reactivate user logins.

---

## 6. Phase 5 — Automated Testing, Edge-Case Hardening & Release Readiness

> **Objective:** Lock in architectural and behavioral quality across desktop and mobile viewports with automated Vitest, React Testing Library, and Playwright suites covering all high-risk cases from [EdgeCases.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Docs/EdgeCases.md).

### Task 5.1: Vitest Unit & Hook Test Suite (Status: PLANNED)
- **Deliverables:**
  - Cover `dateUtils` (UTC `TimeOnly` parsing, clock skew clamping, Sat/Sun weekday checks), `fileValidators` (`0`-byte rejection, `50 MB` post vs `10 MB` document boundaries, MIME whitelist), `errorNormalizer`, `permissions.js` parity, and `useClockTimer` (`visibilitychange` elapsed sync).
- **Target Files:** `src/tests/unit/*.test.js`.

### Task 5.2: RTL + MSW Component Integration Suite (Status: PLANNED)
- **Deliverables:**
  - Implement MSW handlers mirroring live [api-reference.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Docs/api-reference.md) payloads/status quirks.
  - Test single-flight `401` across parallel fetches, `TodayAttendanceWidget` (empty `200 OK` response, double-click lock, `409` recovery), `PostCard` (optimistic like rollback, blank author fallback, broken media fallback), `ApplyLeaveDrawer` (`workingDays === 0`, half-day date lock, `409` input retention), `BankDetailsTab` (`404` -> Create form), and `DataTable` mobile card rendering.
- **Target Files:** `src/tests/mocks/handlers.js`, `src/tests/integration/*.test.jsx`.

### Task 5.3: Playwright Desktop/Mobile E2E & Build Audit (Status: PLANNED)
- **Deliverables:**
  - Run headless E2E flows across Desktop (`1440×900`) and Mobile (`390×844`): Login -> Home Clock-In -> Media Post & Comment -> Apply Leave -> Manager Approve -> Logout.
  - Assert zero horizontal page overflow on mobile, minimum `44×44px` interactive touch targets, React ErrorBoundary safety, clean production `npm run build`, and JustFlow `README.md` runbook.
- **Target Files:** `src/tests/e2e/*.spec.js`, `JustFlow/README.md`.

### Phase 5 Acceptance Criteria & Verification
- [ ] `vitest run` achieves 100% pass across all unit and MSW integration test suites.
- [ ] Playwright Desktop (`1440×900`) and Mobile (`390×844`) journeys pass with zero uncaught console errors or horizontal scrollbars.
- [ ] `npm run build` emits clean production bundle with route-level code splitting and zero unused debug credentials/secrets.

---

## 7. Testing, Verification & Quality Matrix

| Phase | Verification Target | Primary Success Criteria |
| :--- | :--- | :--- |
| **Phase 1** | Seeded Login, Axios Interceptors, RBAC Route Guards, Mobile AppShell | Token stored cleanly; concurrent `401` logs out once; restricted routes blocked; `390×844` Bottom Nav fits with zero overflow. |
| **Phase 2** | Home Dashboard (`/`), Attendance Timer, Media Feed, Leaves & Profile Vault | Attendance card + Today summary + Media Feed live on Home; empty `200` clock-in starts UTC timer; `0`-byte blocked; Bank `404` enters Add mode; Blob doc downloads work. |
| **Phase 3** | Refresh Queue, Enriched Directory, Manager Portal, Org CRUD | Silent refresh retries failed calls; Manager approves/rejects & refreshes balances; Org bulk assignment respects `employeesId` vs `employeeId`. |
| **Phase 4** | Leave Balance Init/Adjust, Server Filters, Doc Verify, RBAC Matrix | Yearly init enforces 1x/yr; past holidays locked; doc verifies cleanly; permission matrix reflects exact backend claims. |
| **Phase 5** | Full Automated CI Regression (`Vitest` + `RTL/MSW` + `Playwright`) | All edge cases in [EdgeCases.md §7.2](file:///c:/Users/aliri/source/repos/EmpoAPI/Docs/EdgeCases.md#72-master-edge-case-defense--testing-matrix) pass across Desktop and Mobile breakpoints before release. |

---

## 8. Definition of Done (Final Project Sign-Off)

**JustFlow** is ready for production rollout when all of the following are verified end-to-end:
1. Users sign in cleanly with role-adaptive navigation matching `EmpoAPI` JWT permission claims, plus silent refresh and change-password support.
2. JustFlow Home (`/`) displays **Clock In / Clock Out**, **Today's Attendance**, and the **Company Media Feed** reliably on both desktop and mobile browsers without horizontal overflow or timer drift.
3. Employees manage attendance logs, preview working-day leave charges, apply/cancel leaves, edit profile sub-resources, and upload/download personal documents securely via Bearer Blob transfers.
4. Managers approve/reject leave requests and monitor team rosters & active clocked-in status seamlessly.
5. HR & Admins onboard employees, manage org hierarchy (branches/departments/designations), maintain holidays and leave policies, verify documents, and govern roles/permissions/users.
6. All unit, MSW integration, and desktop/mobile Playwright E2E test suites pass against clean production Vite builds alongside documented developer setup steps.
