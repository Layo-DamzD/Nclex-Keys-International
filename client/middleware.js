/**
 * Vercel Edge Middleware — preserves CF-IPCountry across the double-Cloudflare hop.
 *
 * Architecture: User → Cloudflare (sets CF-IPCountry correctly) → Vercel → Cloudflare at Render (OVERWRITES CF-IPCountry)
 *
 * This middleware runs at the Vercel edge, reads CF-IPCountry BEFORE it gets lost,
 * and forwards it as X-Client-Country (custom headers survive the second CF hop).
 */

export const config = {
  matcher: ['/api/:match*', '/uploads/:match*']
};

export default function middleware(request) {
  const cfCountry = request.headers.get('cf-ipcountry');
  if (!cfCountry) {
    // No Cloudflare country — let request pass through unchanged
    return;
  }

  // Clone the request with the additional header
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('X-Client-Country', cfCountry);

  // Return a new request with the modified headers
  return new Request(request, { headers: requestHeaders });
}
