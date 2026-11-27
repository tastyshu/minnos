/**
 * Tekil Sürekli Akışlı Medya Motoru (Single-Video Continuous Timeline Engine):
 * - Tüm hikaye boyunca ekranda yalnızca TEK bir donanım hızlandırmalı <video> bulunur.
 *   (Eski telefonlarda bile minimum GPU/VRAM yükü + sıfır çözücü çatışması.)
 * - Slayt 1–5 aynı kesintisiz `story-main.mp4` dosyasından oynadığı için otomatik geçişlerde
 *   video asla durmaz, kesilmez veya yeniden yüklenmez (0ms seamless geçiş!).
 * - Kahoot sırasında Slayt 6 arka planda sessizce hazır bekletilir -> `HEDİYENİ AL` anlık başlar.
 * - Master-audio video senkronizasyonu: ses asla geri sarılıp tekrar etmez;
 *   video yumuşak hız ayarıyla (0.96x / 1.04x) aktif bölüm sesine kilitlenir.
 */

import {
  collectMediaAssets,
  preloadFonts,
  preloadVideoBlob,
  createSharedVideoElement,
  preloadAudioAsset,
  preloadImageAsset,
} from './preloader.js';
import { AudioPlayer } from './audio-player.js';

export class MediaEngine {
  constructor(config) {
    this.config = config;
    this.audio = new AudioPlayer();

    this.videoEl = null;             // Tekil donanımsal HTMLVideoElement
    this.loadedVideoUrl = null;      // Şu an <video> içine yüklü olan mantıksal URL
    this.videoReady = false;
    this.activeVideoUrl = null;
    this._loadingPromise = null;
    this._loadingUrl = null;

    this.videoSources = new Map();   // logical url -> blobUrl || url
    this.videoBlobs = new Map();     // logical url -> objectURL
    this.videoDurations = new Map(); // logical url -> seconds

    this.isPaused = false;
    this.isMuted = false;
    this.playbackRate = 1;
  }

  get currentAudioUrl() {
    return this.audio.currentAudioUrl;
  }

  async preloadAll(videoStageEl, onProgress = () => {}) {
    const { videos, audios, images } = collectMediaAssets(this.config);

    // Gerçekçi ağırlıklı ilerleme (büyük ana video ilerlemenin çoğunu temsil eder, %94'te donmaz)
    const weights = new Map();
    videos.forEach((url, idx) => weights.set(`v:${url}`, idx === 0 ? 52 : 12));
    audios.forEach((url) => weights.set(`a:${url}`, 2.4));
    images.forEach((url) => weights.set(`i:${url}`, 0.7));
    weights.set('init:video', 4);
    weights.set('init:decode', 6);
    weights.set('init:fonts', 2);

    let totalWeight = 0;
    for (const w of weights.values()) totalWeight += w;
    const itemProgress = new Map();

    const updateProgress = (key, ratio) => {
      itemProgress.set(key, Math.min(1, Math.max(0, ratio)));
      let weightedSum = 0;
      for (const [k, v] of itemProgress.entries()) {
        weightedSum += v * (weights.get(k) || 1);
      }
      onProgress(totalWeight > 0 ? Math.min(0.995, weightedSum / totalWeight) : 1);
    };

    const isFileProtocol = window.location.protocol === 'file:';
    if (isFileProtocol) {
      this.audio.useWebAudio = false;
    }

    // Tekil donanım çözücülü <video> öğesi
    if (!this.videoEl) {
      this.videoEl = createSharedVideoElement(videoStageEl);
    }

    const fontTask = preloadFonts(1500).then(() => updateProgress('init:fonts', 1));

    const videoTasks = videos.map(async (url) => {
      const result = await preloadVideoBlob(url, {
        isFileProtocol,
        onProgress: (r) => updateProgress(`v:${url}`, r),
      });
      this.videoSources.set(url, result.srcUrl);
      if (result.blobUrl) this.videoBlobs.set(url, result.blobUrl);
    });

    const audioTasks = audios.map(async (url) => {
      const result = await preloadAudioAsset(url, {
        isFileProtocol,
        onProgress: (r) => updateProgress(`a:${url}`, r),
      });
      if (result.mode === 'webaudio' && result.rawBuffer) {
        this.audio.registerRawBuffer(url, result.rawBuffer);
      } else {
        this.audio.useWebAudio = false;
        if (result.fallbackAudio) {
          this.audio.registerFallbackAudio(url, result.fallbackAudio, result.duration);
        }
      }
    });

    const imageTasks = images.map(async (url) => {
      await preloadImageAsset(url);
      updateProgress(`i:${url}`, 1);
    });

    await Promise.all([...videoTasks, ...audioTasks, ...imageTasks, fontTask]);

    // Ana sürekli videoyu (story-main.mp4) hemen 0.00s'de hazırla -> BAŞLA 0ms gecikmeyle başlar
    if (videos[0]) {
      await this._loadVideo(videos[0]);
      this.activeVideoUrl = videos[0];
    }
    updateProgress('init:video', 1);

    await this.audio.decodeQueuedBuffersGently((r) => updateProgress('init:decode', r));
    onProgress(1);
  }

  _loadVideo(url, { allowBlobFallback = true } = {}) {
    const video = this.videoEl;
    if (!video || !url) return Promise.resolve();
    if (this.loadedVideoUrl === url && this.videoReady) {
      return Promise.resolve();
    }
    // Aynı video zaten yükleniyorsa tekrar load() tetikleyip iptal etme
    if (this._loadingUrl === url && this._loadingPromise) {
      return this._loadingPromise;
    }

    const src = this.videoSources.get(url) || url;
    const isBlobSrc = src.startsWith('blob:');
    this.loadedVideoUrl = url;
    this.videoReady = false;
    this._loadingUrl = url;
    video.onended = null;
    video.pause();
    video.src = src;

    const loadPromise = new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        video.removeEventListener('loadeddata', onLoaded);
        video.removeEventListener('error', onError);
        if (this._loadingPromise === loadPromise) {
          this._loadingPromise = null;
          this._loadingUrl = null;
        }
        resolve();
      };

      const onLoaded = () => {
        if (this.loadedVideoUrl === url) {
          this.videoReady = true;
          if (Number.isFinite(video.duration) && video.duration > 0) {
            this.videoDurations.set(url, video.duration);
          }
        }
        finish();
      };

      const onError = () => {
        // Eski iOS Safari / WebView blob: MP4 kaynağını reddederse doğrudan URL'ye düş!
        if (allowBlobFallback && isBlobSrc && this.loadedVideoUrl === url) {
          console.warn(`[MediaEngine] Blob video oynatılamadı (${url}), doğrudan URL'ye geçiliyor.`);
          this.videoSources.set(url, url);
          const oldBlob = this.videoBlobs.get(url);
          if (oldBlob) {
            try {
              URL.revokeObjectURL(oldBlob);
            } catch {}
            this.videoBlobs.delete(url);
          }
          finish();
          this._loadVideo(url, { allowBlobFallback: false });
          return;
        }
        if (this.loadedVideoUrl === url) {
          this.videoReady = true;
        }
        finish();
      };

      const timer = setTimeout(() => {
        if (this.loadedVideoUrl === url) {
          this.videoReady = true;
          if (Number.isFinite(video.duration) && video.duration > 0) {
            this.videoDurations.set(url, video.duration);
          }
        }
        finish();
      }, 3000);

      video.addEventListener('loadeddata', onLoaded, { once: true });
      video.addEventListener('error', onError, { once: true });
      video.load();
    });

    this._loadingPromise = loadPromise;
    return loadPromise;
  }

  /** Kahoot gibi video-dışı ekranlarda sonraki videoyu (Slayt 6) gizlice önceden hazırlar. */
  stageVideo(url) {
    if (!url || !this.videoEl) return;
    if (this.loadedVideoUrl === url && (this.videoReady || this._loadingUrl === url)) return;
    this.activeVideoUrl = null;
    this.videoEl.classList.remove('is-active');
    this._loadVideo(url);
  }

  /**
   * iOS Safari ve Android Chrome güvenli medya kilit açıcı:
   * Hem Web Audio resume() hem de video.play() çağrısı ilk `await` öncesinde
   * eşzamanlı olarak kullanıcı dokunuşu içinde tetiklenir!
   */
  async unlockOnUserGesture() {
    const audioUnlock = this.audio.unlockOnUserGesture();

    let videoUnlock = Promise.resolve();
    const video = this.videoEl;
    if (video && video.src) {
      video.muted = true;
      const p = video.play();
      if (p && typeof p.then === 'function') {
        videoUnlock = Promise.race([
          p
            .then(() => {
              video.pause();
              video.currentTime = 0;
            })
            .catch(() => {}),
          new Promise((r) => setTimeout(r, 600)),
        ]);
      }
    }

    await Promise.all([audioUnlock, videoUnlock]);
  }

  ensureAudioRunning() {
    this.audio.ensureRunning();
  }

  getVideo(url) {
    if (!this.videoEl) return null;
    return !url || this.activeVideoUrl === url ? this.videoEl : null;
  }

  isVideoReady(url) {
    return Boolean(this.activeVideoUrl === url && this.loadedVideoUrl === url && this.videoReady);
  }

  getVideoDuration(url, fallback = 10) {
    if (
      this.videoEl &&
      this.loadedVideoUrl === url &&
      Number.isFinite(this.videoEl.duration) &&
      this.videoEl.duration > 0
    ) {
      this.videoDurations.set(url, this.videoEl.duration);
      return this.videoEl.duration;
    }
    return this.videoDurations.get(url) || fallback;
  }

  /** Bir video bölümünün gerçek yerel süresini (dilim veya tam video) döndürür. */
  getChapterDuration(chapter) {
    const start = Number(chapter.videoStart) || 0;
    if (typeof chapter.videoEnd === 'number' && chapter.videoEnd > start) {
      return chapter.videoEnd - start;
    }
    const fullDur = this.getVideoDuration(chapter.video, chapter.fallbackDuration || 10);
    return Math.max(0.1, fullDur - start);
  }

  getAudioDuration(url) {
    return this.audio.getDuration(url);
  }

  computeAudioOffset(chapter) {
    if (!chapter.audio) return 0;
    if (typeof chapter.audioOffsetSeconds === 'number') {
      return Math.max(0, chapter.audioOffsetSeconds);
    }
    if (chapter.audioSyncMode === 'align-end') {
      const sliceDur = this.getChapterDuration(chapter);
      const aDur = this.getAudioDuration(chapter.audio);
      if (aDur > sliceDur) {
        // Sınır sonrası pürüzsüz gerçek crossfade için 0.85s doğal kuyruk payı bırak
        return Math.max(0, aDur - sliceDur - 0.85);
      }
    }
    return 0;
  }

  /**
   * Video bölümünü etkinleştirir:
   * - `seamless: true` ve aynı ana video zaten oynuyorsa <video> öğesine HİÇ dokunmaz (0ms geçiş!).
   * - Manuel atlamada aynı videodaki hedef IDR keyframe'e anında sarar.
   * - Farklı bir videoya geçiliyorsa RAM Blob'dan yükleyip anında oynatır.
   */
  activateVideo(url, { startTime = 0, seamless = false } = {}) {
    const video = this.videoEl;
    if (!video || !url) return null;

    const alreadyLoaded = this.loadedVideoUrl === url && this.videoReady;
    const isSameRunningVideo = alreadyLoaded && this.activeVideoUrl === url;

    this.activeVideoUrl = url;
    video.onended = null;
    video.playbackRate = this.playbackRate;

    if (seamless && isSameRunningVideo) {
      video.classList.add('is-active');
      if (!this.isPaused && video.paused) {
        video.play().catch(() => {});
      }
      return video;
    }

    const startPlayback = () => {
      if (this.activeVideoUrl !== url) return;
      if (Math.abs(video.currentTime - startTime) > 0.04) {
        try {
          video.currentTime = startTime;
        } catch {}
      }
      video.classList.add('is-active');
      if (!this.isPaused) {
        video.play().catch(() => {});
      }
    };

    if (alreadyLoaded) {
      startPlayback();
    } else {
      this._loadVideo(url).then(startPlayback);
    }

    return video;
  }

  hideAllVideos() {
    if (!this.videoEl) return;
    this.activeVideoUrl = null;
    this.videoEl.onended = null;
    this.videoEl.classList.remove('is-active');
    if (!this.videoEl.paused) this.videoEl.pause();
  }

  /**
   * Master-Audio Video Senkronizasyonu (dilim ve histerezis destekli):
   * Müziği asla geri sarıp tekrar ettirmeden, video bölüm içi zamandan saparsa
   * videonun oynatma hızını (0.96x / 1.04x) yumuşakça ayarlayarak sese kilitler.
   */
  syncVideoToAudio(video, videoStart, audioStartOffset, sliceDuration) {
    if (this.isPaused || !video || !this.currentAudioUrl) return;
    if (video.seeking || video.paused || video.readyState < 3) return;

    const localVideoTime = video.currentTime - videoStart;
    if (localVideoTime < 0.35 || localVideoTime > sliceDuration - 0.25) {
      if (video.playbackRate !== this.playbackRate) video.playbackRate = this.playbackRate;
      return;
    }

    const audioTime = this.getAudioCurrentTime();
    const audioDur = this.getAudioDuration(this.currentAudioUrl);
    if (audioTime <= 0.1 || (audioDur > 0 && audioTime >= audioDur - 0.15)) {
      if (video.playbackRate !== this.playbackRate) video.playbackRate = this.playbackRate;
      return;
    }

    const expectedLocal = Math.max(0, audioTime - audioStartOffset);
    const drift = expectedLocal - localVideoTime; // >0 => video geride, <0 => video ileride

    if (Math.abs(drift) > 0.85) {
      // Aşırı telefon donması sonrası tek seferde videoyu sese hizala (ses asla kesilmez!)
      if (expectedLocal < sliceDuration - 0.25) {
        try {
          video.currentTime = videoStart + expectedLocal;
        } catch {}
      }
      video.playbackRate = this.playbackRate;
    } else if (drift > 0.12) {
      video.playbackRate = Math.min(2, this.playbackRate * 1.04);
    } else if (drift < -0.12) {
      video.playbackRate = Math.max(0.25, this.playbackRate * 0.96);
    } else if (Math.abs(drift) < 0.05 && video.playbackRate !== this.playbackRate) {
      video.playbackRate = this.playbackRate;
    }
  }

  setPlaybackRate(rate) {
    const safeRate = Math.max(0.25, Math.min(2, Number(rate) || 1));
    this.playbackRate = safeRate;
    if (this.videoEl) {
      this.videoEl.playbackRate = safeRate;
    }
    this.audio.setPlaybackRate(safeRate);
  }

  playAudio(url, options) {
    this.audio.play(url, options);
  }

  stopAudio(fadeOut = 0.48) {
    this.audio.stop(fadeOut);
  }

  getAudioCurrentTime() {
    return this.audio.getCurrentTime();
  }

  setPaused(paused, activeVideoUrl = null) {
    if (this.isPaused === paused) return;
    this.isPaused = paused;

    const activeVideo = activeVideoUrl ? this.getVideo(activeVideoUrl) : null;
    if (paused) {
      if (activeVideo && !activeVideo.paused) activeVideo.pause();
    } else if (activeVideo) {
      activeVideo.playbackRate = this.playbackRate;
      if (activeVideo.paused) activeVideo.play().catch(() => {});
    }

    this.audio.setPaused(paused);
  }

  setMuted(muted) {
    this.isMuted = muted;
    this.audio.setMuted(muted);
  }

  fadeOutCurrentAudio(duration = 0.58, options = {}) {
    this.audio.fadeOutCurrentInPlace(duration, options);
  }
}
