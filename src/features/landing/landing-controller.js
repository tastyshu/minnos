/**
 * Ön-Yükleme (Preloader) & Açılış Ekranı Kontrolcüsü:
 * 1. Saf siyah ekranda ilerleme çubuğu ve durum metniyle medya önyüklenir.
 * 2. Tamamlanınca preloader DOM'dan temizlenir, açılış kartı animasyonla gelir.
 * 3. BAŞLA'ya basılınca açılış katmanı geçiş sonrası tamamen kapatılır (GPU katmanları boşaltılır).
 */

export class LandingController {
  constructor(config, { onLaunch }) {
    this.config = config;
    this.onLaunch = onLaunch;

    this.preloader = document.getElementById('preloaderScreen');
    this.preloaderStatus = document.getElementById('preloaderStatus');
    this.preloaderFill = document.getElementById('preloaderFill');
    this.preloaderPct = document.getElementById('preloaderPct');

    this.screen = document.getElementById('landingScreen');
    this.title = document.getElementById('landingTitle');
    this.subtitle = document.getElementById('landingSubtitle');
    this.cta = document.getElementById('landingCta');
    this.ctaLabel = document.getElementById('landingCtaLabel');
  }

  init() {
    const { landing } = this.config;
    this.title.textContent = landing.title;
    this.subtitle.textContent = landing.subtitle;
    this.ctaLabel.textContent = landing.ctaText;
    this.cta.disabled = true;

    this.cta.addEventListener('click', async () => {
      if (this.cta.disabled) return;
      this.cta.disabled = true;
      this.screen.classList.add('is-launching');
      await this.onLaunch();
    });
  }

  setProgress(ratio) {
    const clamped = Math.max(0, Math.min(1, ratio));
    const pct = Math.round(clamped * 100);

    if (this.preloaderFill) {
      this.preloaderFill.style.transform = `scaleX(${clamped})`;
    }
    if (this.preloaderPct) {
      this.preloaderPct.textContent = `%${pct}`;
    }

    const steps = this.config.landing.loadingSteps || [];
    let statusText = 'Hazırlanıyor...';
    for (const step of steps) {
      if (clamped >= step.threshold) statusText = step.text;
    }
    if (this.preloaderStatus) {
      this.preloaderStatus.textContent = statusText;
    }
  }

  revealAfterLoad() {
    if (this.preloaderStatus) this.preloaderStatus.textContent = 'Hazır';
    if (this.preloaderPct) this.preloaderPct.textContent = '%100';
    if (this.preloaderFill) this.preloaderFill.style.transform = 'scaleX(1)';

    setTimeout(() => {
      this.preloader?.classList.add('is-hidden');
      this.screen.classList.add('is-visible');
      this.cta.disabled = false;

      // Preloader görünmez olduktan sonra DOM'dan tamamen kaldır
      setTimeout(() => {
        this.preloader?.remove();
        this.preloader = null;
      }, 520);
    }, 220);
  }

  hide() {
    this.screen.classList.remove('is-visible');
    // Açılış çıkış animasyonu tamamlanınca tüm GPU katmanlarını tamamen serbest bırak
    setTimeout(() => {
      this.screen.classList.add('is-dismissed');
    }, 320);
  }
}
