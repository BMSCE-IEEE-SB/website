export type CartChapter = { id: string; name: string; code: string; price: number };

export const CART_KEYS = {
  chapters: 'checkout_chapters',
  baseFee: 'checkout_base_fee',
  orderRef: 'checkout_order_ref',
  tshirtSize: 'checkout_tshirt_size',
  program: 'checkout_program',
  isAddon: 'checkout_is_addon',
  intentQuote: 'checkout_intent_quote',
};

/** Server checkout quote, persisted so a page reload reuses the same intent
 *  (same order reference/QR the student may have already paid against)
 *  instead of minting a new one on every mount. Keyed by a fingerprint of
 *  the selected chapters + T-shirt size: any change means a fresh quote. */
export type IntentQuote = {
  fingerprint: string;
  intentId: string;
  chapters: CartChapter[];
  baseFee: number;
  program: string;
  orderRef: string;
  payeeVpa: string;
  payeeName: string;
  isAddon?: boolean;
  savedAt: number;
};

export function cartFingerprint(chapterIds: string[], tshirtSize?: string | null, isAddon?: boolean): string {
  return `${[...chapterIds].sort().join(',')}|${tshirtSize || ''}|${isAddon ? 'addon' : 'base'}`;
}

export function readIntentQuote(): IntentQuote | null {
  try {
    const raw = sessionStorage.getItem(CART_KEYS.intentQuote);
    if (!raw) return null;
    const quote = JSON.parse(raw) as IntentQuote;
    // Server intents live 24h; older quotes are treated as absent.
    if (!quote.savedAt || Date.now() - quote.savedAt > 24 * 60 * 60 * 1000) return null;
    return quote;
  } catch {
    return null;
  }
}

export function saveIntentQuote(quote: IntentQuote) {
  try {
    sessionStorage.setItem(CART_KEYS.intentQuote, JSON.stringify(quote));
  } catch {}
}

export function clearIntentQuote() {
  try {
    sessionStorage.removeItem(CART_KEYS.intentQuote);
  } catch {}
}

export function readCart(): { chapters: CartChapter[]; baseFee: number; tshirtSize?: string | null; program?: string | null; isAddon?: boolean } | null {
  const rawFee = sessionStorage.getItem(CART_KEYS.baseFee);
  if (rawFee === null) return null;
  try {
    const chapters: CartChapter[] = JSON.parse(sessionStorage.getItem(CART_KEYS.chapters) || '[]');
    const tshirtSize = sessionStorage.getItem(CART_KEYS.tshirtSize) || null;
    const program = sessionStorage.getItem(CART_KEYS.program) || null;
    const isAddon = sessionStorage.getItem(CART_KEYS.isAddon) === '1';
    return { chapters, baseFee: Number(rawFee), tshirtSize, program, isAddon };
  } catch {
    return null;
  }
}

export function clearCart() {
  Object.values(CART_KEYS).forEach((k) => sessionStorage.removeItem(k));
}

/** Order reference stays stable across reloads so the QR the student paid against still matches. */
export function getOrCreateOrderRef() {
  let ref = sessionStorage.getItem(CART_KEYS.orderRef);
  if (!ref) {
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    ref = 'BMSCE-' + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
    sessionStorage.setItem(CART_KEYS.orderRef, ref);
  }
  return ref;
}
