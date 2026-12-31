import type { Metadata } from "next";
import Link from "next/link";
import { LegalShell } from "@/components/site/LegalPage";
import ConcernForm from "@/components/site/ConcernForm";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Report a concern",
  description: "Report abuse, a security problem, a privacy request or anything else about Braidwork.",
};

export default function ConcernsPage() {
  return (
    <LegalShell current="concerns">
      <header className="lp-container legal-head">
        <h1>Report a concern</h1>
        <p className="legal-lede">
          Tell us about abuse, a security problem, a privacy request or anything else that worries you about Braidwork.
          You don&rsquo;t need an account to send a report, and every report is read by a person.
        </p>
      </header>

      <div className="lp-container concern-layout">
        <section className="concern-main" aria-label="Report form">
          <ConcernForm />
        </section>

        <aside className="concern-aside">
          <div className="concern-card">
            <h2>What happens next</h2>
            <ol>
              <li>We read every report. Most get a first reply within two business days.</li>
              <li>If we need more information, we write to the email address you give us.</li>
              <li>We tell you when we have acted, unless that would put someone at risk.</li>
            </ol>
          </div>

          <div className="concern-card concern-card-urgent">
            <h2>Is someone in danger?</h2>
            <p>
              We can&rsquo;t send help. If you or someone else is in immediate danger, contact your local emergency
              services first.
            </p>
          </div>

          <div className="concern-card" id="security-guidelines">
            <h2>Security research guidelines</h2>
            <p>We welcome reports from security researchers. When testing, please:</p>
            <ul>
              <li>use only accounts you own, or have permission to use;</li>
              <li>stop and report as soon as you see anyone else&rsquo;s data, and don&rsquo;t keep, change or share it;</li>
              <li>don&rsquo;t run denial-of-service tests, send spam, or try social engineering on our team or users;</li>
              <li>give us reasonable time to fix the issue before you share details publicly.</li>
            </ul>
            <p>We won&rsquo;t take legal action against research done in good faith under these guidelines.</p>
          </div>

          <div className="concern-card">
            <h2>Other ways to reach us</h2>
            <p>
              {site.contactEmail ? (
                <>
                  You can also email <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.{" "}
                </>
              ) : null}
              Looking for help with how Braidwork works? The <Link href="/#faq">FAQ</Link> covers the common questions, and
              signed-in members can open Help &amp; Support from the sidebar.
            </p>
            <p>
              Read our <Link href="/terms">Terms of Service</Link> and <Link href="/privacy">Privacy Policy</Link>.
            </p>
          </div>
        </aside>
      </div>
    </LegalShell>
  );
}
