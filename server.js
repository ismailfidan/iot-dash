import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import {
  ADMIN_COOKIE_NAME,
  COOKIE_NAME,
  createSessionToken,
  requireAdminAuth,
  requireAuth,
  verifyAdminPanelCredentials,
  verifyCredentials,
  verifySessionToken,
} from './src/security/auth.js';
import { stateManager } from './src/state/stateManager.js';
import { setupWebSockets } from './src/ws/wsHandler.js';
import {
  getWeatherSnapshot,
  invalidateWeatherCache,
  searchWeatherLocations,
} from './src/services/weatherService.js';
import { esp32Manager } from './src/services/esp32Manager.js';
import { cameraStreamManager } from './src/camera/cameraStreamManager.js';
import { go2rtcManager } from './src/camera/go2rtcManager.js';
import { deckAgentManager } from './src/services/deckAgentManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DECK_ICONS_DIR = path.join(__dirname, 'data', 'deck-icons');
const PORT = Number(process.env.PORT) || 3004;
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const USE_HTTPS = process.env.FORCE_HTTPS === 'true';

// Üst düzey HTTP güvenlik başlıkları (CSP dahil, harici script/CDN engelli)
// Not: Yerel ağ / Tailscale HTTP erişiminde alt kaynakların HTTPS'e zorlanmaması için upgradeInsecureRequests kapalıdır.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        mediaSrc: ["'self'", 'blob:'],
        connectSrc: ["'self'", 'ws:', 'wss:'],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests: USE_HTTPS ? [] : null,
      },
    },
    crossOriginOpenerPolicy: USE_HTTPS,
    originAgentCluster: USE_HTTPS,
    crossOriginEmbedderPolicy: false,
    hsts: USE_HTTPS,
  })
);

app.use(cookieParser());

// Görsel sihirli bayt (magic bytes) doğrulaması: gerçek PNG/JPG/WebP olmayan dosyaları reddet
function detectImageExtFromBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 32 || buf.length > 1024 * 1024) return null;
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

// Stream Deck özel tuş ikonu (PNG/JPG/WebP) yükleme — sadece bu rota için 1.5 MB gövde izni
app.post(
  '/api/admin/deck/upload-icon',
  requireAdminAuth,
  express.json({ limit: '1500kb' }),
  (req, res) => {
    const rawDataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl.trim() : '';
    const match = rawDataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return res.status(400).json({ error: 'Yalnızca PNG, JPG veya WebP görsel yüklenebilir.' });
    }

    const buf = Buffer.from(match[2], 'base64');
    if (buf.length < 32 || buf.length > 1024 * 1024) {
      return res.status(400).json({ error: 'Görsel boyutu 1 MB sınırını aşamaz.' });
    }

    const ext = detectImageExtFromBuffer(buf);
    if (!ext) {
      return res.status(400).json({ error: 'Geçersiz görsel dosyası (PNG/JPG/WebP imzası doğrulanamadı).' });
    }

    try {
      if (!fs.existsSync(DECK_ICONS_DIR)) {
        fs.mkdirSync(DECK_ICONS_DIR, { recursive: true });
      }
      const filename = `icon_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(DECK_ICONS_DIR, filename), buf);
      return res.status(201).json({ ok: true, iconUrl: `/deck-icons/${filename}` });
    } catch {
      return res.status(500).json({ error: 'Görsel diske kaydedilemedi.' });
    }
  }
);

// Tam sistem yedeğini içe aktar (admin-config + layout + özel deck ikonları) — 12 MB gövde izni
app.post(
  '/api/admin/backup/import',
  requireAdminAuth,
  express.json({ limit: '12mb' }),
  (req, res) => {
    const payload = req.body;
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ error: 'Geçersiz JSON yedek gövdesi.' });
    }

    let importedIcons = 0;
    if (payload.deckIcons && typeof payload.deckIcons === 'object' && !Array.isArray(payload.deckIcons)) {
      try {
        if (!fs.existsSync(DECK_ICONS_DIR)) {
          fs.mkdirSync(DECK_ICONS_DIR, { recursive: true });
        }
        const entries = Object.entries(payload.deckIcons).slice(0, 80);
        for (const [rawName, rawDataUrl] of entries) {
          if (typeof rawName !== 'string' || typeof rawDataUrl !== 'string') continue;
          const safeName = path.basename(rawName.trim());
          if (!/^[a-zA-Z0-9_-]{4,64}\.(png|jpg|jpeg|webp)$/i.test(safeName)) continue;
          const match = rawDataUrl.trim().match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
          if (!match) continue;
          const buf = Buffer.from(match[2], 'base64');
          const ext = detectImageExtFromBuffer(buf);
          if (!ext) continue;
          fs.writeFileSync(path.join(DECK_ICONS_DIR, safeName), buf);
          importedIcons += 1;
        }
      } catch (err) {
        console.error('[BackupImport] Özel ikonlar yazılırken hata:', err?.message || err);
      }
    }

    const result = stateManager.importBackupBundle(
      payload,
      `admin:${req.adminUser?.sub || 'sysadmin'}:import`
    );
    if (!result.ok) {
      return res.status(400).json({ error: result.error || 'Yedek içe aktarılamadı.' });
    }

    invalidateWeatherCache();
    go2rtcManager.syncAllCameras().catch(() => {});
    return res.json({
      ok: true,
      counts: result.counts,
      importedIcons,
      adminSnapshot: result.adminSnapshot,
    });
  }
);

app.use(express.json({ limit: '16kb' }));

// Brute-force koruması: Giriş denemeleri için sıkı rate limit
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Çok fazla başarısız giriş denemesi. Lütfen 15 dakika sonra tekrar deneyin.' },
});

// Genel API rate limit (canlı kamera MJPEG akışı ve PTZ hareketleri kendi oturum korumasıyla muaf tutulur)
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path.startsWith('/cameras/'),
});

const deckInstallLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Çok fazla ajan kurulum isteği. Lütfen birkaç dakika sonra tekrar deneyin.' },
});

function resolveRequestBaseUrls(req) {
  const isHttps = req.headers['x-forwarded-proto'] === 'https' || req.secure;
  const httpProto = isHttps ? 'https' : 'http';
  const wsProto = isHttps ? 'wss' : 'ws';
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return {
    httpBase: `${httpProto}://${host}`,
    wsUrl: `${wsProto}://${host}/ws/agent`,
  };
}

app.use('/api/', apiLimiter);

// --- Kimlik Doğrulama Rotaları ---
app.post('/api/auth/login', authLimiter, (req, res) => {
  const { username, password } = req.body || {};

  if (!verifyCredentials(username, password)) {
    return res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı.' });
  }

  const token = createSessionToken(username, 'dashboard');
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD && USE_HTTPS,
    maxAge: 1000 * 60 * 60 * 24 * 30, // 30 gün (tablet/duvar ekranı sürekli açık kalır)
    path: '/',
  });

  return res.json({ ok: true, user: username });
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, { path: '/' });
  return res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const token = req.cookies?.[COOKIE_NAME];
  const session = verifySessionToken(token, 'dashboard');
  if (!session) {
    return res.status(401).json({ authenticated: false });
  }
  return res.json({ authenticated: true, user: session.sub });
});

// --- Bağımsız /admin Yönetim Paneli Kimlik Doğrulama Rotaları ---
app.post('/api/admin/login', authLimiter, (req, res) => {
  const { username, password } = req.body || {};

  if (!verifyAdminPanelCredentials(username, password)) {
    return res.status(401).json({ error: 'Yönetici kullanıcı adı veya şifre hatalı.' });
  }

  const token = createSessionToken(username, 'admin');
  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD && USE_HTTPS,
    maxAge: 1000 * 60 * 60 * 12,
    path: '/',
  });

  return res.json({ ok: true, user: username });
});

app.post('/api/admin/logout', (req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, { path: '/' });
  return res.json({ ok: true });
});

app.get('/api/admin/me', (req, res) => {
  const token = req.cookies?.[ADMIN_COOKIE_NAME];
  const session = verifySessionToken(token, 'admin');
  if (!session) {
    return res.status(401).json({ authenticated: false });
  }
  return res.json({ authenticated: true, user: session.sub });
});

// --- Korumalı /admin Yönetim API'leri ---
app.get('/api/health', (req, res) => {
  const remoteIp = req.socket?.remoteAddress || '';
  const isLoopback = remoteIp === '127.0.0.1' || remoteIp === '::1' || remoteIp === '::ffff:127.0.0.1';
  if (!isLoopback) {
    return res.json({ ok: true });
  }
  return res.json({
    ok: true,
    pid: process.pid,
    uptimeSec: Math.floor(process.uptime()),
    configUpdatedAt: stateManager.configUpdatedAt,
    counts: stateManager.getRecordCounts(),
  });
});

app.get('/api/admin/config', requireAdminAuth, (req, res) => {
  return res.json(stateManager.getAdminSnapshot());
});

app.get('/api/admin/backup/export', requireAdminAuth, (req, res) => {
  const bundle = stateManager.exportBackupBundle();
  const deckIcons = {};
  try {
    if (fs.existsSync(DECK_ICONS_DIR)) {
      const files = fs
        .readdirSync(DECK_ICONS_DIR)
        .filter((f) => /^[a-zA-Z0-9_-]{4,64}\.(png|jpg|jpeg|webp)$/i.test(f))
        .slice(0, 80);
      for (const file of files) {
        const fullPath = path.join(DECK_ICONS_DIR, file);
        const stat = fs.statSync(fullPath);
        if (!stat.isFile() || stat.size < 32 || stat.size > 1024 * 1024) continue;
        const buf = fs.readFileSync(fullPath);
        const ext = detectImageExtFromBuffer(buf);
        if (!ext) continue;
        const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
        deckIcons[file] = `data:${mime};base64,${buf.toString('base64')}`;
      }
    }
  } catch (err) {
    console.error('[BackupExport] Özel ikonlar okunurken hata:', err?.message || err);
  }

  bundle.deckIcons = deckIcons;
  bundle.counts = {
    ...bundle.counts,
    deckIcons: Object.keys(deckIcons).length,
  };

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="tfr-iot-yedek-${stamp}.json"`);
  return res.send(JSON.stringify(bundle, null, 2));
});

app.put('/api/admin/settings', requireAdminAuth, (req, res) => {
  const result = stateManager.updateSettings(req.body || {}, `admin:${req.adminUser?.sub || 'sysadmin'}`);
  if (!result) {
    return res.status(400).json({ error: 'Geçersiz ayar parametreleri.' });
  }
  return res.json(result);
});

app.put('/api/admin/widgets', requireAdminAuth, (req, res) => {
  const result = stateManager.updateWidgetConfig(req.body || {}, `admin:${req.adminUser?.sub || 'sysadmin'}`);
  if (!result) {
    return res.status(400).json({ error: 'Geçersiz widget ayarları.' });
  }
  invalidateWeatherCache();
  return res.json(result);
});

app.get('/api/admin/weather/geocode', requireAdminAuth, async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) {
    return res.json({ results: [] });
  }
  const results = await searchWeatherLocations(q);
  return res.json({ results });
});

app.get('/api/admin/weather/preview', requireAdminAuth, async (req, res) => {
  const baseWeather = stateManager.settings?.widgets?.weather || {};
  const override = {
    location: req.query.location ? String(req.query.location) : baseWeather.location,
    lat: req.query.lat !== undefined ? Number(req.query.lat) : baseWeather.lat,
    lon: req.query.lon !== undefined ? Number(req.query.lon) : baseWeather.lon,
    timezone: req.query.timezone ? String(req.query.timezone) : baseWeather.timezone,
    refreshMinutes: baseWeather.refreshMinutes,
  };
  const data = await getWeatherSnapshot(true, override);
  return res.json(data);
});

app.post('/api/admin/spaces', requireAdminAuth, (req, res) => {
  const result = stateManager.createSpace(req.body || {}, `admin:${req.adminUser?.sub || 'sysadmin'}`);
  if (!result) {
    return res.status(400).json({ error: 'Oda adı zorunludur.' });
  }
  return res.status(201).json(result);
});

app.put('/api/admin/spaces/:spaceId', requireAdminAuth, (req, res) => {
  const result = stateManager.updateSpace(
    req.params.spaceId,
    req.body || {},
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(404).json({ error: 'Oda bulunamadı.' });
  }
  return res.json(result);
});

app.delete('/api/admin/spaces/:spaceId', requireAdminAuth, (req, res) => {
  const result = stateManager.deleteSpace(req.params.spaceId, `admin:${req.adminUser?.sub || 'sysadmin'}`);
  if (!result) {
    return res.status(404).json({ error: 'Oda bulunamadı.' });
  }
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }
  return res.json(result);
});

app.post('/api/admin/spaces/:spaceId/devices', requireAdminAuth, (req, res) => {
  const result = stateManager.createDevice(
    req.params.spaceId,
    req.body || {},
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(400).json({ error: 'Oda bulunamadı veya cihaz adı geçersiz.' });
  }
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }
  return res.status(201).json(result);
});

app.put('/api/admin/spaces/:spaceId/devices/:deviceId', requireAdminAuth, (req, res) => {
  const result = stateManager.updateDeviceConfig(
    req.params.spaceId,
    req.params.deviceId,
    req.body || {},
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(404).json({ error: 'Oda veya cihaz bulunamadı.' });
  }
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }
  return res.json(result);
});

app.delete('/api/admin/spaces/:spaceId/devices/:deviceId', requireAdminAuth, (req, res) => {
  const result = stateManager.deleteDevice(
    req.params.spaceId,
    req.params.deviceId,
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(404).json({ error: 'Oda veya cihaz bulunamadı.' });
  }
  return res.json(result);
});

app.post('/api/admin/scenes', requireAdminAuth, (req, res) => {
  const result = stateManager.createScene(req.body || {}, `admin:${req.adminUser?.sub || 'sysadmin'}`);
  if (!result) {
    return res.status(400).json({ error: 'Senaryo adı zorunludur.' });
  }
  return res.status(201).json(result);
});

app.put('/api/admin/scenes/:sceneId', requireAdminAuth, (req, res) => {
  const result = stateManager.updateScene(
    req.params.sceneId,
    req.body || {},
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(404).json({ error: 'Senaryo bulunamadı.' });
  }
  return res.json(result);
});

app.delete('/api/admin/scenes/:sceneId', requireAdminAuth, (req, res) => {
  const result = stateManager.deleteScene(
    req.params.sceneId,
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(404).json({ error: 'Senaryo bulunamadı.' });
  }
  return res.json(result);
});

app.put('/api/admin/scenes-order', requireAdminAuth, (req, res) => {
  const { sceneIds } = req.body || {};
  const result = stateManager.reorderScenes(sceneIds, `admin:${req.adminUser?.sub || 'sysadmin'}`);
  if (!result) {
    return res.status(400).json({ error: 'Geçersiz sıralama listesi.' });
  }
  return res.json(result);
});

// --- Korumalı /admin Güvenlik Kameraları API'leri ---
app.post('/api/admin/cameras', requireAdminAuth, (req, res) => {
  const result = stateManager.createCamera(req.body || {}, `admin:${req.adminUser?.sub || 'sysadmin'}`);
  if (!result) {
    return res.status(400).json({ error: 'Kamera adı zorunludur.' });
  }
  go2rtcManager.syncAllCameras().catch(() => {});
  return res.status(201).json(result);
});

app.put('/api/admin/cameras-order', requireAdminAuth, (req, res) => {
  const { cameraIds } = req.body || {};
  const result = stateManager.reorderCameras(cameraIds, `admin:${req.adminUser?.sub || 'sysadmin'}`);
  if (!result) {
    return res.status(400).json({ error: 'Geçersiz kamera sıralama listesi.' });
  }
  return res.json(result);
});

app.put('/api/admin/cameras/:cameraId', requireAdminAuth, (req, res) => {
  const result = stateManager.updateCamera(
    req.params.cameraId,
    req.body || {},
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(404).json({ error: 'Kamera bulunamadı veya bilgiler geçersiz.' });
  }
  cameraStreamManager.invalidateCamera(req.params.cameraId);
  go2rtcManager.invalidateCamera(req.params.cameraId).catch(() => {});
  return res.json(result);
});

app.delete('/api/admin/cameras/:cameraId', requireAdminAuth, (req, res) => {
  const result = stateManager.deleteCamera(
    req.params.cameraId,
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(404).json({ error: 'Kamera bulunamadı.' });
  }
  cameraStreamManager.invalidateCamera(req.params.cameraId);
  go2rtcManager.invalidateCamera(req.params.cameraId).catch(() => {});
  return res.json(result);
});

// --- Korumalı /admin Stream Deck (PC & Tuş) Yönetimi API'leri ---
app.post('/api/admin/deck/pcs', requireAdminAuth, (req, res) => {
  const result = stateManager.createDeckPc(req.body || {}, `admin:${req.adminUser?.sub || 'sysadmin'}`);
  if (!result) {
    return res.status(400).json({ error: 'Bilgisayar adı zorunludur.' });
  }
  return res.status(201).json(result);
});

app.put('/api/admin/deck/pcs/:pcId', requireAdminAuth, (req, res) => {
  const result = stateManager.updateDeckPc(
    req.params.pcId,
    req.body || {},
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(404).json({ error: 'Bilgisayar bulunamadı.' });
  }
  return res.json(result);
});

app.delete('/api/admin/deck/pcs/:pcId', requireAdminAuth, (req, res) => {
  deckAgentManager.disconnectPc(req.params.pcId);
  const result = stateManager.deleteDeckPc(req.params.pcId, `admin:${req.adminUser?.sub || 'sysadmin'}`);
  if (!result) {
    return res.status(404).json({ error: 'Bilgisayar bulunamadı.' });
  }
  return res.json(result);
});

app.post('/api/admin/deck/pcs/:pcId/rotate-token', requireAdminAuth, (req, res) => {
  deckAgentManager.disconnectPc(req.params.pcId);
  const result = stateManager.regenerateDeckPcToken(
    req.params.pcId,
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(404).json({ error: 'Bilgisayar bulunamadı.' });
  }
  return res.json(result);
});

app.get('/api/admin/deck/pcs/:pcId/apps', requireAdminAuth, (req, res) => {
  const pc = stateManager.getDeckPcRaw(req.params.pcId);
  if (!pc) {
    return res.status(404).json({ error: 'Bilgisayar bulunamadı.' });
  }
  const runtime = deckAgentManager.getRuntimeInfo(pc.id);
  return res.json({
    pcId: pc.id,
    online: runtime.online,
    hostname: runtime.hostname,
    apps: deckAgentManager.getDiscoveredApps(pc.id),
  });
});

app.post('/api/admin/deck/pcs/:pcId/rescan', requireAdminAuth, (req, res) => {
  const pc = stateManager.getDeckPcRaw(req.params.pcId);
  if (!pc) {
    return res.status(404).json({ error: 'Bilgisayar bulunamadı.' });
  }
  const sent = deckAgentManager.requestRescan(pc.id);
  if (!sent) {
    return res.status(503).json({ error: 'Bilgisayar ajanı çevrimdışı.' });
  }
  return res.json({ ok: true });
});

app.post('/api/admin/deck/pcs/:pcId/browse', requireAdminAuth, async (req, res) => {
  const pc = stateManager.getDeckPcRaw(req.params.pcId);
  if (!pc) {
    return res.status(404).json({ error: 'Bilgisayar bulunamadı.' });
  }
  const mode = req.body?.mode === 'folder' ? 'folder' : 'file';
  const initialPath = typeof req.body?.initialPath === 'string' ? req.body.initialPath : '';
  const result = await deckAgentManager.browsePathOnPc(pc.id, mode, initialPath);
  return res.status(result.status || (result.ok ? 200 : 500)).json(result);
});

app.get('/api/admin/deck/pcs/:pcId/agent-script', requireAdminAuth, (req, res) => {
  const pc = stateManager.getDeckPcRaw(req.params.pcId);
  if (!pc) {
    return res.status(404).json({ error: 'Bilgisayar bulunamadı.' });
  }
  const { wsUrl } = resolveRequestBaseUrls(req);
  const script = deckAgentManager.buildAgentScriptForPc(pc, wsUrl);
  const safeName = pc.id.replace(/[^a-zA-Z0-9_-]/g, '_');

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="tfr-deck-agent-${safeName}.ps1"`);
  return res.send(script);
});

app.get('/api/admin/deck/pcs/:pcId/installer-cmd', requireAdminAuth, (req, res) => {
  const pc = stateManager.getDeckPcRaw(req.params.pcId);
  if (!pc) {
    return res.status(404).json({ error: 'Bilgisayar bulunamadı.' });
  }
  const { httpBase } = resolveRequestBaseUrls(req);
  const cmdScript = deckAgentManager.buildCmdInstallerForPc(pc, httpBase);
  const safeName = (pc.name || pc.id)
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || pc.id.replace(/[^a-zA-Z0-9_-]/g, '_');

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="TFR-Deck-Kur-${safeName}.cmd"`);
  return res.send(cmdScript);
});

// Token korumalı uzaktan tek satır hızlı kurulum & .ps1 indirme uçları (yeni PC'de oturum açmadan çalışır)
app.get('/api/deck/agent-download/:pcId', deckInstallLimiter, (req, res) => {
  const token = typeof req.query?.token === 'string' ? req.query.token.trim() : '';
  const pc = stateManager.findDeckPcByToken(token);
  if (!pc || pc.id !== req.params.pcId) {
    return res.status(401).type('text/plain; charset=utf-8').send('Yetkisiz ajan indirme isteği.');
  }
  const { wsUrl } = resolveRequestBaseUrls(req);
  const script = deckAgentManager.buildAgentScriptForPc(pc, wsUrl);
  res.setHeader('Cache-Control', 'no-store');
  return res.type('text/plain; charset=utf-8').send(script);
});

app.get('/api/deck/install/:pcId', deckInstallLimiter, (req, res) => {
  const token = typeof req.query?.token === 'string' ? req.query.token.trim() : '';
  const pc = stateManager.findDeckPcByToken(token);
  if (!pc || pc.id !== req.params.pcId) {
    return res.status(401).type('text/plain; charset=utf-8').send('Write-Error "Yetkisiz kurulum tokeni."');
  }
  const rawMode = String(req.query?.mode || 'install').toLowerCase();
  const mode = rawMode === 'once' || rawMode === 'uninstall' ? rawMode : 'install';
  const { httpBase } = resolveRequestBaseUrls(req);
  const script = deckAgentManager.buildQuickInstallScriptForPc(pc, httpBase, mode);
  res.setHeader('Cache-Control', 'no-store');
  return res.type('text/plain; charset=utf-8').send(script);
});

app.put('/api/admin/deck/grid', requireAdminAuth, (req, res) => {
  const result = stateManager.updateDeckGridSettings(
    req.body || {},
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(400).json({ error: 'Geçersiz grid parametreleri.' });
  }
  return res.json(result);
});

app.post('/api/admin/deck/pcs/:pcId/keys', requireAdminAuth, (req, res) => {
  const result = stateManager.createDeckKey(
    req.params.pcId,
    req.body || {},
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(400).json({ error: 'Bilgisayar bulunamadı veya tuş adı geçersiz.' });
  }
  return res.status(201).json(result);
});

app.post('/api/admin/deck/pcs/:pcId/keys-batch', requireAdminAuth, (req, res) => {
  const items = Array.isArray(req.body?.keys) ? req.body.keys : [];
  if (items.length === 0) {
    return res.status(400).json({ error: 'Eklenecek en az bir hazır kontrol seçmelisiniz.' });
  }
  const result = stateManager.createDeckKeysBatch(
    req.params.pcId,
    items,
    `admin:${req.adminUser?.sub || 'sysadmin'}`,
    req.body?.parentFolderId || ''
  );
  if (!result) {
    return res.status(404).json({ error: 'Bilgisayar veya klasör bulunamadı.' });
  }
  return res.status(201).json(result);
});

app.put('/api/admin/deck/pcs/:pcId/keys-order', requireAdminAuth, (req, res) => {
  const { keyIds, parentFolderId } = req.body || {};
  const result = stateManager.reorderDeckKeys(
    req.params.pcId,
    keyIds,
    `admin:${req.adminUser?.sub || 'sysadmin'}`,
    parentFolderId || ''
  );
  if (!result) {
    return res.status(400).json({ error: 'Geçersiz tuş sıralama listesi.' });
  }
  return res.json(result);
});

app.put('/api/admin/deck/pcs/:pcId/keys/:keyId', requireAdminAuth, (req, res) => {
  const result = stateManager.updateDeckKey(
    req.params.pcId,
    req.params.keyId,
    req.body || {},
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(404).json({ error: 'Bilgisayar veya tuş bulunamadı.' });
  }
  return res.json(result);
});

app.delete('/api/admin/deck/pcs/:pcId/keys/:keyId', requireAdminAuth, (req, res) => {
  const result = stateManager.deleteDeckKey(
    req.params.pcId,
    req.params.keyId,
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(404).json({ error: 'Bilgisayar veya tuş bulunamadı.' });
  }
  return res.json(result);
});

app.post('/api/admin/deck/pcs/:pcId/keys/:keyId/test', requireAdminAuth, async (req, res) => {
  const result = await deckAgentManager.triggerKey(req.params.pcId, req.params.keyId);
  return res.status(result.status || (result.ok ? 200 : 500)).json(result);
});

// --- Korumalı /admin ESP32 Donanım & Keşif API'leri ---
app.get('/api/admin/esp32/status', requireAdminAuth, (req, res) => {
  return res.json(esp32Manager.getStatusSnapshot());
});

app.post('/api/admin/esp32/scan/start', requireAdminAuth, (req, res) => {
  const durationSec = Math.max(15, Math.min(120, Number(req.body?.durationSec) || 60));
  const scan = esp32Manager.startScan(durationSec * 1000);
  return res.json({ ok: true, scan, status: esp32Manager.getStatusSnapshot() });
});

app.post('/api/admin/esp32/scan/stop', requireAdminAuth, (req, res) => {
  const scan = esp32Manager.stopScan(true);
  return res.json({ ok: true, scan, status: esp32Manager.getStatusSnapshot() });
});

app.post('/api/admin/esp32/scan/simulate', requireAdminAuth, (req, res) => {
  const model = typeof req.body?.model === 'string' ? req.body.model : 'ESP32 C3 MINI';
  const node = esp32Manager.simulateDiscover(model);
  return res.status(201).json({ ok: true, node, status: esp32Manager.getStatusSnapshot() });
});

app.delete('/api/admin/esp32/discovered/:mac', requireAdminAuth, (req, res) => {
  esp32Manager.removeDiscovered(req.params.mac);
  return res.json({ ok: true, status: esp32Manager.getStatusSnapshot() });
});

app.post('/api/admin/esp32/assign', requireAdminAuth, (req, res) => {
  const { spaceId, macAddress, model } = req.body || {};
  if (typeof spaceId !== 'string' || typeof macAddress !== 'string') {
    return res.status(400).json({ error: 'Oda ve MAC adresi zorunludur.' });
  }
  const result = esp32Manager.assignNodeToSpace(spaceId, macAddress, model);
  if (!result || result.error) {
    return res.status(400).json({ error: result?.error || 'Eşleştirme başarısız.' });
  }
  return res.json({ ...result, esp32: esp32Manager.getStatusSnapshot() });
});

app.post('/api/admin/esp32/push/:spaceId', requireAdminAuth, (req, res) => {
  const result = esp32Manager.pushConfigToSpace(req.params.spaceId);
  if (!result || result.error) {
    return res.status(400).json({ error: result?.error || 'Gönderim başarısız.' });
  }
  return res.json({ ...result, esp32: esp32Manager.getStatusSnapshot() });
});

app.post('/api/admin/esp32/test-pin', requireAdminAuth, (req, res) => {
  const result = esp32Manager.testPin(req.body || {});
  if (!result || result.error) {
    return res.status(400).json({ error: result?.error || 'Pin testi başarısız.' });
  }
  return res.json({ ...result, esp32: esp32Manager.getStatusSnapshot() });
});

app.post('/api/admin/esp32/ota/:spaceId', requireAdminAuth, (req, res) => {
  const result = esp32Manager.startOta(req.params.spaceId);
  if (!result || result.error) {
    return res.status(400).json({ error: result?.error || 'OTA başlatılamadı.' });
  }
  return res.json({ ...result, esp32: esp32Manager.getStatusSnapshot() });
});

app.put('/api/admin/spaces/:spaceId/sensors', requireAdminAuth, (req, res) => {
  const { sensors } = req.body || {};
  const result = stateManager.updateSpaceSensors(
    req.params.spaceId,
    sensors,
    `admin:${req.adminUser?.sub || 'sysadmin'}`
  );
  if (!result) {
    return res.status(404).json({ error: 'Oda bulunamadı.' });
  }
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }
  return res.json({ ...result, esp32: esp32Manager.getStatusSnapshot() });
});

// --- Korumalı Canlı Kamera Akışı (MJPEG) & ONVIF PTZ API'leri ---
app.get('/api/cameras/:cameraId/stream/:lensRole', requireAuth, (req, res) => {
  const { cameraId, lensRole } = req.params;
  if (lensRole !== 'fixed' && lensRole !== 'ptz') {
    return res.status(400).json({ error: 'Geçersiz lens tipi.' });
  }
  cameraStreamManager.attachClient(cameraId, lensRole, res);
});

app.get('/api/cameras/:cameraId/status', requireAuth, (req, res) => {
  const status = cameraStreamManager.getStatus(req.params.cameraId);
  if (!status) {
    return res.status(404).json({ error: 'Kamera bulunamadı.' });
  }
  return res.json({
    ...status,
    engine: go2rtcManager.isReady() ? 'go2rtc-mse' : 'mjpeg',
  });
});

app.post('/api/cameras/:cameraId/quality', requireAuth, (req, res) => {
  const quality = req.body?.quality;
  if (quality !== 'hd' && quality !== 'sd') {
    return res.status(400).json({ error: 'Geçersiz kalite değeri (hd veya sd).' });
  }
  const ok = cameraStreamManager.setQuality(req.params.cameraId, quality);
  if (!ok) {
    return res.status(404).json({ error: 'Canlı kamera bulunamadı.' });
  }
  return res.json({ ok: true, quality });
});

app.post('/api/cameras/:cameraId/restart', requireAuth, (req, res) => {
  const ok = cameraStreamManager.restartCamera(req.params.cameraId);
  if (!ok) {
    return res.status(404).json({ error: 'Canlı kamera bulunamadı.' });
  }
  return res.json({ ok: true });
});

app.post('/api/cameras/:cameraId/ptz/move', requireAuth, async (req, res) => {
  const ptz = cameraStreamManager.getPtzClient(req.params.cameraId);
  if (!ptz) {
    return res.status(404).json({ error: 'Bu kamera için PTZ desteklenmiyor veya canlı değil.' });
  }
  try {
    const { x = 0, y = 0, z = 0 } = req.body || {};
    const r = await ptz.move(x, y, z);
    return res.json({ ok: r.ok, httpStatus: r.status });
  } catch (err) {
    return res.status(502).json({ ok: false, error: err.message });
  }
});

app.post('/api/cameras/:cameraId/ptz/stop', requireAuth, async (req, res) => {
  const ptz = cameraStreamManager.getPtzClient(req.params.cameraId);
  if (!ptz) {
    return res.status(404).json({ error: 'Bu kamera için PTZ desteklenmiyor veya canlı değil.' });
  }
  try {
    const r = await ptz.stop();
    return res.json({ ok: r.ok, httpStatus: r.status });
  } catch (err) {
    return res.status(502).json({ ok: false, error: err.message });
  }
});

app.post('/api/cameras/:cameraId/ptz/preset', requireAuth, async (req, res) => {
  const ptz = cameraStreamManager.getPtzClient(req.params.cameraId);
  if (!ptz) {
    return res.status(404).json({ error: 'Bu kamera için PTZ desteklenmiyor veya canlı değil.' });
  }
  try {
    const { action = 'goto', token = '1' } = req.body || {};
    const r = action === 'set' ? await ptz.setPreset(token) : await ptz.gotoPreset(token);
    return res.json({ ok: r.ok, httpStatus: r.status });
  } catch (err) {
    return res.status(502).json({ ok: false, error: err.message });
  }
});

app.post('/api/cameras/:cameraId/ptz/home', requireAuth, async (req, res) => {
  const ptz = cameraStreamManager.getPtzClient(req.params.cameraId);
  if (!ptz) {
    return res.status(404).json({ error: 'Bu kamera için PTZ desteklenmiyor veya canlı değil.' });
  }
  try {
    const r = await ptz.gotoHome();
    return res.json({ ok: r.ok, httpStatus: r.status });
  } catch (err) {
    return res.status(502).json({ ok: false, error: err.message });
  }
});

// --- Korumalı Stream Deck Aksiyon Tetikleme & Sıralama API'si (Whitelist) ---
app.post('/api/deck/:pcId/trigger/:keyId', requireAuth, async (req, res) => {
  const result = await deckAgentManager.triggerKey(req.params.pcId, req.params.keyId);
  return res.status(result.status || (result.ok ? 200 : 500)).json(result);
});

app.post('/api/deck/:pcId/reorder', requireAuth, (req, res) => {
  const { keyIds, parentFolderId } = req.body || {};
  const result = stateManager.reorderDeckKeys(
    req.params.pcId,
    keyIds,
    `client:${req.user?.sub || 'admin'}`,
    parentFolderId || ''
  );
  if (!result) {
    return res.status(400).json({ error: 'Geçersiz tuş sıralama listesi.' });
  }
  return res.json({ ok: true, keys: result.keys });
});

// --- Korumalı State API (WebSocket fallback & ilk yükleme) ---
app.get('/api/state', requireAuth, (req, res) => {
  return res.json(stateManager.getSnapshot());
});

app.get('/api/weather', requireAuth, async (req, res) => {
  const force = req.query.refresh === '1';
  const data = await getWeatherSnapshot(force, stateManager.settings?.widgets?.weather || null);
  return res.json(data);
});

app.post('/api/devices/update', requireAuth, (req, res) => {
  const { spaceId, deviceId, patch } = req.body || {};
  if (typeof spaceId !== 'string' || typeof deviceId !== 'string' || !patch || typeof patch !== 'object') {
    return res.status(400).json({ error: 'Geçersiz parametreler.' });
  }
  const result = stateManager.updateDevice(spaceId, deviceId, patch, `http:${req.user?.sub || 'admin'}`);
  if (!result) {
    return res.status(404).json({ error: 'Cihaz bulunamadı.' });
  }
  return res.json(result);
});

app.post('/api/spaces/layout', requireAuth, (req, res) => {
  const { spaceId, items } = req.body || {};
  if (typeof spaceId !== 'string' || !Array.isArray(items)) {
    return res.status(400).json({ error: 'Geçersiz parametreler.' });
  }
  const result = stateManager.saveSpaceLayout(spaceId, items, `http:${req.user?.sub || 'admin'}`);
  if (!result) {
    return res.status(404).json({ error: 'Alan bulunamadı.' });
  }
  return res.json(result);
});

app.post('/api/spaces/reorder', requireAuth, (req, res) => {
  const { spaceId, deviceIds } = req.body || {};
  if (typeof spaceId !== 'string' || !Array.isArray(deviceIds)) {
    return res.status(400).json({ error: 'Geçersiz parametreler.' });
  }
  const result = stateManager.saveSpaceLayout(spaceId, deviceIds, `http:${req.user?.sub || 'admin'}`);
  if (!result) {
    return res.status(404).json({ error: 'Alan bulunamadı.' });
  }
  return res.json(result);
});

app.post('/api/spaces/toggle-all', requireAuth, (req, res) => {
  const { spaceId, on } = req.body || {};
  if (typeof spaceId !== 'string' || typeof on !== 'boolean') {
    return res.status(400).json({ error: 'Geçersiz parametreler.' });
  }
  const result = stateManager.toggleSpaceDevices(spaceId, on, `http:${req.user?.sub || 'admin'}`);
  if (!result) {
    return res.status(404).json({ error: 'Alan bulunamadı.' });
  }
  return res.json(result);
});

app.post('/api/scenes/apply', requireAuth, (req, res) => {
  const { sceneId } = req.body || {};
  if (typeof sceneId !== 'string') {
    return res.status(400).json({ error: 'Geçersiz senaryo.' });
  }
  const result = stateManager.applyScene(sceneId, `http:${req.user?.sub || 'admin'}`);
  if (!result) {
    return res.status(404).json({ error: 'Senaryo bulunamadı.' });
  }
  return res.json(result);
});

// Bağımsız /admin yönetim arayüzü
app.get(['/admin', '/admin/'], (req, res) => {
  return res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Stream Deck özel tuş ikonları (data/deck-icons/)
app.use(
  '/deck-icons',
  express.static(DECK_ICONS_DIR, {
    maxAge: '7d',
    dotfiles: 'deny',
  })
);

// Statik ön yüz dosyaları
app.use(
  express.static(path.join(__dirname, 'public'), {
    setHeaders(res, filePath) {
      if (filePath.endsWith('.webmanifest')) {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      } else if (
        filePath.endsWith('sw.js') ||
        filePath.endsWith('.html') ||
        filePath.endsWith('.js') ||
        filePath.endsWith('.css')
      ) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);

// HTTP + WebSocket sunucusunu başlat
const server = http.createServer(app);
// Mobil / Tailscale bağlantılarında giriş formunu doldururken 5sn keep-alive kopmasını önle
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;
setupWebSockets(server);
esp32Manager.attach(stateManager);
deckAgentManager.attach(stateManager);
cameraStreamManager.attach(stateManager);
go2rtcManager.attach(stateManager, cameraStreamManager);
go2rtcManager.start().catch(() => {});

function gracefulShutdown() {
  Promise.allSettled([cameraStreamManager.shutdown(), go2rtcManager.shutdown()]).finally(() => process.exit(0));
}
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n[IoT Dashboard] Sunucu çalışıyor: http://localhost:${PORT} (ve ağ/Tailscale IP:3004)`);
  if (!process.env.SESSION_SECRET || !process.env.ADMIN_PASSWORD) {
    console.warn('[Güvenlik Uyarısı] .env dosyası bulunamadı veya varsayılan geliştirme bilgileri kullanılıyor.');
    console.warn('  -> Varsayılan Giriş: admin / admin1234 (Üretim öncesi .env.example dosyasını .env olarak kopyalayıp değiştirin)');
  }
});
