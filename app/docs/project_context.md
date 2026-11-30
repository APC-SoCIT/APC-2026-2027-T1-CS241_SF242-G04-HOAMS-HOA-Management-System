# Homeowners Association Management System (HOAMS) — Project Context

## 1. Project Overview

The Homeowners Association Management System (HOAMS) is a web application that digitizes the day-to-day administrative operations of a homeowners association (HOA), replacing manual, paper-based, and spreadsheet-driven processes. It provides a centralized platform where homeowners, administrative staff, and board members can manage resident accounts, property and unit records, community announcements, resident concern tickets, and official HOA documents.

The system integrates a Generative AI service to automatically analyze and categorize resident concern tickets by cross-referencing them with HOA bylaws, reducing manual triage work for staff. It also integrates with a Notification Service to deliver announcement and resolution alerts via email and text. HOAMS aims to improve operational efficiency, transparency, and accountability within the HOA by maintaining digital audit trails and giving residents self-service access to information and services.

## 2. Actors

- **Resident (Homeowner)** — a registered member of the HOA; can view announcements, submit concern tickets, and retrieve documents.
- **Administrative Staff** — HOA staff who manage day-to-day operations: accounts, announcements, properties/units, concern tickets, and documents.
- **Board Member** — has all Administrative Staff permissions, plus access to governance reports (KPIs and community statistics).
- **User Administrator** — a role that appears in the detailed use case diagram, responsible for approving registrations, editing user information, and assigning/removing user roles (see Documentation Notes below regarding this role's exact scope).
- **Generative AI** *(external system)* — analyzes and categorizes resident concern tickets, cross-referencing them against HOA bylaws.
- **Notification Service** *(external system)* — sends announcement and resolution alerts to residents via email and text message.

## 3. Features

### 3.1 User Accounts
Manages resident registration and account governance.
- **Register User** — A homeowner submits a registration application through the membership registration page, providing personal/property information and an identification document. The system validates and records the submitted application, then routes it for manual review.
- **Approve User Registration** — Administrative Staff, Board Member, or the User Administrator manually reviews a submitted application, including the uploaded identification document, and approves or rejects it. Approval activates the homeowner's resident account; rejection leaves the application unapproved (the exact rejection/resubmission flow is not yet detailed — see Documentation Notes).
- **Edit User Information** — Update a user's account/profile details.
- **Assign User Role** / **Remove User Role** — Grant or revoke role-based permissions for a user account (supports the system's role-based access control).

### 3.2 Announcements
Lets staff publish community-wide notices and lets residents read them.
- **Create Announcements** — Admin/Board fill out a title, content, category, and priority level, and optionally attach an image. On submission, the system validates the input, publishes it to the announcement board, and, for **medium or high priority** announcements, dispatches email and text notifications through the Notification Service. A digital delivery log records the success/failure of each notification. Low-priority announcements publish without notifications; if the Notification Service is unavailable, the announcement still publishes and the failure is logged.
- **Edit Announcements** — Admin/Board modify an existing announcement's fields. Before overwriting the live version, the system saves the previous version to preserve an audit trail, and logs the edit (timestamp, author, changes made). The admin is then prompted whether to send an update notification to residents.
- **Delete Announcement** — Admin/Board permanently remove an announcement from the public board. The system records the deletion (timestamp, author) in the digital audit trail for governance accountability.
- **View Announcements** — Residents (and staff/board) browse a chronological list of announcement cards (title, category, date, preview), with search/filter. Opening an announcement logs a "viewed" status and lets authenticated residents react to it. Administrative Staff/Board Member additionally see Edit/Delete controls on each card. Unregistered/external users can read the full announcement but cannot react, and their views aren't logged.
- **Send Announcement Notification** *(`<<extend>>` of Create/Edit Announcements)* — The Notification Service delivers the announcement via email and text when triggered by a medium/high priority announcement or an admin's "send update" confirmation.

### 3.3 Properties & Units
Maintains the HOA's property/unit database (CRUD).
- **Create Unit Record** — From the Property Management page, the admin fills out a new unit form. Input is validated on the frontend, then re-validated on the backend before the server writes the record and commits it to the database. The page then shows a success confirmation and an updated property list.
- **Edit Unit Information** — The admin opens a pre-filled form for an existing unit, modifies the fields, and submits. The same two-stage (frontend then backend) validation applies before the update is committed.
- **Delete Unit Record** — The admin clicks delete beside a unit, confirms via a dialog, and the server permanently removes the record. The property list refreshes to exclude the deleted unit.

### 3.4 Resident Concern Ticketing
Handles resident-reported issues from submission to resolution, with AI-assisted triage.
- **Submit Concern Ticket** — A resident describes their concern and optionally attaches images/files, then submits it. The system validates the submission and generates a unique Ticket ID. If AI analysis is enabled, the concern (text and images) is sent to the Generative AI service, which cross-references it against HOA bylaws and suggests a category and priority level. The ticket is then routed to the appropriate administrative staff member. If AI is disabled/unavailable, the ticket proceeds through manual handling instead; invalid attachments are rejected with a request to re-upload.
- **Analyze & Categorize Concern** *(`<<extend>>` of Submit Concern Ticket)* — The Generative AI step described above: reading the ticket's text/images, matching them to specific bylaws, and suggesting a category and priority.
- **Update Concern Ticket** — The admin opens an ongoing report and reviews the resident's description, priority, and the AI's suggested category/bylaw. The admin types resolution remarks and uploads photographic proof of the fix, then marks the ticket "Resolved." The system validates the inputs, updates the record, shows a success message with the Report ID, and automatically notifies the resident who filed the ticket. As an alternative, the admin can click "Save Updates" instead of "Mark as Resolved" to save their progress while keeping the ticket open.

### 3.5 HOA Documents
A specialized, permission-aware document repository (similar in spirit to Google Drive) for official HOA files.
- **Upload Document** — The admin browses the categorized document repository, chooses to upload a new file, selects it from their device, and enters a title and category. The system validates the metadata plus the file's format/size, then stores the file and metadata and updates the repository. Variants let the admin replace an existing document's file/metadata instead of adding a new one, or remove an existing document (with a confirmation prompt). Invalid metadata or a non-compliant file is rejected with guidance to correct and resubmit.
- **Edit Document Data** — The admin updates a document's metadata (title, description, category) and/or replaces its associated file, similar to the upload flow's validation (details are not fully finalized in the source documentation — see Documentation Notes).
- **Delete Document** — The admin permanently removes a document from the repository (not fully detailed in the source documentation — see Documentation Notes).
- **Retrieve Document** — Any authenticated actor (resident, staff, or board member) browses the HOA Documents page, opens a document to view its title, description, category, and a file preview, and can download it to their device (not fully detailed in the source documentation — see Documentation Notes).

### 3.6 Governance Reports
Gives staff and board members visibility into HOA operations.
- **Review Reports** — The user opens the reporting dashboard, which pulls data from the database to display quick-access HOA metric summaries, concern ticket counts by status, and announcement engagement/view statistics. Important announcements are prominently surfaced on the dashboard. The user can optionally export a downloadable summary of community statistics. If the dashboard data can't be retrieved, an error is shown with a prompt to refresh.

## 4. Tech Stack

| Layer | Technology | Role |
|---|---|---|
| Frontend | **React** | Builds the web application's UI (dashboards, forms for units/announcements/tickets/documents, etc.) |
| Backend | **Django** | Serves the REST API, handles business logic, validation, and orchestrates calls to Postgres and the Generative AI service |
| Database | **PostgreSQL** | Stores user accounts, property/unit records, announcements, concern tickets, document metadata, and audit/edit-history logs |
| File Storage | **S3 via Supabase** | Stores registration ID documents, announcement images, concern ticket attachments, and HOA document files |
| Event Bus / Job queue | Orchestrates email requests to Resend and executing document indexing for RAG |
| AI | **Gemini** | Powers the Generative AI actor — analyzes and categorizes resident concern tickets and cross-references them with HOA bylaws |
