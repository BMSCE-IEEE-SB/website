/**
 * Events whose registration_url is an external https link (e.g. Unstop) send the Register
 * button straight there instead of opening the in-site registration drawer.
 * Internal values like "/register-week/<id>" keep using the drawer.
 */
export function externalRegistrationUrl(event?: { registration_url?: string | null } | null): string | null {
  const url = String(event?.registration_url ?? '').trim();
  return /^https:\/\/[^\s]+$/i.test(url) ? url : null;
}

export function openExternalRegistration(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}
