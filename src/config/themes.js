/**
 * Hatıra / İndirme ekranı renk paletleri (3 uyumlu zamansız tema) ve bölüm ayarı.
 *
 * `audio: null` bırakıldığında Final slaytının müziği kesintisiz devam eder.
 */

const SHARE_THEMES = [
  {
    id: 'gece-gul',
    name: 'Gece Gül',
    bg: '#13111a',
    surface: 'rgba(255, 255, 255, 0.065)',
    border: 'rgba(255, 255, 255, 0.13)',
    ink: '#f7f5f2',
    muted: 'rgba(247, 245, 242, 0.62)',
    accent: '#ff4f8b',
    photoBg: 'rgba(255, 255, 255, 0.1)',
    footerBg: 'rgba(255, 255, 255, 0.05)',
    glow1: 'rgba(255, 79, 139, 0.30)',
    glow2: 'rgba(139, 92, 246, 0.24)',
    ring: 'rgba(255, 255, 255, 0.09)',
    sparkle: 'rgba(255, 214, 232, 0.62)',
    swatch: ['#13111a', '#ff4f8b'],
  },
  {
    id: 'sicak-krem',
    name: 'Sıcak Krem',
    bg: '#f6efe4',
    surface: 'rgba(26, 22, 19, 0.048)',
    border: 'rgba(26, 22, 19, 0.13)',
    ink: '#1a1613',
    muted: 'rgba(26, 22, 19, 0.60)',
    accent: '#cc2958',
    photoBg: '#ffffff',
    footerBg: 'rgba(26, 22, 19, 0.05)',
    glow1: 'rgba(214, 62, 110, 0.20)',
    glow2: 'rgba(245, 166, 91, 0.24)',
    ring: 'rgba(26, 22, 19, 0.08)',
    sparkle: 'rgba(204, 41, 88, 0.42)',
    swatch: ['#f6efe4', '#cc2958'],
  },
  {
    id: 'wrapped-sari',
    name: 'Wrapped Sarı',
    bg: '#f5df4d',
    surface: 'rgba(17, 17, 19, 0.065)',
    border: 'rgba(17, 17, 19, 0.15)',
    ink: '#111113',
    muted: 'rgba(17, 17, 19, 0.65)',
    accent: '#d91b5c',
    photoBg: '#ffffff',
    footerBg: 'rgba(17, 17, 19, 0.075)',
    glow1: 'rgba(255, 42, 116, 0.22)',
    glow2: 'rgba(255, 255, 255, 0.48)',
    ring: 'rgba(17, 17, 19, 0.10)',
    sparkle: 'rgba(17, 17, 19, 0.34)',
    swatch: ['#f5df4d', '#d91b5c'],
  },
];

export const SHARE_CHAPTER = {
  id: 'share',
  type: 'share',
  label: 'Hatıra',
  audio: null,
  themes: SHARE_THEMES,
};
