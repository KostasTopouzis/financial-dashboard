import type { NextAuthConfig } from 'next-auth';

// The part of the Auth.js setup that needs neither the database nor bcrypt.
// proxy.ts runs it on every request to guard routes; auth.ts extends it
// with the Credentials provider that checks passwords.
 
export const authConfig = {
  pages: {
    signIn: '/login',
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;
      const isOnDashboard = pathname.startsWith('/dashboard');
      // Only the home, login and sign-up pages send a signed-in user on to
      // the dashboard. Other routes, such as /seed, must still run for them.
      const isEntryPage =
        pathname === '/' || pathname === '/login' || pathname === '/signup';
      if (isOnDashboard) {
        if (isLoggedIn) return true;
        return false; // Auth.js redirects to pages.signIn
      } else if (isLoggedIn && isEntryPage) {
        return Response.redirect(new URL('/dashboard', nextUrl));
      }
      return true;
    },
    // Auth.js stores the signed-in user's id in the JWT as `token.sub`,
    // but leaves it out of the session object by default. Copy it over so
    // server code can ask "which workspace is this?" via session.user.id.
    session({ session, token }) {
      if (token.sub && session.user) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
  providers: [], // Filled in by auth.ts
} satisfies NextAuthConfig;