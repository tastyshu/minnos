/**
 * Zaman kodlu cue şablonları (saf HTML üreten fonksiyonlar).
 * Tüm görsel vurgular tutarlı minimal SVG ikonlarla çizilir (sıfır emoji).
 */

import { escapeHtml, interpolateTemplate } from '../../utils/dom.js';
import { renderIcon } from '../../utils/icons.js';
import {
  kineticWords,
  kineticLetters,
} from '../../utils/animation.js';

// Tüm slaytlarda üstteki başlık rahatça okunduktan hemen sonra alt yazının geldiği ideal ritim
const DEFAULT_BODY_DELAY = 2.05;

function resolveBodyDelay(cue) {
  return typeof cue.bodyDelay === 'number' ? cue.bodyDelay : DEFAULT_BODY_DELAY;
}

function renderDelayedBody(text, delaySec, bodyAnimClass, config) {
  if (!text) return '';
  return `<p class="cue-body cue-body-delayed ${bodyAnimClass}" style="--body-delay:${delaySec}s">${escapeHtml(
    interpolateTemplate(text, config)
  )}</p>`;
}

function renderLogoIntro(cue, { meta }) {
  const creator = meta.creatorName || '';
  return `
    <div class="cue-logo-stage">
      <div class="cue-logo-lockup">
        <div class="logo-pulse-ring" aria-hidden="true"></div>
        <div class="logo-pulse-ring ring-b" aria-hidden="true"></div>
        <span class="logo-sparkle sp-1" aria-hidden="true">✦</span>
        <span class="logo-sparkle sp-2" aria-hidden="true">✦</span>
        <span class="logo-sparkle sp-3" aria-hidden="true">✦</span>
        <span class="logo-sparkle sp-4" aria-hidden="true">•</span>
        ${cue.kicker ? `<div class="cue-kicker logo-kicker-anim">${escapeHtml(cue.kicker)}</div>` : ''}
        <div class="logo-word-main" aria-label="${escapeHtml(cue.title || 'MİNNOŞ')}">${kineticLetters(
          cue.title || 'MİNNOŞ',
          { baseDelay: 0.12 }
        )}</div>
        <div class="logo-word-accent">
          <span class="logo-accent-sheen" aria-hidden="true"></span>
          <span>${escapeHtml(cue.accent || 'WRAPPED')}</span>
        </div>
        <div class="logo-year-pill">${escapeHtml(cue.year || meta.year)}</div>
      </div>
      ${
        creator
          ? `<div class="logo-creator-credit">
               <span class="logo-creator-prefix">made by</span>
               <span class="logo-creator-name">
                 <span class="logo-creator-sheen" aria-hidden="true"></span>
                 <span>${escapeHtml(creator)}</span>
               </span>
             </div>`
          : ''
      }
    </div>
  `;
}

function renderNameCorrection(cue, config, bodyAnimClass) {
  const delay = resolveBodyDelay(cue);
  const oldName = cue.oldName || 'Azra';
  const newName = cue.newName || 'Muhterem';
  return `
    <div class="name-correction-wrap">
      <h2 class="cue-heading nc-type-line">
        <span>${escapeHtml(cue.greeting || 'Merhaba')}&nbsp;</span><span
          class="nc-typed-name"
          data-old="${escapeHtml(oldName)}"
          data-new="${escapeHtml(newName)}"
        >${escapeHtml(oldName)}</span><span class="nc-cursor" aria-hidden="true"></span>
      </h2>
    </div>
    ${renderDelayedBody(cue.body, delay, bodyAnimClass, config)}
  `;
}

/**
 * 0'dan saymayan, her basamağı ayrı 3D kinetik ivmeyle arka arkaya sahneye oturan
 * ve ardından parıltı halkasıyla vurgulanan Spotify Wrapped anıtsal sayı gösterimi.
 */
function renderHeroNumber(value) {
  const chars = String(Math.max(0, Math.round(Number(value) || 0))).split('');
  const digitsHtml = chars
    .map(
      (ch, idx) =>
        `<span class="hero-digit" style="--hd:${(0.14 + idx * 0.11).toFixed(2)}s">${escapeHtml(ch)}</span>`
    )
    .join('');

  return `
    <div class="counter-hero-wrap">
      <span class="counter-hero-ring" aria-hidden="true"></span>
      <div class="counter-hero-num" aria-label="${escapeHtml(String(value))}">${digitsHtml}</div>
    </div>
  `;
}

function renderCounter(cue, config, bodyAnimClass) {
  const delay = resolveBodyDelay(cue);
  const targetVal = Number(config.stats[cue.statKey] ?? 0);
  return `
    <div class="counter-prefix">${kineticWords(interpolateTemplate(cue.prefix, config))}</div>
    ${renderHeroNumber(targetVal)}
    <h2 class="cue-heading cue-heading-sub">
      ${kineticWords(interpolateTemplate(cue.suffix, config), { baseDelay: 0.72, step: 0.06 })}
    </h2>
    ${renderDelayedBody(cue.body, delay, bodyAnimClass, config)}
  `;
}

function renderStatsBreakdown(cue, config, bodyAnimClass) {
  const { stats } = config;
  const delay = resolveBodyDelay(cue);

  const cards = [
    { cls: 'bc-1', icon: 'photo', count: stats.photoCount, label: 'Fotoğraf' },
    { cls: 'bc-2', icon: 'video', count: stats.videoCount, label: 'Video' },
    { cls: 'bc-3', icon: 'mic', count: stats.audioCount, label: 'Ses Kaydı' },
  ];

  const cardsHtml = cards
    .map(
      (c) => `
      <div class="breakdown-card ${c.cls}">
        <span class="breakdown-accent" aria-hidden="true"></span>
        <span class="breakdown-sheen" aria-hidden="true"></span>
        <span class="breakdown-icon-wrap">${renderIcon(c.icon, { size: 22, strokeWidth: 2.2 })}</span>
        <span class="breakdown-num" data-target="${c.count}">${Math.round(c.count * 0.65)}</span>
        <span class="breakdown-lbl">${c.label}</span>
      </div>`
    )
    .join('');

  return `
    ${
      cue.heading
        ? `<h2 class="cue-heading cue-heading-sub">${kineticWords(interpolateTemplate(cue.heading, config), {
            step: 0.06,
          })}</h2>`
        : ''
    }
    <div class="breakdown-grid">${cardsHtml}</div>
    ${renderDelayedBody(cue.body, delay, bodyAnimClass, config)}
  `;
}

function renderPhotoReveal(cue, config, bodyAnimClass) {
  const { stats } = config;
  const poty = stats.photoOfTheYear;
  const delay = resolveBodyDelay(cue);

  // Yılın fotoğrafının altına üst üste gelecek 2 aday kare -> 3. fotoğraf Yılın Fotoğrafı olur
  const previewSources = Array.isArray(poty.stackImages) && poty.stackImages.length > 0
    ? poty.stackImages.slice(0, 2)
    : (stats.top5Types || []).slice(1, 3).map((item) => item.image).filter(Boolean);

  const stackCardsHtml = previewSources
    .map(
      (src, idx) => `
      <div class="photo-frame photo-stack-card stack-c${idx + 1}" aria-hidden="true">
        <div class="photo-inner">
          <img
            src="${escapeHtml(src)}"
            alt=""
            onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
          />
          <div class="photo-placeholder photo-placeholder-mini" style="display:none;">
            <span class="photo-placeholder-icon">${renderIcon('camera', { size: 28, strokeWidth: 1.8 })}</span>
          </div>
        </div>
      </div>`
    )
    .join('');

  return `
    <div class="photo-reveal-wrap">
      <h2 class="cue-heading cue-heading-photo">
        ${kineticWords(interpolateTemplate(cue.heading, config))}
      </h2>
      <div class="photo-stack-stage">
        ${stackCardsHtml}
        <div class="photo-frame photo-frame-winner">
          <div class="photo-inner">
            <img
              src="${escapeHtml(poty.image)}"
              alt="Yılın Minnoş fotoğrafı"
              onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
            />
            <div class="photo-placeholder" style="display:none;">
              <span class="photo-placeholder-icon">${renderIcon('camera', { size: 36, strokeWidth: 1.8 })}</span>
              <span class="photo-placeholder-txt">Yılın Minnoş Karesi</span>
              <span class="photo-placeholder-sub">${escapeHtml(poty.image)}</span>
            </div>
            <span class="photo-flash" aria-hidden="true"></span>
          </div>
          <div class="photo-frame-caption">
            <span>${escapeHtml(poty.badge || 'ÜZGÜN MİNNOŞ')}</span>
            <span class="photo-caption-heart" aria-hidden="true">😔</span>
          </div>
        </div>
      </div>
      <div class="photo-date-pill cue-body-delayed ${bodyAnimClass}" style="--body-delay:${delay}s">
        ${renderIcon('calendar', { size: 15, strokeWidth: 2.2 })}
        <span>${escapeHtml(poty.date)}</span>
      </div>
    </div>
  `;
}

function renderTop4(cue, { stats }) {
  const items = stats.top5Types.slice(0, 4);

  const rowsHtml = items
    .map((item, idx) => {
      const isFirst = idx === 0;
      const iconName = item.icon || 'sparkles';
      const mediaHtml = item.image
        ? `
          <img
            class="top5-thumb-img"
            src="${escapeHtml(item.image)}"
            alt="${escapeHtml(item.name)}"
            onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
          />
          <div class="top5-thumb-fallback" style="display:none;">
            ${renderIcon(iconName, { size: isFirst ? 32 : 28, strokeWidth: 2 })}
          </div>`
        : `
          <div class="top5-thumb-fallback">
            ${renderIcon(iconName, { size: isFirst ? 32 : 28, strokeWidth: 2 })}
          </div>`;

      return `
        <li class="top5-row ${isFirst ? 'is-first' : ''}" style="--row-i:${idx}">
          <span class="top5-rank-num">${item.rank}</span>
          <div class="top5-thumb">
            ${mediaHtml}
          </div>
          <div class="top5-info">
            <div class="top5-name">${escapeHtml(item.name)}</div>
          </div>
        </li>`;
    })
    .join('');

  const rawHeading = String(cue.heading || 'TOP 4').trim();
  const parts = rawHeading.split(/\s+/);
  const headingHtml =
    parts.length === 2
      ? `<span class="top4-word">${escapeHtml(parts[0])}</span><span class="top4-badge-num"><span class="top4-badge-sheen" aria-hidden="true"></span><span>${escapeHtml(parts[1])}</span></span>`
      : kineticWords(rawHeading, { baseDelay: 0.05 });

  return `
    <div class="top4-title-lockup">
      <h2 class="cue-heading cue-heading-top5 top4-title">
        ${headingHtml}
      </h2>
      <span class="top4-title-bar" aria-hidden="true"></span>
    </div>
    <ol class="top5-list">${rowsHtml}</ol>
  `;
}

function renderOutro(cue, config, bodyAnimClass) {
  const { meta } = config;
  const delay = resolveBodyDelay(cue);

  return `
    <div class="outro-wrap">
      <h2 class="cue-heading outro-heading">${kineticWords(interpolateTemplate(cue.heading, config), {
        baseDelay: 0.16,
        step: 0.12,
      })}</h2>
      <div class="outro-year-divider" aria-hidden="true">
        <span>${escapeHtml(meta.year)}</span>
      </div>
      <p class="cue-body outro-body cue-body-delayed ${bodyAnimClass}" style="--body-delay:${delay}s">${escapeHtml(
        interpolateTemplate(cue.body, config)
      )}</p>
    </div>
  `;
}

function renderTextCue(cue, config, bodyAnimClass) {
  const delay = resolveBodyDelay(cue);
  return `
    ${cue.badge ? `<div class="cue-kicker">${escapeHtml(cue.badge)}</div>` : ''}
    <h2 class="cue-heading">${kineticWords(interpolateTemplate(cue.heading, config), {
      baseDelay: cue.badge ? 0.18 : 0.05,
    })}</h2>
    ${renderDelayedBody(cue.body, delay, bodyAnimClass, config)}
  `;
}

/** Final siyah sahnesinde Paylaş ekranından hemen önce göz kırpan gerçek Minnoş SVG'si. */
export function renderOutroCatWinkHtml() {
  return `
    <div class="outro-cat-wink" aria-hidden="true">
      <svg class="outro-cat-svg" viewBox="0 0 120 112" width="124" height="116" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <clipPath id="outroMinnosClip">
            <path d="M60 27 C84 27 101 41 102 62 C103 82 86 96 60 96 C34 96 17 82 18 62 C19 41 36 27 60 27 Z" />
          </clipPath>
          <radialGradient id="outroMinnosWhite" cx="50%" cy="62%" r="58%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="72%" stop-color="#f3efe9" />
            <stop offset="100%" stop-color="#ddd6cc" />
          </radialGradient>
          <linearGradient id="outroMinnosGrey" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stop-color="#76787e" />
            <stop offset="65%" stop-color="#909298" />
            <stop offset="100%" stop-color="#a8a9ae" />
          </linearGradient>
          <radialGradient id="outroMinnosEye" cx="46%" cy="42%" r="56%">
            <stop offset="0%" stop-color="#e8d67a" />
            <stop offset="62%" stop-color="#bfa548" />
            <stop offset="100%" stop-color="#7d6b28" />
          </radialGradient>
        </defs>

        <!-- Göz kırpınca sağ üstten fırlayan minik pembe kalp -->
        <path
          class="outro-wink-heart"
          d="M98 28 C98 25 95.1 22.9 92.4 24.1 C90.8 24.8 90.2 26.4 90.2 26.4 C90.2 26.4 89.6 24.8 88 24.1 C85.3 22.9 82.4 25 82.4 28 C82.4 32.2 90.2 36.6 90.2 36.6 C90.2 36.6 98 32.2 98 28 Z"
          fill="#ff3d6e"
        />

        <g class="outro-cat-head">
          <!-- Sol kulak -->
          <g>
            <path d="M26 44 L21 17 C21 15 23.5 14 25.5 15.5 L45 29 Z" fill="#7c7e84" stroke="#66686e" stroke-width="1.5" stroke-linejoin="round" />
            <path d="M27 20 L38 28 L30 33 Z" fill="#d9b38c" opacity="0.68" />
            <path d="M27 37 L25.5 22 L38 30 Z" fill="#dfa5b0" opacity="0.82" />
          </g>

          <!-- Sağ kulak (göz kırpışla hafifçe kıpırdar) -->
          <g class="outro-cat-ear">
            <path d="M94 44 L99 17 C99 15 96.5 14 94.5 15.5 L75 29 Z" fill="#7c7e84" stroke="#66686e" stroke-width="1.5" stroke-linejoin="round" />
            <path d="M93 37 L94.5 22 L82 30 Z" fill="#dfa5b0" opacity="0.82" />
          </g>

          <!-- Tombul beyaz kafa tabanı -->
          <path d="M60 27 C84 27 101 41 102 62 C103 82 86 96 60 96 C34 96 17 82 18 62 C19 41 36 27 60 27 Z" fill="url(#outroMinnosWhite)" />

          <!-- Minnoş'un gri tekir şapkası & şeftali yaması -->
          <g clip-path="url(#outroMinnosClip)">
            <path d="M14 24 L61 24 L56 49 C52 58 46 61 36 63 C25 65 20 71 14 75 Z" fill="url(#outroMinnosGrey)" />
            <path d="M106 24 L64 24 L62 47 C64 56 71 61 82 63 C94 65 100 71 106 75 Z" fill="url(#outroMinnosGrey)" />
            <ellipse cx="37" cy="34" rx="11" ry="6.5" transform="rotate(-14 37 34)" fill="#d9b28a" opacity="0.58" />
            <path d="M46 31 Q49 39 51 46 M60 28 L59.5 41 M74 31 Q71 39 69 46" stroke="#52555c" stroke-width="2.1" stroke-linecap="round" opacity="0.62" />
            <path d="M21 53 Q28 54 34 56 M20 60 Q27 61 32 62" stroke="#52555c" stroke-width="1.8" stroke-linecap="round" opacity="0.5" />
            <path d="M99 53 Q92 54 86 56 M100 60 Q93 61 88 62" stroke="#52555c" stroke-width="1.8" stroke-linecap="round" opacity="0.5" />
            <ellipse cx="60" cy="96" rx="28" ry="8" fill="#cfc7bc" opacity="0.45" />
          </g>

          <!-- Tombul beyaz yanak yastıkları & allık -->
          <ellipse cx="48.5" cy="74.5" rx="14.5" ry="10.5" fill="#ffffff" opacity="0.92" />
          <ellipse cx="71.5" cy="74.5" rx="14.5" ry="10.5" fill="#ffffff" opacity="0.92" />
          <ellipse cx="34" cy="69" rx="5.5" ry="2.8" fill="#ff8fa8" opacity="0.26" />
          <ellipse cx="86" cy="69" rx="5.5" ry="2.8" fill="#ff8fa8" opacity="0.26" />

          <!-- Sol göz: parlak altın-zeytin açık kalır -->
          <g>
            <ellipse cx="43" cy="56.5" rx="9.2" ry="8.8" fill="#23201d" />
            <ellipse cx="43" cy="56.5" rx="7.9" ry="7.6" fill="url(#outroMinnosEye)" />
            <ellipse cx="43.4" cy="56.5" rx="3.9" ry="5.6" fill="#111113" />
            <circle cx="40.2" cy="53.6" r="2.2" fill="#ffffff" />
            <circle cx="45.6" cy="59.2" r="0.95" fill="#ffffff" opacity="0.82" />
          </g>

          <!-- Sağ göz: açık göz -> tatlı mutlu göz kırpma yayı -->
          <g class="outro-eye-open">
            <ellipse cx="77" cy="56.5" rx="9.2" ry="8.8" fill="#23201d" />
            <ellipse cx="77" cy="56.5" rx="7.9" ry="7.6" fill="url(#outroMinnosEye)" />
            <ellipse cx="76.6" cy="56.5" rx="3.9" ry="5.6" fill="#111113" />
            <circle cx="74.2" cy="53.6" r="2.2" fill="#ffffff" />
            <circle cx="79.6" cy="59.2" r="0.95" fill="#ffffff" opacity="0.82" />
          </g>
          <path
            class="outro-eye-wink"
            d="M68.2 58 Q77 50.2 85.8 58"
            stroke="#23201d"
            stroke-width="3.2"
            stroke-linecap="round"
            fill="none"
          />

          <!-- Pembe burun & ':3' gülümseme -->
          <path d="M56.2 66.2 C56.2 64.8 63.8 64.8 63.8 66.2 C63.8 68.1 61.3 70.6 60 70.6 C58.7 70.6 56.2 68.1 56.2 66.2 Z" fill="#e68a9c" />
          <ellipse cx="59.1" cy="66.4" rx="1.4" ry="0.7" fill="#ffd2dc" opacity="0.85" />
          <path d="M60 70.5 L60 73.2" stroke="#806d6d" stroke-width="1.4" stroke-linecap="round" />
          <path d="M52.5 74.2 Q56.3 77.6 60 73.4 Q63.7 77.6 67.5 74.2" stroke="#756363" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none" />

          <!-- Uzun beyaz bıyıklar -->
          <g stroke="#ffffff" stroke-width="1.35" stroke-linecap="round" opacity="0.78">
            <path d="M27 71 L8 67" />
            <path d="M26 75.5 L6 76" />
            <path d="M28 80 L10 84.5" />
            <path d="M93 71 L112 67" />
            <path d="M94 75.5 L114 76" />
            <path d="M92 80 L110 84.5" />
          </g>
        </g>
      </svg>
    </div>
  `;
}

export function renderCueHtml(cue, config) {
  const bodyAnimClass = `body-anim-${cue.bodyAnim || 'rise'}`;

  switch (cue.type) {
    case 'logo-intro':
      return renderLogoIntro(cue, config);
    case 'name-correction':
      return renderNameCorrection(cue, config, bodyAnimClass);
    case 'counter':
      return renderCounter(cue, config, bodyAnimClass);
    case 'stats-breakdown':
      return renderStatsBreakdown(cue, config, bodyAnimClass);
    case 'photo-reveal':
      return renderPhotoReveal(cue, config, bodyAnimClass);
    case 'top5':
      return renderTop4(cue, config);
    case 'outro':
      return renderOutro(cue, config, bodyAnimClass);
    default:
      return renderTextCue(cue, config, bodyAnimClass);
  }
}
