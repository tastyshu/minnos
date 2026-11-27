/**
 * Merkezi minimal SVG ikon kütüphanesi (Lucide-benzeri keskin çizgi dili).
 * Proje genelinde emojiler yerine tutarlı, çözünürlükten bağımsız vektör ikonlar sunar.
 */

const ICON_PATHS = {
  photo:
    '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 15l-4.5-4.5L7 20"/>',
  video:
    '<rect x="2.5" y="6" width="13.5" height="12" rx="2.5"/><path d="M16 10l5.5-3v10L16 14v-4z"/>',
  mic:
    '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 10.5a6.5 6.5 0 0 0 13 0"/><path d="M12 17v4.5"/><path d="M8.5 21.5h7"/>',
  camera:
    '<path d="M4 7.5h3l1.6-2.5h6.8L17 7.5h3a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2z"/><circle cx="12" cy="13.5" r="3.5"/>',
  calendar:
    '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18"/>',
  moon:
    '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11z"/>',
  sparkles:
    '<path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/>',
  utensils:
    '<path d="M5 3v7a3 3 0 0 0 3 3v8M8 3v5M11 3v7a3 3 0 0 1-3 3M17 3v18M17 3c2.5 1 3.5 3.5 3.5 6.5S19.5 13 17 13"/>',
  bolt:
    '<polygon points="13 2 4.5 13.5 11.5 13.5 10.5 22 19.5 10.5 12.5 10.5 13 2"/>',
  crown:
    '<path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18z"/><path d="M4 21h16"/>',
  check:
    '<polyline points="4.5 12.5 9.5 17.5 19.5 6.5"/>',
  x:
    '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>',
  clock:
    '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
  star:
    '<polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.1 17.8 20.6 12 17.5 6.2 20.6 7.3 14.1 2.6 9.6 9.1 8.7 12 2.8"/>',
  arrowRight:
    '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/>',
  play:
    '<polygon points="7 4.5 19.5 12 7 19.5" fill="currentColor" stroke="none"/>',
  pause:
    '<rect x="6" y="4.5" width="4.2" height="15" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2" fill="currentColor" stroke="none"/>',
  prev:
    '<polygon points="16.5 5 7.5 12 16.5 19" fill="currentColor" stroke="none"/><rect x="5" y="5" width="2.2" height="14" rx="1" fill="currentColor" stroke="none"/>',
  next:
    '<polygon points="7.5 5 16.5 12 7.5 19" fill="currentColor" stroke="none"/><rect x="16.8" y="5" width="2.2" height="14" rx="1" fill="currentColor" stroke="none"/>',
  restart:
    '<polyline points="3 5 3 10.5 8.5 10.5"/><path d="M4.5 14.5a8 8 0 1 0 1.8-7.8L3 10.5"/>',
  bookmark:
    '<path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.5L5 21V4.5a1 1 0 0 1 1-1z"/>',
};

export function renderIcon(name, { size = 18, className = '', strokeWidth = 2 } = {}) {
  const path = ICON_PATHS[name] || ICON_PATHS.sparkles;
  const cls = className ? ` class="ui-icon ${className}"` : ' class="ui-icon"';
  return `<svg${cls} viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}
