/**
 * Üst Story Parçalı İlerleme Çubuğu (Spotify / Instagram Stories tarzı).
 * Her karede tüm segmentleri gezmek yerine yalnızca aktif segmenti günceller.
 */

export class ProgressBar {
  constructor(containerEl, chapters, { onSelectChapter }) {
    this.container = containerEl;
    this.chapters = chapters;
    this.onSelectChapter = onSelectChapter;
    this.segments = [];
    this._lastActiveIndex = -1;
    this._lastRatio = -1;
  }

  render() {
    this.container.innerHTML = '';
    this.segments = [];
    this._lastActiveIndex = -1;
    this._lastRatio = -1;

    this.chapters.forEach((chapter, idx) => {
      const seg = document.createElement('div');
      seg.className = 'progress-seg';
      seg.title = chapter.label || chapter.id;

      const fill = document.createElement('div');
      fill.className = 'progress-seg-fill';
      seg.appendChild(fill);

      seg.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onSelectChapter(idx);
      });

      this.container.appendChild(seg);
      this.segments.push({ seg, fill });
    });
  }

  update(activeIndex, activeRatio = 0) {
    const clamped = Math.max(0, Math.min(1, activeRatio));

    if (activeIndex !== this._lastActiveIndex) {
      this._lastActiveIndex = activeIndex;
      this.segments.forEach(({ seg, fill }, i) => {
        if (i < activeIndex) {
          seg.classList.add('is-done');
          fill.style.transform = 'scaleX(1)';
        } else if (i === activeIndex) {
          seg.classList.remove('is-done');
          fill.style.transform = `scaleX(${clamped.toFixed(4)})`;
        } else {
          seg.classList.remove('is-done');
          fill.style.transform = 'scaleX(0)';
        }
      });
      this._lastRatio = clamped;
      return;
    }

    // Görünmez mikro değişimleri (0.001 altı) atlayarak mobil DOM yazımını azalt
    if (Math.abs(clamped - this._lastRatio) < 0.0015 && clamped !== 0 && clamped !== 1) {
      return;
    }
    this._lastRatio = clamped;
    const active = this.segments[activeIndex];
    if (active) {
      active.fill.style.transform = `scaleX(${clamped.toFixed(4)})`;
    }
  }
}
