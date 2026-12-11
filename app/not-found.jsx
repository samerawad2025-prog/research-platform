'use client'

// Shown for any unknown address (research records have their own
// not-found page). Bilingual like the rest of the site; Next.js's
// default page is English-only.

import Link from 'next/link'
import { useLocale } from '../components/LocaleProvider'
import s from '../components/research/research.module.css'

const MESSAGES = {
  en: {
    title: 'Page not found',
    body: 'This page does not exist or has moved. Check the address, or continue from one of these pages.',
    browse: 'Browse research',
    home: 'Go to the home page',
  },
  ar: {
    title: 'الصفحة غير موجودة',
    body: 'هذه الصفحة غير موجودة أو نُقلت. تحقّق من العنوان، أو تابع من إحدى هاتين الصفحتين.',
    browse: 'تصفّح البحوث',
    home: 'الذهاب إلى الصفحة الرئيسية',
  },
}

export default function NotFound() {
  const { locale } = useLocale()
  const t = MESSAGES[locale] || MESSAGES.en
  return (
    <div className={`${s.wrap} ${s.narrow}`}>
      <h1 className={s.h1}>{t.title}</h1>
      <p className={s.lead}>{t.body}</p>
      <p className={s.filterActions}>
        <Link className={s.button} href="/research">{t.browse}</Link>
        <Link className={s.buttonSecondary} href="/">{t.home}</Link>
      </p>
    </div>
  )
}
