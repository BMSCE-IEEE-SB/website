import { NextResponse, type NextRequest } from 'next/server';
import { REGISTRATION_ONLY_MODE, isLocalhostHost } from '@/config/temporary-launch';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get('host') || '';
  const isLocalhost = isLocalhostHost(host) || process.env.NODE_ENV === 'development';
  const targetHost = host === 'bmsceieee.com' ? 'www.bmsceieee.com' : host;
  const hasPaidCookie = request.cookies.get('bmsce_paid')?.value === '1';

  // Always allow Next.js static bundles, assets, icons, and API routes
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/brand') ||
    pathname.startsWith('/chapter-logos') ||
    pathname.startsWith('/posters') ||
    pathname.startsWith('/team') ||
    pathname.startsWith('/favicon') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Subdomain routing: week / ieeeweek -> /ieee-week, rweek -> /register-week
  const hostname = host.split(':')[0].toLowerCase();
  if (hostname === 'week.bmsceieee.com' || hostname === 'ieeeweek.bmsceieee.com') {
    if (pathname === '/') {
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = '/ieee-week';
      return NextResponse.rewrite(rewriteUrl);
    }
    if (pathname.startsWith('/ieee-week') || pathname.startsWith('/register-week')) {
      return NextResponse.next();
    }
  }
  if (hostname === 'rweek.bmsceieee.com') {
    if (pathname === '/') {
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = '/register-week';
      return NextResponse.rewrite(rewriteUrl);
    }
    if (pathname.startsWith('/register-week') || pathname.startsWith('/ieee-week')) {
      return NextResponse.next();
    }
    // Short event links: rweek.bmsceieee.com/iw-regen shows the same page as /register-week/iw-regen
    const shortEvent = pathname.match(/^\/(iw-[a-z0-9-]+)\/?$/i);
    if (shortEvent) {
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = `/register-week/${shortEvent[1]}`;
      return NextResponse.rewrite(rewriteUrl);
    }
  }

  // Active registration & membership workflow paths
  const isRegistrationWorkflow =
    pathname.startsWith('/membership/register') ||
    pathname.startsWith('/membership/profile') ||
    pathname.startsWith('/membership/chapters') ||
    pathname.startsWith('/membership/checkout');

  // Allow existing members/applicants into chapters/checkout when explicitly adding chapters (?addon=1).
  const isAddonFlow =
    request.nextUrl.searchParams.get('addon') === '1' &&
    (pathname.startsWith('/membership/chapters') || pathname.startsWith('/membership/checkout'));

  // If the user has already paid, redirect any registration or onboarding attempt to /account
  if (hasPaidCookie && !isAddonFlow && (isRegistrationWorkflow || (REGISTRATION_ONLY_MODE && !isLocalhost && pathname === '/'))) {
    const redirectUrl = isLocalhost
      ? new URL('/account', request.url)
      : new URL('/account', `https://${targetHost}`);
    return NextResponse.redirect(redirectUrl, { status: 307 });
  }

  // Enforce www on production if apex domain accessed
  if (host === 'bmsceieee.com') {
    const redirectUrl = new URL(pathname, 'https://www.bmsceieee.com');
    redirectUrl.search = request.nextUrl.search;
    return NextResponse.redirect(redirectUrl, { status: 301 });
  }

  // If restrictions are turned off, bypass completely
  if (!REGISTRATION_ONLY_MODE) {
    return NextResponse.next();
  }

  // Localhost bypass: entire website works as normal
  if (isLocalhost) {
    return NextResponse.next();
  }

  // Member account & verification portal
  const isMemberPortal = pathname.startsWith('/login') || pathname.startsWith('/account');

  // Admin order inspection & receipt issuance
  const isAdmin = pathname.startsWith('/admin');

  // Legal & compliance documentation required for payments
  const isLegalPolicy = pathname === '/privacy' || pathname === '/terms' || pathname === '/refund';

  const isAllowed = isRegistrationWorkflow || isMemberPortal || isAdmin || isLegalPolicy;

  // Any off-limits page (including '/', '/membership', '/chapters/*') redirects to register
  if (!isAllowed) {
    const redirectUrl = new URL('/membership/register', `https://${targetHost}`);
    return NextResponse.redirect(redirectUrl, { status: 307 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
