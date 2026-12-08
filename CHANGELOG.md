# Changelog

All notable changes to the **BMSCE IEEE Student Branch Website** will be documented in this file.

---

## [Unreleased]

### Added
- **Profile Correction Workflow**:
  - Members can request corrections to first name, last name, USN, department, year of study, phone, and IEEE member ID from `/account`.
  - Admins can review, approve, or reject requests at `/admin/corrections`.
  - Added `profile_edit_requests`, protected-profile update enforcement, one-pending-request-per-field uniqueness, atomic decision RPC, and audit logging.
- **Registration Desk QR**: Added `/desk-qr` for dynamically calculating chapter totals and displaying a desk-payment UPI QR.
- **Dynamic Membership Drive Status & Guarded Intake**:
  - Dynamic Drive State helper (`loadDriveStatus()` in `src/lib/pricing.ts`) querying Supabase `membership_config.is_drive_open` (the single source of truth, with demo settings fallback; fails closed on error).
  - Opening the drive (`closed → open`) is restricted to `treasurer` and `chair` roles in the settings UI, `PUT /api/admin/settings`, and the `guard_drive_open` database trigger.
  - Closed Drive Protective Route Guards: When the drive is inactive, `/membership/profile` and `/membership/chapters` automatically redirect to `/membership/register`, which renders a dedicated "Drive has ended / Applications Closed" screen with clear guidance directing applicants to Member Portal or `/ieeextreme`.
  - Reactive Front-End CTA Updates: Dynamic status synchronization across `Header`, `Hero`, `Footer`, `PricingBreakdown`, and `login` views reflecting live open/closed states.
  - Admin Drive Status Feedback: Real-time visual status badges in `/admin/settings` clarifying front-end behavior and application acceptance when toggling between "Active / Open" and "Closed".
- **Official IEEEXtreme Region 10 20.0 Branding & Assets**:
  - High-resolution visual assets (`xtreme-logo-light.png`, `xtreme-logo-dark.png`, webp formats, and glow effects) in `public/ieeextreme/`.
  - Ambient watermarks, official Region 10 edition badges, and branding embedded across `/ieeextreme` landing hero, 20.0 at a Glance card, registration wizard stepper header (`/ieeextreme/register`), gateway confirmation screen (`/ieeextreme/success`), team lead dashboard (`/ieeextreme/team`), and homepage spotlight (`XtremeSpotlight.tsx`).
- **Header Navigation & Mobile Menu UX Hardening**:
  - Dynamic top-offset calculation on open and resize: tracks header bounding rectangle bottom coordinate to ensure the mobile menu docks accurately without gaps or overlaps.
  - Route change auto-closing and Escape key dismissal across all mobile navigation drawers and desktop dropdown menus.
- **IEEEXtreme 20.0 Registration & Proctor Gateway**: Complete lead-delegated portal for the global 24-hour virtual programming competition:
  - **Public Landing Page** (`/ieeextreme`): Beginner-friendly introduction to IEEEXtreme, event guidelines, on-campus overnight stay information, eligibility prerequisites, live countdown timer to October 31, 2026, and FAQs.
  - **Multi-Step Lead Registration Portal** (`/ieeextreme/register`): 4-step wizard (Team Info, Lead Details, Teammates, Review & Submit) supporting 1 to 3 members with live IEEE member ID lookup and "Email (Associated with IEEE)" leader address. Allows edits before vTools registration and locks after confirmation.
  - **Team Lead Dashboard** (`/ieeextreme/team`): Dedicated dashboard for team leads to review squad roster, inspect assigned faculty proctor credentials, and lock their registration once completed on IEEE vTools.
  - **Success & Confirmation Screen** (`/ieeextreme/success`): Post-registration gateway with proctor assignment viewer, confetti burst, and one-click "Confirm vTools Registration" button.
  - **Managed Faculty Proctors & Squad Limits**: Registered faculty proctor directory with per-proctor squad limits filled in queue order, enforced atomically with concurrency locks at the database level (`assign_proctor_to_team`, `auto_assign_proctor`).
  - **Organizer Squad Creation & Bulk CSV Import**: Organizers can pre-register squads singly or via wide-format CSV (`/api/xtreme/admin/teams/bulk`). Organizer-created teams start unlinked and seamlessly auto-claim when the leader logs in with their matching verified email address.
  - **Executive Admin Management** (`/admin/xtreme`): Dedicated dashboard for proctor capacity monitoring, squad reassignment/unassignment, full squad roster editing, one-click email copying, bulk legacy member CSV upload, and full data export to CSV.
  - **Full Squad Roster Editing**: Interactive modal supporting squad renaming (with duplicate checking), modifying participant details, adding and removing members (1–3 members), and one-click Team Lead designation with automatic ownership reset.
  - **One-Click Squad Email Copy**: Direct copy button to copy all squad members' emails to the clipboard for communications.
  - **Backend API Endpoints**: `/api/xtreme/validate-member`, `/api/xtreme/register`, `/api/xtreme/my-team`, `/api/xtreme/verify-vtools`, `/api/xtreme/admin/proctors`, `/api/xtreme/admin/proctors/[id]`, `/api/xtreme/admin/teams`, `/api/xtreme/admin/teams/[id]` (GET & PATCH), `/api/xtreme/admin/teams/bulk`, `/api/xtreme/admin/upload-members`, and `/api/xtreme/admin/export`.
  - **Database Migrations**:
    - `supabase/migrations/20261016140000_ieeextreme_tables.sql`: Isolated `ieee_member_2026`, `xtreme_teams`, and `xtreme_members` tables.
    - `supabase/migrations/20261019120000_xtreme_proctors_and_ownership.sql`: Managed `xtreme_proctors` table, nullable team ownership for auto-claim, and proctor capacity enforcement RPCs.
    - `supabase/migrations/20261019160000_harden_sac_rls.sql`: Hardened RLS policies granting SAC role full ownership on `xtreme_*` tables while keeping membership and financial tables read-only.
    - `supabase/migrations/20261019170000_xtreme_proctor_capacity_queue.sql`: Per-proctor squad caps, sequential fill queue, and live proctor seeds.
    - `supabase/migrations/20261024194500_import_squads_and_namratha_proctor.sql`: Registration of Dr. Namratha M (capacity 15) and idempotent squad roster import.
  - **Faculty Proctors Directory**: Registered Dr. D N Sujatha (capacity 15) and Dr. Namratha M (capacity 15) alongside Swaroop BM and Nethravathi S in the proctors queue.
  - **Automated Database Backup Tool** (`scripts/backup_database.mjs`): Automated script to dump full JSON snapshots of 17 public tables into timestamped directories under `backups/`.
  - **Automated Test Suite**: Added Vitest test suite with 49 unit and integration tests covering proctor queue allocation, teams API, SAC role permissions, and membership configuration (`npm test`).
  - **Testing & QA Bypass**: Support for test member ID `999` in member validation and squad creation.
  - **Verified Member Seed Expansion**: Added 220+ verified IEEE members from the latest drive roster to `supabase/seeds/xtreme_known_members_2026.sql`.
  - **Route Redirects**: Configured permanent 308 redirects in `next.config.ts` from legacy `/xtreme` and `/xtreme/:path*` to `/ieeextreme` and `/ieeextreme/:path*`.
- **Official Treasurer Signature**: Configured authorized high-resolution treasurer signature asset (`public/brand/signature.png`) automatically stamped on official generated PDF receipts.
- **Comprehensive Branch Options**: Expanded department selection across registration and admin portal to 19 standardized engineering and postgraduate branches.
- **Scratch & Test Ignore Rules**: Configured `.gitignore` rules for local exploratory scripts (`test-*.mjs`, `test-*.js`, `test-*.ts`).

### Fixed
- **Mobile Menu Bug**: Fixed the mobile hamburger menu incorrectly rendering with 0px height due to nested CSS positioning constraints.

### Changed
- **IEEEXtreme 20.0 Registration Closed**: `/ieeextreme/register` now displays a closed notice, while the registration and member-validation APIs reject all new submissions. Existing team and proctor management remains available.
- **Exact Phone Validation**: Profile correction and initial profile phone checks now require exactly 10 digits.
- **Profile Name Split**: Split `full_name` into `first_name` and `last_name` in the database, registration flow, profile settings, admin portal, and Google Sheets export for better data structuring.
- **SSIT Chapter Updates**: Updated SSIT chapter details with accurate flagship events, major events, future events, and removed the `comingSoon` status.
- **Chapter Card Visuals**: Replaced stock laptop photography with official chapter logos embedded directly in card backgrounds; removed redundant corner logo badges.
- **Women in Engineering (WIE) Fee**: Updated WIE chapter add-on price to ₹0 (included with base branch membership).
- **Security & Error Handling**: Refactored database RPC security definer checks to use `auth.role()` and surfaced detailed error responses from checkout intent endpoints.

### Removed
- **Executive Login Footer Button**: Removed direct admin sign-in link from the public website footer (portal access is maintained via `/admin` and `/admin/login`).
- **Twitter / X Social Link**: Removed nonexistent X (Twitter) profile from site metadata and footer social icons.
- **Suggested Chapters System**: Removed suggested chapters recommendations, departmental bundles, and badge overlays from the membership flow.
- **Photo Gallery**: Removed gallery pages and routes from the public frontend.
- **Events Feature**: Temporarily disabled and removed the Events feature from the frontend and admin portal (database schema preserved).

---

## [4.0.0] - 2026-09-27 (Unified Admin Portal & Hardened Security Architecture)

### Added
- **Unified Admin Portal Shell**: Modern admin sidebar shell (`(portal)/layout.tsx`) with responsive mobile tab navigation, live pending count badge, and demo-mode indicator. Public navigation footer and announcement banner are hidden within the portal.
- **Executive Overview Dashboard** (`/admin`): Verified funds, pending review age, verification trend charts, weekly comparisons, priority attention queues, and accessible SVG charts (daily applications, chapter signups, departments, year of study) with data table views.
- **Enhanced Applications Manager** (`/admin/orders`): Multi-factor filtering (chapter, department, date range, warnings), pagination, bulk verify/reject/export, sliding detail drawer with zoomable signed payment proofs, timeline tracking, and private admin notes.
- **Automated Review Warnings**: Real-time fraud detection flags for duplicate UTRs, amount discrepancies, and repeat USN submissions with verification safety confirmations.
- **Keyboard Shortcuts**: Power-user navigation (`j`/`k` move, `Enter` open, `v` verify, `r` reject, `x` select, `/` search, `Esc` close, `?` shortcuts guide).
- **Official PDF Receipt Generator** (`src/lib/receipt-pdf.ts` via `pdf-lib`): High-fidelity, vector-crisp A4 receipts with branch crest, student info, itemized fee breakdowns, sequential receipt numbers (`BMSCE-IEEE-YYYY-XXXX`), and treasurer credentials.
- **On-Demand Receipt Delivery**: Decoupled receipt email dispatch with transactional delivery status tracking (`delivery_status`, `sent_at`, `last_error`) and retry capabilities.
- **Members Directory** (`/admin/members`): Verified-member registry with chapter enrollment counters, inline IEEE member ID assignment, "credentials sent" tracking (single and bulk), and roster export for IEEE headquarters.
- **Events & Workshops Manager** (`/admin/events`): Dynamic CRUD for campus workshops, summits, hackathons, and technical talks with chapter tagging and featured flags.
- **Sitewide Announcement Manager** (`/admin/announcement`): Live alert banner configuration with real-time preview and safe URL verification.
- **Executive Team Access Control** (`/admin/team`): Whitelist-based administrative privilege provisioning (`admin_whitelist`) with automatic database trigger synchronization.
- **Fees & Payment Configuration** (`/admin/settings`): Base fee, chapter add-ons, UPI VPA/QR generator, drive status toggle (`is_drive_open`), and branch treasurer credentials.
- **Activity & Audit Logging** (`/admin/activity`): Comprehensive record of administrative verifications, rejections, notes, settings updates, and whitelist edits.
- **T-Shirt Merchandise Selection**: Added T-shirt size picker (`S`, `M`, `L`, `XL`, `XXL`) in checkout, tracked in `orders.tshirt_size`.
- **Server API Mediation & Security Hardening**: Dedicated server-side API endpoints (`/api/checkout/*` and `/api/admin/*`) running via `SUPABASE_SERVICE_ROLE_KEY`. Direct client mutations are blocked by PostgreSQL Row-Level Security. Private payment screenshot storage bucket rendered via short-lived signed URLs.

### Changed
- Admin sign-in preserves return destination (`redirect` query parameter).
- Unified `ADMIN_GUIDE.md` and complete documentation suite.

---

## [3.3.0] - 2026-09-27 (Fee slip)

### Changed
- Base membership fee is now ₹1,810 (demo fallback, Supabase seed and sample orders).
- The pricing panel on `/membership` is redesigned as a printed fee slip: itemised lines, dashed rules, a branch stamp, a barcode and a torn edge, beside the membership card preview.

---

## [3.2.0] - 2026-09-27 (Chapter step & pricing)

### Changed
- `/membership` no longer asks students to pick chapters. The pricing block now shows the base price, what it includes and chapter add-on prices, next to a "try your card" preview. The name and department typed there carry into registration.
- The chapter step is rebuilt: colour tiles with photos, "Suggested" badges and a one-tap "add the picks for your department", tiles that expand to show activities, chips that pop onto the live card, an animated total with removable line items, and a sticky total bar on phones.

---

## [3.1.0] - 2026-09-27 (Dynamic redesign)

### Added
- Chapter detail pages at `/chapters/[slug]` with about, focus areas, signature activities, chapter events and a live countdown. Chapter cards now open these pages instead of the sign-up form.
- `/membership` overview page (the new target of "Become a member"): benefits, live price calculator, four-step guide and FAQ. Chapters picked in the calculator carry into registration.
- Separate member-portal sign-in at `/login`, with forgot-password and `/login/reset` for live mode.
- Session-aware header: shows the member's name and a menu when signed in, a chapters mega-menu, active-section highlighting, and hides while scrolling down.
- Interactive hero: brand-coloured node network that reacts to the cursor, rotating headline word, auto-cycling event deck with live countdown.
- Scrolling event ticker, expanding "Learn / Build / Compete / Lead" strip, auto-cycling chapter explorer, draggable events carousel with chapter filters, two-row moving gallery, member-voices carousel, tilting membership card, contact form that opens the visitor's email app, and a full `/gallery` page.
- Live membership card that fills in as students register; digital card, status tracker and quick links in the member portal; confetti on submission and verification.
- Password show/hide and strength meter, college-email hint, scroll progress bar, custom 404 page.

### Changed
- New visual identity: Archivo display type, warm paper background, the emblem's sails and dots as motifs, bolder use of brand orange and navy.
- Events now have real dates; "upcoming" and "past" are computed from today's date and refreshed hourly.

### Fixed
- The register page showed a sign-up form under a "you are signed in" note; signed-in visitors now get a clear continue / switch account choice.
- "Member portal" and "Become a member" both led to the same sign-up page.
- Event dates rendered a day early for visitors west of India, and server and browser could disagree on the date text.
- The focus outline changed rounded buttons into squares.
- The success banner on the portal disappeared in development because effects run twice.
- Price calculator overflowed narrow phone screens.

---

## [3.0.0] - 2026-09-27 (Merged website & redesign)

### Added
- Full landing page merged in from the `bmsce-ieee-website` repo: hero, about and metrics, six chapters, events with filters, photo gallery with lightbox, executive committee, membership call-to-action, partnerships and contact.
- "Become a member" in the header, hero, chapters and footer now opens the membership flow on the same site.
- Registration progress stepper across the four membership steps.
- "Open UPI app" button on phones at checkout.
- Row-level security policies, seed data and the missing `announcement` table in `supabase/schema.sql`.

### Changed
- New light, less boxy design system using the logo's orange, navy and sky blue with Space Grotesk and Inter. Works from 360px phones to wide laptops.
- Demo mode (no Supabase configured) is now explicit, and demo shortcuts never appear once Supabase is connected.
- Payment screenshots are stored in a private bucket and viewed by admins through short-lived signed URLs.

### Fixed
- Members saw every student's orders, including sample data, on their dashboard.
- Demo user ids changed on every sign-in, which detached orders from their owner.
- Admin access could be gained by setting a localStorage key, or by any login when the network failed.
- Any email/password was accepted when Supabase was offline.
- Supabase errors on profile save, order insert and admin updates were silently ignored.
- Order reference changed on every checkout reload, so it no longer matched the QR the student paid against.
- Opening checkout directly charged a hard-coded ₹250 instead of sending the student to pick chapters.
- Chapter selections were never saved to `order_items`, so admins could not see them in live mode.
- Payment screenshots in demo mode were blob URLs that broke after a reload.
- No file type or 5 MB size check on uploads; UTR was not validated.
- Sample orders re-seeded whenever the list was empty.
- `/api/send-receipt` was an open mail relay with HTML injection. It now requires an admin session in live mode and escapes all input.
- CSV export was open to spreadsheet formula injection.
- Dismissed announcements came back on every page; unsafe `javascript:` links could be saved.
- Only three of the advertised chapters were offered in the cart.

---

## [2.1.0] - 2026-09-25

### Added
- **Legal & Trust Pages**:
  - `/privacy`: Official student privacy policy detailing data usage, USN/email storage, and security.
  - `/terms`: Membership eligibility, IEEE code of ethics, and duration rules.
  - `/refund`: Dues policy for verified orders, duplicate UPI charge resolution, and rejection resubmission terms.
  - Linked in global footer across all pages.
- **Documentation Suite**:
  - `.env.example`: Full template of environment variables for Supabase and Nodemailer.
  - `CONTENT_CHECKLIST.md`: Non-technical checklist for executive committee members to supply remaining text and assets.
  - `ADMIN_GUIDE.md`: Walkthrough for student volunteers verifying payments and managing announcements.
  - `DEPLOYMENT.md`: Vercel setup instructions and custom domain DNS cutover guide.
  - `CHANGELOG.md`: Dated phase-by-phase version history.

---

## [2.0.0] - 2026-09-25 (Phase 2 & Mobile Polish)

### Added
- **Responsive Mobile Navigation (`Navbar.tsx`)**:
  - Slide-down drawer with animated hamburger toggle for mobile devices.
  - Direct shortcuts to membership registration, chapter verticals, member dashboard, and admin portal.
- **Interactive Payment Resubmission Flow (`/account`)**:
  - Modal allowing students to re-upload clear transaction screenshots and corrected UTR references for rejected orders.
  - Automatically resets order status back to `Pending Verification`.
- **Checkout Polish (`/membership/checkout`)**:
  - Single-click **Copy UPI ID** and **Copy Amount** buttons for mobile payment execution.
  - Single-click **Download QR Code** button converting vector QR to high-resolution PNG.
- **Rich Chapters Bento Grid (`src/app/page.tsx`)**:
  - Asymmetrical card layout highlighting IEEE Computer Society (CS), PES, PELS/IES, WIE, and SSIT with badges, icons, and focus tracks.
- **Executive Admin Verification Portal (`/admin/orders`)**:
  - KPI metric cards: Total Orders, Pending Reviews, Verified Members, and Verified Funds (₹).
  - Search by USN, student name, order reference, or UTR, with status tab filters.
  - Modal image viewer for uploaded payment screenshots.
  - One-click **Verify** button triggering automated receipt email dispatch.
  - One-click **Reject** modal prompting for specific feedback.
  - **Export to CSV** button generating a clean registration ledger.
- **Announcement Banner System (`/admin/announcement` & `AnnouncementBar.tsx`)**:
  - Executive management interface with live site preview and toggle.
  - Dynamic top announcement banner across all public pages with dismissal support.

---

## [1.5.0] - 2026-09-25 (Phase 1.5 - PRD v2.0 Architecture)

### Added
- **Multi-Step Membership Flow**:
  - `/membership/register`: Minimal signup (Email, Password, Confirm Password) with email verification holding screen.
  - `/membership/profile`: Personal and academic profiling with auto-fill sample testing helper.
  - `/membership/chapters`: Dynamic chapter shopping cart calculating running totals with base membership fee.
  - `/membership/checkout`: Dynamic client-side UPI intent string generation (`upi://pay?pa=...`) and QR rendering via `qrcode.react`.
  - `/account`: Member portal for tracking verification progress (`Pending`, `Verified`, `Rejected`).
- **Nodemailer Transactional Receipt Route (`/api/send-receipt`)**:
  - Automated HTML email dispatch upon payment verification.
- **Database Architecture (`supabase/schema.sql`)**:
  - DDL for `profiles`, `chapters`, `membership_config`, `admins`, `orders`, and `order_items`.
- **Local Testing & Offline Suite**:
  - Pre-configured demo credentials (`test@bmsce.ac.in` / `password123` and `admin@bmsce.ac.in` / `adminpassword`).
  - Graceful fallback preventing `"Failed to fetch"` network crashes when Supabase is unconfigured.

---

## [1.0.0] - 2026-09-25 (Phase 1 - Scaffold & Theming)

### Added
- Scaffolding of Next.js 15 (App Router) + Tailwind CSS v4 + TypeScript.
- Configured official brand palette sampled from BMSCE IEEE logo:
  - Primary Orange (`#F26625`), Navy (`#00377E`), Sky Blue (`#18A4FE`), and Dark Surfaces (`#0A0F1A`, `#12192B`).
- Clean archival of legacy HTML/CSS/JS files into `legacy/`.
