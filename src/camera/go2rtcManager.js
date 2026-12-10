import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '../..');

const DEFAULT_HOST = '127.0.0.1';
const DEFAULT_PORT = Number(process.env.GO2RTC_PORT) || 1984;
const DEFAULT_RTSP_PORT = Number(process.env.GO2RTC_RTSP_PORT) || 8554;
const RUNTIME_CONFIG_PATH = path.join(PROJECT_ROOT, 'data', 'go2rtc-runtime.yaml');

function findGo2rtcBinary() {
  if (process.env.GO2RTC_BIN && fs.existsSync(process.env.GO2RTC_BIN)) {
    return process.env.GO2RTC_BIN;
  }
  const localBin = path.join(PROJECT_ROOT, 'bin', process.platform === 'win32' ? 'go2rtc.exe' : 'go2rtc');
  if (fs.existsSync(localBin)) {
    return localBin;
  }
  if (process.platform !== 'win32' && fs.existsSync('/usr/local/bin/go2rtc')) {
    return '/usr/local/bin/go2rtc';
  }
  if (process.platform !== 'win32' && fs.existsSync('/usr/bin/go2rtc')) {
    return '/usr/bin/go2rtc';
  }
  return null;
}

function sanitizeStreamKey(str) {
  return String(str || '').replace(/[^a-zA-Z0-9_-]/g, '_');
}

function httpJsonRequest(baseUrl, reqPath, method = 'GET', timeoutMs = 2500) {
  return new Promise((resolve, reject) => {
    const url = new URL(reqPath, baseUrl);
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port || 80,
        path: url.pathname + url.search,
        method,
        timeout: timeoutMs,
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, body: data });
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('go2rtc API timeout'));
    });
    req.end();
  });
}

class Go2rtcManager {
  constructor() {
    this.stateManager = null;
    this.cameraStreamManager = null;
    this.baseUrl = process.env.GO2RTC_URL || `http://${DEFAULT_HOST}:${DEFAULT_PORT}`;
    this.proc = null;
    this.ready = false;
    this.managedByUs = false;
    this.registeredMap = new Map(); // streamName -> rtspUrl signature
    this.startPromise = null;
    this.stopping = false;
  }

  attach(stateManager, cameraStreamManager) {
    this.stateManager = stateManager;
    this.cameraStreamManager = cameraStreamManager;
  }

  isReady() {
    return this.ready;
  }

  getWsBaseUrl() {
    return this.baseUrl.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:');
  }

  getStreamName(cameraId, lensRole, quality = 'hd') {
    const q = quality === 'sd' ? 'sd' : 'hd';
    const role = lensRole === 'ptz' ? 'ptz' : 'fixed';
    return `tfr_${sanitizeStreamKey(cameraId)}_${role}_${q}`;
  }

  async pingApi() {
    try {
      const r = await httpJsonRequest(this.baseUrl, '/api', 'GET', 1200);
      return r.ok;
    } catch {
      return false;
    }
  }

  async waitForApi(maxWaitMs = 5000) {
    const start = Date.now();
    while (Date.now() - start < maxWaitMs) {
      if (await this.pingApi()) return true;
      await new Promise((r) => setTimeout(r, 180));
    }
    return false;
  }

  async start() {
    if (this.startPromise) return this.startPromise;

    this.startPromise = (async () => {
      // 1. Zaten çalışan bir go2rtc (harici GO2RTC_URL veya önceki servis) varsa ona bağlan
      if (await this.pingApi()) {
        this.ready = true;
        console.log(`[go2rtc] Mevcut servise bağlandı: ${this.baseUrl}`);
        await this.syncAllCameras();
        return true;
      }

      // 2. Harici URL verilmemişse yerel binary'yi başlat
      if (process.env.GO2RTC_URL) {
        console.warn(`[go2rtc] Harici GO2RTC_URL (${this.baseUrl}) erişilemiyor; MJPEG yedeği aktif.`);
        this.ready = false;
        return false;
      }

      const binPath = findGo2rtcBinary();
      if (!binPath) {
        console.log('[go2rtc] Binary bulunamadı (bin/go2rtc); dahili FFmpeg MJPEG yedeği kullanılacak.');
        this.ready = false;
        return false;
      }

      const dataDir = path.dirname(RUNTIME_CONFIG_PATH);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const runtimeYaml = [
        'api:',
        `  listen: "${DEFAULT_HOST}:${DEFAULT_PORT}"`,
        'rtsp:',
        `  listen: "${DEFAULT_HOST}:${DEFAULT_RTSP_PORT}"`,
        'webrtc:',
        '  listen: ""',
        'log:',
        '  level: warn',
        '',
      ].join('\n');
      fs.writeFileSync(RUNTIME_CONFIG_PATH, runtimeYaml, 'utf8');

      try {
        const proc = spawn(binPath, ['-c', RUNTIME_CONFIG_PATH], {
          windowsHide: true,
          stdio: ['ignore', 'pipe', 'pipe'],
        });
        this.proc = proc;
        this.managedByUs = true;

        proc.stderr.on('data', (d) => {
          const line = d.toString().trim();
          if (line && /err|fatal|panic/i.test(line)) {
            console.warn(`[go2rtc] ${line.slice(0, 180)}`);
          }
        });

        proc.on('exit', (code) => {
          if (this.proc === proc) {
            this.proc = null;
          }
          this.ready = false;
          this.registeredMap.clear();
          if (!this.stopping) {
            console.warn(`[go2rtc] Süreç sonlandı (kod: ${code}); MJPEG yedeği devrede.`);
          }
        });

        const ok = await this.waitForApi(5000);
        this.ready = ok;
        if (ok) {
          console.log(`[go2rtc] Başlatıldı (${path.basename(binPath)}) → ${this.baseUrl} (MSE düşük gecikme aktif)`);
          await this.syncAllCameras();
        } else {
          console.warn('[go2rtc] Başlatma zaman aşımı; MJPEG yedeği devrede.');
        }
        return ok;
      } catch (err) {
        console.warn(`[go2rtc] Başlatılamadı: ${err.message}; MJPEG yedeği devrede.`);
        this.ready = false;
        return false;
      }
    })();

    return this.startPromise;
  }

  /**
   * Belirli bir kamera + lens + kalite için go2rtc akışını dinamik olarak kaydeder/günceller.
   */
  async ensureStreamRegistered(cameraId, lensRole, quality = 'hd') {
    if (!this.ready || !this.cameraStreamManager) return null;

    const cam = this.cameraStreamManager.getCamera(cameraId);
    if (!this.cameraStreamManager.isLiveCamera(cam)) return null;
    if (!cam.lenses?.some((l) => l.role === lensRole)) return null;

    const rtspUrl = await this.cameraStreamManager.resolveRtspUrl(cameraId, lensRole, quality);
    if (!rtspUrl) return null;

    const streamName = this.getStreamName(cameraId, lensRole, quality);
    if (this.registeredMap.get(streamName) === rtspUrl) {
      return streamName;
    }

    // 1. kaynak: Ham RTSP (sıfır transcode, H.265 destekleyen tarayıcıda ~0 CPU)
    // 2. kaynak: Otomatik H.264 fallback (yalnızca H.265 desteklemeyen tarayıcı bağlanırsa devreye girer)
    const fallbackSrc = `ffmpeg:${streamName}#video=h264`;
    const qs =
      `name=${encodeURIComponent(streamName)}` +
      `&src=${encodeURIComponent(rtspUrl)}` +
      `&src=${encodeURIComponent(fallbackSrc)}`;

    try {
      const r = await httpJsonRequest(this.baseUrl, `/api/streams?${qs}`, 'PUT', 3000);
      if (r.ok) {
        this.registeredMap.set(streamName, rtspUrl);
        return streamName;
      }
      console.warn(`[go2rtc] Stream kaydı başarısız (${streamName}): HTTP ${r.status} ${r.body.trim()}`);
    } catch (err) {
      console.warn(`[go2rtc] Stream kayıt hatası (${streamName}): ${err.message}`);
    }
    return null;
  }

  /**
   * Tüm aktif canlı kameraları go2rtc'ye senkronize eder (/admin değişikliklerinde otomatik çağrılır).
   */
  async syncAllCameras() {
    if (!this.ready || !this.stateManager || !this.cameraStreamManager) return;
    const cameras = Array.isArray(this.stateManager.cameras) ? this.stateManager.cameras : [];
    const desiredNames = new Set();

    for (const cam of cameras) {
      if (!this.cameraStreamManager.isLiveCamera(cam)) continue;
      for (const lens of cam.lenses || []) {
        for (const q of ['hd', 'sd']) {
          const name = await this.ensureStreamRegistered(cam.id, lens.role, q);
          if (name) desiredNames.add(name);
        }
      }
    }

    // Artık mevcut olmayan / gizlenen / temsili moda alınan kameraların akışlarını temizle
    for (const existingName of [...this.registeredMap.keys()]) {
      if (!desiredNames.has(existingName)) {
        try {
          await httpJsonRequest(
            this.baseUrl,
            `/api/streams?src=${encodeURIComponent(existingName)}`,
            'DELETE',
            2000
          );
        } catch {}
        this.registeredMap.delete(existingName);
      }
    }
  }

  async invalidateCamera(cameraId) {
    const prefix = `tfr_${sanitizeStreamKey(cameraId)}_`;
    for (const name of [...this.registeredMap.keys()]) {
      if (name.startsWith(prefix)) {
        this.registeredMap.delete(name);
        if (this.ready) {
          try {
            await httpJsonRequest(this.baseUrl, `/api/streams?src=${encodeURIComponent(name)}`, 'DELETE', 2000);
          } catch {}
        }
      }
    }
    if (this.ready) {
      await this.syncAllCameras();
    }
  }

  async shutdown() {
    this.stopping = true;
    this.ready = false;
    this.registeredMap.clear();
    if (this.proc && this.managedByUs) {
      try {
        this.proc.kill('SIGTERM');
      } catch {}
      this.proc = null;
    }
  }
}

export const go2rtcManager = new Go2rtcManager();
