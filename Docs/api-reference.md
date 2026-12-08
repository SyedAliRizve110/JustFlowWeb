# JustFlow × EmpoAPI — Frontend API Reference Contract

**Document Version:** `2.0.0`  
**Target Frontend:** JustFlow (`React 18 + Vite JS`)  
**Backend Services:** `EmpoAPI` (`Empo.EmloyeeService.Api` & `Empo.MediaService.Api`)  
**Companion Docs:** [Architecture.md](./Architecture.md) · [EdgeCases.md](./EdgeCases.md) · [ImplementationPlan.md](./ImplementationPlan.md) · [EmpoAPI Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md)

> **Lifecycle Legend Used Throughout This Contract:**
> - **`LIVE`** — Deployed in `EmpoAPI` today (`main`/`dev`).
> - **`PART 1`** — Critical pre-UI blocker in [Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md) Part 1 (lands **before** UI Task 1.2 begins).
> - **`TRACK 2A`** — Concurrent backend track synced at **Sync Checkpoint 1** (`LIVE`).
> - **`TRACK 2B`** — Concurrent backend track landing for **Sync Checkpoint 2** (before UI Phase 4).

---

## 1. Two-Service Topology & Base URLs

JustFlow connects **directly** to two ASP.NET Core (.NET 10) microservices. There is **no API Gateway** in this architecture — both services run side by side to keep deployment to two services.

```mermaid
flowchart LR
    UI["JustFlow Web<br/>Vite (http://localhost:5173)"] -->|Auth, Org, Employees, Attendance, Leaves, RBAC| EMP["EmployeeService API<br/>https://localhost:7208 (HTTP :5049)"]
    UI -->|Media Feed & Employee Documents| MED["MediaService API<br/>https://localhost:7286 (HTTP :5200)"]
    EMP -.->|Shared JWT Key & Issuer| MED
    MED -.->|LIVE: Batch HTTP + IMemoryCache Lookup| EMP
    MED -->|Upload & Signed Download| CLD[("Cloudinary CDN & Storage")]
    EMP -->|Welcome & OTP Emails| SMTP["Brevo SMTP"]
```

| Service | HTTPS Base URL | HTTP Base URL | Swagger UI | CORS Allowed Origins |
| :--- | :--- | :--- | :--- | :--- |
| **EmployeeService** | `https://localhost:7208` | `http://localhost:5049` | `/swagger` | `http://localhost:4200`, `http://localhost:5173` |
| **MediaService** | `https://localhost:7286` | `http://localhost:5200` | `/swagger` | `http://localhost:4200`, `http://localhost:5173` |

### Vite Environment Variables (`.env.local`)

```env
VITE_EMPLOYEE_API_URL=https://localhost:7208
VITE_MEDIA_API_URL=https://localhost:7286
```

---

## 2. Authentication, Headers & JWT Anatomy

### 2.1. Required Request Headers

| Header | Required On | Value |
| :--- | :--- | :--- |
| `Authorization` | All endpoints except `login`, `refresh-token`, `forgot-password/request-otp`, and `forgot-password` | `Bearer <accessToken>` |
| `Content-Type` | JSON requests | `application/json` |
| `Content-Type` | `POST /api/post` and `POST /api/employee/{employeeId}/document` | `multipart/form-data` *(let Axios/browser set multipart boundary automatically)* |

### 2.2. JWT Claims & Token Lifetimes

* **Access Token Expiry:** **30 minutes** (`DateTime.UtcNow.AddMinutes(30)` in `JwtServices.cs`).
* **Refresh Token Expiry:** **7 days** (rotated single-use token stored in DB via `RefreshTokenEntity`).
* **Claims Inside Access Token:**
  * `sub` & `http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier`: User GUID
  * `http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress`: User Email
  * `http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name`: UserName
  * `http://schemas.microsoft.com/ws/2008/06/identity/claims/role`: Role Name (`Admin`, `HR`, `Manager`, `Employee`, etc.)
  * `EmployeeId`: Employee GUID
  * `jti`: Unique token GUID
  * `permission`: Zero or more permission string claims (e.g., `"Attendence.ClockIn"`, `"Post.View"`)

> [!IMPORTANT]
> **Cross-Service Permission Evaluation:** Both `EmployeeService` and `MediaService` validate the exact same HMAC-SHA256 JWT token via `AddSharedJwtAuth`. `MediaService` evaluates `[HasPermission(...)]` strictly from JWT `"permission"` claims without querying PostgreSQL. Because `POST /api/auth/refresh-token` re-queries `Role_Permission` from DB and issues a fresh JWT, updated permissions take effect on token refresh or next login.

### 2.3. Seeded Default Admin (`DataSeeder.cs`)

| Field | Seeded Value (Local Dev) |
| :--- | :--- |
| **Login Email** | `admin@empo.com` *(linked employee profile email: `alirizvi9721@gmail.com`)* |
| **Password** | `admin@123` |
| **Admin UserId** | `c0138cd8-98c8-44c1-aa79-ac489e57d1b5` |
| **Admin EmployeeId** | `31f29e8c-1ccb-400b-99f8-9d03194ebc23` |
| **Admin RoleId** | `e4b49093-ab55-47a2-91ef-1681372c7e6c` |
| **Default Employee RoleId** | `364b4583-c5cf-468e-a269-fbef8e683738` |

> At startup, `EmployeeService` (`ServiceExtensions.SeedAdminPermissions`) scans `typeof(Permissions)` using `BindingFlags.FlattenHierarchy`, seeds every permission constant from `MediaPermissions`, `EmployeePermissions`, and `Permissions`, and grants all of them to `AdminRoleId`.

---

## 3. Serialization, Envelopes & Error Format

### 3.1. JSON Naming, Dates & Enums
* **Casing:** ASP.NET Core `System.Text.Json` **camelCase** (`firstName`, `employeeId`, `totalRecords`, `collection`, `ifscCode`, `clockInIP`, `clockInDevice`).
* **Date & Time Types:**
  * `DateOnly`: `"YYYY-MM-DD"` (e.g., `"2026-12-06"`).
  * `TimeOnly`: `"HH:mm:ss"` or `"HH:mm:ss.fffffff"` (attendance clock timestamps are stored in UTC).
  * `DateTime`: ISO-8601 UTC timestamp (`"2026-12-06T09:30:00Z"`).
* **Enums:** Integer values over the wire unless explicitly stringified via `.ToString()` in a DTO (see [Section 4.1](#41-enums)).

### 3.2. Shared Pagination Filter & ID Wrapper
List endpoints inherit `ModelFilterBase`:
```json
{
  "sortBy": "string | null",
  "sortDirection": 1,
  "pageSize": 15,
  "pageNumber": 1
}
```
Create/update endpoints frequently return `{ "id": "uuid" }` (`EmployeeDto`, `BranchDto`, `DepartmentDto`, `DesignationDto`, `EmployeeBankDto`, `EmployeeEducationDto`, `EmployeeWorkHistoryDto`, `HolidayDto`, `LeaveBalanceDto`, `LeaveRequestDto`, `LeaveTypeDto`, `PermissionDto`, `RoleDto`).

### 3.3. Global Error Response Envelope (`GlobalExceptionMiddleware`)

All handled exceptions in **both** services serialize `ErrorResponse` in camelCase:

```json
{
  "errorCode": "CONFLICT",
  "message": "An overlapping pending or approved leave request already exists for the selected dates.",
  "traceId": "0HN...",
  "errors": null
}
```

| Exception Class | HTTP Status | `errorCode` | Notes |
| :--- | :--- | :--- | :--- |
| `BadRequestException` / `ArgumentException` | `400 Bad Request` | `BAD_REQUEST` | Validation, weekday clock guard, OTP failures, max 3 attempts |
| `MediaCountException` | `400 Bad Request` | `MEDIA_COUNT_EXCEEDED` | Post submitted with `> 3` media files |
| `FluentValidation.ValidationException` | `400 Bad Request` | `VALIDATION_FAILED` | Populates `errors: { "Field": ["msg"] }` |
| `[ApiController]` ModelState DataAnnotations | `400 Bad Request` | *(RFC 7807)* | Returns `{ title, status: 400, errors: { "Field": [...] }, traceId }` |
| `AuthenticationException` / `UnauthorizedAccessException` | `401 Unauthorized` | `AUTHENTICATION_FAILED` / `UNAUTHORIZED` | Invalid credentials, expired/missing JWT, expired refresh token |
| `ForbiddenException` / `[HasPermission]` | `403 Forbidden` | `FORBIDDEN` *(or empty 403 from ASP.NET Policy)* | Missing permission claim, failed ownership check, or self-approval attempt |
| `NotFoundException` / `KeyNotFoundException` | `404 Not Found` | `NOT_FOUND` | Missing entity (`"{Entity} with id '...' was not fount."` note backend `"fount"` typo) |
| `MediaNotFoundException` | `404 Not Found` | `NO_TEXT_OR_MEDIA_FOUND` | Post submitted with neither text nor media |
| `AlreadyExistsException` | `409 Conflict` | `ALREADY_EXISTS` | Duplicate email, bank account, role, leave balance year, holiday |
| `ConflictException` | `409 Conflict` | `CONFLICT` | Already clocked in, overlapping leave request |
| `MediaSizeException` | `413 Payload Too Large` | `MEDIA_SIZE_EXCEEDED` | Post media file exceeds `50 MB` (`52,428,800` bytes) |
| `MediaTypeException` | `415 Unsupported Media Type` | `UNSUPPORTED_MEDIA_TYPE` | Disallowed post MIME type |
| `InvalidOperationAppException` | `422 Unprocessable Entity` | `INVALID_OPERATION` | No active clock-in session on clock-out |
| Unhandled exception | `500 Internal Server Error` | `INTERNAL_SERVER_ERROR` | Raw exception shown only in Development (`0`-byte file pre-Part-1 falls here) |

### 3.4. Server-Side Pagination Matrix

| Endpoint | Current Status | Track 2A / 2B Upgrade |
| :--- | :--- | :--- |
| `POST /api/leave-balance/list` | `LIVE` — Server `.Skip()/.Take()` | — |
| `POST /api/leave-request/list` | `LIVE` — Server `.Skip()/.Take()` + sorting | — |
| `POST /api/holiday/list` | `LIVE` — Server `.Skip()/.Take()` (`date asc`) | — |
| `GET /api/post/feed` | `LIVE` — Server `.Skip()/.Take()` (`createdAt desc`) | Author names hydrated (`LIVE`) |
| `POST /api/employee/list` & `POST /api/attendence/list` | `LIVE` — Server filters + `.Skip()/.Take()` | — |
| `POST /api/attendence/active-employee` | `LIVE` — Date + Org filters + `.Skip()/.Take()` | — |
| `POST /api/leave-type/list`, `branch/list`, `department/list`, `designation/list`, `role/list`, `permission/list` | `LIVE` — Server `.Skip()/.Take()` + `CountAsync()` | Synced in Track 2B |
| `POST /api/user/list` | `LIVE` | Server `.Skip()/.Take()` (`TRACK 2B`) |

---

## 4. Enums, Permissions Hierarchy & Ownership Model

### 4.1. Enums

| Enum | Values | Wire Format |
| :--- | :--- | :--- |
| `EmployeeRoleEnum` | `Admin = 1`, `Manager = 2`, `Employee = 3` | Integer (`1` \| `2` \| `3`) |
| `AttendanceSessionStatus` | `Active = 0`, `InActive = 1` | Integer (`0` \| `1`) |
| `LeaveRequestStatus` | `Pending = 1`, `Approved = 2`, `Rejected = 3`, `Cancelled = 4` | Integer (`1–4`) + `statusName` string on `LeaveRequestModel` |
| `SortDirection` | `Asc = 1`, `Desc = 2` | Integer (`1` \| `2`) |
| `MediaType` | `Image = 1`, `Video = 2`, `Document = 3` | String (`"Image"` \| `"Video"`) on `PostMediaModel` |
| `DocumentType` | `AadharCard = 1`, `PanCard = 2`, `Resume = 3`, `OfferLetter = 4`, `EducationCertificate = 5`, `ExperienceLetter = 6`, `BankProof = 7`, `PaySlip = 8`, `Other = 99` | Upload as enum name string (`"PanCard"` etc.); returned as string |

### 4.2. Permission Inheritance Hierarchy

Permissions follow a 3-level class inheritance chain so both services share media constants and `Permissions.cs` seeds every permission automatically:
1. [MediaPermissions.cs](file:///c:/Users/aliri/source/repos/EmpoAPI/Empo.BuildingBlocks.Infrastructure/Configuration/Auth/MediaPermissions.cs) *(BuildingBlocks)*
2. `EmployeePermissions : MediaPermissions` in [EmployeePermissions.cs](file:///c:/Users/aliri/source/repos/EmpoAPI/Empo.BuildingBlocks.Infrastructure/Configuration/Auth/EmployeePermissions.cs) *(BuildingBlocks — Ownership override `ManageAny` permissions)*
3. `Permissions : EmployeePermissions` in [Permissions.cs](file:///c:/Users/aliri/source/repos/EmpoAPI/Empo.EmloyeeService.Api/Authorization/Permissions.cs) *(EmployeeService)*

| Domain | Constants (`Permissions` / `EmployeePermissions` / `MediaPermissions`) | Status |
| :--- | :--- | :--- |
| **Employee** | `Employee.Create`, `Employee.Get`, `Employee.Update`, `Employee.List` | `LIVE` |
| **Employee Override** | `Employee.ManageAny` | `PART 1` |
| **Attendance** | `Attendence.ClockIn`, `Attendence.ClockOut`, `Attendence.List`, `Attendence.Active-Employee` | `LIVE` |
| **Attendance Override** | `Attendance.ManageAny` | `PART 1` |
| **Branch** | `Branch.Create`, `Branch.Get`, `Branch.Update`, `Branch.List`, `Branch.Employee-List`, `Branch.Assign-Employee`, `Branch.Assign-Manager` | `LIVE` |
| **Department** | `Department.Create`, `Department.Get`, `Department.Update`, `Department.List`, `Department.Employee-List`, `Department.Assign-Employee`, `Department.Assign-Manager` | `LIVE` |
| **Designation** | `Designation.Create`, `Designation.Get`, `Designation.Update`, `Designation.List`, `Designation.Employee-List`, `Designation.Assign-Designation` | `LIVE` |
| **Profile Sub-Resources** | `EmployeeBank.Create`, `EmployeeBank.Update`, `EmployeeBank.Get`, `EmployeeBank.ManageAny` · `WorkHistory.Create`, `WorkHistory.Update`, `WorkHistory.Get`, `EmployeeWorkHistory.ManageAny` · `EmployeeEducation.Create`, `EmployeeEducation.Update`, `EmployeeEducation.Get`, `EmployeeEducation.ManageAny` | `LIVE` |
| **Leave & Holiday** | `LeaveType.Manage`, `LeaveType.Get` · `LeaveBalance.Get`, `LeaveBalance.Add`, `LeaveBalance.Adjust`, `LeaveBalance.Initialize`, `LeaveBalance.List`, `LeaveBalance.ManageAny` · `LeaveRequest.Apply`, `LeaveRequest.Get`, `LeaveRequest.History`, `LeaveRequest.Manager`, `LeaveRequest.List`, `LeaveRequest.Approve`, `LeaveRequest.Reject`, `LeaveRequest.Cancel`, `LeaveRequest.ManageAny` · `Holiday.Create`, `Holiday.Update`, `Holiday.Delete`, `Holiday.List` | `LIVE` |
| **RBAC & Users** | `Permission.Create`, `Permission.List` · `Role.Create`, `Role.Get`, `Role.Update`, `Role.List`, `Role.Status`, `Role.Assign-Permission`, `Role.Revoke-Permission`, `Role.Assign-User` | `LIVE` |
| **User Directory** | `User.List`, `User.Status` | `TRACK 2B` |
| **Media & Documents** | `Post.Create`, `Post.View`, `Post.Moderate`, `Post.Like`, `Post.Comment`, `Post.Delete` · `Document.Manage`, `Document.Upload`, `Document.Get`, `Document.Delete` | `LIVE` |

> [!NOTE]
> `User.Delete` (temporary dev email cleanup endpoint) is intentionally moving to `api/test/...` in Part 1 and is **excluded** from JustFlow UI and frontend permission constants.

### 4.3. Ownership & Hierarchy Rules (`OwnershipGuard.cs`)

| Rule Type | Enforced Behavior | Endpoints Covered |
| :--- | :--- | :--- |
| **`EnsureSelf`** | Target `employeeId` **must equal** `JWT.EmployeeId`. No Admin/HR override (`403 FORBIDDEN` otherwise). | `POST /api/attendence/clockIn`, `POST /api/attendence/clockOut` (`LIVE`) |
| **`EnsureSelfOrPermission`** | Allowed if `targetEmployeeId == JWT.EmployeeId` **OR** caller holds matching `*.ManageAny` permission (`403` otherwise). | Bank `Create/Get/Update`, Education `Create/Get/Update`, WorkHistory `Create/Get/Update`, LeaveBalance `Get`, LeaveRequest `Apply/Upcoming/History/Cancel/Manager` (`LIVE`); Employee `Get/Update`, Attendance `Today/List` (`PART 1`); Documents `Upload/Get/Download/Delete` via `Document.Manage` (`LIVE`) |
| **`EnsureCanApproveOrReject`** | **1)** Self-approval/rejection is **always `403 FORBIDDEN`** (even for Admins). **2)** Caller must have `LeaveRequest.ManageAny` **OR** be `Department.ManagerId` / `Branch.ManagerId` for the applicant (`403` otherwise). | `PATCH /api/leave-request/{leaveId}/approve`, `PATCH /api/leave-request/{leaveId}/reject` (`LIVE`) |
| **Author or Moderator** | Allowed if `entity.UserId == JWT.UserId` **OR** caller has `Post.Moderate`. | `DELETE /api/post/{postId}` (`LIVE`), `DELETE /api/post/{postId}/comment/{commentId}` (`TRACK 2A`; edit post is author-only) |

---

## 5. Authentication (`api/auth`) & Onboarding (`LIVE` + `PART 1`)

**Base URL:** `EmployeeService` · **Controller:** `AuthController`

### 5.1. Auth Endpoints Overview (All 6 `LIVE`)

| Method | Route | Access | Request Body | Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | `200 -> LoginResponse` |
| `POST` | `/api/auth/refresh-token` | Public | `{ refreshToken }` | `200 -> LoginResponse` *(rotates token & reloads DB permissions)* |
| `POST` | `/api/auth/logout` | `[Authorize]` | `{ refreshToken? }` *(nullable)* | `204 No Content` *(revokes specified token, or all tokens if omitted)* |
| `POST` | `/api/auth/change-password` | `[Authorize]` | `{ currentPassword, newPassword }` | `200 -> { "message": "Password changed successfully." }` |
| `POST` | `/api/auth/forgot-password/request-otp` | Public | `{ email }` | `200 -> { "message": "If an account exists for this email, a password reset OTP has been sent." }` |
| `PATCH` | `/api/auth/forgot-password` | Public | `{ email, otp, newPassword }` | `200 -> boolean` (`true`) |

### 5.2. `LoginResponse` Schema (`POST /api/auth/login` & `POST /api/auth/refresh-token`)

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "Base64_64Bytes...",
  "accessTokenExpiresAt": "2026-12-06T15:35:00Z",
  "userId": "c0138cd8-98c8-44c1-aa79-ac489e57d1b5",
  "employeeId": "31f29e8c-1ccb-400b-99f8-9d03194ebc23",
  "fullName": "Mohd Ali Rizvi",
  "email": "admin@empo.com",
  "role": "Admin",
  "permissions": [
    "Employee.Create",
    "Attendence.ClockIn",
    "Post.View"
  ]
}
```
* *Note:* `fullName` and `email` arrive directly from **`PART 1`**. Before `LoginResponse` enrichment, `email` and `name` sit only inside JWT claims.
* *Errors:* `401 UNAUTHORIZED` (`"Invalid email or password."`, `"User account is inactive"`, `"Invalid refresh token."`, `"Refresh token has expired."`); `400 BAD_REQUEST` (missing refresh token).

### 5.3. Verified Email OTP Password Reset & Change Password Rules

* **`POST /api/auth/forgot-password/request-otp` (`LIVE`):**
  * Generates a 6-digit CSPRNG OTP valid for **10 minutes** (stored SHA-256 hashed in `PasswordResetOtp`).
  * Emails HTML template (`PasswordResetOtpEmail.html`) greeted by Employee `FirstName LastName` via Brevo SMTP.
  * **Anti-Enumeration:** Always returns `200 OK` even if `email` does not match an active user (UI displays generic confirmation message and proceeds to Step 2 OTP entry).
* **`PATCH /api/auth/forgot-password` (`LIVE`):**
  * Validates non-empty `email`, `otp`, `newPassword` (`>= 8` characters).
  * **Max 3 wrong attempts:** Exceeding 3 failed guesses throws `400 BAD_REQUEST ("Too many invalid attempts. Please request a new OTP.")` and invalidates the OTP.
  * Marks OTP used, hashes `newPassword`, updates user password, and **revokes all active refresh tokens** for that user.
* **`POST /api/auth/change-password` (`LIVE`):**
  * Uses authenticated `JWT` identity (`GetEmail()`).
  * Requires `newPassword.Length >= 8`, `newPassword != currentPassword`, and valid `currentPassword` (`400 BAD_REQUEST` otherwise).
  * **Side Effect:** Revokes all active refresh tokens for that user (client should update/clear stale refresh token or prompt silent re-auth / clean re-login).

---

## 6. Employees & Onboarding (`api/employee`)

**Base URL:** `EmployeeService` · **Controller:** `EmployeeController`

| Method | Route | Permission + Ownership | Purpose & Status |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/employee` | `Employee.Create` | Create employee + auto-provision active `UserEntity` + send **Brevo SMTP welcome email** (`WelcomeUserEmail.html` with Employee full name & CSPRNG temp password) + Telegram log -> `{ id }` (`LIVE`) |
| `PUT` | `/api/employee` | `Employee.Update` + `Self OR Employee.ManageAny` | Update employee (`EmployeeModel` without org fields) + nested address/phone while preserving Org FKs -> `{ id }` (`LIVE`) |
| `GET` | `/api/employee/{employeeId}` | `Employee.Get` + `Self OR Employee.ManageAny` | Fetch `EmployeeListModel` with Org fields (`LIVE`) |
| `POST` | `/api/employee/list` | `Employee.List` | Directory search/list (`search`, `departmentId`, `branchId`, `designationId`, `isActive`) -> `{ collection: EmployeeListModel[], totalRecords }` with SQL paging (`LIVE`) |
| `PATCH` | `/api/employee/{employeeId:guid}/status` | `Employee.Update` | Toggle `isActive` + deactivate/revoke linked user login & refresh tokens when offboarding (`LIVE`) |
| `GET` | `/api/employee/manager/{managerId:guid}` | `Employee.List` + `Self OR Employee.ManageAny` | Team roster (`EmployeeListModel[]`) reporting to `managerId` via Dept/Branch (`LIVE`) |
| `GET` | `/api/employee/celebrations` | `[Authorize]` | `?days=30` (`1..60`) Upcoming Birthdays (no birth year) & Work Anniversaries (`LIVE`) |
| `POST` | `/api/employee/user-summaries` | `[Authorize]` | `{ userIds: Guid[] }` -> `[{ userId, employeeId, fullName, email }]` batch lookup (`LIVE`) |

### 6.1. `POST /api/employee` & `EmployeeModel`

`CreateEmployeeRequestModel`:
```json
{
  "firstName": "Aarav",
  "lastName": "Sharma",
  "email": "aarav.sharma@justflow.io",
  "dateOfBirth": "1998-05-14",
  "employeeRole": 3,
  "address": {
    "address1": "42 MG Road",
    "address2": "Indiranagar",
    "city": "Bengaluru",
    "state": "Karnataka",
    "zipCode": "560038",
    "country": "India"
  },
  "phone": {
    "countryCode": "+91",
    "number": "9876543210"
  }
}
```
* **Field Limits:** `lastName` 100, `email` 200 (`409 ALREADY_EXISTS` on dupe), `countryCode` 3, `number` 20, `address1`/`address2` 256 (`address2` optional), `city`/`state` 60, `zipCode` 6, `country` 100.
* **UI Update Caution (`PUT /api/employee`):** Always hydrate from `GET /api/employee/{id}` first and preserve `id`, `addressId`, `address.id`, `phone.id`, `isActive`. *(Do not run `PUT /api/employee` in production until Part-1 `EmployeeRepository.UpdateEmployee` fix lands).*

`EmployeeListModel` (`GET /api/employee/{id}`, `POST /api/employee/list`, `GET /api/employee/manager/{managerId}` — inherits `EmployeeModel` and adds Org fields; `PUT /api/employee` continues to accept `EmployeeModel`):
```json
{
  "id": "31f29e8c-1ccb-400b-99f8-9d03194ebc23",
  "firstName": "Mohd",
  "lastName": "Ali Rizvi",
  "email": "alirizvi9721@gmail.com",
  "dateOfBirth": "2000-02-01",
  "isActive": true,
  "employeeRole": 1,
  "departmentId": "uuid-or-null",
  "departmentName": "Engineering (Track 2A)",
  "branchId": "uuid-or-null",
  "branchName": "Prayagraj HQ (Track 2A)",
  "designationId": "uuid-or-null",
  "designationName": "Principal Engineer (Track 2A)",
  "addressId": "0f45a845-485c-41c6-a2e8-ede512c2cba5",
  "address": {
    "id": "0f45a845-485c-41c6-a2e8-ede512c2cba5",
    "address1": "22k/5b",
    "address2": "Kareli",
    "city": "Prayagraj",
    "state": "UP",
    "zipCode": "211016",
    "country": "India"
  },
  "phone": {
    "id": "22191c8f-6ba1-477a-bfd7-43daac6fa2bc",
    "countryCode": "+91",
    "number": "9721974817"
  }
}
```

---

## 7. Employee Profile Sub-Resources (Bank, Education, Work History)

**Base URL:** `EmployeeService` · **Status:** `LIVE`

| Resource | Route | Permission + Ownership (`OwnershipGuard`) | Notes |
| :--- | :--- | :--- | :--- |
| **Bank Create** | `POST /api/bank` | `EmployeeBank.Create` + `Self OR EmployeeBank.ManageAny` | `409 ALREADY_EXISTS` on duplicate `accountNumber`. Returns `{ id }` |
| **Bank Update** | `PUT /api/bank` | `EmployeeBank.Update` + `Self OR EmployeeBank.ManageAny` | Send `EmployeeBankModel` (`id`, `employeeId`, ...). Returns `{ id }` |
| **Bank Get** | `GET /api/bank/{employeeId}` | `EmployeeBank.Get` + `Self OR EmployeeBank.ManageAny` | **Returns `404 NOT_FOUND` if uncreated** — UI treats `404` as empty Add state |
| **Education Create** | `POST /api/education` | `EmployeeEducation.Create` + `Self OR EmployeeEducation.ManageAny` | Batch `{ education: [...] }` (`>= 1` item). Returns `{ id: employeeId }` |
| **Education Update** | `PUT /api/education` | `EmployeeEducation.Update` + `Self OR EmployeeEducation.ManageAny` | Single `EmployeeEducationModel`. Returns `{ id }` |
| **Education Get** | `GET /api/education/{employeeId}` | `EmployeeEducation.Get` + `Self OR EmployeeEducation.ManageAny` | Returns `EmployeeEducationModel[]` ordered `startYear asc` (`[]` if empty) |
| **WorkHistory Create** | `POST /api/employee-work-history` | `WorkHistory.Create` + `Self OR EmployeeWorkHistory.ManageAny` | Batch `{ workHistory: [...] }` (`>= 1` item). Returns `{ id: employeeId }` |
| **WorkHistory Update** | `PUT /api/employee-work-history` | `WorkHistory.Update` + `Self OR EmployeeWorkHistory.ManageAny` | Single `UpdateEmployeeWorkHistoryRequest`. Returns `{ id }` |
| **WorkHistory Get** | `GET /api/employee-work-history/{employeeId}` | `WorkHistory.Get` + `Self OR EmployeeWorkHistory.ManageAny` | Returns `EmployeeWorkHistoryModel[]` (nested `designation`, `department`, `branch`) `startDate asc` |

<details>
<summary>Expand Sub-Resource Request Schemas & Limits</summary>

* **`POST /api/bank`** (`bankName` 150, `accountHolderName` 150, `accountNumber` 30, `ifscCode` 15, `branchName` 150 optional; `PUT` adds `"id": "uuid"`):
  `{ employeeId, bankName, accountHolderName, accountNumber, ifscCode, branchName }`
* **`POST /api/education`** (`degree` 100 required, `institution` 150, `fieldOfStudy` 150; `PUT` sends flat single item with `"id"`):
  `{ education: [{ employeeId, degree, institution, fieldOfStudy, startYear, endYear, percentage }] }`
* **`POST /api/employee-work-history`** (`remarks` 500; `PUT` sends flat single item with `"id"`):
  `{ workHistory: [{ employeeId, designationId, departmentId, branchId, startDate, endDate, remarks }] }`

</details>

---

## 8. Organization Structure (Branches, Departments, Designations)

**Base URL:** `EmployeeService` · **Status:** `LIVE` *(Bug fixes in `TRACK 2A`, SQL paging in `TRACK 2B`)*

### 8.1. Branches (`api/branch`)

| Method | Route | Permission | Request Body | Response & Notes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/branch` | `Branch.Create` | `{ name, branchCode, address: CreateBranchAddressModel }` | `{ id }` |
| `PUT` | `/api/branch` | `Branch.Update` | `{ id, name, branchCode, address: AddressModel, isActive }` | `{ id }` *(Pre-Track-2A bug: wipes `ManagerId` on update)* |
| `GET` | `/api/branch/{branchId}` | `Branch.Get` | — | `BranchModel` *(includes `address`; Swagger attr says `BranchDto`)* |
| `POST` | `/api/branch/list` | `Branch.List` | `{ search, ...ModelFilterBase }` | `{ collection: BranchModel[], totalRecords }` *(`address` omitted in list)* |
| `POST` | `/api/branch/employee-list` | `Branch.Employee-List` | `{ branchId, search, ...ModelFilterBase }` | `{ collection: [{ id, name, email, isActive }], totalRecords }` |
| `POST` | `/api/branch/assign-employee` | `Branch.Assign-Employee` | `{ branchId, employeeId: Guid[] }` | `{ id: branchId }` *(Ignore `managerId?` property — call `/assign-manager` instead!)* |
| `POST` | `/api/branch/assign-manager` | `Branch.Assign-Manager` | `{ branchId, managerId }` | `{ id: branchId }` |

### 8.2. Departments (`api/department`)

| Method | Route | Permission (`LIVE`) | Request Body | Response & Notes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/department` | `Department.Create` | `{ name, description, isActive, managerId? }` | `{ id }` |
| `PUT` | `/api/department` | `Department.Update` | `{ id, name, description?, isActive, managerId? }` | `{ id }` *(`managerId` is nullable `Guid?`)* |
| `GET` | `/api/department/{departmentId}` | `Department.Get` | — | `{ id, name, description, isActive, managerId }` |
| `POST` | `/api/department/list` | `Department.List` | `{ search, ...ModelFilterBase }` | `{ collection: DepartmentModel[], totalRecords }` |
| `POST` | `/api/department/department-employee-list` | `Department.Employee-List` | `{ departmentId, search, ...ModelFilterBase }` | `{ collection: [{ id, name, email, isActive }], totalRecords }` |
| `POST` | `/api/department/assign-employee` | `Department.Assign-Employee` | `{ departmentId, employeesId: Guid[] }` | `{ id: departmentId }` *(Property is plural `employeesId`!)* |
| `POST` | `/api/department/assign-manager` | `Department.Assign-Manager` | `{ departmentId, managerId }` | `{ id: departmentId }` |

### 8.3. Designations (`api/designation`)

| Method | Route | Permission | Request Body | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/designation` | `Designation.Create` | `{ name, description, isActive }` | `{ id }` |
| `PUT` | `/api/designation` | `Designation.Update` | `{ id, name, description, isActive }` | `{ id }` |
| `GET` | `/api/designation/{designationId}` | `Designation.Get` | — | `DesignationModel` *(Swagger attr says `DesignationDto`)* |
| `POST` | `/api/designation/list` | `Designation.List` | `{ search, ...ModelFilterBase }` | `{ collection: DesignationModel[], totalRecords }` |
| `POST` | `/api/designation/employee-list` | `Designation.Employee-List` | `{ designationId, search, ...ModelFilterBase }` | `{ collection: [{ id, name, email, isActive }], totalRecords }` |
| `POST` | `/api/designation/assign-designation` | `Designation.Assign-Designation` | `{ employeeId, designationId }` | `{ id: designationId }` |

---

## 9. Roles, Permissions & User Directory (`api/role`, `api/permission`, `api/user`)

**Base URL:** `EmployeeService`

| Method | Route | Permission | Status | Body & Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/permission` | `Permission.Create` | `LIVE` | `{ name, description, isActive }` -> `{ id }` |
| `POST` | `/api/permission/list` | `Permission.List` | `LIVE` | `{ search, ...ModelFilterBase }` -> `{ collection: PermissionResponseModel[], totalRecords }` *(only `isActive == true`)* |
| `POST` | `/api/role` | `Role.Create` | `LIVE` | `{ name, description }` -> `{ id }` |
| `PUT` | `/api/role` | `Role.Update` | `LIVE` | `{ id, name, description, isActive }` -> `{ id }` |
| `GET` | `/api/role/{roleId}` | `Role.Get` | `LIVE` | `{ id, name, description, isActive, permissions: PermissionResponseModel[] }` |
| `PUT` | `/api/role/{roleId:guid}/permissions` | `Role.Assign-Permission` | `LIVE` | `{ permissionIds: Guid[] }` -> atomic replace of role permissions -> `{ id: roleId }` |
| `POST` | `/api/role/list` | `Role.List` | `LIVE` | `{ search, isActive, ...ModelFilterBase }` -> `{ collection: RoleResponseModel[], totalRecords }` |
| `POST` | `/api/role/status` | `Role.Status` | `LIVE` | `{ id, isActive }` -> `{ id }` |
| `POST` | `/api/role/assign-permission` | `Role.Assign-Permission` | `LIVE` | `{ roleId, permissionId: Guid[] }` -> `{ id: roleId }` |
| `POST` | `/api/role/revoke-permission` | `Role.Revoke-Permission` | `LIVE` | `{ roleId, permissionId: Guid }` -> `{ id: roleId }` |
| `POST` | `/api/role/assign-user` | `Role.Assign-User` | `LIVE` | `{ roleId, userId }` -> `{ id: roleId }` |
| `POST` | `/api/user/list` | `User.List` | `LIVE` | `{ search?, roleId?, isActive?, ...ModelFilterBase }` -> paginated `UserListResponse` |
| `PATCH` | `/api/user/{userId:guid}/status` | `User.Status` | `LIVE` | `{ isActive: bool }` -> `{ id: userId }` *(revokes refresh tokens on disable; Admin protected)* |

---

## 10. Attendance (`api/attendence`) — JustFlow Home & Team Status

**Base URL:** `EmployeeService` · **Controller:** `AttendenceController`

> [!WARNING]
> **Route Spelling (`attendence` with `e`):** Every route starts with `/api/attendence`. Both `clockIn` and `clockOut`:
> - Return **`200 OK` with an empty response body** (treat return value as `void`).
> - Enforce **strict `EnsureSelf`** (`targetEmployeeId == JWT.EmployeeId` — even Admins cannot clock in/out for someone else).
> - Reject **Saturdays and Sundays** (`400 BAD_REQUEST`).
> - Persist `date` from `DateTime.Today` and `clockInTime`/`clockOutTime` from **`DateTime.UtcNow`**. Always parse timestamps as UTC (`${date}T${time}Z`) before converting to local display.

| Method | Route | Permission + Ownership | Status | Inputs & Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/attendence/clockIn` | `Attendence.ClockIn` + `EnsureSelf` | `LIVE` | `{ employeeId, clockInIP?, clockInDevice? }` -> `200 OK` empty |
| `POST` | `/api/attendence/clockOut` | `Attendence.ClockOut` + `EnsureSelf` | `LIVE` | `{ employeeId, clockOutIP?, clockOutDevice? }` -> `200 OK` empty |
| `GET` | `/api/attendence/{employeeId:guid}/today` | `Attendence.ClockIn` + `Self OR Attendance.ManageAny` | `LIVE` | Returns today's `EmployeeAttendanceModel[]` ordered ascending by `clockInTime` |
| `POST` | `/api/attendence/list` | `Attendence.List` + `Self OR Attendance.ManageAny` | `LIVE` | `{ employeeId?, date?, fromDate?, toDate?, status?, departmentId?, branchId?, ...ModelFilterBase }` -> SQL-paginated `AttendanceListResponse` |
| `POST` | `/api/attendence/active-employee` | `Attendence.Active-Employee` | `LIVE` | `{ search?, date?, departmentId?, branchId?, includeUnclosedPriorDays?, ...ModelFilterBase }` -> SQL-paginated `ActiveEmployeeListResponse` (`date` defaults to today) |
| `GET` | `/api/attendence/{employeeId:guid}/summary` | `Attendence.List` / `ClockIn` + `Self OR Attendance.ManageAny` | `LIVE` | `?year=2026&month=12` -> `{ year, month, workingDaysInMonth, presentDays, totalWorkedHours, avgHoursPerDay, missedClockOuts, approvedLeaveDays, holidayCount }` |
| `GET` | `/api/attendence/team/{managerId:guid}` | `LeaveRequest.Manager` / `Attendence.List` + `Self OR ManageAny` | `LIVE` | `?date=YYYY-MM-DD` -> `[{ employeeId, fullName, designationName?, departmentName?, status, clockInTime?, clockOutTime?, workedHours? }]` |

---

## 11. Leaves & Holidays (`api/leave-type`, `api/leave-balance`, `api/leave-request`, `api/holiday`)

**Base URL:** `EmployeeService`

### 11.1. Leave Types (`api/leave-type`) — `LIVE`

| Method | Route | Permission | Body / Query | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/leave-type` | `LeaveType.Manage` | `{ name, defaultDaysPerYear, isPaid, isActive }` | `{ id }` *(Unique name check in `TRACK 2B`)* |
| `PUT` | `/api/leave-type` | `LeaveType.Manage` | `{ id, name, defaultDaysPerYear, isPaid, isActive }` | `{ id }` |
| `GET` | `/api/leave-type/active` | `LeaveType.Get` | — | `LeaveTypeRequestModel[]` *(dropdown source)* |
| `GET` | `/api/leave-type/{id:guid}` | `LeaveType.Get` | Route `id` | `LeaveTypeRequestModel` |
| `PATCH` | `/api/leave-type/{id:guid}/status` | `LeaveType.Manage` | `{ isActive: bool }` | `{ id }` |
| `POST` | `/api/leave-type/list` | `LeaveType.Get` | `{ search, ...ModelFilterBase }` | `{ collection: LeaveTypeRequestModel[], totalRecords }` |

### 11.2. Leave Balances (`api/leave-balance`) — `LIVE`

| Method | Route | Permission + Ownership | Inputs | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/leave-balance/{employeeId}` | `LeaveBalance.Get` + `Self OR LeaveBalance.ManageAny` | `?year=2026` *(optional)* | `LeaveBalanceModel[]` (`id`, `employeeId`, `employeeName`, `leaveTypeId`, `leaveTypeName`, `year`, `totalAllocated`, `used`, `carriedForward`, `available`) |
| `POST` | `/api/leave-balance` | `LeaveBalance.Add` | `{ employeeId, year, leaveBalances: [{ leaveTypeId, totalAllocated }] }` | `true` *(use for mid-year joiners)* |
| `PUT` | `/api/leave-balance/adjust` | `LeaveBalance.Adjust` | `{ id?, employeeId, leaveTypeId, year, totalAllocated?, used?, adjustmentDays?, reason? }` | `{ id }` *(rejects negative totals)* |
| `POST` | `/api/leave-balance/initialize` | `LeaveBalance.Initialize` | `{ year, leaveTypeIds?, departmentId?, branchId? }` | `{ year, employeesProcessed, balancesCreated }` *(1x/year; `409` afterwards)* |
| `POST` | `/api/leave-balance/list` | `LeaveBalance.List` | `{ year?, employeeId?, departmentId?, branchId?, leaveTypeId?, search?, ...ModelFilterBase }` | Server-paginated `LeaveBalanceListResponse` |

### 11.3. Leave Requests (`api/leave-request`)

| Method | Route | Permission + Ownership | Inputs | Status & Behavior |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/leave-request/{employeeId}/apply` | `LeaveRequest.Apply` + `Self OR LeaveRequest.ManageAny` | `{ leaveTypeId, startDate, endDate, numberOfDays?, isHalfDay, reason? }` | `LIVE` (+ `PART 1` same-year validation) -> `{ id }` (`Pending`) |
| `GET` | `/api/leave-request/calculate-days` | `LeaveRequest.Apply` | `?employeeId=...&startDate=...&endDate=...&isHalfDay=false` | `LIVE` -> `{ calendarDays, weekendDays, holidayDays, workingDays }` |
| `GET` | `/api/leave-request/{employeeId}/upcoming` | `LeaveRequest.Get` + `Self OR LeaveRequest.ManageAny` | Route `employeeId` | `LIVE` -> `LeaveRequestModel[]` |
| `GET` | `/api/leave-request/{employeeId}/history` | `LeaveRequest.History` + `Self OR LeaveRequest.ManageAny` | `?year=2026` *(optional)* | `LIVE` -> `LeaveRequestModel[]` |
| `GET` | `/api/leave-request/manager/{managerId}` | `LeaveRequest.Manager` + `Self OR LeaveRequest.ManageAny` | Route `managerId` | `LIVE` -> `LeaveRequestModel[]` *(reports in managed dept/branch)* |
| `GET` | `/api/leave-request/on-leave-today` | `[Authorize]` | — | `LIVE` -> Minimal out-of-office directory card (`employeeId`, `employeeName`, `departmentName`, `branchName`, `startDate`, `endDate`, `isHalfDay`) |
| `POST` | `/api/leave-request/list` | `LeaveRequest.List` | `{ status?, employeeId?, departmentId?, branchId?, leaveTypeId?, year?, fromDate?, toDate?, search?, sortBy?, sortDirection?, pageNumber, pageSize }` | `LIVE` — Server-paginated & sortable (`startdate`, `status`, `numberofdays`, `appliedAt`) |
| `PATCH` | `/api/leave-request/{leaveId}/approve` | `LeaveRequest.Approve` + `EnsureCanApproveOrReject` | Route `leaveId` | `LIVE` (+ `PART 1` balance re-check) -> `{ id }` (`Pending -> Approved`, increments `balance.Used`) |
| `PATCH` | `/api/leave-request/{leaveId}/reject` | `LeaveRequest.Reject` + `EnsureCanApproveOrReject` | `{ rejectionReason? }` | `LIVE` -> `{ id }` (`Pending -> Rejected`) |
| `PATCH` | `/api/leave-request/{leaveId}/cancel` | `LeaveRequest.Cancel` + `Self OR LeaveRequest.ManageAny` | Route `leaveId` | `LIVE` (+ `PART 1` past-Approved guard) -> `{ id }` (`Reverts balance.Used if Approved`) |

### 11.4. Holidays (`api/holiday`) — `LIVE`

| Method | Route | Permission | Body | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/holiday` | `Holiday.Create` | `{ holidays: [{ name, date: "YYYY-MM-DD" }] }` | `HolidayDto[]` `[{ id }]` *(rejects past dates `< today` & duplicates)* |
| `PUT` | `/api/holiday` | `Holiday.Update` | `{ id, name, date: "YYYY-MM-DD" }` | `{ id }` *(rejects past holidays & past target dates)* |
| `DELETE` | `/api/holiday/{id:guid}` | `Holiday.Delete` | — | `true` *(rejects deleting past holidays)* |
| `POST` | `/api/holiday/list` | `Holiday.List` | `{ year?, search?, ...ModelFilterBase }` | Server-paginated `{ collection: [{ id, name, date }], totalRecords }` (`date asc`) |
| `POST` | `/api/holiday/initialize` | `Holiday.Create` | `{ year? }` *(or empty for current year)* | `HolidayDto[]` *(copies prior year `isRecurring == true` holidays once per year; `409` if already initialized)* |

---

## 12. Media Feed & Employee Documents (`MediaService`)

**Base URL:** `MediaService` (`https://localhost:7286`) · **Storage:** `CloudinaryFileStorageService` (**Cloudinary CDN HTTPS** — PDF & ZIP verified active)

### 12.1. Company Social Feed (`api/post`)

| Method | Route | Permission + Ownership | Inputs | Status & Actual Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/post` | `Post.Create` | `multipart/form-data`: `text?`, `mediaFiles` (`File[]`, **max 3**) | `LIVE` (hydrates `postedByName`) -> `200 PostModel` |
| `GET` | `/api/post/feed` | `Post.View` | Query: `?pageNumber=1&pageSize=20` | `LIVE` (hydrates `postedByName`) -> `200 GetFeedResponse` |
| `PUT` | `/api/post/{postId:guid}` | `Post.Create` + Author Only | `{ text }` | `LIVE` -> `200 PostModel` |
| `POST` | `/api/post/{postId}/like` | `Post.Like` | Empty body | `LIVE` -> `200 { "liked": true \| false }` |
| `POST` | `/api/post/{postId}/comment` | `Post.Comment` | `{ "text": "Great update!" }` | `LIVE` (hydrates `commentedByName`) -> `200 CommentModel` |
| `GET` | `/api/post/{postId}/comments` | `Post.View` | Route `postId` | `LIVE` (hydrates `commentedByName`) -> `200 CommentModel[]` |
| `DELETE` | `/api/post/{postId}/comment/{commentId:guid}` | `Post.Comment` / `Post.Moderate` + Author or Moderator | Route `postId`, `commentId` | `LIVE` -> `204 No Content` |
| `DELETE` | `/api/post/{postId}` | `Post.Delete` + Author or `Post.Moderate` | Route `postId` | `LIVE` -> `204 No Content` |

**Feed Media Rules (`MediaService.cs` & `CreatePostCommandHandler.cs`):**
* Requires non-empty `text` **OR** `>= 1` media file (`404 NO_TEXT_OR_MEDIA_FOUND` otherwise).
* **Maximum 3 media files per post** (`400 MEDIA_COUNT_EXCEEDED`).
* **Max 50 MB per file** (`413 MEDIA_SIZE_EXCEEDED`).
* **Allowed MIME types:** Images (`image/jpeg`, `image/png`, `image/gif`) & Videos (`video/mp4`, `video/quicktime`, `video/webm`) (`415 UNSUPPORTED_MEDIA_TYPE`).
* **Author Hydration:** `MediaService` batches cache-missed `userIds` to `POST /api/employee/user-summaries` via `EmployeeService:BaseUrl` + `IMemoryCache` (10-min sliding / 30-min absolute TTL) to populate `postedByName` & `commentedByName`.

**`GetFeedResponse` Shape:**
```json
{
  "posts": [
    {
      "id": "uuid",
      "userId": "uuid",
      "postedByName": "Mohd Ali Rizvi",
      "text": "Welcome to Q4 Townhall!",
      "media": [
        {
          "id": "uuid",
          "mediaType": "Image",
          "url": "https://res.cloudinary.com/.../image/upload/.../post-media/guid.png",
          "sortOrder": 0
        }
      ],
      "likeCount": 4,
      "commentCount": 2,
      "isLikedByCurrentUser": true,
      "createdAt": "2026-12-06T09:00:00Z"
    }
  ],
  "totalCount": 18,
  "hasMore": true
}
```

### 12.2. Employee Documents (`api/employee/{employeeId}/document`) — `LIVE`

* **Ownership (`EmployeeDocumentController`):** Requires `employeeId == JWT.EmployeeId` OR `Document.Manage` (`403 FORBIDDEN` otherwise). Verify endpoint requires `Document.Manage`.

| Method | Route | Permission + Ownership | Inputs | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/employee/{employeeId}/document` | `Document.Upload` + `Self OR Document.Manage` | `multipart/form-data`: `file`, `documentType` string name | `DocumentModel` |
| `GET` | `/api/employee/{employeeId}/document` | `Document.Get` + `Self OR Document.Manage` | Route `employeeId` | `DocumentModel[]` (`uploadedAt desc`) |
| `GET` | `/api/employee/{employeeId}/document/{documentId}/download` | `Document.Get` + `Self OR Document.Manage` | — | Binary stream (`Axios { responseType: 'blob' }` with Bearer JWT) |
| `DELETE` | `/api/employee/{employeeId}/document/{documentId}` | `Document.Delete` + `Self OR Document.Manage` | — | `204 No Content` *(also destroys Cloudinary object)* |
| `POST` | `/api/employee/{employeeId}/document/{documentId}/verify` | `Document.Manage` | Empty body | `DocumentModel` (`isVerified: true`) |

**Document Upload Constraints (`DocumentService.cs`):**
* **Max 10 MB** (`10,485,760` bytes), non-empty (`> 0 B`).
* **Allowed MIME types:** `application/pdf`, `image/jpeg`, `image/png`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`.
* **`documentType` strings:** `AadharCard`, `PanCard`, `Resume`, `OfferLetter`, `EducationCertificate`, `ExperienceLetter`, `BankProof`, `PaySlip`, `Other`.

### 12.3. Employee Profile Picture (`api/employee/{employeeId:guid}/profile-picture`) — `LIVE`

* **Ownership (`ProfilePictureController`):** Upload/Delete require `employeeId == JWT.EmployeeId` OR `Document.Manage` (`403 FORBIDDEN` otherwise). `GET` is available to any authenticated user (`[Authorize]`).

| Method | Route | Permission + Ownership | Inputs | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/employee/{employeeId:guid}/profile-picture` | `ProfilePicture.Upload` + `Self OR Document.Manage` | `multipart/form-data`: `file` (`image/jpeg`, `image/png`, `image/webp`, `<= 2 MB`) | `ProfilePictureResponse` (`{ id, employeeId, userId, url, fileSizeBytes }`) |
| `GET` | `/api/employee/{employeeId:guid}/profile-picture` | Authenticated (`[Authorize]`) | Route `employeeId` | `ProfilePictureResponse` (`404` if none) |
| `DELETE` | `/api/employee/{employeeId:guid}/profile-picture` | `ProfilePicture.Upload` + `Self OR Document.Manage` | Route `employeeId` | `204 No Content` |

---

## 13. Concurrent Backend Roadmap Summary (Reference for UI Sync Gates)

See [EmpoAPI Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md) for implementation details:

| Gate | Sync Target | Endpoints & Fixes Delivered |
| :--- | :--- | :--- |
| **Part 1** *(Pre-UI Start)* | Before JustFlow Task 1.2 | `LoginResponse` `fullName`+`email`; `Employee.ManageAny` + `UpdateEmployee` bug fix; `GET /api/attendence/{id}/today` + `Attendance.ManageAny`; Leave `Approve` balance check + `Cancel`/same-year rules; `MediaService` `CreatePost` `UserId` + 0-byte `400`; move `DeleteUser` to `api/test/` |
| **Track 2A** *(Sync Checkpoint 1)* | After UI Phase 2 | `MediaService` Consul batch author hydration (`POST /api/employee/user-summaries`) + `PUT /post` + `DELETE .../comment`; `attendence/active-employee` Date/Org filters; `attendence/list` From/To/Status/Pagination; `attendence/{id}/summary`; `attendence/team/{id}`; `EmployeeModel` Org enrichment; `PATCH employee/{id}/status`; `GET employee/manager/{id}`; `GET employee/celebrations`; `GET leave-request/on-leave-today`; Branch/Department/Batch bug fixes |
| **Track 2B** *(Sync Checkpoint 2)* | After UI Phase 3 | `GET role/{id}` `permissions[]` + `PUT role/{id}/permissions` sync; `POST user/list` + `PATCH user/{id}/status`; Role repo/status bug fixes; LeaveType uniqueness; uniform list `.Skip()/.Take()`; Swagger attributes & `HolidayEntity` migration |
