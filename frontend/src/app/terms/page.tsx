import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/site/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The agreement between you and Braidwork for using the app.",
};

const TOC = [
  { id: "about", label: "About these terms" },
  { id: "account", label: "Your account" },
  { id: "workspaces", label: "Workspaces and roles" },
  { id: "content", label: "Your content" },
  { id: "acceptable-use", label: "Acceptable use" },
  { id: "price", label: "Price and paid plans" },
  { id: "other-services", label: "Other services" },
  { id: "changes-to-service", label: "Changes to the Service" },
  { id: "feedback", label: "Feedback" },
  { id: "our-rights", label: "Our rights" },
  { id: "ending", label: "Suspension and closing" },
  { id: "disclaimers", label: "Disclaimers" },
  { id: "liability", label: "Limitation of liability" },
  { id: "indemnity", label: "Indemnity" },
  { id: "changes", label: "Changes to these terms" },
  { id: "law", label: "Governing law" },
  { id: "general", label: "Everything else" },
  { id: "contact", label: "Contact" },
];

export default function TermsPage() {
  const law = site.jurisdiction
    ? `the laws of ${site.jurisdiction}, and the courts there have jurisdiction over any dispute`
    : "the laws of the place where the operator of Braidwork is established";

  return (
    <LegalPage
      current="terms"
      title="Terms of Service"
      updated={site.termsUpdated}
      toc={TOC}
      lede={
        <>
          These terms are the agreement between you and {site.operator} for using Braidwork. We have tried to keep them
          readable. By creating an account or using Braidwork, you agree to them, so please read them.
        </>
      }
    >
      <section id="about">
        <h2>1. About these terms</h2>
        <p>
          Braidwork is a web app for planning and tracking work: projects, boards, tasks, calendars and the people doing
          them. These terms cover the Braidwork website, the app and its API (together, the &ldquo;Service&rdquo;).
        </p>
        <p>
          If you use Braidwork for a company or other organization, you are agreeing to these terms for that organization
          and confirming you are allowed to. In that case, &ldquo;you&rdquo; includes the organization.
        </p>
        <p>
          Our <Link href="/privacy">Privacy Policy</Link> explains what information we collect and why. It is part of
          these terms.
        </p>
      </section>

      <section id="account">
        <h2>2. Your account</h2>
        <ul>
          <li>
            You must be at least 16 years old, or older if your country requires it to use a service like this on your own.
            We ask for your date of birth when you sign up to check this. We keep only the fact that you passed, not the date.
            If we learn that an account belongs to someone under the minimum age, we will close it and delete its data.
          </li>
          <li>
            Give us accurate details and keep your email address current. Password resets and security notices go to that
            address.
          </li>
          <li>
            Keep your password private. Each account is for one person, so don&rsquo;t share sign-ins. Invite teammates to
            your workspace instead.
          </li>
          <li>
            If you think someone else has access to your account, change your password in Settings, choose{" "}
            <em>Sign out everywhere</em>, and <Link href="/concerns?category=account">let us know</Link>.
          </li>
          <li>You are responsible for what happens under your account, unless it was caused by a failure on our side.</li>
        </ul>
      </section>

      <section id="workspaces">
        <h2>3. Workspaces and roles</h2>
        <p>
          Everything in Braidwork lives in a workspace. The person who creates a workspace is its owner. Owners and admins
          can invite and remove members, change roles, and create or archive projects.
        </p>
        <p>
          If you join a workspace that someone else owns, they control it and its content, including the tasks, comments
          and files you add. If you are removed from a workspace, you may lose access to that content.
        </p>
        <p>
          If your employer set up the workspace, they may have their own rules about how you use it. Those rules are
          between you and them. Workspace owners are responsible for making sure they are allowed to add the people they
          invite, and to share any personal information about others that they put into tasks.
        </p>
      </section>

      <section id="content">
        <h2>4. Your content</h2>
        <p>
          &ldquo;Your content&rdquo; means everything you or your workspace put into Braidwork: projects, tasks, comments,
          attachments, names and so on. You keep every right you have in it.
        </p>
        <p>
          You give us a worldwide, non-exclusive, royalty-free permission to host, store, copy, process, display and
          transmit your content only as needed to run, secure and improve the Service for you, and as described in the
          Privacy Policy. This permission ends when your content is deleted, apart from copies in backups that expire on
          their normal schedule.
        </p>
        <p>
          We don&rsquo;t look at your content unless you ask us to (for example, to help with a problem), we need to for
          security or to investigate a report, or the law requires it. We don&rsquo;t use your content to train machine
          learning models.
        </p>
        <p>
          You are responsible for your content and must have the right to use it. You can export your tasks as CSV from
          the dashboard and the Reports page, and download a copy of everything tied to your account from Settings, at any
          time.
        </p>
      </section>

      <section id="acceptable-use">
        <h2>5. Acceptable use</h2>
        <p>Don&rsquo;t use Braidwork to:</p>
        <ul>
          <li>break the law, or help someone else break it;</li>
          <li>harass, threaten or abuse anyone, or share content that sexualizes minors;</li>
          <li>upload malware or files meant to harm someone&rsquo;s device or data;</li>
          <li>send spam or unwanted bulk messages, including through invitations;</li>
          <li>infringe anyone&rsquo;s copyright, trademark, privacy or other rights;</li>
          <li>get into accounts, workspaces or data you aren&rsquo;t allowed to see;</li>
          <li>
            probe or test the Service&rsquo;s security, except as described in our{" "}
            <Link href="/concerns?category=security#security-guidelines">security guidelines</Link>;
          </li>
          <li>overload or disrupt the Service, including with automated requests beyond normal use of the API;</li>
          <li>copy, resell or rebrand the Service, or use it to build a competing product;</li>
          <li>pretend to be someone else, or misrepresent your connection to a person or organization.</li>
        </ul>
        <p>
          If you see someone breaking these rules, please <Link href="/concerns?category=abuse">report it</Link>.
        </p>
      </section>

      <section id="price">
        <h2>6. Price and paid plans</h2>
        <p>
          Braidwork is free to use right now. If we introduce paid plans, we will tell you at least 30 days in advance, and
          you will never be charged unless you choose a plan and give us payment details. Any paid plan will come with its
          own pricing and billing terms, shown before you buy.
        </p>
      </section>

      <section id="other-services">
        <h2>7. Other services</h2>
        <p>
          Braidwork may link to, or work with, services run by other companies. Those services have their own terms and
          privacy policies, and we are not responsible for them.
        </p>
        <p>
          We use other companies to host the Service and to deliver email. The <Link href="/privacy#sharing">Privacy Policy</Link>{" "}
          describes what they receive.
        </p>
      </section>

      <section id="changes-to-service">
        <h2>8. Changes to the Service</h2>
        <p>
          We keep working on Braidwork, so features will change. We may add, change or remove features. If we remove
          something significant that you rely on, we will give you reasonable notice when we can.
        </p>
        <p>
          We aim to keep Braidwork available all the time, but we can&rsquo;t promise it will never be interrupted or have
          errors. When we need planned maintenance, we schedule it for quiet hours where possible. Features marked beta or
          preview may be less reliable and may change or go away.
        </p>
      </section>

      <section id="feedback">
        <h2>9. Feedback</h2>
        <p>
          If you send us ideas or suggestions, we may use them without owing you anything. We won&rsquo;t name you
          publicly without your permission.
        </p>
      </section>

      <section id="our-rights">
        <h2>10. Our rights</h2>
        <p>
          The Braidwork software, design, name and logo belong to us or our licensors. These terms don&rsquo;t give you any
          right to use them, other than to use the Service as intended. Please don&rsquo;t remove copyright or other
          notices.
        </p>
      </section>

      <section id="ending">
        <h2>11. Suspension and closing your account</h2>
        <p>
          You can stop using Braidwork at any time and delete your account yourself in Settings. If you own a workspace that
          other people use, make someone else the owner on the Team page first. Workspaces you own alone, and projects no one
          else is in, are deleted with your account. Tasks and comments you added to shared projects stay for your team
          without your name. If you can&rsquo;t sign in, <Link href="/concerns?category=account">send a request</Link> from
          the email address on the account.
        </p>
        <p>
          We may suspend or close an account that breaks these terms, puts other people or the Service at risk, or that the
          law requires us to act on. Where it&rsquo;s reasonable, we will tell you first and give you a chance to fix the
          problem or export your content. We won&rsquo;t warn you if doing so would create legal risk or harm someone.
        </p>
        <p>Sections 4 (for backup copies) and 9 to 17 continue to apply after your account is closed.</p>
      </section>

      <section id="disclaimers">
        <h2>12. Disclaimers</h2>
        <p>
          The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the extent the law allows, we
          disclaim all warranties, express or implied, including warranties of merchantability, fitness for a particular
          purpose and non-infringement.
        </p>
        <p>
          Braidwork helps you organize work, but you are responsible for the decisions you make with it. Don&rsquo;t rely
          on it as your only record of anything important; export copies of what matters. Some places don&rsquo;t allow
          these exclusions, so some of them may not apply to you.
        </p>
      </section>

      <section id="liability">
        <h2>13. Limitation of liability</h2>
        <p>
          To the extent the law allows, we are not liable for indirect, incidental, special, consequential or punitive
          damages, or for lost profits, revenue, data or goodwill, even if we were told they might happen.
        </p>
        <p>
          Our total liability for any claim relating to the Service is limited to the greater of what you paid us for the
          Service in the 12 months before the claim, or 100 US dollars.
        </p>
        <p>
          Nothing in these terms limits liability that the law does not allow to be limited, such as liability for fraud,
          or for death or personal injury caused by negligence.
        </p>
      </section>

      <section id="indemnity">
        <h2>14. Indemnity</h2>
        <p>
          If you use Braidwork for a business, you will defend and indemnify us against claims by third parties that come
          from your content, from your use of the Service in breach of these terms, or from your breaking the law, including
          reasonable legal fees. This section does not apply to you if you use Braidwork only as a consumer.
        </p>
      </section>

      <section id="changes">
        <h2>15. Changes to these terms</h2>
        <p>
          We may update these terms from time to time. If a change is significant, we will tell you by email or in the
          app at least 30 days before it takes effect. The date at the top of this page shows when they last changed, and
          we keep a record of which version you agreed to and when.
        </p>
        <p>
          When the terms change, Braidwork asks you to read and accept the new version the next time you open the app. If you
          don&rsquo;t agree, you can download your data, sign out and delete your account.
        </p>
      </section>

      <section id="law">
        <h2>16. Governing law and disputes</h2>
        <p>
          These terms are governed by {law}, without regard to conflict-of-law rules. If you are a consumer, you also keep
          the protection of the mandatory laws of the country where you live, and you can bring claims in your local
          courts.
        </p>
        <p>
          Before starting a formal claim, please <Link href="/concerns?category=other">contact us</Link> and give us 30
          days to try to sort it out informally.
        </p>
      </section>

      <section id="general">
        <h2>17. Everything else</h2>
        <ul>
          <li>These terms and the Privacy Policy are the whole agreement between you and us about the Service.</li>
          <li>If a court finds part of these terms unenforceable, the rest still applies.</li>
          <li>If we don&rsquo;t enforce a part of these terms right away, we haven&rsquo;t given up the right to do so later.</li>
          <li>
            You can&rsquo;t transfer these terms to someone else without our permission. We may transfer them as part of a
            merger, acquisition or sale of assets, and we will tell you if that happens.
          </li>
          <li>Nobody other than you and us has rights under these terms.</li>
          <li>We may send notices to the email address on your account, or show them in the app.</li>
        </ul>
      </section>

      <section id="contact">
        <h2>18. Contact</h2>
        <p>
          Questions about these terms? Use the <Link href="/concerns?category=other">Report a concern</Link> page and
          choose <em>Something else</em>
          {site.contactEmail ? (
            <>
              , or email <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
            </>
          ) : null}
          .
        </p>
      </section>
    </LegalPage>
  );
}
