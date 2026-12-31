import "dotenv/config";
import nodemailer from "nodemailer";

const { SMTP_HOST, SMTP_PORT = "587", SMTP_USER, SMTP_PASS } = process.env;
export const SMTP_FROM = process.env.SMTP_FROM || SMTP_USER;

// Google shows App Passwords in groups of four ("abcd efgh ijkl mnop").
// The spaces are only for reading, so drop them for Gmail.
const password = SMTP_HOST === "smtp.gmail.com" ? SMTP_PASS?.replace(/\s+/g, "") : SMTP_PASS;
const isGmail = SMTP_HOST === "smtp.gmail.com";

export const mailer =
  SMTP_HOST && SMTP_USER && password
    ? nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT),
        // 465 is TLS from the start; 587 upgrades with STARTTLS.
        secure: Number(SMTP_PORT) === 465,
        auth: { user: SMTP_USER, pass: password },
      })
    : null;

export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

export async function sendEmail(to: string, subject: string, text: string, html: string) {
  if (!mailer || !SMTP_FROM) throw new Error("Email delivery is not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM.");
  await mailer.sendMail({ from: SMTP_FROM, to, subject, text, html });
}

// Logs in once at startup so a wrong App Password shows up right away
// instead of on the first password reset.
export async function checkMailer() {
  if (!mailer) {
    console.log("Email: not configured. Password reset emails and emailed invites are off.");
    return false;
  }
  try {
    await mailer.verify();
    console.log(`Email: signed in to ${SMTP_HOST} as ${SMTP_USER}`);
    return true;
  } catch (error) {
    const hint = isGmail
      ? " Gmail needs an App Password here, not your normal password: turn on 2-Step Verification, then create one at https://myaccount.google.com/apppasswords"
      : "";
    console.error(`Email: ${SMTP_HOST} rejected the sign-in for ${SMTP_USER}.${hint}`);
    console.error(`  ${(error as Error).message}`);
    return false;
  }
}

type EmailParts = {
  preheader: string; // the preview line most inboxes show next to the subject
  heading: string;
  intro: string; // HTML; escape anything that came from a user
  code?: string;
  button?: { label: string; url: string };
  footnote?: string; // HTML
};

const BRAND = "#1e56a0";

// Table layout with inline styles, because that is what email clients
// render consistently. It fills small screens and stops at 560px on large ones.
export function emailHtml({ preheader, heading, intro, code, button, footnote }: EmailParts) {
  const font = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const codeBlock = code
    ? `<tr><td style="padding:8px 0 4px">
        <div style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:32px;line-height:1;letter-spacing:6px;font-weight:700;color:#182033;background:#f2f4f8;border:1px solid #e3e7ee;border-radius:10px;padding:18px 12px;text-align:center;white-space:nowrap">${escapeHtml(code)}</div>
      </td></tr>`
    : "";
  const buttonBlock = button
    ? `<tr><td style="padding:20px 0 8px">
        <a href="${escapeHtml(button.url)}" style="display:inline-block;background:${BRAND};color:#ffffff;font-family:${font};font-size:16px;font-weight:600;line-height:20px;text-decoration:none;padding:14px 22px;border-radius:10px">${escapeHtml(button.label)}</a>
      </td></tr>
      <tr><td style="padding:12px 0 0;font-family:${font};font-size:13px;line-height:1.5;color:#5b6478">
        If the button doesn't work, copy this link into your browser:<br>
        <a href="${escapeHtml(button.url)}" style="color:${BRAND};word-break:break-all">${escapeHtml(button.url)}</a>
      </td></tr>`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background:#f2f4f8;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f4f8">
  <tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
      <tr><td style="padding:0 4px 16px;font-family:${font};font-size:18px;font-weight:700;color:#182033">
        <span style="display:inline-block;width:22px;height:22px;border-radius:6px;background:${BRAND};vertical-align:-5px;margin-right:8px"></span>Braidwork
      </td></tr>
      <tr><td style="background:#ffffff;border:1px solid #e3e7ee;border-radius:14px;padding:28px 24px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="font-family:${font};font-size:22px;line-height:1.3;font-weight:700;color:#182033;padding-bottom:10px">${escapeHtml(heading)}</td></tr>
          <tr><td style="font-family:${font};font-size:16px;line-height:1.6;color:#3b4456;padding-bottom:8px">${intro}</td></tr>
          ${codeBlock}
          ${buttonBlock}
          ${footnote ? `<tr><td style="padding-top:20px;font-family:${font};font-size:13px;line-height:1.5;color:#5b6478">${footnote}</td></tr>` : ""}
        </table>
      </td></tr>
      <tr><td style="padding:16px 4px 0;font-family:${font};font-size:12px;line-height:1.5;color:#7a8396">
        Sent by Braidwork. Task boards, team workload and a shared calendar for small teams.
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}
