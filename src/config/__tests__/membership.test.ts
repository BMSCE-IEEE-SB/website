import { describe, expect, it } from 'vitest';
import { primaryJoinCta } from '@/config/membership';

describe('membership drive CTA', () => {
  it('returns the membership CTA when the drive is open', () => {
    expect(primaryJoinCta(true)).toEqual({ label: 'Become a member', href: '/membership/register' });
  });

  it('returns the account signup CTA when the drive is closed', () => {
    expect(primaryJoinCta(false)).toEqual({ label: 'Create account', href: '/membership/register' });
  });

  it('defaults to closed (fail closed until the DB value resolves)', () => {
    expect(primaryJoinCta()).toEqual(primaryJoinCta(false));
  });
});
