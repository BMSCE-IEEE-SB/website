# BMSCE IEEE Admin Guide

For student executive committee members, branch chairs, treasurers, and volunteers responsible for managing the website, verifying membership dues, running the membership drive, publishing announcements, and configuring branch finances.

---

## 🧭 Admin Portal Architecture

The administrative portal features a unified sidebar navigation shell (responsive bottom tab bar on mobile devices) organizing all administrative operations into dedicated modules:

1. **Overview (`/admin`)**: Real-time financial metrics, pending queue age, verification trends, priority attention items, and interactive SVG charts with data table views.
2. **Applications (`/admin/orders`)**: Financial ledger for reviewing payment proofs, fraud warning flags (duplicate UTR, amount mismatch, repeat USN), sliding inspection drawer, keyboard shortcuts, bulk verification/rejection, and on-demand official PDF receipts.
3. **Members Directory (`/admin/members`)**: Verified membership roster, chapter enrollment breakdown tiles, credential dispatch tracking (`credentials_sent_at`), inline IEEE member ID assignment, and headquarters CSV export.
4. **IEEEXtreme 20.0 (`/admin/xtreme`)**: Squad management, local faculty proctor assignment, legacy member CSV import, and master roster export for campus hackathon operations.
5. **Sitewide Announcement (`/admin/announcement`)**: Toggle and edit the global alert banner with live preview and safe URL validation.
6. **Executive Team Access (`/admin/team`)**: Role-based access control whitelist (`admin_whitelist`) to grant or revoke administrative privileges with automatic database trigger synchronization.
7. **Fees & Payment (`/admin/settings`)**: Configure membership drive status (`is_drive_open`), base membership fee, chapter add-ons, UPI VPA, payee name with live QR tester, and treasurer credentials printed on receipts.
8. **Profile Corrections (`/admin/corrections`)**: Review member-requested profile changes and approve or reject them atomically.
9. **Activity Log (`/admin/activity`)**: Searchable, exportable audit trail recording every administrative verification, rejection, private note, settings change, and whitelist update.

---

## 🔑 Signing In

1. Navigate directly to: **`/admin/login`** (or **`/admin`**).
2. Enter your authorized administrator email and password.
   - *In live mode*, authentication requires an account in Supabase Auth matching an entry in `admin_whitelist`.
   - *For local development & offline testing*, click **"Demo Login"** or use `admin@bmsce.ac.in` / `adminpassword` to explore with 46 realistic sample applications.
   - *Access Model*: All authorized administrators have equal access across all portal modules. Designated roles (`chair`, `treasurer`, etc.) serve as official titles for recordkeeping and receipts.
3. Upon authentication, you will be redirected to the **Overview** dashboard (or the specific admin page you originally requested).
4. To sign out, click the **"Sign out"** button in the sidebar bottom user card.

---

## 📊 Overview (`/admin`)

A complete executive snapshot of the membership drive:

- **Verified Funds**: Total monetary amount (₹) collected and cleared for the branch.
- **Pending Funds & Queue Age**: Total dues awaiting verification and the wait time of the oldest pending application.
- **Verified Members**: Total approved members with a 14-day rolling verification trend line.
- **Weekly Intake**: New applications received this week compared with the preceding week.
- **Needs Attention Queue**: High-priority applications displaying automatic fraud flags followed by the oldest pending orders. Click any item to inspect it immediately.
- **Interactive SVG Charts**:
  - *Daily Applications & Verifications* (14-day timeline).
  - *Application Status Distribution* (Pending, Verified, Rejected).
  - *Society & Chapter Add-on Enrollments* (CS, PES, PELS/IES, WIE, SSIT).
  - *Department Breakdown* (CSE, ISE, ECE, EEE, ME, etc.).
  - *Year of Study Distribution* (1st, 2nd, 3rd, 4th Year).
  - *Accessible Data Tables*: Every chart includes a **Table** toggle button to view raw counts and exact figures.
- **Recent Activity Feed**: The latest actions taken across the entire executive committee.

---

## 📋 Verifying Membership Applications (`/admin/orders`)

The `/admin/orders` dashboard is your financial ledger and verification workspace.

### 1. Finding & Filtering Applications
- **Status Tabs**: Filter between **Pending**, **Verified**, **Rejected**, and **All**.
- **Search Bar**: Instant full-text search across student name, USN, order reference, UTR number, or phone.
- **Filters**: Filter by chapter affiliation, academic department, and submission date range (Last 7 days, 30 days, or All time).
- **Needs a Closer Look**: One-click filter isolating applications flagged with review warnings.
- **Sorting & Pagination**: Sort by newest, oldest, or amount with clean 25-order pagination.

### 2. Automated Fraud & Verification Warnings
The system automatically scans orders and highlights critical issues before approval:
| Warning Flag | Risk & Description | Action Required |
|---|---|---|
| **Duplicate UTR** | The same 12-digit UTR exists on multiple applications. | High fraud risk. Inspect both orders; check bank statements to ensure dues were not credited only once. |
| **Amount Mismatch** | Total paid does not match base fee plus selected chapter add-ons. | Verify if the student underpaid. If underpaid, reject with clear notes. |
| **Repeat Student** | The same USN has multiple active applications. | Check whether the student re-applied instead of updating an existing rejected application. |

*Safety Guard*: Verifying an order with active warnings opens a "Verify with warnings?" confirmation modal detailing every flagged risk.

### 3. Reviewing an Individual Application
Click any row to open the sliding **Detail Drawer**:
- **Signed Payment Proof**: View the high-resolution payment screenshot retrieved securely via a short-lived signed URL. Click to zoom in/out.
- **UTR / Bank Reference**: Displays the 12-digit transaction number with a one-click **Copy** button for quick lookup in your banking portal.
- **Student Profile**: Full name, USN, department, year of study, phone, and institutional email with a mailto link.
- **Merchandise & Chapter Add-ons**: Selected T-shirt size (`S`, `M`, `L`, `XL`, `XXL`) and society chips.
- **Timeline**: Visual chronological track from submission, verification/rejection, to credential issuance.
- **Private Admin Notes**: Record internal notes visible only to executives (e.g. *"Bank statement checked 14 Oct; credit confirmed"*).

### 4. Approving an Application (Verify)
1. Verify the UTR, payee, amount, and date against the branch bank statement or merchant UPI app.
2. Click **"Verify payment"** (or press shortcut `v`).
3. The student's status updates immediately to **Verified Member**.

### 5. On-Demand Official PDF Receipts (`pdf-lib`)
- Official receipts are decoupled from verification to support high-volume reconciliation and offline operation.
- Once verified, open the order detail drawer and click **"Send official PDF receipt"**.
- The backend allocates a sequential receipt number (`BMSCE-IEEE-YYYY-XXXX`), programmatically generates a vector-crisp A4 PDF containing branch seals, fee itemization, and treasurer signatures, and dispatches it via email.
- Live delivery status (`delivery_status`, `sent_at`, `last_error`) is tracked with retry support.

### 6. Rejecting an Application (Action Required)
If proof is cropped, illegible, or incorrect:
1. Click **"Reject"** (or press shortcut `r`).
2. Select a quick preset reason or enter custom guidance.
3. The student receives clear feedback in their `/account` portal with a **"Resubmit Clear Payment Proof"** action to upload valid proof without paying again.

### 7. Keyboard Shortcuts
Navigate at high speed during peak drives:
| Key | Action |
|---|---|
| `j` / `k` | Move cursor down / up |
| `Enter` | Open highlighted application |
| `v` | Verify highlighted application |
| `r` | Reject highlighted application |
| `x` | Toggle selection for bulk actions |
| `/` | Focus search bar |
| `Esc` | Close detail drawer / modal |
| `?` | Show keyboard shortcuts modal |

### 8. Bulk Operations & CSV Export
- Tick multiple orders (or press `x`) to activate the bulk action bar.
- Perform batch verification, batch rejection, or export selected applications.
- Click **"Export"** to download an injection-sanitized CSV file compatible with Excel and Google Sheets.

---

## 👥 Members Directory (`/admin/members`)

Comprehensive directory of all students whose membership has been approved:

- **Chapter Enrollment Tiles**: Real-time member count for Computer Society, PES, PELS/IES, WIE, and SSIT. Click any tile to filter.
- **IEEE Member ID Assignment**: Click into the "IEEE member ID" column to enter or update the global IEEE 8-digit membership number directly. Saves automatically on blur.
- **Credential Dispatch Tracking**: Track who has received their IEEE.org login credentials. Click an individual status badge or select multiple members and click **"Credentials sent"**.
- **BCC Email All**: Click **"Email"** to launch your desktop mail client with all filtered members pre-filled in the BCC field.
- **Export Official Roster**: Download sanitized CSV rosters formatted for submission to IEEE Bangalore Section and Region 10.

---

## 📢 Sitewide Announcement (`/admin/announcement`)

Control the prominent alert banner shown across the top of all public pages:

1. **Toggle Visibility**: Switch the announcement banner on or off.
2. **Message Copy**: Enter the notification message (e.g. *"Membership Drive 2026 is officially open! Early-bird society discounts end Sunday."*).
3. **Action Link**: Optional destination URL (internal path like `/membership` or external `https://` link). Malicious or unsafe protocols are blocked.
4. **Live Preview**: Inspect the banner rendered exactly as it appears on desktop and mobile screens before publishing.

---

## 🛡️ Executive Team Access & Whitelist (`/admin/team`)

Manage access privileges for the executive committee:

1. **Authorized Whitelist**: View all active administrators and their designated roles (`chair`, `vice-chair`, `treasurer`, `secretary`, `sac`, `admin`).
   - **Executive Roles (`chair`, `vice-chair`, `treasurer`, `secretary`, `admin`)**: Full read/write administrative access across all portal modules (membership verification, settings, team access, and events).
   - **SAC Role (`sac`)**: Dedicated Student Activities Committee administrator. Has **full admin permissions for IEEEXtreme (`/admin/xtreme`)** (teams, proctors, bulk CSV import, roster exports, and member uploads), but has **read-only access** to membership application approvals, notes, receipts, credentials, and settings.
2. **Authorizing an Executive**:
   - Enter the student leader's institutional email (e.g., `executive@bmsce.ac.in`).
   - Select their designated role.
   - When the executive signs up or logs into `/admin/login`, database triggers automatically grant administrative permissions.
3. **Revoking Privileges**: Click the trash icon to revoke access.
   - *Audit Safety*: Historical order verification records remain permanently linked via foreign key audit trails.

---

## ⚡ IEEEXtreme 20.0 Squads & Proctor Management (`/admin/xtreme`)

The IEEEXtreme module provides centralized management for all teams participating in the global 24-hour hackathon from BMSCE:

### 1. Key Responsibilities
- **Proctor Directory & Capacity Enforcement**: Register authorized BMSCE faculty proctors (Faculty Name, IEEE Member Number, and how many squads they take). New squads fill proctors in sequential order (#1 Swaroop BM takes 15 squads, #2 Nethravathi S takes 20 squads, #3 Dr. D N Sujatha takes 15 squads, #4 Dr. Namratha M takes 15 squads). Concurrency locks in the database prevent over-subscription.
- **Organizer Squad Creation & Bulk Import**: Organizers can create squads directly with or without teammates. Organizer-created teams begin in an unclaimed state and are automatically linked to the leader upon signing in with their verified email.
- **Participant Team Dashboard**: Team leads access their assigned squad at `/ieeextreme/team` to review their roster, view assigned proctor details, and lock their registration once completed on vTools.
- **Monitoring vTools Registration**: Track which squads have completed registration on the official global portal (`https://xtreme.vtools.ieee.org/`).
- **Campus Logistics**: Access USN, department, phone, and year of study for all participants to coordinate overnight laboratory seating, campus security permissions, and meals.

### 2. Managed Faculty Proctors & Squad Limits
- Expand the **"Managed Faculty Proctors"** section at the top of the page.
- When adding a proctor, set **how many squads** they take (e.g. 15). New proctors join the end of the fill queue automatically.
- Squad limits can be raised or lowered later with the edit icon next to each count; existing assignments are always kept.
- Add new proctors with full name and global IEEE Member ID.
- The system tracks live squad assignments (e.g., `14 / 15 squads`). Proctors reaching their limit are marked `[FULL]` and automatically excluded from further auto-assignments and creation dropdowns.
- Deleting a proctor safely unassigns any assigned squads back to `Pending Proctor`.

### 3. Squad Creation & Bulk Import
- **Add Single Squad**: Click **"Add Squad"** to register a team on behalf of students. Enter the team name, leader credentials (name, verified email, phone, IEEE ID, USN), optional teammates (up to 2), and select an available proctor from the directory.
- **Bulk Import Squads**: Click **"Bulk Import Squads"** to upload or paste a wide-format CSV:
  ```csv
  team_name, lead_name, lead_phone, lead_email, lead_ieee_id, proctor_ieee_id, mate1_name, mate1_phone, mate1_email, mate1_ieee_id, mate2_name, mate2_phone, mate2_email, mate2_ieee_id
  BitShifters, Rohan Sharma, +919845012345, rohan@bmsce.ac.in, 98451201, 90451234, Diya Iyer, +919845012346, diya@bmsce.ac.in, 98451202, , , ,
  ```
- Teams created by organizers are flagged as **"Unclaimed"** until the leader logs in with their matching verified email address, at which point ownership is claimed seamlessly.

### 4. Team Actions, Full Squad Roster Editing & Proctor Reassignment
- Click **"Edit / Proctor"** on any squad row to open the complete squad editing modal:
  - **Edit Team Name**: Change the squad name with real-time alphanumeric format validation (`3–20` characters) and duplicate conflict checking across all existing squads.
  - **Full Member Roster Management**:
    - **Edit Participant Details**: Modify first name, last name, IEEE Member ID, email address, phone number, USN, department, and year of study.
    - **Add / Remove Members**: Flexibly resize squads between 1 and 3 members.
    - **Designate Team Lead**: Click the crown icon on any member to designate them as the squad lead. When the lead email changes, team ownership is automatically transferred and reset so the new leader can claim the squad.
    - **One-Click Email Copy**: Click **"Copy Emails"** to instantly copy all squad members' email addresses separated by commas to the clipboard.
  - **Proctor Assignment**: Reassign to any proctor with available capacity (below their squad limit) via dropdown, or select `(No Proctor Assigned)` to unassign.
  - **Private Admin Notes**: Record internal notes (e.g., room/seating allocations, lab computer IDs, or hardware needs).
  - **vTools Verification**: Manually toggle **vTools Verified** status to lock or unlock a team.
- **Delete Squad**: Click the trash icon to permanently remove an invalid squad (guarded by a confirmation dialog).

### 5. Pre-loading Legacy Member Data
Students who registered in past years or through offline drives may not yet have a web profile on `bmsceieee.com`. To ensure their IEEE Member IDs validate smoothly:
1. Click **"Import Members CSV"** on the top toolbar.
2. Select a `.csv` file or paste text formatted as:
   ```csv
   ieee_member_id, name, email
   98451201, Rohan Sharma, rohan.cs23@bmsce.ac.in
   100650078, Ratik Agrawal, ratikagrawal.ec24@bmsce.ac.in
   ```
3. Click **"Import Records"**. The IDs are saved to `ieee_member_2026` and instantly qualify students for registration.

### 6. Exporting Data
- Click **"Export Teams CSV"** to download a spreadsheet containing:
  - Team Name, vTools Verification Status, Proctor Details, Admin Notes.
  - Flattened row per participant: Lead/Teammate, Name, IEEE ID, Email, Phone, USN, Department, Year of Study, and Registration Date.

### 7. Supabase Database Migrations
The IEEEXtreme schema is stored across isolated migrations:
1. `supabase/migrations/20261016140000_ieeextreme_tables.sql`: Base tables (`ieee_member_2026`, `xtreme_teams`, `xtreme_members`), RLS policies, and save RPC.
2. `supabase/migrations/20261019120000_xtreme_proctors_and_ownership.sql`: Managed proctors table (`xtreme_proctors`), nullable team ownership with auto-claim by verified email, and concurrency-safe proctor capacity enforcement RPCs.
3. `supabase/migrations/20261019160000_harden_sac_rls.sql`: Row-Level Security hardening ensuring SAC roles have full admin ownership on `xtreme_*` tables while keeping membership and financial tables read-only.
4. `supabase/migrations/20261019170000_xtreme_proctor_capacity_queue.sql`: Per-proctor squad caps, sequential fill queue, and live proctor seeds.
5. `supabase/migrations/20261024194500_import_squads_and_namratha_proctor.sql`: Addition of Dr. Namratha M (capacity 15, sort order 40) to proctor queue and idempotent squads roster import.

### 8. Database Snapshots & Automated Backups
To create an offline backup before running migrations, importing bulk rosters, or performing database maintenance:
```bash
node scripts/backup_database.mjs
```
The script reads `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from your environment and dumps complete JSON snapshots of all 17 public tables into `backups/backup_<timestamp>/` with record counts and error handling.

---

## ⚙️ Fees & Payment Settings (`/admin/settings`)

Configure the financial parameters and operational state of the membership drive:

1. **Drive Status (`is_drive_open`)**:
   - **Active / Open (Registrations accepted)**: Front-end hero, navigation, and footer CTAs prominently display "Become a member" and guide visitors through the registration flow. Students can submit new membership applications.
   - **Closed (Public message shown)**: Front-end CTAs dynamically redirect focus to IEEEXtreme 20.0 (`/ieeextreme`). Any student visiting `/membership/register`, `/membership/profile`, or `/membership/chapters` is presented with an official "Membership drive has ended / Applications Closed" banner with one-click links to the Member Portal and IEEEXtreme 20.0, blocking new application submissions.
   - **Treasurer/Chair gate**: Opening the drive (`closed → open`) is restricted to admins with the `treasurer` or `chair` role (enforced in the settings UI, `PUT /api/admin/settings`, and the `guard_drive_open` database trigger). Any privileged admin can close it or edit fees and payee details.
2. **Base Membership Fee (₹)**: Mandatory branch membership fee.
3. **Chapter Add-ons (₹)**: Individual dues for CS, PES, PELS/IES, WIE, and SSIT.
4. **Branch UPI ID & Payee Name**: Configure the branch VPA (e.g. `bmsceieee@okhdfcbank`) and registered account title.
5. **Interactive UPI QR Tester**: Scan the test QR with a mobile phone to confirm bank account name and amount before saving.
6. **Treasurer Credentials**:
   - Full Name, Designation, and Contact Phone.
   - Printed automatically on all generated official PDF receipts and invoices.

---

## ✏️ Profile Corrections (`/admin/corrections`)

Members' profiles are locked after the initial save. Protected fields must be changed through a reviewable correction request:

1. The member opens `/account`, selects **Request a correction**, chooses an allowed field, enters the correct value, and explains why it is needed.
2. The member may have only one pending request per field.
3. Privileged administrators open `/admin/corrections` to review pending requests.
4. **Approve** applies the validated value directly to the member profile and writes an audit entry.
5. **Reject** keeps the member profile unchanged and requires a note explaining the decision.

The `profile_edit_requests` table and atomic decision RPC enforce this workflow in live mode. Ordinary members cannot bypass it by editing the `profiles` table directly.

---

## 📝 Activity & Audit Log (`/admin/activity`)

Immutable, permanent record of every administrative action taken on the platform:
- Verification and rejection timestamps with administrator email.
- Changes to private admin notes.
- IEEE member ID assignments and credential tracking updates.
- Settings modifications, fee adjustments, and announcement banner updates.
- Filter by action type, search by target order or user, and export audit trails to CSV.

---

## 🔒 Security Best Practices

1. **Verify Against Bank Statements**: Always reconcile incoming UTR references against the merchant bank statement or UPI transaction history, never solely on the uploaded screenshot.
2. **Investigate Duplicate UTR Warnings**: Never approve an application flagged with duplicate UTR without cross-referencing all associated orders.
3. **Protect Service Role Secrets**: The `SUPABASE_SERVICE_ROLE_KEY` bypasses PostgreSQL Row-Level Security. It must remain strictly in server environment variables and never be exposed in client code or repositories.
4. **Shared Campus Computers**: Always sign out from `/admin` when using campus lab workstations or shared committee laptops.
