import NextAuth from 'next-auth';
import { authConfig } from './auth.config';
 
// Runs before every request the matcher selects. The `authorized` callback
// in auth.config.ts lets it through or redirects it (to /login, or from the
// entry pages to /dashboard).
export default NextAuth(authConfig).auth;
 
export const config = {
  // https://nextjs.org/docs/app/api-reference/file-conventions/proxy#matcher
  matcher: ['/((?!api|_next/static|_next/image|.*\\.png$).*)'],
};