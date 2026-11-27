/**
 * Genel proje kimliği, açılış ekranı metinleri ve istatistik verileri.
 * Metinleri, sayıları ve fotoğraf yollarını buradan kolayca güncelleyebilirsin.
 */

export const SITE_META = {
  brandTitle: 'Minnoş Wrapped',
  year: '2026',
  recipientName: 'Azra, Muhterem',
  birthdayNote: 'İyi ki doğdun Azra!',
  creatorName: 'Tasty',
};

export const LANDING_COPY = {
  title: '2026 Özetin Hazır',
  subtitle: 'Bu yıl hangi Minnoş anları damga vurdu?',
  ctaText: 'BAŞLA',
  loadingSteps: [
    { threshold: 0.0, text: 'Minnoş uyanıyor...' },
    { threshold: 0.32, text: 'Minnoş arşivi toplanıyor...' },
    { threshold: 0.68, text: 'Müzikler ve anılar hizalanıyor...' },
    { threshold: 0.94, text: 'Özetin neredeyse hazır!' },
  ],
};

export const WRAPPED_STATS = {
  totalContent: 426,
  photoCount: 365,
  videoCount: 49,
  audioCount: 12,
  uniquePhotos: 314,

  photoOfTheYear: {
    image: 'assets/images/photo-of-the-year.jpg',
    date: '20 Ekim 2026',
    badge: 'ÜZGÜN MİNNOŞ',
    caption: 'Üzgün Minnoş',
  },

  // İkon seçenekleri (`icon`): 'moon' | 'sparkles' | 'utensils' | 'camera' | 'bolt' | 'star' | 'crown'
  top5Types: [
    {
      rank: 1,
      name: 'Emekli Minnoş',
      detail: 'Hava serinledi, belini sıcak tut',
      icon: 'crown',
      image: 'assets/images/top5-01.jpg',
    },
    {
      rank: 2,
      name: 'Mahkum Minnoş',
      detail: 'Parmaklıklar ardında masum pati',
      icon: 'bolt',
      image: 'assets/images/top5-02.jpg',
    },
    {
      rank: 3,
      name: 'Sıvı Minnoş',
      detail: 'Koyduğun kabın şeklini alır',
      icon: 'sparkles',
      image: 'assets/images/top5-03.jpg',
    },
    {
      rank: 4,
      name: 'Japon Minnoş',
      detail: 'Japonca defterine el koydu',
      icon: 'star',
      image: 'assets/images/top5-04.jpg',
    },
  ],
};
