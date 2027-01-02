import { pageLocale } from "../../lib/public/pageData";
import { SUBMISSION_UX } from "../../lib/i18nSubmissionUX";
import { siteOrigin } from "../../lib/public/server";
import { sharePreview } from "../../lib/seo";
import LegacySubmissionForm from "../../components/LegacySubmissionForm";
import AcceptanceSubmissionForm from "../../components/AcceptanceSubmissionForm";
import { EARLY_TERMS_SCRIPT } from "../../lib/submission/earlyTerms";

// This page talks to Supabase in the browser, not at build time — don't
// let Next.js try to pre-render it during `next build`, which would
// otherwise fail if environment variables aren't set yet.
export const dynamic = "force-dynamic";

// Its own title and summary, so a shared link to this page says what it is
// for instead of repeating the site's name.
export async function generateMetadata() {
  const locale = await pageLocale();
  const t = SUBMISSION_UX[locale];
  const origin = siteOrigin();
  const url = origin ? `${origin}/submit` : null;
  return {
    title: t.metaTitle,
    description: t.shareDescription,
    ...(url ? { alternates: { canonical: url }, ...sharePreview(locale, url, 'submit') } : {}),
  };
}

export default async function SubmitPage({ searchParams }) {
  // SUBMISSION_ACCEPTANCE_FLOW=enabled selects the acceptance form. If that
  // flow is then unavailable, the form says so; it never falls back to the
  // legacy anonymous path (docs/submission-flow.md, "Cutover").
  if (String(process.env.SUBMISSION_ACCEPTANCE_FLOW || "").trim().toLowerCase() === "enabled") {
    // "Submit another" (lib/submission/repeatDeposit.js).
    const again = (await searchParams)?.again === "1";
    return (
      <>
        <AcceptanceSubmissionForm again={again} />
        {/* Asks for the agreement while the scripts are still downloading
            (lib/submission/earlyTerms.js). */}
        <script type="module" async dangerouslySetInnerHTML={{ __html: EARLY_TERMS_SCRIPT }} />
      </>
    );
  }
  // The legacy form, kept during the rollout. Its submissions carry no
  // acceptance of an agreement that allows automatic reading, so the
  // extraction route never reads them (migration 0018).
  return <LegacySubmissionForm />;
}
