import { notFound } from 'next/navigation'
import AdminProvider from '../../components/admin/AdminProvider'
import { pageLocale } from '../../lib/public/pageData'

export async function generateMetadata() {
  return {
    title: (await pageLocale()) === 'ar' ? 'المراجعة' : 'Review',
    robots: { index: false, follow: false, nocache: true },
    referrer: 'no-referrer',
  }
}
export const dynamic = 'force-dynamic'

export default function AdminLayout({ children }) {
  if (String(process.env.ADMIN_REVIEW || '').trim().toLowerCase() !== 'enabled') notFound()
  return <AdminProvider>{children}</AdminProvider>
}
