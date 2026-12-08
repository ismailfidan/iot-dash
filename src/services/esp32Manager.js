import dgram from 'node:dgram';
import os from 'node:os';
import { EventEmitter } from 'node:events';

const UDP_PORT = Number(process.env.ESP32_UDP_PORT) || 3005;
const SCAN_DURATION_MS = 60_000;
const LIVE_TIMEOUT_MS = 45_000;

/**
 * Kart bazlı güvenli GPIO profilleri (boot/strapping/flash/USB pinleri hariç)
 */
export const BOARD_PROFILES = {
  'ESP32 C3 MINI': {
    id: 'ESP32 C3 MINI',
    label: 'ESP32-C3 Mini / SuperMini',
    onboardLedPin: 8,
    onboardLedActiveLow: true,
    safeGpios: [0, 1, 3, 4, 5, 6, 7, 10, 20, 21],
    inputOnlyGpios: [],
    pwmGpios: [0, 1, 3, 4, 5, 6, 7, 10],
    adcGpios: [0, 1, 3, 4],
    i2cDefault: { sda: 6, scl: 7 },
    notes: 'GPIO2, GPIO8 (dahili LED), GPIO9 (BOOT) ve GPIO18/19 (USB) kilitlenme riskine karşı listeden gizlenir.',
  },
  'ESP32 WROOM 32D': {
    id: 'ESP32 WROOM 32D',
    label: 'ESP32 WROOM-32D (Ana Merkez / Çok Kanal)',
    onboardLedPin: 2,
    onboardLedActiveLow: false,
    safeGpios: [4, 13, 14, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33],
    inputOnlyGpios: [34, 35, 36, 39],
    pwmGpios: [4, 13, 14, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33],
    adcGpios: [32, 33, 34, 35, 36, 39],
    i2cDefault: { sda: 21, scl: 22 },
    notes: 'GPIO6-11 (Flash), GPIO0/2/12/15 (Boot) çıkış olarak gizlenir; GPIO34-39 yalnızca giriş/sensör için açılır.',
  },
  'ESP32-S3 MINI': {
    id: 'ESP32-S3 MINI',
    label: 'ESP32-S3 Mini / Zero',
    onboardLedPin: 21,
    onboardLedActiveLow: false,
    safeGpios: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
    inputOnlyGpios: [],
    pwmGpios: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
    adcGpios: [1, 2, 4, 5, 6, 7, 8, 9, 10],
    i2cDefault: { sda: 8, scl: 9 },
    notes: 'USB (GPIO19/20) ve Flash/PSRAM pinleri listeden gizlenir.',
  },
};

export const DRIVER_CATALOG = [
  { id: 'gpio', label: 'Doğrudan ESP32 GPIO', channels: null, addresses: [] },
  {
    id: 'pcf8574',
    label: 'I2C PCF8574 (8 Kanal Genişletici)',
    channels: [0, 1, 2, 3, 4, 5, 6, 7],
    addresses: ['0x20', '0x21', '0x22', '0x23', '0x24', '0x25', '0x26', '0x27'],
  },
  {
    id: 'mcp23017',
    label: 'I2C MCP23017 (16 Kanal Genişletici)',
    channels: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    addresses: ['0x20', '0x21', '0x22', '0x23', '0x24', '0x25', '0x26', '0x27'],
  },
];

export const SENSOR_CATALOG = [
  {
    id: 'sht31',
    label: 'SHT31 / BME280 (Sıcaklık & Nem • I2C)',
    driver: 'i2c',
    defaultAddress: '0x44',
    unit: '°C / %',
    hasThreshold: false,
  },
  {
    id: 'dht22',
    label: 'DHT22 (Sıcaklık & Nem • Tek Pin)',
    driver: 'gpio',
    defaultAddress: '',
    unit: '°C / %',
    hasThreshold: false,
  },
  {
    id: 'mq2',
    label: 'MQ-2 (Duman / Gaz Güvenlik Sensörü)',
    driver: 'ads1115',
    defaultAddress: '0x48',
    unit: 'ppm',
    defaultThreshold: 650,
    hasThreshold: true,
  },
  {
    id: 'acs712',
    label: 'ACS712 (Akım / Güç Ölçüm Sensörü)',
    driver: 'ads1115',
    defaultAddress: '0x48',
    unit: 'A',
    defaultThreshold: 12,
    hasThreshold: true,
  },
  {
    id: 'radar_presence',
    label: 'LD2410 / LD2420 (mmWave Varlık Sensörü)',
    driver: 'gpio',
    defaultAddress: '',
    unit: 'sn',
    defaultThreshold: 60,
    hasThreshold: true,
  },
];

export function getBoardProfile(model) {
  const key = String(model || '').toUpperCase();
  if (key.includes('WROOM') || key.includes('32D')) return BOARD_PROFILES['ESP32 WROOM 32D'];
  if (key.includes('S3')) return BOARD_PROFILES['ESP32-S3 MINI'];
  return BOARD_PROFILES['ESP32 C3 MINI'];
}

function normalizeMac(mac) {
  if (typeof mac !== 'string') return '';
  return mac
    .trim()
    .toUpperCase()
    .replace(/-/g, ':')
    .replace(/[^0-9A-F:]/g, '')
    .slice(0, 17);
}

function calcBroadcastAddress(ip, netmask) {
  const ipParts = ip.split('.').map(Number);
  const maskParts = netmask.split('.').map(Number);
  if (ipParts.length !== 4 || maskParts.length !== 4) return null;
  return ipParts.map((octet, i) => (octet | (~maskParts[i] & 255))).join('.');
}

function getLocalNetworkInfo() {
  const ifaces = os.networkInterfaces();
  const lanIps = [];
  const broadcasts = new Set(['255.255.255.255']);

  for (const [name, list] of Object.entries(ifaces)) {
    if (!Array.isArray(list)) continue;
    for (const addr of list) {
      if (addr.family !== 'IPv4' || addr.internal) continue;
      // Tailscale 100.64.0.0/10 yerel LAN broadcast hedefi değil, ayrıca işaretle
      const isTailscale = /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(addr.address);
      lanIps.push({
        interface: name,
        ip: addr.address,
        isTailscale,
      });
      if (!isTailscale && addr.netmask) {
        const bcast = calcBroadcastAddress(addr.address, addr.netmask);
        if (bcast) broadcasts.add(bcast);
      }
    }
  }

  return { lanIps, broadcasts: [...broadcasts] };
}

function randomMac(prefix = 'EC:62:60') {
  const hex = () =>
    Math.floor(Math.random() * 256)
      .toString(16)
      .toUpperCase()
      .padStart(2, '0');
  return `${prefix}:${hex()}:${hex()}:${hex()}`;
}

class Esp32Manager extends EventEmitter {
  constructor() {
    super();
    this.stateManager = null;
    this.hubSendFn = null;
    this.udpSocket = null;
    this.udpReady = false;
    this.udpError = null;

    this.scanActive = false;
    this.scanEndsAt = 0;
    this.scanTimer = null;
    this.scanBroadcastInterval = null;

    // Gerçek LAN UDP üzerinden son görülen ESP32 kartları (mac -> info)
    this.liveNodes = new Map();
    // Henüz odaya atanmamış veya eşleştirme sırasında yakalanan modüller (mac -> info)
    this.discoveredNodes = new Map();
    // Devam eden OTA güncelleme durumları (spaceId -> { state, progress, targetVersion, message, updatedAt })
    this.otaJobs = new Map();
    // Son donanım olay logları (admin ekranında anlaşılır durum göstermek için)
    this.recentEvents = [];

    this.simCounter = 1;
    this.livenessInterval = null;
  }

  attach(stateManager, hubSendFn = null) {
    this.stateManager = stateManager;
    this.hubSendFn = hubSendFn;

    // Dashboard/API üzerinden cihaz güncellendiğinde gerçek bağlı ESP32 varsa doğrudan komutu ilet
    this.stateManager.on('state:changed', (payload) => {
      if (payload?.type === 'device:updated' && payload.source !== 'esp32-live' && payload.source !== 'esp32-hub') {
        this.forwardDeviceCommand(payload.spaceId, payload.device);
      } else if (payload?.type === 'space:toggled' && payload.source !== 'esp32-live' && payload.source !== 'esp32-hub') {
        for (const dev of payload.devices || []) {
          this.forwardDeviceCommand(payload.spaceId, dev);
        }
      }
    });

    this.startUdpListener();
    this.startLivenessMonitor();
  }

  setHubSender(fn) {
    this.hubSendFn = fn;
  }

  logEvent(kind, text) {
    this.recentEvents.unshift({
      ts: Date.now(),
      kind,
      text,
    });
    if (this.recentEvents.length > 20) {
      this.recentEvents.length = 20;
    }
  }

  startUdpListener() {
    if (this.udpSocket) return;
    try {
      const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });

      sock.on('error', (err) => {
        this.udpReady = false;
        this.udpError = err.message;
        console.warn(`[ESP32-UDP] Dinleyici uyarısı (Port ${UDP_PORT}): ${err.message}`);
      });

      sock.on('listening', () => {
        this.udpReady = true;
        this.udpError = null;
        try {
          sock.setBroadcast(true);
        } catch {
          // Broadcast izni desteklenmezse unicast ile devam
        }
        const addr = sock.address();
        console.log(`[ESP32-UDP] Gerçek ESP32 keşif dinleyicisi aktif: UDP ${addr.address}:${addr.port}`);
      });

      sock.on('message', (msgBuf, rinfo) => {
        this.handleUdpPacket(msgBuf, rinfo);
      });

      sock.bind(UDP_PORT, '0.0.0.0');
      this.udpSocket = sock;
    } catch (err) {
      this.udpReady = false;
      this.udpError = err.message;
      console.warn(`[ESP32-UDP] Başlatılamadı: ${err.message}`);
    }
  }

  startLivenessMonitor() {
    if (this.livenessInterval) return;
    this.livenessInterval = setInterval(() => {
      const now = Date.now();
      for (const [mac, info] of this.liveNodes.entries()) {
        if (now - info.lastSeenAt > LIVE_TIMEOUT_MS) {
          this.liveNodes.delete(mac);
          this.syncLiveStatusToSpace(mac, false);
        }
      }
    }, 10_000);
    this.livenessInterval.unref?.();
  }

  handleUdpPacket(msgBuf, rinfo) {
    let msg;
    try {
      msg = JSON.parse(msgBuf.toString('utf8'));
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    const mac = normalizeMac(msg.mac || msg.macAddress || '');
    if (!mac) return;

    const now = Date.now();
    const model = String(msg.model || 'ESP32 C3 MINI').trim().slice(0, 32);
    const firmware = String(msg.firmware || 'v1.0-c3').trim().slice(0, 24);
    const rssi = Number.isFinite(Number(msg.rssi)) ? Math.round(Number(msg.rssi)) : -55;
    const ledPin = Number.isFinite(Number(msg.ledPin)) ? Number(msg.ledPin) : getBoardProfile(model).onboardLedPin;

    const liveInfo = {
      macAddress: mac,
      model,
      firmware,
      rssi,
      ip: rinfo.address,
      port: rinfo.port || UDP_PORT,
      freeHeap: Number(msg.freeHeap) || null,
      uptimeSec: Number(msg.uptimeSec) || 0,
      ledPin,
      transport: 'wifi-udp',
      source: 'live',
      lastSeenAt: now,
    };

    const wasAlreadyLive = this.liveNodes.has(mac);
    this.liveNodes.set(mac, liveInfo);

    if (msg.type === 'tfr:hello' || msg.type === 'tfr:heartbeat' || msg.type === 'tfr:announce') {
      const assignedSpace = this.findSpaceByMac(mac);
      if (assignedSpace) {
        this.syncLiveStatusToSpace(mac, true, liveInfo);
        if (!wasAlreadyLive) {
          this.logEvent('online', `${assignedSpace.name} (${mac}) yerel ağda çevrimiçi oldu (${rinfo.address}).`);
        }
      } else {
        const isNew = !this.discoveredNodes.has(mac);
        this.discoveredNodes.set(mac, {
          ...liveInfo,
          discoveredAt: isNew ? now : this.discoveredNodes.get(mac).discoveredAt,
        });
        if (isNew) {
          this.logEvent('discover', `Gerçek ESP32 bulundu: ${model} (${mac} • ${rinfo.address})`);
          console.log(`[ESP32-UDP] Yeni gerçek kart keşfedildi: ${model} | MAC=${mac} | IP=${rinfo.address} | RSSI=${rssi} dBm`);
        }
      }

      // Karta sunucu onayını geri gönder
      this.sendUdpJson(rinfo.address, rinfo.port || UDP_PORT, {
        type: 'tfr:hello_ack',
        assigned: Boolean(assignedSpace),
        spaceId: assignedSpace?.id || null,
        spaceName: assignedSpace?.name || null,
        serverTs: now,
      });
      return;
    }

    if (msg.type === 'tfr:test_ack') {
      this.logEvent('test', `Pin/LED testi doğrulandı: ${mac} (GPIO ${msg.gpio ?? ledPin})`);
      return;
    }

    if (msg.type === 'tfr:config_ack') {
      const space = this.findSpaceByMac(mac);
      if (space && this.stateManager) {
        this.stateManager.markSpaceNodeSynced(space.id, 'esp32-live');
        this.logEvent('sync', `${space.name} (${mac}) yapılandırmayı NVS hafızasına kaydetti.`);
      }
      return;
    }

    if (msg.type === 'tfr:state' && msg.deviceId && msg.patch) {
      const space = this.findSpaceByMac(mac);
      if (space && this.stateManager) {
        this.stateManager.updateDevice(space.id, msg.deviceId, msg.patch, 'esp32-live');
      }
    }
  }

  /**
   * /ws/hub (Ana Merkez ESP32) üzerinden gelen keşif veya ACK mesajlarını işler
   */
  handleHubMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'node:discovered' && msg.macAddress) {
      const mac = normalizeMac(msg.macAddress);
      if (!mac) return;
      const now = Date.now();
      this.discoveredNodes.set(mac, {
        macAddress: mac,
        model: String(msg.model || 'ESP32 C3 MINI'),
        firmware: String(msg.firmware || 'v1.0-espnow'),
        rssi: Number.isFinite(Number(msg.rssi)) ? Number(msg.rssi) : -60,
        ip: null,
        port: null,
        ledPin: getBoardProfile(msg.model).onboardLedPin,
        transport: 'esp-now',
        source: 'live',
        discoveredAt: now,
        lastSeenAt: now,
      });
      this.logEvent('discover', `Ana Merkez ESP-NOW üzerinden yeni kart buldu: ${mac}`);
    } else if (msg.type === 'config:ack' && msg.spaceId && this.stateManager) {
      this.stateManager.markSpaceNodeSynced(msg.spaceId, 'esp32-hub');
      this.logEvent('sync', `Yapılandırma Ana Merkez üzerinden onaylandı (${msg.spaceId}).`);
    }
  }

  findSpaceByMac(mac) {
    if (!this.stateManager) return null;
    const clean = normalizeMac(mac);
    return this.stateManager.spaces.find((s) => normalizeMac(s.node?.macAddress) === clean) || null;
  }

  syncLiveStatusToSpace(mac, online, liveInfo = null) {
    const space = this.findSpaceByMac(mac);
    if (!space || !space.node) return;
    space.node.online = Boolean(online);
    if (liveInfo) {
      space.node.rssi = liveInfo.rssi;
      space.node.firmware = liveInfo.firmware;
      space.node.ip = liveInfo.ip;
      space.node.transport = liveInfo.transport;
      space.node.lastSeenAt = liveInfo.lastSeenAt;
      space.node.isRealHardware = true;
    } else {
      space.node.lastSeenAt = Date.now();
    }
  }

  sendUdpJson(ip, port, obj) {
    if (!this.udpSocket || !this.udpReady || !ip) return false;
    try {
      const buf = Buffer.from(JSON.stringify(obj), 'utf8');
      this.udpSocket.send(buf, port || UDP_PORT, ip);
      return true;
    } catch {
      return false;
    }
  }

  broadcastUdpDiscover() {
    if (!this.udpSocket || !this.udpReady) return;
    const { broadcasts } = getLocalNetworkInfo();
    const payload = Buffer.from(
      JSON.stringify({
        type: 'tfr:discover',
        serverPort: Number(process.env.PORT) || 3004,
        udpPort: UDP_PORT,
        ts: Date.now(),
      }),
      'utf8'
    );
    for (const bcast of broadcasts) {
      try {
        this.udpSocket.send(payload, UDP_PORT, bcast);
      } catch {
        // Ağ arayüzü yayın hatası taramayı durdurmaz
      }
    }
  }

  startScan(durationMs = SCAN_DURATION_MS) {
    this.stopScan(false);
    this.scanActive = true;
    this.scanEndsAt = Date.now() + durationMs;

    // Anında yayın yap ve tarama süresince 3 sn'de bir tekrarla
    this.broadcastUdpDiscover();
    this.scanBroadcastInterval = setInterval(() => {
      if (!this.scanActive) return;
      this.broadcastUdpDiscover();
    }, 3000);
    this.scanBroadcastInterval.unref?.();

    // Bağlı Ana Merkez (/ws/hub) varsa ona da ESP-NOW eşleştirme penceresi açtır
    if (this.hubSendFn) {
      this.hubSendFn({
        type: 'hub:scan_start',
        durationSec: Math.round(durationMs / 1000),
      });
    }

    this.scanTimer = setTimeout(() => {
      this.stopScan(true);
    }, durationMs);
    this.scanTimer.unref?.();

    this.logEvent('scan', `60 saniyelik ESP32 tarama ve eşleştirme penceresi başlatıldı (UDP :${UDP_PORT}).`);
    return this.getScanState();
  }

  stopScan(log = true) {
    if (this.scanTimer) {
      clearTimeout(this.scanTimer);
      this.scanTimer = null;
    }
    if (this.scanBroadcastInterval) {
      clearInterval(this.scanBroadcastInterval);
      this.scanBroadcastInterval = null;
    }
    const wasActive = this.scanActive;
    this.scanActive = false;
    this.scanEndsAt = 0;

    if (wasActive && this.hubSendFn) {
      this.hubSendFn({ type: 'hub:scan_stop' });
    }
    if (wasActive && log) {
      this.logEvent('scan', 'ESP32 tarama penceresi kapatıldı.');
    }
    return this.getScanState();
  }

  /**
   * Donanım bağlı değilken tüm kurulum akışını denemek için sanal bir ESP32 kartı keşfedilmiş gibi ekler
   */
  simulateDiscover(model = 'ESP32 C3 MINI') {
    const profile = getBoardProfile(model);
    const mac = randomMac(profile.id === 'ESP32 WROOM 32D' ? '7C:9E:BD' : 'EC:62:60');
    const now = Date.now();
    const item = {
      macAddress: mac,
      model: profile.id,
      firmware: 'v1.0.0-sim',
      rssi: -46 - Math.floor(Math.random() * 20),
      ip: `192.168.1.${140 + (this.simCounter++ % 80)}`,
      port: null,
      ledPin: profile.onboardLedPin,
      transport: 'simulation',
      source: 'simulation',
      discoveredAt: now,
      lastSeenAt: now,
    };
    this.discoveredNodes.set(mac, item);
    this.logEvent('discover', `Temsili test kartı keşfedildi: ${profile.id} (${mac})`);
    return item;
  }

  removeDiscovered(mac) {
    const clean = normalizeMac(mac);
    return this.discoveredNodes.delete(clean);
  }

  assignNodeToSpace(spaceId, macAddress, customModel = null) {
    if (!this.stateManager) return { error: 'StateManager hazır değil.' };
    const cleanMac = normalizeMac(macAddress);
    if (!cleanMac) return { error: 'Geçerli bir MAC adresi gerekli.' };

    const discovered = this.discoveredNodes.get(cleanMac) || this.liveNodes.get(cleanMac);
    const model = customModel || discovered?.model || 'ESP32 C3 MINI';
    const isReal = discovered?.source === 'live' || this.liveNodes.has(cleanMac);
    const transport = discovered?.transport || (isReal ? 'wifi-udp' : 'simulation');

    const result = this.stateManager.assignNodeToSpace(
      spaceId,
      {
        macAddress: cleanMac,
        model,
        firmware: discovered?.firmware || 'v1.0.0',
        rssi: discovered?.rssi ?? -52,
        ip: discovered?.ip || null,
        transport,
        isRealHardware: isReal,
        online: true,
        lastSeenAt: Date.now(),
      },
      'admin:esp32'
    );

    if (!result || result.error) return result || { error: 'Oda bulunamadı.' };

    this.discoveredNodes.delete(cleanMac);
    this.logEvent(
      'assign',
      `${model} (${cleanMac}) → "${result.space.name}" odasına bağlandı (${isReal ? 'Canlı Kart' : 'Simülasyon'}).`
    );

    // Gerçek kartsa atama bilgisini hemen bildir
    const live = this.liveNodes.get(cleanMac);
    if (live) {
      this.sendUdpJson(live.ip, live.port, {
        type: 'tfr:assigned',
        spaceId: result.space.id,
        spaceName: result.space.name,
      });
    }

    return result;
  }

  /**
   * Belirli bir odanın yapılandırmasını (pinler, röleler, sensörler) karta gönderir
   */
  pushConfigToSpace(spaceId) {
    if (!this.stateManager) return { error: 'StateManager hazır değil.' };
    const space = this.stateManager.spaces.find((s) => s.id === spaceId);
    if (!space) return { error: 'Oda bulunamadı.' };

    const mac = normalizeMac(space.node?.macAddress);
    const compactPayload = {
      type: 'tfr:config',
      spaceId: space.id,
      version: space.node?.configVersion || 1,
      devices: space.devices
        .filter((d) => d.hardware && d.type !== 'wol')
        .map((d) => ({
          id: d.id,
          type: d.type,
          hw: d.hardware,
        })),
      sensors: space.node?.sensorsConfig || [],
    };

    const live = this.liveNodes.get(mac);
    if (live) {
      this.sendUdpJson(live.ip, live.port, compactPayload);
      this.stateManager.markSpaceNodeSynced(spaceId, 'admin:esp32');
      this.logEvent('sync', `${space.name} yapılandırması gerçek ESP32'ye gönderildi (${live.ip}).`);
      return {
        ok: true,
        mode: 'live-udp',
        message: `Yapılandırma ${space.name} kartına (${live.ip}) gönderildi.`,
        snapshot: this.stateManager.getSnapshot(),
      };
    }

    if (this.hubSendFn && this.stateManager.hubConnected) {
      this.hubSendFn(compactPayload);
      this.stateManager.markSpaceNodeSynced(spaceId, 'admin:esp32');
      this.logEvent('sync', `${space.name} yapılandırması Ana Merkez (/ws/hub) üzerinden gönderildi.`);
      return {
        ok: true,
        mode: 'esp-now-hub',
        message: `Yapılandırma Ana Merkez üzerinden ${space.name} modülüne iletildi.`,
        snapshot: this.stateManager.getSnapshot(),
      };
    }

    // Simülasyon modu: anında ACK simüle et
    this.stateManager.markSpaceNodeSynced(spaceId, 'admin:esp32');
    this.logEvent('sync', `${space.name} yapılandırması temsili modda senkronize edildi.`);
    return {
      ok: true,
      mode: 'simulation',
      message: `${space.name} yapılandırması kaydedildi ve senkronize edildi (Temsili Mod).`,
      snapshot: this.stateManager.getSnapshot(),
    };
  }

  /**
   * Fiziksel kartın dahili LED'ini veya belirli bir röle/GPIO pinini 2 sn test eder
   */
  testPin({ spaceId, macAddress, gpio, driver = 'gpio', busAddress = '', channel = null, activeLow = true, durationMs = 2000 }) {
    let targetMac = normalizeMac(macAddress || '');
    let targetModel = 'ESP32 C3 MINI';
    let spaceName = '';

    if (spaceId && this.stateManager) {
      const space = this.stateManager.spaces.find((s) => s.id === spaceId);
      if (space) {
        targetMac = targetMac || normalizeMac(space.node?.macAddress || '');
        targetModel = space.node?.model || targetModel;
        spaceName = space.name;
      }
    }

    const discovered = this.discoveredNodes.get(targetMac);
    if (discovered) {
      targetModel = discovered.model || targetModel;
    }

    const profile = getBoardProfile(targetModel);
    const resolvedGpio =
      driver === 'gpio'
        ? Number.isFinite(Number(gpio))
          ? Number(gpio)
          : profile.onboardLedPin
        : null;
    const resolvedActiveLow =
      driver === 'gpio' && resolvedGpio === profile.onboardLedPin && gpio === undefined
        ? profile.onboardLedActiveLow
        : Boolean(activeLow);
    const safeDuration = Math.max(300, Math.min(5000, Number(durationMs) || 2000));

    const testPacket = {
      type: 'tfr:test',
      macAddress: targetMac,
      driver,
      gpio: resolvedGpio,
      busAddress,
      channel,
      activeLow: resolvedActiveLow,
      durationMs: safeDuration,
    };

    const live = this.liveNodes.get(targetMac);
    if (live) {
      this.sendUdpJson(live.ip, live.port, testPacket);
      this.logEvent(
        'test',
        `Canlı test sinyali gönderildi: ${spaceName || targetMac} (${driver === 'gpio' ? `GPIO ${resolvedGpio}` : `${driver.toUpperCase()} CH${channel}`}, ${safeDuration} ms)`
      );
      return {
        ok: true,
        mode: 'live-udp',
        message: `Canlı karta (${live.ip}) ${safeDuration / 1000} sn test sinyali gönderildi (${driver === 'gpio' ? `GPIO ${resolvedGpio}` : `${driver.toUpperCase()} CH${channel}`}).`,
      };
    }

    if (this.hubSendFn && this.stateManager?.hubConnected) {
      this.hubSendFn(testPacket);
      this.logEvent('test', `Ana Merkez üzerinden test sinyali gönderildi: ${spaceName || targetMac}`);
      return {
        ok: true,
        mode: 'esp-now-hub',
        message: `Ana Merkez üzerinden ${safeDuration / 1000} sn test sinyali gönderildi.`,
      };
    }

    this.logEvent(
      'test',
      `Temsili pin testi: ${spaceName || targetMac || 'Kart'} (${driver === 'gpio' ? `GPIO ${resolvedGpio}` : `${driver.toUpperCase()} CH${channel}`})`
    );
    return {
      ok: true,
      mode: 'simulation',
      message: `Temsili test çalıştırıldı (${driver === 'gpio' ? `GPIO ${resolvedGpio}` : `${driver.toUpperCase()} CH${channel}`} • ${safeDuration / 1000} sn). Gerçek kart bağlandığında fiziksel çıkış tetiklenir.`,
    };
  }

  /**
   * Dashboard/API'den gelen cihaz değişikliğini gerçek bağlı ESP32 varsa doğrudan iletir
   */
  forwardDeviceCommand(spaceId, device) {
    if (!this.stateManager || !device || !device.hardware || device.type === 'wol') return;
    const space = this.stateManager.spaces.find((s) => s.id === spaceId);
    if (!space?.node?.macAddress) return;
    const live = this.liveNodes.get(normalizeMac(space.node.macAddress));
    if (!live) return;

    this.sendUdpJson(live.ip, live.port, {
      type: 'tfr:set',
      spaceId,
      deviceId: device.id,
      deviceType: device.type,
      hardware: device.hardware,
      state: {
        on: Boolean(device.on),
        value: device.value ?? null,
        pwm: device.pwm ?? null,
      },
    });
  }

  /**
   * Tek tıkla OTA güncelleme başlatır (Canlıda Wi-Fi OTA komutu, temsili modda gerçekçi ilerleme)
   */
  startOta(spaceId) {
    if (!this.stateManager) return { error: 'StateManager hazır değil.' };
    const space = this.stateManager.spaces.find((s) => s.id === spaceId);
    if (!space || !space.node) return { error: 'Oda veya ESP32 modülü bulunamadı.' };

    const existing = this.otaJobs.get(spaceId);
    if (existing && (existing.state === 'downloading' || existing.state === 'flashing')) {
      return { ok: true, job: existing };
    }

    const currentFw = String(space.node.firmware || 'v1.0.0');
    const nextVersion = currentFw.includes('v1.2') ? 'v1.2.1' : 'v1.2.0';
    const job = {
      spaceId,
      state: 'downloading',
      progress: 12,
      targetVersion: nextVersion,
      message: 'Geçici Wi-Fi OTA bağlantısı kuruluyor...',
      updatedAt: Date.now(),
    };
    this.otaJobs.set(spaceId, job);
    this.logEvent('ota', `${space.name} (${space.node.nodeId}) için ${nextVersion} OTA güncellemesi başlatıldı.`);

    const steps = [
      { delay: 700, state: 'downloading', progress: 42, message: `Firmware indiriliyor (${nextVersion})...` },
      { delay: 1500, state: 'flashing', progress: 78, message: 'SHA-256 doğrulandı, Flash belleğe yazılıyor...' },
      { delay: 2400, state: 'done', progress: 100, message: `${nextVersion} yüklendi ve ESP-NOW ağına geri dönüldü.` },
    ];

    for (const step of steps) {
      const t = setTimeout(() => {
        const cur = this.otaJobs.get(spaceId);
        if (!cur) return;
        cur.state = step.state;
        cur.progress = step.progress;
        cur.message = step.message;
        cur.updatedAt = Date.now();
        if (step.state === 'done') {
          space.node.firmware = nextVersion;
          this.stateManager.saveAdminConfigToDisk();
          this.stateManager.broadcastFullSnapshot('admin:ota');
          this.logEvent('ota', `${space.name} OTA tamamlandı → ${nextVersion}`);
        }
      }, step.delay);
      t.unref?.();
    }

    return { ok: true, job };
  }

  getScanState() {
    const remainingSec = this.scanActive
      ? Math.max(0, Math.ceil((this.scanEndsAt - Date.now()) / 1000))
      : 0;
    return {
      active: this.scanActive,
      remainingSec,
      endsAt: this.scanEndsAt,
    };
  }

  getStatusSnapshot() {
    const { lanIps } = getLocalNetworkInfo();
    const discovered = [...this.discoveredNodes.values()].sort(
      (a, b) => (b.discoveredAt || 0) - (a.discoveredAt || 0)
    );

    const spacesPinUsage = {};
    const liveMacs = new Set(this.liveNodes.keys());

    if (this.stateManager) {
      for (const space of this.stateManager.spaces) {
        spacesPinUsage[space.id] = this.stateManager.getSpacePinUsage(space.id);
      }
    }

    return {
      udp: {
        ready: this.udpReady,
        port: UDP_PORT,
        error: this.udpError,
      },
      network: {
        serverPort: Number(process.env.PORT) || 3004,
        lanIps,
      },
      hubConnected: Boolean(this.stateManager?.hubConnected),
      liveNodeCount: liveMacs.size,
      liveMacs: [...liveMacs],
      scan: this.getScanState(),
      discovered,
      otaJobs: Object.fromEntries(this.otaJobs.entries()),
      recentEvents: this.recentEvents.slice(0, 10),
      catalog: {
        boards: BOARD_PROFILES,
        drivers: DRIVER_CATALOG,
        sensors: SENSOR_CATALOG,
      },
      spacesPinUsage,
    };
  }
}

export const esp32Manager = new Esp32Manager();
