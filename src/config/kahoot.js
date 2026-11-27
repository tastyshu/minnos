/**
 * Kahoot! Hafıza Testi bölümü: sorular, ses kesim noktaları ve podyum zamanlamaları.
 *
 * - Her sorunun MP3 dosyası `revealStart` saniyesinde ikiye ayrılır:
 *     [0 .. revealStart]    -> Geri sayım müziği
 *     [revealStart .. son]  -> Orijinal Kahoot cevap gong/reveal sesi
 * - `correctIndex`: 0 = Kırmızı, 1 = Mavi, 2 = Sarı, 3 = Yeşil
 */

export const KAHOOT_CHAPTER = {
  id: 'kahoot',
  type: 'kahoot',
  label: 'Kahoot',
  podiumAudio: 'assets/audio/kahoot/podium.mp3',
  playerName: 'Azra, Muhterem',

  // podium.mp3 gerçek müzik vuruş saniyeleri
  podiumTimings: {
    third: 4.0,   // 3. sıra açıklanır
    second: 8.0,  // 2. sıra açıklanır
    focus: 10.2,  // Spot ışıkları 1. basamağa odaklanır
    first: 14.0,  // 1. sıra büyük fanfar + taç + konfeti
    button: 15.6, // "Hikayeye Devam Et" butonu belirir
  },

  questions: [
    {
      id: 'q1',
      question: 'En uzun Minnoş atmama serin kaç gün sürdü?',
      image: null,
      audio: 'assets/audio/kahoot/question-01.mp3',
      introSeconds: 2.2,
      revealStart: 5.18,
      options: ['18 gün', '42 gün', '67 gün', '95 gün'],
      correctIndex: 3,
    },
    {
      id: 'q2',
      question: 'Bu yıl daha önce attığın Minnoş fotoğraflarını kaç kez tekrar attın?',
      image: null,
      audio: 'assets/audio/kahoot/question-02.mp3',
      introSeconds: 2.4,
      revealStart: 10.12,
      options: ['Hiç (0)', '14 kez', '51 kez', '88 kez'],
      correctIndex: 2,
    },
    {
      id: 'q3',
      question: 'Bu Minnoş türü nedir?',
      image: 'assets/images/kahoot-q3.jpg',
      audio: 'assets/audio/kahoot/question-03.mp3',
      introSeconds: 2.4,
      revealStart: 10.08,
      options: [
        'Basık Minnoş',
        'Sinan Oğan Minnoş',
        'Masajcı Minnoş',
        'Depresyon Minnoş',
      ],
      correctIndex: 1,
    },
  ],
};
