# Minnoş Wrapped 2026 ✨

Spotify Wrapped ve Kahoot! tarzında hazırlanmış, harici derleme (build) adımı gerektirmeyen, tamamen yerel ES Modülleri ve modüler CSS mimarisiyle çalışan mobil öncelikli interaktif hikaye uygulaması.

## Hızlı Başlatma

- **Windows:** `preview.bat` dosyasına çift tıkla (`http://localhost:4173` ve aynı Wi-Fi'deki telefon için ekranda yazan `http://<yerel-ip>:4173`).
- **Terminal:** Proje klasöründe `python -m http.server 4173 --bind 0.0.0.0` çalıştır.
- **Zamanlama Ayar Paneli:** `http://localhost:4173/?debug=1` aç, bilgisayarda `D` tuşuna bas ya da üstteki **2026 Özetin** rozetine 3 kez dokun.

## Proje Yapısı

```text
wrapped/
├── index.html                        # Ana HTML giriş noktası
├── preview.bat                       # Tek tıkla yerel önizleme sunucusu
├── README.md
├── assets/                           # Tüm statik medya varlıkları
│   ├── video/                        # Tekil sürekli hikaye videosu (story-main.mp4) & final (slide-06-outro.mp4)
│   ├── audio/
│   │   ├── slides/                   # Slayt müzikleri (slide-01..06.mp3)
│   │   └── kahoot/                   # Quiz soru müzikleri ve podyum müziği
│   └── images/                       # Kişisel fotoğraflar (photo-of-the-year.jpg, top5-01..04.jpg, kahoot-q3.jpg)
└── src/
    ├── main.js                       # Uygulama başlatıcı
    ├── config/                       # Tüm içerik, zamanlama, soru ve tema ayarları
    │   ├── index.js                  # WRAPPED_CONFIG birleştirici
    │   ├── site.js                   # Kimlik, açılış yazıları, istatistikler ve Top 4
    │   ├── slides.js                 # Video slaytları ve saniye bazlı cue zamanlamaları
    │   ├── kahoot.js                 # Kahoot soruları ve podyum vuruş saniyeleri
    │   └── themes.js                 # Paylaş ekranı renk temaları
    ├── core/
    │   ├── app.js                    # Ana hikaye orkestratörü (WrappedApp)
    │   └── media/                    # Medya motoru
    │       ├── index.js              # MediaEngine ana arayüzü (tekil video + ses)
    │       ├── preloader.js          # Streaming fetch & Blob/ses/font önyükleyici
    │       └── audio-player.js       # Web Audio + HTMLAudio, equal-power crossfade & senkron
    ├── features/                     # Özellik bazlı ayrıştırılmış modüller
    │   ├── landing/
    │   │   └── landing-controller.js # Açılış kartı, ön-yükleme ilerlemesi ve geçiş
    │   ├── story/
    │   │   ├── progress-bar.js       # Üst parçalı story barı
    │   │   ├── controls.js           # Dokunmatik alanlar, basılı tutma ve klavye kısayolları
    │   │   ├── cue-engine.js         # Zaman kodlu cue yaşam döngüsü
    │   │   └── cue-templates.js      # Cue tipleri için HTML şablonları
    │   ├── kahoot/
    │   │   ├── kahoot-controller.js  # Quiz durum makinesi ve geri sayım
    │   │   ├── podium-view.js        # Müzik senkronlu podyum ve spot ışığı koreografisi
    │   │   └── templates.js          # Kahoot arayüz şablonları
    │   ├── share/
    │   │   ├── share-controller.js   # Paylaş ekranı ve tema değiştirici
    │   │   └── poster-canvas.js      # 1080x1920 PNG Story kart üreticisi
    │   └── debug/
    │       └── debug-hud.js          # Canlı zamanlama / scrubber geliştirici paneli (lazy-loaded)
    ├── utils/
    │   ├── dom.js                    # HTML kaçış ve şablon doldurma yardımcıları
    │   ├── animation.js              # Sayaç ve kinetik tipografi yardımcıları
    │   ├── icons.js                  # Merkezi SVG ikon kütüphanesi
    │   └── wake-lock.js              # Mobil ekran kararmasını önleyen Wake Lock
    └── styles/
        ├── base/
        │   ├── tokens.css            # CSS değişkenleri, safe-area ve temel reset
        │   └── animations.css        # Ortak keyframe'ler ve cue giriş/çıkış efektleri
        └── features/
            ├── landing.css           # Açılış kartı ve preloader stilleri
            ├── story.css             # 9:16 sahne, video, partikül, üst bar ve dokunma alanları
            ├── cue-stage.css         # Cue sahnesi, tipografi, logo ve isim düzeltme
            ├── cue-cards.css         # Sayaç, dağılım, yılın fotoğrafı, Top 4 ve final
            ├── kahoot-quiz.css       # Quiz ekranları, seçenekler ve geri bildirim
            ├── kahoot-podium.css     # Podyum basamakları, spotlar ve konfeti
            ├── share.css             # Paylaş kartı, tema seçici ve aksiyon butonları
            └── debug-hud.css         # Geliştirici zamanlama paneli (yalnızca debug açıldığında yüklenir)
```

## İçerik Düzenleme Rehberi

- **İstatistikler, isimler, Top 5 ve fotoğraf yolları:** `src/config/site.js`
- **Slayt yazıları ve saniye zamanlamaları:** `src/config/slides.js`
- **Kahoot soruları ve podyum zamanlamaları:** `src/config/kahoot.js`
- **Paylaş kartı renk temaları:** `src/config/themes.js`
- **Kişisel fotoğraflar:** `assets/images/` klasörüne bırak (`assets/images/README.md` dosyasına bak).

## Klavye Kısayolları (Masaüstü)

- `Sağ / Sol Ok`: Sonraki / Önceki bölüm
- `Space`: Duraklat / Devam et
- `M`: Sesi aç / kapat
- `D`: Zamanlama panelini aç / kapat
