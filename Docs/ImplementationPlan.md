# JustFlow × EmpoAPI — Phase-Wise Implementation & Sync Plan

**Document Version:** `2.0.0`  
**Product Name:** **JustFlow** (`React 18 + Vite JS`, Aqua Crisp Light UI, Desktop & Mobile Responsive)  
**Backend Services:** `EmpoAPI` (`Empo.EmloyeeService.Api` + `Empo.MediaService.Api`)  
**Companion Docs:** [api-reference.md](./api-reference.md) · [Architecture.md](./Architecture.md) · [EdgeCases.md](./EdgeCases.md) · [Task-1.1-Explanation.md](./Task-1.1-Explanation.md) · [EmpoAPI Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md)

---

## 1. Concurrent Execution Strategy (`EmpoAPI` ↔ `JustFlowWeb`)

`EmpoAPI` and `JustFlowWeb` proceed **simultaneously** without blocking each other or shipping temporary UI hacks:

```text
CONCURRENT EXECUTION ROADMAP (v2.0.0 · Direct 2-Service Architecture)
│
├── PRE-START GATE: EmpoAPI Part 1 (Critical Pre-UI Blockers — Implentation.md)
│   [LoginResponse FullName/Email · Employee.ManageAny & UpdateEmployee fix ·
│    GET attendence/{id}/today & Attendance.ManageAny · Leave Approve/Cancel integrity ·
│    MediaService CreatePost UserId & 0B 400 fix · Move DeleteUser -> api/test/]
│
├── UI Phase 1: Foundation, Aqua UI Kit, Full Live Auth & Mobile Shell
│   ├── Task 1.1 [COMPLETED]: Vite + Aqua Light Tailwind Tokens & Tooling Setup
│   ├── Task 1.2 [NEXT]: Dual HTTP Clients (Refresh Mutex), Errors, Permissions & Ownership Helpers
│   ├── Task 1.3: Shared Aqua Primitives (DataTable + Mobile Cards, 100dvh FormDrawer)
│   ├── Task 1.4: Full Live Auth (Login, 2-Step Email OTP Forgot Password, Change Password, Logout)
│   └── Task 1.5: Responsive Multi-Portal AppShell & Lazy Router
│   (Backend Track 2A develops simultaneously)
│
├── UI Phase 2: JustFlow Home, Attendance, Cloudinary Feed & Self-Service
│   ├── Task 2.1: TodayAttendanceWidget (/today Endpoint, EnsureSelf, UTC Live Timer)
│   ├── Task 2.2: Cloudinary Media Feed (Max 3 Files/50MB, Optimistic Likes, Comments)
│   ├── Task 2.3: HomePage Responsive Composition (Desktop 2-Col + Mobile Hero Stack)
│   ├── Task 2.4: Self-Service Attendance Logs & Leaves Portal (CalculateDays + Half-Day Lock)
│   └── Task 2.5: My Profile & Document Vault (Employee.ManageAny + Bank 404 Guard + Blob Docs)
│   (Backend Track 2A finishes simultaneously)
│
├── ═══ SYNC CHECKPOINT 1 (Tasks 2.6 & 2.7 — Pull Backend Track 2A) ═══
│   ├── Task 2.6: Audit Track 2A Backend Changes & Update Docs/API Clients
│   └── Task 2.7: Adapt Phase 1-2 UI + Live API Parity Check -> [USER REVIEW GATE]
│   (Backend Track 2B starts simultaneously)
│
├── UI Phase 3: Manager Team Portal, HR Directory & Organization CRUD
│   ├── Task 3.1: Manager Team Portal (Roster, Team Today Board, Active List, Approvals)
│   ├── Task 3.2: HR Employee Directory, Onboarding & Offboarding Status Toggle
│   └── Task 3.3: Organization Structure (Branches, Departments, Designations)
│   (Backend Track 2B finishes simultaneously)
│
├── ═══ SYNC CHECKPOINT 2 (Tasks 3.4 & 3.5 — Pull Backend Track 2B) ═══
│   ├── Task 3.4: Audit Track 2B Backend Changes & Update Docs/API Clients
│   └── Task 3.5: Adapt UI Tables/RBAC Contracts + Live Parity Check -> [USER REVIEW GATE]
│
├── UI Phase 4: HR Leave Governance, Document Verification, RBAC Admin & Profile Picture
│   ├── Task 4.1: Leave Types CRUD, Yearly Init/Adjust, Admin Console, Holiday CRUD & Holiday Initialize
│   ├── Task 4.2: HR Document Verification Console (Document.Manage)
│   ├── Task 4.3: RBAC Permission Matrix (Pre-Hydrated + Atomic Sync) & User Directory
│   └── Task 4.4: Employee Profile Picture Upload & Display (MediaService)
│
├── ═══ SYNC CHECKPOINT 3 (Task 4.5 — Pre-Testing Full-Stack Parity Audit) ═══
│   └── Task 4.5: End-to-End API <-> UI Verification Across All Portals -> [USER REVIEW GATE]
│
└── UI Phase 5: Automated Edge-Case Suite & Release Readiness
    ├── Task 5.1: Vitest Unit & Hook Suite
    ├── Task 5.2: React Testing Library + MSW Integration Suite
    └── Task 5.3: Playwright Desktop (1440x900) & Mobile (390x844) E2E + Production Audit
```

---

## 2. Pre-Start Gate (`EmpoAPI` Part 1 Must Complete First)

> [!IMPORTANT]
> **Hard Gate Before Coding Task 1.2:** Complete all **Part 1** items in [EmpoAPI Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md) so UI Phases 1 & 2 build on clean, non-corrupting APIs from line one:
> - `LoginResponse` returns `fullName` & `email` (both `Login` & `RefreshToken`).
> - `EmployeeRepository.UpdateEmployee` preserves Org FKs cleanly + `Employee.ManageAny` guards `GET/PUT /api/employee/{id}`.
> - `GET /api/attendence/{employeeId:guid}/today` + `Attendance.ManageAny` scope-check on `POST /api/attendence/list`.
> - Leave `Approve` balance re-check, same-year apply check, and past-Approved `Cancel` guard.
> - `MediaService.CreatePostAsync` returns `UserId = post.UserId` and 0-byte uploads throw `BadRequestException` (`400`).
> - Temporary dev cleanup `DeleteUser` moved off `api/user` onto `api/test/user`.

---

## 3. UI Phase 1 — Foundation, Aqua UI Kit, Full Live Auth & Mobile Shell

> **Objective:** Deliver production authentication (with silent single-flight refresh, email OTP reset, and password change), permission + ownership helpers, shared Aqua UI components, and the mobile-responsive `AppShell`.

### Task 1.1: Vite Scaffold, Aqua Tokens & Tooling — `[COMPLETED]`
- **Delivered:** `package.json`, `vite.config.js` (`@/` alias, strict port `5173`), `tailwind.config.js`, `.env.example` (dual URLs, no gateway), `src/index.css` (Aqua Crisp Light tokens, `.tabular-nums`, `.status-pill-*`), `public/favicon.svg`, `src/app/App.jsx`. Documented in [Task-1.1-Explanation.md](./Task-1.1-Explanation.md).

### Task 1.2: Dual HTTP Clients, Refresh Mutex, Permissions & Helpers — `[NEXT]`
- **Deliverables:**
  - `src/shared/api/createHttpClient.js`, `employeeHttp.js`, `mediaHttp.js`: Shared Axios factory attaching `Bearer <accessToken>`, deduplicating concurrent `401` responses behind a single-flight `refreshPromise` calling `POST /api/auth/refresh-token`, and handling `401` logout cleanly when refresh fails.
  - `src/shared/api/errorNormalizer.js`: Extracts `ErrorResponse` (`400`, `400 MEDIA_COUNT_EXCEEDED`, `401`, `403`, `404`, `409`, `413 MEDIA_SIZE_EXCEEDED`, `415`, `422`, `500`) and RFC 7807 DataAnnotations cleanly.
  - `src/app/permissions.js` & `src/shared/auth/ownership.js`: Mirror every production permission constant (`MediaPermissions` + `EmployeePermissions` + `Permissions`, excluding dev-only `UserDelete`) and centralize `canAccessEmployeeResource` & `canActOnLeaveRequest`.
  - `src/shared/lib/queryKeys.js`, `enums.js`, `dateUtils.js` (UTC `TimeOnly` math, Sat/Sun detection), `fileValidators.js` (`0`-byte block, max **3** post files, **50 MB** post vs **10 MB** doc MIME guards).

### Task 1.3: Reusable Aqua UI Primitives
- **Deliverables:**
  - `Button`, `Card`, `StatusBadge`, `ConfirmDialog`, `EmptyState`, `SkeletonLoader`, `PageHeader`.
  - `<FormDrawer />`: `h-[100dvh]` flex-column layout with sticky header/footer so mobile keyboards never cover CTAs.
  - `<DataTable mode="client" | "server" />`: Powered by `@tanstack/react-table` on `>= 768px` viewports and stacked **Mobile Summary Cards** on `< 768px`.

### Task 1.4: Complete Auth Flow & Route Guards
- **Deliverables:**
  - `src/features/auth/api/auth.api.js`: Wire all 6 live endpoints (`login`, `refresh-token`, `logout`, `change-password`, `forgot-password/request-otp`, `forgot-password`).
  - `src/shared/auth/AuthContext.jsx`, `RequireAuth.jsx`, `RequirePermission.jsx`: Hydrate user `{ userId, employeeId, fullName, email, role, permissions }`, flush `queryClient.clear()` on login/logout, broadcast cross-tab `storage` logout, and call `POST /api/auth/logout` on sign-out without blocking if offline.
  - `LoginPage.jsx` + `LoginForm.jsx`: Clean Aqua card, password visibility toggle, seeded dev hint option in dev only.
  - `ForgotPasswordModal.jsx`: **2-Step Email OTP flow** (Step 1: `POST /api/auth/forgot-password/request-otp` -> generic anti-enumeration confirmation; Step 2: 6-digit OTP + `NewPassword` min 8 chars -> `PATCH /api/auth/forgot-password`, 60s resend cooldown & clear 3-attempt lockout guidance).
  - `ChangePasswordModal.jsx`: Authenticated self-service change password (`min 8 chars`, must differ from current), clearing stale refresh session cleanly on success.

### Task 1.5: Responsive Multi-Portal `AppShell` & Lazy Router
- **Deliverables:** `AppShell.jsx`, permission-filtered `Sidebar.jsx`, `TopBar.jsx` (user menu with Profile link, **Change Password**, Logout, plus TopBar mini clock pill), `MobileBottomNav.jsx` (`Home`, `Attendance`, `Leaves`, `More` drawer), and `router.jsx` with lazy chunks.

### Phase 1 Acceptance Verification
- [ ] `admin@empo.com` logs in against `EmployeeService`, displays `FullName` in `TopBar`, and loads `/` smoothly.
- [ ] 3 parallel `401` calls trigger **1** `POST /api/auth/refresh-token` and retry all queued requests without logging out.
- [ ] 2-step OTP password reset & authenticated Change Password work cleanly end-to-end against `AuthController`.
- [ ] `MobileBottomNav` renders at `390×844` with zero horizontal scroll (`scrollWidth <= innerWidth`).

---

## 4. UI Phase 2 — JustFlow Home, Attendance, Cloudinary Feed & Self-Service

> **Objective:** Deliver JustFlow's core daily employee experience on `/` and personal portals using Part-1 verified APIs, while backend Track 2A develops in parallel.

### Task 2.1: Home Attendance Widget & Live UTC Timer
- **Deliverables:**
  - `attendance.api.js`: Wrap `GET /api/attendence/{employeeId}/today` (Part 1), `POST /api/attendence/clockIn`, `POST /api/attendence/clockOut` (empty `200 OK` -> `void`), and `POST /api/attendence/list`.
  - `useClockTimer.js`: Recomputes elapsed `HH:MM:SS` from UTC epoch + `visibilitychange` mobile sleep wake listener (`Math.max(0, ...)`).
  - `TodayAttendanceWidget.jsx`: Handles Not Clocked In (`Clock In`), Active Shift (ticking timer + local clock-in time + `Clock Out`), Shift Completed (`workedHours`), Sat/Sun weekend disable state, `isPending` double-tap lock, `409` refetch recovery, and strictly `EnsureSelf` gating.

### Task 2.2: Cloudinary Company Media Feed
- **Deliverables:**
  - `media.api.js`, `useMediaFeed.js`, `usePostActions.js`: Wrap `GET /api/post/feed`, `POST /api/post`, `POST /api/post/{id}/like`, `POST /api/post/{id}/comment`, `GET /api/post/{id}/comments`, `DELETE /api/post/{id}`.
  - `PostComposer.jsx` (`Post.Create`): Enforces **max 3 media files**, `> 0 B`, `<= 50 MB`, and allowed image/video MIMEs synchronously; uploads directly via `multipart/form-data` to Cloudinary.
  - `PostCard.jsx` & `CommentSection.jsx`: Renders CDN media inside `<ResilientMedia />`, executes optimistic Like toggle with rollback & per-post pending lock, renders `"Team Member"` author fallback cleanly until Track 2A author hydration syncs, and supports Delete for post owner (`userId === currentUser.userId`) or `Post.Moderate`.

### Task 2.3: JustFlow Home Composition (`HomePage`)
- **Deliverables:** Desktop 2-column grid (`MediaFeedList` left ~65%, Sticky Right Rail ~35%: `TodayAttendanceWidget`, `QuickLeaveSnapshot`, `UpcomingHolidaysCard`, plus placeholder slots ready for Track 2A `WhoIsOutToday` & `Celebrations`) and Mobile priority stack (`TodayAttendanceWidget` top hero -> Leave Strip -> Media Feed). Synced TopBar mini shift pill via `queryKeys.attendance.today`.

### Task 2.4: Self-Service Attendance Logs & Leaves Portal
- **Deliverables:**
  - `AttendancePage.jsx` & `AttendanceLogsTable.jsx`: Displays personal logs (`employeeId: currentUser.employeeId`) and flags past unclosed rows (`status === 0 && date < today`) as `"Missed Clock-Out"`.
  - `LeavesPage.jsx`: `LeaveBalanceStrip` (`GET /api/leave-balance/{id}`), `ApplyLeaveDrawer` (integrates live `GET /api/leave-request/calculate-days`, locks `endDate = startDate` on half-day, enforces same calendar year, disables Submit on `0` working days or insufficient paid balance, keeps form inputs on `409`), `LeaveRequestsTable` (`upcoming` + `history` + Cancel invalidating both `requests` and `balances`), and read-only `HolidaysPanel`.

### Task 2.5: My Profile & Cloudinary Document Vault
- **Deliverables:**
  - `EmployeeProfilePage.jsx` with horizontal scrollable tabs on mobile: `Overview`, `Bank Details`, `Education`, `Work History`, `Documents`.
  - Uses `canAccessEmployeeResource` (`Employee.ManageAny`, `EmployeeBank.ManageAny`, `EmployeeEducation.ManageAny`, `EmployeeWorkHistory.ManageAny`, `Document.Manage`).
  - `Overview`: Uses `PUT /api/employee` safely (preserving `id`, `addressId`, `address.id`, `phone.id`, `isActive`).
  - `BankDetailsTab.jsx`: Suppresses retry on `404` and enters `"Add Bank Details"` (`POST /api/bank`).
  - `DocumentsTab.jsx`: Enforces 10 MB PDF/Image/Doc rules, uploads to Cloudinary, deletes, and downloads via Axios `{ responseType: 'blob' }` + `URL.revokeObjectURL`.

---

## 5. SYNC CHECKPOINT 1 — Backend Track 2A Re-Sync & Review Gate

> [!IMPORTANT]
> **Simultaneous Development Sync Point:** Pause new feature pages briefly after Task 2.5 to pull in **Track 2A** changes from [EmpoAPI Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md).

### Task 2.6: Backend Track 2A Diff & Contract Update
- Inspect landed Track 2A endpoints, DTOs, and fixes in `EmpoAPI`:
  - `MediaService` Service Discovery (`postedByName` / `commentedByName` populated), `PUT /api/post/{id}`, `DELETE /api/post/{id}/comment/{commentId}`.
  - `EmployeeModel` Org fields (`DepartmentId/Name`, `BranchId/Name`, `DesignationId/Name`), `PATCH /employee/{id}/status`, `GET /employee/manager/{id}`, `GET /employee/celebrations`.
  - `POST /api/attendence/active-employee` Date/Org filters + pagination, `POST /api/attendence/list` `FromDate`/`ToDate`/pagination, `GET /attendence/{id}/summary`, `GET /attendence/team/{managerId}`, `GET /leave-request/on-leave-today`.
  - Org bug fixes (`Branch` `ManagerId` preservation, `Department` `await` & nullable `ManagerId`, empty batch checks).
- Update `JustFlowWeb/Docs/api-reference.md` status tags (`TRACK 2A -> LIVE`) and record any adjusted property names or query parameters.

### Task 2.7: Phase 1–2 UI Adaptation & User Review Gate
- **UI Adaptations for Track 2A:**
  1. Remove `"Team Member"` author workaround in `PostCard` / `CommentSection` where server `postedByName` & `commentedByName` are now hydrated, and wire **Edit Post** (`PUT /api/post/{id}`) & **Delete Comment** (`DELETE .../comment/{commentId}`).
  2. Mount `WhoIsOutTodayCard` (`on-leave-today`) and `CelebrationsCard` (`celebrations`) into `HomePage.jsx` right rail / mobile strip.
  3. Upgrade `AttendancePage.jsx` with `AttendanceSummaryBar` (`GET /attendence/{id}/summary`) and date-range picker (`FromDate`..`ToDate`) + server pagination mode (`mode="server"`).
  4. Render live `DepartmentName`, `BranchName`, and `DesignationName` badges inside `ProfileHeaderCard.jsx`.
- **Verification & Mandatory User Review Gate:**
  - Verify `npm run build` compiles cleanly and run an end-to-end live check against running `EmployeeService` & `MediaService` covering Auth, Home Clock-In/Out, Cloudinary Feed Edit/Comment-Delete, Attendance Summary, Leaves, and Profile Vault.
  - **Ask/Review with User:** Report verified API↔UI parity and any discovered UX or schema changes for confirmation before starting Phase 3 (while backend proceeds with Track 2B).

---

## 6. UI Phase 3 — Manager Team Portal, HR Directory & Organization CRUD

> **Objective:** Build collaborative Manager & HR portals directly against synced Track 2A contracts while backend Track 2B finishes RBAC readback, User directory, and uniform list pagination.

### Task 3.1: Manager Team Portal (`MyTeamPage`)
- **Deliverables:**
  - `TeamTodayBoard.jsx` (`GET /api/attendence/team/{managerId}`): Shows every direct reportee's live today status (`ClockedIn`, `Completed`, `NotClockedIn`, `OnLeave`, `Holiday`, `Weekend`).
  - `MyTeamPage.jsx`: Reportee roster (`GET /api/employee/manager/{managerId}`) linking cleanly to profile views (respecting `*.ManageAny` tab visibility).
  - `ActiveEmployeesDrawer.jsx` (`POST /api/attendence/active-employee` with `date: todayYYYYMMDD` filter + Dept/Branch filter).
  - `TeamApprovalsList.jsx` (`GET /api/leave-request/manager/{managerId}`): Displays Approve (`PATCH .../approve`) and Reject reason modal (`PATCH .../reject`), strictly hiding action buttons on the current user's own request via `canActOnLeaveRequest`, and invalidating both requests & balances.

### Task 3.2: HR Employee Directory & Lifecycle Onboarding (`DirectoryPage`)
- **Deliverables:**
  - `DirectoryPage.jsx`: Server-paginated/filtered `<DataTable mode="server" />` backed by `POST /api/employee/list` displaying `Department`, `Branch`, and `Designation` columns + status filter.
  - `CreateEmployeeDrawer.jsx`: Zod validation matching backend `[MaxLength]` rules, displaying confirmation that login credentials have been emailed automatically to the new hire.
  - Activate/Deactivate lifecycle switch on `ProfileHeaderCard` / `DirectoryPage` using `PATCH /api/employee/{id}/status` (with ConfirmDialog warning that offboarding also suspends login access).

### Task 3.3: Organization Structure Management (`OrganizationPage`)
- **Deliverables:** `OrganizationPage.jsx` with Branches, Departments, and Designations tabs; shared config-driven `OrgCrudModal.jsx` + `OrgAssignDrawer.jsx` enforcing `employeeId` (Branch) vs `employeesId` (Department), separate `/assign-manager`, and `GET /api/branch/{id}` address hydration.

---

## 7. SYNC CHECKPOINT 2 — Backend Track 2B Re-Sync & Review Gate

### Task 3.4: Backend Track 2B Diff & Contract Update
- Audit landed Track 2B features in `EmpoAPI`:
  - `GET /api/role/{roleId}` returning `permissions: PermissionResponseModel[]` + atomic `PUT /api/role/{roleId}/permissions`.
  - `UserController` `POST /api/user/list` & `PATCH /api/user/{userId}/status` (plus `User.List` / `User.Status` constants in `permissions.js`).
  - Server `.Skip()/.Take()` pagination rollout on `LeaveType`, `Branch`, `Department`, `Designation`, `Role`, and `Permission` lists; Role Update/Reactivation bug fixes; LeaveType uniqueness; Swagger types; Holiday entity cleanup.
- Sync `api-reference.md` (`TRACK 2B -> LIVE`) and `src/app/permissions.js`.

### Task 3.5: Phase 1–3 UI Adaptation & User Review Gate
- **UI Adaptations for Track 2B:**
  1. Switch `Branch`, `Department`, `Designation`, and `LeaveType` `<DataTable>` instances cleanly from `mode="client"` to `mode="server"`.
  2. Fix any DTO field name adjustments caught in Swagger/runtime testing across Directory, Org, and Manager portals.
- **Verification & Mandatory User Review Gate:**
  - Build and test Phases 1–3 end-to-end against updated `EmployeeService` & `MediaService`.
  - **Ask/Review with User:** Confirm API↔UI parity across Manager Team, Employee Directory, and Organization modules before advancing to Phase 4.

---

## 8. UI Phase 4 — HR Leave Governance, Document Verification & RBAC Matrix

> **Objective:** Complete enterprise HR & Security Admin consoles using verified Track 2B APIs.

### Task 4.1: HR Leave Types, Balance Init/Adjust & Holiday Calendar
- **Deliverables:**
  - `LeaveTypesAdminPanel.jsx` (`Create`, `Update`, `PATCH .../status` toggle).
  - `InitializeBalancesModal.jsx` (`POST /api/leave-balance/initialize` scoped by Dept/Branch/Types; on `409 ALREADY_EXISTS`, renders `"Add Balance for New Joiner"` fallback via `POST /api/leave-balance`).
  - `AdjustBalanceDrawer.jsx` (`PUT /api/leave-balance/adjust` supporting override or `+`/`-` delta, preventing negative balance).
  - `LeaveAdminPage.jsx`: Server-paginated/sortable Admin Console (`POST /api/leave-request/list` & `POST /api/leave-balance/list`) + Holiday Calendar CRUD disabling edits/deletes on past dates (`date < today`), plus **"Initialize Year Holidays"** action (`POST /api/holiday/initialize`) that copies prior-year `isRecurring == true` holidays once per year.

### Task 4.2: HR Document Verification Workflow
- **Deliverables:** Extend `DocumentsTab.jsx` & directory review modal for `Document.Manage` holders to review downloaded files and click **Verify** (`POST /api/employee/{empId}/document/{docId}/verify`), rendering Emerald `Verified` pills.

### Task 4.3: Roles, Pre-Hydrated Permission Matrix & User Directory
- **Deliverables:**
  - `RolesPermissionsPage.jsx` & `RolePermissionMatrix.jsx`: Server-paginated Roles list (`POST /api/role/list`), Role create/edit/status toggle (`POST /api/role/status`), **and** interactive grouped Permission Checkboxes pre-hydrated from `GET /api/role/{roleId}` (`permissions[]`) and saved atomically via `PUT /api/role/{roleId}/permissions`! Advises Admin that users receive updates on next token refresh/login.
  - `UsersTable.jsx`: Server-paginated `POST /api/user/list` displaying Employee Name, Email, Role badge, Status badge, Last Login; supports Role Assignment (`POST /api/role/assign-user`) and Account Activate/Suspend (`PATCH /api/user/{userId}/status`). *(No test user-delete UI.)*

### Task 4.4: Employee Profile Picture Upload & Display
- **Deliverables:**
  - Add `profilePicture.api.js` (`POST /api/employee/{employeeId}/profile-picture`, `GET /api/employee/{employeeId}/profile-picture`, `DELETE /api/employee/{employeeId}/profile-picture`) in `MediaService` client.
  - Wire avatar upload (`ProfilePicture.Upload` + `Self OR Document.Manage`, `image/jpeg`/`image/png`/`image/webp`, `<= 2 MB`) and remove button on `ProfilePage` Overview, and display fetched profile pictures (with initials fallback) on Profile, TopBar, Directory, and Feed.

---

## 9. SYNC CHECKPOINT 3 — Pre-Testing Full-Stack Parity Audit

### Task 4.5: Complete API ↔ UI Verification & User Review Gate
- Execute an end-to-end walkthrough of **every** portal (Auth, Home, Attendance, Media Feed, Leaves, My Profile & Docs, My Team, HR Directory, Org, Leave Governance, RBAC) against live `EmployeeService` & `MediaService`.
- Inspect Console/Network tabs for any remaining HTTP `4xx`/`5xx`, DTO mismatches, missing permissions, or layout glitches on Desktop (`1440×900`) & Mobile (`390×844`).
- **Mandatory User Review Gate:** Summarize verified end-to-end status and ask/review with the user for any UX tweaks or backend fixes before freezing contracts in Phase 5 automated tests.

---

## 10. UI Phase 5 — Automated Edge-Case Testing & Release Readiness

### Task 5.1: `Vitest` Unit & Hook Tests
- Test `dateUtils` (UTC `TimeOnly`, skew clamp, Sat/Sun), `fileValidators` (3-file cap, `0`-byte, `50 MB`/`10 MB`, MIMEs), `errorNormalizer`, `ownership` (`canAccessEmployeeResource`, `canActOnLeaveRequest`), `permissions.js` parity, and `useClockTimer` (`visibilitychange`).

### Task 5.2: `RTL + MSW` Integration Tests
- Mock `v2.0.0` contracts in `src/tests/mocks/handlers.js` and verify every case in [EdgeCases.md §8.2](./EdgeCases.md#82-master-edge-case-verification-matrix-v200): Single-flight `/api/auth/refresh-token`, expired refresh logout latch, 2-step OTP 3-attempt lockout, self-approval hide, Bank `404` Create switch, optimistic Like rollback, Half-day lock & `409` form retention, and Mobile `<DataTable>` cards.

### Task 5.3: `Playwright` Desktop/Mobile E2E & Release Audit
- Run E2E journeys across Desktop (`1440×900`) and Mobile (`390×844`): Login -> Home Clock-In -> Cloudinary Post/Comment -> Apply Leave -> Manager Approve -> Role Permission Update -> Logout.
- Assert zero console errors, zero horizontal page overflow on mobile, minimum `44×44px` tap targets, clean `npm run build`, and add `JustFlowWeb/README.md` runbook.

---

## 11. Definition of Done

1. Both `EmpoAPI` ([Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md) Part 1 + Track 2A + Track 2B) and `JustFlowWeb` pass all **3 Sync & User Review Checkpoints** seamlessly.
2. Users sign in with full session lifecycle (`login`, silent `refresh-token`, `change-password`, email OTP reset, `logout`), permission-filtered navigation, and server-mirrored ownership safety.
3. Keka-style Home (`/`), Attendance, Cloudinary Media Feed, Leaves, Profile Vault, Team Board, Org CRUD, HR Leave Governance, and RBAC Matrix run responsively across desktop and mobile viewports with 100% passing unit, MSW integration, and Playwright E2E suites.

---

## 12. Role Dropdown (`roleId`) & `EmployeeRoleEnum` Removal

- [x] **Employee Onboarding Dropdown (`src/features/directory/components/CreateEmployeeDrawer.jsx`):**
  - Replaced the `employeeRole` (`EmployeeRoleEnum`) select field with a required `roleId` **Access Role** dropdown fetched from `POST /api/role/list` (requires `Role.List` permission).
- [x] **Remove `EmployeeRoleEnum` Across Frontend:**
  - `src/shared/lib/enums.js`: removed `EmployeeRoleEnum` and `EMPLOYEE_ROLE_LABELS`.
  - `src/features/employees/components/OverviewTab.jsx`: removed `employeeRole` from update payload.
  - `src/features/employees/components/ProfileHeaderCard.jsx`: removed `EMPLOYEE_ROLE_LABELS[employee.employeeRole]` badge.
