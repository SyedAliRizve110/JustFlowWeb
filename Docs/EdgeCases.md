# JustFlow × EmpoAPI — Edge-Case Catalog, Mitigations & Verification Matrix

**Document Version:** `2.0.0`  
**Scope:** Runtime Edge Cases across `JustFlowWeb` (`React 18 + Vite JS`, Desktop & Mobile) and `EmpoAPI` (`EmployeeService` & `MediaService`)  
**Companion Docs:** [api-reference.md](./api-reference.md) · [Architecture.md](./Architecture.md) · [ImplementationPlan.md](./ImplementationPlan.md) · [EmpoAPI Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md)

> **v2.0.0 Cleanup Note:** Obsolete pre-fix blockers (*missing refresh/logout/change-password endpoints*, *unverified forgot-password*, *unmounted `/files` local static URLs*, *Cloudinary PDF 401 blocks*, and *null `GetEmployeeId()` 500 crashes*) are resolved and retired from this catalog.

---

## 1. Edge-Case Domain Taxonomy (`v2.0.0`)

```text
EDGE CASES & FAILURE DOMAINS (JustFlow × EmpoAPI v2.0.0)
├── 1. Authentication, Single-Flight Refresh, OTP & RBAC Parity
│   ├── 1.1. Parallel 401 Flood -> Single-Flight /api/auth/refresh-token Mutex
│   ├── 1.2. Revoked Refresh Tokens After ChangePassword / ForgotPassword
│   ├── 1.3. 2-Step OTP Reset (Anti-Enumeration, 10m TTL & 3-Attempt Lockout)
│   ├── 1.4. Stale MediaService JWT Claims vs 403 Permission Boundary
│   └── 1.5. Backend Route/Permission Spelling ("Attendence.*") & Multi-Tab Sync
├── 2. Ownership & Hierarchy Guards (OwnershipGuard.cs)
│   ├── 2.1. Strict Self-Only ClockIn/Out (403 Even for Admins)
│   ├── 2.2. Self-Approval / Self-Rejection Lock (EnsureCanApproveOrReject)
│   └── 2.3. Action + ManageAny Permission Pairing Across Profile & Attendance
├── 3. Home Attendance, Timezones & Unclosed Shifts
│   ├── 3.1. UTC ClockIn/ClockOut Times vs Server Local Date & Negative Skew
│   ├── 3.2. Weekend Lockout (Saturday / Sunday 400 BAD_REQUEST)
│   ├── 3.3. Empty 200 OK Body on clockIn / clockOut
│   ├── 3.4. Rapid Double-Click Causing 409 Conflict
│   └── 3.5. Previous-Day Unclosed Active Session & Mobile Sleep Timer Drift
├── 4. Cloudinary Media Feed & Employee Documents (MediaService)
│   ├── 4.1. Max 3 Files/Post (400), 50MB vs 10MB Boundaries (413/400) & 0-Byte Guard
│   ├── 4.2. Blank PostedByName/CommentedByName Until Track 2A Service Discovery
│   ├── 4.3. Optimistic Like Race Conditions & Comment Duplicate Submits
│   └── 4.4. Protected Document Download via Axios Blob & Revoke Cleanup
├── 5. Leaves, Balances & Holidays Integrity
│   ├── 5.1. Zero Working Days Range & Half-Day Single-Date Lock
│   ├── 5.2. Cross-Year Leave Ranges (Dec 31 -> Jan 1) & Overlap 409 State Retention
│   ├── 5.3. Balance Re-Sync on Approve/Cancel, Multi-Pending Over-Draw & Past Leave Cancel
│   └── 5.4. Past Holiday Mutation Locks & 1x/Year Balance Initialization 409
├── 6. Employees, Org Structure & RBAC Backend Quirks
│   ├── 6.1. Empty Employee Bank Returning HTTP 404 Not Found
│   ├── 6.2. PUT /api/employee Nested IDs & Part-1 Org-FK Preservation
│   ├── 6.3. Mixed Client vs Server Pagination & Sanitized search: ""
│   ├── 6.4. Org Assignment & Update Quirks (employeesId, Branch ManagerId, Dept ManagerId)
│   └── 6.5. Role Permission Matrix Pre-Hydration Timing (Track 2B)
└── 7. Mobile Responsiveness, Viewport Guards & Master Defense Matrix
```

---

## 2. Authentication, Single-Flight Refresh, OTP & RBAC Parity

### 2.1. Concurrent `401` Flood -> Single-Flight `/api/auth/refresh-token` Mutex
* **Scenario:** Access tokens expire after **30 minutes**. On Home load or idle resume, `useTodayAttendance`, `useMediaFeed`, and `useLeaveBalances` fire concurrently and all return `HTTP 401` within 20ms. Because `POST /api/auth/refresh-token` rotates tokens (`RemoveRefreshTokenAsync`), firing 3 parallel refresh requests guarantees 2 of them fail with `"Invalid refresh token."`, falsely logging the user out!
* **Mitigation:**
  - Implement a single in-flight `refreshPromise` mutex inside `src/shared/api/createHttpClient.js` shared by **both** `employeeHttp` and `mediaHttp`:
    ```javascript
    let refreshPromise = null;
    async function refreshAccessTokenSingleFlight(refreshToken, onRefreshSuccess, onLogoutOnce) {
      if (!refreshPromise) {
        refreshPromise = refreshTokenApi(refreshToken)
          .then((session) => {
            onRefreshSuccess(session);
            return session.accessToken;
          })
          .catch((err) => {
            onLogoutOnce();
            throw err;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }
      return refreshPromise;
    }
    ```
  - Skip interception completely on `/api/auth/login` and `/api/auth/refresh-token`, and gate final logout fallback with a 1500ms `isLoggingOut` latch + `queryClient.clear()`.

### 2.2. Revoked Refresh Tokens After `ChangePassword` or `ForgotPassword`
* **Scenario:** `ChangePasswordCommandHandler` and `ForgotPasswordCommandHandler` call `RevokeRefreshTokensAsync(user.Id)`, deleting **all** active refresh tokens for that account (including the user's current browser tab and other open tabs).
* **Mitigation:**
  - After successful `POST /api/auth/change-password`, clear stored `refreshToken` cleanly (or prompt immediate silent credential confirmation / graceful re-login toast *"Password updated. Please sign in with your new password."*), revoke local session across tabs, and route to `/login`.

### 2.3. 2-Step Email OTP Reset (Anti-Enumeration, 10m TTL & 3-Attempt Lockout)
* **Scenario:** User requests password reset via `POST /api/auth/forgot-password/request-otp` then submits `{ email, otp, newPassword }` via `PATCH /api/auth/forgot-password`.
  - Unregistered/inactive emails still return `200 OK` (anti-enumeration).
  - Entering a typo in the 6-digit OTP **3 times** invalidates the OTP (`"Too many invalid attempts. Please request a new OTP."`).
* **Mitigation:**
  - Preserve `email` across Step 1 -> Step 2 in `ForgotPasswordModal.jsx`, show a 60-second `"Resend OTP"` cooldown timer cleanly, track local attempt hint on `400`, and if 3-attempt lockout triggers, reveal a 1-click `"Send New OTP"` action without clearing the typed password prematurely.

### 2.4. Stale `MediaService` JWT Claims vs `403 FORBIDDEN`
* **Scenario:** Admin updates a role's permissions while a user holds an active access token. Because `MediaService` validates `[HasPermission]` solely from JWT claims (no DB lookup), stale tokens get `403`. Meanwhile, `POST /api/auth/refresh-token` **reloads fresh permissions from DB**.
* **Mitigation:**
  - **Never** log a user out on `403 FORBIDDEN` — render a clean permission notice instead.
  - Display a subtle hint when Admins edit Role Permissions: *"Users receive updated permissions on token refresh or next sign-in."*

### 2.5. Route/Permission Spelling & Multi-Tab Sync
* **Scenario:** Hardcoding `"Attendance.ClockIn"` or `"EmployeeDocument.Upload"` causes `403` because backend uses `"Attendence.ClockIn"` and `"Document.Upload"`. Simultaneously logging out in Tab 1 can leave sensitive data cached in Tab 2.
* **Mitigation:**
  - Import permission strings strictly from `src/app/permissions.js` synced 1:1 with `MediaPermissions.cs`, `EmployeePermissions.cs`, and `Permissions.cs`.
  - Invoke `queryClient.clear()` on login and logout and subscribe to `window.addEventListener('storage', ...)` to mirror cross-tab sign-outs immediately.

---

## 3. Ownership & Hierarchy Guards (`OwnershipGuard.cs`)

### 3.1. Strict Self-Only Attendance (`EnsureSelf`)
* **Scenario:** An HR Admin opens another employee's profile or tries to trigger `ClockIn` / `ClockOut` for someone else.
* **Mitigation:** `ClockInCommandHandler` and `ClockOutCommandHandler` strictly enforce `OwnershipGuard.EnsureSelf` with **no** Admin bypass. Only render Clock In/Out controls when `employeeId === currentUser.employeeId`.

### 3.2. Blocking Self-Approval / Self-Rejection (`EnsureCanApproveOrReject`)
* **Scenario:** A Manager or Admin with `LeaveRequest.ManageAny` sees their own `Pending` leave request inside `TeamApprovalsList` or `LeaveRequestsTable` and clicks `[Approve]`.
* **Risk:** Backend throws `403 FORBIDDEN ("You cannot approve or reject your own leave request.")`.
* **Mitigation:** Use `canActOnLeaveRequest(leave, currentUser)` from `shared/auth/ownership.js` (`leave.employeeId !== currentUser.employeeId && leave.status === 1`), hiding `[Approve]` / `[Reject]` controls whenever viewing one's own request.

### 3.3. Pairing Action Permissions With `*.ManageAny` Overrides
* **Scenario:** An employee holds `EmployeeBank.Get` (for self) or `Attendence.List` (for self), and attempts to view another coworker's Bank details or Attendance logs.
* **Mitigation:** Use `canAccessEmployeeResource(targetId, actionPerm, manageAnyPerm)` everywhere in UI (`EmployeeProfilePage` tabs, `LeavesPage`, `AttendancePage`). On `POST /api/attendence/list`, pass `employeeId: currentUser.employeeId` whenever `!hasPermission('Attendance.ManageAny')`.

---

## 4. Home Attendance, Timezones & Unclosed Shifts

### 4.1. UTC `TimeOnly` vs Server Local `DateOnly` & Skew Clamping
* **Scenario:** Backend persists `Date = DateOnly.FromDateTime(DateTime.Today)` while `ClockInTime`/`ClockOutTime` use `TimeOnly.FromDateTime(DateTime.UtcNow)`. Parsing without `"Z"` or slight client clock lag causes `-05:30:00` or negative timers.
* **Mitigation:** Normalize `${dateStr}T${timeOnlyStr.split('.')[0]}Z` via `dayjs.utc(...)` and clamp elapsed shift seconds via `Math.max(0, dayjs().diff(clockInMoment, 'second'))`.

### 4.2. Weekend Lockout (`Sat`/`Sun`), Empty `200 OK` & Double-Click `409`
* **Scenario:**
  - Weekend Clock-In/Out throws `400 BAD_REQUEST`.
  - `POST /api/attendence/clockIn` and `/clockOut` return `200 OK` with **0-byte empty body**.
  - Rapid double-tapping fires a second request yielding `409 CONFLICT ("Session is already active.")`.
* **Mitigation:**
  - Disable Clock button with `"Weekday Only"` notice on client Sat/Sun (while retaining `400` inline message handling for TZ edge cases).
  - Return `null` in `attendance.api.js` (never parse `.id`).
  - Disable while `isPending` and recover cleanly on `409` by invalidating `queryKeys.attendance.today(employeeId)`.

### 4.3. Unclosed Past Sessions & Mobile Sleep Timer Drift
* **Scenario:** Mobile browsers throttle `setInterval` during tab sleep, freezing naive `seconds + 1` counters. Also, pre-Track-2A `POST /api/attendence/active-employee` returns `Status == 0` across **all historical dates** (surfacing yesterday's forgotten clock-out alongside today's active colleagues).
* **Mitigation:**
  - Compute elapsed seconds from `Date.now() - clockInEpochMs` + `document.addEventListener('visibilitychange', recompute)` inside `useClockTimer`.
  - Label past rows where `status === 0 && date < todayYYYYMMDD` as `"Missed Clock-Out"` (amber badge), and pass `date: todayYYYYMMDD` on `active-employee` once Track 2A lands at Sync Checkpoint 1.

---

## 5. Cloudinary Media Feed & Employee Documents

### 5.1. Attachment Count Cap (`3`), Asymmetric Sizes & Zero-Byte Validation
* **Scenario:**
  - `CreatePostCommandHandler` strictly enforces **at most 3 files** per post (`400 MEDIA_COUNT_EXCEEDED`).
  - Posts allow Images (`jpeg`, `png`, `gif`) & Videos (`mp4`, `quicktime`, `webm`) up to **50 MB** (`413 MEDIA_SIZE_EXCEEDED`), whereas Documents allow `pdf`, `jpeg`, `png`, `doc`, `docx` up to **10 MB** (`400 BAD_REQUEST`).
  - Uploading a `0`-byte file pre-Part-1 throws `BadHttpRequestException` (`500`).
* **Mitigation:** Synchronously run `validatePostMedia(files)` (`files.length <= 3`, `size > 0`, `size <= 50MB`, MIME whitelist) and `validateDocumentFile(file)` (`size > 0`, `size <= 10MB`, MIME whitelist) inside `shared/lib/fileValidators.js` before issuing Axios uploads.

### 5.2. Blank Author Names (`PostedByName` / `CommentedByName`) Until Sync Checkpoint 1
* **Scenario:** Prior to Track 2A Consul Service Discovery hydration, `CreatePost`, `GetFeed`, `AddComment`, and `GetComments` return `postedByName: ""` / `commentedByName: ""` *(Part 1 guarantees valid `userId = post.UserId` on creation)*.
* **Mitigation:** In Phase 2, optimistically attach `currentUser.fullName` after `CreatePost`/`AddComment` and render `item.postedByName || resolveLocalUser(item.userId) || 'Team Member'`. At Sync Checkpoint 1 (`Task 2.7`), switch cleanly to server-hydrated author names.

### 5.3. Optimistic Likes, Cloudinary Media Error Fallback & Document Blob Downloads
* **Mitigation:**
  - Lock per-`postId` while Like mutation is pending and roll back optimistically on error (`onError`).
  - Wrap Cloudinary `<img>` / `<video>` elements inside `<ResilientMedia />` with `onError` UI fallback so transient offline/CDN failures never break card layout.
  - Download employee documents strictly via `mediaHttp.get(url, { responseType: 'blob' })` + `URL.createObjectURL` + `finally { URL.revokeObjectURL(...) }`. (PDF & ZIP delivery via Cloudinary is verified working.)

---

## 6. Leaves, Balances & Holidays Integrity

### 6.1. Zero Working Days, Half-Day Lock & Same-Year Check
* **Scenario:** Range overlaps only weekends/holidays (`workingDays === 0`), Half-Day spans multiple days (`400`), or leave crosses Dec 31 -> Jan 1 (`StartDate.Year != EndDate.Year` — blocked in Part 1 to avoid balance misallocation).
* **Mitigation:**
  - Auto-call `GET /api/leave-request/calculate-days` (debounced ~200ms) on date/half-day change; disable Submit when `workingDays === 0` or `isPaid && available < workingDays`.
  - When `isHalfDay` toggles `true`, lock `endDate = startDate`.
  - If `startDate.slice(0, 4) !== endDate.slice(0, 4)`, show helper message *"Please submit separate requests per calendar year."*

### 6.2. Overlapping `409`, Multi-Pending Over-Draw & Approve/Cancel Cache Sync
* **Mitigation:**
  - Preserve form state on `409 CONFLICT` / `400` in `ApplyLeaveDrawer`.
  - `Approve` & `Cancel` mutations MUST invalidate **both** `queryKeys.leaves.requestsRoot` AND `queryKeys.leaves.balancesRoot`.
  - Part 1 guarantees `Approve` re-checks paid leave balance and blocks non-HR users from cancelling already-started past `Approved` leaves; surface friendly API alert banners cleanly.

### 6.3. One-Time Yearly Balance Initialization & Past Holidays
* **Mitigation:** On `POST /api/leave-balance/initialize` `409 ALREADY_EXISTS`, offer a secondary CTA opening the individual `"Add Balance for New Joiner"` modal (`POST /api/leave-balance`). Disable holiday Edit/Delete rows when `holiday.date < todayYYYYMMDD`.

---

## 7. Employees, Org Structure & RBAC Backend Quirks

### 7.1. Empty Bank Profile `404` & `PUT /api/employee` Nested IDs
* **Mitigation:**
  - In `useEmployeeBank`, configure `retry: (count, err) => err?.status !== 404 && count < 2` and treat `404` cleanly as `{ bankDetails: null, isEmpty: true }` so Profile Bank tab enters `"Add Bank Details"` mode.
  - Always hydrate Employee/Branch edit forms from `GET .../{id}` and preserve `id`, `addressId`, `address.id`, `phone.id`, `isActive` (and remember `PUT /api/employee` Org-FK preservation lands in **Part 1**).

### 7.2. Mixed Server vs Client Paging & Sanitized Search Strings
* **Mitigation:** Wrap `<DataTable mode="client" | "server" />` according to [api-reference.md §3.4](./api-reference.md#34-server-side-pagination-matrix) (upgrading Org/LeaveType/RBAC tables from `"client"` -> `"server"` at Sync Checkpoint 2 after Track 2B). Always sanitize `search: (q ?? '').trim()` before sending list requests.

### 7.3. Organization & RBAC Endpoint Traps (`Track 2A / 2B`)
* **Asymmetric Array Keys:** `POST /api/branch/assign-employee` expects `employeeId: Guid[]` *(and ignores `managerId?` — call `POST /api/branch/assign-manager` instead)*, while `POST /api/department/assign-employee` expects `employeesId: Guid[]` plural.
* **`PUT /api/department` Non-Nullable `ManagerId` & Missing `await`:** Until Track 2A lands, Department Edit ensures an active manager is selected (non-empty `Guid`) and waits slightly before re-querying employee assignment lists.
* **RBAC Permission Matrix Timing:** `RolePermissionMatrix` consumes Track 2B's enriched `GET /api/role/{id}` (`permissions[]`) and atomic `PUT /api/role/{id}/permissions` at **Phase 4** (after **Sync Checkpoint 2**), ensuring checkboxes hydrate accurately from live DB assignments.

---

## 8. Mobile Responsiveness & Master Defense Matrix (`v2.0.0`)

### 8.1. Viewport & Network Mutation Safety (`< 768px`)
* `<DataTable />` switches cleanly from multi-column tables to stacked **Mobile Summary Cards** below `768px`.
* `<FormDrawer />` locks `h-[100dvh]` with sticky header/footer so mobile soft keyboards never bury `[Submit]`.
* Global `QueryClient` enforces `retry: false` on all mutations so spotty cellular links never duplicate clock-ins, posts, or leave applications.

### 8.2. Master Edge-Case Verification Matrix (`v2.0.0`)

| Domain | Scenario | Defense Strategy | Target Automated Test |
| :--- | :--- | :--- | :--- |
| **Auth Refresh** | 3 parallel `401` calls | Single-flight `refreshPromise` calling `POST /api/auth/refresh-token` once | `AuthInterceptor.test.jsx`: 3 concurrent `401`s -> 1 refresh call + 3 retried `200`s |
| **Auth Revoke** | Refresh fails or `ChangePassword` revokes tokens | Logout latch clears cache + broadcasts cross-tab storage sync once | `AuthContext.test.jsx`: expired refresh logs out once & clears QueryCache |
| **OTP Reset** | 3 failed OTP entries | Preserves `email`, disables spam resend, offers `"Send New OTP"` | `ForgotPasswordModal.test.jsx`: Step 1 -> Step 2, 3 bad attempts handled |
| **Ownership** | Admin views other's Attendance / Own Leave | `EnsureSelf` disables foreign Clock; `canActOnLeaveRequest` hides self Approve/Reject | `TeamApprovalsList.test.jsx`: own pending leave renders no Approve/Reject CTAs |
| **Attendance** | Weekend / Empty `200` / Double-click `409` / Sleep | Weekday check, `void` response handling, `isPending` lock, epoch `visibilitychange` | `TodayAttendanceWidget.test.jsx` + `useClockTimer.test.js` |
| **Media Upload** | `> 3` files, `0`-byte, `> 50 MB`, Blank Author | Synchronous `fileValidators.js`, `"Team Member"` fallback pre-Sync 1, `<ResilientMedia />` | `fileValidators.test.js` + `PostCard.test.jsx` (optimistic like rollback + `onError`) |
| **Documents** | Auth PDF/ZIP download via Cloudinary | Axios `{ responseType: 'blob' }` + `URL.revokeObjectURL` | `DocumentsTab.test.jsx`: asserts Bearer header Blob download |
| **Leaves** | `0` working days, Half-day, Cross-year, `409` | Live `calculate-days`, `endDate = startDate` lock, form retention, dual cache invalidation | `ApplyLeaveDrawer.test.jsx` + `LeavesSync.test.jsx` |
| **Bank & Org** | Bank `404`, `employeesId` vs `employeeId` | Suppress `404` retry -> Add Bank CTA; strict `org.api.js` key mapping | `BankDetailsTab.test.jsx` + `org.api.test.js` |
| **Mobile UI** | `390×844` Home stack & horizontal overflow | Attendance top hero + card tables + `scrollWidth <= innerWidth` | `Playwright` `mobile-home.spec.js` (`>= 44×44px` tap targets) |
