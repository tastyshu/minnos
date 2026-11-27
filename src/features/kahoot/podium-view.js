/**
 * Kahoot! Podyum Ekranı & Müzik Senkronlu Spot Işığı Koreografisi.
 * Basamaklar sahnede hazır durur; 3., 2., odak ve 1. sıra müzik vuruşlarıyla açıklanır.
 */

import { escapeHtml } from '../../utils/dom.js';
import { renderIcon } from '../../utils/icons.js';
import { renderBgShapes, renderKahootLogo } from './templates.js';

const CONFETTI_COLORS = ['#ff1b6b', '#ffd166', '#1db954', '#38bdf8', '#ffffff', '#f97316'];

function buildPodiumConfettiHtml(count = window.innerWidth <= 768 ? 26 : 40) {
  return Array.from({ length: count }, (_, i) => {
    // Ekranın geneline rastgele ama dengeli dağılım (tek tarafa yığılmaz, nizami sıra yapmaz)
    const bucket = (i / count) * 92;
    const jitter = (Math.random() - 0.5) * 14;
    const left = Math.max(2, Math.min(97, 4 + bucket + jitter)).toFixed(2);
    const delay = (Math.random() * 2.4).toFixed(2);
    const dur = (1.95 + Math.random() * 1.95).toFixed(2);
    const w = Math.round(7 + Math.random() * 5);
    const isCircle = Math.random() < 0.25;
    const h = isCircle ? w : Math.round(11 + Math.random() * 8);
    const radius = isCircle ? '50%' : `${Math.round(2 + Math.random() * 2)}px`;
    const driftX = Math.round((Math.random() - 0.5) * 96);
    const spin = Math.round((Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 420));
    const color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
    return `<span class="k-confetti-piece" style="left:${left}%;width:${w}px;height:${h}px;border-radius:${radius};--drift-x:${driftX}px;--spin-deg:${spin}deg;animation-delay:${delay}s;animation-duration:${dur}s;background:${color};"></span>`;
  }).join('');
}

export class PodiumView {
  constructor(containerEl, mediaEngine, chapterConfig, results, { isPaused, onProgress, onComplete }) {
    this.container = containerEl;
    this.media = mediaEngine;
    this.chapter = chapterConfig;
    this.results = results;
    this.isPaused = isPaused;
    this.onProgress = onProgress;
    this.onComplete = onComplete;

    this._rafId = null;
    this._destroyed = false;
    this._completed = false;
    this._lastFrameTime = 0;
  }

  start() {
    this._destroyed = false;
    const timings = {
      third: 4.0,
      second: 8.0,
      focus: 10.2,
      first: 14.0,
      button: 15.6,
      ...(this.chapter.podiumTimings || {}),
    };

    if (this.chapter.podiumAudio) {
      this.media.playAudio(this.chapter.podiumAudio, {
        offset: 0,
        loop: false,
        fadeIn: 0.4,
        fadeOutPrev: 0.4,
      });
    }

    const playerName = this.chapter.playerName || 'Azra, Muhterem';
    const { correctCount = 0, total = 0 } = this.results || {};
    const secondCorrect = Math.max(0, correctCount - 1);
    const thirdCorrect = Math.max(0, correctCount - 2);

    this.container.innerHTML = `
      <div class="kahoot-screen k-podium-screen" id="kPodiumScreen">
        ${renderBgShapes()}

        <div class="k-spotlights" id="kSpotlights" aria-hidden="true">
          <div class="k-beam k-beam-l"></div>
          <div class="k-beam k-beam-r"></div>
        </div>
        <div class="k-winner-vignette" id="kWinnerVignette" aria-hidden="true"></div>
        <div class="k-winner-rays" id="kWinnerRays" aria-hidden="true"></div>
        <div class="k-confetti-layer" id="kConfettiLayer" aria-hidden="true">${buildPodiumConfettiHtml()}</div>

        <div class="k-podium-header">
          ${renderKahootLogo('k-logo-podium')}
        </div>

        <div class="k-podium-stage">
          <div class="k-podium-col k-col-2" id="kCol2">
            <div class="k-podium-reveal-meta">
              <div class="k-podium-name">Mavi</div>
            </div>
            <div class="k-podium-block k-block-2">
              <span class="k-medal-badge k-medal-2">2</span>
              <span class="k-block-score k-podium-reveal-score">${secondCorrect}/${total}</span>
            </div>
          </div>

          <div class="k-podium-col k-col-1" id="kCol1">
            <div class="k-podium-reveal-meta">
              <div class="k-crown">${renderIcon('crown', { size: 30, strokeWidth: 2.2 })}</div>
              <div class="k-podium-name k-winner-name">${escapeHtml(playerName)}</div>
            </div>
            <div class="k-podium-block k-block-1">
              <span class="k-medal-badge k-medal-1">1</span>
              <span class="k-block-score k-podium-reveal-score">${correctCount}/${total}</span>
            </div>
          </div>

          <div class="k-podium-col k-col-3" id="kCol3">
            <div class="k-podium-reveal-meta">
              <div class="k-podium-name">İsmet</div>
            </div>
            <div class="k-podium-block k-block-3">
              <span class="k-medal-badge k-medal-3">3</span>
              <span class="k-block-score k-podium-reveal-score">${thirdCorrect}/${total}</span>
            </div>
          </div>
        </div>

        <div class="k-podium-footer" id="kPodiumFooter">
          <button class="k-podium-next-btn" type="button" id="kFinishBtn">
            <span>Devam Et</span>
            ${renderIcon('arrowRight', { size: 18, strokeWidth: 2.6 })}
          </button>
        </div>
      </div>
    `;

    const refs = {
      podiumScreen: this.container.querySelector('#kPodiumScreen'),
      col3: this.container.querySelector('#kCol3'),
      col2: this.container.querySelector('#kCol2'),
      col1: this.container.querySelector('#kCol1'),
      spotlightsEl: this.container.querySelector('#kSpotlights'),
      beamL: this.container.querySelector('.k-beam-l'),
      beamR: this.container.querySelector('.k-beam-r'),
      vignetteEl: this.container.querySelector('#kWinnerVignette'),
      raysEl: this.container.querySelector('#kWinnerRays'),
      confettiEl: this.container.querySelector('#kConfettiLayer'),
      footerEl: this.container.querySelector('#kPodiumFooter'),
      finishBtn: this.container.querySelector('#kFinishBtn'),
    };

    refs.finishBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this._completed || this._destroyed) return;
      this._completed = true;
      this.onProgress(1);
      this.onComplete(this.results);
    });

    this._runChoreography(refs, timings);
  }

  onResume() {
    this._lastFrameTime = performance.now();
  }

  destroy() {
    this._destroyed = true;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _runChoreography(refs, timings) {
    const shown = { third: false, second: false, focus: false, first: false, unfocus: false, button: false };
    const unfocusAt = (timings.first || 14.0) + 1.45;
    let fallbackElapsed = 0;
    let angleL = -24;
    let angleR = 24;
    let beamScale = 1;
    let beamOpacity = 0.72;
    this._lastFrameTime = performance.now();

    const tick = (now) => {
      if (this._destroyed) return;
      const dt = Math.min(0.1, (now - this._lastFrameTime) / 1000);
      this._lastFrameTime = now;

      if (!this.isPaused()) {
        const audioT = this.chapter.podiumAudio ? this.media.getAudioCurrentTime() : 0;
        fallbackElapsed += dt;
        // Müzik bittikten sonra da spotların nazikçe salınmaya devam etmesi için ilerleyen saati koru
        const t = audioT > 0 ? Math.max(audioT, fallbackElapsed > unfocusAt ? fallbackElapsed : audioT) : fallbackElapsed;

        let targetL, targetR, targetScale, targetOp, smoothSpeed;
        if (t < timings.focus) {
          targetL = -8 + Math.sin(t * 1.45) * 22;
          targetR = 8 - Math.sin(t * 1.32 + 0.8) * 22;
          targetScale = 1.0;
          targetOp = 0.72;
          smoothSpeed = 5.5;
        } else if (t < unfocusAt) {
          targetL = -18.5;
          targetR = 18.5;
          targetScale = 1.24;
          targetOp = 1.0;
          smoothSpeed = 1.55;
        } else {
          targetL = -30 + Math.sin(t * 0.7) * 5;
          targetR = 30 - Math.sin(t * 0.7 + 0.5) * 5;
          targetScale = 1.02;
          targetOp = 0.42;
          smoothSpeed = 1.1;
        }

        const k = 1 - Math.exp(-smoothSpeed * dt);
        angleL += (targetL - angleL) * k;
        angleR += (targetR - angleR) * k;
        beamScale += (targetScale - beamScale) * k;
        beamOpacity += (targetOp - beamOpacity) * k;

        if (refs.beamL) {
          refs.beamL.style.transform = `rotate(${angleL.toFixed(2)}deg) scaleX(${beamScale.toFixed(3)})`;
          refs.beamL.style.opacity = beamOpacity.toFixed(3);
        }
        if (refs.beamR) {
          refs.beamR.style.transform = `rotate(${angleR.toFixed(2)}deg) scaleX(${beamScale.toFixed(3)})`;
          refs.beamR.style.opacity = beamOpacity.toFixed(3);
        }

        if (!shown.third && t >= timings.third) {
          shown.third = true;
          refs.col3?.classList.add('is-revealed');
        }
        if (!shown.second && t >= timings.second) {
          shown.second = true;
          refs.col2?.classList.add('is-revealed');
        }
        if (!shown.focus && t >= timings.focus) {
          shown.focus = true;
          refs.spotlightsEl?.classList.add('is-focused-winner');
          refs.vignetteEl?.classList.add('is-active');
        }
        if (!shown.first && t >= timings.first) {
          shown.first = true;
          refs.col1?.classList.add('is-revealed');
          refs.podiumScreen?.classList.add('is-celebrating');
          refs.raysEl?.classList.add('is-active');
          refs.confettiEl?.classList.add('is-active');
          this.onProgress(0.99);
        }
        if (!shown.unfocus && t >= unfocusAt) {
          shown.unfocus = true;
          refs.spotlightsEl?.classList.remove('is-focused-winner');
          refs.vignetteEl?.classList.remove('is-active');
        }
        if (!shown.button && t >= timings.button) {
          shown.button = true;
          refs.footerEl?.classList.add('is-revealed');
        }
      }

      this._rafId = requestAnimationFrame(tick);
    };

    this._rafId = requestAnimationFrame(tick);
  }
}
