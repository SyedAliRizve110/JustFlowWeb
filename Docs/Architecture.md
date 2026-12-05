# JustFlow × EmpoAPI — System & Frontend Architecture

**Document Version:** `1.0.0`  
**Product Name:** **JustFlow** (HRMS & People Workspace)  
**Architecture Scope:** Full-Stack Data Flow + `JustFlow` Frontend (`React 18 + Vite JS`) + `EmpoAPI` Backend Integration  
**References:** [api-reference.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Docs/api-reference.md) · [architecture.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/architecture.md) · [Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md)  
**Companion Docs (Upcoming):** `EdgeCases.md` · `ImplementationPlan.md`

---

## 1. Executive Summary & Design Philosophy

**JustFlow** is a mobile-responsive, Keka-inspired HRMS web platform built in **React + Vite (JavaScript)** that consumes the dual-service **.NET 10 CQRS backend (`EmpoAPI`)**. The frontend prioritizes immediate daily utility on the **Home** screen — surfacing **Clock In / Clock Out**, **Today's Attendance**, and the **Company Media Feed** in one glance on both desktop and mobile viewports — while scaling cleanly into full HR, Team Management, Leave, Org Structure, and RBAC administration.

### Core Architectural Tenets
1. **Feature-Sliced, Thin-Page Modularity:** UI pages (`pages/*`) are thin route entrypoints that compose domain modules (`features/*`). Business rules, API calls, and complex state transitions never live inside JSX files.
2. **Minimal, Well-Distributed Code (Senior-Engineer Standard):** Shared primitives (`DataTable`, `FormDrawer`, `StatusBadge`, `ConfirmModal`, `DateRangePicker`) are authored once under `shared/ui/` and driven by configuration rather than copy-pasted per module. Keep components focused (`<= 150` lines per file), extract repeated logic after the second occurrence, and fail loudly on invalid states.
3. **Permission Parity (UI Mirrors API):** Every navigation item, tab, action button, and route guard derives visibility cleanly from the exact permission strings defined in [Permissions.cs](file:///c:/Users/aliri/source/repos/EmpoAPI/Empo.EmloyeeService.Api/Authorization/Permissions.cs) and [MediaPermissions.cs](file:///c:/Users/aliri/source/repos/EmpoAPI/Empo.MediaService.Api/Authorization/MediaPermissions.cs), preventing `403` surprises before requests leave the browser.
4. **Mobile-First Responsive Parity:** Every workflow — especially Home **Clock In/Out**, **Today's Attendance**, **Media Feed**, and **Apply Leave** — adapts fluidly between desktop multi-column layouts (`>= 1024px`) and touch-friendly stacked mobile layouts (`< 768px`) with bottom/drawer navigation and table-to-card fallbacks.
5. **Dual-Service Clean Boundary (Future Gateway-Ready):** All HTTP calls route through isolated service clients (`employeeHttp` and `mediaHttp`) wrapped behind domain `*.api.js` modules and TanStack Query hooks. When YARP `Empo.ApiGateway` lands post-Phase 2, switching to single-origin routing requires updating only `.env` base URLs.

---

## 2. System Topology & Backend Architecture Alignment

### 2.1. End-to-End Full-Stack Architecture

```mermaid
flowchart TB
    subgraph Client["JustFlow Client (React + Vite JS - Desktop & Mobile Browser)"]
        Router["React Router v6 + Permission Route Guards"]
        RQ["TanStack Query Cache & Optimistic State"]
        AuthCtx["Auth Store (JWT, Permissions, Profile)"]
        UI["Feature Modules (Home, Attendance, Leaves, Org, People, Media)"]
        EmpClient["employeeHttp (Axios + JWT Interceptor)"]
        MedClient["mediaHttp (Axios + JWT Interceptor)"]
    end

    subgraph GatewayNote["Post-Phase 2 Optional Layer"]
        GW["Empo.ApiGateway (YARP Reverse Proxy)"]
    end

    subgraph EmployeeSvc["Empo.EmloyeeService.Api (:7208)"]
        EmpMW["GlobalExceptionMiddleware + CORS + JWT Auth + HasPermission"]
        EmpCtrl["15 Controllers (Auth, Employee, Attendence, Leave*, Org, Role)"]
        EmpMed["MediatR CQRS Handlers (Validation & AppException Only)"]
        EmpRepo["EF Core Repositories (Pure Data Access & IsExist Helpers)"]
    end

    subgraph MediaSvc["Empo.MediaService.Api (:7286)"]
        MedMW["GlobalExceptionMiddleware + CORS + Shared JWT + MediaPermissions"]
        MedCtrl["MediaController (/api/post) & EmployeeDocumentController"]
        MedMed["MediatR CQRS Handlers"]
        MedSvcImpl["MediaService & DocumentService + LocalFileStorageService"]
    end

    subgraph Storage["Persistence Layer"]
        PG_Emp[("PostgreSQL (EmployeeContext)")]
        PG_Med[("PostgreSQL (MediaContext)")]
        Disk["Local File Storage (storage/)"]
    end

    Router --> UI
    UI --> AuthCtx
    UI --> RQ
    RQ --> EmpClient
    RQ --> MedClient

    EmpClient -->|"HTTPS Bearer JWT"| EmpMW
    MedClient -->|"HTTPS Bearer JWT"| MedMW
    EmpClient -.->|"Phase 3+ Unified Origin"| GW
    MedClient -.->|"Phase 3+ Unified Origin"| GW

    EmpMW --> EmpCtrl --> EmpMed --> EmpRepo --> PG_Emp
    MedMW --> MedCtrl --> MedMed --> MedSvcImpl --> PG_Med
    MedSvcImpl --> Disk
```

### 2.2. Communication & Layer Contract Matrix

| Layer | Responsibility | Strict Boundary Rule |
| :--- | :--- | :--- |
| **UI Component (`*.jsx`)** | Declarative rendering, local UI state (drawer open, tab index), event delegation | Zero `axios` imports, zero direct `localStorage` reads, zero date math beyond display formatting |
| **Custom Feature Hook (`use*.js`)** | Orchestrates TanStack Query (`useQuery`, `useMutation`), toast notifications, cache invalidation | Returns clean `{ data, isLoading, error, actions }` interface to components |
| **Feature API Module (`*.api.js`)** | Thin async functions mapping inputs -> Axios calls -> normalized payloads | Must strictly match [api-reference.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Docs/api-reference.md) routes/DTO shapes |
| **HTTP Client (`shared/api/*.js`)** | Injects `Bearer` JWT header, handles `401` expiry logout/refresh queue, normalizes `ErrorResponse` | Single interception path shared across `employeeHttp` and `mediaHttp` |
| **Backend API (`*.Api`)** | `[Authorize]` + `[HasPermission]` + routing + `GlobalExceptionMiddleware` | Thin controllers delegating 100% of logic to `IMediator.Send(...)` |
| **Backend Application (`*.Application`)** | MediatR Commands/Queries + Handlers | **Sole owner** of business validation and `AppException` throws |
| **Backend Infrastructure (`*.Infrastructure`)** | EF Core DbContext, AutoMapper, Repositories (`Is*Exist`, `Get*`, `Add*`), Storage | Never throws HTTP/App exceptions; exposes deterministic query/persistence primitives |

---

## 3. JustFlow Frontend Modular Architecture

```mermaid
graph LR
    App["src/app/ (Providers, Router, AuthGate)"] --> Shell["src/layouts/ (AppShell: Sidebar + MobileNav + TopBar)"]
    Shell --> Guards["src/shared/auth/ (RequireAuth, RequirePermission)"]
    Guards --> Features["src/features/ (Isolated Domain Slices)"]

    Features --> Home["home/ (Home Dashboard Composition)"]
    Features --> Att["attendance/ (ClockIn/Out, Today Card, Logs, Active Team)"]
    Features --> Feed["media-feed/ (Posts, Likes, Comments, Uploader)"]
    Features --> Leaves["leaves/ (Balances, Apply Drawer, Approvals, Types, Holidays)"]
    Features --> Emp["employees/ (Directory, Profile Tabs, Bank, Education, Work, Docs)"]
    Features --> Org["organization/ (Branches, Departments, Designations)"]
    Features --> Admin["rbac/ (Roles, Permissions, Role Matrix)"]

    Features --> SharedUI["src/shared/ui/ (Aqua Design Primitives)"]
    Features --> SharedLib["src/shared/ (httpClients, queryKeys, dateUtils, errorParser)"]
```

### Frontend Tech Stack Choices

| Concern | Chosen Package | Architectural Rationale |
| :--- | :--- | :--- |
| **Build & Runtime** | `React 18` + `Vite` (Plain JS) | Fast HMR, zero TypeScript transpile overhead per project choice; JSDoc types supported on shared helpers |
| **Styling & Design System** | `Tailwind CSS` + `Radix UI` primitives | Custom Aqua Light enterprise polish without heavy library overrides; full mobile & keyboard accessibility |
| **Icons** | `lucide-react` | Crisp, uniform 1.5px stroke enterprise iconography |
| **Routing** | `react-router-dom` | Nested `AppShell` layouts + centralized `RequirePermission` route boundaries |
| **Server State & Cache** | `@tanstack/react-query` | Automatic deduping, background stale-while-revalidate (crucial for shared Today Attendance between TopBar & Home), optimistic feed likes |
| **HTTP Client** | `axios` | Interceptors for shared JWT injection, cancellation tokens, and global `ErrorResponse` extraction |
| **Tables** | `@tanstack/react-table` | Headless sorting/filtering/client pagination wrapped inside one reusable `<DataTable />` |
| **Forms & Validation** | `react-hook-form` + `zod` | Minimal re-renders on multi-section onboarding forms + client validation matching backend `[MaxLength]`/`[Required]` rules |
| **Dates & Timezones** | `dayjs` *(with `utc` & `timezone` plugins)* | Clean UTC-to-local conversion for `clockInTime`/`clockOutTime`, live shift elapsed timer, and `YYYY-MM-DD` date formatting |

---

## 4. Detailed Flows & State Machines

### 4.1. Authentication & Permission Hydration Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Login as JustFlow LoginView
    participant Auth as authStore + Axios
    participant EmpAPI as EmployeeService (/api/auth/login)
    participant Router as PermissionGuard

    User->>Login: Submit email & password
    Login->>EmpAPI: POST /api/auth/login
    alt Valid Active Credentials
        EmpAPI-->>Auth: 200 LoginResponse (accessToken 30m, refreshToken 7d, userId, employeeId, role, permissions[])
        Auth->>Auth: Store session & configure Authorization Bearer header
        Auth->>Router: Navigate to / (JustFlow Home)
        Router->>Router: Compute visible nav + routes from permissions Set
    else Invalid / Inactive Account
        EmpAPI-->>Login: 401 ErrorResponse (code UNAUTHORIZED, message)
        Login-->>User: Inline alert banner (preserves email input)
    end
```

### 4.2. JustFlow Home Flow: Today's Attendance + Clock In/Out + Media Feed

This is the primary daily user journey on landing at `/` across both Desktop and Mobile:

```mermaid
sequenceDiagram
    autonumber
    actor Emp as Employee (Desktop / Mobile)
    participant Home as HomePage
    participant AttQ as useTodayAttendance
    participant FeedQ as useMediaFeed
    participant EmpAPI as EmployeeService (:7208)
    participant MedAPI as MediaService (:7286)

    par Initial Parallel Hydration on /
        Home->>AttQ: Query today's attendance (employeeId, today YYYY-MM-DD)
        AttQ->>EmpAPI: POST /api/attendence/list (Phases 1-2) / GET .../today (Phase 3+)
        EmpAPI-->>AttQ: AttendanceListResponse (collection[])
        AttQ-->>Home: Render Clock-In / Live Shift Timer / Shift Summary Card
    and
        Home->>FeedQ: Infinite query pageNumber=1, pageSize=10
        FeedQ->>MedAPI: GET /api/post/feed?pageNumber=1&pageSize=10
        MedAPI-->>FeedQ: GetFeedResponse (posts[], totalCount, hasMore)
        FeedQ-->>Home: Render Company Media Feed cards
    end

    Emp->>Home: Tap [Clock In] (Weekday Mon-Fri)
    Home->>EmpAPI: POST /api/attendence/clockIn (employeeId, clockInDevice)
    alt Weekday & No Open Session
        EmpAPI-->>Home: 200 OK (empty body)
        Home->>AttQ: Invalidate ['attendance', 'today', employeeId] & ['attendance', 'active']
        AttQ-->>Home: Card transitions to Active Shift + Live Elapsed Timer
    else Weekend (Sat/Sun) or Already Active
        EmpAPI-->>Home: 400 / 409 ErrorResponse
        Home-->>Emp: Toast + non-blocking status banner
    end
```

### 4.3. Apply Leave Flow (Working-Day Preview -> Submit -> Manager Action)

```mermaid
sequenceDiagram
    autonumber
    actor Emp as Employee
    participant Drawer as ApplyLeaveDrawer
    participant EmpAPI as EmployeeService
    actor Mgr as Manager / HR

    Emp->>Drawer: Pick LeaveType, StartDate, EndDate, IsHalfDay
    Drawer->>EmpAPI: GET /api/leave-request/calculate-days?employeeId=...&startDate=...&endDate=...&isHalfDay=...
    EmpAPI-->>Drawer: LeaveDaysCalculationModel (calendarDays, weekendDays, holidayDays, workingDays)
    Drawer->>Drawer: Compare workingDays vs cached LeaveBalance.available
    Emp->>Drawer: Click [Submit Leave Request]
    Drawer->>EmpAPI: POST /api/leave-request/{employeeId}/apply
    EmpAPI-->>Drawer: 200 LeaveRequestDto (id) & Pending status
    Note over Drawer,EmpAPI: Server re-validates weekends/holidays, overlaps (409), and balance (400)

    Mgr->>EmpAPI: GET /api/leave-request/manager/{managerId}
    alt Approve
        Mgr->>EmpAPI: PATCH /api/leave-request/{leaveId}/approve
        Note right of EmpAPI: Sets Approved, increments EmployeeLeaveBalance.Used
    else Reject
        Mgr->>EmpAPI: PATCH /api/leave-request/{leaveId}/reject (rejectionReason)
    end
```

### 4.4. Core Domain State Machines

```mermaid
stateDiagram-v2
    state "Attendance Session (Weekday Only)" as Att {
        [*] --> NotStarted: Morning / No session today
        NotStarted --> Active: ClockIn Mon-Fri (status = 0)
        Active --> InActive: ClockOut (status = 1, calculates workedHours)
        InActive --> [*]: Shift recorded
    }
```

```mermaid
stateDiagram-v2
    state "Leave Request Lifecycle" as Leave {
        [*] --> Pending: Apply Leave (status = 1)
        Pending --> Approved: Manager/HR Approve (status = 2, balance.Used += days)
        Pending --> Rejected: Manager/HR Reject (status = 3, rejectionReason saved)
        Pending --> Cancelled: Employee Cancel (status = 4, no balance change)
        Approved --> Cancelled: Employee Cancel (status = 4, balance.Used -= days)
        Rejected --> [*]
        Cancelled --> [*]
    }
```

---

## 5. Responsive Layout & Aqua Light UI Architecture

### 5.1. Visual Theme Tokens ("Aqua Crisp Enterprise" — Light Mode)

| Token Role | Hex / Tailwind Reference | Usage in JustFlow |
| :--- | :--- | :--- |
| **App Canvas** | `#F8FAFC` (`slate-50`) | Page background behind cards for low glare |
| **Surface / Card** | `#FFFFFF` (`white`) | Panels, DataTables, Feed posts, Slide-over drawers |
| **Border Hairline** | `#E2E8F0` (`slate-200`) | 1px card/table/input boundaries (minimal heavy drop-shadows) |
| **Primary Brand (Aqua)** | `#0891B2` (`cyan-600`) | Primary CTAs (`Clock In`, `Apply Leave`, `Post`), active focus rings |
| **Primary Hover / Deep** | `#0E7490` (`cyan-700`) | Button hover states, active header indicators |
| **Primary Soft Tint** | `#ECFEFF` (`cyan-50`) | Active sidebar nav pill, Today card subtle header wash |
| **Accent Teal** | `#14B8A6` (`teal-500`) | Progress bars (leave balance), positive shift progress ring |
| **Text Primary / Muted** | `#0F172A` (`slate-900`) / `#64748B` (`slate-500`) | High-contrast body/headings & secondary timestamps |
| **Semantic Status Pills** | Emerald `#ECFDF5/#047857` · Amber `#FFFBEB/#B45309` · Rose `#FFF1F2/#BE123C` · Sky `#F0F9FF/#0369A1` | Active/Approved/Present · Pending/Half-Day · Rejected/Inactive/Absent · Holiday/Info |
| **Typography** | `Inter` + `font-variant-numeric: tabular-nums` | Applied strictly to clocks, worked hours, dates, IDs, and balance columns |

### 5.2. Breakpoint Behavior (Desktop vs. Tablet vs. Mobile)

| Viewport | Navigation Shell | Home Layout (`/`) | Data Tables & Modals |
| :--- | :--- | :--- | :--- |
| **Desktop (`>= 1024px`)** | Fixed collapsible Left Sidebar (`240px`) + Sticky TopBar (`56px`) with compact Clock pill | 2-Column split: **Media Feed (~65% left)** + **Sticky Right Rail (~35%): Clock In/Out Card, Today's Attendance Summary, Leave Snapshot, Upcoming Holidays** | Full `<DataTable />` + Right Slide-Over `<FormDrawer />` (`480px`) |
| **Tablet (`768px–1023px`)** | Icon-collapsed Sidebar or Slide-over Menu + TopBar | **Top Priority Strip** (Clock In/Out + Today's Attendance side-by-side) above stacked Media Feed | Horizontal-scroll `<DataTable />` with sticky first column + `<FormDrawer />` |
| **Mobile (`< 768px`)** | Sticky compact TopBar + **Bottom Tab Bar** (`Home`, `Attendance`, `Leaves`, `More` drawer for Team/Directory/Admin) | Single-column Priority Stack: **1) Clock In/Out & Live Timer Hero -> 2) Today's Attendance Card -> 3) Quick Leave Balance Strip -> 4) Company Media Feed** | Auto-switches table rows to stacked **Mobile Summary Cards**; drawers become **Full-Height Bottom/Side Sheets (`100vw`)**; min `44x44px` tap targets |

---

## 6. Folder Structure & Modular Distribution

### 6.1. Proposed `JustFlow` Frontend Directory Structure (`src/`)

```text
JustFlow/
├── public/
│   └── favicon.svg
├── .env.example                           # VITE_EMPLOYEE_API_URL, VITE_MEDIA_API_URL
├── index.html                             # Inter font + root mount
├── package.json
├── tailwind.config.js                     # Aqua color tokens & tabular-nums utilities
├── vite.config.js                         # @ alias -> ./src, dev server config
└── src/
    ├── main.jsx                           # ReactDOM root
    ├── app/
    │   ├── App.jsx                        # QueryClientProvider + AuthProvider + Toaster + Router
    │   ├── router.jsx                     # Route table + lazy feature chunks + PermissionGuard
    │   └── permissions.js                 # Mirrors EmpoAPI Permissions.cs & MediaPermissions.cs 1:1
    ├── layouts/
    │   ├── AppShell.jsx                   # Responsive Sidebar + TopBar + MobileBottomNav
    │   ├── Sidebar.jsx                    # Permission-filtered navigation groups
    │   ├── TopBar.jsx                     # Brand, search trigger, mini Today status pill, user menu
    │   └── MobileBottomNav.jsx            # < md fixed bottom bar + "More" sheet
    ├── shared/
    │   ├── api/
    │   │   ├── createHttpClient.js        # Factory building configured Axios + JWT & Error normalizer
    │   │   ├── employeeHttp.js            # Axios instance for VITE_EMPLOYEE_API_URL
    │   │   ├── mediaHttp.js               # Axios instance for VITE_MEDIA_API_URL
    │   │   └── errorNormalizer.js         # Maps ErrorResponse / RFC7807 / Network to uniform UI error
    │   ├── auth/
    │   │   ├── AuthContext.jsx            # Session state, login, logout, hasPermission(key), hasAny(keys)
    │   │   ├── RequireAuth.jsx            # Redirects unauthenticated users to /login
    │   │   └── RequirePermission.jsx      # Renders 403 ForbiddenCard if claim absent
    │   ├── hooks/
    │   │   ├── useDebounce.js             # Table/filter search debounce (300ms)
    │   │   ├── useMediaQuery.js           # Breakpoint helper for responsive table -> card switching
    │   │   └── useClockTimer.js           # Live HH:MM:SS elapsed timer from UTC clockInTime
    │   ├── lib/
    │   │   ├── dateUtils.js               # UTC time parsing, YYYY-MM-DD formatting, weekday check
    │   │   ├── fileValidators.js          # MIME + size (>0B, <=10MB docs / <=50MB posts) guards
    │   │   ├── queryKeys.js               # Centralized TanStack Query key factory
    │   │   └── enums.js                   # EmployeeRoleEnum, LeaveRequestStatus, DocumentType maps
    │   └── ui/                            # Reusable Aqua Design Primitives (no domain logic)
    │       ├── Button.jsx
    │       ├── Card.jsx
    │       ├── StatusBadge.jsx
    │       ├── DataTable.jsx              # Desktop table + auto mobile card renderer + paging bar
    │       ├── FormDrawer.jsx             # Right slide-over (desktop) / full sheet (mobile)
    │       ├── ConfirmDialog.jsx
    │       ├── EmptyState.jsx
    │       ├── SkeletonLoader.jsx
    │       └── PageHeader.jsx
    ├── features/
    │   ├── auth/
    │   │   ├── api/auth.api.js
    │   │   ├── components/LoginForm.jsx
    │   │   ├── components/ForgotPasswordModal.jsx
    │   │   └── pages/LoginPage.jsx
    │   ├── home/
    │   │   ├── components/TodayAttendanceWidget.jsx   # Clock In/Out CTA + Live Timer + Today summary
    │   │   ├── components/QuickLeaveSnapshot.jsx
    │   │   ├── components/UpcomingHolidaysCard.jsx
    │   │   └── pages/HomePage.jsx                     # Mobile & Desktop layout orchestrator
    │   ├── attendance/
    │   │   ├── api/attendance.api.js
    │   │   ├── hooks/useTodayAttendance.js
    │   │   ├── hooks/useAttendanceActions.js
    │   │   ├── components/AttendanceLogsTable.jsx
    │   │   ├── components/ActiveEmployeesDrawer.jsx
    │   │   └── pages/AttendancePage.jsx
    │   ├── media-feed/
    │   │   ├── api/media.api.js
    │   │   ├── hooks/useMediaFeed.js
    │   │   ├── hooks/usePostActions.js
    │   │   ├── components/PostComposer.jsx            # Text + multi-file photo/video picker & validation
    │   │   ├── components/PostCard.jsx                # Media carousel/fallback + Like + Comments toggle
    │   │   ├── components/CommentSection.jsx
    │   │   └── components/MediaFeedList.jsx
    │   ├── leaves/
    │   │   ├── api/leaves.api.js
    │   │   ├── api/holidays.api.js
    │   │   ├── hooks/useLeaveBalances.js
    │   │   ├── hooks/useLeaveRequests.js
    │   │   ├── components/LeaveBalanceStrip.jsx
    │   │   ├── components/ApplyLeaveDrawer.jsx        # Live CalculateDays + half-day + overlap feedback
    │   │   ├── components/LeaveRequestsTable.jsx
    │   │   ├── components/TeamApprovalsList.jsx
    │   │   ├── components/HolidaysPanel.jsx
    │   │   └── pages/LeavesPage.jsx
    │   ├── employees/
    │   │   ├── api/employees.api.js
    │   │   ├── api/documents.api.js
    │   │   ├── hooks/useEmployeeProfile.js
    │   │   ├── components/CreateEmployeeDrawer.jsx
    │   │   ├── components/ProfileHeaderCard.jsx
    │   │   ├── components/BankDetailsTab.jsx          # Treats 404 from API as "Add Bank Details" state
    │   │   ├── components/EducationTab.jsx
    │   │   ├── components/WorkHistoryTab.jsx
    │   │   ├── components/DocumentsTab.jsx            # Authenticated Blob download + Verify action
    │   │   ├── pages/DirectoryPage.jsx
    │   │   └── pages/EmployeeProfilePage.jsx
    │   ├── organization/
    │   │   ├── api/org.api.js                         # Branches, Departments, Designations
    │   │   ├── components/OrgCrudModal.jsx            # Shared config-driven Create/Edit form
    │   │   └── pages/OrganizationPage.jsx
    │   └── rbac/
    │       ├── api/rbac.api.js                        # Roles & Permissions
    │       ├── components/RolePermissionMatrix.jsx
    │       └── pages/RolesPermissionsPage.jsx
    └── tests/                                         # Vitest + Testing Library + Playwright setup
        ├── setup.js
        ├── mocks/handlers.js                          # MSW API handlers matching api-reference.md
        └── unit/ integration/
```

### 6.2. Existing `EmpoAPI` Backend Structure (Reference)

```text
EmpoAPI/
├── Empo.BuildingBlocks.Application/     # CommandBase, QueryBase, SharedModels (ModelFilterBase)
├── Empo.BuildingBlocks.Domain/          # IUnitOfWork
├── Empo.BuildingBlocks.Infrastructure/  # JwtExtensions, HasPermission, AppException hierarchy, Constants
├── Empo.EmloyeeService.Api/             # Controllers (15), Permissions.cs, GlobalExceptionMiddleware, Startup
├── Empo.EmployeeService.Application/    # Domain CQRS folders (Employees, Attendence, Leaves, AuthService, ...)
├── Empo.EmployeeService.Domain/         # Core domain enums
├── Empo.EmployeeService.Infrastructure/ # EmployeeContext, DataSeeder, EmployeeMapper, Repositories
├── Empo.MediaService.Api/               # MediaController, EmployeeDocumentController, MediaPermissions.cs
├── Empo.MediaService.Application/       # Media & EmployeeDocument commands/queries
├── Empo.MediaService.Infrastructure/    # MediaContext, MediaService, DocumentService, LocalFileStorageService
└── Empo.ApiGateway/                     # Post-Phase 2 YARP Gateway host
```

---

## 7. Naming Conventions & Senior-Engineer Coding Standards

### 7.1. Strict Naming Conventions Matrix

| Entity | Convention | Correct Examples | Avoid |
| :--- | :--- | :--- | :--- |
| **Feature / Shared Folders** | `kebab-case` | `features/media-feed/`, `shared/api/` | `features/MediaFeed/`, `src/Components/` |
| **React Components & Pages** | `PascalCase.jsx` | `TodayAttendanceWidget.jsx`, `HomePage.jsx` | `todayAttendance.jsx`, `index.jsx` everywhere |
| **Hooks** | `useCamelCase.js` | `useTodayAttendance.js`, `useDebounce.js` | `getAttendanceHook.js` |
| **API Modules & Utilities** | `camelCase.api.js` / `camelCase.js` | `attendance.api.js`, `fileValidators.js` | `AttendanceService.js` mixing UI + API |
| **Validation Schemas** | `camelCase.schema.js` | `applyLeave.schema.js` | Inline huge Zod schemas inside JSX |
| **TanStack Query Keys** | Hierarchical arrays in `queryKeys.js` | `['attendance', 'today', empId]` | Raw ad-hoc string arrays inside components |
| **URL Routes** | Lowercase `kebab-case` | `/my-profile`, `/leave-requests`, `/org/branches` | `/LeaveRequestList`, `/emp_detail` |
| **Permission Constants** | Exact match to backend `Permissions.cs` | `PERMISSIONS.ATTENDENCE_CLOCK_IN` (`'Attendence.ClockIn'`) | Spelling `'Attendance.ClockIn'` (breaks JWT claim match!) |
| **Boolean Props & State** | `is` / `has` / `can` / `should` prefix | `isLoading`, `canApprove`, `hasMore` | `loadingFlag`, `checkApprove` |
| **Event Handlers** | `handle<Event>` internally, `on<Event>` props | Prop `onClockIn`, internal `handleClockIn` | `clicked()`, `doSubmit()` |

### 7.2. Minimal, Well-Distributed Code Rules ("Senior Reviewer Checklist")

1. **Small, Focused Components (`<= 150` lines):** Split large UI surfaces cleanly (e.g., `HomePage.jsx` composes `<TodayAttendanceWidget />`, `<PostComposer />`, `<MediaFeedList />`, `<QuickLeaveSnapshot />` instead of one 600-line file).
2. **One HTTP Error Path & Factory:** Use a single `createHttpClient(baseURL)` factory for `employeeHttp` and `mediaHttp` so auth header attachment, `401` logout/refresh behavior, and `ErrorResponse` extraction live in **one** file.
3. **Config-Driven Repetition Elimination:** Do not write 3 separate modal forms for Department, Designation, and Branch when `<OrgCrudModal fields={ORG_CONFIG[type]} />` or shared form field primitives eliminate duplicate submit/error/loading boilerplate — while keeping module differences explicit and readable.
4. **Early Returns & Guard Clauses:** In hooks, validators, and render functions, handle `isLoading`, `isError`, and `!items.length` early at the top rather than nesting ternaries 4 levels deep.
5. **Client-Side Paging Adapter Helper:** Because several backend `/list` endpoints return all rows unpaginated while `leave-request`, `leave-balance`, `holiday`, and `post/feed` paginate on the server, wrap both behind a single `<DataTable mode="server" | "client" />` prop so feature code stays minimal.
6. **Zero Magic Strings or Dates:** Keep enum integer maps (`STATUS_META[LeaveRequestStatus.Approved]`), permission strings (`PERMISSIONS.*`), and backend route quirks (`/api/attendence/...`) centralized in `shared/lib/` and `*.api.js`.

---

## 8. Test Strategy & Core Test Cases

### 8.1. Testing Pyramid & Tooling

| Layer | Tools | Target Coverage |
| :--- | :--- | :--- |
| **Unit Tests** | `Vitest` | Utility functions (`dateUtils` UTC shift calc, `fileValidators`, `errorNormalizer`, `permissions` helper, `queryKeys`) |
| **Hook & Component Integration** | `Vitest` + `React Testing Library` + `MSW` | Forms, permission gates, `TodayAttendanceWidget`, `ApplyLeaveDrawer`, `MediaFeedList`, `BankDetailsTab` `404` handling |
| **End-to-End & Responsive** | `Playwright` *(Desktop `1440×900` & Mobile `390×844`)* | Login -> Home Clock-In -> Live Timer -> Media Post/Like -> Apply Leave -> Manager Approval -> Logout |

### 8.2. Priority Functional & Edge Test Cases

| ID | Area | Scenario (Given / When / Then) | Expected Assertion |
| :--- | :--- | :--- | :--- |
| **TC-AUTH-01** | Auth Flow | **Given** valid credentials on `/login`, **When** submitting form, **Then** `/api/auth/login` resolves | Stores token + permissions, redirects to `/`, renders Home |
| **TC-AUTH-02** | Auth Guard | **Given** user without `LeaveBalance.Initialize`, **When** navigating to `/admin/leave-init`, **Then** guard runs | Redirects/renders Access Denied without firing API call |
| **TC-HOME-01** | Home Clock-In | **Given** weekday & no active session today, **When** clicking `Clock In`, **Then** `POST /api/attendence/clockIn` returns `200` empty body | Invalidates today's query, displays `Clock Out` + ticking `HH:MM:SS` timer |
| **TC-HOME-02** | Weekend Guard | **Given** Saturday/Sunday or `400` weekend error from API, **When** viewing/clicking Clock In | Displays weekday policy notice, prevents spinner lock |
| **TC-HOME-03** | Mobile Home Stack | **Given** `390×844` mobile viewport on `/`, **When** Home mounts | `TodayAttendanceWidget` renders **above** `MediaFeedList`; bottom nav bar visible without horizontal overflow |
| **TC-MEDIA-01** | Feed Upload Validation | **Given** user selects empty `0 KB` file or `55 MB` video in `PostComposer` | Blocked synchronously client-side with clear size/file error; API not called |
| **TC-MEDIA-02** | Optimistic Like & Comment | **Given** post card on Home feed, **When** clicking Like | `likeCount` updates immediately, reconciles with `{ liked }` response, reverts cleanly on error |
| **TC-MEDIA-03** | Author Fallback | **Given** `GetFeedResponse` post with `postedByName: ""` | Renders safe fallback author label (resolved name or `"Team Member"`), zero UI crash |
| **TC-LEAVE-01** | Live Leave Calculator | **Given** user picks Fri–Tue range including 1 holiday, **When** dates change | Calls `calculate-days`, displays `workingDays`, disables Submit if `workingDays === 0` or `> available` |
| **TC-PROF-01** | Empty Bank `404` | **Given** `GET /api/bank/{employeeId}` returns `404` | Renders clean "No Bank Details Added Yet" empty state + Add CTA instead of red error page |
| **TC-DOC-01** | Auth Blob Download | **Given** verified employee document row, **When** clicking Download | Calls Axios `{ responseType: 'blob' }` with Bearer JWT and triggers browser file save |

---

## 9. Security, Caching & Phased Evolution Alignment

1. **Client Token Hygiene & Auto-Logout:** Never embed JWT secrets or hardcoded credentials in Vite bundle env vars. On any `401 Unauthorized` response from non-auth endpoints, `createHttpClient` clears auth state, resets `queryClient.clear()`, and routes to `/login?expired=1` cleanly (once `/api/auth/refresh` ships in Phase 3+, the interceptor adds a single-flight Promise lock queue to retry failed calls seamlessly).
2. **File Download & Render Safety:** Employee documents are fetched exclusively via authenticated Axios blob requests (`URL.createObjectURL` + cleanup revoke). Feed images/videos use defensive `onError` fallback rendering while `MediaService` static serving is finalized.
3. **Phased Architectural Roadmap Sync:**
   * **Phases 1–2 (`JustFlow` Core Launch):** Direct `employeeHttp` (`:7208`) + `mediaHttp` (`:7286`) clients; Home uses `POST /api/attendence/list` filtered to today's date + `GET /api/post/feed`.
   * **Phase 3+ (Post-Phase 2 Backend Sync):** Wire `GET /api/attendence/{id}/today`, silent JWT `/api/auth/refresh`, enriched Employee Org badges (`Department`/`Branch`/`Designation`), Manager Team view, Media edit/comment delete + author hydration, and switch `VITE_*_API_URL` behind `Empo.ApiGateway` (YARP).
