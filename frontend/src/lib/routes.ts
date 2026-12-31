// Pages anyone can open without signing in. Used by proxy.ts and by the API
// client, which skips the sign-in redirect on these pages.
export const PUBLIC_PATHS = [
  "/",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/terms",
  "/privacy",
  "/concerns",
];
