/**
 * Kahoot! ekran şablonları ve şekil metaverileri (sıfır emoji, saf SVG ikonlar).
 */

import { escapeHtml } from '../../utils/dom.js';
import { renderIcon } from '../../utils/icons.js';

const KAHOOT_SHAPES = [
  {
    colorClass: 'k-opt-red',
    label: 'Kırmızı Üçgen',
    svg: '<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,4 29,27 3,27" fill="currentColor"/></svg>',
  },
  {
    colorClass: 'k-opt-blue',
    label: 'Mavi Elmas',
    svg: '<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,3 29,16 16,29 3,16" fill="currentColor"/></svg>',
  },
  {
    colorClass: 'k-opt-yellow',
    label: 'Sarı Daire',
    svg: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" fill="currentColor"/></svg>',
  },
  {
    colorClass: 'k-opt-green',
    label: 'Yeşil Kare',
    svg: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="5" width="22" height="22" rx="2.5" fill="currentColor"/></svg>',
  },
];

export function renderBgShapes() {
  return `
    <div class="k-bg-shapes" aria-hidden="true">
      <span class="k-shape k-s1"></span>
      <span class="k-shape k-s2"></span>
      <span class="k-shape k-s3"></span>
      <span class="k-shape k-s4"></span>
    </div>
  `;
}

export function renderKahootLogo(sizeClass = '') {
  return `
    <div class="k-logo-brand ${sizeClass}" aria-label="Kahoot!">
      <svg class="k-logo-svg" viewBox="0 0 586.67 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g transform="matrix(1.3333333,0,0,-1.3333333,0,200)">
          <g transform="translate(104,31.4004)">
            <path fill="#FFFFFF" d="M 0,0 0.5,30.3 C -15.9,32.699 -16.2,10.699 -16.2,10.699 -14.6,-3.5 0,0 0,0 m -26.4,68.7 c 0,0 39.7,17.5 44.4,-14 L 17.4,-13 h -30.1 c 0,0 -13.2,-0.5 -17.3,14.1 0,0 -10.2,37.2 30,44.299 L 0.1,54.5 c 0,0 -7.6,8.1 -21.1,0 z M 336,98.8 320.2,-1.9 295,106.6 Z M 259.4,99 259.1,70.6 281.4,69.1 V 55.2 L 259.7,54 261.5,12 c 0,0 0.1,-3.301 6.9,-3.301 6.8,0 13.1,3.7 13.1,3.7 V -9 c 0.3,-6.5 -9,-9.301 -9,-9.301 C 242.7,-22.7 244.9,-3.2 244.9,-3.2 l -1,54.3 h -14 l -3.3,22.799 17.3,-0.599 v 32.099 z M 311.2,-9.601 h 13.4 l 5.1,-14.7 -12,-7.099 -12.2,8.4 z m -269,79 C 63.8,76.2 75.3,76.1 78.4,44.7 L 86.1,-9 H 65.7 L 64.4,22.1 62.5,44.2 C 62,59.7 47.9,55.8 43.6,53.899 L 44.7,-8.9 25.2,-8.2 22,113.399 41.8,118.6 Z M -21.5,82 -50,50.7 -31.1,-17.4 H -51.6 L -66.7,34.8 -81,21 l 0.2,-38.4 -23.2,0.799 V 93.1 L -80.8,99 V 52.3 l 39.2,37.4 z M 194,8.899 c 10.3,-1.2 19.1,8.201 18.5,20 C 211.9,40.8 207.1,48.2 197.4,48.399 187.7,48.6 181.8,37.5 182.9,24.6 183.8,14.8 189.9,9.399 194,8.899 m 2.3,55.301 c 18.8,-0.4 34.9,-16.1 36,-35.1 C 233.5,10 218.3,-7 198.4,-9 c -19.9,-2 -36,13.699 -36,35.1 0,21.4 15.2,38.4 33.9,38.1 M 136.2,26.6 c -0.8,-9.901 -7,-15.3 -11.1,-15.701 -10.3,-1.2 -19.1,8.101 -18.5,20 0.6,11.901 5.4,19.301 15.1,19.5 C 131.4,50.6 137.3,39.5 136.2,26.6 M 122.8,66.1 C 104.1,65.8 88,50 86.8,31 85.7,11.899 100.9,-5.101 120.7,-7.101 c 19.9,-2 36,13.8 36,35.101 0,21.399 -15.2,38.399 -33.9,38.1"/>
          </g>
        </g>
      </svg>
    </div>
  `;
}

export function renderIntroScreen({ index, total, question }) {
  return `
    <div class="kahoot-screen k-intro-screen">
      ${renderBgShapes()}
      <div class="k-intro-inner">
        ${renderKahootLogo('k-logo-intro')}
        <div class="k-pill-badge">SORU ${index + 1} / ${total}</div>
        <div class="k-intro-qcard">
          <h2>${escapeHtml(question.question)}</h2>
        </div>
        <div class="k-intro-loader-wrap">
          <div class="k-intro-loader-bar" id="kIntroBar"></div>
        </div>
        <div class="k-intro-hint">Hazır ol!</div>
      </div>
    </div>
  `;
}

export function renderQuestionScreen({ index, total, correctCount, question, initialSeconds }) {
  const imageBlock = question.image
    ? `<div class="k-media-box"><img src="${escapeHtml(question.image)}" alt="Soru görseli" onerror="this.parentElement.style.display='none'"/></div>`
    : '';

  const optionsHtml = question.options
    .slice(0, 4)
    .map((optText, i) => {
      const meta = KAHOOT_SHAPES[i];
      return `
        <button class="k-opt-btn ${meta.colorClass}" data-opt-index="${i}" type="button">
          <span class="k-opt-shape">${meta.svg}</span>
          <span class="k-opt-text">${escapeHtml(optText)}</span>
          <span class="k-opt-mark" aria-hidden="true"></span>
        </button>
      `;
    })
    .join('');

  return `
    <div class="kahoot-screen k-question-screen">
      ${renderBgShapes()}
      <div class="k-top-hud">
        <div class="k-qnum-pill">Soru ${index + 1} / ${total}</div>
        <div class="k-score-pill" id="kScorePill">${correctCount} / ${total} Doğru</div>
      </div>

      <div class="k-main-center">
        ${renderKahootLogo('k-logo-question')}

        <div class="k-question-banner">
          <h2>${escapeHtml(question.question)}</h2>
        </div>

        ${imageBlock}

        <div class="k-timer-row">
          <div class="k-timer-ring" id="kTimerRing">
            <span id="kTimerText">${initialSeconds}</span>
          </div>
          <div class="k-countdown-track">
            <div class="k-countdown-fill" id="kCountdownFill"></div>
          </div>
        </div>

        <div class="k-options-grid" id="kOptionsGrid">
          ${optionsHtml}
        </div>
      </div>
    </div>
  `;
}

export function renderFeedbackSheet({ isCorrect, isTimeout, isLast }) {
  const statusIcon = isCorrect
    ? renderIcon('check', { size: 20, strokeWidth: 3 })
    : isTimeout
    ? renderIcon('clock', { size: 19, strokeWidth: 2.4 })
    : renderIcon('x', { size: 20, strokeWidth: 3 });

  const nextBtnContent = isLast
    ? `<span>Podyumu Gör</span>`
    : `<span>Sonraki Soru</span>${renderIcon('arrowRight', { size: 17, strokeWidth: 2.5 })}`;

  return `
    <div class="k-fb-status">
      <span class="k-fb-icon">${statusIcon}</span>
      <div class="k-fb-title">${isCorrect ? 'Doğru' : isTimeout ? 'Süre Doldu' : 'Yanlış'}</div>
    </div>
    <button class="k-next-btn" type="button" id="kNextBtn">
      ${nextBtnContent}
    </button>
  `;
}
