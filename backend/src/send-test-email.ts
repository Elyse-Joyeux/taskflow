// Sends one email with the SMTP settings from .env, to check they work.
// Usage: npm run email:test -- you@example.com
import { checkMailer, emailHtml, sendEmail } from "./mail.js";

async function main() {
  const to = process.argv[2];
  if (!to || !/^\S+@\S+\.\S+$/.test(to)) {
    console.error("Usage: npm run email:test -- you@example.com");
    process.exit(1);
  }
  if (!(await checkMailer())) process.exit(1);
  await sendEmail(
    to,
    "Braidwork email test",
    "This is a test from your Braidwork server. If you can read it, password reset emails and invites will work too.",
    emailHtml({
      preheader: "If you can read this, email is set up.",
      heading: "Email is working",
      intro: "This is a test from your Braidwork server. If it reached your inbox, password reset emails and invitations will arrive the same way.",
      code: "123456",
      footnote: "The code above is only a sample, so you can see how reset codes look on this device.",
    }),
  );
  console.log(`Sent a test email to ${to}. Check the inbox (and the spam folder the first time).`);
}

main().catch((error) => {
  console.error("Could not send the test email:", (error as Error).message);
  process.exit(1);
});
