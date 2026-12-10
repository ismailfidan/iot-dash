/**
 * Sıfır Bağımlılıklı Düşük Gecikmeli MSE WebSocket Video Oynatıcısı (go2rtc /ws/camera uyumlu)
 * - Chrome, Edge, Android Tablet ve iOS/iPadOS (ManagedMediaSource) destekler
 * - Tarayıcının donanım hızlandırmalı H.265/H.264 kodeklerini otomatik bildirir
 * - Canlı kenar (live-edge) koruyucu ile uzun süreli kiosk kullanımında gecikme kaymasını ve RAM birikmesini önler
 * - go2rtc kapalıysa veya tarayıcı MSE desteklemiyorsa anında onFallback() çağırarak MJPEG'e geçer
 */

const CANDIDATE_CODECS = [
  'avc1.640029',
  'avc1.64002A',
  'avc1.640033',
  'avc1.4D4029',
  'avc1.42E01E',
  'hvc1.1.6.L153.B0',
  'hev1.1.6.L153.B0',
  'hvc1.1.6.L93.B0',
  'hev1.1.6.L93.B0',
];

function getMediaSourceCtor() {
  if (typeof window === 'undefined') return null;
  return window.ManagedMediaSource || window.MediaSource || null;
}

export function getSupportedMseCodecs() {
  const Ctor = getMediaSourceCtor();
  if (!Ctor || typeof Ctor.isTypeSupported !== 'function') return [];
  return CANDIDATE_CODECS.filter((c) => {
    try {
      return Ctor.isTypeSupported(`video/mp4; codecs="${c}"`);
    } catch {
      return false;
    }
  });
}

export function isMseSupported() {
  return getSupportedMseCodecs().length > 0;
}

export function createMseVideoPlayer(
  videoEl,
  wsPath,
  { onLive = () => {}, onFallback = () => {}, onError = () => {} } = {}
) {
  const MediaSourceCtor = getMediaSourceCtor();
  const codecs = getSupportedMseCodecs();

  if (!videoEl || !MediaSourceCtor || codecs.length === 0) {
    onFallback('Tarayıcı MSE desteklemiyor');
    return { destroy() {} };
  }

  let destroyed = false;
  let hasReceivedVideo = false;
  let ws = null;
  let ms = null;
  let sb = null;
  let objectUrl = null;
  let liveEdgeTimer = null;
  let initTimeout = null;
  let reconnectTimer = null;
  const queue = [];

  function cleanupMedia() {
    if (liveEdgeTimer) {
      clearInterval(liveEdgeTimer);
      liveEdgeTimer = null;
    }
    if (initTimeout) {
      clearTimeout(initTimeout);
      initTimeout = null;
    }
    queue.length = 0;

    if (ws) {
      try {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        ws.close();
      } catch {}
      ws = null;
    }

    sb = null;
    ms = null;

    if (objectUrl) {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {}
      objectUrl = null;
    }

    if (videoEl) {
      try {
        videoEl.pause();
        videoEl.removeAttribute('src');
        if ('srcObject' in videoEl) videoEl.srcObject = null;
        videoEl.load();
      } catch {}
    }
  }

  function flushQueue() {
    if (destroyed || !sb || sb.updating || !ms || ms.readyState !== 'open') return;

    // Kuyruk çok şiştiyse eski paketleri bırakıp güncel akışta kal
    if (queue.length > 25) {
      queue.splice(0, queue.length - 4);
    }

    // 24/7 kiosk bellek koruması: 12 sn'den eski tamponu temizle
    try {
      if (sb.buffered.length > 0) {
        const start = sb.buffered.start(0);
        const end = sb.buffered.end(sb.buffered.length - 1);
        if (end - start > 14) {
          sb.remove(start, end - 4);
          return;
        }
      }
    } catch {}

    if (queue.length === 0) return;
    const chunk = queue.shift();
    try {
      sb.appendBuffer(chunk);
    } catch {
      // Buffer dolu / decode hatası durumunda temiz yeniden bağlan
      scheduleReconnect();
    }
  }

  function keepLiveEdge() {
    if (destroyed || !videoEl || !videoEl.buffered || videoEl.buffered.length === 0) return;
    try {
      const end = videoEl.buffered.end(videoEl.buffered.length - 1);
      const drift = end - videoEl.currentTime;
      if (drift > 0.9 || drift < -0.5) {
        videoEl.currentTime = Math.max(0, end - 0.12);
      }
      if (videoEl.paused && videoEl.readyState >= 2) {
        videoEl.play().catch(() => {});
      }
    } catch {}
  }

  function scheduleReconnect() {
    if (destroyed) return;
    cleanupMedia();
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      if (!destroyed) connect();
    }, 2000);
  }

  function connect() {
    if (destroyed) return;
    cleanupMedia();

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}${wsPath}`;

    ms = new MediaSourceCtor();
    videoEl.muted = true;
    videoEl.autoplay = true;
    videoEl.playsInline = true;

    if (typeof window.ManagedMediaSource !== 'undefined' && ms instanceof window.ManagedMediaSource) {
      videoEl.disableRemotePlayback = true;
      videoEl.srcObject = ms;
    } else {
      objectUrl = URL.createObjectURL(ms);
      videoEl.src = objectUrl;
    }

    const onSourceOpen = () => {
      if (destroyed) return;

      ws = new WebSocket(wsUrl);
      ws.binaryType = 'arraybuffer';

      // İlk 7 saniyede hiç video karesi gelmezse MJPEG yedeğine düş
      initTimeout = setTimeout(() => {
        if (!destroyed && !hasReceivedVideo) {
          cleanupMedia();
          onFallback('MSE zaman aşımı');
        }
      }, 7500);

      ws.onopen = () => {
        if (destroyed) return;
        ws.send(JSON.stringify({ type: 'mse', value: codecs.join(',') }));
      };

      ws.onmessage = (ev) => {
        if (destroyed) return;

        if (typeof ev.data === 'string') {
          let msg;
          try {
            msg = JSON.parse(ev.data);
          } catch {
            return;
          }

          if (msg.type === 'mse' && typeof msg.value === 'string') {
            try {
              if (!ms || ms.readyState !== 'open') return;
              sb = ms.addSourceBuffer(msg.value);
              sb.mode = 'segments';
              sb.addEventListener('updateend', () => {
                if (!hasReceivedVideo && videoEl.buffered && videoEl.buffered.length > 0) {
                  hasReceivedVideo = true;
                  if (initTimeout) {
                    clearTimeout(initTimeout);
                    initTimeout = null;
                  }
                  keepLiveEdge();
                  videoEl.play().catch(() => {});
                  onLive(msg.value);
                }
                flushQueue();
              });
              liveEdgeTimer = setInterval(keepLiveEdge, 1200);
              flushQueue();
            } catch {
              cleanupMedia();
              onFallback('Kodek desteklenmedi');
            }
          } else if (msg.type === 'error') {
            if (!hasReceivedVideo) {
              cleanupMedia();
              onFallback(msg.value || 'MSE akış hatası');
            } else {
              onError(msg.value);
              scheduleReconnect();
            }
          }
          return;
        }

        // İkili fMP4 parçası
        const bytes = new Uint8Array(ev.data);
        if (bytes.byteLength === 0) return;
        queue.push(bytes);
        flushQueue();
      };

      ws.onerror = () => {
        if (destroyed) return;
        if (!hasReceivedVideo) {
          cleanupMedia();
          onFallback('WS bağlantı hatası');
        }
      };

      ws.onclose = (ev) => {
        if (destroyed) return;
        // 4503 = go2rtc kurulu/hazır değil -> anında MJPEG yedeğine geç
        if (ev.code === 4503 || (!hasReceivedVideo && ev.code === 4404)) {
          cleanupMedia();
          onFallback('go2rtc hazır değil');
          return;
        }
        if (!hasReceivedVideo) {
          cleanupMedia();
          onFallback('MSE kapandı');
          return;
        }
        scheduleReconnect();
      };
    };

    ms.addEventListener('sourceopen', onSourceOpen, { once: true });
  }

  connect();

  return {
    destroy() {
      destroyed = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      cleanupMedia();
    },
  };
}
