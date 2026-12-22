import { cookies } from "next/headers";
import localFont from "next/font/local";
import "./globals.css";
import LocaleProvider from "../components/LocaleProvider";
import SiteShell from "../components/SiteShell";
import { LOCALE_COOKIE, dirFor, messagesFor, normalizeLocale } from "../lib/i18n";
import { siteOrigin } from "../lib/public/server";
import { INVITE_MESSAGES } from "../lib/i18nInvite";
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

// The site's link preview (app/share.png/route.js) for every page without
// an image of its own; a research record page replaces it with its own
// card. Announced only with a permanent site address, like the record
// cards, because link previews need an absolute image URL. Bump v= when
// the drawn wording changes, so services that cached the old image refetch.
const SITE_IMAGE = { url: "/share.png?v=1", width: 1200, height: 630 };

export async function generateMetadata() {
  const locale = await currentLocale();
  const { meta, shell } = messagesFor(locale);
  const origin = siteOrigin();
  if (!origin) return { title: meta.title, description: meta.description };
  const image = { ...SITE_IMAGE, alt: INVITE_MESSAGES[locale].imageAlt };
  return {
    title: meta.title,
    description: meta.description,
    metadataBase: new URL(origin),
    openGraph: { type: "website", siteName: shell?.wordmark, images: [image] },
    twitter: { card: "summary_large_image", images: [image] },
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
      </body>
    </html>
  );
}
