'use client'

// Loads the visitor counter once, and never from a private page. After it is
// loaded, scrubVisit() still drops any private page reached from a public one.

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { isPrivatePath, scrubVisit } from '../lib/public/visits'

const SRC = '/_vercel/insights/script.js'

export default function VisitCounter() {
  const path = usePathname()
  useEffect(() => {
    if (isPrivatePath(path) || document.querySelector(`script[src="${SRC}"]`)) return
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments) }
    window.va('beforeSend', scrubVisit)
    const script = document.createElement('script')
    script.src = SRC
    script.defer = true
    document.head.appendChild(script)
  }, [path])
  return null
}
