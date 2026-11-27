/**
 * Streaming asset fetch + mobil dostu sıfır-gecikmeli medya önyükleyici.
 * - Videoları RAM'de Blob URL olarak önbelleğe alır (tekil donanım çözücülü <video>
 *   üzerinden minimum VRAM/GPU yüküyle anında oynatır).
 * - Ağ takılmalarına karşı zaman aşımı koruması ve `file://` / doğrudan URL yedeği içerir.
 */

export function collectMediaAssets(config) {
  const chapters = config.chapters || [];
  const stats = config.stats || {};
  const videos = new Set();
  const audios = new Set();
  const images = new Set();

  if (stats.photoOfTheYear?.image) images.add(stats.photoOfTheYear.image);
  if (Array.isArray(stats.top5Types)) {
    for (const item of stats.top5Types) {
      if (item.image) images.add(item.image);
    }
  }

  for (const ch of chapters) {
    if (ch.video) videos.add(ch.video);
    if (ch.audio) audios.add(ch.audio);
    if (ch.podiumAudio) audios.add(ch.podiumAudio);
    if (Array.isArray(ch.questions)) {
      for (const q of ch.questions) {
        if (q.audio) audios.add(q.audio);
        if (q.image) images.add(q.image);
      }
    }
  }

  return { videos: [...videos], audios: [...audios], images: [...images] };
}

export function preloadFonts(timeoutMs = 1500) {
  if (!document.fonts || !document.fonts.ready) return Promise.resolve();
  return Promise.race([
    document.fonts.ready.catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

export function preloadImageAsset(url, timeoutMs = 8000) {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, timeoutMs);

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(done);
      } else {
        done();
      }
    };
    img.onerror = done;
    img.src = url;
  });
}

async function fetchWithProgress(url, onProgress = () => {}, timeoutMs = 45000) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  let timer = null;
  const resetTimeout = () => {
    if (!controller) return;
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(), timeoutMs);
  };

  resetTimeout();
  try {
    const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);

    const contentLength = Number(res.headers.get('content-length')) || 0;
    if (!res.body || !contentLength) {
      const buf = await res.arrayBuffer();
      onProgress(1);
      return buf;
    }

    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;

    while (true) {
      resetTimeout();
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      onProgress(Math.min(0.95, received / contentLength));
    }

    const combined = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }

    onProgress(1);
    return combined.buffer;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Videoyu DOM'a yeni <video> açmadan doğrudan RAM'e (Blob URL) indirir.
 */
export async function preloadVideoBlob(
  url,
  { isFileProtocol = false, onProgress = () => {} } = {}
) {
  if (!isFileProtocol) {
    try {
      const buf = await fetchWithProgress(url, (r) => onProgress(r), 45000);
      const blob = new Blob([buf], { type: 'video/mp4' });
      const blobUrl = URL.createObjectURL(blob);
      onProgress(1);
      return { srcUrl: blobUrl, blobUrl };
    } catch (err) {
      console.warn(`[MediaPreloader] Blob önyükleme başarısız (${url}), doğrudan URL kullanılıyor:`, err);
    }
  }

  onProgress(1);
  return { srcUrl: url, blobUrl: null };
}

/**
 * Tekil, donanım hızlandırmalı <video> katmanı oluşturur.
 */
export function createSharedVideoElement(stageEl) {
  const video = document.createElement('video');
  video.className = 'story-video-layer';
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.preload = 'auto';
  video.disablePictureInPicture = true;
  stageEl.appendChild(video);
  return video;
}

export async function preloadAudioAsset(
  url,
  { isFileProtocol = false, onProgress = () => {} } = {}
) {
  if (!isFileProtocol) {
    try {
      const rawBuffer = await fetchWithProgress(url, (r) => onProgress(r * 0.95), 25000);
      onProgress(1);
      return { mode: 'webaudio', rawBuffer, fallbackAudio: null, duration: 0 };
    } catch (err) {
      console.warn(`[MediaPreloader] Ses indirme başarısız (${url}), <audio> yedeğine geçiliyor:`, err);
    }
  }

  const audio = new Audio();
  audio.preload = 'auto';
  audio.src = url;

  let duration = 0;
  await new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        duration = audio.duration;
      }
      onProgress(1);
      resolve();
    };

    const timer = setTimeout(done, 3500);
    audio.addEventListener('loadedmetadata', done, { once: true });
    audio.addEventListener('error', done, { once: true });
    audio.load();
  });

  return { mode: 'html', rawBuffer: null, fallbackAudio: audio, duration };
}
