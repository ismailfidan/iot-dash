import 'dotenv/config';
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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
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

app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());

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
    maxAge: 1000 * 60 * 60 * 12,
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
app.get('/api/admin/config', requireAdminAuth, (req, res) => {
  return res.json(stateManager.getAdminSnapshot());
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

// Statik ön yüz dosyaları
app.use(
  express.static(path.join(__dirname, 'public'), {
    setHeaders(res, filePath) {
      if (filePath.endsWith('.webmanifest')) {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      } else if (filePath.endsWith('sw.js')) {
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
