// How much of the file has left this device. The phase line above already
// announces "Uploading your file", so the numbers are not a live region:
// a screen reader can read them from the bar when asked.
import styles from './SubmissionForm.module.css'

const megabytes = (bytes) => Math.max(0.1, bytes / (1024 * 1024)).toFixed(1)

export default function UploadProgress({ share, bytes, waiting, a }) {
  const percent = Math.floor(share * 100)
  const done = share > 0 ? megabytes(bytes * share) : '0.0'
  const amount = a.uploadProgress.amount(percent, done, megabytes(bytes))
  return (
    <div className={styles.uploadProgress}>
      <progress className={styles.uploadBar} max={100} value={percent} aria-label={a.uploadProgress.label} aria-valuetext={amount} />
      <p className={styles.pendingNote}>{amount}</p>
      {/* Announced when the connection drops and the upload is waiting. */}
      <p className={styles.pendingNote} role="status">{waiting ? a.uploadProgress.waiting : a.uploadProgress.keepOpen}</p>
    </div>
  )
}
