#!/usr/bin/env node
/**
 * Ruida RDC6442G Harici Atölye İzleme Paneli (Salt-Okunur / RDWorks Uyumlu)
 *
 * - tfr-iot ana sisteminden tamamen bağımsızdır (sıfır dış paket, saf Node.js).
 * - Yalnızca salt-okunur sorgular gönderir (`0xDA 0x00`, `0xE8 0x01`, boştayken önizleme için `0xE5 0x00/0x01`).
 * - RDWorks Uyumlu Kısa-Açma (Short-Burst) Soket Mimarisi:
 *     * Yerel UDP 40200 portunu kalıcı işgal etmez; tur başına ~6-10 ms açıp anında kapatır.
 *     * RDWorks 40200'ü kullanıyorsa (EADDRINUSE) çökmez, paket çalmaz, otomatik bekler ve devam eder.
 *
 * Kullanım:
 *   node scripts/ruida-web-monitor.mjs
 *   node scripts/ruida-web-monitor.mjs --host=192.168.1.21 --http-port=3921 --no-open
 */

import dgram from 'node:dgram';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UI_HTML_PATH = path.join(__dirname, 'ruida-web-ui.html');
const HISTORY_PATH = path.join(__dirname, 'ruida-history.json');
const PREVIEW_CACHE_DIR = path.join(__dirname, '.ruida-previews');
const FONTS_DIR = path.resolve(__dirname, '..', 'public', 'fonts');
const ALLOWED_FONTS = new Set([
  'plus-jakarta-sans-latin-ext.woff2',
  'plus-jakarta-sans-latin.woff2',
  'space-grotesk-latin.woff2',
]);

// Doğrulanmış RDC6442G kontrol komutları (UDP 50200)
const MACHINE_CONTROL_CMDS = {
  pause: { bytes: [0xd8, 0x02], label: 'Duraklat (0xD8 0x02)' },
  resume: { bytes: [0xd8, 0x03], label: 'Devam Et (0xD8 0x03)' },
  stop: { bytes: [0xd8, 0x01], label: 'İşi Durdur (0xD8 0x01)' },
};

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(`--${name}`);
const getArg = (name, fallback) => {
  const prefix = `--${name}=`;
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
};

const RUIDA_HOST = getArg('host', '192.168.1.21');
const RUIDA_PORT = Number(getArg('port', '50200'));
const LOCAL_UDP_PORT = Number(getArg('local-port', '40200'));
const MAGIC = Number(getArg('magic', '0x88'));
const HTTP_PORT = Number(getArg('http-port', '3921'));
const ACTIVE_POLL_MS = Math.max(400, Number(getArg('interval', '600')));
const IDLE_POLL_MS = Math.max(1500, Number(getArg('idle-interval', '2500')));
const BUSY_BACKOFF_MS = 3000;
const SLOW_REFRESH_MS = 10_000;
const UDP_TIMEOUT_MS = Number(getArg('timeout', '350'));
const NO_OPEN = hasFlag('no-open');

// --- Ruida Protokol Yardımcıları ---

function swizzleByte(b) {
  b ^= (b >> 7) & 0xff;
  b ^= (b << 7) & 0xff;
  b ^= (b >> 7) & 0xff;
  b ^= MAGIC;
  return (b + 1) & 0xff;
}

function unswizzleByte(b) {
  b = (b - 1) & 0xff;
  b ^= MAGIC;
  b ^= (b >> 7) & 0xff;
  b ^= (b << 7) & 0xff;
  b ^= (b >> 7) & 0xff;
  return b;
}

function unswizzleBuffer(buf) {
  const out = Buffer.allocUnsafe(buf.length);
  for (let i = 0; i < buf.length; i++) out[i] = unswizzleByte(buf[i]);
  return out;
}

function buildPacket(payload) {
  const swizzled = Buffer.from(payload.map(swizzleByte));
  let sum = 0;
  for (const b of swizzled) sum = (sum + b) & 0xffff;
  const pkt = Buffer.alloc(2 + swizzled.length);
  pkt.writeUInt16BE(sum, 0);
  swizzled.copy(pkt, 2);
  return pkt;
}

function encodeRuidaU35(num) {
  return [
    (num >> 28) & 0x7f,
    (num >> 21) & 0x7f,
    (num >> 14) & 0x7f,
    (num >> 7) & 0x7f,
    num & 0x7f,
  ];
}

function decodeRuida35(bytes) {
  if (!bytes || bytes.length < 5) return null;
  let val = 0n;
  for (let i = 0; i < 5; i++) {
    val = (val << 7n) | BigInt(bytes[i] & 0x7f);
  }
  return Number(val);
}

function decodeSigned32(bytes) {
  const u = decodeRuida35(bytes);
  return u === null ? null : u | 0;
}

function decodeRuidaS14(b1, b2) {
  let v = ((b1 & 0x7f) << 7) | (b2 & 0x7f);
  if (v & 0x2000) v -= 0x4000;
  return v;
}

function decodeAscii(bytes) {
  if (!bytes || !bytes.length) return '';
  const zero = bytes.indexOf(0);
  const slice = zero >= 0 ? bytes.subarray(0, zero) : bytes;
  return slice.toString('ascii').trim();
}

function slotCountAddr(slot) {
  // 7-bit Ruida adresleme: slot 1 -> 0x0461, slot 31 -> 0x047F, slot 32 -> 0x0500
  const addr14 = ((0x04 << 7) | 0x60) + slot;
  return [(addr14 >> 7) & 0x7f, addr14 & 0x7f];
}

function slotRuntimeAddr(slot) {
  // 7-bit Ruida adresleme: slot 1 -> 0x0711, slot 31 -> 0x072F
  const addr14 = ((0x07 << 7) | 0x10) + slot;
  return [(addr14 >> 7) & 0x7f, addr14 & 0x7f];
}

// --- .RD Dosya İndirme ve Vektör Önizleme Ayrıştırıcı ---

function trimDownloadPadding(raw) {
  // Ruida .rd dosya sonu (EOF = 0xD7): 0xD7 sonrası silinmiş eski flash kalıntılarıdır
  const eofIdx = raw.indexOf(0xd7);
  if (eofIdx !== -1) raw = raw.subarray(0, eofIdx);
  const pad76 = Buffer.alloc(32, 0x76);
  const idx76 = raw.indexOf(pad76);
  if (idx76 !== -1) raw = raw.subarray(0, idx76);
  const pad00 = Buffer.alloc(32, 0x00);
  const idx00 = raw.indexOf(pad00);
  if (idx00 !== -1) raw = raw.subarray(0, idx00);
  return raw;
}

function extractRdPreviewPaths(raw) {
  // Her yol { p: 0..1 (dosya içi bayt ilerleme oranı), pts: [[x,y], ...] } formatında tutulur
  const paths = [];
  let curPath = [];
  let curStartOffset = 0;
  let curX = null;
  let curY = null;
  const len = raw.length || 1;

  const validXY = (x, y) => x >= 0 && x <= 10000 && y >= 0 && y <= 10000;
  const finishPath = () => {
    if (curPath.length > 1) {
      paths.push({
        p: Number(Math.min(1, Math.max(0, curStartOffset / len)).toFixed(4)),
        pts: curPath,
      });
    }
    curPath = [];
  };
  const startPath = (x, y, offset) => {
    finishPath();
    curStartOffset = offset;
    curPath = [[Number(x.toFixed(2)), Number(y.toFixed(2))]];
  };
  const appendCut = (x, y, offset) => {
    const pt = [Number(x.toFixed(2)), Number(y.toFixed(2))];
    if (!curPath.length) {
      curStartOffset = offset;
      curPath = [pt];
    } else {
      const last = curPath[curPath.length - 1];
      if (last[0] !== pt[0] || last[1] !== pt[1]) curPath.push(pt);
    }
  };

  let i = 0;
  while (i < raw.length) {
    const cmd = raw[i];
    // 0xD7 = EOF (Dosya sonu), 0xE5 0x05 = END_JOB — sonrası eski flash kalıntısıdır, kesinlikle dur
    if (cmd === 0xd7) break;
    if (cmd === 0xe5 && i + 1 < raw.length && raw[i + 1] === 0x05) break;
    if (cmd === 0x88 && i <= raw.length - 11) {
      const x = decodeRuida35(raw.subarray(i + 1, i + 6)) / 1000;
      const y = decodeRuida35(raw.subarray(i + 6, i + 11)) / 1000;
      if (validXY(x, y)) {
        curX = x;
        curY = y;
        startPath(curX, curY, i);
      }
      i += 11;
      continue;
    }
    if (cmd === 0x89 && i <= raw.length - 5) {
      if (curX !== null && curY !== null) {
        const nx = curX + decodeRuidaS14(raw[i + 1], raw[i + 2]) / 1000;
        const ny = curY + decodeRuidaS14(raw[i + 3], raw[i + 4]) / 1000;
        if (validXY(nx, ny)) {
          curX = nx;
          curY = ny;
          startPath(curX, curY, i);
        }
      }
      i += 5;
      continue;
    }
    if (cmd === 0x8a && i <= raw.length - 3) {
      if (curX !== null && curY !== null) {
        const nx = curX + decodeRuidaS14(raw[i + 1], raw[i + 2]) / 1000;
        if (validXY(nx, curY)) {
          curX = nx;
          startPath(curX, curY, i);
        }
      }
      i += 3;
      continue;
    }
    if (cmd === 0x8b && i <= raw.length - 3) {
      if (curX !== null && curY !== null) {
        const ny = curY + decodeRuidaS14(raw[i + 1], raw[i + 2]) / 1000;
        if (validXY(curX, ny)) {
          curY = ny;
          startPath(curX, curY, i);
        }
      }
      i += 3;
      continue;
    }
    if (cmd === 0xa8 && i <= raw.length - 11) {
      const x = decodeRuida35(raw.subarray(i + 1, i + 6)) / 1000;
      const y = decodeRuida35(raw.subarray(i + 6, i + 11)) / 1000;
      if (validXY(x, y)) {
        curX = x;
        curY = y;
        appendCut(curX, curY, i);
      }
      i += 11;
      continue;
    }
    if (cmd === 0xa9 && i <= raw.length - 5) {
      if (curX !== null && curY !== null) {
        const nx = curX + decodeRuidaS14(raw[i + 1], raw[i + 2]) / 1000;
        const ny = curY + decodeRuidaS14(raw[i + 3], raw[i + 4]) / 1000;
        if (validXY(nx, ny)) {
          curX = nx;
          curY = ny;
          appendCut(curX, curY, i);
        }
      }
      i += 5;
      continue;
    }
    if (cmd === 0xaa && i <= raw.length - 3) {
      if (curX !== null && curY !== null) {
        const nx = curX + decodeRuidaS14(raw[i + 1], raw[i + 2]) / 1000;
        if (validXY(nx, curY)) {
          curX = nx;
          appendCut(curX, curY, i);
        }
      }
      i += 3;
      continue;
    }
    if (cmd === 0xab && i <= raw.length - 3) {
      if (curX !== null && curY !== null) {
        const ny = curY + decodeRuidaS14(raw[i + 1], raw[i + 2]) / 1000;
        if (validXY(curX, ny)) {
          curY = ny;
          appendCut(curX, curY, i);
        }
      }
      i += 3;
      continue;
    }
    i += 1;
  }
  finishPath();

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let totalPoints = 0;

  for (const item of paths) {
    for (const [x, y] of item.pts) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      totalPoints++;
    }
  }

  let outPaths = paths;
  if (totalPoints > 40_000) {
    const step = Math.ceil(totalPoints / 35_000);
    outPaths = paths
      .map((item) => {
        const p = item.pts;
        if (p.length <= 2) return item;
        const sampled = [p[0]];
        for (let k = step; k < p.length - 1; k += step) sampled.push(p[k]);
        sampled.push(p[p.length - 1]);
        return { p: item.p, pts: sampled };
      })
      .filter((item) => item.pts.length >= 2);
  }

  const hasGeom = Number.isFinite(minX) && Number.isFinite(maxX);
  return {
    cacheVersion: 3,
    pathCount: paths.length,
    totalPoints,
    bounds: hasGeom
      ? {
          minX: Number(minX.toFixed(2)),
          minY: Number(minY.toFixed(2)),
          maxX: Number(maxX.toFixed(2)),
          maxY: Number(maxY.toFixed(2)),
          widthMm: Number((maxX - minX).toFixed(2)),
          heightMm: Number((maxY - minY).toFixed(2)),
        }
      : null,
    paths: outPaths,
  };
}

// --- Kısa-Açma (Short-Burst) UDP İstemcisi ---

class EphemeralRuidaClient {
  constructor() {
    this.queue = Promise.resolve();
  }

  enqueue(task) {
    const run = this.queue.then(task, task);
    this.queue = run.catch(() => {});
    return run;
  }

  withSession(fn) {
    return this.enqueue(async () => {
      const sock = dgram.createSocket({ type: 'udp4', reuseAddr: false });
      const tStart = Date.now();

      try {
        await new Promise((resolve, reject) => {
          const onErr = (err) => reject(err);
          sock.once('error', onErr);
          sock.bind({ port: LOCAL_UDP_PORT, exclusive: true }, () => {
            sock.off('error', onErr);
            resolve();
          });
        });
      } catch (err) {
        try {
          sock.close();
        } catch {
          // ignore
        }
        if (err.code === 'EADDRINUSE' || err.code === 'EACCES') {
          return { portBusy: true, durationMs: 0 };
        }
        throw err;
      }

      const rawQuery = (payload, matchFn, timeoutMs = UDP_TIMEOUT_MS) =>
        new Promise((resolve) => {
          const pkt = buildPacket(payload);
          const t0 = Date.now();
          let done = false;

          const timer = setTimeout(() => {
            if (!done) {
              done = true;
              sock.off('message', onMsg);
              resolve(null);
            }
          }, timeoutMs);

          const onMsg = (msg) => {
            if (done) return;
            const decoded = unswizzleBuffer(msg);
            if (decoded.length === 1 && (decoded[0] === 0xcc || decoded[0] === 0xc6)) return;
            if (!matchFn || matchFn(decoded)) {
              done = true;
              clearTimeout(timer);
              sock.off('message', onMsg);
              resolve({ decoded, latencyMs: Date.now() - t0 });
            }
          };

          sock.on('message', onMsg);
          sock.send(pkt, RUIDA_PORT, RUIDA_HOST);
        });

      const readMemory = async (hi, lo, timeoutMs = UDP_TIMEOUT_MS) => {
        const res = await rawQuery(
          [0xda, 0x00, hi & 0xff, lo & 0xff],
          (d) => d.length >= 4 && d[0] === 0xda && d[1] === 0x01 && d[2] === (hi & 0xff) && d[3] === (lo & 0xff),
          timeoutMs,
        );
        if (!res) return null;
        const payload = res.decoded.subarray(4);
        return {
          latencyMs: res.latencyMs,
          payload,
          rawHex: payload.toString('hex'),
          val35: decodeRuida35(payload),
          valSigned: decodeSigned32(payload),
        };
      };

      const downloadBlock = (slot, blockNum) =>
        new Promise((resolve, reject) => {
          const cmd = [0xe5, 0x01, slot & 0xff, ...encodeRuidaU35(blockNum)];
          const pkt = buildPacket(cmd);
          const parts = [];
          let gotAck = false;
          let finished = false;
          let endedBy = 'timeout';
          let timer = null;

          const finish = (err) => {
            if (finished) return;
            finished = true;
            if (timer) clearTimeout(timer);
            sock.off('message', onMsg);
            if (err) {
              reject(err);
              return;
            }
            let block = Buffer.concat(parts);
            const hdr = Buffer.from(cmd);
            if (block.length >= hdr.length && block.subarray(0, hdr.length).equals(hdr)) {
              block = block.subarray(hdr.length);
            }
            const wireLen = block.length;
            if (block.length >= 2) block = block.subarray(0, block.length - 2);
            resolve({ payload: block, wireLen, endedBy });
          };

          const resetTimer = (ms) => {
            if (timer) clearTimeout(timer);
            timer = setTimeout(() => {
              endedBy = parts.length ? 'timeout_after_data' : 'timeout_no_data';
              finish();
            }, ms);
          };

          const onMsg = (msg) => {
            if (finished) return;
            const decoded = unswizzleBuffer(msg);
            if (!gotAck) {
              if ((msg.length === 1 && msg[0] === 0xc6) || (decoded.length === 1 && decoded[0] === 0xc6)) {
                gotAck = true;
                resetTimer(450);
                return;
              }
            }
            if (msg.length === 1 && msg[0] === 0xc6) return;
            parts.push(decoded);
            if (msg.length < 1472) {
              endedBy = 'short_fragment';
              finish();
            } else {
              resetTimer(250);
            }
          };

          sock.on('message', onMsg);
          resetTimer(600);
          sock.send(pkt, RUIDA_PORT, RUIDA_HOST);
        });

      const sendCommand = (payload, timeoutMs = 450) =>
        new Promise((resolve) => {
          const pkt = buildPacket(payload);
          const t0 = Date.now();
          let done = false;

          const timer = setTimeout(() => {
            if (!done) {
              done = true;
              sock.off('message', onMsg);
              resolve({ ack: false, latencyMs: Date.now() - t0 });
            }
          }, timeoutMs);

          const onMsg = (msg) => {
            if (done) return;
            const decoded = unswizzleBuffer(msg);
            if (
              (msg.length === 1 && (msg[0] === 0xc6 || msg[0] === 0xcc)) ||
              (decoded.length === 1 && (decoded[0] === 0xc6 || decoded[0] === 0xcc))
            ) {
              done = true;
              clearTimeout(timer);
              sock.off('message', onMsg);
              resolve({ ack: true, latencyMs: Date.now() - t0 });
            }
          };

          sock.on('message', onMsg);
          sock.send(pkt, RUIDA_PORT, RUIDA_HOST);
        });

      try {
        const data = await fn({ rawQuery, readMemory, downloadBlock, sendCommand });
        return { portBusy: false, durationMs: Date.now() - tStart, data };
      } finally {
        try {
          sock.close();
        } catch {
          // ignore
        }
      }
    });
  }
}

// --- Üretim Geçmişi Saklama (Harici JSON: scripts/ruida-history.json) ---

function loadHistory() {
  try {
    if (fs.existsSync(HISTORY_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(HISTORY_PATH, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore corrupt file
  }
  return [];
}

function saveHistory(items) {
  try {
    fs.writeFileSync(HISTORY_PATH, JSON.stringify(items.slice(0, 500), null, 2), 'utf8');
  } catch {
    // ignore
  }
}

let jobHistory = loadHistory();

// --- Canlı Durum Belleği ---

const state = {
  config: {
    host: RUIDA_HOST,
    udpPort: RUIDA_PORT,
    localUdpPort: LOCAL_UDP_PORT,
    activePollMs: ACTIVE_POLL_MS,
    idlePollMs: IDLE_POLL_MS,
  },
  hardware: {
    firmware: null,
    cardId: null,
    bedSizeXmm: 1600,
    bedSizeYmm: 1000,
    g0VelocityMms: null,
    homeVelocityMms: null,
    maxVelXMms: null,
    maxVelYMms: null,
    maxAccXMms2: null,
    maxAccYMms2: null,
    pwmFreq1Hz: null,
    minPower1Pct: null,
    maxPower1Pct: null,
    ioEnableRaw: null,
    ioEnableHex: null,
  },
  live: {
    online: false,
    portBusy: false,
    pausedByUser: false,
    updatedAt: null,
    lastGoodDataAt: null,
    latencyMs: null,
    socketHoldMs: null,
    currentPollMs: ACTIVE_POLL_MS,
    statusCode: null,
    statusHex: null,
    statusLabel: 'Bağlanıyor...',
    isRunning: false,
    isPaused: false,
    activeSlot: null,
    activeFileName: null,
    activeFileCount: null,
    activeFileStoredMs: null,
    activePreviewCached: false,
    originXmm: null,
    originYmm: null,
    progressDone: null,
    progressTotal: null,
    progressPercent: null,
    remainingPercent: null,
    activeElapsedMs: null,
    estRemainingMs: null,
    estFinishIso: null,
    lastJobDurationMs: null,
    lastJobRawZeroWhileRunning: false,
    posXmm: null,
    posYmm: null,
    posXum: null,
    posYum: null,
    totalWorkCount: null,
    memoryFileCount: null,
    totalFlashBytes: null,
    freeFlashBytes: null,
    totalWorkTimeSec: null,
    laser1OnTimeSec: null,
    laser2OnTimeSec: null,
    totalOpenTimeSec: null,
  },
  // Canlı 2D kesim izi (son 800 nokta, her iş başladığında sıfırlanır)
  trail: [],
  sync: {
    active: false,
    cachedCount: 0,
    totalFiles: 0,
    currentFile: null,
    statusText: 'Makine boşa çıkınca başlayacak',
    lastFinishedAt: null,
  },
  events: [],
};

let wasRunning = null;
let wasPaused = false;
let wasPortBusy = false;
let cachedLastJobMs = null;
let lastSlowFetchAt = 0;
let lastStaticFetchAt = 0;
let cachedActiveSlot = null;
let activeJobTracker = null;

// Arka Plan Boşta Önbellek Senkronizasyon Motoru
let prevDocCountForSync = null;
let prevFreeFlashForSync = null;
let syncQueue = []; // [{ slot, name, runtimeMs }]
let syncNeedsInventory = true;
let syncInProgress = false;
let syncLastRunAt = 0;
const syncFailedCooldown = new Map(); // key -> retryAfterMs

function pushEvent(text, level = 'info') {
  state.events.unshift({
    at: new Date().toISOString(),
    level,
    text,
  });
  if (state.events.length > 25) state.events.length = 25;
}

function recordTrailPoint(x, y) {
  if (x === null || y === null) return;
  const last = state.trail[state.trail.length - 1];
  if (last && Math.abs(last[0] - x) < 0.5 && Math.abs(last[1] - y) < 0.5) return;
  state.trail.push([Number(x.toFixed(1)), Number(y.toFixed(1))]);
  if (state.trail.length > 800) state.trail.shift();
}

async function pollController(client) {
  const nowIso = new Date().toISOString();

  if (state.live.pausedByUser) {
    state.live.updatedAt = nowIso;
    return IDLE_POLL_MS;
  }

  const session = await client.withSession(async ({ rawQuery, readMemory }) => {
    const st = await readMemory(0x04, 0x00);
    if (!st) return { offline: true };

    const statusCode = st.val35 ?? 0;
    const isRunning = (statusCode & 0x01) === 1;
    const isPaused = (statusCode & 0x02) === 2;
    const stateChanged = wasRunning !== null && wasRunning !== isRunning;

    const needStatic = !state.hardware.firmware || Date.now() - lastStaticFetchAt >= 60_000;
    const needSlow = stateChanged || Date.now() - lastSlowFetchAt >= SLOW_REFRESH_MS || !state.live.totalWorkCount;

    // Hızlı canlı veriler (~6-8 ms)
    const activeSlotRes = await readMemory(0x06, 0x05);
    const liveElapsedMs = await readMemory(0x06, 0x17);
    const progressTotal = await readMemory(0x06, 0x20);
    const progressDone = await readMemory(0x06, 0x21);
    const posX = await readMemory(0x04, 0x21);
    const posY = await readMemory(0x04, 0x31);
    const originX = await readMemory(0x04, 0x24);
    const originY = await readMemory(0x04, 0x34);
    const prevWorkMs = await readMemory(0x04, 0x08);

    const activeSlot = activeSlotRes?.val35 ?? null;
    let activeFileMeta = null;
    if (activeSlot && activeSlot >= 1 && activeSlot <= 99 && (activeSlot !== cachedActiveSlot || stateChanged)) {
      const nameRes = await rawQuery(
        [0xe8, 0x01, 0x00, activeSlot],
        (d) => d.length >= 4 && d[0] === 0xe8 && d[1] === 0x01,
        250,
      );
      const [cHi, cLo] = slotCountAddr(activeSlot);
      const [rHi, rLo] = slotRuntimeAddr(activeSlot);
      const cntRes = await readMemory(cHi, cLo);
      const rtRes = await readMemory(rHi, rLo);
      activeFileMeta = {
        slot: activeSlot,
        name: nameRes ? decodeAscii(nameRes.decoded.subarray(4)) : `Slot-${activeSlot}`,
        count: cntRes?.val35 ?? null,
        storedMs: rtRes?.val35 ?? null,
      };
      cachedActiveSlot = activeSlot;
    }

    let slow = null;
    if (needSlow) {
      const openTime = await readMemory(0x04, 0x01);
      const workTime = await readMemory(0x04, 0x02);
      const workCount = await readMemory(0x04, 0x03);
      const docCount = await readMemory(0x04, 0x05);
      const flashTotal = await readMemory(0x04, 0x06);
      const flashFree = await readMemory(0x04, 0x07);
      const laser1Time = await readMemory(0x04, 0x11);
      const laser2Time = await readMemory(0x04, 0x12);
      slow = { openTime, workTime, workCount, docCount, flashTotal, flashFree, laser1Time, laser2Time };
      lastSlowFetchAt = Date.now();
    }

    let hw = null;
    if (needStatic) {
      const fw = await readMemory(0x05, 0x7f);
      const cid = await readMemory(0x05, 0x7e);
      const ioEn = await readMemory(0x00, 0x04);
      const g0Vel = await readMemory(0x00, 0x05);
      const homeVel = await readMemory(0x00, 0x0c);
      const pwm1 = await readMemory(0x00, 0x11);
      const minP1 = await readMemory(0x00, 0x12);
      const maxP1 = await readMemory(0x00, 0x13);
      const maxVelX = await readMemory(0x00, 0x23);
      const maxAccX = await readMemory(0x00, 0x25);
      const bedX = await readMemory(0x00, 0x26);
      const maxVelY = await readMemory(0x00, 0x33);
      const maxAccY = await readMemory(0x00, 0x35);
      const bedY = await readMemory(0x00, 0x36);
      hw = { fw, cid, ioEn, g0Vel, homeVel, pwm1, minP1, maxP1, maxVelX, maxAccX, bedX, maxVelY, maxAccY, bedY };
      lastStaticFetchAt = Date.now();
    }

    return {
      offline: false,
      st,
      statusCode,
      isRunning,
      isPaused,
      activeSlot,
      activeFileMeta,
      liveElapsedMs,
      progressTotal,
      progressDone,
      posX,
      posY,
      originX,
      originY,
      prevWorkMs,
      slow,
      hw,
    };
  });

  if (session.portBusy) {
    if (!wasPortBusy) {
      pushEvent(`Port ${LOCAL_UDP_PORT} başka bir programda (RDWorks aktif) — otomatik bekleniyor.`, 'warn');
      wasPortBusy = true;
    }
    state.live.portBusy = true;
    state.live.updatedAt = nowIso;
    state.live.socketHoldMs = 0;
    state.live.currentPollMs = BUSY_BACKOFF_MS;
    return BUSY_BACKOFF_MS;
  }

  if (wasPortBusy) {
    pushEvent(`Port ${LOCAL_UDP_PORT} serbest kaldı — canlı izleme otomatik devam ediyor.`, 'ok');
    wasPortBusy = false;
    // RDWorks az önce dosya yüklemiş olabilir -> boşta ilk fırsatta dosya listesini yeniden tara
    syncNeedsInventory = true;
    syncFailedCooldown.clear();
  }
  state.live.portBusy = false;
  state.live.socketHoldMs = session.durationMs;

  const d = session.data;
  if (!d || d.offline) {
    if (state.live.online) {
      pushEvent(`Makine (${RUIDA_HOST}:${RUIDA_PORT}) yanıt vermiyor.`, 'warn');
    }
    state.live.online = false;
    state.live.updatedAt = nowIso;
    state.live.statusLabel = 'Bağlantı Yok';
    state.live.currentPollMs = IDLE_POLL_MS;
    return IDLE_POLL_MS;
  }

  // Donanım & Makine Parametreleri
  if (d.hw) {
    if (d.hw.fw) state.hardware.firmware = decodeAscii(d.hw.fw.payload) || `0x${d.hw.fw.rawHex.toUpperCase()}`;
    if (d.hw.cid) state.hardware.cardId = `0x${d.hw.cid.rawHex.toUpperCase()}`;
    if (d.hw.bedX?.val35 > 0) state.hardware.bedSizeXmm = Math.round(d.hw.bedX.val35 / 1000);
    if (d.hw.bedY?.val35 > 0) state.hardware.bedSizeYmm = Math.round(d.hw.bedY.val35 / 1000);
    if (d.hw.g0Vel) state.hardware.g0VelocityMms = Math.round(d.hw.g0Vel.val35 / 1000);
    if (d.hw.homeVel) state.hardware.homeVelocityMms = Math.round(d.hw.homeVel.val35 / 1000);
    if (d.hw.maxVelX) state.hardware.maxVelXMms = Math.round(d.hw.maxVelX.val35 / 1000);
    if (d.hw.maxVelY) state.hardware.maxVelYMms = Math.round(d.hw.maxVelY.val35 / 1000);
    if (d.hw.maxAccX) state.hardware.maxAccXMms2 = Math.round(d.hw.maxAccX.val35 / 1000);
    if (d.hw.maxAccY) state.hardware.maxAccYMms2 = Math.round(d.hw.maxAccY.val35 / 1000);
    if (d.hw.pwm1) state.hardware.pwmFreq1Hz = d.hw.pwm1.val35;
    if (d.hw.minP1) state.hardware.minPower1Pct = d.hw.minP1.val35;
    if (d.hw.maxP1) state.hardware.maxPower1Pct = d.hw.maxP1.val35;
    if (d.hw.ioEn) {
      state.hardware.ioEnableRaw = d.hw.ioEn.val35;
      state.hardware.ioEnableHex = `0x${d.hw.ioEn.val35.toString(16).padStart(2, '0')}`;
    }
  }

  if (d.activeFileMeta) {
    state.live.activeFileName = d.activeFileMeta.name;
    state.live.activeFileCount = d.activeFileMeta.count;
    state.live.activeFileStoredMs = d.activeFileMeta.storedMs;
  }

  const statusLabel = d.isPaused ? 'Duraklatıldı' : d.isRunning ? 'Çalışıyor (Kesimde)' : 'Beklemede (Hazır)';
  const elapsedMs = d.liveElapsedMs?.val35 ?? 0;

  if (d.prevWorkMs?.val35 > 0) {
    cachedLastJobMs = d.prevWorkMs.val35;
  }

  // Olay ve Üretim Geçmişi Takibi
  if (wasRunning === null) {
    pushEvent(
      `Bağlantı kuruldu (${state.hardware.firmware || 'RDC6442G'}) — Durum: ${statusLabel}` +
        (state.live.activeFileName ? ` (${state.live.activeFileName})` : '') +
        '.',
      'info',
    );
    if (d.isRunning) {
      activeJobTracker = {
        startedAt: new Date(Date.now() - elapsedMs).toISOString(),
        fileName: state.live.activeFileName || `Slot-${d.activeSlot || '?'}`,
        slot: d.activeSlot,
        pauseCount: 0,
      };
    }
  } else if (!wasRunning && d.isRunning) {
    state.trail = [];
    activeJobTracker = {
      startedAt: nowIso,
      fileName: state.live.activeFileName || `Slot-${d.activeSlot || '?'}`,
      slot: d.activeSlot,
      pauseCount: 0,
    };
    pushEvent(`Yeni kesim başladı: ${activeJobTracker.fileName} (Slot #${d.activeSlot ?? '-'}).`, 'ok');
  } else if (wasRunning && !d.isRunning) {
    const finMs = d.prevWorkMs?.val35 || elapsedMs || 0;
    if (finMs > 0) cachedLastJobMs = finMs;
    const jobName = activeJobTracker?.fileName || state.live.activeFileName || `Slot-${d.activeSlot || '?'}`;
    const entry = {
      id: Date.now(),
      startedAt: activeJobTracker?.startedAt || new Date(Date.now() - finMs).toISOString(),
      finishedAt: nowIso,
      slot: activeJobTracker?.slot ?? d.activeSlot ?? null,
      fileName: jobName,
      durationMs: finMs,
      pauseCount: activeJobTracker?.pauseCount ?? 0,
    };
    if (finMs >= 1000) {
      jobHistory.unshift(entry);
      saveHistory(jobHistory);
    }
    activeJobTracker = null;
    const sec = Math.floor(finMs / 1000);
    pushEvent(`Kesim tamamlandı: ${jobName} (${Math.floor(sec / 60)} dk ${sec % 60} sn).`, 'ok');
  }

  if (d.isRunning && !wasPaused && d.isPaused) {
    if (activeJobTracker) activeJobTracker.pauseCount += 1;
    pushEvent('UYARI: Makine kesim sırasında DURAKLATILDI!', 'warn');
  } else if (d.isRunning && wasPaused && !d.isPaused) {
    pushEvent('Kesim devam ettirildi.', 'info');
  }

  wasRunning = d.isRunning;
  wasPaused = d.isPaused;

  const totalUnits = d.progressTotal?.val35 ?? 0;
  const doneUnits = d.progressDone?.val35 ?? 0;

  let progressPercent = null;
  let remainingPercent = null;
  let estRemainingMs = null;
  let estFinishIso = null;

  if (totalUnits > 0 && doneUnits >= 0) {
    progressPercent = Number(Math.max(0, Math.min(100, (doneUnits / totalUnits) * 100)).toFixed(2));
    remainingPercent = Number(Math.max(0, 100 - progressPercent).toFixed(2));
    if ((d.isRunning || d.isPaused) && doneUnits > 0 && totalUnits > doneUnits && elapsedMs > 0) {
      estRemainingMs = Math.round((elapsedMs / doneUnits) * (totalUnits - doneUnits));
      estFinishIso = new Date(Date.now() + estRemainingMs).toISOString();
    } else if (!d.isRunning && progressPercent >= 100) {
      estRemainingMs = 0;
    }
  }

  const posXmm = d.posX ? Number((d.posX.valSigned / 1000).toFixed(3)) : state.live.posXmm;
  const posYmm = d.posY ? Number((d.posY.valSigned / 1000).toFixed(3)) : state.live.posYmm;
  const originXmm = d.originX ? Number((d.originX.valSigned / 1000).toFixed(3)) : state.live.originXmm;
  const originYmm = d.originY ? Number((d.originY.valSigned / 1000).toFixed(3)) : state.live.originYmm;

  if (d.isRunning && !d.isPaused) {
    recordTrailPoint(posXmm, posYmm);
  }

  const activeFileName = state.live.activeFileName;
  const activePreviewCached = Boolean(
    d.activeSlot && activeFileName && hasValidPreviewCache(d.activeSlot, activeFileName),
  );

  // Dosya sayısı (0x0405) veya boş flash alanı (0x0407) değiştiyse yeni/güncel dosya var demektir
  const curDocCount = d.slow?.docCount?.val35 ?? state.live.memoryFileCount;
  const curFreeFlash = d.slow?.flashFree?.val35 ?? state.live.freeFlashBytes;
  if (
    (curDocCount !== null && prevDocCountForSync !== null && curDocCount !== prevDocCountForSync) ||
    (curFreeFlash !== null && prevFreeFlashForSync !== null && curFreeFlash !== prevFreeFlashForSync)
  ) {
    syncNeedsInventory = true;
    syncFailedCooldown.clear();
  }
  if (curDocCount !== null) prevDocCountForSync = curDocCount;
  if (curFreeFlash !== null) prevFreeFlashForSync = curFreeFlash;

  const nextPollMs = d.isRunning || d.isPaused ? ACTIVE_POLL_MS : IDLE_POLL_MS;

  state.live = {
    ...state.live,
    online: true,
    portBusy: false,
    updatedAt: nowIso,
    lastGoodDataAt: nowIso,
    latencyMs: d.st.latencyMs,
    socketHoldMs: session.durationMs,
    currentPollMs: nextPollMs,
    statusCode: d.statusCode,
    statusHex: `0x${d.statusCode.toString(16).padStart(6, '0')}`,
    statusLabel,
    isRunning: d.isRunning,
    isPaused: d.isPaused,
    activeSlot: d.activeSlot,
    activePreviewCached,
    originXmm,
    originYmm,
    progressDone: doneUnits,
    progressTotal: totalUnits,
    progressPercent,
    remainingPercent,
    activeElapsedMs: elapsedMs,
    estRemainingMs,
    estFinishIso,
    lastJobDurationMs: d.prevWorkMs?.val35 > 0 ? d.prevWorkMs.val35 : cachedLastJobMs,
    lastJobRawZeroWhileRunning: d.isRunning && (d.prevWorkMs?.val35 ?? 0) === 0,
    posXum: d.posX?.valSigned ?? state.live.posXum,
    posYum: d.posY?.valSigned ?? state.live.posYum,
    posXmm,
    posYmm,
    totalWorkCount: d.slow?.workCount?.val35 ?? state.live.totalWorkCount,
    memoryFileCount: d.slow?.docCount?.val35 ?? state.live.memoryFileCount,
    totalFlashBytes: d.slow?.flashTotal?.val35 ?? state.live.totalFlashBytes,
    freeFlashBytes: d.slow?.flashFree?.val35 ?? state.live.freeFlashBytes,
    totalWorkTimeSec: d.slow?.workTime?.val35 ?? state.live.totalWorkTimeSec,
    laser1OnTimeSec: d.slow?.laser1Time?.val35 ?? state.live.laser1OnTimeSec,
    laser2OnTimeSec: d.slow?.laser2Time?.val35 ?? state.live.laser2OnTimeSec,
    totalOpenTimeSec: d.slow?.openTime?.val35 ?? state.live.totalOpenTimeSec,
  };

  // Arka Plan Boşta Senkronizasyon Tetikleyici (kesim sırasında ASLA çalışmaz!)
  if (d.isRunning || d.isPaused) {
    if (!state.sync.lastFinishedAt || syncQueue.length > 0 || syncNeedsInventory) {
      state.sync.active = false;
      state.sync.currentFile = null;
      state.sync.statusText = 'Kesim sürüyor — boşta devam edecek';
    }
  } else {
    maybeRunIdleSyncStep(client);
  }

  return nextPollMs;
}

// --- Arka Plan Boşta Önbellek Senkronizasyonu (Önce Yeni & Aktif Dosyalar) ---

async function buildSyncInventory(client) {
  const session = await client.withSession(async ({ rawQuery, readMemory }) => {
    const st = await readMemory(0x04, 0x00);
    if (!st || ((st.val35 ?? 0) & 0x01) === 1) return { abortedByRun: true };

    const cnt = await readMemory(0x04, 0x05);
    const total = cnt?.val35 ?? 0;
    const files = [];
    for (let slot = 1; slot <= total && slot <= 99; slot++) {
      const nameRes = await rawQuery(
        [0xe8, 0x01, 0x00, slot],
        (d) => d.length >= 4 && d[0] === 0xe8 && d[1] === 0x01,
        220,
      );
      const name = nameRes ? decodeAscii(nameRes.decoded.subarray(4)) : `Slot-${slot}`;
      const [rHi, rLo] = slotRuntimeAddr(slot);
      const timeRes = await readMemory(rHi, rLo, 180);
      files.push({ slot, name, runtimeMs: timeRes?.val35 ?? 0 });
    }
    return { abortedByRun: false, total, files };
  });

  if (session.portBusy || !session.data || session.data.abortedByRun) {
    return false;
  }

  const { total, files } = session.data;
  const missing = [];
  let cachedCount = 0;

  for (const f of files) {
    if (hasValidPreviewCache(f.slot, f.name, f.runtimeMs)) {
      cachedCount++;
    } else {
      missing.push(f);
    }
  }

  // Öncelik sırası: 1) Aktif seçili slot, 2) En yeni yüklenen slotlar (büyükten küçüğe: N -> 1)
  const activeSlot = state.live.activeSlot;
  missing.sort((a, b) => {
    if (a.slot === activeSlot) return -1;
    if (b.slot === activeSlot) return 1;
    return b.slot - a.slot;
  });

  syncQueue = missing;
  syncNeedsInventory = false;
  state.sync.totalFiles = total;
  state.sync.cachedCount = cachedCount;

  if (missing.length === 0) {
    state.sync.active = false;
    state.sync.currentFile = null;
    state.sync.lastFinishedAt = new Date().toISOString();
    state.sync.statusText = `Tüm dosyalar hazır (${cachedCount}/${total})`;
  } else {
    state.sync.statusText = `Hazırlanıyor (${cachedCount}/${total})`;
  }
  return true;
}

function maybeRunIdleSyncStep(client) {
  if (syncInProgress) return;
  if (state.live.isRunning || state.live.isPaused || state.live.portBusy || state.live.pausedByUser) return;
  if (!syncNeedsInventory && syncQueue.length === 0) return;
  // Turlar arasında RDWorks ve normal izlemeye nefes alanı bırak
  if (Date.now() - syncLastRunAt < 900) return;

  syncInProgress = true;
  (async () => {
    try {
      if (syncNeedsInventory) {
        state.sync.active = true;
        state.sync.statusText = 'Hafıza taranıyor...';
        const ok = await buildSyncInventory(client);
        if (!ok) {
          state.sync.active = false;
          return;
        }
      }

      if (syncQueue.length === 0) return;

      // Cooldown'da olmayan ilk dosyayı al
      const now = Date.now();
      const idx = syncQueue.findIndex((item) => {
        const until = syncFailedCooldown.get(`${item.slot}:${item.name}`) || 0;
        return now >= until;
      });
      if (idx === -1) {
        state.sync.active = false;
        return;
      }

      const next = syncQueue[idx];
      if (state.live.isRunning || state.live.isPaused || state.live.portBusy || state.live.pausedByUser) {
        state.sync.active = false;
        return;
      }

      state.sync.active = true;
      state.sync.currentFile = `#${next.slot} ${next.name}`;
      state.sync.statusText = `Önbelleğe alınıyor: #${next.slot} ${next.name} (${state.sync.cachedCount}/${state.sync.totalFiles})`;

      const res = await fetchOrLoadPreview(client, next.slot, next.name, next.runtimeMs);
      if (res && (res.blockedByRunning || res.portBusy)) {
        state.sync.active = false;
        state.sync.currentFile = null;
        return;
      }
      if (res && !res.error) {
        syncQueue.splice(idx, 1);
        state.sync.cachedCount = Math.min(state.sync.totalFiles, state.sync.cachedCount + 1);
        if (next.slot === state.live.activeSlot) {
          state.live.activePreviewCached = true;
        }
        if (syncQueue.length === 0) {
          state.sync.active = false;
          state.sync.currentFile = null;
          state.sync.lastFinishedAt = new Date().toISOString();
          state.sync.statusText = `Tüm dosyalar hazır (${state.sync.cachedCount}/${state.sync.totalFiles})`;
          pushEvent(`Hafıza önbellek senkronizasyonu tamamlandı (${state.sync.cachedCount}/${state.sync.totalFiles} dosya hazır).`, 'ok');
        } else {
          state.sync.statusText = `Hazırlanıyor (${state.sync.cachedCount}/${state.sync.totalFiles})`;
        }
      } else {
        // Hatalı tek dosya tüm kuyruğu kilitlemesin (60 sn sonra tekrar dene)
        syncFailedCooldown.set(`${next.slot}:${next.name}`, Date.now() + 60_000);
      }
    } catch {
      state.sync.active = false;
    } finally {
      syncLastRunAt = Date.now();
      syncInProgress = false;
    }
  })();
}

// --- Dosya Önizleme (Önbellekli, Güvenlik Korumalı) ---

function getPreviewCachePath(slot, name) {
  const safe = String(name || `slot_${slot}`).replace(/[^a-zA-Z0-9_-]/g, '_');
  return path.join(PREVIEW_CACHE_DIR, `slot-${slot}-${safe}.json`);
}

function hasValidPreviewCache(slot, name, expectedRuntimeMs = null) {
  try {
    const p = getPreviewCachePath(slot, name);
    if (!fs.existsSync(p)) return false;
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    if (!data || data.cacheVersion !== 3 || !Array.isArray(data.paths)) return false;
    // Aynı isimli dosya üzerine farklı bir dosya yazıldıysa ve kayıtlı süresi değiştiyse önbelleği yenile
    if (
      expectedRuntimeMs !== null &&
      expectedRuntimeMs > 0 &&
      data.runtimeMs !== undefined &&
      data.runtimeMs > 0 &&
      data.runtimeMs !== expectedRuntimeMs
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchOrLoadPreview(client, slot, nameHint = '', runtimeMsHint = null) {
  fs.mkdirSync(PREVIEW_CACHE_DIR, { recursive: true });

  // Önbellekte v2 formatında ve güncel varsa makine kesimde olsa bile anında dön
  if (nameHint && hasValidPreviewCache(slot, nameHint, runtimeMsHint)) {
    const cacheFile = getPreviewCachePath(slot, nameHint);
    const cached = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    return { ...cached, fromCache: true };
  }

  // Aktif kesim sırasında .rd dosya indirmesi yapma (güvenlik)
  if (state.live.isRunning) {
    return {
      blockedByRunning: true,
      message: 'Makine şu an kesimde. Güvenlik için yeni dosya önizleme indirmesi kesim bittiğinde yapılabilir.',
    };
  }

  const session = await client.withSession(async ({ rawQuery, readMemory, downloadBlock }) => {
    // İndirmeye başlamadan hemen önce makinenin hâlâ boşta olduğunu anakarttan doğrula
    const st = await readMemory(0x04, 0x00);
    if (!st || ((st.val35 ?? 0) & 0x01) === 1) {
      return { blockedByRunning: true, message: 'Makine kesime geçtiği için önizleme indirmesi durduruldu.' };
    }

    const meta = await rawQuery(
      [0xe5, 0x00, slot & 0xff],
      (d) => d.length >= 3 && d[0] === 0xe5 && d[1] === 0x00 && d[2] === (slot & 0xff),
      600,
    );
    if (!meta) throw new Error(`Slot #${slot} indirme başlığı okunamadı.`);

    const chunks = [];
    let fileName = nameHint || `Slot-${slot}`;
    const maxPayloadPerBlock = 2114;
    const maxBlocks = 512; // ~1 MB üst sınır

    for (let blockNum = 0; blockNum < maxBlocks; blockNum++) {
      const { payload, wireLen, endedBy } = await downloadBlock(slot, blockNum);
      if (!payload || payload.length === 0) {
        if (chunks.length > 0) break;
        throw new Error(`Slot #${slot} veri bloğu boş döndü.`);
      }

      let body = payload;
      if (blockNum === 0 && body.length >= 3 && body[0] === 0xe7 && body[1] === 0x01) {
        const z = body.indexOf(0, 2);
        if (z !== -1) {
          const parsedName = body.subarray(2, z).toString('ascii').trim();
          if (parsedName) fileName = parsedName;
          body = body.subarray(z + 1);
        }
      }

      const eofIdx = body.indexOf(0xd7);
      if (eofIdx !== -1) {
        chunks.push(body.subarray(0, eofIdx));
        break;
      }

      chunks.push(body);
      if (body.includes(Buffer.alloc(32, 0x76))) break;
      if (endedBy === 'short_fragment' && wireLen < maxPayloadPerBlock) break;
    }

    const rawRd = trimDownloadPadding(Buffer.concat(chunks));
    const parsed = extractRdPreviewPaths(rawRd);
    return {
      slot,
      name: fileName,
      runtimeMs: runtimeMsHint ?? 0,
      rawBytes: rawRd.length,
      fetchedAt: new Date().toISOString(),
      ...parsed,
    };
  });

  if (session.portBusy) {
    return { portBusy: true, message: 'UDP 40200 portu RDWorks tarafından kullanılıyor.' };
  }
  if (session.data?.blockedByRunning) {
    return session.data;
  }

  const result = session.data;
  const cacheFile = getPreviewCachePath(slot, result.name);
  try {
    fs.writeFileSync(cacheFile, JSON.stringify(result), 'utf8');
  } catch {
    // ignore
  }
  return { ...result, fromCache: false };
}

// --- Başlatma ---

function openBrowser(url) {
  if (NO_OPEN) return;
  if (process.platform === 'win32') {
    exec(`start "" "${url}"`);
  } else if (process.platform === 'darwin') {
    exec(`open "${url}"`);
  } else {
    exec(`xdg-open "${url}"`);
  }
}

const TR_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const TR_DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

function formatTrDateShort(dateObj) {
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${day} ${TR_MONTHS[dateObj.getMonth()]} ${dateObj.getFullYear()} - ${TR_DAYS[dateObj.getDay()]}`;
}

function buildCsv(items) {
  const header = 'Tarih;Dosya (Slot);Başlangıç;Bitiş;Süre (sn);Süre (ss:dd:sn);Duraklama Sayısı';
  const rows = items.map((j) => {
    const startD = new Date(j.startedAt);
    const endD = new Date(j.finishedAt);
    const dateStr = formatTrDateShort(endD);
    const startStr = startD.toLocaleTimeString('tr-TR');
    const endStr = endD.toLocaleTimeString('tr-TR');
    const sec = Math.round((j.durationMs || 0) / 1000);
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    const safeName = String(j.fileName || '-').replace(/;/g, ',');
    const fileWithSlot = j.slot ? `${safeName} (#${j.slot})` : safeName;
    return `${dateStr};${fileWithSlot};${startStr};${endStr};${sec};${h}:${m}:${s};${j.pauseCount ?? 0}`;
  });
  return '\uFEFF' + [header, ...rows].join('\r\n');
}

async function main() {
  const udp = new EphemeralRuidaClient();
  let stopped = false;
  let pollTimer = null;

  const scheduleNext = (delayMs) => {
    if (stopped) return;
    pollTimer = setTimeout(async () => {
      let nextDelay = ACTIVE_POLL_MS;
      try {
        nextDelay = await pollController(udp);
      } catch (err) {
        pushEvent(`Beklenmeyen UDP hatası: ${err.message}`, 'warn');
        nextDelay = BUSY_BACKOFF_MS;
      }
      scheduleNext(nextDelay);
    }, delayMs);
  };

  const firstDelay = await pollController(udp).catch(() => BUSY_BACKOFF_MS);
  scheduleNext(firstDelay);

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', `http://127.0.0.1:${HTTP_PORT}`);
    const urlPath = urlObj.pathname;

    if (urlPath === '/' || urlPath === '/index.html') {
      try {
        const html = fs.readFileSync(UI_HTML_PATH, 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(html);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`UI dosyası okunamadı: ${err.message}`);
      }
      return;
    }

    if (urlPath.startsWith('/fonts/')) {
      const fileName = urlPath.slice('/fonts/'.length);
      if (ALLOWED_FONTS.has(fileName)) {
        const fontPath = path.join(FONTS_DIR, fileName);
        if (fs.existsSync(fontPath)) {
          res.writeHead(200, {
            'Content-Type': 'font/woff2',
            'Cache-Control': 'public, max-age=86400',
          });
          res.end(fs.readFileSync(fontPath));
          return;
        }
      }
      res.writeHead(404);
      res.end('Font Not Found');
      return;
    }

    if (urlPath === '/api/control' && req.method === 'POST') {
      let rawBody = '';
      for await (const chunk of req) {
        rawBody += chunk;
        if (rawBody.length > 2048) break;
      }
      let action = '';
      try {
        action = String(JSON.parse(rawBody || '{}').action || '').toLowerCase();
      } catch {
        action = '';
      }
      const cmdDef = MACHINE_CONTROL_CMDS[action];
      if (!cmdDef) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'Geçersiz kontrol komutu.' }));
        return;
      }
      try {
        const session = await udp.withSession(({ sendCommand }) => sendCommand(cmdDef.bytes));
        if (session.portBusy) {
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: false, portBusy: true, error: 'Port 40200 şu an RDWorks tarafından kullanılıyor.' }));
          return;
        }
        pushEvent(`Makine komutu gönderildi: ${cmdDef.label}${session.data?.ack ? ' (ACK ✓)' : ''}.`, action === 'stop' ? 'warn' : 'ok');
        clearTimeout(pollTimer);
        scheduleNext(120);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, action, ack: Boolean(session.data?.ack), latencyMs: session.data?.latencyMs ?? null }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
      return;
    }

    if (urlPath === '/api/status') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(state));
      return;
    }

    if (urlPath === '/api/history') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ items: jobHistory }));
      return;
    }

    if (urlPath === '/api/history.csv') {
      const csv = buildCsv(jobHistory);
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="ruida-uretim-gecmisi.csv"',
      });
      res.end(csv);
      return;
    }

    if (urlPath === '/api/clear-trail' && req.method === 'POST') {
      state.trail = [];
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    if (urlPath === '/api/toggle-pause' && req.method === 'POST') {
      state.live.pausedByUser = !state.live.pausedByUser;
      pushEvent(
        state.live.pausedByUser
          ? 'İzleme kullanıcı tarafından duraklatıldı (port 40200 serbest).'
          : 'İzleme kullanıcı tarafından devam ettirildi.',
        'info',
      );
      if (!state.live.pausedByUser) {
        clearTimeout(pollTimer);
        scheduleNext(50);
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ pausedByUser: state.live.pausedByUser }));
      return;
    }

    if (urlPath === '/api/files') {
      try {
        const session = await udp.withSession(async ({ rawQuery, readMemory }) => {
          const cnt = await readMemory(0x04, 0x05);
          const total = cnt?.val35 ?? 0;
          const files = [];
          for (let slot = 1; slot <= total && slot <= 99; slot++) {
            const nameRes = await rawQuery(
              [0xe8, 0x01, 0x00, slot],
              (d) => d.length >= 4 && d[0] === 0xe8 && d[1] === 0x01,
              250,
            );
            const name = nameRes ? decodeAscii(nameRes.decoded.subarray(4)) : `Slot-${slot}`;
            const [rHi, rLo] = slotRuntimeAddr(slot);
            const [cHi, cLo] = slotCountAddr(slot);
            const timeRes = await readMemory(rHi, rLo, 200);
            const countRes = await readMemory(cHi, cLo, 200);
            const hasCache = hasValidPreviewCache(slot, name);
            files.push({
              slot,
              name,
              runtimeMs: timeRes?.val35 ?? 0,
              cutCount: countRes?.val35 ?? 0,
              isActive: slot === state.live.activeSlot,
              previewCached: hasCache,
            });
          }
          return { total, fetchedAt: new Date().toISOString(), files };
        });

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        if (session.portBusy) {
          res.end(JSON.stringify({ portBusy: true, files: [] }));
        } else {
          res.end(JSON.stringify(session.data));
        }
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }

    if (urlPath === '/api/active-preview') {
      const slot = state.live.activeSlot;
      const name = state.live.activeFileName || '';
      if (!slot) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ empty: true, message: 'Seçili aktif dosya henüz okunmadı.' }));
        return;
      }
      try {
        const preview = await fetchOrLoadPreview(udp, slot, name);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(preview));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }

    if (urlPath === '/api/file-preview') {
      const slot = Number(urlObj.searchParams.get('slot'));
      const name = urlObj.searchParams.get('name') || '';
      if (!Number.isInteger(slot) || slot < 1 || slot > 99) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Geçersiz slot numarası.' }));
        return;
      }
      try {
        const preview = await fetchOrLoadPreview(udp, slot, name);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(preview));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  });

  server.on('error', (err) => {
    stopped = true;
    clearTimeout(pollTimer);
    if (err.code === 'EADDRINUSE') {
      console.error(`\n[HATA] Web portu ${HTTP_PORT} zaten kullanımda. Tarayıcıda http://localhost:${HTTP_PORT} adresini açın.\n`);
    } else {
      console.error(`\n[HATA] Web sunucusu başlatılamadı: ${err.message}\n`);
    }
    process.exit(1);
  });

  server.listen(HTTP_PORT, '127.0.0.1', () => {
    const url = `http://localhost:${HTTP_PORT}`;
    console.log('');
    console.log('==============================================================');
    console.log('  Ruida RDC6442G Harici Atölye İzleme Paneli (RDWorks Uyumlu)');
    console.log(`  Tarayıcı Adresi : ${url}`);
    console.log(`  Lazer Makinesi  : ${RUIDA_HOST}:${RUIDA_PORT} (Salt-okunur)`);
    console.log(`  Port 40200 Modu : Kısa-açma (~6-10 ms/tur, %99+ serbest)`);
    console.log('  Kapatmak için   : Bu pencereyi kapatın veya Ctrl+C basın');
    console.log('==============================================================');
    console.log('');
    openBrowser(url);
  });

  const shutdown = () => {
    stopped = true;
    clearTimeout(pollTimer);
    server.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main();
