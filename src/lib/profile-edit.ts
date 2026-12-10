/** Fields a member may ask an admin to correct. Email, program (UG/PG) and the
 *  login password are deliberately excluded: identity/pricing-sensitive, and
 *  handled directly by admins in the database when truly needed. */
export const EDITABLE_PROFILE_FIELDS = [
  'first_name',
  'last_name',
  'usn',
  'department',
  'year_of_study',
  'phone',
  'ieee_member_id',
] as const;

export type EditableProfileField = (typeof EDITABLE_PROFILE_FIELDS)[number];

export const FIELD_LABELS: Record<EditableProfileField, string> = {
  first_name: 'First name',
  last_name: 'Last name',
  usn: 'USN',
  department: 'Department',
  year_of_study: 'Year of study',
  phone: 'Phone number',
  ieee_member_id: 'IEEE member ID',
};

const USN_PATTERN = /^[0-9][A-Za-z]{2}[0-9]{2}[A-Za-z]{2,4}[0-9]{3}$/;

// Department codes must match the profile form's dropdown lists exactly
// (src/data/site.ts). Importing them here would pull the whole site dataset
// into every consumer of this module, so the lists are duplicated — keep
// them in sync with src/data/site.ts when departments change.
const UG_DEPARTMENT_CODES = [
  'AERO', 'BT', 'CHEM', 'CIVIL', 'MCA', 'CSE', 'CSE-DS', 'CSE-IOT', 'CSE-BS',
  'EEE', 'ECE', 'IEM', 'ISE', 'EIE', 'MECH', 'MED', 'ETE', 'AIML', 'AIDS', 'OTHER',
];
const PG_DEPARTMENT_CODES = [
  'PG-CA', 'PG-MS', 'PG-CN', 'PG-TEM', 'PG-VLSI', 'PG-CT', 'PG-ENV', 'PG-MD',
  'PG-PE', 'PG-EC', 'PG-DC', 'PG-CSE',
];
const DEPARTMENT_CODES = new Set([...UG_DEPARTMENT_CODES, ...PG_DEPARTMENT_CODES]);

export type ValidationResult = { ok: true; value: string } | { ok: false; error: string };

/** Validate + normalise one requested value for a field. Mirrors the profile
 *  form's browser checks (USN pattern, 10-digit phone) so the server enforces
 *  the same rules the UI used to. */
export function validateFieldValue(field: string, value: unknown): ValidationResult {
  if (!(EDITABLE_PROFILE_FIELDS as readonly string[]).includes(field)) {
    return { ok: false, error: 'That field cannot be changed through a correction request.' };
  }
  if (typeof value !== 'string') return { ok: false, error: 'Enter a value for the requested change.' };
  const trimmed = value.trim();
  if (!trimmed) return { ok: false, error: 'Enter a value for the requested change.' };

  switch (field as EditableProfileField) {
    case 'usn':
      return USN_PATTERN.test(trimmed)
        ? { ok: true, value: trimmed.toUpperCase() }
        : { ok: false, error: 'Enter a valid USN, for example 1BM23CS001.' };
    case 'phone': {
      const digits = trimmed.replace(/\D/g, '');
      return digits.length === 10
        ? { ok: true, value: trimmed }
        : { ok: false, error: 'Enter a valid 10-digit phone number.' };
    }
    case 'first_name':
      return trimmed.length >= 1
        ? { ok: true, value: trimmed }
        : { ok: false, error: 'First name cannot be blank.' };
    case 'ieee_member_id':
      return /^\d{6,12}$/.test(trimmed)
        ? { ok: true, value: trimmed }
        : { ok: false, error: 'Enter a 6–12 digit IEEE member ID, or leave this field unrequested.' };
    case 'year_of_study':
      return ['1', '2', '3', '4'].includes(trimmed)
        ? { ok: true, value: trimmed }
        : { ok: false, error: 'Year must be 1, 2, 3, or 4.' };
    case 'department':
      return DEPARTMENT_CODES.has(trimmed)
        ? { ok: true, value: trimmed }
        : { ok: false, error: 'Select a valid department from the list.' };
    default:
      return { ok: true, value: trimmed };
  }
}
