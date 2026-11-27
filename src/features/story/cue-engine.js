/**
 * Zaman Kodlu Cue Motoru:
 * Video saniyesine göre sahnedeki metin/kart cue'larını takar, çıkarır ve
 * sayaç animasyonlarını tetikler (zorunlu layout/reflow olmadan).
 */

import { animateNumber } from '../../utils/animation.js';
import { renderCueHtml } from './cue-templates.js';

export class CueEngine {
  constructor(stageEl, config, { isPaused }) {
    this.stage = stageEl;
    this.config = config;
    this.isPaused = isPaused;
    this.activeCueIds = new Set();
    this.cueElements = new Map();
    this.cueMeta = new Map();
    this._exitTimers = new Set();
  }

  getActiveIds() {
    return [...this.activeCueIds];
  }

  hasDarkToneCue() {
    for (const id of this.activeCueIds) {
      if (this.cueMeta.get(id)?.tone === 'dark') return true;
    }
    return false;
  }

  /** Anında temizler (Debug scrubber sıçramaları veya video dışı bölüme geçişte). */
  clear() {
    for (const timer of this._exitTimers) clearTimeout(timer);
    this._exitTimers.clear();
    this.activeCueIds.clear();
    this.cueElements.clear();
    this.cueMeta.clear();
    this.stage.innerHTML = '';
    this.stage.classList.remove('has-cue');
  }

  /**
   * Slayt geçişinde aktif cue'ları çıkış animasyonuyla uğurlar,
   * hâlihazırda çıkışta olan cue'ların da animasyonunu kesmeden bitirmesine izin verir.
   */
  exitAllGracefully() {
    for (const id of [...this.activeCueIds]) {
      const cue = this.cueMeta.get(id) || { id, exitAnimation: 'fade-up' };
      this._unmount(cue);
    }
  }

  updateForTime(chapter, currentTime) {
    const cues = chapter.cues || [];

    for (const cue of cues) {
      const isVisibleNow = currentTime >= cue.start && currentTime < cue.end;
      const isMounted = this.activeCueIds.has(cue.id);

      if (isVisibleNow && !isMounted) {
        this._mount(cue);
      } else if (!isVisibleNow && isMounted) {
        this._unmount(cue);
      }
    }
  }

  /** Debug scrubber sıçramalarında eski çıkış animasyonlarını temizleyip anlık senkronlar. */
  resyncAtTime(chapter, currentTime) {
    this.clear();
    this.updateForTime(chapter, currentTime);
  }

  _mount(cue) {
    this.stage
      .querySelectorAll(`.cue-item[data-cue-id="${CSS.escape(cue.id)}"]`)
      .forEach((node) => node.remove());

    this.activeCueIds.add(cue.id);
    this.cueMeta.set(cue.id, cue);
    this.stage.classList.add('has-cue');

    const el = document.createElement('div');
    const posClass = cue.type === 'logo-intro' ? 'pos-full is-logo-intro' : cue.position ? `pos-${cue.position}` : 'pos-center';
    const animClass = `anim-${cue.animation || 'kinetic-rise'}`;
    const toneClass = cue.tone === 'dark' ? 'tone-dark' : '';
    el.className = `cue-item ${posClass} ${animClass} ${toneClass}`.trim();
    el.dataset.cueId = cue.id;
    el.innerHTML = renderCueHtml(cue, this.config);

    this.stage.appendChild(el);
    this.cueElements.set(cue.id, el);

    if (cue.type === 'name-correction') {
      this._runNameTypewriter(el);
    }

    if (cue.type === 'stats-breakdown') {
      const nums = el.querySelectorAll('.breakdown-num[data-target]');
      nums.forEach((numEl, idx) => {
        const target = Number(numEl.dataset.target || 0);
        animateNumber(numEl, target, 880, {
          from: Math.round(target * 0.65),
          delayMs: 300 + idx * 170,
          isPaused: this.isPaused,
          onDone: () => numEl.closest('.breakdown-card')?.classList.add('is-landed'),
        });
      });
    }
  }

  /** "Azra" -> Backspace ile sil -> "Muhterem" daktilo düzeltmesi (duraklatmaya duyarlı). */
  _runNameTypewriter(cueEl) {
    const nameEl = cueEl.querySelector('.nc-typed-name');
    const cursorEl = cueEl.querySelector('.nc-cursor');
    if (!nameEl) return;

    const oldName = nameEl.dataset.old || 'Azra';
    const newName = nameEl.dataset.new || 'Muhterem';

    // Zaman çizelgesi (ms): bekleme -> harf harf silme -> kısa es -> harf harf yazma
    const holdMs = 740;
    const deleteStepMs = 78;
    const pauseEmptyMs = 170;
    const typeStepMs = 82;

    const deleteEnd = holdMs + oldName.length * deleteStepMs;
    const typeStart = deleteEnd + pauseEmptyMs;
    const typeEnd = typeStart + newName.length * typeStepMs;
    const cursorFadeAt = typeEnd + 950;

    let elapsed = 0;
    let last = performance.now();
    let lastRendered = oldName;
    let settled = false;

    const tick = (now) => {
      if (!cueEl.isConnected) return;
      const dt = Math.min(80, Math.max(0, now - last));
      last = now;

      if (!this.isPaused()) {
        elapsed += dt;
        let nextText = oldName;

        if (elapsed < holdMs) {
          nextText = oldName;
        } else if (elapsed < deleteEnd) {
          const deleted = Math.min(oldName.length, Math.floor((elapsed - holdMs) / deleteStepMs) + 1);
          nextText = oldName.slice(0, oldName.length - deleted);
          cursorEl?.classList.add('is-typing');
        } else if (elapsed < typeStart) {
          nextText = '';
          cursorEl?.classList.remove('is-typing');
        } else if (elapsed < typeEnd) {
          const typed = Math.min(newName.length, Math.floor((elapsed - typeStart) / typeStepMs) + 1);
          nextText = newName.slice(0, typed);
          cursorEl?.classList.add('is-typing');
        } else {
          nextText = newName;
          if (!settled) {
            settled = true;
            cursorEl?.classList.remove('is-typing');
            nameEl.classList.add('is-corrected');
          }
          if (elapsed >= cursorFadeAt) {
            cursorEl?.classList.add('is-done');
            return;
          }
        }

        if (nextText !== lastRendered) {
          lastRendered = nextText;
          nameEl.textContent = nextText;
        }
      }

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }

  _unmount(cue) {
    this.activeCueIds.delete(cue.id);
    this.cueMeta.delete(cue.id);
    if (this.activeCueIds.size === 0) {
      this.stage.classList.remove('has-cue');
    }
    const el = this.cueElements.get(cue.id);
    if (!el) return;
    this.cueElements.delete(cue.id);

    for (const cls of [...el.classList]) {
      if (cls.startsWith('anim-')) el.classList.remove(cls);
    }

    const exitClass = `exit-${cue.exitAnimation || 'fade-up'}`;
    let removed = false;
    let fallbackTimer = null;

    const remove = () => {
      if (removed) return;
      removed = true;
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        this._exitTimers.delete(fallbackTimer);
      }
      el.remove();
    };

    el.addEventListener('animationend', (e) => {
      if (e.target === el) remove();
    });

    // Zorunlu senkron layout (offsetWidth) yerine sonraki boyama karesinde başlat
    requestAnimationFrame(() => {
      if (!removed && el.isConnected) {
        el.classList.add('is-exiting', exitClass);
      }
    });

    fallbackTimer = setTimeout(remove, 680);
    this._exitTimers.add(fallbackTimer);
  }
}
