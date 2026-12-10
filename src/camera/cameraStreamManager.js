import { spawn } from 'node:child_process';
import { startRtspSdpProxy } from './rtspSdpProxy.js';
import { createOnvifPtzClient } from './onvifPtz.js';

const SOI = Buffer.from([0xff, 0xd8]);
const EOI = Buffer.from([0xff, 0xd9]);
const CRLF = Buffer.from('\r\n');
const IDLE_STOP_DELAY_MS = 4000;
const RETRY_DELAY_MS = 1800;

/**
 * Tek bir lens için düşük gecikmeli, kuyruksuz (frame-drop) paylaşımlı FFmpeg -> MJPEG akışı.
 * - İlk izleyici bağlanınca FFmpeg başlar; birden fazla sekme/cihaz tek süreci paylaşır.
 * - Yavaş Wi-Fi / Tailscale istemcilerinde eski kareler TCP tamponunda biriktirilmez,
 *   her zaman yalnızca en taze kare gönderilir (sıfır kuyruk birikmesi).
 * - Son izleyici ayrıldıktan 4 sn sonra FFmpeg otomatik sonlandırılır.
 */
class LensStream {
  constructor(key, lensRole, resolveUrlFn) {
    this.key = key;
    this.lensRole = lensRole;
    this.resolveUrlFn = resolveUrlFn;
    this.quality = 'hd';
    this.clients = new Map(); // res -> { res, busy: boolean, dropped: number }
    this.proc = null;
    this.lastFrame = null;
    this.lastFrameAt = 0;
    this.frameCount = 0;
    this.status = 'idle';
    this.lastError = '';
    this.restartTimer = null;
    this.stopTimer = null;
    this.starting = false;
  }

  setQuality(q) {
    if (q !== 'hd' && q !== 'sd') return;
    if (this.quality === q) return;
    this.quality = q;
    if (this.clients.size > 0) {
      this.restart();
    }
  }

  addClient(res) {
    if (this.stopTimer) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }

    // Nagle algoritmasını kapat: her JPEG karesi beklemeden anında sokete gönderilsin
    res.socket?.setNoDelay?.(true);

    const clientState = { res, busy: false, dropped: 0 };
    this.clients.set(res, clientState);

    res.writeHead(200, {
      'Content-Type': 'multipart/x-mixed-replace; boundary=frame',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders?.();

    if (this.lastFrame) {
      this._sendFrame(clientState, this.lastFrame);
    }

    if (!this.proc && !this.starting) {
      this.start();
    }

    const onDisconnect = () => {
      this.clients.delete(res);
      if (this.clients.size === 0 && !this.stopTimer) {
        this.stopTimer = setTimeout(() => {
          this.stopTimer = null;
          if (this.clients.size === 0) {
            this.stop();
          }
        }, IDLE_STOP_DELAY_MS);
      }
    };

    res.on('close', onDisconnect);
    res.on('error', onDisconnect);
  }

  _sendFrame(clientState, packet) {
    const { res } = clientState;
    if (res.writableEnded || res.destroyed) {
      this.clients.delete(res);
      return;
    }

    // Backpressure frame-drop: önceki kare henüz ağa çıkmadıysa bu kareyi kuyruğa yığma, atla!
    if (clientState.busy || res.writableNeedDrain || res.writableLength > 0) {
      clientState.dropped++;
      return;
    }

    clientState.busy = true;
    try {
      res.write(packet, (err) => {
        clientState.busy = false;
        if (err) {
          this.clients.delete(res);
        }
      });
    } catch {
      clientState.busy = false;
      this.clients.delete(res);
    }
  }

  _buildMultipartPacket(jpeg) {
    const header = Buffer.from(
      `--frame\r\nContent-Type: image/jpeg\r\nContent-Length: ${jpeg.length}\r\n\r\n`,
      'ascii'
    );
    return Buffer.concat([header, jpeg, CRLF]);
  }

  async start() {
    if (this.proc || this.starting) return;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }

    this.starting = true;
    this.status = 'connecting';
    this.lastError = '';

    let url;
    try {
      url = await this.resolveUrlFn(this.quality);
    } catch (err) {
      this.starting = false;
      this.status = 'error';
      this.lastError = err?.message || 'Akış adresi çözümlenemedi';
      return;
    }

    this.starting = false;
    if (!url || this.clients.size === 0) {
      this.status = 'idle';
      return;
    }

    // Sabit lens (554) SDP'si eksiksiz geldiği için hızlı analiz yeterli;
    // PTZ lens (8001) bant içi VPS/SPS/PPS gönderdiği için ilk ana kareye kadar analiz payı gerekir.
    const isPtzProxy = this.lensRole === 'ptz';
    const probeSize = isPtzProxy ? '1500000' : '500000';
    const analyzeDuration = isPtzProxy ? '3500000' : '500000';
    const jpegQ = this.quality === 'sd' ? '9' : '12';

    const args = [
      '-hide_banner',
      '-loglevel',
      'warning',
      '-fflags',
      '+nobuffer+discardcorrupt+flush_packets',
      '-flags',
      '+low_delay',
      '-avioflags',
      'direct',
      '-max_delay',
      '0',
      '-threads',
      '1',
      '-probesize',
      probeSize,
      '-analyzeduration',
      analyzeDuration,
      '-rtsp_transport',
      'tcp',
      '-allowed_media_types',
      'video',
      '-i',
      url,
      '-an',
      '-fps_mode',
      'passthrough',
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-q:v',
      jpegQ,
      '-flush_packets',
      '1',
      'pipe:1',
    ];

    let proc;
    try {
      proc = spawn('ffmpeg', args, { windowsHide: true });
    } catch (err) {
      this.status = 'error';
      this.lastError = `FFmpeg başlatılamadı: ${err.message}`;
      return;
    }

    proc._manualStop = false;
    this.proc = proc;

    let buf = Buffer.alloc(0);

    proc.stdout.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (buf.length > 2 * 1024 * 1024) buf = chunk;

      let latestJpeg = null;

      while (true) {
        const start = buf.indexOf(SOI);
        if (start === -1) {
          buf = Buffer.alloc(0);
          break;
        }
        const end = buf.indexOf(EOI, start + 2);
        if (end === -1) {
          if (start > 0) buf = buf.subarray(start);
          break;
        }
        latestJpeg = buf.subarray(start, end + 2);
        buf = buf.subarray(end + 2);
        this.frameCount++;
      }

      // Tek veri bloğunda birden fazla kare birikmişse sadece en son (taze) kareyi gönder
      if (latestJpeg) {
        const packet = this._buildMultipartPacket(latestJpeg);
        this.lastFrame = packet;
        this.lastFrameAt = Date.now();
        this.status = 'live';
        for (const clientState of this.clients.values()) {
          this._sendFrame(clientState, packet);
        }
      }
    });

    proc.stderr.on('data', (d) => {
      const msg = d.toString().trim();
      if (msg) this.lastError = msg.slice(0, 200);
    });

    proc.on('error', (err) => {
      this.lastError = `FFmpeg hatası: ${err.message}`;
      this.status = 'error';
    });

    proc.on('close', () => {
      if (this.proc === proc) {
        this.proc = null;
      }
      if (proc._manualStop) return;
      if (this.clients.size > 0) {
        this.status = 'reconnecting';
        this.restartTimer = setTimeout(() => {
          this.restartTimer = null;
          if (this.clients.size > 0) this.start();
        }, RETRY_DELAY_MS);
      } else {
        this.status = 'idle';
      }
    });
  }

  stop() {
    if (this.stopTimer) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.proc) {
      this.proc._manualStop = true;
      try {
        this.proc.kill('SIGKILL');
      } catch {}
      this.proc = null;
    }
    this.status = 'idle';
  }

  restart() {
    this.stop();
    this.lastFrame = null;
    this.status = 'connecting';
    this.restartTimer = setTimeout(() => {
      this.restartTimer = null;
      if (this.clients.size > 0) this.start();
    }, 250);
  }

  destroy() {
    this.stop();
    for (const res of this.clients.keys()) {
      try {
        res.end();
      } catch {}
    }
    this.clients.clear();
  }

  getInfo() {
    return {
      status: this.status,
      quality: this.quality,
      frames: this.frameCount,
      clients: this.clients.size,
      lastFrameAt: this.lastFrameAt,
      lastError: this.lastError,
    };
  }
}

function injectRtspAuth(rawUrl, username, password) {
  if (!rawUrl || !username) return rawUrl;
  if (/^rtsp:\/\/[^/@]+@/i.test(rawUrl)) return rawUrl;
  const userEnc = encodeURIComponent(username);
  const passEnc = password ? `:${encodeURIComponent(password)}` : '';
  return rawUrl.replace(/^rtsp:\/\//i, `rtsp://${userEnc}${passEnc}@`);
}

class CameraStreamManager {
  constructor() {
    this.stateManager = null;
    this.proxies = new Map(); // camIp -> Promise<{ host, port, close }>
    this.streams = new Map(); // `${camId}:${lensRole}` -> LensStream
    this.ptzClients = new Map(); // camIp -> ptzClient
  }

  attach(stateManager) {
    this.stateManager = stateManager;
  }

  async ensureProxyForIp(camIp, camPort = 8001) {
    const key = `${camIp}:${camPort}`;
    if (!this.proxies.has(key)) {
      const promise = startRtspSdpProxy({
        camIp,
        camPort,
        listenHost: '127.0.0.1',
        listenPort: 0,
      }).catch((err) => {
        this.proxies.delete(key);
        throw err;
      });
      this.proxies.set(key, promise);
    }
    return this.proxies.get(key);
  }

  getCamera(cameraId) {
    if (!this.stateManager) return null;
    return this.stateManager.getCameraRaw(cameraId);
  }

  isLiveCamera(cam) {
    if (!cam || cam.enabled === false) return false;
    return cam.streamMode === 'tas-tech-dual' || cam.streamMode === 'custom-rtsp';
  }

  async resolveRtspUrl(cameraId, lensRole, quality) {
    const cam = this.getCamera(cameraId);
    if (!this.isLiveCamera(cam)) return null;

    const lens = cam.lenses?.find((l) => l.role === lensRole);
    if (!lens) return null;

    if (cam.streamMode === 'custom-rtsp') {
      if (!lens.streamUrl) return null;
      return injectRtspAuth(lens.streamUrl, cam.username, cam.password);
    }

    // tas-tech-dual (iCam365 / TAS-Tech 2 Lens)
    if (!cam.ip) return null;
    const rtsp554 = cam.port || 554;

    if (lensRole === 'fixed') {
      if (lens.streamUrl && quality === 'hd') {
        return injectRtspAuth(lens.streamUrl, cam.username, cam.password);
      }
      const path = quality === 'sd' ? '/H265/sub' : '/H265';
      return injectRtspAuth(`rtsp://${cam.ip}:${rtsp554}${path}`, cam.username, cam.password);
    }

    // 2. Lens (PTZ): Port 8001 SDP düzeltici yerel proxy üzerinden
    const proxy = await this.ensureProxyForIp(cam.ip, 8001);
    const path = quality === 'sd' ? '/1/av1' : '/1/av0';
    return `rtsp://${proxy.host}:${proxy.port}${path}`;
  }

  getOrCreateStream(cameraId, lensRole) {
    const key = `${cameraId}:${lensRole}`;
    let stream = this.streams.get(key);
    if (!stream) {
      stream = new LensStream(key, lensRole, (q) => this.resolveRtspUrl(cameraId, lensRole, q));
      this.streams.set(key, stream);
    }
    return stream;
  }

  attachClient(cameraId, lensRole, res) {
    const cam = this.getCamera(cameraId);
    if (!this.isLiveCamera(cam)) {
      res.status(404).json({ error: 'Bu kamera canlı yayın modunda değil.' });
      return;
    }
    if (!cam.lenses?.some((l) => l.role === lensRole)) {
      res.status(404).json({ error: 'Lens bulunamadı.' });
      return;
    }
    const stream = this.getOrCreateStream(cameraId, lensRole);
    stream.addClient(res);
  }

  getStatus(cameraId) {
    const cam = this.getCamera(cameraId);
    if (!cam) return null;
    const fixed = this.streams.get(`${cameraId}:fixed`)?.getInfo() || {
      status: 'idle',
      quality: 'hd',
      frames: 0,
      clients: 0,
      lastFrameAt: 0,
      lastError: '',
    };
    const ptz = this.streams.get(`${cameraId}:ptz`)?.getInfo() || {
      status: 'idle',
      quality: 'hd',
      frames: 0,
      clients: 0,
      lastFrameAt: 0,
      lastError: '',
    };
    return {
      cameraId,
      live: this.isLiveCamera(cam),
      streamMode: cam.streamMode,
      fixed,
      ptz,
    };
  }

  setQuality(cameraId, quality) {
    if (quality !== 'hd' && quality !== 'sd') return false;
    const cam = this.getCamera(cameraId);
    if (!this.isLiveCamera(cam)) return false;

    for (const role of ['fixed', 'ptz']) {
      if (cam.lenses?.some((l) => l.role === role)) {
        const s = this.getOrCreateStream(cameraId, role);
        s.setQuality(quality);
      }
    }
    return true;
  }

  restartCamera(cameraId) {
    const cam = this.getCamera(cameraId);
    if (!this.isLiveCamera(cam)) return false;
    for (const role of ['fixed', 'ptz']) {
      const s = this.streams.get(`${cameraId}:${role}`);
      if (s && s.clients.size > 0) {
        s.restart();
      }
    }
    return true;
  }

  invalidateCamera(cameraId) {
    for (const role of ['fixed', 'ptz']) {
      const key = `${cameraId}:${role}`;
      const s = this.streams.get(key);
      if (s) {
        s.destroy();
        this.streams.delete(key);
      }
    }
  }

  getPtzClient(cameraId) {
    const cam = this.getCamera(cameraId);
    if (!this.isLiveCamera(cam) || !cam.ip || !cam.capabilities?.ptz) return null;
    if (!this.ptzClients.has(cam.ip)) {
      this.ptzClients.set(cam.ip, createOnvifPtzClient({ camIp: cam.ip, camPort: 80 }));
    }
    return this.ptzClients.get(cam.ip);
  }

  async shutdown() {
    for (const s of this.streams.values()) {
      s.destroy();
    }
    this.streams.clear();
    for (const p of this.proxies.values()) {
      try {
        const inst = await p;
        inst.close();
      } catch {}
    }
    this.proxies.clear();
  }
}

export const cameraStreamManager = new CameraStreamManager();
