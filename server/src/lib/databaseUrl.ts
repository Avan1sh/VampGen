/**
 * Neon suspends an idle database and holds new connections open while it wakes.
 * Prisma gives up after 5s by default, which turned the first visit after a
 * quiet spell into a 500, so wait long enough for a cold start to finish.
 */
const DEFAULTS = {
  connect_timeout: 15, // seconds to establish a connection
  pool_timeout: 20, // seconds a query may queue for one; must exceed the above
};

/** Add the cold-start timeouts, leaving any value already in the URL alone. */
export function withColdStartTimeouts(url: string): string {
  // Appended as text rather than via `URL`, which could re-encode the password.
  return Object.entries(DEFAULTS).reduce((result, [key, value]) => {
    if (new RegExp(`[?&]${key}=`).test(result)) return result;
    return `${result}${result.includes('?') ? '&' : '?'}${key}=${value}`;
  }, url);
}
