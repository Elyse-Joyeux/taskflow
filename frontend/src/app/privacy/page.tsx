import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/site/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What information Braidwork collects, how it is used, and the choices you have.",
};

const TOC = [
  { id: "summary", label: "The short version" },
  { id: "who-we-are", label: "Who we are" },
  { id: "collect", label: "Information we collect" },
  { id: "storage", label: "Cookies and local storage" },
  { id: "use", label: "How we use information" },
  { id: "legal-bases", label: "Legal bases" },
  { id: "sharing", label: "How information is shared" },
  { id: "organizations", label: "Workspaces run by organizations" },
  { id: "retention", label: "How long we keep it" },
  { id: "security", label: "Security" },
  { id: "rights", label: "Your rights and choices" },
  { id: "transfers", label: "International transfers" },
  { id: "children", label: "Children" },
  { id: "changes", label: "Changes to this policy" },
  { id: "contact", label: "Contact" },
];

const STORAGE = [
  { name: "bw_session", kind: "Cookie", purpose: "Tells our server you are signed in, so it can send you to the right page.", lasts: "12 hours, or 30 days if you choose “Keep me signed in”" },
  { name: "t", kind: "Local storage", purpose: "Your sign-in token, sent with each request to the API.", lasts: "Until you sign out or the session ends" },
  { name: "uid, name, email", kind: "Local storage", purpose: "Your account ID, name and email, so pages load without waiting.", lasts: "Until you sign out" },
  { name: "wid", kind: "Local storage", purpose: "The workspace you last had open.", lasts: "Until you sign out" },
  { name: "braidwork-theme", kind: "Local storage", purpose: "Whether you chose light, dark or system appearance.", lasts: "Until you clear it" },
  { name: "bw_age_block", kind: "Local storage", purpose: "Set only if a date of birth below the minimum age was entered. Pauses sign-up in that browser. It holds a time, not the date of birth.", lasts: "24 hours" },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      current="privacy"
      title="Privacy Policy"
      updated={site.privacyUpdated}
      toc={TOC}
      lede="This policy explains what information Braidwork collects, how we use it, who we share it with, and the choices you have. It covers the Braidwork website and app."
    >
      <section id="summary" className="legal-summary">
        <h2>The short version</h2>
        <ul>
          <li>We collect what you give us (your account details and the work you put into Braidwork) and a small amount of technical data needed to run and protect the Service.</li>
          <li>Teammates in your workspace can see your name, email, job title and what you do in projects you share.</li>
          <li>We don&rsquo;t sell your information and we don&rsquo;t use it for advertising. Braidwork has no ads and no third-party trackers.</li>
          <li>You can see, correct, download or delete your information from Settings, and you can ask us for help at any time.</li>
        </ul>
      </section>

      <section id="who-we-are">
        <h2>1. Who we are</h2>
        <p>
          Braidwork is run by {site.operator}, which is responsible for the personal information described here. When an
          organization uses Braidwork for its team, that organization controls the content in its workspace and we handle it
          on its behalf. <a href="#organizations">Section 7</a> explains what that means for you.
        </p>
      </section>

      <section id="collect">
        <h2>2. Information we collect</h2>
        <h3>Information you give us</h3>
        <ul>
          <li><strong>Account details:</strong> your name, email address and password. We store the password only as a bcrypt hash, never as you typed it. You can also add a job title.</li>
          <li><strong>Date of birth:</strong> asked for once, at sign-up, to check that you meet the minimum age. We don&rsquo;t store it. We keep only the time you confirmed your age and which version of the Terms you accepted.</li>
          <li><strong>Workspace content:</strong> projects, tasks, descriptions, checklists, comments, attachments, milestones, community posts and anything else you or your teammates create.</li>
          <li><strong>Invitations:</strong> the email addresses of people you invite.</li>
          <li><strong>Messages to us:</strong> reports sent through the <Link href="/concerns">Report a concern</Link> page, including your email address and whatever you write.</li>
        </ul>
        <h3>Information created when you use Braidwork</h3>
        <ul>
          <li><strong>Activity:</strong> actions such as creating a task, moving a card or adding a comment are recorded with the time, so your team can see project history and dashboards and reports work.</li>
          <li><strong>Sign-in and security records:</strong> when you last signed in, recent failed sign-in attempts (used to lock an account for 15 minutes after five wrong passwords), and a session version that lets you sign out of every device at once.</li>
          <li><strong>Technical data:</strong> your IP address, browser type and the requests your browser makes, which our servers log for security, rate limiting and troubleshooting.</li>
        </ul>
      </section>

      <section id="storage">
        <h2>3. Cookies and local storage</h2>
        <p>
          Braidwork uses one cookie and a few values in your browser&rsquo;s local storage. All of them are needed for the
          app to work or to remember a choice you made. We don&rsquo;t use advertising or analytics cookies, which is why
          you won&rsquo;t see a cookie banner.
        </p>
        <div className="legal-table-wrap">
          <table className="legal-table">
            <thead>
              <tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">What it&rsquo;s for</th><th scope="col">How long</th></tr>
            </thead>
            <tbody>
              {STORAGE.map((row) => (
                <tr key={row.name}>
                  <td><code>{row.name}</code></td>
                  <td>{row.kind}</td>
                  <td>{row.purpose}</td>
                  <td>{row.lasts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>Signing out removes all of these except your appearance setting and the sign-up pause.</p>
      </section>

      <section id="use">
        <h2>4. How we use information</h2>
        <ul>
          <li><strong>To provide the Service:</strong> show your workspaces, deliver notifications and live updates, and send password reset and invitation emails.</li>
          <li><strong>To keep it secure:</strong> rate-limit sign-ins, lock accounts under attack, detect abuse and investigate reports.</li>
          <li><strong>To support you:</strong> answer reports and questions you send us.</li>
          <li><strong>To improve Braidwork:</strong> fix bugs and understand, in aggregate, which features people use.</li>
          <li><strong>To meet legal obligations</strong> and enforce our <Link href="/terms">Terms of Service</Link>.</li>
        </ul>
        <p>We don&rsquo;t use your content to train machine learning models, and we don&rsquo;t build advertising profiles.</p>
      </section>

      <section id="legal-bases">
        <h2>5. Legal bases (EEA, UK and Switzerland)</h2>
        <p>If data protection law in these places applies to you, we rely on the following:</p>
        <ul>
          <li><strong>Contract:</strong> to provide the Service you signed up for.</li>
          <li><strong>Legitimate interests:</strong> to keep the Service secure, prevent abuse and improve it, where those interests aren&rsquo;t outweighed by your rights.</li>
          <li><strong>Consent:</strong> where we ask for it. You can withdraw consent at any time.</li>
          <li><strong>Legal obligation:</strong> when the law requires us to keep or disclose information.</li>
        </ul>
      </section>

      <section id="sharing">
        <h2>6. How information is shared</h2>
        <ul>
          <li><strong>With your workspace:</strong> members can see each other&rsquo;s names, email addresses, job titles, assigned tasks and activity in projects they share. Owners and admins can also see the member list and roles.</li>
          <li><strong>With service providers:</strong> companies that host our servers and database, and that deliver our email. They may only use the information to provide their service to us, and they are bound by contracts to protect it.</li>
          <li><strong>For legal and safety reasons:</strong> when we believe in good faith that the law or a valid legal request requires it, or that it&rsquo;s needed to protect someone&rsquo;s safety or investigate fraud or abuse. Where we&rsquo;re allowed to, we will tell you first.</li>
          <li><strong>In a business transfer:</strong> if Braidwork is part of a merger, acquisition or sale of assets. We will tell you before your information becomes subject to a different privacy policy.</li>
          <li><strong>With your permission</strong>, in any other case.</li>
        </ul>
        <p>We do not sell personal information, and we do not share it for cross-context behavioral advertising.</p>
      </section>

      <section id="organizations">
        <h2>7. Workspaces run by organizations</h2>
        <p>
          If your employer or another organization invited you to its workspace, that organization decides who can join,
          what is kept and when it is deleted. For requests about content in that workspace, contact the workspace owner
          first. If they ask us to, we will help them respond.
        </p>
      </section>

      <section id="retention">
        <h2>8. How long we keep information</h2>
        <ul>
          <li><strong>Account details:</strong> for as long as your account is open.</li>
          <li><strong>Workspace content:</strong> until someone with permission deletes it, or the workspace is deleted.</li>
          <li><strong>Password reset codes and links:</strong> they expire after 30 minutes and are removed when you request a new one.</li>
          <li><strong>Invitation links:</strong> they expire after 7 days.</li>
          <li><strong>Reports sent to us:</strong> up to 2 years after we close them, so we can recognize repeated abuse.</li>
          <li><strong>Server logs:</strong> usually no more than 30 days.</li>
        </ul>
        <p>
          When you delete your account in Settings, your profile, notifications, preferences, time entries and reactions are
          removed straight away, along with workspaces you own alone and projects no one else is in. Tasks, comments and
          posts you added to shared projects stay for your team, but your name is removed from them. Anything left that
          identifies you is deleted or anonymized within 30 days, unless the law requires us to keep it. Copies in backups
          are overwritten within a further 35 days.
        </p>
      </section>

      <section id="security">
        <h2>9. Security</h2>
        <ul>
          <li>Passwords are hashed with bcrypt and never stored in readable form.</li>
          <li>Sign-ins are rate limited, and an account locks for 15 minutes after five wrong passwords.</li>
          <li>Changing your password ends every other session, and <em>Sign out everywhere</em> in Settings ends all of them at once.</li>
          <li>Connections between your browser and our servers are encrypted with HTTPS.</li>
          <li>Access to production data is limited to the people who need it to run the Service.</li>
        </ul>
        <p>
          No system is perfectly secure. If you find a vulnerability, please{" "}
          <Link href="/concerns?category=security">report it to us</Link>.
        </p>
      </section>

      <section id="rights">
        <h2>10. Your rights and choices</h2>
        <p>Depending on where you live, you may have the right to:</p>
        <ul>
          <li><strong>Access and export</strong> your information. Settings has a <em>Download your data</em> button that gives you a JSON file of everything tied to your account, and you can export tasks as CSV.</li>
          <li><strong>Correct</strong> it. You can change your name, email and job title in Settings.</li>
          <li><strong>Delete</strong> it. You can delete tasks and comments you have permission to delete, and delete your whole account in Settings.</li>
          <li><strong>Object to or restrict</strong> processing based on our legitimate interests.</li>
          <li><strong>Withdraw consent</strong> where we rely on it.</li>
          <li><strong>Complain</strong> to your local data protection authority. We would appreciate the chance to help first.</li>
        </ul>
        <p>
          If you live in California, you have the right to know what we collect, to delete and correct it, and not to be
          treated differently for using these rights. We don&rsquo;t sell or share personal information as California law
          defines those terms.
        </p>
        <p>
          To make a request, use the <Link href="/concerns?category=privacy">Report a concern</Link> page and choose{" "}
          <em>Privacy or data request</em>. We reply within 30 days. To protect your account, we may ask you to confirm
          the request from the email address on it.
        </p>
      </section>

      <section id="transfers">
        <h2>11. International transfers</h2>
        <p>
          Our servers and service providers may be in a different country from you. When we transfer personal information
          out of the EEA, the UK or Switzerland, we use safeguards such as the European Commission&rsquo;s Standard
          Contractual Clauses.
        </p>
      </section>

      <section id="children">
        <h2>12. Children</h2>
        <p>
          Braidwork isn&rsquo;t meant for children under 16, and we don&rsquo;t knowingly collect their information. Sign-up
          asks for a date of birth and won&rsquo;t create an account for anyone younger. If you believe a child has given us
          personal information, <Link href="/concerns?category=privacy">tell us</Link> and we will delete it.
        </p>
      </section>

      <section id="changes">
        <h2>13. Changes to this policy</h2>
        <p>
          If we make a significant change, we will tell you by email or in the app before it takes effect. The date at the
          top of this page shows when the policy last changed.
        </p>
      </section>

      <section id="contact">
        <h2>14. Contact</h2>
        <p>
          For anything about your privacy, use the <Link href="/concerns?category=privacy">Report a concern</Link> page
          {site.contactEmail ? (
            <>
              {" "}or email <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
            </>
          ) : null}
          . Requests are handled by {site.operator}.
        </p>
      </section>
    </LegalPage>
  );
}
