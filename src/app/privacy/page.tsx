import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy & Analytics",
  description:
    "How INCINERATOR handles website analytics and visitor information.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="page-wrap privacy-page">
      <header className="privacy-hero">
        <p className="eyebrow">THE ARCHIVE / PRIVACY & ANALYTICS</p>
        <h1>
          Less tracking.
          <br />
          <span>More transparency.</span>
        </h1>
        <p className="privacy-lead">
          INCINERATOR is a personal metal archive. The limited analytics on this
          website help me understand which parts of the archive are visited and
          how its features are used. They are not intended to identify individual
          visitors or build advertising profiles.
        </p>
        <p className="privacy-updated">LAST UPDATED: 30 NOVEMBER 2026</p>
      </header>

      <div className="privacy-content">
        <section>
          <p className="eyebrow">01 / INFORMATION COLLECTED</p>
          <h2>What the site analytics record</h2>
          <p>When analytics are enabled, the website may record:</p>
          <ul>
            <li>Pages visited and the time of each visit.</li>
            <li>Approximate country, when supplied by the hosting platform.</li>
            <li>Broad device category: mobile, tablet, or desktop.</li>
            <li>Browser family and operating-system family, inferred from the browser user-agent header.</li>
            <li>A broad screen-width category, rather than exact screen dimensions.</li>
            <li>The hostname of a referring website, where available.</li>
            <li>Interactions with archive content, including opening archive entries and gallery images, gallery navigation, and external-link clicks.</li>
            <li>Search terms entered into archive search, with a count of searches that returned no results.</li>
            <li>Approximate active time on a page. Time while a browser tab is hidden is excluded where supported.</li>
          </ul>
        </section>

        <section>
          <p className="eyebrow">02 / IP ADDRESSES & IDENTIFIERS</p>
          <h2>No IP address stored in the analytics tables</h2>
          <p>
            INCINERATOR's first-party analytics tables do not store visitor IP
            addresses, names, email addresses, account details, exact GPS
            coordinates, persistent visitor IDs, browser fingerprints, or exact
            screen dimensions. The website does not use its own analytics cookies
            or persistent identifiers to recognize visitors across visits.
          </p>
          <p>
            The analytics endpoint may inspect the request IP in memory to apply
            an exclusion rule (for example, to omit the site owner's visits). It
            is not inserted into the analytics database. The hosting provider may
            separately process IP addresses and technical request information to
            deliver, secure, and operate the website; that infrastructure
            processing is separate from the analytics records stored by
            INCINERATOR.
          </p>
        </section>

        <section>
          <p className="eyebrow">03 / WHY IT IS USED</p>
          <h2>Understanding the archive</h2>
          <p>
            Analytics are used to understand which pages and collections are
            visited, which archive features are used, and whether navigation and
            search are working as expected. This helps guide improvements to the
            website. INCINERATOR does not use these analytics to serve targeted
            advertising or sell visitor data.
          </p>
        </section>

        <section>
          <p className="eyebrow">04 / SERVICE PROVIDERS</p>
          <h2>Where the site runs</h2>
          <p>
            The website is hosted by Vercel, and its first-party analytics data is
            stored in a PostgreSQL database hosted by Neon. These providers may
            process technical information as part of hosting, database
            connectivity, security, and service operation under their own terms
            and privacy policies. External websites and services linked from
            INCINERATOR have their own privacy practices once you leave this
            website.
          </p>
        </section>

        <section>
          <p className="eyebrow">05 / RETENTION</p>
          <h2>How long analytics are kept</h2>
          <p>
            Analytics records are kept in the site's database until they are
            manually deleted. An automatic analytics-retention or deletion
            schedule is not currently configured. Database backups and
            infrastructure logs may be subject to the relevant provider's own
            retention practices.
          </p>
        </section>

        <section>
          <p className="eyebrow">06 / CONTACT</p>
          <h2>Questions about privacy?</h2>
          <p>
            For questions about this page or the information collected by this
            website, contact{" "}
            <a href="mailto:incineratormetal@gmail.com">
              incineratormetal@gmail.com
            </a>.
          </p>
        </section>
      </div>
    </main>
  );
}
