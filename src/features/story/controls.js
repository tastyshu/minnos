/**
 * Hikaye Etkileşim Kontrolleri:
 * - Dokunmatik ileri/geri alanları ve tek parmakla basılı tutarak duraklatma
 * - Duraklat / Sessize Al üst butonları
 * - Masaüstü klavye kısayolları (Space, Sol/Sağ ok, M, D)
 * - Sekme arka plana gidince / geri dönünce güvenli otomatik duraklatma yönetimi
 */

export class StoryControls {
  constructor({
    viewportEl,
    tapZonesEl,
    tapPrevEl,
    tapNextEl,
    btnPauseEl,
    btnMuteEl,
    isStoryRunning,
    isPaused,
    onSetPaused,
    onToggleMute,
    onPrevChapter,
    onNextChapter,
    onToggleDebug,
    onVisibilityChange = () => {},
    onUserInteraction = () => {},
  }) {
    this.viewport = viewportEl;
    this.tapZones = tapZonesEl;
    this.tapPrev = tapPrevEl;
    this.tapNext = tapNextEl;
    this.btnPause = btnPauseEl;
    this.btnMute = btnMuteEl;

    this.isStoryRunning = isStoryRunning;
    this.isPaused = isPaused;
    this.onSetPaused = onSetPaused;
    this.onToggleMute = onToggleMute;
    this.onPrevChapter = onPrevChapter;
    this.onNextChapter = onNextChapter;
    this.onToggleDebug = onToggleDebug;
    this.onVisibilityChange = onVisibilityChange;
    this.onUserInteraction = onUserInteraction;

    this.isHoldingPause = false;
    this._wasPausedBeforeHold = false;
    this._holdTimer = null;
    this._activePointerId = null;
  }

  bind() {
    this.btnPause.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onUserInteraction();
      this.onSetPaused(!this.isPaused());
    });

    this.btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onUserInteraction();
      this.onToggleMute();
    });

    // iOS Safari kesintisi (arama / arka plan) sonrası herhangi bir dokunuşta sesi uyandır
    this.viewport.addEventListener('pointerdown', () => {
      if (this.isStoryRunning()) this.onUserInteraction();
    }, { passive: true });

    // Mobil uzun basışta tarayıcı bağlam menüsünün açılmasını engelle
    this.tapZones.addEventListener('contextmenu', (e) => e.preventDefault());

    this._bindTapZone(this.tapPrev, 'prev');
    this._bindTapZone(this.tapNext, 'next');

    window.addEventListener('keydown', (e) => {
      if (!this.isStoryRunning()) return;
      // Debug panelindeki form elemanlarında yazarken/seçerken kısayolları engelleme
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      this.onUserInteraction();

      if (e.key === 'd' || e.key === 'D') {
        this.onToggleDebug();
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        this.onToggleMute();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        this.onSetPaused(!this.isPaused());
        return;
      }
      if (e.key === 'ArrowRight') this.onNextChapter();
      if (e.key === 'ArrowLeft') this.onPrevChapter();
    });

    document.addEventListener('visibilitychange', () => {
      if (!this.isStoryRunning()) return;
      if (document.hidden) {
        this._resetPointerState(false);
      }
      this.onVisibilityChange(document.hidden);
    });
  }

  setTapZonesEnabled(enabled) {
    if (!enabled) {
      this._resetPointerState(true);
    }
    this.tapZones.classList.toggle('is-disabled', !enabled);
  }

  _resetPointerState(shouldResumeHold) {
    clearTimeout(this._holdTimer);
    this._holdTimer = null;
    this._activePointerId = null;
    if (this.isHoldingPause) {
      this.isHoldingPause = false;
      this.viewport.classList.remove('is-holding');
      if (shouldResumeHold && !this._wasPausedBeforeHold) {
        this.onSetPaused(false);
      }
    }
  }

  _bindTapZone(el, direction) {
    let downAt = 0;
    let didHold = false;

    const releaseHold = () => {
      this.isHoldingPause = false;
      this.viewport.classList.remove('is-holding');
      if (!this._wasPausedBeforeHold) {
        this.onSetPaused(false);
      }
    };

    const onDown = (e) => {
      if (e.button && e.button !== 0) return;
      if (this._activePointerId !== null) return;
      this._activePointerId = e.pointerId;
      try {
        el.setPointerCapture?.(e.pointerId);
      } catch {}
      downAt = performance.now();
      didHold = false;
      clearTimeout(this._holdTimer);

      this._holdTimer = setTimeout(() => {
        didHold = true;
        this.isHoldingPause = true;
        this._wasPausedBeforeHold = this.isPaused();
        this.viewport.classList.add('is-holding');
        if (!this.isPaused()) {
          this.onSetPaused(true);
        }
      }, 210);
    };

    const onUp = (e) => {
      if (e.pointerId !== this._activePointerId) return;
      this._activePointerId = null;
      clearTimeout(this._holdTimer);
      try {
        if (el.hasPointerCapture?.(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }
      } catch {}

      if (didHold) {
        releaseHold();
        return;
      }
      if (performance.now() - downAt < 260) {
        if (direction === 'prev') this.onPrevChapter();
        else this.onNextChapter();
      }
    };

    const onCancel = (e) => {
      if (e.pointerId !== this._activePointerId) return;
      this._activePointerId = null;
      clearTimeout(this._holdTimer);
      if (this.isHoldingPause) releaseHold();
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onCancel);
  }
}
