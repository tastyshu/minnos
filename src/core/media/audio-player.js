/**
 * Web Audio API + HTMLAudio yedekli ses oynatıcı.
 * - Eşit güçlü (equal-power sine/cosine) crossfade ile pürüzsüz müzik geçişleri
 * - Duraklatma/devamda tıkırtısız mikro fade ve hayalet ses temizliği
 * - Video drift senkronizasyonu ve oynatma hızı (playbackRate) desteği
 */

function createEqualPowerCurve(direction, steps = 64, startValue = null) {
  const curve = new Float32Array(steps);
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    if (direction === 'in') {
      curve[i] = Math.sin(t * Math.PI * 0.5);
    } else {
      const peak = startValue !== null ? startValue : 1;
      curve[i] = Math.cos(t * Math.PI * 0.5) * peak;
    }
  }
  return curve;
}

const FADE_IN_CURVE = createEqualPowerCurve('in');

// Sessizlikten soğuk açılışta insan kulağına doğrusal ve pürüzsüz duyulan yumuşak yükseliş eğrisi (t^2)
const SMOOTH_FADE_IN_CURVE = (() => {
  const steps = 64;
  const curve = new Float32Array(steps);
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    curve[i] = t * t;
  }
  return curve;
})();

export class AudioPlayer {
  constructor() {
    this.audioBuffers = new Map();   // url -> AudioBuffer
    this.audioRawBlobs = new Map();  // url -> ArrayBuffer
    this.fallbackAudios = new Map(); // url -> HTMLAudioElement
    this.audioDurations = new Map(); // url -> seconds

    this.audioCtx = null;
    this.masterGain = null;
    this.currentAudioUrl = null;
    this.currentSource = null;
    this.currentGain = null;
    this.currentFallbackAudio = null;

    this.audioStartCtxTime = 0;
    this.audioOffset = 0;
    this.audioLoop = false;
    this.audioFadeOutEnd = 0;
    this.playbackRate = 1;
    this.isPaused = false;
    this.isMuted = false;
    this.useWebAudio = true;

    this._onEndedCb = null;
    this._fadingNodes = new Set();     // Crossfade sırasında sönen kaynaklar
    this._tailCleanups = new Set();    // Sınır crossfade yankı kuyruğu temizleyicileri
    this._htmlFadeCancels = new WeakMap();
    this._htmlEndFadeTriggered = false;
  }

  registerRawBuffer(url, rawBuffer) {
    this.audioRawBlobs.set(url, rawBuffer);
  }

  registerFallbackAudio(url, audioEl, duration = 0) {
    this.fallbackAudios.set(url, audioEl);
    if (duration > 0) this.audioDurations.set(url, duration);
  }

  ensureContext() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!this.audioCtx && Ctx) {
      this.audioCtx = new Ctx();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 1;
      this.masterGain.connect(this.audioCtx.destination);
    }
    return this.audioCtx;
  }

  /** iOS Safari 'suspended' veya 'interrupted' durumundan güvenli ses uyanışı. */
  ensureRunning() {
    if (this.isPaused || !this.audioCtx) return;
    if (this.audioCtx.state !== 'running') {
      this.audioCtx.resume().catch(() => {});
    }
  }

  async decodeQueuedBuffersGently(onProgress = () => {}) {
    if (!this.useWebAudio || this.audioRawBlobs.size === 0) {
      onProgress(1);
      return;
    }
    if (!this.ensureContext()) {
      onProgress(1);
      return;
    }

    const entries = [...this.audioRawBlobs.entries()];
    const total = entries.length;
    let doneCount = 0;

    for (const [url, rawBuf] of entries) {
      if (this.audioBuffers.has(url)) {
        this.audioRawBlobs.delete(url);
        doneCount += 1;
        onProgress(doneCount / total);
        continue;
      }
      try {
        const decoded = await this.audioCtx.decodeAudioData(rawBuf.slice(0));
        this.audioBuffers.set(url, decoded);
        this.audioDurations.set(url, decoded.duration);
        this.audioRawBlobs.delete(url); // Ham MP3 kopyasını RAM'den serbest bırak
      } catch {}
      doneCount += 1;
      onProgress(doneCount / total);
      await new Promise((r) => requestAnimationFrame(r));
    }
  }

  async unlockOnUserGesture() {
    if (!this.useWebAudio) return;
    if (!this.ensureContext()) return;

    if (this.audioCtx.state !== 'running') {
      await this.audioCtx.resume().catch(() => {});
    }

    const decodeTasks = [];
    for (const [url, rawBuf] of [...this.audioRawBlobs.entries()]) {
      if (!this.audioBuffers.has(url)) {
        decodeTasks.push(
          this.audioCtx
            .decodeAudioData(rawBuf.slice(0))
            .then((decoded) => {
              this.audioBuffers.set(url, decoded);
              this.audioDurations.set(url, decoded.duration);
              this.audioRawBlobs.delete(url);
            })
            .catch(() => {})
        );
      } else {
        this.audioRawBlobs.delete(url);
      }
    }

    if (decodeTasks.length > 0) {
      await Promise.all(decodeTasks);
    }
  }

  getDuration(url) {
    if (this.audioBuffers.has(url)) return this.audioBuffers.get(url).duration;
    const fb = this.fallbackAudios.get(url);
    if (fb && Number.isFinite(fb.duration) && fb.duration > 0) return fb.duration;
    return this.audioDurations.get(url) || 0;
  }

  setPlaybackRate(rate) {
    const safeRate = Math.max(0.25, Math.min(2, Number(rate) || 1));
    if (this.playbackRate === safeRate) return;

    // Web Audio zaman sayacını bozmadan mevcut pozisyonu sabitle
    if (this.currentAudioUrl && this.audioCtx && !this.isPaused) {
      this.audioOffset = this.getCurrentTime();
      this.audioStartCtxTime = this.audioCtx.currentTime;
    }

    this.playbackRate = safeRate;
    if (this.currentSource) {
      try {
        this.currentSource.playbackRate.setValueAtTime(safeRate, this.audioCtx.currentTime);
      } catch {}
    }
    if (this.currentFallbackAudio) {
      this.currentFallbackAudio.playbackRate = safeRate;
    }
  }

  play(
    url,
    {
      offset = 0,
      loop = false,
      fadeIn = 0.42,
      fadeCurve = 'equal-power',
      fadeOutPrev = 0.48,
      fadeOutEnd = 0,
      onEnded = null,
    } = {}
  ) {
    // Hızlı slayt atlamalarında biriken eski crossfade kuyruklarını çabukça temizle
    for (const entry of [...this._fadingNodes]) {
      entry.quickFadeOut?.(0.12);
    }

    this.stop(fadeOutPrev);
    if (!url) return;

    this.currentAudioUrl = url;
    this.audioOffset = Math.max(0, offset);
    this.audioLoop = loop;
    this.audioFadeOutEnd = Math.max(0, Number(fadeOutEnd) || 0);
    this._onEndedCb = onEnded;
    this._htmlEndFadeTriggered = false;

    if (this.useWebAudio && this.audioCtx && this.audioBuffers.has(url)) {
      const buffer = this.audioBuffers.get(url);
      this.audioOffset = Math.min(this.audioOffset, Math.max(0, buffer.duration - 0.05));
      // Duraklatılmışken sadece ofseti kaydet; devam edilince temizce başlasın
      if (!this.isPaused) {
        this._startBufferSource(buffer, this.audioOffset, loop, fadeIn, this.audioFadeOutEnd, fadeCurve);
      }
      return;
    }

    let audio = this.fallbackAudios.get(url);
    if (!audio) {
      audio = new Audio(url);
      this.fallbackAudios.set(url, audio);
    }

    this._cancelHtmlFade(audio);
    this.currentFallbackAudio = audio;
    audio.loop = loop;
    audio.muted = this.isMuted;
    audio.playbackRate = this.playbackRate;
    audio.volume = fadeIn > 0.05 ? 0 : 1;
    try {
      audio.currentTime = this.audioOffset;
    } catch {}

    audio.ontimeupdate =
      !loop && this.audioFadeOutEnd > 0
        ? () => {
            if (this._htmlEndFadeTriggered || this.isPaused) return;
            const dur = audio.duration;
            if (Number.isFinite(dur) && dur > 0 && dur - audio.currentTime <= this.audioFadeOutEnd) {
              this._htmlEndFadeTriggered = true;
              const remMs = Math.max(120, ((dur - audio.currentTime) / this.playbackRate) * 1000);
              this._fadeHtmlAudio(audio, audio.volume, 0, remMs, false, 'out');
            }
          }
        : null;

    audio.onended = () => {
      if (!loop && this._onEndedCb) {
        const cb = this._onEndedCb;
        this._onEndedCb = null;
        cb();
      }
    };

    if (!this.isPaused) {
      audio.play().catch(() => {});
      if (fadeIn > 0.05) {
        this._fadeHtmlAudio(audio, 0, 1, fadeIn * 1000, false, 'in');
      }
    }
  }

  stop(fadeOut = 0.48) {
    this._onEndedCb = null;

    if (this.currentSource) {
      const src = this.currentSource;
      const gain = this.currentGain;
      this.currentSource = null;
      this.currentGain = null;
      this._fadeOutAndReleaseNode(src, gain, fadeOut);
    }

    if (this.currentFallbackAudio) {
      const fb = this.currentFallbackAudio;
      this.currentFallbackAudio = null;
      this._cancelHtmlFade(fb);
      try {
        fb.onended = null;
        fb.ontimeupdate = null;
        if (fadeOut > 0.06 && !fb.paused) {
          this._fadeHtmlAudio(fb, fb.volume, 0, fadeOut * 1000, true, 'out');
        } else {
          fb.pause();
        }
      } catch {}
    }

    this.currentAudioUrl = null;
  }

  getCurrentTime() {
    if (this.currentFallbackAudio) {
      return this.currentFallbackAudio.currentTime || 0;
    }
    if (!this.currentAudioUrl || !this.audioCtx) return 0;
    if (this.isPaused || !this.currentSource) return this.audioOffset;

    const elapsed = Math.max(0, this.audioCtx.currentTime - this.audioStartCtxTime) * this.playbackRate;
    const dur = this.getDuration(this.currentAudioUrl);
    const pos = this.audioOffset + elapsed;
    return this.audioLoop && dur > 0 ? pos % dur : Math.min(pos, dur || pos);
  }

  setPaused(paused) {
    if (this.isPaused === paused) return;

    if (paused) {
      // ÖNCE mevcut gerçek çalma saniyesini kaydet, SONRA isPaused = true yap!
      if (this.currentSource && this.audioCtx) {
        this.audioOffset = this.getCurrentTime();
      }
      this.isPaused = true;

      // Crossfade sırasında devam eden eski kuyrukları da hemen sessizce kes
      for (const entry of [...this._fadingNodes]) {
        entry.cleanup?.();
      }
      for (const stopTail of [...this._tailCleanups]) {
        stopTail();
      }

      if (this.currentSource && this.audioCtx) {
        const src = this.currentSource;
        const gain = this.currentGain;
        this.currentSource = null;
        this.currentGain = null;
        this._fadeOutAndReleaseNode(src, gain, 0.04);
      }
      if (this.currentFallbackAudio) {
        this._cancelHtmlFade(this.currentFallbackAudio);
        this.currentFallbackAudio.pause();
      }
    } else {
      this.isPaused = false;
      if (this.audioCtx && this.audioCtx.state !== 'running') {
        this.audioCtx.resume().catch(() => {});
      }

      if (
        this.currentAudioUrl &&
        this.useWebAudio &&
        this.audioCtx &&
        this.audioBuffers.has(this.currentAudioUrl)
      ) {
        const buf = this.audioBuffers.get(this.currentAudioUrl);
        if (this.audioOffset < buf.duration - 0.05) {
          this._startBufferSource(buf, this.audioOffset, this.audioLoop, 0.06, this.audioFadeOutEnd);
        }
      } else if (this.currentFallbackAudio) {
        this.currentFallbackAudio.volume = 1;
        this.currentFallbackAudio.playbackRate = this.playbackRate;
        this.currentFallbackAudio.play().catch(() => {});
      }
    }
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (this.masterGain && this.audioCtx) {
      const now = this.audioCtx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, now, 0.03);
    }
    if (this.currentFallbackAudio) {
      this.currentFallbackAudio.muted = muted;
    }
  }

  /**
   * Slayt bitimine yaklaşırken aktif müziği hafifçe yumuşatır ve istenirse sıcak
   * düşük-geçişli bir crossfade kuyruğu açarak yeni slaytın 0.00s vuruşuna kaymasız bağlar.
   */
  fadeOutCurrentInPlace(duration = 0.58, { targetGain = 0, attachTail = false } = {}) {
    if (this.isPaused) return;
    const ramp = Math.max(0.15, duration);
    const dest = Math.max(0, Math.min(1, targetGain));

    if (this.currentGain && this.audioCtx) {
      const now = this.audioCtx.currentTime;
      const currentVal = Math.max(0.001, Math.min(1, this.currentGain.gain.value));

      if (attachTail && this.currentSource) {
        this._spawnCrossfadeTail(this.currentSource, currentVal, ramp + 0.85);
      }

      this._cancelGainAutomation(this.currentGain, now, currentVal);
      if (dest === 0 && typeof this.currentGain.gain.setValueCurveAtTime === 'function') {
        const curve = createEqualPowerCurve('out', 48, currentVal);
        this._applyGainCurve(this.currentGain, curve, now + 0.004, ramp, 0);
      } else {
        try {
          this.currentGain.gain.linearRampToValueAtTime(dest, now + ramp);
        } catch {}
      }
      return;
    }

    if (this.currentFallbackAudio && !this.currentFallbackAudio.paused) {
      this._fadeHtmlAudio(this.currentFallbackAudio, this.currentFallbackAudio.volume, dest, ramp * 1000, false, 'out');
    }
  }

  /**
   * MP3 sonu tam slayt sınırında biten parçalarda son akoru gerçek bir DJ filtreli
   * feedback yankı kuyruğuna (0.85s) alıp yeni şarkının fade-in'i üzerinde eritir.
   * Kaynak MP3 bitse bile feedback döngüsü yumuşakça sönmeye devam eder (sıfır kesilme!).
   */
  _spawnCrossfadeTail(sourceNode, baseLevel, totalDuration) {
    if (!this.audioCtx || !this.masterGain || !sourceNode) return;
    try {
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const tailLen = Math.max(0.75, totalDuration);

      const inputGain = ctx.createGain();
      inputGain.gain.setValueAtTime(0.65 * baseLevel, now);

      const delay = ctx.createDelay(0.5);
      delay.delayTime.setValueAtTime(0.21, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2800, now);
      filter.frequency.exponentialRampToValueAtTime(620, now + tailLen);

      const feedback = ctx.createGain();
      feedback.gain.setValueAtTime(0.54, now);
      feedback.gain.linearRampToValueAtTime(0.08, now + tailLen);

      const outGain = ctx.createGain();
      outGain.gain.setValueAtTime(0.72 * baseLevel, now);
      outGain.gain.linearRampToValueAtTime(0, now + tailLen);

      // source -> inputGain -> delay -> filter -> (outGain -> masterGain) & (feedback -> delay)
      sourceNode.connect(inputGain);
      inputGain.connect(delay);
      delay.connect(filter);
      filter.connect(feedback);
      feedback.connect(delay);
      filter.connect(outGain);
      outGain.connect(this.masterGain);

      let cleaned = false;
      let timer = null;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        clearTimeout(timer);
        this._tailCleanups.delete(cleanup);
        try {
          sourceNode.disconnect(inputGain);
        } catch {}
        for (const node of [inputGain, delay, filter, feedback, outGain]) {
          try {
            node.disconnect();
          } catch {}
        }
      };

      this._tailCleanups.add(cleanup);
      timer = setTimeout(cleanup, Math.round((tailLen + 0.3) * 1000));
    } catch {}
  }

  _startBufferSource(buffer, offset, loop, fadeIn = 0.9, fadeOutEnd = 0, fadeCurve = 'equal-power') {
    if (!this.audioCtx) return;
    if (this.audioCtx.state !== 'running' && !this.isPaused) {
      this.audioCtx.resume().catch(() => {});
    }

    const source = this.audioCtx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = this.playbackRate;

    const gain = this.audioCtx.createGain();
    const now = this.audioCtx.currentTime;
    const ramp = Math.max(0.025, fadeIn);

    if (ramp >= 0.08 && typeof gain.gain.setValueCurveAtTime === 'function') {
      const curve = fadeCurve === 'smooth' ? SMOOTH_FADE_IN_CURVE : FADE_IN_CURVE;
      gain.gain.setValueAtTime(0, now);
      this._applyGainCurve(gain, curve, now + 0.002, ramp, 1.0);
    } else {
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(1.0, now + ramp);
    }

    // Doğal bitişte parça aniden kesilmesin: son N saniyeyi yumuşakça sıfıra indir
    if (!loop && fadeOutEnd > 0) {
      const remainingReal = Math.max(0, (buffer.duration - offset) / this.playbackRate);
      if (remainingReal > ramp + 0.15) {
        const tail = Math.min(fadeOutEnd, Math.max(0.25, remainingReal * 0.45));
        const fadeStart = Math.max(now + ramp + 0.03, now + remainingReal - tail);
        const fadeEnd = now + remainingReal;
        try {
          gain.gain.setValueAtTime(1.0, fadeStart);
          gain.gain.linearRampToValueAtTime(0.0, fadeEnd);
        } catch {}
      }
    }

    source.connect(gain);
    gain.connect(this.masterGain);

    this.currentSource = source;
    this.currentGain = gain;
    this.audioOffset = offset;
    this.audioStartCtxTime = now;

    source.onended = () => {
      try {
        source.disconnect();
        gain.disconnect();
      } catch {}
      if (this.currentSource === source && !this.isPaused && !loop && this._onEndedCb) {
        const cb = this._onEndedCb;
        this._onEndedCb = null;
        cb();
      }
    };

    source.start(now, offset);
  }

  _applyGainCurve(gainNode, curve, startTime, duration, fallbackEndValue) {
    try {
      gainNode.gain.setValueCurveAtTime(curve, startTime, duration);
    } catch {
      try {
        gainNode.gain.linearRampToValueAtTime(fallbackEndValue, startTime + duration);
      } catch {}
    }
  }

  _cancelGainAutomation(gainNode, now, fallbackVal) {
    if (typeof gainNode.gain.cancelAndHoldAtTime === 'function') {
      try {
        gainNode.gain.cancelAndHoldAtTime(now);
        return;
      } catch {}
    }
    try {
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setValueAtTime(fallbackVal, now);
    } catch {}
  }

  _fadeOutAndReleaseNode(src, gain, fadeOut) {
    if (!src) return;
    let cleaned = false;
    let fallbackTimer = null;

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      clearTimeout(fallbackTimer);
      this._fadingNodes.delete(entry);
      try {
        src.onended = null;
        src.stop();
      } catch {}
      try {
        src.disconnect();
        gain?.disconnect();
      } catch {}
    };

    const quickFadeOut = (quickRamp = 0.12) => {
      if (cleaned) return;
      try {
        if (gain && this.audioCtx) {
          const now = this.audioCtx.currentTime;
          const cur = Math.max(0, Math.min(1, gain.gain.value));
          this._cancelGainAutomation(gain, now, cur);
          gain.gain.linearRampToValueAtTime(0, now + quickRamp);
          clearTimeout(fallbackTimer);
          fallbackTimer = setTimeout(cleanup, Math.round((quickRamp + 0.06) * 1000));
          return;
        }
      } catch {}
      cleanup();
    };

    const entry = { src, gain, cleanup, quickFadeOut };
    this._fadingNodes.add(entry);

    try {
      if (gain && this.audioCtx) {
        const now = this.audioCtx.currentTime;
        const ramp = Math.max(0.02, fadeOut);
        const currentVal = Math.max(0, Math.min(1, gain.gain.value));

        this._cancelGainAutomation(gain, now, currentVal);

        if (ramp >= 0.08 && typeof gain.gain.setValueCurveAtTime === 'function') {
          const curve = createEqualPowerCurve('out', 48, currentVal);
          this._applyGainCurve(gain, curve, now + 0.004, ramp, 0);
        } else {
          gain.gain.linearRampToValueAtTime(0, now + ramp);
        }

        src.onended = cleanup;
        src.stop(now + ramp + 0.03);
        fallbackTimer = setTimeout(cleanup, Math.round((ramp + 0.25) * 1000));
      } else {
        cleanup();
      }
    } catch {
      cleanup();
    }
  }

  _cancelHtmlFade(audioEl) {
    const rafId = this._htmlFadeCancels.get(audioEl);
    if (rafId) {
      cancelAnimationFrame(rafId);
      this._htmlFadeCancels.delete(audioEl);
    }
  }

  _fadeHtmlAudio(audioEl, fromVol, toVol, durationMs, stopOnDone = false, curveType = 'in') {
    this._cancelHtmlFade(audioEl);
    const start = performance.now();

    const step = (now) => {
      const p = Math.min(1, (now - start) / Math.max(16, durationMs));
      const eased =
        curveType === 'in'
          ? Math.sin(p * Math.PI * 0.5)
          : 1 - Math.cos(p * Math.PI * 0.5);
      try {
        audioEl.volume = Math.max(0, Math.min(1, fromVol + (toVol - fromVol) * eased));
      } catch {}

      if (p < 1) {
        const id = requestAnimationFrame(step);
        this._htmlFadeCancels.set(audioEl, id);
      } else {
        this._htmlFadeCancels.delete(audioEl);
        if (stopOnDone) {
          try {
            audioEl.pause();
          } catch {}
        }
      }
    };

    const id = requestAnimationFrame(step);
    this._htmlFadeCancels.set(audioEl, id);
  }
}
