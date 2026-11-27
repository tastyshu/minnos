/**
 * Screen Wake Lock yardımcısı:
 * Hikaye izlenirken mobil cihaz ekranının kararmasını / kapanmasını önler.
 * Sekme arka plana gidip geri dönünce kilidi otomatik yeniler.
 */

export class ScreenWakeLock {
  constructor() {
    this._sentinel = null;
    this._wanted = false;
    this._onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && this._wanted) {
        this._request();
      }
    };
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  async enable() {
    this._wanted = true;
    await this._request();
  }

  async _request() {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    if (this._sentinel && !this._sentinel.released) return;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      this._sentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (this._sentinel === sentinel) this._sentinel = null;
      });
    } catch {
      // Düşük pil modu veya tarayıcı politikası izin vermezse sessizce devam et
    }
  }
}
