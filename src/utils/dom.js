/**
 * Ortak DOM ve metin yardımcıları.
 */

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function interpolateTemplate(text, { stats, meta }) {
  if (!text) return '';
  return String(text)
    .replaceAll('{{totalContent}}', stats.totalContent)
    .replaceAll('{{photoCount}}', stats.photoCount)
    .replaceAll('{{videoCount}}', stats.videoCount)
    .replaceAll('{{audioCount}}', stats.audioCount)
    .replaceAll('{{uniquePhotos}}', stats.uniquePhotos)
    .replaceAll('{{recipientName}}', meta.recipientName)
    .replaceAll('{{year}}', meta.year);
}
