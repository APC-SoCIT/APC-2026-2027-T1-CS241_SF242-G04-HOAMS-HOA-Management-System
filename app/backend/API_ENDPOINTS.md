# API Endpoints Documentation

## Base URL
```
http://localhost:8000/
```

---

## Users API (`/api/users/`)

### 1. Staff Account Create
- **Endpoint:** `POST /api/users/staff/`
- **Name:** `staff-create`
- **Authentication:** Required - `user_administrator` role
- **Request Body:**
  ```json
  {
    "email": "string (required, unique)",
    "password": "string (required, min 8 chars)",
    "first_name": "string (optional)",
    "middle_initial": "string (optional, max 4 chars)",
    "last_name": "string (optional)",
    "phone": "string (optional, max 30 chars)"
  }
  ```
- **Response:** `201 Created`
  ```json
  {
    "id": 1,
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "middle_initial": "A",
    "phone": "+1234567890",
    "status": "active",
    "is_active": true
  }
  ```

---

### 2. Login
- **Endpoint:** `POST /api/users/login/`
- **Name:** `login`
- **Authentication:** `AllowAny` (public)
- **Request Body:**
  ```json
  {
    "email": "string (required)",
    "password": "string (required)"
  }
  ```
- **Response:** `200 OK`
  ```json
  {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "first_name": "John",
      "last_name": "Doe",
      "middle_initial": "A",
      "phone": "+1234567890",
      "status": "active",
      "is_active": true
    },
    "token": "auth_token_key_here"
  }
  ```

---

### 3. Logout
- **Endpoint:** `POST /api/users/logout/`
- **Name:** `logout`
- **Authentication:** Required - Token authentication
- **Response:** `204 No Content`

---

### 4. User List
- **Endpoint:** `GET /api/users/`
- **Name:** `user-list`
- **Authentication:** Required - `is_staff` or `user_administrator` role
- **Query Parameters:**
  - `role`: Filter by user role (resident, administrative_staff, board_member, user_administrator)
  - `status`: Filter by user status (active, inactive, suspended)
- **Response:** `200 OK`
  ```json
  [
    {
      "id": 1,
      "email": "user1@example.com",
      "first_name": "John",
      "last_name": "Doe",
      "status": "active"
    },
    {
      "id": 2,
      "email": "user2@example.com",
      "first_name": "Jane",
      "last_name": "Smith",
      "status": "inactive"
    }
  ]
  ```

---

### 5. User Detail
- **Endpoint:** `GET /api/users/{pk}/`
- **Name:** `user-detail`
- **Authentication:** Required - `IsSelfOrUserAdministrator` permission
- **Response:** `200 OK`
  ```json
  {
    "id": 1,
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "middle_initial": "A",
    "phone": "+1234567890",
    "status": "active",
    "is_active": true,
    "date_joined": "2024-01-15T10:30:00Z",
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-20T14:20:00Z"
  }
  ```

---

### 6. User Update
- **Endpoint:** `PATCH /api/users/{pk}/edit/`
- **Name:** `user-update`
- **Authentication:** Required - `IsSelfOrUserAdministrator` permission
- **Request Body (partial update):**
  ```json
  {
    "first_name": "UpdatedName",
    "last_name": "UpdatedLast",
    "phone": "+0987654321"
  }
  ```
- **Response:** `200 OK`
  ```json
  {
    "id": 1,
    "email": "user@example.com",
    "first_name": "UpdatedName",
    "last_name": "UpdatedLast",
    "middle_initial": "A",
    "phone": "+0987654321",
    "status": "active",
    "is_active": true
  }
  ```

---

### 7. Role Assignment
- **Endpoint:** `PATCH /api/users/{pk}/role/`
- **Name:** `user-role`
- **Authentication:** Required - `user_administrator` role only
- **Request Body:**
  ```json
  {
    "role": "admin"  // Must be one of: resident, administrative_staff, board_member, user_administrator
  }
  ```
- **Response:** `200 OK`
  ```json
  {
    "id": 1,
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "role": "admin"
  }
  ```
- **Note:** Prevents switching between resident-side and staff-side roles

---

### 8. User Delete (Soft Delete)
- **Endpoint:** `DELETE /api/users/{pk}/delete/`
- **Name:** `user-delete`
- **Authentication:** Required - `user_administrator` role only
- **Response:** `204 No Content`
- **Note:** Soft deletes by marking account inactive (does not remove the database row)

---

## Registrations API (`/api/registrations/`)

### 1. Claimable Units List
- **Endpoint:** `GET /api/registrations/claimable-units/`
- **Name:** `claimable-units`
- **Authentication:** None (public)
- **Response:** `200 OK`
  ```json
  [
    {
      "id": 1,
      "block_and_lot": "BLK-101",
      "street_address": "123 Main St",
      "occupancy_status": "vacant",
      "is_for_rent": false
    }
  ]
  ```

---

### 2. Application Submit
- **Endpoint:** `POST /api/registrations/apply/`
- **Name:** `application-submit`
- **Authentication:** None (public)
- **Content-Type:** `multipart/form-data`
- **Request Fields:**
  - `first_name`: string (required)
  - `last_name`: string (required)
  - `middle_initial`: string (optional, max 4 chars)
  - `email`: string (required, valid email)
  - `phone`: string (optional)
  - `password`: string (required, min 8 chars)
  - `id_document`: file (required - PDF, JPG, PNG)
  - `unit`: integer (ID of claimable property)
- **Response:** `201 Created`
  ```json
  {
    "id": 1,
    "status": "pending",
    "submitted_at": "2024-01-20T14:30:00Z",
    "first_name": "John",
    "last_name": "Doe",
    "unit": 1
  }
  ```

---

### 3. Application List
- **Endpoint:** `GET /api/registrations/`
- **Name:** `application-list`
- **Authentication:** Required - `IsStaffRole` permission
- **Query Parameters:**
  - `status`: Filter by application status (pending, approved, rejected)
- **Response:** `200 OK`
  ```json
  [
    {
      "id": 1,
      "status": "pending",
      "first_name": "John",
      "last_name": "Doe",
      "unit": 1,
      "submitted_at": "2024-01-20T14:30:00Z"
    }
  ]
  ```

---

### 4. Application Detail
- **Endpoint:** `GET /api/registrations/{pk}/`
- **Name:** `application-detail`
- **Authentication:** Required - `IsStaffRole` permission
- **Response:** `200 OK`
  ```json
  {
    "id": 1,
    "status": "pending",
    "first_name": "John",
    "last_name": "Doe",
    "middle_initial": "A",
    "email": "john@example.com",
    "phone": "+1234567890",
    "unit": 1,
    "submitted_at": "2024-01-20T14:30:00Z",
    "id_document": "/media/id_docs/john_id.pdf"
  }
  ```

---

### 5. Application ID Document
- **Endpoint:** `GET /api/registrations/{pk}/id-document/`
- **Name:** `application-id-document`
- **Authentication:** Required - `IsStaffRole` permission
- **Response:** `FileResponse` - Downloadable ID document file
- **Headers:** `Cache-Control: private, no-store`

---

### 6. Application Approve
- **Endpoint:** `POST /api/registrations/{pk}/approve/`
- **Name:** `application-approve`
- **Authentication:** Required - `IsStaffRole` permission
- **Response:** `200 OK`
  ```json
  {
    "id": 1,
    "status": "approved",
    "first_name": "John",
    "last_name": "Doe",
    "middle_initial": "A",
    "email": "john@example.com",
    "phone": "+1234567890",
    "unit": 1,
    "submitted_at": "2024-01-20T14:30:00Z",
    "reviewed_by": {
      "email": "admin@example.com",
      "first_name": "Admin",
      "last_name": "User"
    }
  }
  ```

---

### 7. Application Reject
- **Endpoint:** `POST /api/registrations/{pk}/reject/`
- **Name:** `application-reject`
- **Authentication:** Required - `IsStaffRole` permission
- **Request Body:**
  ```json
  {
    "reason": "string (required - reason for rejection)"
  }
  ```
- **Response:** `200 OK`
  ```json
  {
    "id": 1,
    "status": "rejected",
    "first_name": "John",
    "last_name": "Doe",
    "middle_initial": "A",
    "email": "john@example.com",
    "phone": "+1234567890",
    "unit": 1,
    "submitted_at": "2024-01-20T14:30:00Z",
    "rejection_reason": "Incomplete application - missing documents"
  }
  ```

---

## Django Admin (`/admin/`)

- **URL:** `/admin/`
- **Authentication:** Staff user credentials
- **Purpose:** Django admin interface for managing users, properties, and registrations

---

## Summary Table

| Endpoint | Method | Auth | Public? | Description |
|----------|--------|------|---------|-------------|
| `/api/users/staff/` | POST | Staff | No | Create staff account |
| `/api/users/login/` | POST | None | Yes | Login and get token |
| `/api/users/logout/` | POST | Token | No | Logout |
| `/api/users/` | GET | Staff | No | List users |
| `/api/users/{pk}/` | GET | User/Staff | No | User detail |
| `/api/users/{pk}/edit/` | PATCH | User/Staff | No | Update user |
| `/api/users/{pk}/role/` | PATCH | Admin | No | Assign role |
| `/api/users/{pk}/delete/` | DELETE | Admin | No | Soft delete user |
| `/api/registrations/claimable-units/` | GET | None | Yes | List claimable units |
| `/api/registrations/apply/` | POST | None | Yes | Submit application |
| `/api/registrations/` | GET | Staff | No | List applications |
| `/api/registrations/{pk}/` | GET | Staff | No | Application detail |
| `/api/registrations/{pk}/id-document/` | GET | Staff | No | Get ID document |
| `/api/registrations/{pk}/approve/` | POST | Staff | No | Approve application |
| `/api/registrations/{pk}/reject/` | POST | Staff | No | Reject application |

---