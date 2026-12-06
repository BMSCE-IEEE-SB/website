/**
 * =========================================================================
 * MEMBERSHIP DRIVE STATUS
 * =========================================================================
 *
 * There is NO code switch for the drive. The single source of truth is the
 * database row `membership_config.is_drive_open`, toggled in the admin portal
 * (Admin → Fees & settings → "Membership applications"). `loadDriveStatus()`
 * in src/lib/pricing.ts reads it (demo mode: the demo setting instead) and
 * fails closed on any error.
 *
 * Opening the drive (closed → open) is restricted to admins with the
 * Treasurer or Chair role — enforced in the settings API, a database
 * trigger, and the settings UI. Any membership-privileged admin can close it.
 *
 * Drive closed behavior (unchanged):
 * - /membership/register becomes a plain account signup (any email, no
 *   IEEE membership check) that lands on /account.
 * - Front-page and footer CTAs swap from "Become a member" to
 *   "Create account".
 * - The member portal stays live (status tracking, resubmission, profile,
 *   correction requests), but new-intake upsells ("Add chapters",
 *   "Continue registration") are hidden.
 *
 * Terminology (use consistently everywhere):
 * - account: the login identity (email + password).
 * - application: the submitted membership order (tracker, admin queue).
 * - member: once the application is verified.
 * Canonical CTAs:
 * - open drive: "Become a member" → /membership/register
 * - closed drive: "Create account" → /membership/register
 * - continuing: "Continue registration" (first-timers) / "Open my portal"
 *   (signed in); "See pricing" → /membership#pricing.
 */

/** Drive year shown in "drive has ended" messaging. */
export const MEMBERSHIP_DRIVE_YEAR = '2026';

export interface JoinCta {
  label: string;
  href: string;
}

/**
 * Primary join CTA for the current drive state. The caller passes the
 * resolved drive status (see loadDriveStatus); default is closed so callers
 * that haven't resolved yet fail closed.
 */
export function primaryJoinCta(driveOpen: boolean = false): JoinCta {
  return driveOpen
    ? { label: 'Become a member', href: '/membership/register' }
    : { label: 'Create account', href: '/membership/register' };
}
