import Landing from "../components/Landing";
import { isPublicEnabled } from "../lib/public/server";
import { publicClient } from "../lib/public/pageData";
import { loadHomeStats } from "../lib/public/homeStats";

export const dynamic = 'force-dynamic';
export default async function HomePage() {
  const publicEnabled = isPublicEnabled();
  // Live counts of public records; read with a short deadline so the home
  // page never waits on them, and left out if they cannot be read.
  const r = publicEnabled ? await loadHomeStats(publicClient()) : { error: true };
  return <Landing publicEnabled={publicEnabled} stats={r.error ? null : r.data} />;
}
