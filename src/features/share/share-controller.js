/**
 * Hatıra & Özet Ekranı Kontrolcüsü:
 * Minnoş Wrapped 2026 anı kartı (426 anı, fotoğraflı Yılın Karesi, Minnoş Türleri, DGKO),
 * 3 uyumlu renk seçeneği, yumuşak arka plan parıltı efektleri, PNG indirme ve tekrar izleme.
 */

import { escapeHtml } from '../../utils/dom.js';
import { renderIcon } from '../../utils/icons.js';
import { animateNumber } from '../../utils/animation.js';
import { renderStoryPosterPng } from './poster-canvas.js';

const DEFAULT_THEME = {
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
};

export class ShareScreenController {
  constructor(containerEl, config, callbacks = {}) {
    this.container = containerEl;
    this.config = config;
    this.onReplay = callbacks.onReplay || (() => {});
    this.chapter = config.chapters.find((c) => c.type === 'share') || { themes: [] };
    this.themes = this.chapter.themes || [];
    this.activeThemeIndex = 0;
    this.quizResults = null;
    this._toastTimer = null;
    this._isExporting = false;
  }

  show(quizResults = null) {
    this.quizResults = quizResults;
    this.container.classList.add('is-active');
    this._render();
  }

  hide() {
    clearTimeout(this._toastTimer);
    this.container.classList.remove('is-active');
    this.container.innerHTML = '';
  }

  _getTheme() {
    return this.themes[this.activeThemeIndex] || DEFAULT_THEME;
  }

  _themeVarsStyle(t) {
    return [
      `--mc-bg:${t.bg}`,
      `--mc-surface:${t.surface}`,
      `--mc-border:${t.border}`,
      `--mc-ink:${t.ink}`,
      `--mc-muted:${t.muted}`,
      `--mc-accent:${t.accent}`,
      `--mc-photo-bg:${t.photoBg}`,
      `--mc-footer-bg:${t.footerBg}`,
      `--mc-glow1:${t.glow1}`,
      `--mc-glow2:${t.glow2}`,
      `--mc-ring:${t.ring}`,
      `--mc-sparkle:${t.sparkle}`,
    ].join('; ');
  }

  _render() {
    const theme = this._getTheme();
    const { meta, stats } = this.config;

    const typesHtml = (stats.top5Types || [])
      .slice(0, 4)
      .map(
        (item) => `
        <li class="mc-type-row">
          <span class="mc-type-rank">${item.rank}</span>
          <span class="mc-type-name">${escapeHtml(item.name)}</span>
        </li>`
      )
      .join('');

    const swatchesHtml = this.themes
      .map((t, idx) => {
        const [c1, c2] = t.swatch || [t.bg, t.accent];
        return `
          <button
            type="button"
            class="mc-swatch ${idx === this.activeThemeIndex ? 'is-selected' : ''}"
            data-theme-idx="${idx}"
            aria-label="${escapeHtml(t.name)} teması"
            style="background: linear-gradient(135deg, ${c1} 55%, ${c2} 55%);"
          ></button>`;
      })
      .join('');

    const shortYear = String(meta.year).slice(-2);

    this.container.innerHTML = `
      <div class="share-screen">
        <div class="share-stage">
          <article class="memory-card" id="memoryCard" style="${this._themeVarsStyle(theme)}">
            <!-- Arka plan radyal ışık, ince halka ve zarif parıltı dokusu -->
            <div class="mc-bg-fx" aria-hidden="true">
              <span class="mc-orb mc-orb-1"></span>
              <span class="mc-orb mc-orb-2"></span>
              <span class="mc-ring mc-ring-1"></span>
              <span class="mc-ring mc-ring-2"></span>
              <span class="mc-star s1">✦</span>
              <span class="mc-star s2">✦</span>
              <span class="mc-star s3">✦</span>
              <span class="mc-dot d1"></span>
              <span class="mc-dot d2"></span>
              <span class="mc-dot d3"></span>
              <span class="mc-dot d4"></span>
            </div>

            <div class="mc-inner">
              <header class="mc-head">
                <span class="mc-brand">MİNNOŞ WRAPPED</span>
                <span class="mc-year">${escapeHtml(meta.year)}</span>
              </header>

              <section class="mc-hero">
                <span class="mc-total-num">${stats.totalContent}</span>
                <span class="mc-total-unit">anı</span>
              </section>

              <section class="mc-poty-card">
                <div class="mc-poty-thumb">
                  <img
                    src="${escapeHtml(stats.photoOfTheYear.image)}"
                    alt="Yılın Karesi"
                    decoding="async"
                    onerror="this.style.display='none'"
                  />
                </div>
                <div class="mc-poty-meta">
                  <span class="mc-kicker">YILIN KARESİ</span>
                  <span class="mc-poty-title">${escapeHtml(stats.photoOfTheYear.caption || 'Üzgün Minnoş')}</span>
                  <span class="mc-poty-date">${escapeHtml(stats.photoOfTheYear.date)}</span>
                </div>
              </section>

              <section class="mc-types-section">
                <div class="mc-kicker">MİNNOŞ TÜRLERİ</div>
                <ol class="mc-type-list">${typesHtml}</ol>
              </section>
            </div>

            <footer class="mc-footer">
              <span class="mc-note">DGKO MUH 🎂</span>
              <span class="mc-sig">WRAPPED &apos;${escapeHtml(shortYear)}</span>
            </footer>
          </article>

          <div class="mc-controls">
            <div class="mc-swatches" role="group" aria-label="Kart rengi">${swatchesHtml}</div>

            <div class="mc-actions">
              <button type="button" class="mc-btn mc-btn-primary" id="btnDownloadCard">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                <span>İndir</span>
              </button>
              <button type="button" class="mc-btn mc-btn-secondary" id="btnReplayStory">
                ${renderIcon('restart', { size: 16, strokeWidth: 2.4 })}
                <span>Tekrar İzle</span>
              </button>
            </div>

            <div class="mc-toast" id="mcToast" role="status" aria-live="polite"></div>
          </div>
        </div>
      </div>
    `;

    this.container.querySelectorAll('.mc-swatch').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.themeIdx);
        if (idx === this.activeThemeIndex) return;
        this.activeThemeIndex = idx;
        this._applyTheme();
      });
    });

    const totalNum = this.container.querySelector('.mc-total-num');
    if (totalNum) {
      const targetTotal = Number(stats.totalContent) || 0;
      animateNumber(totalNum, targetTotal, 820, {
        from: Math.round(targetTotal * 0.72),
        delayMs: 180,
      });
    }

    this.container.querySelector('#btnDownloadCard')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this._downloadCard();
    });

    this.container.querySelector('#btnReplayStory')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onReplay();
    });
  }

  _applyTheme() {
    const theme = this._getTheme();
    const card = this.container.querySelector('#memoryCard');
    if (!card) return;

    card.style.cssText = this._themeVarsStyle(theme);

    this.container.querySelectorAll('.mc-swatch').forEach((btn) => {
      btn.classList.toggle('is-selected', Number(btn.dataset.themeIdx) === this.activeThemeIndex);
    });

    card.animate?.(
      [
        { transform: 'scale3d(1, 1, 1)' },
        { transform: 'scale3d(0.982, 0.982, 1)', offset: 0.35 },
        { transform: 'scale3d(1, 1, 1)' },
      ],
      { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  }

  _showToast(msg) {
    const el = this.container.querySelector('#mcToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2500);
  }

  async _downloadCard() {
    if (this._isExporting) return;
    this._isExporting = true;
    try {
      const blob = await renderStoryPosterPng({
        config: this.config,
        theme: this._getTheme(),
      });
      const fileName = `minnos-wrapped-${this.config.meta.year}.png`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      this._showToast('Hatıra kartı kaydedildi');
    } catch (err) {
      console.error('[ShareScreen] Download failed:', err);
      this._showToast('Kart oluşturulurken bir hata oldu.');
    } finally {
      this._isExporting = false;
    }
  }
}
