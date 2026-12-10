import { describe, expect, it } from 'vitest';
import { cartFingerprint } from '@/lib/cart';

describe('cartFingerprint', () => {
  it('separates base and add-on quotes even for identical chapter IDs', () => {
    const base = cartFingerprint(['id-b', 'id-a'], 'M', false);
    const addon = cartFingerprint(['id-a', 'id-b'], '', true);
    expect(base).not.toBe(addon);
    expect(addon).toBe('id-a,id-b||addon');
  });

  it('normalizes chapter ordering', () => {
    expect(cartFingerprint(['b', 'a'], 'L', false)).toBe(cartFingerprint(['a', 'b'], 'L', false));
  });
});
