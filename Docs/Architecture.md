# JustFlow × EmpoAPI — System & Frontend Architecture

**Document Version:** `2.0.0`  
**Product Name:** **JustFlow** (Keka-Inspired HRMS & People Workspace)  
**Architecture Scope:** Full-Stack 2-Microservice Data Flow (`JustFlow` React 18 + Vite JS ↔ `EmpoAPI` .NET 10)  
**Companion Docs:** [api-reference.md](./api-reference.md) · [EdgeCases.md](./EdgeCases.md) · [ImplementationPlan.md](./ImplementationPlan.md) · [EmpoAPI architecture.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/architecture.md) · [EmpoAPI Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md)

---

## 1. Executive Summary & Design Philosophy

**JustFlow** is a mobile-responsive, Keka-inspired HRMS web platform built in **React 18 + Vite (Plain JS)** consuming two **.NET 10 CQRS microservices (`EmpoAPI`)**. The frontend delivers immediate daily utility on **Home (`/`)** — surfacing **Clock In / Clock Out**, **Today's Attendance**, **Company Media Feed**, and **Who's Out / Celebrations** — while scaling seamlessly into Attendance Timesheets, Self-Service Leaves, Profile Vaults, Manager Team Boards, Org Structure, and RBAC Administration.

### Core Architectural Tenets
1. **Direct 2-Service Topology (No API Gateway):** Frontend requests connect cleanly through two isolated Axios clients (`employeeHttp` -> `:7208` and `mediaHttp` -> `:7286`), keeping deployment strictly at two backend services.
2. **Feature-Sliced, Thin-Page Modularity:** Route pages (`pages/*`) compose domain modules (`features/*`) and shared primitives (`shared/ui/*`). HTTP calls, permission logic, and complex calculations never live inside JSX files.
3. **Minimal, Well-Distributed Code (`<= 150` lines/component):** Reusable Aqua primitives (`DataTable`, `FormDrawer`, `StatusBadge`, `ConfirmDialog`) eliminate duplicated UI boilerplate across Org, Leaves, RBAC, and Directory modules.
4. **Full Permission & Ownership Parity (UI Mirrors API):** Navigation, routes, tabs, and action buttons mirror **both** RBAC permission claims ([MediaPermissions.cs](file:///c:/Users/aliri/source/repos/EmpoAPI/Empo.BuildingBlocks.Infrastructure/Configuration/Auth/MediaPermissions.cs), [EmployeePermissions.cs](file:///c:/Users/aliri/source/repos/EmpoAPI/Empo.BuildingBlocks.Infrastructure/Configuration/Auth/EmployeePermissions.cs), [Permissions.cs](file:///c:/Users/aliri/source/repos/EmpoAPI/Empo.EmloyeeService.Api/Authorization/Permissions.cs)) **and** server `OwnershipGuard` rules (`EnsureSelf`, `EnsureSelfOrPermission` with `*.ManageAny`, and `EnsureCanApproveOrReject` blocking self-approval).
5. **Single-Flight Token Refresh & Concurrent API Sync Resilience:** A single Promise mutex in `createHttpClient.js` handles concurrent `401` responses via `POST /api/auth/refresh-token` right from Phase 1. All API contracts isolate behind `*.api.js` + `queryKeys.js` so Track 2A and Track 2B backend updates integrate smoothly at Sync Checkpoints without refactoring JSX components.
6. **Mobile-First Responsive Parity (`< 768px`):** Desktop sidebars and multi-column grids adapt smoothly into bottom tab navigation, `100dvh` drawers, and stacked card lists without horizontal overflow.

---

## 2. System Topology & Full-Stack Data Flow

### 2.1. End-to-End 2-Service Architecture

```mermaid
flowchart TB
    subgraph Client["JustFlow Client (React 18 + Vite JS - Desktop & Mobile)"]
        Router["React Router v7 + RequireAuth & RequirePermission"]
        RQ["TanStack Query Cache & Optimistic State"]
        AuthCtx["AuthContext (Access/Refresh Tokens, Permissions, FullName, Email)"]
        UI["Feature Modules (Home, Attendance, Media Feed, Leaves, My Team, Profile, Directory, Org, RBAC)"]
        EmpClient["employeeHttp (:7208 + Single-Flight Refresh Mutex)"]
        MedClient["mediaHttp (:7286 + Single-Flight Refresh Mutex)"]
    end

    subgraph EmployeeSvc["Empo.EmloyeeService.Api (:7208)"]
        EmpMW["GlobalExceptionMiddleware + CORS + JWT Auth + HasPermission"]
        EmpCtrl["15 Domain Controllers (Auth, Employee, Attendence, Leave*, Org, Role/Permission, User*)"]
        EmpMed["MediatR CQRS Handlers (Validation, OwnershipGuard & AppException Only)"]
        EmpRepo["EF Core Repositories (Pure Data Access & IsExist Helpers)"]
    end

    subgraph MediaSvc["Empo.MediaService.Api (:7286)"]
        MedMW["GlobalExceptionMiddleware + CORS + Shared JWT + MediaPermissions"]
        MedCtrl["MediaController (/api/post) & EmployeeDocumentController"]
        MedMed["MediatR CQRS Handlers"]
        MedSvcImpl["MediaService & DocumentService + CloudinaryFileStorageService"]
        EmpDiscovery["Track 2A: IEmployeeDirectoryClient (Consul + Fallback + IMemoryCache)"]
    end

    subgraph External["Persistence & External Providers"]
        PG_Emp[("PostgreSQL (EmployeeContext)")]
        PG_Med[("PostgreSQL (MediaContext)")]
        CLD[("Cloudinary CDN & Storage")]
        SMTP["Brevo SMTP (Welcome & OTP Emails)"]
    end

    Router --> UI
    UI --> AuthCtx
    UI --> RQ
    RQ --> EmpClient
    RQ --> MedClient

    EmpClient -->|"HTTPS Bearer JWT"| EmpMW
    MedClient -->|"HTTPS Bearer JWT"| MedMW

    EmpMW --> EmpCtrl --> EmpMed --> EmpRepo --> PG_Emp
    EmpMed -->|"Welcome Credentials & OTP"| SMTP
    MedMW --> MedCtrl --> MedMed --> MedSvcImpl --> PG_Med
    MedSvcImpl --> CLD
    MedSvcImpl -.->|"Track 2A: Batch User Lookup"| EmpDiscovery -.-> EmpMW
```

### 2.2. Layer Responsibility Contract

| Layer | Responsibility | Strict Boundary Rule |
| :--- | :--- | :--- |
| **UI Component (`*.jsx`)** | Declarative layout, local drawer/tab UI state, accessibility attributes | Zero `axios` imports, zero direct `localStorage`, zero duplicated ownership checks |
| **Custom Hook (`use*.js`)** | Orchestrates TanStack Query (`useQuery`, `useMutation`), optimistic updates, invalidations | Returns uniform `{ data, isLoading, error, actions }` shape |
| **Feature API (`*.api.js`)** | Typed JSDoc request/response mapping matching [api-reference.md](./api-reference.md) | Sanitizes `search: ""`, strips unused keys, adapts Track 2A/2B fields cleanly |
| **HTTP Client (`shared/api/*.js`)** | Injects `Authorization`, executes single-flight `refresh-token` queue on `401`, normalizes errors | Identical interceptor attached to both `employeeHttp` and `mediaHttp` |
| **Ownership & RBAC (`shared/auth/*`)** | Evaluates `hasPermission`, `canAccessEmployeeResource`, and `canActOnLeaveRequest` | Centralized helper prevents self-approval buttons and 403 surprises |
| **Backend API (`*.Api`)** | Routing, `[Authorize]`, `[HasPermission]`, `GlobalExceptionMiddleware` | Thin controllers delegating 100% of logic to `IMediator.Send(...)` |
| **Backend Application** | MediatR Handlers + `OwnershipGuard` | Sole owner of validation & `AppException` throws |
| **Backend Infrastructure** | EF Core DbContexts, Repositories, Brevo SMTP, Cloudinary SDK, Consul client | Pure data/provider operations; never throws `AppException` directly |

---

## 3. JustFlow Frontend Modular Directory Structure

```text
JustFlowWeb/
├── public/
│   └── favicon.svg
├── Docs/
│   ├── api-reference.md                   # v2.0.0 Contract Matrix (Live vs Part 1 / Track 2A / Track 2B)
│   ├── Architecture.md                    # v2.0.0 System & Frontend Architecture
│   ├── EdgeCases.md                       # v2.0.0 Runtime Edge-Case Catalog & Matrix
│   ├── ImplementationPlan.md              # v2.0.0 Sync-Gated Execution Plan
│   └── Task-1.1-Explanation.md            # Completed Task 1.1 Walkthrough
├── .env.example                           # VITE_EMPLOYEE_API_URL, VITE_MEDIA_API_URL
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.js
└── src/
    ├── main.jsx
    ├── index.css
    ├── app/
    │   ├── App.jsx                        # QueryClientProvider + AuthProvider + Toaster + Router
    │   ├── router.jsx                     # Route table + lazy feature chunks + Permission guards
    │   └── permissions.js                 # Syncs MediaPermissions + EmployeePermissions + Permissions 1:1
    ├── layouts/
    │   ├── AppShell.jsx                   # Responsive Sidebar + TopBar + MobileBottomNav
    │   ├── Sidebar.jsx                    # Permission-filtered nav (Me, Team, Org, Directory, Leaves Admin, RBAC)
    │   ├── TopBar.jsx                     # Brand, mini live Clock pill, user menu (Profile, Change Password, Logout)
    │   └── MobileBottomNav.jsx            # < md fixed bottom bar + "More" sheet
    ├── shared/
    │   ├── api/
    │   │   ├── createHttpClient.js        # Axios factory + single-flight /api/auth/refresh-token Promise mutex
    │   │   ├── employeeHttp.js            # Axios client -> VITE_EMPLOYEE_API_URL
    │   │   ├── mediaHttp.js               # Axios client -> VITE_MEDIA_API_URL
    │   │   └── errorNormalizer.js         # Maps ErrorResponse (400/401/403/404/409/413/415/422/500) & RFC 7807
    │   ├── auth/
    │   │   ├── AuthContext.jsx            # Session state, login, logout, password refresh, storage sync
    │   │   ├── ownership.js               # canAccessEmployeeResource, canApproveOrRejectLeave, isSelfEmployee
    │   │   ├── RequireAuth.jsx            # Redirects unauthenticated visitors to /login
    │   │   └── RequirePermission.jsx      # Renders crisp 403 state without triggering logout
    │   ├── hooks/
    │   │   ├── useDebounce.js
    │   │   ├── useMediaQuery.js
    │   │   └── useClockTimer.js           # UTC epoch elapsed HH:MM:SS timer + visibilitychange sync
    │   ├── lib/
    │   │   ├── dateUtils.js               # UTC TimeOnly parser, YYYY-MM-DD, Mon-Fri weekday check
    │   │   ├── fileValidators.js          # 0-byte guard, max 3 post media, 50MB post vs 10MB doc + MIME
    │   │   ├── queryKeys.js               # TanStack Query key factory
    │   │   └── enums.js                   # EmployeeRoleEnum, AttendanceSessionStatus, LeaveRequestStatus, DocumentType
    │   └── ui/                            # Reusable Aqua Design Primitives (<= 150 lines each)
    │       ├── Button.jsx
    │       ├── Card.jsx
    │       ├── StatusBadge.jsx
    │       ├── DataTable.jsx              # Desktop table + <768px stacked Mobile Summary Cards
    │       ├── FormDrawer.jsx             # Sticky header/footer 100dvh drawer
    │       ├── ConfirmDialog.jsx
    │       ├── EmptyState.jsx
    │       ├── SkeletonLoader.jsx
    │       └── PageHeader.jsx
    ├── features/
    │   ├── auth/
    │   │   ├── api/auth.api.js            # login, refreshToken, logout, changePassword, requestOtp, verifyForgotPassword
    │   │   ├── components/LoginForm.jsx
    │   │   ├── components/ForgotPasswordModal.jsx   # 2-Step Email OTP + 3-attempt guard
    │   │   ├── components/ChangePasswordModal.jsx   # Self-service password change
    │   │   └── pages/LoginPage.jsx
    │   ├── home/
    │   │   ├── components/TodayAttendanceWidget.jsx
    │   │   ├── components/QuickLeaveSnapshot.jsx
    │   │   ├── components/WhoIsOutTodayCard.jsx     # Sync 1 (Track 2A)
    │   │   ├── components/CelebrationsCard.jsx      # Sync 1 (Track 2A)
    │   │   ├── components/UpcomingHolidaysCard.jsx
    │   │   └── pages/HomePage.jsx
    │   ├── attendance/
    │   │   ├── api/attendance.api.js
    │   │   ├── hooks/useTodayAttendance.js          # Uses GET /api/attendence/{id}/today (Part 1)
    │   │   ├── hooks/useAttendanceActions.js        # EnsureSelf ClockIn/ClockOut
    │   │   ├── components/AttendanceSummaryBar.jsx  # Sync 1 (Track 2A /summary KPIs)
    │   │   ├── components/AttendanceLogsTable.jsx
    │   │   ├── components/ActiveEmployeesDrawer.jsx
    │   │   └── pages/AttendancePage.jsx
    │   ├── media-feed/
    │   │   ├── api/media.api.js
    │   │   ├── hooks/useMediaFeed.js
    │   │   ├── hooks/usePostActions.js
    │   │   ├── components/PostComposer.jsx          # Text + up to 3 photos/videos -> Cloudinary
    │   │   ├── components/PostCard.jsx              # ResilientMedia + optimistic Like + Edit/Delete (Track 2A)
    │   │   ├── components/CommentSection.jsx        # Add + Delete Comment (Track 2A)
    │   │   └── components/MediaFeedList.jsx
    │   ├── leaves/
    │   │   ├── api/leaves.api.js
    │   │   ├── api/holidays.api.js
    │   │   ├── hooks/useLeaveBalances.js
    │   │   ├── hooks/useLeaveRequests.js
    │   │   ├── components/LeaveBalanceStrip.jsx
    │   │   ├── components/ApplyLeaveDrawer.jsx
    │   │   ├── components/LeaveRequestsTable.jsx
    │   │   ├── components/TeamApprovalsList.jsx     # Hides Approve/Reject on self requests!
    │   │   ├── components/LeaveTypesAdminPanel.jsx
    │   │   ├── components/InitializeBalancesModal.jsx
    │   │   ├── components/AdjustBalanceDrawer.jsx
    │   │   ├── components/HolidaysPanel.jsx
    │   │   ├── pages/LeavesPage.jsx
    │   │   └── pages/LeaveAdminPage.jsx
    │   ├── employees/
    │   │   ├── api/employees.api.js
    │   │   ├── api/documents.api.js
    │   │   ├── hooks/useEmployeeProfile.js
    │   │   ├── components/CreateEmployeeDrawer.jsx
    │   │   ├── components/ProfileHeaderCard.jsx
    │   │   ├── components/BankDetailsTab.jsx        # 404 empty Add state + EmployeeBank.ManageAny
    │   │   ├── components/EducationTab.jsx
    │   │   ├── components/WorkHistoryTab.jsx
    │   │   ├── components/DocumentsTab.jsx          # Authenticated Blob download + Verify
    │   │   ├── components/TeamTodayBoard.jsx        # Track 2A /attendence/team/{id}
    │   │   ├── pages/MyTeamPage.jsx
    │   │   ├── pages/DirectoryPage.jsx
    │   │   └── pages/EmployeeProfilePage.jsx
    │   ├── organization/
    │   │   ├── api/org.api.js
    │   │   ├── components/OrgCrudModal.jsx
    │   │   ├── components/OrgAssignDrawer.jsx
    │   │   └── pages/OrganizationPage.jsx
    │   └── rbac/
    │       ├── api/rbac.api.js
    │       ├── components/RolePermissionMatrix.jsx  # Hydrated GET /role/{id} + PUT /permissions (Track 2B)
    │       ├── components/UsersTable.jsx            # Track 2B POST /user/list + PATCH /status + assign-user
    │       └── pages/RolesPermissionsPage.jsx
    └── tests/
        ├── setup.js
        ├── mocks/handlers.js
        ├── unit/
        ├── integration/
        └── e2e/
```

---

## 4. Detailed Flows & State Machines

### 4.1. Auth, Single-Flight Refresh Queue, OTP Reset & Logout

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as JustFlow App / LoginPage
    participant Http as createHttpClient (Refresh Mutex)
    participant EmpAPI as EmployeeService (/api/auth/*)

    User->>UI: Sign in (email, password)
    UI->>EmpAPI: POST /api/auth/login
    EmpAPI-->>UI: 200 LoginResponse (accessToken 30m, refreshToken 7d, fullName, email, role, permissions[])

    Note over Http: Later, accessToken expires; 3 Home widgets call APIs concurrently
    UI->>Http: Parallel GET /attendence/today & GET /post/feed & GET /leave-balance
    Http-->>Http: All 3 receive HTTP 401
    Http->>Http: Hold callers behind single shared refreshPromise
    Http->>EmpAPI: POST /api/auth/refresh-token (one call only)
    alt Refresh Token Valid
        EmpAPI-->>Http: 200 New LoginResponse (rotated refreshToken + reloaded DB permissions[])
        Http-->>UI: Retry all 3 queued requests seamlessly with new Bearer token
    else Refresh Token Expired / Revoked
        EmpAPI-->>Http: 401 Unauthorized
        Http->>UI: Single-flight logout(), clear QueryCache, redirect /login?sessionExpired=1
    end

    Note over User,EmpAPI: Optional 2-Step OTP Reset (ForgotPasswordModal)
    User->>EmpAPI: POST /api/auth/forgot-password/request-otp (email)
    EmpAPI-->>User: 200 Generic Confirmation + Brevo Email (6-digit OTP, 10m TTL)
    User->>EmpAPI: PATCH /api/auth/forgot-password (email, otp, newPassword)
    EmpAPI-->>User: 200 true (invalidates OTP & revokes all refresh tokens)
```

### 4.2. JustFlow Home Hydration (Attendance, Cloudinary Feed & Widgets)

```mermaid
sequenceDiagram
    autonumber
    actor Emp as Employee (Desktop / Mobile)
    participant Home as HomePage
    participant EmpAPI as EmployeeService (:7208)
    participant MedAPI as MediaService (:7286)
    participant CLD as Cloudinary CDN

    par Parallel Home Hydration
        Home->>EmpAPI: GET /api/attendence/{employeeId}/today
        EmpAPI-->>Home: Today's Attendance Session or null
    and
        Home->>MedAPI: GET /api/post/feed?pageNumber=1&pageSize=10
        MedAPI-->>Home: Posts with Cloudinary SecureUrls
        Home->>CLD: Load images/videos directly via CDN URL
    and
        Home->>EmpAPI: GET /api/leave-balance/{employeeId} + POST /api/holiday/list
        EmpAPI-->>Home: Balances & Upcoming Holidays
    end

    Emp->>Home: Tap [Clock In] (Self Only, Mon-Fri)
    Home->>EmpAPI: POST /api/attendence/clockIn (employeeId, clockInDevice)
    EmpAPI-->>Home: 200 OK (empty body)
    Home->>EmpAPI: Refetch GET /api/attendence/{employeeId}/today -> Start Live UTC Timer
```

### 4.3. Leave Apply, Live Calculation & Hierarchy Approval

```mermaid
sequenceDiagram
    autonumber
    actor Emp as Employee
    participant Drawer as ApplyLeaveDrawer
    participant EmpAPI as EmployeeService
    actor Mgr as Manager / HR

    Emp->>Drawer: Select LeaveType, Dates, IsHalfDay
    Drawer->>EmpAPI: GET /api/leave-request/calculate-days
    EmpAPI-->>Drawer: { calendarDays, weekendDays, holidayDays, workingDays }
    Emp->>Drawer: Submit Leave
    Drawer->>EmpAPI: POST /api/leave-request/{employeeId}/apply
    EmpAPI-->>Drawer: 200 { id } (Pending)

    Mgr->>EmpAPI: GET /api/leave-request/manager/{managerId}
    Note over Mgr,EmpAPI: UI hides Approve/Reject on Mgr's own requests (EnsureCanApproveOrReject)
    Mgr->>EmpAPI: PATCH /api/leave-request/{leaveId}/approve
    Note right of EmpAPI: Re-checks paid balance (Part 1), increments balance.Used, invalidates Requests & Balances
```

---

## 5. Responsive Layout & Aqua Crisp Light Tokens

All theme tokens live in [tailwind.config.js](file:///c:/Users/aliri/source/repos/JustFlowWeb/tailwind.config.js) and [index.css](file:///c:/Users/aliri/source/repos/JustFlowWeb/src/index.css) (completed in Task 1.1):
- **Palette:** Canvas `#F8FAFC` (`bg-canvas`), Surface `#FFFFFF` (`bg-surface`), Hairline `#E2E8F0` (`border-hairline`), Primary Aqua `#0891B2` / `#0E7490` (`aqua-600`/`700`), Soft Tint `#ECFEFF` (`aqua-50`), Teal Accent `#14B8A6` (`tealAccent-500`).
- **Status Pills & Numerals:** `.status-pill-{success|warning|danger|info|neutral}` and `.tabular-nums` on every live clock, worked hour, date, and leave balance counter.
- **Breakpoints:**
  - **Desktop (`>= 1024px`):** Collapsible `240px` Sidebar + `56px` TopBar + 2-col Home (`~65%` Feed / `~35%` sticky Right Rail).
  - **Tablet (`768px–1023px`):** Icon-collapsed Sidebar + Top Attendance Strip above Feed + horizontal-scroll DataTable.
  - **Mobile (`< 768px`):** Sticky TopBar + Fixed **Bottom Nav Bar** (`Home`, `Attendance`, `Leaves`, `More` drawer), stacked Home Hero (**Attendance -> Leave Strip -> Out Today -> Feed**), `100dvh` full-height FormDrawers, and stacked **Mobile Summary Cards** replacing wide tables.

---

## 6. Concurrent API ↔ UI Synchronization Model

Because `EmpoAPI` Part 2 (**Track 2A** & **Track 2B**) advances simultaneously with `JustFlowWeb` UI phases, coupling between backend changes and React components is strictly isolated:

1. **Contract Isolation Rule:** Only `src/shared/api/*`, `src/app/permissions.js`, `src/shared/auth/ownership.js`, and `src/features/*/api/*.api.js` inspect raw backend route strings or DTO keys. UI components consume normalized domain hooks (`useTodayAttendance`, `useMediaFeed`).
2. **Mandatory Re-Sync & Review Gates (`ImplementationPlan.md v2.0.0`):**
   - **After Phase 2 (`Tasks 2.6 & 2.7`):** Inspect landed Track 2A changes -> update `api-reference.md` & `*.api.js` -> adapt UI (e.g., light up hydrated Feed author names, Post Edit & Comment Delete, Attendance `/summary` + range filters, `WhoIsOutToday` & `Celebrations`, enriched Org badges on Profile) -> **User Review Gate** before Phase 3.
   - **After Phase 3 (`Tasks 3.4 & 3.5`):** Inspect landed Track 2B changes (`GET /role/{id}` permissions, `PUT .../permissions`, `POST /user/list`, pagination rollout) -> switch relevant `<DataTable>` instances from `"client"` to `"server"` -> **User Review Gate** before Phase 4.
   - **After Phase 4 (`Task 4.4`):** Full end-to-end API↔UI parity walkthrough -> **User Review Gate** before Phase 5 automated regression lock-in.

---

## 7. Senior-Engineer Coding Standards & Test Coverage

### Coding Rules
1. Keep components focused (`<= 150` lines); split heavy pages into domain widgets.
2. Never duplicate `isSelf || hasPermission('*.ManageAny')` inside JSX — import `canAccessEmployeeResource` and `canActOnLeaveRequest` from `shared/auth/ownership.js`.
3. Never hardcode permission strings or routes (`Attendence` spelling centralized in `permissions.js` & `attendance.api.js`).
4. Always sanitize search params (`search: (q ?? '').trim()`) and run early returns (`isLoading`, `isError`, empty list) before rendering tables.
5. Configure global `QueryClient` with `retry: false` on mutations and non-retry on `401`/`403`/`404` queries.

### Priority Test Matrix (`Vitest` + `RTL/MSW` + `Playwright`)

| ID | Area | Verification Target |
| :--- | :--- | :--- |
| **TC-AUTH-01** | Single-Flight Refresh | 3 parallel `401` responses trigger **1** `POST /api/auth/refresh-token` call and retry all 3 seamlessly |
| **TC-AUTH-02** | Expired Refresh & Change Password | Dead refresh token clears QueryCache & logs out once; `ChangePassword` clears stale refresh state |
| **TC-AUTH-03** | 2-Step OTP Reset | `request-otp` renders Step 2 smoothly; 3 failed OTP guesses show attempt-limit guidance without resetting email |
| **TC-OWN-01** | `ManageAny` & Self-Approval | Admin cannot click Clock In/Out on another profile (`EnsureSelf`) and cannot Approve/Reject own leave (`EnsureCanApproveOrReject`) |
| **TC-HOME-01** | Clock-In & Mobile Timer | Empty `200 OK` starts UTC live timer; weekend Sat/Sun disables button; mobile `visibilitychange` snaps elapsed seconds accurately |
| **TC-MEDIA-01** | Cloudinary Upload Guards | Blocks `> 3` files (`400`), `0`-byte files, and `> 50 MB` videos synchronously before API call; optimistic Like rolls back cleanly |
| **TC-LEAVE-01** | Live Leave Calc & Sync | Half-day locks `endDate = startDate`; `0` working days disables Submit; Approve/Cancel invalidates balances immediately |
| **TC-PROF-01** | Bank `404` & Blob Download | `404` renders Add Bank form; Document download fetches via Axios `{ responseType: 'blob' }` + `revokeObjectURL` |
| **TC-MOB-01** | Responsive `390×844` Audit | Attendance above Feed on Home, `<DataTable>` switches to Mobile Cards, zero horizontal overflow, `>= 44×44px` tap targets |
