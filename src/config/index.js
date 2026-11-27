/**
 * Merkezi yapılandırma birleştiricisi.
 * Tüm alt yapılandırmaları tek bir tutarlı `WRAPPED_CONFIG` nesnesinde toplar.
 */

import { SITE_META, LANDING_COPY, WRAPPED_STATS } from './site.js';
import { PRE_QUIZ_SLIDES, OUTRO_SLIDE } from './slides.js';
import { KAHOOT_CHAPTER } from './kahoot.js';
import { SHARE_CHAPTER } from './themes.js';

export const WRAPPED_CONFIG = {
  meta: SITE_META,
  landing: LANDING_COPY,
  stats: WRAPPED_STATS,
  chapters: [
    ...PRE_QUIZ_SLIDES,
    KAHOOT_CHAPTER,
    OUTRO_SLIDE,
    SHARE_CHAPTER,
  ],
};
