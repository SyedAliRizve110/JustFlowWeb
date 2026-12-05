# JustFlow × EmpoAPI — Complete Frontend API Reference Contract

**Document Version:** `1.0.0`  
**Target Frontend:** JustFlow (React + Vite JS)  
**Backend Source:** `EmpoAPI` (`Empo.EmloyeeService.Api` & `Empo.MediaService.Api`)  
**Sibling Docs (Planned / Workspace):** `Architecture.md` · `EdgeCases.md` · `ImplementationPlan.md` · [Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md)

---

## 1. Service Topology & Base URLs

JustFlow connects directly to two ASP.NET Core (.NET 10) microservices in local development until the YARP API Gateway (`Empo.ApiGateway`) is enabled post-Phase 2.

```mermaid
flowchart LR
    UI["JustFlow Frontend<br/>Vite (http://localhost:5173)"] -->|Auth, Org, Attendance, Leaves| EMP["EmployeeService API<br/>https://localhost:7208<br/>http://localhost:5049"]
    UI -->|Company Feed, Post Media, Docs| MED["MediaService API<br/>https://localhost:7286<br/>http://localhost:5200"]
    EMP -.->|Shared JWT Signing Key & Issuer| MED
```

| Service | HTTPS Base URL | HTTP Base URL | Swagger UI | CORS Allowed Origins |
| :--- | :--- | :--- | :--- | :--- |
| **EmployeeService** | `https://localhost:7208` | `http://localhost:5049` | `/swagger` | `http://localhost:4200`, `http://localhost:5173` |
| **MediaService** | `https://localhost:7286` | `http://localhost:5200` | `/swagger` | `http://localhost:4200`, `http://localhost:5173` |
| **ApiGateway** *(Post-Phase 2)* | *(Template stub)* | — | — | Planned YARP single-origin proxy |

### Vite Environment Variables (Recommended)

```env
VITE_EMPLOYEE_API_URL=https://localhost:7208
VITE_MEDIA_API_URL=https://localhost:7286
```

---

## 2. Authentication, Headers & JWT Anatomy

### 2.1. Required Request Headers

| Header | Required On | Value |
| :--- | :--- | :--- |
| `Authorization` | All endpoints except `POST /api/auth/login` and `PATCH /api/auth/forgot-password` | `Bearer <accessToken>` |
| `Content-Type` | JSON requests | `application/json` |
| `Content-Type` | `POST /api/post` and `POST /api/employee/{employeeId}/document` | `multipart/form-data` *(let browser/Axios set boundary automatically)* |

### 2.2. JWT Claims & Lifetimes

* **Access Token Expiry:** **30 minutes** (`DateTime.UtcNow.AddMinutes(30)` in `JwtServices.cs`).
* **Refresh Token Expiry:** **7 days** (`DateTime.UtcNow.AddDays(7)` in `LoginCommandHandler.cs`).
* **Claims Embedded in Access Token:**
  * `sub` (`JwtRegisteredClaimNames.Sub`) & `http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier`: User GUID
  * `http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress`: User Email
  * `http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name`: UserName
  * `http://schemas.microsoft.com/ws/2008/06/identity/claims/role`: Role Name (`Admin`, `HR`, `Manager`, `Employee`, etc.)
  * `EmployeeId`: Employee GUID
  * `jti`: Unique token GUID
  * `permission`: Zero or more permission string claims (e.g., `"Attendence.ClockIn"`, `"Post.View"`)

> [!IMPORTANT]
> Both `EmployeeService` and `MediaService` validate the exact same HMAC-SHA256 JWT token via `AddSharedJwtAuth`. **MediaService does not query the database for permissions** — it evaluates `[HasPermission(...)]` directly from the `"permission"` claims inside the bearer token. When an Admin updates Role Permissions via `RoleController`, affected users must re-login to receive updated JWT claims.

### 2.3. Seeded Default Admin Credentials (`DataSeeder.cs`)

| Field | Seeded Value |
| :--- | :--- |
| **Login Email** | `admin@empo.com` *(Note: employee profile email is `alirizvi9721@gmail.com`)* |
| **Password** | `admin@123` |
| **Admin UserId** | `c0138cd8-98c8-44c1-aa79-ac489e57d1b5` |
| **Admin EmployeeId** | `31f29e8c-1ccb-400b-99f8-9d03194ebc23` |
| **Admin RoleId** | `e4b49093-ab55-47a2-91ef-1681372c7e6c` |
| **Default Employee RoleId** | `364b4583-c5cf-468e-a269-fbef8e683738` |

> At startup, `EmployeeService` (`ServiceExtensions.SeedAdminPermissions`) automatically syncs every constant in `Permissions.cs` into `Permission` and grants all of them to `AdminRoleId`.

---

## 3. Serialization, Envelopes, Error Format & Shared Types

### 3.1. JSON Naming & Date/Enum Formats
* **Case Convention:** Default ASP.NET Core `System.Text.Json` **camelCase** (`firstName`, `employeeId`, `totalRecords`, `collection`, `ifscCode`, `clockInIP`, `clockInDevice`).
* **Date & Time Types:**
  * `DateOnly`: ISO `"YYYY-MM-DD"` (e.g., `"2026-12-05"`).
  * `TimeOnly`: `"HH:mm:ss"` or `"HH:mm:ss.fffffff"` (UTC server time for attendance).
  * `DateTime`: ISO-8601 UTC timestamp (e.g., `"2026-12-05T09:30:00Z"`).
* **Enum Serialization:** `System.Text.Json` uses **integer** enum values unless explicitly converted to `.ToString()` in a DTO (exact mapping in [Section 4](#4-enumerations-and-permission-constants)).

### 3.2. Shared Filter & ID Wrapper Schemas

Many list endpoints inherit `ModelFilterBase`:

```json
{
  "sortBy": "string | null",
  "sortDirection": 1,
  "pageSize": 15,
  "pageNumber": 1
}
```
* Defaults: `pageNumber = 1`, `pageSize = 15` (values `<= 0` fall back to default).
* `sortDirection`: `1` (`Asc`), `2` (`Desc`).

Many create/update endpoints return a minimal ID wrapper DTO (`EmployeeDto`, `BranchDto`, `DepartmentDto`, `DesignationDto`, `EmployeeBankDto`, `EmployeeEducationDto`, `EmployeeWorkHistoryDto`, `HolidayDto`, `LeaveBalanceDto`, `LeaveRequestDto`, `LeaveTypeDto`, `PermissionDto`, `RoleDto`):

```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6"
}
```

### 3.3. Global Error Response Envelope (`GlobalExceptionMiddleware`)

All handled application/domain exceptions across **both** services return `ErrorResponse` in camelCase:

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
| `BadRequestException` / `ArgumentException` | `400 Bad Request` | `BAD_REQUEST` | Validation / business-rule violation |
| `FluentValidation.ValidationException` | `400 Bad Request` | `VALIDATION_FAILED` | Populates `errors: { "Field": ["msg"] }` |
| `[ApiController]` ModelState DataAnnotations | `400 Bad Request` | *(RFC 7807)* | Returns `{ title, status: 400, errors: { "Field": [...] }, traceId }` |
| `AuthenticationException` / `UnauthorizedAccessException` | `401 Unauthorized` | `AUTHENTICATION_FAILED` / `UNAUTHORIZED` | Invalid credentials, missing/expired JWT |
| `ForbiddenException` / `[HasPermission]` | `403 Forbidden` | `FORBIDDEN` *(or empty 403 from ASP.NET Policy)* | Missing permission claim or resource ownership |
| `NotFoundException` / `KeyNotFoundException` | `404 Not Found` | `NOT_FOUND` | Missing entity (`"{Entity} with id '...' was not fount."` note backend typo `"fount"`) |
| `MediaNotFoundException` | `404 Not Found` | `NO_TEXT_OR_MEDIA_FOUND` | Post submitted with neither text nor files |
| `AlreadyExistsException` | `409 Conflict` | `ALREADY_EXISTS` | Duplicate email, bank account, role, leave balance year, holiday |
| `ConflictException` | `409 Conflict` | `CONFLICT` | Already clocked in, overlapping leave request |
| `MediaTypeException` | `415 Unsupported Media Type` | `UNSUPPORTED_MEDIA_TYPE` | Custom media type error |
| `InvalidOperationAppException` | `422 Unprocessable Entity` | `INVALID_OPERATION` | No active clock-in session on clock-out |
| Unhandled / `BadHttpRequestException` | `500 Internal Server Error` | `INTERNAL_SERVER_ERROR` | Raw message shown only in Development |

### 3.4. Server-Side Pagination Support Matrix

Only **4** list endpoints apply SQL `.Skip()/.Take()` on the server today; the rest return all matching records wrapped in `{ collection, totalRecords }` despite accepting `ModelFilterBase` fields:

| Endpoint | Pagination (`Skip`/`Take`) | Sorting (`sortBy` / `sortDirection`) | `search` Handling |
| :--- | :--- | :--- | :--- |
| `POST /api/leave-balance/list` | **Yes** | Fixed (`year desc, employeeName, leaveTypeName`) | Nullable (`Search`) |
| `POST /api/leave-request/list` | **Yes** | **Yes** (`startdate`, `status`, `numberofdays`, default `appliedAt`) | Nullable (`Search`) |
| `POST /api/holiday/list` | **Yes** | Fixed (`date asc`) | Nullable (`Search`) |
| `GET /api/post/feed` | **Yes** (`pageNumber`, `pageSize` default `20`) | Fixed (`createdAt desc`) | N/A |
| All other `POST .../list` & `employee-list` | **No** *(returns all matches; handle client-side paging)* | **No** *(default/unordered)* | Pass `search: ""` |
| `POST /api/attendence/list` | **No** | Fixed (`date desc`) | Filter `{ employeeId, date }` |

---

## 4. Enumerations and Permission Constants

### 4.1. Enums

| Enum | Values | Wire Format |
| :--- | :--- | :--- |
| `EmployeeRoleEnum` | `Admin = 1`, `Manager = 2`, `Employee = 3` | Integer (`1` \| `2` \| `3`) |
| `AttendanceSessionStatus` | `Active = 0`, `InActive = 1` | Integer (`0` \| `1`) |
| `LeaveRequestStatus` | `Pending = 1`, `Approved = 2`, `Rejected = 3`, `Cancelled = 4` | Integer + helper string `statusName` on `LeaveRequestModel` |
| `SortDirection` | `Asc = 1`, `Desc = 2` | Integer (`1` \| `2`) |
| `MediaType` | `Image = 1`, `Video = 2`, `Document = 3` | String (`"Image"` \| `"Video"`) on `PostMediaModel` |
| `DocumentType` | `AadharCard = 1`, `PanCard = 2`, `Resume = 3`, `OfferLetter = 4`, `EducationCertificate = 5`, `ExperienceLetter = 6`, `BankProof = 7`, `PaySlip = 8`, `Other = 99` | Upload as **string name** (`"PanCard"` etc.); returned as string on `DocumentModel` |

### 4.2. Permission Constants Matrix (`Permissions.cs` & `MediaPermissions.cs`)

| Domain | Constants |
| :--- | :--- |
| **Employee** | `Employee.Create`, `Employee.Get`, `Employee.Update`, `Employee.List` |
| **Attendance** | `Attendence.ClockIn`, `Attendence.ClockOut`, `Attendence.List`, `Attendence.Active-Employee` |
| **Branch** | `Branch.Create`, `Branch.Get`, `Branch.Update`, `Branch.List`, `Branch.Employee-List`, `Branch.Assign-Employee`, `Branch.Assign-Manager` |
| **Department** | `Department.Create`, `Department.Get`, `Department.Update`, `Department.List`, `Department.Employee-List` *(unused)*, `Department.Assign-Employee`, `Department.Assign-Manager` |
| **Designation** | `Designation.Create`, `Designation.Get`, `Designation.Update`, `Designation.List`, `Designation.Employee-List`, `Designation.Assign-Designation` |
| **Bank / Work / Edu** | `EmployeeBank.Create`, `EmployeeBank.Update`, `EmployeeBank.Get`, `WorkHistory.Create`, `WorkHistory.Update`, `WorkHistory.Get`, `EmployeeEducation.Create`, `EmployeeEducation.Update`, `EmployeeEducation.Get` |
| **Role & Permission** | `Permission.Create`, `Permission.List`, `Role.Create`, `Role.Get`, `Role.Update`, `Role.List`, `Role.Status`, `Role.Assign-Permission`, `Role.Revoke-Permission`, `Role.Assign-User` |
| **Leave & Holiday** | `LeaveType.Manage`, `LeaveType.Get`, `LeaveBalance.Get`, `LeaveBalance.Add`, `LeaveBalance.Adjust`, `LeaveBalance.Initialize`, `LeaveBalance.List`, `LeaveRequest.Apply`, `LeaveRequest.Get`, `LeaveRequest.History`, `LeaveRequest.Manager`, `LeaveRequest.List`, `LeaveRequest.Approve`, `LeaveRequest.Reject`, `LeaveRequest.Cancel`, `Holiday.Create`, `Holiday.Update`, `Holiday.Delete`, `Holiday.List` |
| **Media & Documents** | `Post.Create`, `Post.View`, `Post.Moderate`, `Post.Like`, `Post.Comment`, `Post.Delete`, `Document.Manage`, `Document.Upload`, `Document.Get`, `Document.Delete` |

---

## 5. Authentication & User Access (`api/auth`)

**Base URL:** `EmployeeService` · **Controller:** `AuthController` (`[AllowAnonymous]`)

### 5.1. Endpoints Overview

| Method | Route | Auth | Actual HTTP Success Body |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | `200 OK` -> `LoginResponse` |
| `PATCH` | `/api/auth/forgot-password` | Public | `200 OK` -> `boolean` *(Swagger attr says `LoginResponse`, actual handler returns `bool`)* |

### 5.2. `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "admin@empo.com",
  "password": "admin@123"
}
```

**Response (`200 OK`):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "Base64_64Bytes...",
  "accessTokenExpiresAt": "2026-12-05T05:17:00Z",
  "userId": "c0138cd8-98c8-44c1-aa79-ac489e57d1b5",
  "employeeId": "31f29e8c-1ccb-400b-99f8-9d03194ebc23",
  "role": "Admin",
  "permissions": [
    "Employee.Create",
    "Attendence.ClockIn",
    "Post.View"
  ]
}
```
* **Errors:** `401 UNAUTHORIZED` (`"Invalid email or password."` or `"User account is inactive"`).

### 5.3. `PATCH /api/auth/forgot-password`

> [!WARNING]
> **Security Note (Pre-Phase 3 Backend Fix):** Currently resets a user's password directly by `email` without an email verification token/OTP. UI must only expose this carefully in development until verified-reset + `change-password` + `refresh` endpoints land post-Phase 2.

**Request Body:** `{ "email": "user@company.com", "password": "NewPassword@123" }`  
**Response (`200 OK`):** `true` | `false`  
**Errors:** `401 AUTHENTICATION_FAILED` if email does not exist.

---

## 6. Employees & Onboarding (`api/employee`)

**Base URL:** `EmployeeService` · **Controller:** `EmployeeController`

| Method | Route | Permission | Purpose & Return |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/employee` | `Employee.Create` | Create employee + auto-provision active `UserEntity` (Default Role: `EmployeeRoleId` + CSPRNG temp password) -> `200 OK { id }` |
| `PUT` | `/api/employee` | `Employee.Update` | Full update of employee + nested address/phone -> `200 OK { id }` |
| `GET` | `/api/employee/{employeeId}` | `Employee.Get` | Fetch single `EmployeeModel` -> `200 OK` |
| `POST` | `/api/employee/list` | `Employee.List` | Search/list employees (`firstName`, `lastName`, `email`, `phone.number`) -> `200 OK` |

### 6.1. `POST /api/employee`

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
* **Field Limits:** `lastName` max 100, `email` max 200 (unique check throws `409 ALREADY_EXISTS`), `countryCode` max 3, `number` max 20, `address1`/`address2` max 256 (`address2` optional), `city`/`state` max 60, `zipCode` max 6, `country` max 100.
* **Side Effect:** Automatically executes `CreateUserCommand`, creating a `User` login with the same email, `RoleId = 364b4583-c5cf-468e-a269-fbef8e683738` (`Employee`), and a randomly generated temporary password. (Until email delivery is wired, Admin uses forgot-password or DB seed for initial test logins).

### 6.2. `GET /api/employee/{employeeId}` & `PUT /api/employee` (`EmployeeModel`)

```json
{
  "id": "31f29e8c-1ccb-400b-99f8-9d03194ebc23",
  "firstName": "Mohd",
  "lastName": "Ali Rizvi",
  "email": "alirizvi9721@gmail.com",
  "dateOfBirth": "2000-02-01",
  "isActive": true,
  "employeeRole": 1,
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
* **Quirks for UI:**
  * `PUT /api/employee` replaces/maps the full `EmployeeModel`, so **always fetch `GET /api/employee/{id}` first and preserve `id`, `addressId`, `address.id`, `phone.id`, `isActive`**.
  * Current `EmployeeModel` does not yet return `departmentId/Name`, `branchId/Name`, `designationId/Name` (scheduled post-Phase 2).

### 6.3. `POST /api/employee/list`

**Request:** `{ "search": "", "sortBy": "", "sortDirection": 1, "pageNumber": 1, "pageSize": 15 }`  
**Response:** `{ "collection": [ /* EmployeeModel[] */ ], "totalRecords": 12 }`

---

## 7. Employee Profile Sub-Resources (Bank, Education, Work History)

**Base URL:** `EmployeeService`

| Resource | Endpoint | Permission | Payload / Behavior Notes |
| :--- | :--- | :--- | :--- |
| **Bank Create** | `POST /api/bank` | `EmployeeBank.Create` | Checks unique `accountNumber` (`409` on duplicate). Returns `{ id }`. |
| **Bank Update** | `PUT /api/bank` | `EmployeeBank.Update` | Sends `EmployeeBankModel` (with `id` & `employeeId`). Returns `{ id }`. |
| **Bank Get** | `GET /api/bank/{employeeId}` | `EmployeeBank.Get` | Returns `EmployeeBankModel`. **Throws `404 NOT_FOUND` if none exists yet** — UI should treat `404` as empty state! |
| **Education Create** | `POST /api/education` | `EmployeeEducation.Create` | **Batch array:** `{ "education": [ CreateEmployeeEducationModel ] }`. Returns `{ id: employeeId }`. |
| **Education Update** | `PUT /api/education` | `EmployeeEducation.Update` | Single `EmployeeEducationModel`. Returns `{ id }`. |
| **Education Get** | `GET /api/education/{employeeId}` | `EmployeeEducation.Get` | Returns `EmployeeEducationModel[]` ordered by `startYear asc` (`[]` if empty). |
| **WorkHistory Create** | `POST /api/employee-work-history` | `WorkHistory.Create` | **Batch array:** `{ "workHistory": [ CreateEmployeeWorkHistoryModel ] }`. |
| **WorkHistory Update** | `PUT /api/employee-work-history` | `WorkHistory.Update` | Single `UpdateEmployeeWorkHistoryRequest`. |
| **WorkHistory Get** | `GET /api/employee-work-history/{employeeId}` | `WorkHistory.Get` | Returns `EmployeeWorkHistoryModel[]` (with nested `designation`, `department`, `branch`) ordered by `startDate asc`. |

### 7.1. Sub-Resource Schema Payloads

<details>
<summary>Expand Bank, Education & WorkHistory JSON Schemas</summary>

**`CreateEmployeeBankRequest` (`POST /api/bank`):** *(For `PUT /api/bank`, include `"id": "uuid"`)*
```json
{
  "employeeId": "uuid",
  "bankName": "HDFC Bank",
  "accountHolderName": "Aarav Sharma",
  "accountNumber": "50100234567890",
  "ifscCode": "HDFC0001234",
  "branchName": "Indiranagar Branch"
}
```
*Limits: `bankName` 150, `accountHolderName` 150, `accountNumber` 30, `ifscCode` 15, `branchName` 150 (optional).*

**`CreateEducationRequestModel` (`POST /api/education`):**
```json
{
  "education": [
    {
      "employeeId": "uuid",
      "degree": "B.Tech Computer Science",
      "institution": "NIT Allahabad",
      "fieldOfStudy": "Computer Science",
      "startYear": 2016,
      "endYear": 2020,
      "percentage": 84.5
    }
  ]
}
```
*For `PUT /api/education`, send a flat single object with `"id": "uuid"`. Limits: `degree` 100 (required), `institution` 150, `fieldOfStudy` 150.*

**`CreateEmployeWorkHistoryRequest` (`POST /api/employee-work-history`):**
```json
{
  "workHistory": [
    {
      "employeeId": "uuid",
      "designationId": "uuid",
      "departmentId": "uuid-or-null",
      "branchId": "uuid-or-null",
      "startDate": "2024-01-15",
      "endDate": null,
      "remarks": "Promoted to Senior Engineer"
    }
  ]
}
```
*For `PUT /api/employee-work-history`, send flat object `{ id, employeeId, designationId, departmentId, branchId, startDate, endDate, remarks }` (`remarks` max 500).*

</details>

---

## 8. Organization Structure (Branches, Departments, Designations)

**Base URL:** `EmployeeService`

### 8.1. Branches (`api/branch`)

| Method | Route | Permission | Request Body | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/branch` | `Branch.Create` | `{ name, branchCode, address: CreateBranchAddressModel }` | `{ id }` |
| `PUT` | `/api/branch` | `Branch.Update` | `BranchModel` `{ id, name, branchCode, address: AddressModel, isActive }` | `{ id }` |
| `GET` | `/api/branch/{branchId}` | `Branch.Get` | — | `BranchModel` *(includes `address`)* |
| `POST` | `/api/branch/list` | `Branch.List` | `{ search, sortBy, sortDirection, pageNumber, pageSize }` | `{ collection: BranchModel[], totalRecords }` *(`address` omitted in list)* |
| `POST` | `/api/branch/employee-list` | `Branch.Employee-List` | `{ branchId, search, ...ModelFilterBase }` | `{ collection: [{ id, name, email, isActive }], totalRecords }` |
| `POST` | `/api/branch/assign-employee` | `Branch.Assign-Employee` | `{ branchId, employeeId: Guid[], managerId?: Guid }` | `{ id: branchId }` |
| `POST` | `/api/branch/assign-manager` | `Branch.Assign-Manager` | `{ branchId, managerId }` | `{ id: branchId }` |

### 8.2. Departments (`api/department`)

| Method | Route | Permission Required | Request Body | Response / Quirk |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/department` | `Department.Create` | `{ name, description, isActive, managerId? }` | `{ id }` |
| `PUT` | `/api/department` | `Department.Update` | `{ id, name, description?, isActive, managerId }` | `{ id }` |
| `GET` | `/api/department/{departmentId}` | *Valid JWT only* | — | `{ id, name, description, isActive, managerId }` |
| `POST` | `/api/department/list` | `Department.Get` | `{ search, ...ModelFilterBase }` | `{ collection: DepartmentModel[], totalRecords }` |
| `POST` | `/api/department/department-employee-list` | `Department.List` | `{ departmentId, search, ...ModelFilterBase }` | `{ collection: [{ id, name, email, isActive }], totalRecords }` |
| `POST` | `/api/department/assign-employee` | `Department.Assign-Employee` | `{ departmentId, employeesId: Guid[] }` | `{ id: departmentId }` *(Notice property name is `employeesId`, plural)* |
| `POST` | `/api/department/assign-manager` | `Department.Assign-Manager` | `{ departmentId, managerId }` | `{ id: departmentId }` |

> [!NOTE]
> `DepartmentController` has slightly mismatched permission attributes (`list` checks `Department.Get`, `department-employee-list` checks `Department.List`, and `GET /{id}` has no `[HasPermission]`). Frontend UI guards should check `Department.List` / `Department.Get` cleanly, while backend permissions remain aligned in Admin role.

### 8.3. Designations (`api/designation`)

| Method | Route | Permission | Request Body | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/designation` | `Designation.Create` | `{ name, description, isActive }` | `{ id }` |
| `PUT` | `/api/designation` | `Designation.Update` | `{ id, name, description, isActive }` | `{ id }` |
| `GET` | `/api/designation/{designationId}` | `Designation.Get` | — | `DesignationModel` `{ id, name, description, isActive }` |
| `POST` | `/api/designation/list` | `Designation.List` | `{ search, ...ModelFilterBase }` | `{ collection: DesignationModel[], totalRecords }` |
| `POST` | `/api/designation/employee-list` | `Designation.Employee-List` | `{ designationId, search, ...ModelFilterBase }` | `{ collection: [{ id, name, email, isActive }], totalRecords }` |
| `POST` | `/api/designation/assign-designation` | `Designation.Assign-Designation` | `{ employeeId, designationId }` | `{ id: designationId }` |

---

## 9. Roles & Permissions (`api/role` & `api/permission`)

**Base URL:** `EmployeeService`

| Method | Route | Permission | Request Body | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/permission` | `Permission.Create` | `{ name, description, isActive }` | `{ id }` |
| `POST` | `/api/permission/list` | `Permission.List` | `{ search, ...ModelFilterBase }` | `{ collection: [{ id, name, description, isActive }], totalRecords }` |
| `POST` | `/api/role` | `Role.Create` | `{ name, description }` | `{ id }` |
| `PUT` | `/api/role` | `Role.Update` | `{ id, name, description, isActive }` | `{ id }` |
| `GET` | `/api/role/{roleId}` | `Role.Get` | — | `{ id, name, description, isActive }` |
| `POST` | `/api/role/list` | `Role.List` | `{ search, isActive, ...ModelFilterBase }` | `{ collection: [{ id, name, description, isActive }], totalRecords }` *(default `isActive: true`)* |
| `POST` | `/api/role/status` | `Role.Status` | `{ id, isActive }` | `{ id }` |
| `POST` | `/api/role/assign-permission` | `Role.Assign-Permission` | `{ roleId, permissionId: Guid[] }` | `{ id: roleId }` |
| `POST` | `/api/role/revoke-permission` | `Role.Revoke-Permission` | `{ roleId, permissionId }` | `{ id: roleId }` |
| `POST` | `/api/role/assign-user` | `Role.Assign-User` | `{ roleId, userId }` | `{ id: roleId }` |

---

## 10. Attendance (`api/attendence`) — Critical for JustFlow Home

**Base URL:** `EmployeeService` · **Controller:** `AttendenceController`

> [!WARNING]
> Note the route spelling is **`/api/attendence`** (with an **`e`**, not `attendance`). Also, `clockIn` and `clockOut` return **`200 OK` with an empty response body**, and **both strictly reject Saturdays and Sundays** (`400 BAD_REQUEST: "Clock-in/Clock-out is only allowed on weekdays (Monday to Friday)."`).

| Method | Route | Permission | Request Body | Actual Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/attendence/clockIn` | `Attendence.ClockIn` | `{ employeeId, clockInIP?, clockInDevice? }` | `200 OK` *(empty body)* |
| `POST` | `/api/attendence/clockOut` | `Attendence.ClockOut` | `{ employeeId, clockOutIP?, clockOutDevice? }` | `200 OK` *(empty body)* |
| `POST` | `/api/attendence/list` | `Attendence.List` | `{ employeeId?: Guid, date?: "YYYY-MM-DD" }` | `200 OK -> AttendanceListResponse` |
| `POST` | `/api/attendence/active-employee` | `Attendence.Active-Employee` | `{ search, ...ModelFilterBase }` | `200 OK -> ActiveEmployeeListResponse` |

### 10.1. Resolving "Today's Attendance" on JustFlow Home (Phases 1–2)
Until the dedicated `GET /api/attendence/{employeeId}/today` endpoint is added post-Phase 2:
1. Send `POST /api/attendence/list` with `{ "employeeId": currentEmployeeId, "date": todayUtcOrServerDateYYYYMMDD }`.
2. Inspect `collection`:
   * If empty `[]`: **Not Clocked In** -> Show `"Clock In"` primary Aqua button (unless weekend -> show weekday-only info state).
   * If session exists with `status === 0` (`Active`): **Clocked In** -> Show live elapsed timer from `date + "T" + clockInTime + "Z"` (UTC -> local) + `"Clock Out"` action.
   * If latest session has `status === 1` (`InActive`): **Completed Shift** -> Show `clockInTime`, `clockOutTime`, `workedHours`.

### 10.2. `AttendanceListResponse` & `EmployeeAttendanceModel`

```json
{
  "collection": [
    {
      "id": "uuid",
      "employeeId": "uuid",
      "date": "2026-12-04",
      "clockInTime": "04:02:15.1234567",
      "clockOutTime": "12:45:00.0000000",
      "workedHours": 8.7,
      "status": 1,
      "clockInIP": "192.168.1.10",
      "clockOutIP": "192.168.1.10",
      "clockInDevice": "Chrome / Windows",
      "clockOutDevice": "Chrome / Windows"
    }
  ],
  "totalRecords": 1
}
```
* **Important:** Server sets `clockInTime` and `clockOutTime` using **`DateTime.UtcNow`** and `date` using **`DateTime.Today`**. Always append `"Z"` / interpret times as UTC in the frontend before converting to local display time.

### 10.3. `POST /api/attendence/active-employee`
**Request:** `{ "search": "" }`  
**Response:** `{ "collection": [{ "employeeId": "uuid", "name": "Mohd Ali Rizvi", "status": 0 }], "totalRecords": 1 }`

---

## 11. Leaves & Holidays (`api/leave-type`, `api/leave-balance`, `api/leave-request`, `api/holiday`)

**Base URL:** `EmployeeService`

### 11.1. Leave Types (`api/leave-type`)

| Method | Route | Permission | Body / Query | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/leave-type` | `LeaveType.Manage` | `{ name, defaultDaysPerYear, isPaid, isActive }` | `{ id }` |
| `PUT` | `/api/leave-type` | `LeaveType.Manage` | `{ id, name, defaultDaysPerYear, isPaid, isActive }` | `{ id }` |
| `GET` | `/api/leave-type/active` | `LeaveType.Get` | — | `LeaveTypeRequestModel[]` *(dropdown source)* |
| `GET` | `/api/leave-type/{id:guid}` | `LeaveType.Get` | Route `id` | `{ id, name, defaultDaysPerYear, isPaid, isActive }` |
| `PATCH` | `/api/leave-type/{id:guid}/status` | `LeaveType.Manage` | `{ isActive: true \| false }` | `{ id }` |
| `POST` | `/api/leave-type/list` | `LeaveType.Get` | `{ search, ...ModelFilterBase }` | `{ collection: LeaveTypeRequestModel[], totalRecords }` |

### 11.2. Leave Balances (`api/leave-balance`)

| Method | Route | Permission | Body / Query | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/leave-balance/{employeeId}` | `LeaveBalance.Get` | `?year=2026` *(optional)* | `LeaveBalanceModel[]` |
| `POST` | `/api/leave-balance` | `LeaveBalance.Add` | `{ employeeId, year, leaveBalances: [{ leaveTypeId, totalAllocated }] }` | `true` |
| `PUT` | `/api/leave-balance/adjust` | `LeaveBalance.Adjust` | `{ id?, employeeId, leaveTypeId, year, totalAllocated?, used?, adjustmentDays?, reason? }` | `{ id }` |
| `POST` | `/api/leave-balance/initialize` | `LeaveBalance.Initialize` | `{ year, leaveTypeIds?, departmentId?, branchId? }` | `{ year, employeesProcessed, balancesCreated }` |
| `POST` | `/api/leave-balance/list` | `LeaveBalance.List` | `{ year?, employeeId?, departmentId?, branchId?, leaveTypeId?, search?, ...ModelFilterBase }` | `{ collection: LeaveBalanceModel[], totalRecords }` |

**`LeaveBalanceModel` Response Shape:**
```json
{
  "id": "uuid",
  "employeeId": "uuid",
  "employeeName": "Mohd Ali Rizvi",
  "leaveTypeId": "uuid",
  "leaveTypeName": "Casual Leave",
  "year": 2026,
  "totalAllocated": 12.0,
  "used": 2.5,
  "carriedForward": 0.0,
  "available": 9.5
}
```
* **Validation Notes:** `initialize` can run **only once per year** (`409 ALREADY_EXISTS` afterwards — use `POST /api/leave-balance` for mid-year new joiners). In `adjust`, send either `totalAllocated` (absolute override) OR `adjustmentDays` (relative delta `+/-`), never negative final balance (`400 BAD_REQUEST`).

### 11.3. Leave Requests (`api/leave-request`)

| Method | Route | Permission | Inputs | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/leave-request/{employeeId}/apply` | `LeaveRequest.Apply` | `{ leaveTypeId, startDate, endDate, numberOfDays?, isHalfDay, reason? }` | `{ id }` |
| `GET` | `/api/leave-request/calculate-days` | `LeaveRequest.Apply` | `?employeeId=...&startDate=...&endDate=...&isHalfDay=false` | `LeaveDaysCalculationModel` |
| `GET` | `/api/leave-request/{employeeId}/upcoming` | `LeaveRequest.Get` | Route `employeeId` | `LeaveRequestModel[]` |
| `GET` | `/api/leave-request/{employeeId}/history` | `LeaveRequest.History` | `?year=2026` *(optional; defaults current UTC year)* | `LeaveRequestModel[]` |
| `GET` | `/api/leave-request/manager/{managerId}` | `LeaveRequest.Manager` | Route `managerId` | `LeaveRequestModel[]` *(reports in managed dept/branch)* |
| `POST` | `/api/leave-request/list` | `LeaveRequest.List` | `LeaveRequestListRequest` | `{ collection: LeaveRequestModel[], totalRecords }` |
| `PATCH` | `/api/leave-request/{leaveId}/approve` | `LeaveRequest.Approve` | Route `leaveId` | `{ id }` *(Pending -> Approved, increments `balance.Used`)* |
| `PATCH` | `/api/leave-request/{leaveId}/reject` | `LeaveRequest.Reject` | Body `{ rejectionReason? }` *(nullable)* | `{ id }` *(Pending -> Rejected)* |
| `PATCH` | `/api/leave-request/{leaveId}/cancel` | `LeaveRequest.Cancel` | Route `leaveId` | `{ id }` *(Pending/Approved -> Cancelled; reverts `balance.Used` if was Approved)* |

**Live Day Calculation Preview (`GET /api/leave-request/calculate-days`):**
```json
{
  "calendarDays": 5,
  "weekendDays": 2,
  "holidayDays": 1,
  "workingDays": 2.0
}
```
* **Important:** Server always recomputes `workingDays` on `apply` (excludes Saturdays, Sundays, and holidays; sets `0.5` if `isHalfDay: true` on a single working day). Rejects `400` if `workingDays <= 0`, half-day spans `> 1` day, leave type is inactive, or balance insufficient for paid leave; rejects `409 CONFLICT` on overlapping Pending/Approved requests.

**`LeaveRequestModel` Response Shape:**
```json
{
  "id": "uuid",
  "employeeId": "uuid",
  "employeeName": "Aarav Sharma",
  "employeeEmail": "aarav.sharma@justflow.io",
  "leaveTypeId": "uuid",
  "leaveTypeName": "Casual Leave",
  "startDate": "2026-12-10T00:00:00Z",
  "endDate": "2026-12-11T00:00:00Z",
  "numberOfDays": 2.0,
  "reason": "Family event",
  "status": 1,
  "statusName": "Pending",
  "appliedAt": "2026-12-05T04:10:00Z",
  "approvedByUserId": null,
  "approvedDate": null,
  "rejectionReason": null,
  "departmentName": "Engineering",
  "branchName": "Bengaluru HQ"
}
```

**`LeaveRequestListRequest` (`POST /api/leave-request/list`):**
```json
{
  "status": 1,
  "employeeId": null,
  "departmentId": null,
  "branchId": null,
  "leaveTypeId": null,
  "year": 2026,
  "fromDate": null,
  "toDate": null,
  "search": "",
  "sortBy": "appliedAt",
  "sortDirection": 2,
  "pageNumber": 1,
  "pageSize": 15
}
```
*(Sortable `sortBy` keys: `"startdate"`, `"status"`, `"numberofdays"`, or default `appliedAt`)*

### 11.4. Holidays (`api/holiday`)

| Method | Route | Permission | Body | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/holiday` | `Holiday.Create` | `{ holidays: [{ name, date: "YYYY-MM-DD" }] }` | `HolidayDto[]` `[{ id }]` *(rejects past dates `< today`, request duplicates, DB duplicates)* |
| `PUT` | `/api/holiday` | `Holiday.Update` | `{ id, name, date: "YYYY-MM-DD" }` | `{ id }` *(rejects past holiday edits & past new dates)* |
| `DELETE` | `/api/holiday/{id:guid}` | `Holiday.Delete` | — | `true` *(rejects deleting past holidays `< today`)* |
| `POST` | `/api/holiday/list` | `Holiday.List` | `{ year?, search?, ...ModelFilterBase }` | `{ collection: [{ id, name, date }], totalRecords }` *(ordered `date asc`)* |

---

## 12. Media Feed & Employee Documents (`MediaService`)

**Base URL:** `MediaService` (`https://localhost:7286`)

### 12.1. Company Social Feed (`api/post`)

| Method | Route | Permission | Content-Type & Inputs | Actual Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/post` | `Post.Create` | `multipart/form-data`: `text?`, `mediaFiles` (`File[]`) | `200 OK -> PostModel` |
| `GET` | `/api/post/feed` | `Post.View` | Query: `?pageNumber=1&pageSize=20` | `200 OK -> GetFeedResponse` |
| `POST` | `/api/post/{postId}/like` | `Post.Like` | Empty body | `200 OK -> { "liked": true \| false }` |
| `POST` | `/api/post/{postId}/comment` | `Post.Comment` | `{ "text": "Great update!" }` | `200 OK -> CommentModel` |
| `GET` | `/api/post/{postId}/comments` | `Post.View` | Route `postId` | `200 OK -> CommentModel[]` |
| `DELETE` | `/api/post/{postId}` | `Post.Delete` *(+ `Post.Moderate` bypass)* | — | `204 No Content` |

**Upload Rules & Validation (`MediaService.cs`):**
* At least `text` OR `>= 1` file required (`404 NO_TEXT_OR_MEDIA_FOUND` otherwise).
* Max size per file: **50 MB** (`52,428,800` bytes).
* Allowed MIME types: Images (`image/jpeg`, `image/png`, `image/gif`) & Videos (`video/mp4`, `video/quicktime`, `video/webm`).
* **Guard on Frontend:** Never upload a `0`-byte file — backend throws `BadHttpRequestException` which currently maps to `500 INTERNAL_SERVER_ERROR` instead of `400`.

**`GetFeedResponse` (`GET /api/post/feed`):**
```json
{
  "posts": [
    {
      "id": "uuid",
      "userId": "uuid",
      "postedByName": "",
      "text": "Welcome to Q4 Townhall!",
      "media": [
        {
          "id": "uuid",
          "mediaType": "Image",
          "url": "http://localhost:7208/files/post-media/guid.png",
          "sortOrder": 0
        }
      ],
      "likeCount": 4,
      "commentCount": 2,
      "isLikedByCurrentUser": true,
      "createdAt": "2026-12-05T04:00:00Z"
    }
  ],
  "totalCount": 18,
  "hasMore": true
}
```

> [!CAUTION]
> **Critical MediaService Integration Notes for JustFlow:**
> 1. **Author Names (`postedByName` / `commentedByName`)**: In `MediaService.cs`, lines populating `PostedByName` and `CommentedByName` are currently commented out (and `CreatePost` also omits `UserId`, returning empty GUID `00000000-...`). Frontend should optimistically attach the current user's name/ID after `CreatePost`, and re-fetch feed/resolve author fallback gracefully (`"Team Member"` or employee lookup cache) until fixed post-Phase 2.
> 2. **Uploaded Media URLs**: `LocalFileStorageService.cs` defaults `PublicBaseUrl` to `"http://localhost:7208/files"` and neither service configures `UseStaticFiles` for the `storage/` folder yet. Render image/video media defensively with an `onError` fallback card so broken image URLs never crash the Home feed.

### 12.2. Employee Documents (`api/employee/{employeeId}/document`)

* **Ownership Enforcement:** Non-admin callers must have `employeeId == JWT.EmployeeId` claim; otherwise backend returns `403 FORBIDDEN`. Users with `Document.Manage` can access/verify any employee's documents.

| Method | Route | Permission | Inputs | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/employee/{employeeId}/document` | `Document.Upload` *(Self or `Document.Manage`)* | `multipart/form-data`: `file` (`IFormFile`), `documentType` (`string` enum name) | `DocumentModel` |
| `GET` | `/api/employee/{employeeId}/document` | `Document.Get` *(Self or `Document.Manage`)* | Route `employeeId` | `DocumentModel[]` *(newest first)* |
| `GET` | `/api/employee/{employeeId}/document/{documentId}/download` | `Document.Get` *(Self or `Document.Manage`)* | — | Binary file stream (`Content-Disposition` / Blob) |
| `DELETE` | `/api/employee/{employeeId}/document/{documentId}` | `Document.Delete` *(Self or `Document.Manage`)* | — | `204 No Content` |
| `POST` | `/api/employee/{employeeId}/document/{documentId}/verify` | `Document.Manage` | Empty body | `DocumentModel` (`isVerified: true`) |

**Document Upload Constraints:**
* Max file size: **10 MB** (`10,485,760` bytes).
* Allowed MIME types: `application/pdf`, `image/jpeg`, `image/png`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`.
* Valid `documentType` strings: `AadharCard`, `PanCard`, `Resume`, `OfferLetter`, `EducationCertificate`, `ExperienceLetter`, `BankProof`, `PaySlip`, `Other`.

**`DocumentModel` Response:**
```json
{
  "id": "uuid",
  "employeeId": "uuid",
  "documentType": "PanCard",
  "fileName": "pan_aarav.pdf",
  "sizeInBytes": 245120,
  "uploadedAt": "2026-12-05T04:15:00Z",
  "isVerified": false
}
```
*(Download via Axios using `{ responseType: 'blob' }` with the `Authorization` header — never use plain `<a href>` without auth because download requires a Bearer JWT).*

---

## 13. Planned Post-Phase 2 API Additions & Concurrent Backend Fixes

In accordance with project scheduling, frontend **Phases 1–2** use exclusively the live endpoints in Sections 5–12. Features relying on the following additions (documented in [Implentation.md](file:///c:/Users/aliri/source/repos/EmpoAPI/Architecture/Implentation.md)) begin in **Phase 3+**:

| Planned Endpoint / Fix | Service | Permission | Purpose in JustFlow |
| :--- | :--- | :--- | :--- |
| `POST /api/auth/refresh` & `logout` | EmployeeService | Public / Auth | Silent token renewal + server refresh-token revocation |
| `POST /api/auth/change-password` | EmployeeService | `[Authorize]` | Self-service password change for logged-in employees |
| `GET /api/attendence/{employeeId:guid}/today` | EmployeeService | `Attendence.ClockIn` | Direct single-call hydration for JustFlow Home attendance card |
| Enriched `EmployeeModel` + `PATCH /api/employee/{id:guid}/status` | EmployeeService | `Employee.Get` / `Employee.Update` | Department/Branch/Designation display on Profile/Directory + activate/deactivate offboarding |
| `GET /api/employee/manager/{managerId:guid}` | EmployeeService | `Employee.List` | Dedicated Manager Team Roster |
| `POST /api/user/list` & `PATCH /api/user/{userId:guid}/status` | EmployeeService | `User.List` / `User.Status` | Admin User Directory & Account Suspension |
| `PUT /api/post/{postId:guid}` & `DELETE .../comment/{commentId:guid}` | MediaService | `Post.Create` / `Post.Moderate` | Edit feed posts, delete comments, resolve `postedByName` & serve `/files` static storage |
| YARP Gateway (`Empo.ApiGateway`) | Gateway | — | Unified single-origin base URL replacing dual service URLs |
