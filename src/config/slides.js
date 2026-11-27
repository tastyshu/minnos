/**
 * Video slaytları ve saniye bazlı animasyon zamanlamaları (cues).
 * Slayt 1–5 tek kesintisiz `assets/video/story-main.mp4` akışının tam kare dilimleridir;
 * otomatik geçişlerde video asla durmaz, kesilmez veya yeniden yüklenmez (0ms seamless).
 *
 * Tüm cue `start` / `end` saniyeleri ilgili slaytın kendi yerel zamanına (0 .. süre) göredir.
 */

const MASTER_STORY_VIDEO = 'assets/video/story-main.mp4';

export const PRE_QUIZ_SLIDES = [
  // SLAYT 1 — Giriş (15.27s | 0.0000 -> 15.2667)
  // 0.00-1.95s pembe origami kapanışı -> 1.95-7.25s siyah sahne
  // 7.30-8.15s kırmızı girdap patlaması -> 8.20-14.85s kırmızı tünel -> 14.90s kesintisiz geçiş
  {
    id: 'slide-1',
    type: 'video',
    label: 'Giriş',
    video: MASTER_STORY_VIDEO,
    videoStart: 0,
    videoEnd: 15.2667,
    audio: 'assets/audio/slides/slide-01-intro.mp3',
    particleTheme: 'red',
    audioSyncMode: 'align-end',
    audioOffsetSeconds: null,
    fallbackDuration: 15.2667,
    cues: [
      {
        id: 's1-logo',
        type: 'logo-intro',
        start: 1.75,
        end: 6.50,
        animation: 'wrapped-slam',
        exitAnimation: 'zoom-out',
        position: 'center',
        title: 'MİNNOŞ',
        accent: 'WRAPPED',
        year: '2026',
      },
      {
        id: 's1-welcome',
        type: 'name-correction',
        start: 7.90,
        end: 14.45,
        animation: 'kinetic-rise',
        bodyAnim: 'rise',
        exitAnimation: 'fade-up',
        position: 'center',
        greeting: 'Merhaba',
        oldName: 'Azra',
        newName: 'Muhterem',
        body: 'Yılın o zamanı geldi. Özetin hazır, peki sen hazır mısın?',
      },
    ],
  },

  // SLAYT 2 — Sayılar & Mesai (22.53s | 15.2667 -> 37.8000)
  // 0.00-6.50s pembe-kırmızı tünel -> 6.60-8.10s girdap geçişi
  // 8.10-14.95s üst/alt çerçeveli siyah sahne -> 15.00-15.50s köşe dönüşü -> 15.50-22.20s geniş siyah sahne
  {
    id: 'slide-2',
    type: 'video',
    label: 'İstatistikler',
    video: MASTER_STORY_VIDEO,
    videoStart: 15.2667,
    videoEnd: 37.8000,
    audio: 'assets/audio/slides/slide-02-stats.mp3',
    particleTheme: 'red',
    audioSyncMode: 'start',
    fallbackDuration: 22.5333,
    cues: [
      {
        id: 's2-intro',
        type: 'text',
        start: 0.45,
        end: 6.25,
        animation: 'flip-drop',
        bodyAnim: 'slide',
        exitAnimation: 'fade-up',
        position: 'center',
        heading: 'Zaman çabuk geçiyor...',
        body: 'Neyse ki bazı şeyler kayıt altında. Özellikle de Minnoş!',
      },
      {
        id: 's2-total',
        type: 'counter',
        start: 7.92,
        end: 14.30,
        animation: 'zoom-burst',
        bodyAnim: 'pop',
        exitAnimation: 'zoom-out',
        position: 'center',
        prefix: 'Bu yıl tam',
        statKey: 'totalContent',
        suffix: 'Minnoş içeriği gönderdin.',
        body: 'Durmak bilmeyen bir Minnoş mesaisi.',
      },
      {
        id: 's2-breakdown',
        type: 'stats-breakdown',
        start: 15.40,
        end: 21.50,
        animation: 'split-reveal',
        bodyAnim: 'rise',
        exitAnimation: 'fade-up',
        position: 'center',
        body: 'Belli ki hiçbir anı kaçırmak istemedin.',
      },
    ],
  },

  // SLAYT 3 — Yılın Fotoğrafı (17.13s | 37.8000 -> 54.9333)
  // 0.00-1.55s mavi perde açılışı -> 1.60-8.90s siyah sahne
  // 9.00-9.35s sarı patlama -> 9.35-17.13s parlak sarı sahne (koyu tipografi!)
  {
    id: 'slide-3',
    type: 'video',
    label: 'Yılın Fotoğrafı',
    video: MASTER_STORY_VIDEO,
    videoStart: 37.8000,
    videoEnd: 54.9333,
    audio: 'assets/audio/slides/slide-03-photo.mp3',
    particleTheme: 'blue',
    audioSyncMode: 'start',
    fallbackDuration: 17.1333,
    cues: [
      {
        id: 's3-setup',
        type: 'text',
        start: 1.65,
        end: 8.45,
        animation: 'elastic-swing',
        bodyAnim: 'bloom',
        exitAnimation: 'dissolve',
        position: 'center',
        heading: 'Bu yıl pek çok Minnoş fotoğrafı paylaştın',
        body: 'Ama bir tanesi vardı ki...',
      },
      {
        id: 's3-photo',
        type: 'photo-reveal',
        tone: 'dark',
        start: 9.35,
        end: 16.60,
        animation: 'card-pop',
        bodyAnim: 'pop',
        exitAnimation: 'fade-up',
        position: 'center',
        heading: 'Karşında yılın fotoğrafı!',
      },
    ],
  },

  // SLAYT 4 — Top 4 Minnoş (19.00s | 54.9333 -> 73.9333)
  // 0.70-1.70s mavi dikey geçiş -> 1.70-9.45s köşeli sarı sahne
  // 9.50-10.30s ikinci mavi geçiş -> 10.30-17.95s tam ekran sarı sahne -> 18.00-18.80s kapanış
  {
    id: 'slide-4',
    type: 'video',
    label: 'Top 4',
    video: MASTER_STORY_VIDEO,
    videoStart: 54.9333,
    videoEnd: 73.9333,
    audio: 'assets/audio/slides/slide-04-top5.mp3',
    particleTheme: 'blue',
    audioSyncMode: 'start',
    fallbackDuration: 19.0,
    cues: [
      {
        id: 's4-intro',
        type: 'text',
        tone: 'dark',
        start: 1.80,
        end: 9.05,
        animation: 'skew-glide',
        bodyAnim: 'slide',
        exitAnimation: 'slide-left',
        position: 'center',
        heading: 'Tabii ki Minnoş sadece bundan ibaret değildi.',
        body: 'Bu yıl birçok farklı kimliğe büründü.',
      },
      {
        id: 's4-top5',
        type: 'top5',
        tone: 'dark',
        start: 10.35,
        end: 17.55,
        animation: 'top5-cascade',
        exitAnimation: 'fade-up',
        position: 'center',
        heading: 'TOP 4',
      },
    ],
  },

  // SLAYT 5 — Hafıza Testi Girişi (8.00s | 73.9333 -> 81.9333)
  // 0.00-1.35s yeşil perde açılışı -> 1.40-8.00s yeşil köşeli siyah sahne
  {
    id: 'slide-5',
    type: 'video',
    label: 'Hafıza Testi',
    video: MASTER_STORY_VIDEO,
    videoStart: 73.9333,
    videoEnd: 81.9333,
    audio: 'assets/audio/slides/slide-05-quiz-intro.mp3',
    particleTheme: 'green',
    audioSyncMode: 'start',
    fallbackDuration: 8.0,
    cues: [
      {
        id: 's5-quiz-intro',
        type: 'text',
        start: 1.45,
        end: 7.45,
        animation: 'spotlight-pop',
        bodyAnim: 'pop',
        exitAnimation: 'zoom-out',
        position: 'center',
        heading: 'Biraz da hafıza testi',
        body: 'Bakalım attığın Minnoşları ne kadar tanıyorsun?',
      },
    ],
  },
];

// SLAYT 6 — Bitiş & Doğum Günü Kutlaması (10.33s, Kahoot sonrası bağımsız video)
export const OUTRO_SLIDE = {
  id: 'slide-6',
  type: 'video',
  label: 'Final',
  video: 'assets/video/slide-06-outro.mp4',
  videoStart: 0,
  videoEnd: null,
  audio: 'assets/audio/slides/slide-06-outro.mp3',
  particleTheme: null,
  audioSyncMode: 'start',
  continueAudioToNext: true,
  fallbackDuration: 10.33,
  cues: [
    {
      id: 's6-outro',
      type: 'outro',
      start: 1.85,
      end: 9.55,
      animation: 'cinematic-bloom',
      bodyAnim: 'bloom',
      exitAnimation: 'dissolve',
      position: 'center',
      heading: 'Şimdilik bu kadar...',
      body: 'Yeni yılda görüşmek üzere, doğum günün kutlu olsun!',
    },
  ],
};
