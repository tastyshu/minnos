/**
 * Kahoot! Quiz Kontrolcüsü:
 * Giriş -> Soru & Geri Sayım -> Orijinal Reveal Sesiyle Geri Bildirim -> Podyum akışı.
 */

import { renderIcon } from '../../utils/icons.js';
import {
  renderIntroScreen,
  renderQuestionScreen,
  renderFeedbackSheet,
} from './templates.js';
import { PodiumView } from './podium-view.js';

export class KahootController {
  constructor(containerEl, mediaEngine, chapterConfig, callbacks = {}) {
    this.container = containerEl;
    this.media = mediaEngine;
    this.chapter = chapterConfig;
    this.onProgress = callbacks.onProgress || (() => {});
    this.onComplete = callbacks.onComplete || (() => {});

    this.questions = chapterConfig.questions || [];
    this.qIndex = 0;
    this.correctCount = 0;
    this.phase = 'idle'; // 'intro' | 'question' | 'feedback' | 'podium'
    this.isPaused = false;
    this.destroyed = false;

    this._rafId = null;
    this._phaseElapsed = 0;
    this._lastFrameTime = 0;
    this._phaseDuration = 0;
    this._revealStart = 0;
    this._answered = false;
    this._lastWholeSec = -1;
    this._podiumView = null;
  }

  start() {
    this.destroyed = false;
    this.qIndex = 0;
    this.correctCount = 0;
    this.isPaused = this.media.isPaused;
    this.container.classList.add('is-active');
    this._startQuestionIntro(0);
  }

  destroy() {
    this.destroyed = true;
    this._stopLoop();
    this._podiumView?.destroy();
    this._podiumView = null;
    this.container.classList.remove('is-active');
    this.container.innerHTML = '';
  }

  setPaused(paused) {
    this.isPaused = paused;
    if (!paused) {
      this._lastFrameTime = performance.now();
      this._podiumView?.onResume();
    }
  }

  getResults() {
    return {
      correctCount: this.correctCount,
      total: this.questions.length,
    };
  }

  _stopLoop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _updateStoryProgress(subRatio = 0) {
    const totalSteps = this.questions.length + 1;
    const progress = Math.min(1, (this.qIndex + subRatio) / totalSteps);
    this.onProgress(progress);
  }

  _startQuestionIntro(index) {
    if (this.destroyed) return;
    this._stopLoop();
    this.qIndex = index;
    this.phase = 'intro';
    this._answered = false;

    const q = this.questions[index];
    this._phaseDuration = q.introSeconds || 2.3;
    this._phaseElapsed = 0;
    this._lastFrameTime = performance.now();

    this.media.stopAudio(0.75);
    this._updateStoryProgress(0.15);

    this.container.innerHTML = renderIntroScreen({
      index,
      total: this.questions.length,
      question: q,
    });

    const barEl = this.container.querySelector('#kIntroBar');

    const tick = (now) => {
      if (this.destroyed || this.phase !== 'intro') return;
      const dt = Math.min(0.1, (now - this._lastFrameTime) / 1000);
      this._lastFrameTime = now;

      if (!this.isPaused) {
        this._phaseElapsed += dt;
        const ratio = Math.min(1, this._phaseElapsed / this._phaseDuration);
        if (barEl) barEl.style.transform = `scaleX(${ratio})`;
        if (this._phaseElapsed >= this._phaseDuration) {
          this._startQuestionActive(index);
          return;
        }
      }
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _startQuestionActive(index) {
    if (this.destroyed) return;
    this._stopLoop();
    this.phase = 'question';
    this._answered = false;

    const q = this.questions[index];
    const audioDur = q.audio ? this.media.getAudioDuration(q.audio) : 0;

    this._revealStart =
      typeof q.revealStart === 'number'
        ? q.revealStart
        : audioDur > 4.5
        ? Math.max(3, audioDur - 4.0)
        : 5.0;

    this._phaseDuration = this._revealStart;
    this._phaseElapsed = 0;
    // 5.18s -> 5, 10.12s -> 10: ilk karede asla 6 veya 11 görünmesin
    const displayMax = Math.max(1, Math.round(this._phaseDuration));
    this._lastWholeSec = displayMax;
    this._lastFrameTime = performance.now();

    this._updateStoryProgress(0.45);

    if (q.audio) {
      this.media.playAudio(q.audio, {
        offset: 0,
        loop: false,
        fadeIn: 0.08,
        fadeOutPrev: 0.18,
      });
    }

    this.container.innerHTML = renderQuestionScreen({
      index,
      total: this.questions.length,
      correctCount: this.correctCount,
      question: q,
      initialSeconds: displayMax,
    });

    this.container.querySelectorAll('.k-opt-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this._answered || this.isPaused) return;
        this._handleAnswer(Number(btn.dataset.optIndex), { answeredEarly: true });
      });
    });

    const timerTextEl = this.container.querySelector('#kTimerText');
    const timerRingEl = this.container.querySelector('#kTimerRing');
    const fillEl = this.container.querySelector('#kCountdownFill');

    const tick = (now) => {
      if (this.destroyed || this.phase !== 'question' || this._answered) return;
      const dt = Math.min(0.05, Math.max(0, (now - this._lastFrameTime) / 1000));
      this._lastFrameTime = now;

      if (!this.isPaused) {
        // Yüksek çözünürlüklü rAF saatiyle barı 60/120fps pürüzsüz kaydır (ses tamponu basamaklanmasın!)
        this._phaseElapsed += dt;

        // Ses gerçekten çok ayrılırsa sadece ileri yönde yumuşakça hizala (asla geri zıplatma)
        if (q.audio) {
          const audioTime = this.media.getAudioCurrentTime();
          if (audioTime > this._phaseElapsed + 0.12) {
            this._phaseElapsed += (audioTime - this._phaseElapsed) * 0.2;
          }
        }

        const remaining = Math.max(0, this._phaseDuration - this._phaseElapsed);
        const ratio = Math.max(0, Math.min(1, remaining / this._phaseDuration));

        if (fillEl) fillEl.style.transform = `scaleX(${ratio.toFixed(5)})`;

        const wholeSec = Math.min(displayMax, Math.ceil(ratio * displayMax));
        if (wholeSec !== this._lastWholeSec) {
          this._lastWholeSec = wholeSec;
          if (timerTextEl) timerTextEl.textContent = String(wholeSec);
          timerTextEl?.animate?.(
            [{ transform: 'scale(1.45)' }, { transform: 'scale(1)' }],
            { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
          );
          if (wholeSec <= 3 && wholeSec > 0) {
            timerRingEl?.classList.add('is-urgent');
          }
        }

        if (remaining <= 0) {
          this._handleAnswer(-1, { answeredEarly: false });
          return;
        }
      }

      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _handleAnswer(selectedIndex, { answeredEarly = true } = {}) {
    if (this._answered || this.destroyed) return;
    this._answered = true;
    this.phase = 'feedback';
    this._stopLoop();

    const q = this.questions[this.qIndex];
    const isTimeout = selectedIndex === -1;
    const isCorrect = !isTimeout && selectedIndex === q.correctIndex;

    if (answeredEarly && q.audio) {
      this.media.playAudio(q.audio, {
        offset: this._revealStart,
        loop: false,
        fadeIn: 0.03,
        fadeOutPrev: 0.06,
      });
    }

    const timerTextEl = this.container.querySelector('#kTimerText');
    const timerRingEl = this.container.querySelector('#kTimerRing');
    const fillEl = this.container.querySelector('#kCountdownFill');
    timerRingEl?.classList.remove('is-urgent');
    if (isTimeout) {
      if (timerTextEl) timerTextEl.textContent = '0';
      if (fillEl) fillEl.style.transform = 'scaleX(0)';
    }

    if (isCorrect) {
      this.correctCount += 1;
    }

    this._updateStoryProgress(0.85);

    this.container.querySelectorAll('.k-opt-btn').forEach((btn) => {
      btn.disabled = true;
      const idx = Number(btn.dataset.optIndex);
      const markEl = btn.querySelector('.k-opt-mark');
      if (idx === q.correctIndex) {
        btn.classList.add('is-correct');
        if (markEl) markEl.innerHTML = renderIcon('check', { size: 18, strokeWidth: 3 });
      } else if (idx === selectedIndex) {
        btn.classList.add('is-wrong');
        if (markEl) markEl.innerHTML = renderIcon('x', { size: 18, strokeWidth: 3 });
      } else {
        btn.classList.add('is-dimmed');
      }
    });

    const scorePill = this.container.querySelector('#kScorePill');
    if (scorePill) scorePill.textContent = `${this.correctCount} / ${this.questions.length} Doğru`;

    const screenEl = this.container.querySelector('.k-question-screen');
    const isLast = this.qIndex >= this.questions.length - 1;
    const banner = document.createElement('div');
    banner.className = `k-feedback-sheet ${isCorrect ? 'is-correct' : 'is-wrong'}`;
    banner.innerHTML = renderFeedbackSheet({
      isCorrect,
      isTimeout,
      isLast,
    });
    screenEl?.appendChild(banner);

    let nextClicked = false;
    banner.querySelector('#kNextBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (nextClicked || this.destroyed) return;
      nextClicked = true;
      if (isLast) this._showPodium();
      else this._startQuestionIntro(this.qIndex + 1);
    });
  }

  _showPodium() {
    if (this.destroyed) return;
    this._stopLoop();
    this.phase = 'podium';
    this.qIndex = this.questions.length;
    this._updateStoryProgress(0.95);

    this._podiumView = new PodiumView(
      this.container,
      this.media,
      this.chapter,
      this.getResults(),
      {
        isPaused: () => this.isPaused,
        onProgress: (ratio) => this.onProgress(ratio),
        onComplete: (results) => this.onComplete(results),
      }
    );
    this._podiumView.start();
  }
}
