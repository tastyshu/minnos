/**
 * Minnoş Wrapped 2026 — Uygulama Giriş Noktası
 */

import { WRAPPED_CONFIG } from './config/index.js';
import { WrappedApp } from './core/app.js';

window.addEventListener('DOMContentLoaded', () => {
  window.__minnosWrapped = new WrappedApp(WRAPPED_CONFIG);
});
