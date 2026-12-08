import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPACES_CONFIG, SCENES_CONFIG } from '../../config/spaces.config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LAYOUT_FILE_PATH = path.join(__dirname, '../../data/layout.json');
const ADMIN_CONFIG_PATH = path.join(__dirname, '../../data/admin-config.json');

const ALLOWED_DEVICE_TYPES = ['switch', 'dimmer', 'fan', 'slider', 'climate', 'wol', 'radar'];
const ALLOWED_SIZES = ['s', 'm', 'l'];
const ALLOWED_RIGHT_CONTROLS = ['power', 'metric'];
const ALLOWED_SENSOR_MODES = ['auto', 'manual'];
const ALLOWED_WIDGET_IDS = ['widget-clock', 'widget-climate-gauge', 'widget-weather'];
const DEFAULT_MASTER_WIDGETS = ['widget-clock', 'widget-climate-gauge', 'widget-weather'];

function sanitizeWidgets(val, fallback = []) {
  if (!Array.isArray(val)) return [...fallback];
  const seen = new Set();
  const result = [];
  for (const id of val) {
    if (typeof id === 'string' && ALLOWED_WIDGET_IDS.includes(id) && !seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}

function resolveDefaultSpaceWidgets(space) {
  if (Array.isArray(space?.widgets)) {
    return sanitizeWidgets(space.widgets);
  }
  return space?.id === 'hub-main' ? [...DEFAULT_MASTER_WIDGETS] : [];
}

function sanitizeMac(val) {
  if (typeof val !== 'string') return '';
  const clean = val.trim().toUpperCase().replace(/[^0-9A-F:-]/g, '').slice(0, 17);
  return clean;
}

function sanitizeHoldTime(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 60;
  return Math.max(5, Math.min(600, Math.round(num)));
}

function hexToGlow(hex, alpha = 0.22) {
  if (typeof hex !== 'string') return `rgba(56, 189, 248, ${alpha})`;
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return `rgba(56, 189, 248, ${alpha})`;
  const num = parseInt(match[1], 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function sanitizeText(val, maxLen = 60, fallback = '') {
  if (typeof val !== 'string') return fallback;
  const clean = val.trim().slice(0, maxLen);
  return clean || fallback;
}

function sanitizeIcon(val, fallback = 'bulb') {
  if (typeof val !== 'string') return fallback;
  const clean = val.trim();
  return /^[a-zA-Z0-9_-]{1,32}$/.test(clean) ? clean : fallback;
}

function sanitizeDelay(val, allowNull = false) {
  if (allowNull && (val === null || val === undefined || val === '')) {
    return null;
  }
  const num = Number(val);
  if (!Number.isFinite(num)) return allowNull ? null : 0;
  const clamped = Math.max(0, Math.min(10, num));
  return Math.round(clamped * 10) / 10;
}

function normalizeDeviceForType(device, nextType) {
  const type = ALLOWED_DEVICE_TYPES.includes(nextType) ? nextType : 'switch';
  device.type = type;
  device.size = ALLOWED_SIZES.includes(device.size) ? device.size : 'm';
  device.rightControl = ALLOWED_RIGHT_CONTROLS.includes(device.rightControl)
    ? device.rightControl
    : type === 'switch' || type === 'wol' || type === 'radar'
      ? 'power'
      : 'metric';
  if (type === 'switch' || type === 'wol' || type === 'radar') {
    device.rightControl = 'power';
  }
  if (type === 'wol') {
    device.macAddress = sanitizeMac(device.macAddress) || '00:11:22:33:44:55';
  }
  if (type === 'radar') {
    device.sensorMode = ALLOWED_SENSOR_MODES.includes(device.sensorMode) ? device.sensorMode : 'auto';
    device.motionDetected = Boolean(device.motionDetected);
    device.holdTimeSec = sanitizeHoldTime(device.holdTimeSec);
  }

  if (type === 'dimmer' || type === 'slider') {
    device.min = typeof device.min === 'number' ? device.min : 0;
    device.max = typeof device.max === 'number' ? device.max : 100;
    device.unit = '%';
    device.value = typeof device.value === 'number' ? device.value : device.on ? 75 : 0;
    device.sliderStyle = device.size === 'l' ? 'bar' : 'surface';
  } else if (type === 'fan') {
    device.pwm = typeof device.pwm === 'number' ? device.pwm : device.on ? 50 : 0;
    device.speed = device.pwm === 0 ? 0 : device.pwm <= 35 ? 1 : device.pwm <= 70 ? 2 : 3;
    device.autoMode = Boolean(device.autoMode);
    device.sliderStyle = device.size === 'l' ? 'bar' : 'surface';
  } else if (type === 'climate') {
    device.min = typeof device.min === 'number' && device.min >= 10 ? device.min : 16;
    device.max = typeof device.max === 'number' && device.max <= 35 ? device.max : 30;
    device.targetTemp =
      typeof device.targetTemp === 'number' && device.targetTemp >= device.min && device.targetTemp <= device.max
        ? device.targetTemp
        : 22;
    device.mode = ['cool', 'heat', 'dry', 'auto'].includes(device.mode) ? device.mode : 'cool';
  }

  if (device.safetyDelaySec !== undefined && device.safetyDelaySec !== null) {
    device.safetyDelaySec = sanitizeDelay(device.safetyDelaySec, true);
  } else {
    device.safetyDelaySec = null;
  }
  return device;
}

/**
 * Merkezi Durum Yöneticisi (State Store)
 * Tüm bağlı tarayıcılar arasında anlık senkronizasyon sağlar.
 * Gelecekte ESP32 Ana Merkez (/ws/hub) bağlandığında doğrudan bu store üzerinden
 * çift yönlü (bidirectional) senkronizasyon yapılacaktır.
 */
class StateManager extends EventEmitter {
  constructor() {
    super();
    this.spaces = structuredClone(SPACES_CONFIG).map((s) => ({
      ...s,
      widgets: resolveDefaultSpaceWidgets(s),
    }));
    this.scenes = structuredClone(SCENES_CONFIG);
    this.settings = {
      safetyDelaySec: 3, // Genel güvenlik geri sayım süresi (sn, 0 = kapalı)
    };
    this.activeScene = 'home';
    this.hubConnected = false; // Gerçek ESP32 Ana Merkez bağlı mı?
    this.lastSyncAt = Date.now();
    const loadedAdminConfig = this.loadAdminConfigFromDisk();
    if (!loadedAdminConfig) {
      this.loadLayoutFromDisk();
    }
  }

  loadAdminConfigFromDisk() {
    try {
      if (!fs.existsSync(ADMIN_CONFIG_PATH)) return false;
      const raw = fs.readFileSync(ADMIN_CONFIG_PATH, 'utf8');
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return false;

      if (saved.settings && typeof saved.settings === 'object') {
        this.settings.safetyDelaySec = sanitizeDelay(saved.settings.safetyDelaySec, false);
      }

      if (Array.isArray(saved.spaces) && saved.spaces.length > 0) {
        this.spaces = saved.spaces.map((s) => ({
          ...s,
          widgets: resolveDefaultSpaceWidgets(s),
          devices: Array.isArray(s.devices)
            ? s.devices.map((d) => normalizeDeviceForType({ ...d }, d.type))
            : [],
        }));
      }
      return true;
    } catch {
      return false;
    }
  }

  saveAdminConfigToDisk() {
    try {
      const dir = path.dirname(ADMIN_CONFIG_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const payload = {
        settings: this.settings,
        spaces: this.spaces,
        updatedAt: Date.now(),
      };
      fs.writeFileSync(ADMIN_CONFIG_PATH, JSON.stringify(payload, null, 2), 'utf8');
    } catch {
      // Disk yazma hatası çalışma zamanını kesmez
    }
  }

  loadLayoutFromDisk() {
    try {
      if (!fs.existsSync(LAYOUT_FILE_PATH)) return;
      const raw = fs.readFileSync(LAYOUT_FILE_PATH, 'utf8');
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return;

      for (const space of this.spaces) {
        const items = saved[space.id];
        if (!Array.isArray(items)) continue;
        this.applySpaceLayoutItems(space, items);
      }
    } catch {
      // Bozuk veya okunamayan layout dosyasında varsayılan config ile devam et
    }
  }

  saveLayoutToDisk() {
    try {
      const dir = path.dirname(LAYOUT_FILE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const data = {};
      for (const space of this.spaces) {
        data[space.id] = space.devices.map((d) => ({
          id: d.id,
          size: d.size || 'm',
          rightControl: d.rightControl || 'metric',
        }));
      }
      fs.writeFileSync(LAYOUT_FILE_PATH, JSON.stringify(data, null, 2), 'utf8');
    } catch {
      // Disk yazma hatası olursa çalışma zamanını kesme
    }
  }

  applySpaceLayoutItems(space, items) {
    const deviceMap = new Map(space.devices.map((d) => [d.id, d]));
    const reordered = [];

    for (const entry of items) {
      const id = typeof entry === 'string' ? entry : entry?.id;
      if (!id || !deviceMap.has(id)) continue;
      const dev = deviceMap.get(id);
      deviceMap.delete(id);

      if (entry && typeof entry === 'object') {
        if (['s', 'm', 'l'].includes(entry.size)) {
          dev.size = entry.size;
          if (dev.type === 'dimmer' || dev.type === 'slider' || dev.type === 'fan') {
            dev.sliderStyle = entry.size === 'l' ? 'bar' : 'surface';
          }
        }
        if (['metric', 'power'].includes(entry.rightControl)) {
          dev.rightControl = entry.rightControl;
        }
      }
      reordered.push(dev);
    }

    for (const leftover of deviceMap.values()) {
      reordered.push(leftover);
    }
    space.devices = reordered;
  }

  getSnapshot() {
    return {
      spaces: this.spaces,
      scenes: this.scenes,
      settings: this.settings,
      activeScene: this.activeScene,
      hubConnected: this.hubConnected,
      lastSyncAt: this.lastSyncAt,
      mode: this.hubConnected ? 'live-esp32' : 'design-simulation',
    };
  }

  broadcastFullSnapshot(source = 'admin') {
    this.lastSyncAt = Date.now();
    const payload = {
      type: 'state:snapshot',
      ...this.getSnapshot(),
      source,
    };
    this.emit('state:changed', payload);
    return payload;
  }

  /**
   * Tek bir cihazın durumunu günceller ve tüm istemcilere yayınlar
   */
  updateDevice(spaceId, deviceId, patch, source = 'client') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space) return null;

    const device = space.devices.find((d) => d.id === deviceId);
    if (!device) return null;

    // Güvenli alan bazlı güncelleme (whitelist)
    if (device.type === 'radar') {
      const explicitMode =
        typeof patch.sensorMode === 'string' && ALLOWED_SENSOR_MODES.includes(patch.sensorMode)
          ? patch.sensorMode
          : null;
      if (explicitMode) {
        device.sensorMode = explicitMode;
      }
      if (typeof patch.motionDetected === 'boolean') {
        device.motionDetected = patch.motionDetected;
        if (device.sensorMode === 'auto' && typeof patch.on !== 'boolean') {
          device.on = device.motionDetected;
        }
      }
      if (typeof patch.holdTimeSec === 'number' && Number.isFinite(patch.holdTimeSec)) {
        device.holdTimeSec = sanitizeHoldTime(patch.holdTimeSec);
      }
      if (typeof patch.on === 'boolean') {
        // Otomatik moddayken güç butonuna basılırsa manuel (vavien) moda geçerek lambayı sabit aç/kapa
        if (!explicitMode && device.sensorMode === 'auto') {
          device.sensorMode = 'manual';
        }
        device.on = patch.on;
      } else if (explicitMode === 'auto') {
        device.on = Boolean(device.motionDetected);
      }
    } else if (typeof patch.on === 'boolean') {
      device.on = patch.on;
      if (device.type === 'fan') {
        if (!device.on) {
          if (device.pwm > 0) device.lastPwm = device.pwm;
          device.speed = 0;
          device.pwm = 0;
        } else if (device.pwm === 0) {
          const restored = device.lastPwm || 50;
          device.pwm = restored;
          device.speed = restored <= 35 ? 1 : restored <= 70 ? 2 : 3;
        }
      } else if (device.type === 'dimmer' || device.type === 'slider') {
        if (!device.on) {
          if (device.value > 0) device.lastValue = device.value;
          device.value = 0;
        } else if (device.value === 0) {
          device.value = device.lastValue || 80;
        }
      }
    }

    if (typeof patch.value === 'number' && Number.isFinite(patch.value)) {
      const min = device.min ?? 0;
      const max = device.max ?? 100;
      device.value = Math.max(min, Math.min(max, Math.round(patch.value)));
      device.on = device.value > 0;
    }

    if (device.type === 'fan') {
      if (typeof patch.speed === 'number' && Number.isFinite(patch.speed)) {
        const clamped = Math.max(0, Math.min(3, Math.round(patch.speed)));
        device.speed = clamped;
        device.on = clamped > 0;
        const speedToPwm = { 0: 0, 1: 30, 2: 55, 3: 90 };
        if (typeof patch.pwm !== 'number') {
          device.pwm = speedToPwm[clamped];
        }
      }
      if (typeof patch.pwm === 'number' && Number.isFinite(patch.pwm)) {
        device.pwm = Math.max(0, Math.min(100, Math.round(patch.pwm)));
        device.on = device.pwm > 0;
        if (device.pwm === 0) device.speed = 0;
        else if (device.pwm <= 35) device.speed = 1;
        else if (device.pwm <= 70) device.speed = 2;
        else device.speed = 3;
      }
    }

    if (device.type === 'climate') {
      if (typeof patch.targetTemp === 'number' && Number.isFinite(patch.targetTemp)) {
        const min = device.min ?? 16;
        const max = device.max ?? 30;
        device.targetTemp = Math.max(min, Math.min(max, Math.round(patch.targetTemp)));
        device.on = true;
      }
      if (typeof patch.mode === 'string' && ['cool', 'heat', 'dry', 'auto'].includes(patch.mode)) {
        device.mode = patch.mode;
        device.on = true;
      }
    }

    this.activeScene = null;
    this.lastSyncAt = Date.now();

    const eventPayload = {
      type: 'device:updated',
      spaceId,
      deviceId,
      device: structuredClone(device),
      source,
      timestamp: this.lastSyncAt,
    };

    this.emit('state:changed', eventPayload);
    return eventPayload;
  }

  /**
   * Belirli bir odadaki tüm cihazları tek seferde açar veya kapatır
   */
  toggleSpaceDevices(spaceId, on, source = 'client') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space) return null;

    const targetOn = Boolean(on);
    for (const device of space.devices) {
      device.on = targetOn;
      if (device.type === 'radar' && !targetOn) {
        device.motionDetected = false;
      } else if (device.type === 'fan') {
        if (!targetOn) {
          if (device.pwm > 0) device.lastPwm = device.pwm;
          device.speed = 0;
          device.pwm = 0;
        } else if (!device.pwm) {
          const restored = device.lastPwm || 50;
          device.pwm = restored;
          device.speed = restored <= 35 ? 1 : restored <= 70 ? 2 : 3;
        }
      } else if (device.type === 'dimmer' || device.type === 'slider') {
        if (!targetOn) {
          if (device.value > 0) device.lastValue = device.value;
          device.value = 0;
        } else if (!device.value) {
          device.value = device.lastValue || 80;
        }
      }
    }

    this.activeScene = null;
    this.lastSyncAt = Date.now();

    const payload = {
      type: 'space:toggled',
      spaceId,
      on: targetOn,
      devices: structuredClone(space.devices),
      source,
      timestamp: this.lastSyncAt,
    };

    this.emit('state:changed', payload);
    return payload;
  }

  /**
   * Bir odadaki cihaz kartlarının sıralamasını, boyutlarını (s/m/l) ve sağ kontrol stillerini günceller
   */
  saveSpaceLayout(spaceId, items, source = 'client') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space || !Array.isArray(items)) return null;

    this.applySpaceLayoutItems(space, items);
    this.saveLayoutToDisk();
    this.saveAdminConfigToDisk();
    this.lastSyncAt = Date.now();

    const payload = {
      type: 'space:layout',
      spaceId,
      devices: structuredClone(space.devices),
      source,
      timestamp: this.lastSyncAt,
    };

    this.emit('state:changed', payload);
    return payload;
  }

  /**
   * Geriye dönük uyumluluk: yalnızca ID dizisiyle sıralama
   */
  reorderDevices(spaceId, deviceIds, source = 'client') {
    return this.saveSpaceLayout(spaceId, deviceIds, source);
  }

  /**
   * Hazır senaryo uygular
   */
  applyScene(sceneId, source = 'client') {
    const exists = this.scenes.some((s) => s.id === sceneId);
    if (!exists) return null;

    for (const space of this.spaces) {
      for (const device of space.devices) {
        if (sceneId === 'all-off') {
          device.on = false;
          if (device.type === 'fan') {
            device.speed = 0;
            device.pwm = 0;
            device.autoMode = false;
          }
          if (device.type === 'dimmer') {
            device.value = 0;
          }
        } else if (sceneId === 'away') {
          device.on = false;
          if (device.type === 'fan') {
            device.speed = 0;
            device.pwm = 0;
          }
          if (device.type === 'slider') {
            device.value = 0; // Perde/panjur kapat
          }
        } else if (sceneId === 'night') {
          if (device.id === 'koridor-light-amb') {
            device.on = true;
            device.value = 20;
          } else if (device.id === 'gozcu-camera-power') {
            device.on = true;
          } else if (device.type === 'slider') {
            device.on = false;
            device.value = 0;
          } else {
            device.on = false;
            if (device.type === 'fan') {
              device.speed = 0;
              device.pwm = 0;
            }
          }
        } else if (sceneId === 'home') {
          if (space.id === 'hub-main' || space.id === 'mini-1' || space.id === 'mini-2' || space.id === 'mini-3') {
            if (device.type === 'dimmer') {
              device.on = true;
              device.value = 80;
            } else if (device.type === 'switch' && device.icon !== 'power') {
              device.on = true;
            } else if (device.type === 'slider') {
              device.on = true;
              device.value = 80;
            }
          }
        }
      }
    }

    this.activeScene = sceneId;
    this.lastSyncAt = Date.now();

    const payload = {
      type: 'state:snapshot',
      ...this.getSnapshot(),
      source,
    };

    this.emit('state:changed', payload);
    return payload;
  }

  /**
   * Admin: Genel sistem güvenlik ayarlarını günceller
   */
  updateSettings(patch, source = 'admin') {
    if (!patch || typeof patch !== 'object') return null;
    if (patch.safetyDelaySec !== undefined) {
      this.settings.safetyDelaySec = sanitizeDelay(patch.safetyDelaySec, false);
    }
    this.saveAdminConfigToDisk();
    return this.broadcastFullSnapshot(source);
  }

  /**
   * Admin: Yeni oda oluşturur
   */
  createSpace(data, source = 'admin') {
    if (!data || typeof data !== 'object') return null;
    const name = sanitizeText(data.name, 40);
    if (!name) return null;

    const id = `space-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const accent = /^#[0-9a-f]{6}$/i.test(String(data.accent || '').trim())
      ? String(data.accent).trim()
      : '#38bdf8';
    const nextIdx = this.spaces.length;

    const newSpace = {
      id,
      name,
      subtitle: sanitizeText(data.subtitle, 80, `Mini Merkez #${nextIdx}`),
      icon: sanitizeIcon(data.icon, 'home'),
      theme: {
        accent,
        glow: hexToGlow(accent),
      },
      node: {
        nodeId: `ESP32-MINI-${String(nextIdx).padStart(2, '0')}`,
        role: 'peer',
        model: 'ESP32 C3 MINI',
        protocol: 'ESP-NOW Peer',
        macAddress: `AA:BB:CC:00:${String(nextIdx).padStart(2, '0')}:01`,
        online: true,
        rssi: -58,
        firmware: 'v0.1-design',
      },
      sensors: {
        temperature: 22.0,
        humidity: 45,
        airQuality: 'İyi',
      },
      widgets: sanitizeWidgets(data.widgets, []),
      devices: [],
    };

    this.spaces.push(newSpace);
    this.saveAdminConfigToDisk();
    this.saveLayoutToDisk();
    return { space: structuredClone(newSpace), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Mevcut oda bilgilerini günceller
   */
  updateSpace(spaceId, patch, source = 'admin') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space || !patch || typeof patch !== 'object') return null;

    if (patch.name !== undefined) {
      const cleanName = sanitizeText(patch.name, 40);
      if (cleanName) space.name = cleanName;
    }
    if (patch.subtitle !== undefined) {
      space.subtitle = sanitizeText(patch.subtitle, 80, space.subtitle || '');
    }
    if (patch.icon !== undefined) {
      space.icon = sanitizeIcon(patch.icon, space.icon || 'home');
    }
    if (patch.accent !== undefined) {
      const hex = String(patch.accent).trim();
      if (/^#[0-9a-f]{6}$/i.test(hex)) {
        space.theme = { accent: hex, glow: hexToGlow(hex) };
      }
    }
    if (patch.widgets !== undefined) {
      space.widgets = sanitizeWidgets(patch.widgets, []);
    }

    this.saveAdminConfigToDisk();
    return { space: structuredClone(space), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Odayı siler (sistemde en az 1 oda kalması zorunludur)
   */
  deleteSpace(spaceId, source = 'admin') {
    if (this.spaces.length <= 1) return { error: 'Sistemde en az bir oda bulunmalıdır.' };
    const idx = this.spaces.findIndex((s) => s.id === spaceId);
    if (idx === -1) return null;

    this.spaces.splice(idx, 1);
    this.saveAdminConfigToDisk();
    this.saveLayoutToDisk();
    return { deletedId: spaceId, snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Belirli bir odaya yeni cihaz ekler
   */
  createDevice(spaceId, data, source = 'admin') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space || !data || typeof data !== 'object') return null;

    const name = sanitizeText(data.name, 40);
    if (!name) return null;

    const type = ALLOWED_DEVICE_TYPES.includes(data.type) ? data.type : 'switch';
    const id = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    const device = normalizeDeviceForType(
      {
        id,
        name,
        type,
        icon: sanitizeIcon(
          data.icon,
          type === 'fan'
            ? 'fan'
            : type === 'climate'
              ? 'acUnit'
              : type === 'wol'
                ? 'wol'
                : type === 'radar'
                  ? 'radar'
                  : 'bulb'
        ),
        size: ALLOWED_SIZES.includes(data.size) ? data.size : 'm',
        rightControl: ALLOWED_RIGHT_CONTROLS.includes(data.rightControl)
          ? data.rightControl
          : type === 'switch' || type === 'wol' || type === 'radar'
            ? 'power'
            : 'metric',
        macAddress: type === 'wol' ? sanitizeMac(data.macAddress) : undefined,
        sensorMode:
          type === 'radar' && ALLOWED_SENSOR_MODES.includes(data.sensorMode)
            ? data.sensorMode
            : type === 'radar'
              ? 'auto'
              : undefined,
        holdTimeSec: type === 'radar' ? sanitizeHoldTime(data.holdTimeSec) : undefined,
        motionDetected: type === 'radar' ? false : undefined,
        safetyDelaySec: sanitizeDelay(data.safetyDelaySec, true),
        on: false,
      },
      type
    );

    space.devices.push(device);
    this.saveAdminConfigToDisk();
    this.saveLayoutToDisk();
    return { device: structuredClone(device), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Cihaz adı, türü, ikonu, boyutu, sağ kontrol stili ve güvenlik süresini günceller
   */
  updateDeviceConfig(spaceId, deviceId, patch, source = 'admin') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space || !patch || typeof patch !== 'object') return null;

    const device = space.devices.find((d) => d.id === deviceId);
    if (!device) return null;

    if (patch.name !== undefined) {
      const cleanName = sanitizeText(patch.name, 40);
      if (cleanName) device.name = cleanName;
    }
    if (patch.icon !== undefined) {
      device.icon = sanitizeIcon(patch.icon, device.icon || 'bulb');
    }
    if (patch.size !== undefined && ALLOWED_SIZES.includes(patch.size)) {
      device.size = patch.size;
    }
    if (patch.rightControl !== undefined && ALLOWED_RIGHT_CONTROLS.includes(patch.rightControl)) {
      device.rightControl = patch.rightControl;
    }
    if (patch.safetyDelaySec !== undefined) {
      device.safetyDelaySec = sanitizeDelay(patch.safetyDelaySec, true);
    }
    if (patch.macAddress !== undefined) {
      device.macAddress = sanitizeMac(patch.macAddress);
    }
    if (patch.sensorMode !== undefined && ALLOWED_SENSOR_MODES.includes(patch.sensorMode)) {
      device.sensorMode = patch.sensorMode;
    }
    if (patch.holdTimeSec !== undefined) {
      device.holdTimeSec = sanitizeHoldTime(patch.holdTimeSec);
    }

    const nextType = patch.type !== undefined ? patch.type : device.type;
    normalizeDeviceForType(device, nextType);

    this.saveAdminConfigToDisk();
    this.saveLayoutToDisk();
    return { device: structuredClone(device), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Odadan bir cihazı siler
   */
  deleteDevice(spaceId, deviceId, source = 'admin') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space) return null;
    const idx = space.devices.findIndex((d) => d.id === deviceId);
    if (idx === -1) return null;

    space.devices.splice(idx, 1);
    this.saveAdminConfigToDisk();
    this.saveLayoutToDisk();
    return { deletedId: deviceId, snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Gelecekteki ESP32 Ana Merkez telemetri & tam senkronizasyon kancası
   */
  setHubConnected(connected) {
    this.hubConnected = connected;
    this.lastSyncAt = Date.now();
    this.emit('state:changed', {
      type: 'hub:status',
      hubConnected: this.hubConnected,
      lastSyncAt: this.lastSyncAt,
    });
  }
}

export const stateManager = new StateManager();
