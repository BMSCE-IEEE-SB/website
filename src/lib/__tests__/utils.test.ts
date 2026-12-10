import { describe, expect, it } from 'vitest';
import { errorMessage } from '@/lib/utils';

describe('errorMessage', () => {
  it('maps raw browser network fetch errors to a friendly message', () => {
    expect(errorMessage(new TypeError('Failed to fetch'))).toBe(
      'Network error — check your internet connection and try again.',
    );
    expect(errorMessage(new TypeError('Load failed'))).toBe(
      'Network error — check your internet connection and try again.',
    );
    expect(errorMessage(new TypeError('NetworkError when attempting to fetch resource.'))).toBe(
      'Network error — check your internet connection and try again.',
    );
  });

  it('preserves regular error messages and falls back when empty', () => {
    expect(errorMessage(new Error('Membership drive is closed'))).toBe('Membership drive is closed');
    expect(errorMessage({ message: 'Server error' })).toBe('Server error');
    expect(errorMessage(null, 'Fallback')).toBe('Fallback');
  });
});
