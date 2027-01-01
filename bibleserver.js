import { compactReference } from './print.js';

const escapeHtml = text => text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

// Die Lesungen bestehen aus einem oder mehreren vollständigen Buch-/Kapitelverweisen.
export function bibleServerUrl(reference) {
  if (!/^.+ \d+(?:,\d+(?:[–-]\d+)?)?$/.test(reference)) {
    throw new TypeError(`Ungültige Bibelstelle: ${reference}`);
  }
  return `https://www.bibleserver.com/SLT/${encodeURIComponent(reference.replaceAll('–', '-'))}`;
}

export function bibleServerLinks(text, { compact = false } = {}) {
  const references = text.split('; ');
  const captions = (compact ? compactReference(text) : text).split('; ');
  return references.map((reference, index) => `<a href="${bibleServerUrl(reference)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(reference)} auf BibleServer öffnen (neuer Tab)">${escapeHtml(captions[index])}</a>`).join('; ');
}