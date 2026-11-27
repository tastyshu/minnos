/**
 * Ortak animasyon yardımcıları: duraklatmaya duyarlı sayaçlar ve kinetik tipografi.
 */

import { escapeHtml } from './dom.js';

/**
 * Expo-out eğrisiyle sayı sayar; isteğe bağlı duraklatma kontrolü destekler.
 */
export function animateNumber(
  el,
  target,
  durationMs,
  { from = 0, delayMs = 0, isPaused = () => false, onDone = null } = {}
) {
  let elapsed = -delayMs;
  let last = performance.now();
  const startVal = Number(from) || 0;
  el.textContent = String(Math.round(startVal));

  const step = (now) => {
    if (!el.isConnected) return;
    const dt = now - last;
    last = now;
    if (!isPaused()) elapsed += dt;

    const p = Math.max(0, Math.min(1, elapsed / durationMs));
    const eased = p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
    el.textContent = String(Math.round(startVal + (target - startVal) * eased));

    if (p < 1) {
      requestAnimationFrame(step);
    } else if (onDone) {
      onDone();
    }
  };

  requestAnimationFrame(step);
}

/** Wrapped tarzı kinetik tipografi: her kelime sırayla yükselir. */
export function kineticWords(text, { baseDelay = 0, step = 0.075 } = {}) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  return words
    .map(
      (word, i) =>
        `<span class="kw" style="--kd:${(baseDelay + i * step).toFixed(3)}s">${escapeHtml(word)}</span>`
    )
    .join(' ');
}

/** Harf harf zıplayan logo girişi. */
export function kineticLetters(text, { baseDelay = 0, step = 0.055 } = {}) {
  return Array.from(String(text ?? ''))
    .map((ch, i) =>
      ch === ' '
        ? ' '
        : `<span class="lc" style="--kd:${(baseDelay + i * step).toFixed(3)}s">${escapeHtml(ch)}</span>`
    )
    .join('');
}
