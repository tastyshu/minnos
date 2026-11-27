/**
 * Ana Uygulama Orkestratörü (WrappedApp):
 * Monokrom Kedi Loader -> Açılış Kartı -> Tekil Kesintisiz Video Motoru +
 * Eşzamanlı Equal-Power Ses Crossfade -> Video / Kahoot (duraklatma kilitli) / Paylaş akışı.
 */

import { MediaEngine } from './media/index.js';
import { ScreenWakeLock } from '../utils/wake-lock.js';
import { LandingController } from '../features/landing/landing-controller.js';
import { ProgressBar } from '../features/story/progress-bar.js';
import { StoryControls } from '../features/story/controls.js';
import { CueEngine } from '../features/story/cue-engine.js';
import { renderOutroCatWinkHtml } from '../features/story/cue-templates.js';
import { KahootController } from '../features/kahoot/kahoot-controller.js';
import { ShareScreenController } from '../features/share/share-controller.js';

const NOOP_DEBUG_HUD = {
  isOpen: false,
  init() {},
  toggle() {},
  setChapter() {},
  setDuration() {},
  setPausedState() {},
  setPauseLocked() {},
  updateMetrics() {},
};

function isLocalDevHost() {
  const { protocol, hostname } = window.location;
  if (protocol === 'file:') return true;
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    /^192\.168\./.test(hostname) ||
    /^10\./.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
  );
}

export class WrappedApp {
  constructor(config) {
    this.config = config;
    this.chapters = config.chapters;
    this.media = new MediaEngine(config);
    this.wakeLock = new ScreenWakeLock();

    // Story DOM refs
    this.storyShell = document.getElementById('storyShell');
    this.storyViewport = document.getElementById('storyViewport');
    this.videoStage = document.getElementById('videoStage');
    this.storyScrim = document.getElementById('storyScrim');
    this.storyParticles = document.getElementById('storyParticles');
    this.storyBrandText = document.getElementById('storyBrandText');
    this.cueStage = document.getElementById('cueStage');
    this.kahootLayer = document.getElementById('kahootLayer');
    this.shareLayer = document.getElementById('shareLayer');

    // Runtime state
    this.currentChapterIndex = -1;
    this.currentAudioOffset = 0;
    this.rafId = null;
    this.isStoryRunning = false;
    this.kahootCtrl = null;
    this.quizResults = null;
    this._preFadeTriggered = false;
    this._isLightCanvas = false;
    this._outroWinkTimer = null;
    this._outroWinkEl = null;
    this._kahootStageTimer = null;
    this._autoPausedByVisibility = false;

    // Feature modules
    this.landing = new LandingController(config, {
      onLaunch: () => this._launchStory(),
    });

    this.progressBar = new ProgressBar(
      document.getElementById('progressBars'),
      this.chapters,
      { onSelectChapter: (idx) => this.goToChapter(idx) }
    );

    this.cueEngine = new CueEngine(this.cueStage, config, {
      isPaused: () => this.media.isPaused,
    });

    // Production ortamında tamamen devre dışı; yalnızca yerel geliştirme ortamında dinamik yüklenir
    this.debugHud = NOOP_DEBUG_HUD;

    this.controls = new StoryControls({
      viewportEl: this.storyViewport,
      tapZonesEl: document.getElementById('tapZones'),
      tapPrevEl: document.getElementById('tapPrev'),
      tapNextEl: document.getElementById('tapNext'),
      btnPauseEl: document.getElementById('btnTogglePause'),
      btnMuteEl: document.getElementById('btnToggleMute'),
      isStoryRunning: () => this.isStoryRunning,
      isPaused: () => this.media.isPaused,
      onSetPaused: (paused) => this.setPaused(paused),
      onToggleMute: () => this.toggleMute(),
      onPrevChapter: () => this.prevChapter(),
      onNextChapter: () => this.nextChapter(),
      onToggleDebug: () => this.debugHud.toggle(),
      onVisibilityChange: (isHidden) => this._handleVisibilityChange(isHidden),
      onUserInteraction: () => this.media.ensureAudioRunning(),
    });

    this.shareCtrl = new ShareScreenController(this.shareLayer, config, {
      onReplay: () => this.goToChapter(0, { audioFadeIn: 0.72, audioFadeOutPrev: 0.85 }),
    });

    this._init();
  }

  async _init() {
    const { meta } = this.config;
    this.storyBrandText.textContent = `${meta.year} Özetin`;

    this.landing.init();
    this.progressBar.render();
    this.controls.bind();
    this._initOptionalDebugHud();

    await this.media.preloadAll(this.videoStage, (ratio) => {
      this.landing.setProgress(ratio);
    });

    this.landing.revealAfterLoad();
  }

  /**
   * Debug HUD yalnızca yerel geliştirme ağında (localhost / LAN) ve dosya mevcutsa yüklenir.
   * Yayına alırken `src/features/debug/` ve `src/styles/features/debug-hud.css` hiç yüklenmese bile
   * uygulama sıfır hata ile çalışır.
   */
  async _initOptionalDebugHud() {
    if (!isLocalDevHost()) return;
    try {
      const mod = await import('../features/debug/debug-hud.js');
      if (!mod?.DebugHud) return;
      this.debugHud = new mod.DebugHud({
        chapters: this.chapters,
        onSelectChapter: (idx) => this.goToChapter(idx),
        onPrevChapter: () => this.prevChapter(),
        onNextChapter: () => this.nextChapter(),
        onSeekTo: (sec) => this._seekActiveVideoTo(sec),
        onSeekBy: (delta) => this._seekActiveVideoBy(delta),
        onTogglePause: () => this.setPaused(!this.media.isPaused),
        onChangeSpeed: (rate) => this.media.setPlaybackRate(rate),
        onToggleOpen: (isOpen) => this._handleDebugToggle(isOpen),
      });
      this.debugHud.init();
      const activeChapter = this.chapters[this.currentChapterIndex];
      if (activeChapter) {
        this.debugHud.setChapter(activeChapter, this.currentChapterIndex);
      }
    } catch {
      // Production'da debug dosyaları hariç bırakıldıysa sessizce devam et
    }
  }

  async _launchStory() {
    // Ses ve video kilidini tam dokunuş anında (iOS/Android güvenli) eşzamanlı aç;
    // açılış kartı siyaha erirken kısa sinematik geçiş nefesini paralel bekle.
    await Promise.all([
      this.media.unlockOnUserGesture(),
      new Promise((r) => setTimeout(r, 340)),
    ]);
    this.wakeLock.enable();

    this.landing.hide();
    this.storyShell.classList.add('is-active');
    this.storyShell.setAttribute('aria-hidden', 'false');
    this.isStoryRunning = true;
    this.goToChapter(0, { audioFadeIn: 1.45, audioFadeCurve: 'smooth' });
  }

  toggleMute() {
    const nextMuted = !this.media.isMuted;
    this.media.setMuted(nextMuted);
    this.storyViewport.classList.toggle('is-muted', nextMuted);
  }

  _handleVisibilityChange(isHidden) {
    if (!this.isStoryRunning) return;
    const ch = this.chapters[this.currentChapterIndex];

    if (isHidden) {
      if (this.media.isPaused) return;
      if (ch?.type === 'kahoot' || ch?.type === 'share') {
        this._autoPausedByVisibility = true;
        this.setPaused(true, { allowDuringLock: true, silentUi: true });
      } else {
        this.setPaused(true);
      }
    } else if (this._autoPausedByVisibility) {
      this._autoPausedByVisibility = false;
      this.setPaused(false);
    } else if (!this.media.isPaused) {
      this.media.ensureAudioRunning();
    }
  }

  setPaused(paused, { allowDuringLock = false, silentUi = false } = {}) {
    const ch = this.chapters[this.currentChapterIndex];
    // Kahoot sırasında kullanıcı kaynaklı duraklatma engellenir (arka plan otomatik duraklatma hariç)
    if (ch?.type === 'kahoot' && paused && !allowDuringLock) return;

    if (!paused) {
      this._autoPausedByVisibility = false;
    }

    const activeVideoUrl = ch && ch.type === 'video' ? ch.video : null;
    this.media.setPaused(paused, activeVideoUrl);
    this.storyViewport.classList.toggle('is-paused', paused && !silentUi);
    this.debugHud.setPausedState(paused);
    this.kahootCtrl?.setPaused(paused);
  }

  prevChapter() {
    this.goToChapter(Math.max(0, this.currentChapterIndex - 1));
  }

  nextChapter(transitionOpts = {}) {
    if (this.currentChapterIndex < this.chapters.length - 1) {
      this.goToChapter(this.currentChapterIndex + 1, transitionOpts);
    }
  }

  goToChapter(index, transitionOpts = {}) {
    if (index < 0 || index >= this.chapters.length) return;

    const prevChapter = this.chapters[this.currentChapterIndex];
    const nextChapter = this.chapters[index];
    const shouldKeepPreviousAudio =
      Boolean(prevChapter?.continueAudioToNext) &&
      index === this.currentChapterIndex + 1 &&
      !nextChapter.audio;

    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this._outroWinkTimer) {
      clearTimeout(this._outroWinkTimer);
      this._outroWinkTimer = null;
    }
    if (this._outroWinkEl) {
      this._outroWinkEl.remove();
      this._outroWinkEl = null;
    }
    if (this._kahootStageTimer) {
      clearTimeout(this._kahootStageTimer);
      this._kahootStageTimer = null;
    }
    this._autoPausedByVisibility = false;
    if (this.kahootCtrl) {
      this.kahootCtrl.destroy();
      this.kahootCtrl = null;
    }
    this.shareCtrl.hide();
    if (nextChapter.type === 'video' || nextChapter.type === 'kahoot') {
      this.cueEngine.exitAllGracefully();
    } else {
      this.cueEngine.clear();
    }

    this.currentChapterIndex = index;
    this._preFadeTriggered = false;
    this.progressBar.update(index, 0);
    this.debugHud.setChapter(nextChapter, index);

    if (this.media.isPaused && !this.controls.isHoldingPause) {
      this.setPaused(false);
    }

    if (nextChapter.type === 'video') {
      this._enterVideoChapter(nextChapter, transitionOpts);
    } else if (nextChapter.type === 'kahoot') {
      this._enterKahootChapter(nextChapter);
    } else if (nextChapter.type === 'share') {
      this._enterShareChapter(nextChapter, shouldKeepPreviousAudio);
    }
  }

  _setParticleTheme(theme) {
    if (!this.storyParticles) return;
    this.storyParticles.classList.remove('is-active', 'theme-red', 'theme-blue', 'theme-green', 'theme-gold');
    if (theme) {
      this.storyParticles.classList.add('is-active', `theme-${theme}`);
    }
  }

  _seekActiveVideoTo(localTargetSeconds) {
    const ch = this.chapters[this.currentChapterIndex];
    if (!ch || ch.type !== 'video') return;
    const video = this.media.getVideo(ch.video);
    if (!video) return;

    const sliceStart = Number(ch.videoStart) || 0;
    const dur = this.media.getChapterDuration(ch);
    const clamped = Math.max(0, Math.min(dur - 0.05, localTargetSeconds));
    video.currentTime = sliceStart + clamped;
    this._preFadeTriggered = clamped >= dur - 0.85;

    if (ch.audio) {
      this.media.playAudio(ch.audio, {
        offset: clamped + this.currentAudioOffset,
        loop: false,
        fadeIn: 0.05,
        fadeOutPrev: 0.05,
        fadeOutEnd: ch.continueAudioToNext ? 2.2 : 0,
      });
    }
    this.cueEngine.resyncAtTime(ch, clamped);
    this._syncLightCanvasState();
    this.progressBar.update(this.currentChapterIndex, dur > 0 ? clamped / dur : 0);
  }

  _syncLightCanvasState() {
    const isLight = this.cueEngine.hasDarkToneCue();
    if (isLight === this._isLightCanvas) return;
    this._isLightCanvas = isLight;
    this.storyScrim.classList.toggle('is-light-canvas', isLight);
    this.storyParticles?.classList.toggle('is-on-light', isLight);
    this.cueStage.classList.toggle('is-light-canvas', isLight);
  }

  _syncGlowTheme(theme) {
    this.cueStage.classList.remove('glow-red', 'glow-blue', 'glow-green', 'glow-indigo');
    if (theme) {
      this.cueStage.classList.add(`glow-${theme}`);
    } else {
      this.cueStage.classList.add('glow-indigo');
    }
  }

  _seekActiveVideoBy(delta) {
    const ch = this.chapters[this.currentChapterIndex];
    if (!ch || ch.type !== 'video') return;
    const video = this.media.getVideo(ch.video);
    if (!video) return;
    const sliceStart = Number(ch.videoStart) || 0;
    const localTime = Math.max(0, video.currentTime - sliceStart);
    this._seekActiveVideoTo(localTime + delta);
  }

  _handleDebugToggle(isOpen) {
    const ch = this.chapters[this.currentChapterIndex];
    if (!ch || ch.type === 'video') return;
    if (isOpen) {
      this._startAudioDebugMonitor(ch);
    } else if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _startAudioDebugMonitor(chapter) {
    if (!this.debugHud.isOpen) return;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    const tick = () => {
      if (!this.debugHud.isOpen || this.chapters[this.currentChapterIndex] !== chapter) {
        this.rafId = null;
        return;
      }
      this.debugHud.updateMetrics({
        videoTime: 0,
        videoDuration: 0,
        audioTime: this.media.getAudioCurrentTime(),
        audioOffset: 0,
        activeCueIds: [],
      });
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _canSeamlessContinueToNext(chapter) {
    const next = this.chapters[this.currentChapterIndex + 1];
    if (!next || next.type !== 'video' || next.video !== chapter.video) return false;
    if (typeof chapter.videoEnd !== 'number') return false;
    return Math.abs((Number(next.videoStart) || 0) - chapter.videoEnd) < 0.08;
  }

  _enterVideoChapter(
    chapter,
    {
      seamlessVideo = false,
      audioFadeIn = 0.68,
      audioFadeCurve = 'equal-power',
      audioFadeOutPrev = 0.78,
    } = {}
  ) {
    this.storyViewport.classList.remove('is-pause-locked');
    this.debugHud.setPauseLocked(false);
    this._isLightCanvas = false;
    this.storyScrim.classList.remove('is-hidden', 'is-light-canvas');
    this.storyParticles?.classList.remove('is-on-light');
    this.cueStage.classList.remove('is-light-canvas');
    this.controls.setTapZonesEnabled(true);
    this._setParticleTheme(chapter.particleTheme || null);
    this._syncGlowTheme(chapter.particleTheme || null);

    const sliceStart = Number(chapter.videoStart) || 0;
    const hasSeamlessNext = this._canSeamlessContinueToNext(chapter);

    const video = this.media.activateVideo(chapter.video, {
      startTime: sliceStart,
      seamless: seamlessVideo,
    });

    const sliceDur = this.media.getChapterDuration(chapter);
    this._preFadeTriggered = false;
    this.currentAudioOffset = this.media.computeAudioOffset(chapter);

    // Kesintisiz geçişte rAF sınırından kaç ms geçildiyse sesi tam o milisaniyeye hizala (0ms kayma!)
    const initialVideoSkew =
      seamlessVideo && video ? Math.max(0, Math.min(0.25, video.currentTime - sliceStart)) : 0;

    if (chapter.audio) {
      this.media.playAudio(chapter.audio, {
        offset: this.currentAudioOffset + initialVideoSkew,
        loop: false,
        fadeIn: audioFadeIn,
        fadeCurve: audioFadeCurve,
        fadeOutPrev: audioFadeOutPrev,
        fadeOutEnd: chapter.continueAudioToNext ? 2.2 : 0,
      });
    } else {
      this.media.stopAudio(audioFadeOutPrev);
    }

    this.debugHud.setDuration(sliceDur);

    let advanced = false;
    const goNextOnce = () => {
      if (advanced || this.chapters[this.currentChapterIndex] !== chapter) return;
      advanced = true;
      const upcoming = this.chapters[this.currentChapterIndex + 1];
      if (hasSeamlessNext) {
        this.nextChapter({
          seamlessVideo: true,
          audioFadeIn: 0.72,
          audioFadeOutPrev: 0.82,
        });
      } else if (upcoming?.type === 'share') {
        // Final siyah ekranında Minnoş tatlıca göz kırpar, ardından Paylaş ekranı smooth açılır
        this._playOutroCatWinkThenShare(chapter);
      } else {
        this.nextChapter();
      }
    };

    // Sadece kendi dosyasının sonuna ulaşan bölümlerde (Slayt 5 veya Slayt 6) video.onended bağlanır
    if (video && !hasSeamlessNext) {
      video.onended = goNextOnce;
    }

    const tick = () => {
      if (this.chapters[this.currentChapterIndex] !== chapter) return;

      const isReady = this.media.isVideoReady(chapter.video);
      const rawTime = video && isReady ? video.currentTime : sliceStart;
      const localTime = Math.max(0, rawTime - sliceStart);
      const dur = this.media.getChapterDuration(chapter);
      const ratio = dur > 0 ? Math.min(1, localTime / dur) : 0;

      this.progressBar.update(this.currentChapterIndex, ratio);
      this.cueEngine.updateForTime(chapter, localTime);
      this._syncLightCanvasState();

      // Kesintisiz geçişte: eski MP3'ün sınır sonrası kendi kuyruğu yoksa, son 0.28s'de
      // sesi sıfıra indirmeden hafif yumuşatıp sıcak crossfade kuyruğunu yeni şarkının üstüne bağla!
      if (
        isReady &&
        !this._preFadeTriggered &&
        !chapter.continueAudioToNext &&
        chapter.audio &&
        !this.media.isPaused &&
        dur > 1.8
      ) {
        if (hasSeamlessNext) {
          const audioDur = this.media.getAudioDuration(chapter.audio);
          const audioTailAfterEnd = audioDur - (this.currentAudioOffset + dur);
          if (audioTailAfterEnd < 0.7 && localTime >= dur - 0.34) {
            this._preFadeTriggered = true;
            this.media.fadeOutCurrentAudio(0.34, { targetGain: 0.62, attachTail: true });
          }
        } else if (localTime >= dur - 0.68) {
          this._preFadeTriggered = true;
          this.media.fadeOutCurrentAudio(0.65);
        }
      }

      // Master-audio video senkronizasyonu (ses asla tekrar etmez, video yumuşakça sese kilitlenir)
      if (isReady && video && chapter.audio && !this.media.isPaused && !this._preFadeTriggered) {
        this.media.syncVideoToAudio(video, sliceStart, this.currentAudioOffset, dur);
      }

      if (this.debugHud.isOpen) {
        this.debugHud.updateMetrics({
          videoTime: localTime,
          videoDuration: dur,
          audioTime: this.media.getAudioCurrentTime(),
          audioOffset: this.currentAudioOffset,
          activeCueIds: this.cueEngine.getActiveIds(),
        });
      }

      const endMargin = hasSeamlessNext ? 0.015 : 0.06;
      if (isReady && video && dur > 0 && localTime >= dur - endMargin && !this.media.isPaused) {
        goNextOnce();
        return;
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  /** Final siyah sahnesinde Minnoş kedi silueti göz kırpar, sonra Paylaş ekranı akıcı şekilde gelir. */
  _playOutroCatWinkThenShare(outroChapter) {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.progressBar.update(this.currentChapterIndex, 1);
    this.cueEngine.clear();
    this.media.hideAllVideos();

    const holder = document.createElement('div');
    holder.className = 'cue-item pos-center';
    holder.innerHTML = renderOutroCatWinkHtml();
    this.cueStage.appendChild(holder);
    this._outroWinkEl = holder;

    // 1.48s: göz kırpma bitince kedi yumuşakça siyaha erir; 0.42s sonra Paylaş ekranı smooth açılır
    this._outroWinkTimer = setTimeout(() => {
      if (this.chapters[this.currentChapterIndex] !== outroChapter) return;
      holder.querySelector('.outro-cat-wink')?.classList.add('is-leaving');
      this._outroWinkTimer = setTimeout(() => {
        this._outroWinkTimer = null;
        if (this.chapters[this.currentChapterIndex] !== outroChapter) return;
        this.nextChapter();
      }, 420);
    }, 1480);
  }

  _enterKahootChapter(chapter) {
    if (this.media.isPaused) this.setPaused(false);
    this.storyViewport.classList.add('is-pause-locked');
    this.debugHud.setPauseLocked(true);

    this.storyScrim.classList.add('is-hidden');
    this.controls.setTapZonesEnabled(false);
    this._setParticleTheme(null);

    this.kahootCtrl = new KahootController(this.kahootLayer, this.media, chapter, {
      onProgress: (ratio) => {
        if (this.chapters[this.currentChapterIndex] === chapter) {
          this.progressBar.update(this.currentChapterIndex, ratio);
        }
      },
      onComplete: (results) => {
        this.quizResults = results;
        this.nextChapter();
      },
    });
    this.kahootCtrl.start();
    this._startAudioDebugMonitor(chapter);

    // Kahoot katmanı yumuşakça üste eridikten sonra alttaki videoyu kapat ve Slayt 6'yı sessizce hazırla
    this._kahootStageTimer = setTimeout(() => {
      this._kahootStageTimer = null;
      if (this.chapters[this.currentChapterIndex] !== chapter) return;
      this.media.hideAllVideos();
      const nextVideoChapter = this.chapters
        .slice(this.currentChapterIndex + 1)
        .find((c) => c.type === 'video');
      if (nextVideoChapter?.video) {
        this.media.stageVideo(nextVideoChapter.video);
      }
    }, 880);
  }

  _enterShareChapter(chapter, keepPreviousAudio) {
    this.storyViewport.classList.remove('is-pause-locked');
    this.debugHud.setPauseLocked(false);

    this.media.hideAllVideos();
    // Paylaş ekranında dururken Tekrar tuşu için ana videoyu sessizce 0.00s'de hazırla
    const firstVideoChapter = this.chapters.find((c) => c.type === 'video');
    if (firstVideoChapter?.video) {
      this.media.stageVideo(firstVideoChapter.video);
    }
    this.storyScrim.classList.add('is-hidden');
    this.controls.setTapZonesEnabled(false);
    this._setParticleTheme(null);
    this.progressBar.update(this.currentChapterIndex, 1);

    if (chapter.audio) {
      this.media.playAudio(chapter.audio, {
        offset: 0,
        loop: false,
        fadeIn: 0.42,
        fadeOutPrev: 0.48,
        fadeOutEnd: 2.2,
      });
    } else if (keepPreviousAudio && this.media.currentAudioUrl) {
      // Slayt 6 müziği kesintisiz devam eder ve son 2.2s'de yumuşak fade-out ile kapanır
    } else {
      const carryChapter = this.chapters.find((c) => c.continueAudioToNext && c.audio);
      if (carryChapter?.audio) {
        this.media.playAudio(carryChapter.audio, {
          offset: 0,
          loop: false,
          fadeIn: 0.42,
          fadeOutPrev: 0.48,
          fadeOutEnd: 2.2,
        });
      }
    }

    this.shareCtrl.show(this.quizResults);
    this._startAudioDebugMonitor(chapter);
  }
}
