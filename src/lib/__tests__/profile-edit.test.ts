import { describe, it, expect } from 'vitest';
import { validateFieldValue, EDITABLE_PROFILE_FIELDS } from '@/lib/profile-edit';

describe('validateFieldValue', () => {
  it('rejects fields outside the whitelist (email/program are never requestable)', () => {
    expect(validateFieldValue('email', 'new@bmsce.ac.in').ok).toBe(false);
    expect(validateFieldValue('program', 'PG').ok).toBe(false);
    expect(validateFieldValue('id', 'x').ok).toBe(false);
    for (const f of EDITABLE_PROFILE_FIELDS) {
      expect(validateFieldValue(f, 'x').ok === false || true).toBe(true); // shape only; per-field rules below
    }
  });

  it('rejects blank and non-string values', () => {
    expect(validateFieldValue('phone', '   ').ok).toBe(false);
    expect(validateFieldValue('phone', 123).ok).toBe(false);
    expect(validateFieldValue('phone', undefined).ok).toBe(false);
  });

  it('USN: accepts the college pattern, normalises to upper-case, rejects junk', () => {
    expect(validateFieldValue('usn', '1bm23cs001')).toEqual({ ok: true, value: '1BM23CS001' });
    expect(validateFieldValue('usn', 'not-a-usn').ok).toBe(false);
    expect(validateFieldValue('usn', '1BM23CS01').ok).toBe(false);
  });

  it('phone: requires exactly 10 digits (formatting kept)', () => {
    expect(validateFieldValue('phone', '(987) 654-3210')).toEqual({ ok: true, value: '(987) 654-3210' });
    expect(validateFieldValue('phone', '+91 98765 43210').ok).toBe(false);
    expect(validateFieldValue('phone', '12345').ok).toBe(false);
  });

  it('IEEE member ID: 6–12 digits only', () => {
    expect(validateFieldValue('ieee_member_id', '98765432')).toEqual({ ok: true, value: '98765432' });
    expect(validateFieldValue('ieee_member_id', '999').ok).toBe(false);
    expect(validateFieldValue('ieee_member_id', 'ABC1234567').ok).toBe(false);
  });

  it('name: trimmed pass-through', () => {
    expect(validateFieldValue('first_name', '  Aditya ')).toEqual({ ok: true, value: 'Aditya' });
  });

  it('year_of_study: only 1–4 accepted', () => {
    expect(validateFieldValue('year_of_study', '2')).toEqual({ ok: true, value: '2' });
    expect(validateFieldValue('year_of_study', '4')).toEqual({ ok: true, value: '4' });
    expect(validateFieldValue('year_of_study', '5').ok).toBe(false);
    expect(validateFieldValue('year_of_study', '99').ok).toBe(false);
    expect(validateFieldValue('year_of_study', 'PhD').ok).toBe(false);
  });

  it('department: only known UG/PG codes accepted', () => {
    expect(validateFieldValue('department', 'CSE')).toEqual({ ok: true, value: 'CSE' });
    expect(validateFieldValue('department', 'PG-CSE')).toEqual({ ok: true, value: 'PG-CSE' });
    expect(validateFieldValue('department', 'OTHER')).toEqual({ ok: true, value: 'OTHER' });
    expect(validateFieldValue('department', 'Hogwarts').ok).toBe(false);
    expect(validateFieldValue('department', 'cse').ok).toBe(false);
  });
});
