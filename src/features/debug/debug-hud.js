/**
 * Geliştirici Zamanlama Stüdyosu (Debug HUD):
 * ?debug=1, D tuşu veya üstteki marka rozetine 3 kez dokunarak açılır.
 * - Bölüm seçici (tek tıkla herhangi bir slayta geçiş)
 * - 0.5x / 1x / 1.5x hız kontrolü & oynat/duraklat
 * - Canlı video, ses, offset ve senkron sapması (drift) göstergesi
 * - Görsel cue zaman çizelgesi + tıklanabilir cue atlama çipleri
 * - ±0.1s / ±1s hassas sarma ve tek tıkla saniye işaretleme/kopyalama
 */

import { escapeHtml } from '../../utils/dom.js';
import { renderIcon } from '../../utils/icons.js';

const SPEED_STEPS = [0.5, 1, 1.5];

export class DebugHud {
  constructor({
    chapters,
    onSelectChapter,
    onPrevChapter,
    onNextChapter,
    onSeekTo,
    onSeekBy,
    onTogglePause,
    onChangeSpeed,
    onToggleOpen = () => {},
  }) {
    this.chapters = chapters || [];
    this.onSelectChapter = onSelectChapter;
    this.onPrevChapter = onPrevChapter;
    this.onNextChapter = onNextChapter;
    this.onSeekTo = onSeekTo;
    this.onSeekBy = onSeekBy;
    this.onTogglePause = onTogglePause;
    this.onChangeSpeed = onChangeSpeed;
    this.onToggleOpen = onToggleOpen;

    this.hud = document.getElementById('debugHud');
    this.brandTrigger = document.getElementById('storyBrandTrigger');

    this.isOpen = new URLSearchParams(window.location.search).get('debug') === '1';
    this._rendered = false;
    this._cssLoaded = false;
    this._currentChapter = null;
    this._currentChapterIndex = 0;
    this._currentDuration = 10;
    this._currentTime = 0;
    this._isPaused = false;
    this._isPauseLocked = false;
    this._speedIndex = 1; // 1x
    this._marks = [];
    this._copyFeedbackTimer = null;
    this._refs = {};
  }

  init() {
    if (this.isOpen) {
      this._ensureMounted();
      this.hud.classList.add('is-open');
    }

    // Marka yazısına 3 kez dokununca mobilde de açılır
    let tapCount = 0;
    let tapResetTimer = null;
    this.brandTrigger?.addEventListener('click', (e) => {
      e.stopPropagation();
      tapCount += 1;
      clearTimeout(tapResetTimer);
      tapResetTimer = setTimeout(() => {
        tapCount = 0;
      }, 500);
      if (tapCount >= 3) {
        tapCount = 0;
        this.toggle();
      }
    });
  }

  _ensureMounted() {
    if (!this._cssLoaded) {
      this._cssLoaded = true;
      if (!document.querySelector('link[href*="debug-hud.css"]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'src/styles/features/debug-hud.css';
        document.head.appendChild(link);
      }
    }
    if (this._rendered) return;
    this._rendered = true;
    this._renderShell();
    this.setPausedState(this._isPaused);
    this.setPauseLocked(this._isPauseLocked);
    if (this._currentChapter) {
      this._syncChapterUi();
      if (this._currentChapter.type === 'video') {
        this.setDuration(this._currentDuration);
      }
    }
  }

  _renderShell() {
    const optionsHtml = this.chapters
      .map(
        (ch, idx) =>
          `<option value="${idx}">${idx + 1}. ${escapeHtml(ch.label || ch.id)} (${escapeHtml(ch.id)})</option>`
      )
      .join('');

    this.hud.innerHTML = `
      <div class="dbg-header">
        <select class="dbg-select" id="dbgChapterSelect" aria-label="Bölüm seç">${optionsHtml}</select>
        <div class="dbg-header-actions">
          <button type="button" class="dbg-pill-btn" id="dbgSpeedBtn" title="Oynatma hızı">1x</button>
          <button type="button" class="dbg-icon-btn" id="dbgPauseBtn" aria-label="Duraklat / Devam Et">
            ${renderIcon('pause', { size: 13 })}
          </button>
          <button type="button" class="dbg-icon-btn" id="dbgClose" aria-label="Paneli kapat">
            ${renderIcon('x', { size: 13, strokeWidth: 2.6 })}
          </button>
        </div>
      </div>

      <div class="dbg-metrics-grid">
        <div class="dbg-metric-box">
          <span class="dbg-metric-k">VİDEO</span>
          <span class="dbg-metric-v" id="dbgVideoTime">00.00s / 00.00s</span>
        </div>
        <div class="dbg-metric-box">
          <span class="dbg-metric-k">SES / SENKRON</span>
          <span class="dbg-metric-v dbg-v-audio" id="dbgAudioTime">00.00s</span>
        </div>
      </div>

      <div class="dbg-cue-banner" id="dbgActiveCue">Aktif Cue: —</div>

      <div class="dbg-timeline-wrap" id="dbgTimelineWrap">
        <div class="dbg-cue-track" id="dbgCueTrack" aria-hidden="true"></div>
        <input type="range" id="dbgScrubber" min="0" max="100" step="0.02" value="0" aria-label="Video zaman çubuğu" />
      </div>

      <div class="dbg-cue-chips" id="dbgCueChips"></div>

      <div class="dbg-transport-row">
        <button type="button" id="dbgStepBackLg" title="1 saniye geri">-1s</button>
        <button type="button" id="dbgStepBackSm" title="0.1 saniye geri">-0.1s</button>
        <button type="button" id="dbgRestart" title="Bölümü başa sar">${renderIcon('restart', { size: 12, strokeWidth: 2.4 })} Başa</button>
        <button type="button" id="dbgStepFwdSm" title="0.1 saniye ileri">+0.1s</button>
        <button type="button" id="dbgStepFwdLg" title="1 saniye ileri">+1s</button>
      </div>

      <div class="dbg-footer-row">
        <button type="button" id="dbgPrev">${renderIcon('prev', { size: 12 })} Önceki</button>
        <button type="button" class="dbg-mark-btn" id="dbgMarkTime">
          ${renderIcon('bookmark', { size: 12, strokeWidth: 2.3 })}
          <span id="dbgMarkLabel">Saniyeyi Kopyala</span>
        </button>
        <button type="button" id="dbgNext">Sonraki ${renderIcon('next', { size: 12 })}</button>
      </div>

      <div class="dbg-marks-bar" id="dbgMarksBar"></div>
    `;

    this._refs = {
      select: this.hud.querySelector('#dbgChapterSelect'),
      speedBtn: this.hud.querySelector('#dbgSpeedBtn'),
      pauseBtn: this.hud.querySelector('#dbgPauseBtn'),
      closeBtn: this.hud.querySelector('#dbgClose'),
      videoTime: this.hud.querySelector('#dbgVideoTime'),
      audioTime: this.hud.querySelector('#dbgAudioTime'),
      activeCue: this.hud.querySelector('#dbgActiveCue'),
      timelineWrap: this.hud.querySelector('#dbgTimelineWrap'),
      cueTrack: this.hud.querySelector('#dbgCueTrack'),
      scrubber: this.hud.querySelector('#dbgScrubber'),
      cueChips: this.hud.querySelector('#dbgCueChips'),
      markLabel: this.hud.querySelector('#dbgMarkLabel'),
      marksBar: this.hud.querySelector('#dbgMarksBar'),
    };

    // Panel içindeki dokunuşlar arka plandaki story tap-zones'u tetiklemesin
    ['pointerdown', 'pointerup', 'click'].forEach((evt) => {
      this.hud.addEventListener(evt, (e) => e.stopPropagation());
    });

    this._refs.select?.addEventListener('change', (e) => {
      this.onSelectChapter(Number(e.target.value));
    });

    this._refs.speedBtn?.addEventListener('click', () => {
      this._speedIndex = (this._speedIndex + 1) % SPEED_STEPS.length;
      const rate = SPEED_STEPS[this._speedIndex];
      this._refs.speedBtn.textContent = `${rate}x`;
      this._refs.speedBtn.classList.toggle('is-accent', rate !== 1);
      this.onChangeSpeed(rate);
    });

    this._refs.pauseBtn?.addEventListener('click', () => this.onTogglePause());
    this._refs.closeBtn?.addEventListener('click', () => this.toggle(false));

    this.hud.querySelector('#dbgPrev')?.addEventListener('click', () => this.onPrevChapter());
    this.hud.querySelector('#dbgNext')?.addEventListener('click', () => this.onNextChapter());
    this.hud.querySelector('#dbgRestart')?.addEventListener('click', () => this.onSeekTo(0));
    this.hud.querySelector('#dbgStepBackLg')?.addEventListener('click', () => this.onSeekBy(-1.0));
    this.hud.querySelector('#dbgStepBackSm')?.addEventListener('click', () => this.onSeekBy(-0.1));
    this.hud.querySelector('#dbgStepFwdSm')?.addEventListener('click', () => this.onSeekBy(0.1));
    this.hud.querySelector('#dbgStepFwdLg')?.addEventListener('click', () => this.onSeekBy(1.0));

    this._refs.scrubber?.addEventListener('input', () => {
      this.onSeekTo(Number(this._refs.scrubber.value));
    });

    this.hud.querySelector('#dbgMarkTime')?.addEventListener('click', () => this._markAndCopyCurrentTime());
  }

  toggle(forceState = null) {
    this.isOpen = forceState !== null ? forceState : !this.isOpen;
    if (this.isOpen) {
      this._ensureMounted();
    }
    this.hud.classList.toggle('is-open', this.isOpen);
    this.onToggleOpen(this.isOpen);
  }

  setPausedState(isPaused) {
    this._isPaused = Boolean(isPaused);
    if (!this._refs.pauseBtn) return;
    this._refs.pauseBtn.innerHTML = this._isPaused
      ? renderIcon('play', { size: 13 })
      : renderIcon('pause', { size: 13 });
    this._refs.pauseBtn.classList.toggle('is-accent', this._isPaused);
  }

  setPauseLocked(locked) {
    this._isPauseLocked = Boolean(locked);
    if (!this._refs.pauseBtn) return;
    this._refs.pauseBtn.disabled = this._isPauseLocked;
    this._refs.pauseBtn.style.opacity = this._isPauseLocked ? '0.35' : '';
    this._refs.pauseBtn.style.pointerEvents = this._isPauseLocked ? 'none' : '';
  }

  setChapter(chapter, index) {
    this._currentChapter = chapter;
    this._currentChapterIndex = typeof index === 'number' ? index : 0;
    this._marks = [];
    if (!this._rendered) return;
    this._syncChapterUi();
  }

  _syncChapterUi() {
    const chapter = this._currentChapter;
    if (!chapter) return;
    this._renderMarks();

    if (this._refs.select) {
      this._refs.select.value = String(this._currentChapterIndex);
    }

    const isVideo = chapter.type === 'video';
    this._refs.timelineWrap?.classList.toggle('is-disabled', !isVideo);
    if (!isVideo) {
      this._refs.videoTime.textContent = chapter.type === 'kahoot' ? 'Kahoot Modu' : 'Paylaş Ekranı';
      this._refs.cueTrack.innerHTML = '';
      this._refs.cueChips.innerHTML = '';
      this._refs.activeCue.textContent =
        chapter.type === 'kahoot'
          ? 'İpucu: Ses saniyesi ile revealStart ve podiumTimings değerlerini kontrol edebilirsin.'
          : 'Paylaş ekranı aktif.';
    }
  }

  setDuration(duration) {
    this._currentDuration = Math.max(0.1, duration || 10);
    if (!this._rendered) return;
    if (this._refs.scrubber) {
      this._refs.scrubber.max = this._currentDuration.toFixed(2);
      this._refs.scrubber.value = '0';
    }
    this._renderCueTimeline();
  }

  _renderCueTimeline() {
    const ch = this._currentChapter;
    if (!ch || ch.type !== 'video') return;
    const cues = ch.cues || [];
    const dur = this._currentDuration;

    const palette = ['#ff4d94', '#38bdf8', '#ffd166', '#34d399', '#a78bfa'];

    this._refs.cueTrack.innerHTML = cues
      .map((cue, idx) => {
        const left = Math.max(0, Math.min(100, (cue.start / dur) * 100));
        const width = Math.max(1.5, Math.min(100 - left, ((cue.end - cue.start) / dur) * 100));
        const color = palette[idx % palette.length];
        return `<span class="dbg-cue-bar" data-cue-id="${escapeHtml(cue.id)}" style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%;background:${color};"></span>`;
      })
      .join('');

    this._refs.cueChips.innerHTML = cues
      .map((cue, idx) => {
        const color = palette[idx % palette.length];
        return `
          <button type="button" class="dbg-cue-chip" data-cue-id="${escapeHtml(cue.id)}" data-start="${cue.start}" style="--chip-c:${color};">
            <span class="dbg-chip-dot"></span>
            <span>${escapeHtml(cue.id)}</span>
            <span class="dbg-chip-range">${cue.start.toFixed(1)}–${cue.end.toFixed(1)}s</span>
          </button>
        `;
      })
      .join('');

    this._refs.cueChips.querySelectorAll('.dbg-cue-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const startSec = Number(chip.dataset.start);
        this.onSeekTo(startSec + 0.02);
      });
    });
  }

  updateMetrics({ videoTime, videoDuration, audioTime, audioOffset, activeCueIds }) {
    if (!this.isOpen) return;
    const ch = this._currentChapter;
    const isVideo = ch?.type === 'video';

    this._currentTime = isVideo ? videoTime : audioTime;

    if (isVideo) {
      this._refs.videoTime.textContent = `${videoTime.toFixed(2)}s / ${videoDuration.toFixed(2)}s`;
      const expectedAudio = videoTime + audioOffset;
      const drift = ch.audio ? Math.abs(expectedAudio - audioTime) : 0;
      const driftTag = ch.audio ? ` • Δ${drift.toFixed(2)}s` : '';
      this._refs.audioTime.textContent = ch.audio
        ? `${audioTime.toFixed(2)}s (+${audioOffset.toFixed(2)}s)${driftTag}`
        : 'Ses yok';
      this._refs.audioTime.classList.toggle('is-warn', drift > 0.18);

      if (document.activeElement !== this._refs.scrubber) {
        this._refs.scrubber.value = videoTime.toFixed(2);
      }

      // Aktif cue ve cue içi geçen saniye (bodyDelay ayarlamak için çok kullanışlı)
      const activeCues = (ch.cues || []).filter((c) => activeCueIds.includes(c.id));
      if (activeCues.length > 0) {
        const summary = activeCues
          .map((c) => {
            const inside = Math.max(0, videoTime - c.start).toFixed(2);
            return `${c.id} [${c.start.toFixed(2)}–${c.end.toFixed(2)}s] (+${inside}s)`;
          })
          .join(' | ');
        this._refs.activeCue.textContent = `Aktif Cue: ${summary}`;
      } else {
        this._refs.activeCue.textContent = 'Aktif Cue: Boş aralık';
      }

      this._refs.cueChips.querySelectorAll('.dbg-cue-chip').forEach((chip) => {
        chip.classList.toggle('is-active', activeCueIds.includes(chip.dataset.cueId));
      });
      this._refs.cueTrack.querySelectorAll('.dbg-cue-bar').forEach((bar) => {
        bar.classList.toggle('is-active', activeCueIds.includes(bar.dataset.cueId));
      });
    } else {
      this._refs.audioTime.textContent = `${audioTime.toFixed(2)}s`;
      this._refs.audioTime.classList.remove('is-warn');
    }
  }

  _markAndCopyCurrentTime() {
    const val = this._currentTime.toFixed(2);
    this._copyText(val);

    this._marks.push(val);
    if (this._marks.length > 6) this._marks.shift();
    this._renderMarks();

    if (this._refs.markLabel) {
      this._refs.markLabel.textContent = `Kopyalandı: ${val}s`;
      clearTimeout(this._copyFeedbackTimer);
      this._copyFeedbackTimer = setTimeout(() => {
        if (this._refs.markLabel) this._refs.markLabel.textContent = 'Saniyeyi Kopyala';
      }, 1500);
    }
  }

  _renderMarks() {
    if (!this._refs.marksBar) return;
    if (this._marks.length === 0) {
      this._refs.marksBar.innerHTML = '';
      this._refs.marksBar.classList.remove('has-marks');
      return;
    }

    this._refs.marksBar.classList.add('has-marks');
    this._refs.marksBar.innerHTML =
      `<span class="dbg-marks-lbl">İşaretler:</span>` +
      this._marks
        .map(
          (sec) =>
            `<button type="button" class="dbg-mark-chip" data-sec="${sec}" title="Kopyala & bu saniyeye git">${sec}s</button>`
        )
        .join('');

    this._refs.marksBar.querySelectorAll('.dbg-mark-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sec = btn.dataset.sec;
        this._copyText(sec);
        this.onSeekTo(Number(sec));
      });
    });
  }

  _copyText(text) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
  }
}
