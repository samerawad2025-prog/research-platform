// "About the platform": what it is for, how a study becomes public, how AI
// is used and its limits, and what appearing here means. Static text in
// both languages (lib/i18nAbout.js); no database read, so it renders even
// when the catalogue is unavailable. Links to public pages appear only
// while public research is enabled.

import Link from 'next/link'
import { isPublicEnabled, siteOrigin } from '../../lib/public/server'
import { pageLocale } from '../../lib/public/pageData'
import { siteOpenGraph } from '../../lib/seo'
import { CONTACT_EMAIL, CONTACT_PHONE } from '../../lib/i18n'
import { ABOUT_MESSAGES } from '../../lib/i18nAbout'
import { INVITE_MESSAGES } from '../../lib/i18nInvite'
import ShareCall from '../../components/ShareCall'
import s from '../../components/research/research.module.css'
import d from '../../components/research/data.module.css'
import a from './about.module.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata() {
  const locale = await pageLocale()
  const t = ABOUT_MESSAGES[locale]
  const origin = siteOrigin()
  const url = origin ? `${origin}/about` : null
  return {
    title: t.title,
    description: t.description,
    robots: origin ? { index: true, follow: true } : { index: false, follow: false },
    ...(url ? { alternates: { canonical: url }, openGraph: siteOpenGraph(locale, url) } : {}),
  }
}

export default async function AboutPage() {
  const locale = await pageLocale()
  const t = ABOUT_MESSAGES[locale]
  const inv = INVITE_MESSAGES[locale]
  const pub = isPublicEnabled()
  const section = (id, title, body) => (
    <section aria-labelledby={id} className={a.section}>
      <h2 id={id} className={s.h2}>{title}</h2>
      {body}
    </section>
  )

  return (
    <div className={s.wrap}>
      <article className={s.article}>
        <h1 className={s.h1}>{t.title}</h1>
        <p className={d.lead}>{t.lead}</p>
        <div className={s.actions}>
          <Link className={s.button} href="/submit">{t.submit}</Link>
          {pub ? <Link className={s.buttonSecondary} href="/research">{t.browse}</Link> : null}
        </div>

        {section('about-why', t.whyTitle, t.why.map((p) => <p key={p}>{p}</p>))}
        {section('about-covers', t.coversTitle, <p>{t.covers}</p>)}
        {section('about-how', t.howTitle, <ol className={a.steps}>{t.how.map((x) => <li key={x}>{x}</li>)}</ol>)}
        {section('about-who', t.whoTitle, <p>{t.who}</p>)}
        {section('about-ai', t.aiTitle, <ul className={a.points}>{t.ai.map((x) => <li key={x}>{x}</li>)}</ul>)}
        {section('about-means', t.meansTitle, <p className={a.note}>{t.means}</p>)}
        {section('about-cost', t.costTitle, (
          <>
            <p>{t.cost}</p>
            {pub ? <p><Link className={s.link} href="/research/data">{t.data}</Link></p> : null}
          </>
        ))}
        {section('about-invite', inv.aboutTitle, (
          <>
            <p>{inv.aboutBody}</p>
            <p><Link className={s.link} href="/submit/flyer">{inv.flyerLink}</Link></p>
            <ShareCall origin={siteOrigin()} level={3} />
          </>
        ))}
        {section('about-visits', t.visitsTitle, <p>{t.visits}</p>)}
        {section('about-contact', t.contactTitle, (
          <>
            <p>{t.contact}</p>
            <ul className={a.contacts}>
              <li><a className={s.link} href={`mailto:${CONTACT_EMAIL}`}><span>{t.emailLabel} <bdi dir="ltr">{CONTACT_EMAIL}</bdi></span></a></li>
              <li><a className={s.link} href={`https://wa.me/${CONTACT_PHONE.slice(1)}`}><span>{t.whatsappLabel} <bdi dir="ltr">{CONTACT_PHONE}</bdi></span></a></li>
            </ul>
          </>
        ))}
      </article>
    </div>
  )
}
