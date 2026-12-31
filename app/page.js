import Landing from "../components/Landing";
import { isPublicEnabled, siteOrigin } from "../lib/public/server";
import { publicClient, pageLocale } from "../lib/public/pageData";
import { loadHomeStats } from "../lib/public/homeStats";
import { jsonLdText } from "../lib/public/scholarMeta";
import { messagesFor } from "../lib/i18n";
import { siteOpenGraph } from "../lib/seo";

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const locale = await pageLocale();
  const { meta } = messagesFor(locale);
  const origin = siteOrigin();
  // The layout's template applies to the pages below this one, not to it.
  const title = { absolute: meta.homeTitle };
  if (!origin) return { title };
  const url = `${origin}/`;
  return { title, alternates: { canonical: url }, openGraph: siteOpenGraph(locale, url) };
}

// The name search results show for the site, in both languages.
function siteJsonLd(origin) {
  return jsonLdText(origin ? {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: messagesFor('en').meta.title,
    alternateName: messagesFor('ar').meta.title,
    url: `${origin}/`,
  } : null);
}

export default async function HomePage() {
  const publicEnabled = isPublicEnabled();
  // Live counts of public records; read with a short deadline so the home
  // page never waits on them, and left out if they cannot be read.
  const r = publicEnabled ? await loadHomeStats(publicClient()) : { error: true };
  const ld = siteJsonLd(siteOrigin());
  return <>
    {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld }} />}
    <Landing publicEnabled={publicEnabled} stats={r.error ? null : r.data} siteUrl={siteOrigin()} year={new Date().getFullYear()} />
  </>;
}
