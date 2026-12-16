'use client'

// Opens the browser's print window, where "Save as PDF" keeps a copy.
export default function PrintButton({ label, className }) {
  return <button type="button" className={className} onClick={() => window.print()}>{label}</button>
}
