// Details shown on the Terms, Privacy and Report a concern pages.
// Set these in .env.local (or your host's settings) before going live.
export const site = {
  name: "TaskFlow",
  // The company or person that runs this TaskFlow service.
  operator: process.env.NEXT_PUBLIC_LEGAL_ENTITY || "the team that runs TaskFlow",
  // Where people can write to you. Leave empty to point everyone to /concerns.
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
  // For example "the State of Delaware, USA" or "England and Wales".
  jurisdiction: process.env.NEXT_PUBLIC_LEGAL_JURISDICTION || "",
  termsUpdated: "December 31, 2026",
  privacyUpdated: "December 31, 2026",
};
