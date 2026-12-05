# JustFlow × EmpoAPI — Edge-Case Catalog, Mitigations & Testing Verification

**Document Version:** `1.0.0`  
**Scope:** Full-Stack Runtime Edge Cases across `JustFlow` Frontend (`React + Vite JS`, Desktop & Mobile) and `EmpoAPI` Backend (`EmployeeService` & `MediaService`)  
**References:** [api-reference.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Docs/api-reference.md) · [Architecture.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Docs/Architecture.md) · [Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md)

---

## 1. Comprehensive Edge-Case Domain Taxonomy

```text
EDGE CASES & FAILURE DOMAINS (JustFlow × EmpoAPI)
├── 1. Authentication, JWT & Cross-Service Authorization
│   ├── 1.1. 30-Min Access Token Expiry Without Active Refresh Endpoint (Phases 1-2)
│   ├── 1.2. Concurrent 401 Flood on Parallel Home Requests
│   ├── 1.3. Stale JWT Permission Claims on MediaService After Role Update
│   ├── 1.4. Backend Route / Permission Spelling Quirks ("Attendence.*", DepartmentController)
│   └── 1.5. Multi-Tab Logout & User Switch Cache Contamination
├── 2. Home Attendance, Clock-In/Out & Timezone Traps
│   ├── 2.1. UTC ClockInTime/ClockOutTime vs Local Date & Midnight Crossings
│   ├── 2.2. Weekend Lockout (Saturday / Sunday 400 BAD_REQUEST)
│   ├── 2.3. Empty 200 OK Body on clockIn / clockOut
│   ├── 2.4. Rapid Double-Click Causing 409 Conflict / 422 Invalid Operation
│   └── 2.5. Previous-Day Unclosed Active Session & Mobile Sleep Timer Drift
├── 3. Media Feed & Employee Documents (MediaService)
│   ├── 3.1. Zero-Byte File Upload Triggers Unhandled 500 Instead of 400
│   ├── 3.2. File Size & MIME Boundaries (50 MB Feed Media vs 10 MB Documents)
│   ├── 3.3. Blank Author Names & Empty UserId on CreatePost Response
│   ├── 3.4. Broken / Unmounted Static Media URLs (http://localhost:7208/files)
│   ├── 3.5. Optimistic Like Race Conditions & Comment Duplicate Submits
│   └── 3.6. Protected Document Download Fails via <a href> & Cross-Employee 403
├── 4. Leaves, Holidays & Working-Day Integrity
│   ├── 4.1. Zero Working Days Range (Weekends + Holidays Only)
│   ├── 4.2. Half-Day Toggle Combined With Multi-Day Range
│   ├── 4.3. Overlapping Pending/Approved Leave Requests (409 CONFLICT)
│   ├── 4.4. Leave Balance Reversal Cache Sync on Approve / Cancel & Yearly Init Lock
│   └── 4.5. Past Holiday Mutation Rejections (Create / Update / Delete)
├── 5. Employees, Profile Sub-Resources & Organization CRUD
│   ├── 5.1. Empty Employee Bank Details Returning HTTP 404 Not Found
│   ├── 5.2. Full-Object Replacement Trap on PUT /api/employee
│   ├── 5.3. Mixed Server-Side vs Client-Side Pagination & Search Undefined Strings
│   └── 5.4. Asymmetric JSON Keys Across Org Assign Endpoints
├── 6. Mobile Responsiveness, Viewport & Concurrency UX
│   ├── 6.1. Wide HR Tables Overflowing Mobile Screens (< 768px)
│   ├── 6.2. Mobile Virtual Keyboard Obscuring Drawer Action Buttons (100dvh)
│   └── 6.3. Slow Network Retries Causing Duplicate Mutations
└── 7. Automated Edge-Case Testing Strategy & Verification Matrix
```

---

## 2. Authentication, JWT & Cross-Service Authorization

### 2.1. 30-Minute Access Token Expiry Without Active `/api/auth/refresh` (Phases 1–2)
* **Scenario:** `JwtServices.cs` issues access tokens valid for **30 minutes**. Although `LoginResponse` returns a 7-day `refreshToken`, `POST /api/auth/refresh` is scheduled post-Phase 2. A user leaves JustFlow Home open for 35 minutes and clicks `Clock In` or `Like`.
* **Risk:** API calls return `401 Unauthorized` and the user silently hits broken UI actions or stuck spinners.
* **Mitigation:**
  - Read `accessTokenExpiresAt` on login and optionally show a subtle session expiry warning at `T - 2 min`.
  - In `createHttpClient.js`, intercept HTTP `401` on all non-`/api/auth/login` calls: clear persisted auth, purge React Query cache (`queryClient.clear()`), and redirect to `/login?sessionExpired=1`.
  - **Phase 3+ Upgrade:** Swap interceptor into a single-flight `refreshPromise` queue to renew tokens silently once `/api/auth/refresh` lands.

### 2.2. Concurrent `401` Flood on Parallel Home Requests
* **Scenario:** On `/` Home load with an expired token, `useTodayAttendance`, `useMediaFeed`, and `useLeaveBalances` fire simultaneously and return three `401` responses within 20ms.
* **Risk:** Interceptor fires `logout()`, `toast.error("Session expired")`, and `navigate('/login')` three times in a row.
* **Mitigation:**
  - Gate the interceptor with an in-memory module boolean (`isRedirectingOn401`):
    ```javascript
    let isLoggingOut = false;
    export function handleUnauthorizedOnce(onLogout) {
      if (isLoggingOut) return;
      isLoggingOut = true;
      onLogout();
      setTimeout(() => { isLoggingOut = false; }, 1500);
    }
    ```

### 2.3. Stale JWT Permission Claims on `MediaService` After Admin Role Edits
* **Scenario:** An Admin grants or revokes `Post.Moderate` or `Document.Manage` via `RoleController` while a target employee already has an active JWT.
* **Risk:** `MediaService` validates `[HasPermission(...)]` purely from the JWT `"permission"` claims without querying the database (`MediaService/Startup.cs`). UI buttons appear or fail with `403` inconsistently until the user re-authenticates.
* **Mitigation:**
  - Display an explicit info banner on Role Permission save: *"Role permissions updated. Active users will receive updated access on their next sign-in."*
  - Treat any `403 FORBIDDEN` response as a friendly permission alert — **never** log the user out on `403` (only on `401`).

### 2.4. Backend Permission String & Route Quirks
* **Scenario:** Developers naturally type `"Attendance.ClockIn"` or `"Department.List"` when adding UI guards for Attendance or Department endpoints.
* **Risk:** UI hides valid features or displays buttons that trigger `403` because backend uses `"Attendence.ClockIn"` (with `e`) and `DepartmentController.GetDepartmentListAsync` checks `Department.Get` while `department-employee-list` checks `Department.List` (`GET /api/department/{id}` has no `[HasPermission]` attribute).
* **Mitigation:**
  - Never hardcode permission strings inside components. Import strictly from `src/app/permissions.js` generated directly from [Permissions.cs](file:///c:/Users/aliri/source/repos/EmpoAPI/Empo.EmloyeeService.Api/Authorization/Permissions.cs) and [MediaPermissions.cs](file:///c:/Users/aliri/source/repos/EmpoAPI/Empo.MediaService.Api/Authorization/MediaPermissions.cs).

### 2.5. Multi-Tab Logout & Cross-User Cache Contamination
* **Scenario:** User A logs out (or User B logs in) in Tab 1 while Tab 2 still holds User A's React Query in-memory cache (`TodayAttendance`, `EmployeeBank`, `LeaveBalance`).
* **Risk:** Tab 2 momentarily renders User A's sensitive salary/bank details after login changes.
* **Mitigation:**
  - Run `queryClient.clear()` unconditionally inside both `login()` and `logout()`.
  - Listen to `window.addEventListener('storage', ...)` so auth token removal/change in one tab synchronizes immediately to all open tabs.

---

## 3. Home Attendance, Clock-In/Out & Timezone Traps

### 3.1. UTC Clock Times vs. Server Local Date (`DateTime.UtcNow` vs `DateTime.Today`)
* **Scenario:** `ClockInCommandHandler.cs` stores `Date = DateOnly.FromDateTime(DateTime.Today)` (server local date) while `ClockInTime = TimeOnly.FromDateTime(DateTime.UtcNow)`. Around late night/early morning in positive/negative UTC offsets (e.g., IST `+05:30` before `05:30 AM`), local browser date and server UTC `TimeOnly` can appear offset or produce negative naive deltas if parsed without `"Z"`.
* **Risk:** Live Home shift timer shows `-05:30:00`, `NaN:NaN:NaN`, or "Invalid Date", or misses today's active session.
* **Mitigation:**
  - Always treat `clockInTime` / `clockOutTime` as **UTC** and render in local time via `dayjs.utc`:
    ```javascript
    export function parseAttendanceTimestamp(dateStr, timeOnlyStr) {
      if (!dateStr || !timeOnlyStr || timeOnlyStr.startsWith('00:00:00') && !timeOnlyStr.includes('.')) {
        // Guard carefully: verify session status !== 0 before treating midnight as unset
      }
      const normalizedTime = timeOnlyStr.split('.')[0]; // HH:mm:ss
      return dayjs.utc(`${dateStr}T${normalizedTime}Z`);
    }
    ```
  - Clamp elapsed timer at `Math.max(0, dayjs().diff(clockInMoment, 'second'))` so minor client/server clock skew (`< 60s`) never renders negative durations.
  - Note: For `POST /api/attendence/list` filter in Phases 1–2, query with local `"YYYY-MM-DD"` matching backend `DateTime.Today` (assuming local dev or UTC-aligned host), and upgrade cleanly to `GET /api/attendence/{employeeId}/today` post-Phase 2.

### 3.2. Weekend Lockout (`Saturday` / `Sunday`)
* **Scenario:** An employee opens JustFlow Home on Saturday or Sunday and taps `Clock In` or `Clock Out`.
* **Risk:** `ClockInCommandHandler` and `ClockOutCommandHandler` reject with `400 BAD_REQUEST` (`"Clock-in is only allowed on weekdays (Monday to Friday)."`). Without UI awareness, users think the button is broken.
* **Mitigation:**
  - Detect client weekday (`day === 0 || day === 6`) inside `TodayAttendanceWidget.jsx` to render a calm Aqua/Sky status badge (`"Weekend — Check-in resumes Monday"`) and disable the button proactively.
  - Keep `400 BAD_REQUEST` inline error handling active in case client timezone is Friday while server timezone is already Saturday.

### 3.3. Empty `200 OK` Response Body on `clockIn` and `clockOut`
* **Scenario:** Swagger annotates `EmployeeDto`, but `AttendenceController.cs` executes `return Ok();` (0-byte `200 OK` response).
* **Risk:** Code assuming `const { id } = await clockIn(...)` throws `TypeError: Cannot destructure property 'id' of undefined`.
* **Mitigation:**
  - Treat `clockIn` and `clockOut` responses strictly as `void` (`return null`) in `attendance.api.js`.
  - Immediately invalidate `queryKeys.attendance.today(employeeId)`, `queryKeys.attendance.list(...)`, and `queryKeys.attendance.active()` in `onSuccess`.

### 3.4. Rapid Double-Click on `Clock In` / `Clock Out`
* **Scenario:** A user on slow mobile data double-taps `[Clock In]`.
* **Risk:** First request creates the active session (`200`), second request throws `409 CONFLICT ("Session is already active.")` and pops a false error toast right after succeeding.
* **Mitigation:**
  - Set `disabled={clockMutation.isPending}` immediately on first click.
  - If `409 CONFLICT` ever reaches `clockIn`, automatically invalidate `todayAttendance` so the UI snaps straight into the synced Active Shift state rather than showing a broken state.

### 3.5. Previous-Day Unclosed Session & Mobile Sleep Timer Drift
* **Scenario:** An employee forgot to Clock Out on Thursday, then opens JustFlow on Friday morning — OR puts their mobile phone to sleep for 3 hours while clocked in.
* **Risk:** Naive `setInterval(() => setSeconds(s => s + 1), 1000)` stops incrementing in throttled/sleeping mobile tabs, showing `01h 12m` after 4 hours. Meanwhile, Thursday's unclosed record shows `clockOutTime: "00:00:00"`, `status: 0` in Monthly Logs.
* **Mitigation:**
  - Compute elapsed seconds dynamically inside `useClockTimer` using `Date.now() - clockInEpochMs` + attach a `document.addEventListener('visibilitychange', recomputeNow)` listener so waking the mobile browser updates instantly.
  - In Attendance History tables, highlight rows where `status === 0` AND `date < todayYYYYMMDD` as `"Missed Clock-Out"` (amber pill) instead of displaying `"12:00 AM"` or `"Active"` forever.

---

## 4. Media Feed & Employee Documents (`MediaService`)

### 4.1. Zero-Byte File Upload Triggers HTTP `500` Instead of `400`
* **Scenario:** User picks an empty `0`-byte file in `PostComposer` (`MediaService.cs` throws `BadHttpRequestException`, which is not an `AppException`, so `GlobalExceptionMiddleware` falls into `default -> 500 INTERNAL_SERVER_ERROR`).
* **Risk:** Server logs noisy 500 errors and user sees `"An unexpected error occurred"` instead of clear guidance.
* **Mitigation:**
  - Reject `file.size === 0` synchronously inside `shared/lib/fileValidators.js` before appending to `FormData`:
    ```javascript
    if (!file || file.size === 0) {
      return { valid: false, reason: `"${file?.name || 'File'}" is empty (0 bytes) and cannot be uploaded.` };
    }
    ```

### 4.2. Asymmetric File Size & MIME Rules (`Posts` vs `Documents`)
* **Scenario:** User attempts to upload a `PDF` to the Home Media Feed or a `20 MB` `MP4` video to Employee Documents.
* **Risk:** `MediaService` allows **only Images (`jpeg`, `png`, `gif`) and Videos (`mp4`, `quicktime`, `webm`) up to 50 MB**, whereas `DocumentService` allows **only `pdf`, `jpeg`, `png`, `doc`, `docx` up to 10 MB**. Unchecked client pickers fail slowly after uploading megabytes over mobile data.
* **Mitigation:**
  - Pass distinct `accept` attributes on `<input type="file" />` AND run exact client pre-flight checks in `validatePostMedia(files)` and `validateDocumentFile(file)` matching `MediaService.cs` & `DocumentService.cs` constants byte-for-byte.

### 4.3. Missing Author Name & Empty `UserId` on `CreatePost` Response
* **Scenario:** Currently in `MediaService.cs`, `PostedByName`, `CommentedByName`, and `CreatePost.UserId` assignment lines are commented out, returning `postedByName: ""` and `userId: "00000000-0000-0000-0000-000000000000"` on creation.
* **Risk:** Newly published posts on JustFlow Home appear with blank headers (`""`), missing avatars, or broken self-delete button checks (`post.userId === currentUser.userId` evaluates `false`).
* **Mitigation:**
  - Inside `usePostActions.js` (`createPost` `onSuccess`), patch the returned `PostModel` optimistically with `userId: currentUser.userId` and `postedByName: currentUser.fullName`, then trigger background feed invalidation.
  - On `PostCard.jsx` & `CommentSection.jsx`, apply a safe resolver (`resolveAuthorName(item.userId, item.postedByName)`) falling back cleanly to `"Team Member"` until post-Phase 2 `MediaService` hydration is enabled.

### 4.4. Broken Static Media URLs in Feed (`LocalFileStorageService`)
* **Scenario:** `LocalFileStorageService.cs` constructs media URLs defaulting to `http://localhost:7208/files/...`, while `MediaService/Startup.cs` does not mount `UseStaticFiles` for `storage/`.
* **Risk:** `<img>` or `<video>` tags throw broken-icon errors or browser console errors, breaking post card visual spacing especially on narrow mobile screens.
* **Mitigation:**
  - Wrap post media inside `<ResilientMedia />` with an `onError` state transition displaying a clean Aqua placeholder frame (`"Media preview unavailable"` + filename) rather than collapsing layout height or throwing uncaught errors.

### 4.5. Optimistic Like Toggle & Rapid Comment Duplication
* **Scenario:** User taps the heart icon twice rapidly on mobile or clicks Comment submit twice while API is slow.
* **Risk:** Like counter drifts (`+2` on UI while DB toggles `true -> false = 0`) or identical duplicate comments get created.
* **Mitigation:**
  - Inside `useLikeMutation`, use TanStack Query `onMutate` cancellation + immutable rollback context (`previousFeed`), and coalesce / lock per-`postId` while `isPending`!
  - Reset comment input on optimistic submit OR disable submit button with `isPending` until `AddComment` resolves.

### 4.6. Authenticated Document Download & Cross-Employee `403`
* **Scenario:** Developer renders `<a href=".../api/employee/{id}/document/{docId}/download" download>` directly on a document row, or a non-HR employee navigates manually to `/employees/{otherId}` Documents tab.
* **Risk:** Clicking `<a href>` sends no `Authorization: Bearer` header (`401 Unauthorized` raw browser JSON page); viewing another employee's docs hits `403 FORBIDDEN`.
* **Mitigation:**
  - Download strictly via `mediaHttp.get(url, { responseType: 'blob' })`, create a temporary `URL.createObjectURL(blob)`, trigger download cleanly, and invoke `URL.revokeObjectURL` inside a `finally` block.
  - Hide Documents & Bank tabs when `!isSelf && !hasPermission('Document.Manage')` (with a friendly `EmptyState` if direct-URL accessed).

---

## 5. Leaves, Holidays & Working-Day Integrity

### 5.1. Date Range Containing Zero Working Days (`workingDays === 0`)
* **Scenario:** Employee selects Saturday–Sunday OR a single public Holiday date in `ApplyLeaveDrawer`.
* **Risk:** `ApplyLeaveRequestCommandHandler` rejects with `400 BAD_REQUEST ("Selected date range contains no working days (only weekends or holidays).")`.
* **Mitigation:**
  - Trigger `GET /api/leave-request/calculate-days` automatically (debounced ~200ms) whenever `startDate`, `endDate`, or `isHalfDay` changes.
  - When `calculation.workingDays === 0`, show an inline breakdown pill (`Calendar: 2 · Weekend/Holiday: 2 · Chargeable: 0`) and keep Submit disabled.

### 5.2. Half-Day Leave Combined With Multi-Day Range
* **Scenario:** Employee toggles `"Half Day"` and picks `Start: Dec 10` -> `End: Dec 12`.
* **Risk:** Backend throws `400 BAD_REQUEST ("Half-day leave can only be applied for a single day.")`.
* **Mitigation:**
  - When `isHalfDay` switches to `true`, automatically sync `endDate = startDate` and make `endDate` read-only until `"Half Day"` is unchecked.

### 5.3. Overlapping Dates (`409 CONFLICT`) & Balance Re-sync After `Approve` / `Cancel`
* **Scenario:** Employee applies for dates overlapping an existing Pending/Approved leave, OR Manager approves / Employee cancels an Approved leave while balances are cached on Home and Leaves pages.
* **Risk:**
  - Clearing the Apply Leave form on `409` forces the user to re-type their reason and dates.
  - Forgetting to invalidate `['leaveBalances']` after `approve` or `cancel` displays stale `available` days!
* **Mitigation:**
  - Keep form inputs intact on mutation error (`400` / `409`); display API `message` inline above the drawer footer.
  - On `approve` and `cancel` `onSuccess`, invalidate **both** `queryKeys.leaves.requestsRoot` AND `queryKeys.leaves.balancesRoot`.

### 5.4. Past-Date Holiday Lockouts & One-Time Year Balance Initialization
* **Scenario:** HR attempts to delete/edit a holiday from last month (`date < today`), OR clicks `"Initialize 2026 Balances"` a second time mid-year.
* **Risk:** Backend rejects past-holiday mutations (`400`) and rejects duplicate year initialization (`409 ALREADY_EXISTS`, guiding HR to `POST /api/leave-balance` for new joiners).
* **Mitigation:**
  - Compare `holiday.date < todayYYYYMMDD` client-side to disable Edit/Delete actions with tooltip `"Past holidays cannot be modified"`.
  - On `"Initialize Year"` returning `409`, offer an inline secondary CTA `"Add Balance for New Joiner"` opening the individual `AddLeaveBalance` drawer.

---

## 6. Employees, Profile Sub-Resources & Organization CRUD

### 6.1. Empty Bank Profile Returns `404 NOT_FOUND`
* **Scenario:** Newly created employee opens Profile -> `Bank Details` tab (`GET /api/bank/{employeeId}`).
* **Risk:** Unlike `Education` and `WorkHistory` (which return `200 OK []`), `GetEmployeeBankQueryHandler` throws `NotFoundException` (`404`). Treating `404` as a fatal page crash locks the user out of adding bank details.
* **Mitigation:**
  - Configure `useEmployeeBank` with `retry: (count, err) => err.status !== 404 && count < 2` and map `404` explicitly to `{ bankDetails: null, isEmpty: true }`, switching `BankDetailsTab` into `"Add Bank Details"` mode (`POST /api/bank`).

### 6.2. `PUT /api/employee` Destructive Overwrite Without Nested IDs
* **Scenario:** Editing an employee's phone number sends only `{ id, firstName, ..., phone: { number } }` without `addressId`, `address.id`, `phone.id`, or `isActive`.
* **Risk:** `EmployeeRepository.UpdateEmployee` maps `EmployeeModel` directly over `EmployeeEntity` (`_mapper.Map<EmployeeEntity>(request)`), risking EF key conflicts or resetting `IsActive = false`!
* **Mitigation:**
  - Always hydrate `UpdateEmployee` forms using `GET /api/employee/{id}` first and spread `{ ...existingEmployee, ...editedFields }` so `id`, `addressId`, `address.id`, `phone.id`, and `isActive` remain intact.

### 6.3. Mixed Pagination Modes & `"undefined"` LIKE Searches
* **Scenario:** Table triggers `POST /api/employee/list` or `POST /api/branch/list` with `search: undefined` or passes `pageNumber: 2` expecting server slicing.
* **Risk:** Backend repositories without `.Skip()/.Take()` return **all** records on every call, and undefined fields break `search` filtering.
* **Mitigation:**
  - Sanitize every list request (`search: (params.search ?? '').trim()`) in `*.api.js`.
  - Pass `mode="server"` on `<DataTable />` ONLY for the 4 server-paginated endpoints (`leave-balance/list`, `leave-request/list`, `holiday/list`, `post/feed`), and `mode="client"` for all other list endpoints (see [api-reference.md §3.4](file:///c:/Users/aliri/source/repos/EmpoAPI/Docs/api-reference.md#34-server-side-pagination-support-matrix)).

### 6.4. Asymmetric JSON Keys Across Org Assignment Endpoints
* **Scenario:** Sending `{ employeeId: [...] }` to `POST /api/department/assign-employee` or `{ employeesId: [...] }` to `POST /api/branch/assign-employee`.
* **Risk:** ASP.NET model binding leaves list `null` -> NullReferenceException (`500`) in repository `.Contains(...)`!
* **Mitigation:**
  - Guard in both client UI (disable Submit when `selectedIds.length === 0`) AND map exact backend keys inside `org.api.js`:
    - `POST /api/branch/assign-employee`: `{ branchId, employeeId: selectedIds }`
    - `POST /api/department/assign-employee`: `{ departmentId, employeesId: selectedIds }`

---

## 7. Mobile Responsiveness & Master Defense Matrix

### 7.1. Responsive Viewport Guards (`< 768px`)
* **Wide Tables -> Stacked Cards:** `<DataTable />` reads `useMediaQuery('(max-width: 767px)')` and renders crisp mobile summary cards with priority fields + single action menu, eliminating awkward horizontal page scroll.
* **Keyboard-Safe Drawers (`100dvh`):** `<FormDrawer />` uses `h-[100dvh]` flex-column layout (`sticky header`, `flex-1 overflow-y-auto`, `sticky footer`) so mobile soft keyboards never bury `[Submit]` / `[Apply Leave]` buttons.
* **Non-Retrying `4xx` Mutations:** Global `QueryClient` defaults set `retry: (count, error) => error?.status >= 500 && count < 1` on queries and `retry: false` on all mutations so slow mobile flakiness never double-applies leaves or posts.

### 7.2. Master Edge-Case Defense & Testing Verification Matrix

| Category | Specific Edge Scenario | Detection Mechanism | Deterministic Defense / Fallback | Automated Test Target & Assertion |
| :--- | :--- | :--- | :--- | :--- |
| **Auth / JWT** | 30m token expires during parallel Home fetch | `401` Axios response interceptor | Single-flight logout latch (`isLoggingOut`), flush React Query cache, redirect `/login?sessionExpired=1` | **RTL + MSW (`AuthInterceptor.test.jsx`):** Mock 3 simultaneous `401`s -> `logout()` & toast trigger **exactly once** |
| **Auth / RBAC** | `MediaService` stale claim `403` after role change | HTTP `403` status code check | Show permission warning banner; keep user logged in (`logout` only on `401`) | **RTL + MSW:** Mock `403` on post delete -> asserts session stays authenticated |
| **Attendance** | Weekday-only Clock-In (`Sat`/`Sun` `400`) | Day-of-week check + `400` handler | Disable CTA with `"Weekday Only"` notice on Sat/Sun; surface API message on tz skew | **Vitest (`dateUtils.test.js`) + RTL:** Fake weekend date -> button disabled + notice visible |
| **Attendance** | `clockIn` / `clockOut` returns empty `200 OK` | Empty `res.data` check in `attendance.api.js` | Return `null` without parsing `.id`; invalidate `['attendance', 'today']` | **RTL + MSW (`HomeAttendance.test.jsx`):** `200 ""` transitions card to ticking shift timer |
| **Attendance** | Mobile tab sleep stalls `setInterval` timer | `Date.now() - epoch` + `visibilitychange` | Recalculate elapsed seconds from UTC clock-in timestamp; clamp `>= 0` | **Vitest (`useClockTimer.test.js`):** Advance fake system clock `+2h` -> timer jumps `+02:00:00` |
| **Attendance** | Rapid double-click on Clock-In | Mutation `isPending` + `409` check | Disable button immediately; on `409` force refetch today's session | **RTL:** Double click `[Clock In]` fires `POST /clockIn` **1 time only** |
| **Media Feed** | `0`-byte upload triggers backend `500` | `file.size === 0` client check | Reject synchronously in `fileValidators.js`; block API request | **Vitest (`fileValidators.test.js`):** `new File([], 'a.png')` returns error without API call |
| **Media Feed** | `postedByName: ""` & `0000-...` `userId` | Empty/default UUID check | Patch response with `currentUser` on create; fallback `"Team Member"` in UI | **RTL (`PostCard.test.jsx`):** Empty `postedByName` renders fallback label safely |
| **Media Feed** | Broken `/files` static URL on post media | `<img>` / `<video>` `onError` event | Swap broken element cleanly to `<MediaUnavailableCard />` | **RTL (`PostCard.test.jsx`):** Trigger `fireEvent.error(img)` -> fallback UI renders |
| **Documents** | Cross-user `403` & JWT Blob download | `OwnEmployeeId` check + `responseType: 'blob'` | Hide tab without `Document.Manage` or self-ID; Axios Blob + `revokeObjectURL` | **RTL + MSW (`DocumentsTab.test.jsx`):** Download invokes `createObjectURL` with Bearer token |
| **Leaves** | Zero working days / Multi-day half-day | `calculate-days` response + state sync | Lock `endDate = startDate` on half-day; disable Submit when `workingDays === 0` | **RTL (`ApplyLeaveDrawer.test.jsx`):** Half-day toggle syncs `endDate` & blocks `workingDays === 0` |
| **Leaves** | Overlapping leave (`409`) or Approve/Cancel sync | `409` status + mutation `onSuccess` | Preserve form fields on `409`; invalidate both `leaveRequests` & `leaveBalances` | **RTL + MSW:** Approving request refetches `leaveBalances` immediately |
| **Holidays** | Past holiday Edit / Delete attempt | `holiday.date < today` comparison | Disable Edit/Delete actions for past dates in UI | **RTL (`HolidaysPanel.test.jsx`):** Past row buttons carry `disabled` attribute |
| **Profile / Bank** | Missing Bank record returns `404` | `err.status === 404` in query hook | Suppress retry on `404`; render empty state + `"Add Bank Details"` form | **RTL + MSW (`BankDetailsTab.test.jsx`):** `404` renders Create form, not ErrorBanner |
| **Org / Paging** | Server vs Client pagination + `employeesId` key | Endpoint `mode` config + `org.api.js` | `<DataTable mode="client" \| "server" />`; sanitize `search: ""` | **Vitest + RTL (`DataTable.test.jsx`):** Client mode slices pages cleanly; mobile renders cards |
| **Mobile Layout** | Home stack & overflow at `390×844` | Playwright responsive layout audit | Attendance pinned top; `document.documentElement.scrollWidth <= window.innerWidth` | **Playwright (`mobile-home.spec.js`):** Assert no horizontal overflow + Attendance above Feed |
