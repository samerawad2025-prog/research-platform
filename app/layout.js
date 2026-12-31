import { cookies } from "next/headers";
import localFont from "next/font/local";
import "./globals.css";
import LocaleProvider from "../components/LocaleProvider";
import SiteShell from "../components/SiteShell";
import VisitCounter from "../components/VisitCounter";
import { LOCALE_COOKIE, dirFor, messagesFor, normalizeLocale } from "../lib/i18n";
import { siteOrigin } from "../lib/public/server";
import { siteOpenGraph } from "../lib/seo";
import styles from "../components/SiteShell.module.css";

// Arabic interface and research text. Limited to the Arabic ranges and not
// preloaded, so a page with no Arabic on it downloads neither file.
const arabic = localFont({
  src: [
    { path: "../assets/fonts/ibm-plex-sans-arabic-arabic-400-normal.woff", weight: "400", style: "normal" },
    { path: "../assets/fonts/ibm-plex-sans-arabic-arabic-700-normal.woff", weight: "700", style: "normal" },
  ],
  variable: "--font-arabic",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF" }],
});

// The language is read from the cookie on the server so a returning
// Arabic reader gets lang="ar" dir="rtl" in the very first HTML — no
// English/LTR flash that a client-side correction would cause.
async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

// Link previews are announced only with a permanent site address, because
// they need an absolute image URL.
export async function generateMetadata() {
  const locale = await currentLocale();
  const { meta } = messagesFor(locale);
  const origin = siteOrigin();
  // Each page names itself; the template adds the platform's name.
  const title = { default: meta.title, template: `%s | ${meta.title}` };
  if (!origin) return { title, description: meta.description };
  const openGraph = siteOpenGraph(locale);
  return {
    title,
    description: meta.description,
    metadataBase: new URL(origin),
    openGraph,
    twitter: { card: "summary_large_image", images: openGraph.images },
  };
}

export default async function RootLayout({ children }) {
  const locale = await currentLocale();

  return (
    <html lang={locale} dir={dirFor(locale)} className={arabic.variable}>
      <body className={styles.body}>
        <LocaleProvider initialLocale={locale}>
          <SiteShell showResearch={String(process.env.PUBLIC_RESEARCH || '').trim().toLowerCase() === 'enabled'}>{children}</SiteShell>
        </LocaleProvider>
        {process.env.VERCEL_ENV === "production" ? <VisitCounter /> : null}
      </body>
    </html>
  );
}
