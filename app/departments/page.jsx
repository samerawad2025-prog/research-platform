// "For departments and supervisors": how a department, a supervisor or a
// graduate-studies office can help a cohort's completed work become public
// here, with each author's permission. Static text in both languages
// (lib/i18nDepartments.js); no database read. Links to public pages appear
// only while public research is enabled.

import Link from 'next/link'
import { isPublicEnabled, siteOrigin } from '../../lib/public/server'
import { pageLocale } from '../../lib/public/pageData'
import { siteOpenGraph } from '../../lib/seo'
import { CONTACT_EMAIL, CONTACT_PHONE } from '../../lib/i18n'
import { DEPARTMENTS_MESSAGES } from '../../lib/i18nDepartments'
import s from '../../components/research/research.module.css'
import d from '../../components/research/data.module.css'
import a from '../about/about.module.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata() {
  const locale = await pageLocale()
  const t = DEPARTMENTS_MESSAGES[locale]
  const origin = siteOrigin()
  const url = origin ? `${origin}/departments` : null
  return {
    title: t.title,
    description: t.description,
    robots: origin ? { index: true, follow: true } : { index: false, follow: false },
    ...(url ? { alternates: { canonical: url }, openGraph: siteOpenGraph(locale, url) } : {}),
  }
}

export default async function DepartmentsPage() {
  const t = DEPARTMENTS_MESSAGES[await pageLocale()]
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
          <Link className={s.buttonSecondary} href="/about">{t.about}</Link>
        </div>

        {pub ? section('dept-gets', t.getsTitle, <ul className={a.points}>{t.gets.map((x) => <li key={x}>{x}</li>)}</ul>) : null}
        {section('dept-steps', t.stepsTitle, (
          <>
            <ol className={a.steps}>{t.steps.map((x) => <li key={x}>{x}</li>)}</ol>
            <p><Link className={s.link} href="/submit/flyer">{t.flyer}</Link></p>
          </>
        ))}
        {section('dept-permission', t.permissionTitle, <ul className={a.points}>{t.permission.map((x) => <li key={x}>{x}</li>)}</ul>)}
        {section('dept-help', t.helpTitle, <p>{t.help}</p>)}
        {section('dept-means', t.meansTitle, <p className={a.note}>{t.means}</p>)}
        {section('dept-contact', t.contactTitle, (
          <>
            <p>{t.contact}</p>
            <ul className={a.contacts}>
              <li><a className={s.link} href={`mailto:${CONTACT_EMAIL}`}><span><bdi dir="ltr">{CONTACT_EMAIL}</bdi></span></a></li>
              <li><a className={s.link} href={`https://wa.me/${CONTACT_PHONE.slice(1)}`}><span>{t.whatsapp} <bdi dir="ltr">{CONTACT_PHONE}</bdi></span></a></li>
            </ul>
          </>
        ))}
      </article>
    </div>
  )
}
