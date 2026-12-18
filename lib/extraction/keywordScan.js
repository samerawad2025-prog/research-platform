// lib/extraction/keywordScan.js
//
// Cheap, non-AI text search used only when pass 1 is missing something.
// This never calls a model; it just narrows down where a second pass
// should look, so pass 2 can be small and targeted instead of "send
// everything and hope."

const MARKERS = {
  abstract: ['abstract', 'ملخص', 'الملخص'],
  abstract_ar: ['ملخص', 'الملخص'],
  supervisor_name: [
    'supervised by', 'supervisor', 'under the supervision', 'supervising professor',
    'academic supervisor', 'thesis supervisor', 'advisor',
    'إشراف', 'المشرف', 'الأستاذ المشرف', 'بإشراف',
  ],
  university: ['university', 'جامعة'],
  faculty: ['faculty', 'school of', 'college of', 'department of', 'كلية', 'قسم'],
  degree_type: ['degree of', 'bachelor', 'master', 'doctor of', 'in partial fulfilment', 'in partial fulfillment'],
  researchers: ['author', 'authors', 'researcher', 'researchers', 'الباحث', 'الباحثون'],
  // `title` had no markers at all, so a DOCX missing its title fell
  // straight through to the 12,000-character fallback slice rather
  // than a targeted excerpt. These are the labels that actually
  // precede a title on a thesis cover or an approval page; a title is
  // not always labelled, which is why the fallback still matters.
  title: ['title of the', 'thesis title', 'research title', 'title:', 'entitled'],
  title_ar: ['العنوان', 'عنوان البحث', 'عنوان الرسالة', 'بعنوان'],
  // Deliberately no year markers. Years and date labels ("academic year",
  // "date") occur all through a document's body, and the first hit is
  // usually a data year, not the publication year. The publication year
  // sits on the cover or approval page, which buildPass2Text always
  // includes for any field without a marker hit.
  year: [],
};

// Same budget as the old whole-document fallback: pass 2 never receives
// more text than it did before, only better-chosen text.
const PASS2_TEXT_BUDGET = 12000;
const MIN_FRONT_CHARS = 3000;

// text: the full text layer of the document (empty string if none, e.g.
// a pure scan with no extractable text).
// missingFields: which fields pass 1 didn't confidently find.
// Returns an array of short surrounding excerpts, each with the
// approximate character offset it was found at, for the caller to turn
// into a page reference or a small window of surrounding text.
function findCandidateSections(text, missingFields) {
  if (!text || text.trim().length === 0) {
    return { found: false, excerpts: [] };
  }

  const lowerText = text.toLowerCase();
  const excerpts = [];

  for (const field of missingFields) {
    const markers = MARKERS[field] || [];
    for (const marker of markers) {
      const idx = lowerText.indexOf(marker.toLowerCase());
      if (idx !== -1) {
        // Widened from (-100, +400). Confirmed by real production data
        // (paper d69a5786...): the old window, anchored on "Supervised
        // by" at offset 325, produced [225, 725] - starting AFTER the
        // researcher list (offsets 140-320) begins, so only its tail
        // was ever visible to pass 2. This is independent of the
        // merge-filtering fix above: even for fields pass 2 IS
        // correctly asked about, a marker sitting just past a block of
        // relevant content (a cover page's researcher list, in this
        // case) would still get an incomplete excerpt.
        const start = Math.max(0, idx - 300);
        const end = Math.min(text.length, idx + 500);
        excerpts.push({ field, marker, offset: idx, excerpt: text.slice(start, end) });
        break; // one hit per field is enough to know roughly where to look
      }
    }
  }

  const matched = new Set(excerpts.map((e) => e.field));
  const unmatched = missingFields.filter((f) => !matched.has(f));
  return { found: excerpts.length > 0, excerpts, unmatched };
}

// The text sent to pass 2 for a document with a text layer (DOCX).
// Before this, a field with no marker hit (always `year`, often an
// unlabelled title) got no context at all whenever another missing field
// did hit: pass 2 saw only the other fields' excerpts. Now every field
// without a hit is covered by the front of the document, where cover and
// approval pages live, within the same 12,000-character budget.
function buildPass2Text(text, missingFields) {
  const scan = findCandidateSections(text, missingFields);
  if (!scan.found) return (text || '').slice(0, PASS2_TEXT_BUDGET);
  const separator = '\n\n---\n\n';
  const parts = scan.excerpts.map((e) => `[possibly relevant to: ${e.field}]\n${e.excerpt}`);
  if (scan.unmatched.length) {
    const header = `[start of document, possibly relevant to: ${scan.unmatched.join(', ')}]\n`;
    const used = parts.reduce((n, p) => n + p.length + separator.length, 0) + header.length;
    parts.push(header + text.slice(0, Math.max(MIN_FRONT_CHARS, PASS2_TEXT_BUDGET - used)));
  }
  return parts.join(separator);
}

module.exports = { findCandidateSections, buildPass2Text, MARKERS, PASS2_TEXT_BUDGET };
