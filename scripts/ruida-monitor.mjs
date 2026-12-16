#!/usr/bin/env node
/**
 * Ruida RDC6442G Salt-Okunur (Read-Only) UDP Canlı İzleme ve Register Tarama Aracı
 *
 * GÜVENLİK: Bu script yalnızca `0xDA 0x00 <hi> <lo>` (READ) paketleri gönderir.
 * Hiçbir yazma, eksen hareketi veya lazer tetikleme komutu göndermez.
 *
 * Kullanım:
 *   node scripts/ruida-monitor.mjs                   # 1 sn aralıkla canlı izleme
 *   node scripts/ruida-monitor.mjs --once            # Tek seferlik anlık durum oku ve çık
 *   node scripts/ruida-monitor.mjs --log             # Canlı izle + değişimleri data/ruida-probe-log.jsonl'a kaydet
 *   node scripts/ruida-monitor.mjs --scan            # 0x0400-0x043F ve 0x0500-0x057F salt-okunur tarama
 *   node scripts/ruida-monitor.mjs --host=192.168.1.21 --interval=1000
 */

import dgram from 'node:dgram';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(`--${name}`);
const getArg = (name, fallback) => {
  const prefix = `--${name}=`;
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
};

const HOST = getArg('host', '192.168.1.21');
const REMOTE_PORT = Number(getArg('port', '50200'));
const LOCAL_PORT = Number(getArg('local-port', '40200'));
const MAGIC = Number(getArg('magic', '0x88'));
const INTERVAL_MS = Math.max(250, Number(getArg('interval', '1000')));
const TIMEOUT_MS = Number(getArg('timeout', '500'));
const ONCE = hasFlag('once');
const SCAN = hasFlag('scan');
const ENABLE_LOG = hasFlag('log');
const LOG_FILE = path.resolve(process.cwd(), 'data', 'ruida-probe-log.jsonl');

// --- Ruida Swizzle / Packet Helpers ---

function swizzleByte(b, magic = MAGIC) {
  b ^= (b >> 7) & 0xff;
  b ^= (b << 7) & 0xff;
  b ^= (b >> 7) & 0xff;
  b ^= magic;
  b = (b + 1) & 0xff;
  return b;
}

function unswizzleByte(b, magic = MAGIC) {
  b = (b - 1) & 0xff;
  b ^= magic;
  b ^= (b >> 7) & 0xff;
  b ^= (b << 7) & 0xff;
  b ^= (b >> 7) & 0xff;
  return b;
}

function buildReadPacket(hi, lo) {
  const payload = [0xda, 0x00, hi & 0xff, lo & 0xff];
  const swizzled = Buffer.from(payload.map((b) => swizzleByte(b)));
  let sum = 0;
  for (const b of swizzled) sum = (sum + b) & 0xffff;
  const pkt = Buffer.alloc(2 + swizzled.length);
  pkt.writeUInt16BE(sum, 0);
  swizzled.copy(pkt, 2);
  return pkt;
}

/**
 * Ruida 5-byte (35-bit) Big-Endian 7-bit-encoded integer decoder
 */
function decodeRuida35(bytes) {
  if (!bytes || bytes.length < 5) return null;
  let val = 0n;
  for (let i = 0; i < 5; i++) {
    val = (val << 7n) | BigInt(bytes[i] & 0x7f);
  }
  return Number(val);
}

/**
 * Signed 32-bit interpretation for coordinates / negative sentinel values
 */
function decodeSigned32(bytes) {
  const u = decodeRuida35(bytes);
  if (u === null) return null;
  // Convert lower 32 bits as signed
  return u | 0;
}

function formatDuration(sec) {
  if (sec === null || sec === undefined || sec < 0 || !Number.isFinite(sec)) return '-';
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatDurationMs(ms) {
  if (ms === null || ms === undefined || ms < 0 || !Number.isFinite(ms)) return '-';
  const base = formatDuration(Math.floor(ms / 1000));
  const rem = Math.floor(ms % 1000);
  return `${base}.${String(rem).padStart(3, '0')}`;
}

function hex2(n) {
  return n.toString(16).padStart(2, '0').toUpperCase();
}

function formatStatusBits(val) {
  if (val === null) return 'Bilinmiyor';
  const bits = [];
  for (let i = 0; i < 24; i++) {
    if ((val >> i) & 1) bits.push(`b${i}`);
  }
  const hints = [];
  if (val & 0x01) hints.push('BIT0(Moving/Ready)');
  if (val & 0x10) hints.push('BIT4(JobRunning?)');
  if (val & 0x0800) hints.push('BIT11');
  if (val & 0x10000) hints.push('BIT16');
  return `0x${val.toString(16).padStart(6, '0')} [${bits.join(', ')}] ${hints.length ? '→ ' + hints.join(' ') : ''}`;
}

// --- Core Monitored Registers ---

const CORE_REGISTERS = [
  { key: 'status',      hi: 0x04, lo: 0x00, label: 'Makine Durumu (0x0400)',       kind: 'status' },
  { key: 'openTime',    hi: 0x04, lo: 0x01, label: 'Toplam Açık Süre (0x0401)',    kind: 'sec' },
  { key: 'workTime',    hi: 0x04, lo: 0x02, label: 'Toplam Çalışma Süresi (0402)', kind: 'sec' },
  { key: 'workCount',   hi: 0x04, lo: 0x03, label: 'Toplam İş Adedi (0x0403)',     kind: 'int' },
  { key: 'reg0404',     hi: 0x04, lo: 0x04, label: 'Doc/İş Süresi? (0x0404)',      kind: 'raw_sec' },
  { key: 'reg0405',     hi: 0x04, lo: 0x05, label: 'Önceki/Dosya Süre? (0x0405)',  kind: 'raw_sec' },
  { key: 'reg0406',     hi: 0x04, lo: 0x06, label: 'Toplam X Mesafe? (0x0406)',    kind: 'int' },
  { key: 'reg0407',     hi: 0x04, lo: 0x07, label: 'Toplam Y Mesafe? (0x0407)',    kind: 'int' },
  { key: 'prevWorkMs',  hi: 0x04, lo: 0x08, label: 'Son İş Süresi (0x0408, ms)',   kind: 'ms' },
  { key: 'reg0409',     hi: 0x04, lo: 0x09, label: 'Önceki İş Süresi? (0x0409)',   kind: 'raw_sec' },
  { key: 'reg040a',     hi: 0x04, lo: 0x0a, label: 'Register 0x040A',              kind: 'int' },
  { key: 'laser1Time',  hi: 0x04, lo: 0x11, label: 'Lazer-1 Tüp Süresi (0x0411)',  kind: 'sec' },
  { key: 'laser2Time',  hi: 0x04, lo: 0x12, label: 'Lazer-2 Tüp Süresi (0x0412)',  kind: 'sec' },
  { key: 'posX',        hi: 0x04, lo: 0x21, label: 'Anlık X Konumu (0x0421)',      kind: 'mm' },
  { key: 'posY',        hi: 0x04, lo: 0x31, label: 'Anlık Y Konumu (0x0431)',      kind: 'mm' },
  { key: 'cardId',      hi: 0x05, lo: 0x7e, label: 'Anakart ID (0x057E)',          kind: 'hex' },
];

// --- UDP Client ---

class RuidaClient {
  constructor() {
    this.sock = dgram.createSocket('udp4');
  }

  bind() {
    return new Promise((resolve, reject) => {
      this.sock.once('error', (err) => reject(err));
      this.sock.bind(LOCAL_PORT, () => resolve());
    });
  }

  query(hi, lo, timeoutMs = TIMEOUT_MS) {
    return new Promise((resolve) => {
      const pkt = buildReadPacket(hi, lo);
      const t0 = Date.now();
      let done = false;

      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          this.sock.off('message', onMsg);
          resolve(null);
        }
      }, timeoutMs);

      const onMsg = (msg) => {
        if (done) return;
        const decoded = Buffer.from([...msg].map((b) => unswizzleByte(b)));
        // Tek baytlık ACK (0xCC / 0xC6) paketini atla, gerçek DA 01 yanıtını bekle
        if (decoded.length === 1 && (decoded[0] === 0xcc || decoded[0] === 0xc6)) {
          return;
        }
        if (decoded.length >= 4 && decoded[0] === 0xda && decoded[1] === 0x01 && decoded[2] === hi && decoded[3] === lo) {
          done = true;
          clearTimeout(timer);
          this.sock.off('message', onMsg);
          const valBytes = decoded.slice(4);
          resolve({
            hi,
            lo,
            latencyMs: Date.now() - t0,
            rawHex: valBytes.toString('hex'),
            val35: decodeRuida35(valBytes),
            valSigned: decodeSigned32(valBytes),
          });
        }
      };

      this.sock.on('message', onMsg);
      this.sock.send(pkt, REMOTE_PORT, HOST);
    });
  }

  close() {
    try {
      this.sock.close();
    } catch {
      // ignore
    }
  }
}

function appendLog(entry) {
  if (!ENABLE_LOG) return;
  fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
  fs.appendFileSync(LOG_FILE, JSON.stringify(entry) + '\n', 'utf8');
}

function formatRegisterValue(reg, res) {
  if (!res) return 'TIMEOUT';
  switch (reg.kind) {
    case 'status':
      return formatStatusBits(res.val35);
    case 'sec':
      return `${formatDuration(res.val35)} (${res.val35} sn)`;
    case 'ms':
      return `${formatDurationMs(res.val35)} (${res.val35} ms)`;
    case 'raw_sec':
      if (res.val35 === 0x7fffffff) return `BOŞ/0x7FFFFFFF (hex=${res.rawHex})`;
      return `${res.val35} (${formatDuration(res.val35)}) [hex=${res.rawHex}]`;
    case 'mm':
      return `${(res.valSigned / 1000).toFixed(3)} mm`;
    case 'hex':
      return `0x${res.rawHex.toUpperCase()}`;
    default:
      return `${res.val35} [hex=${res.rawHex}]`;
  }
}

async function runScan(client) {
  console.log(`\n[TARAMA] ${HOST}:${REMOTE_PORT} üzerinde salt-okunur register taraması başlıyor...`);
  const ranges = [
    { hi: 0x04, from: 0x00, to: 0x3f },
    { hi: 0x05, from: 0x00, to: 0x7f },
  ];
  const found = {};

  for (const r of ranges) {
    for (let lo = r.from; lo <= r.to; lo++) {
      const res = await client.query(r.hi, lo, 250);
      if (res) {
        const addr = `0x${hex2(r.hi)}${hex2(lo)}`;
        found[addr] = { hex: res.rawHex, val35: res.val35 };
        // Standart boş/dolgu değerleri (0f11640000) dışında anlamlı olanları öne çıkar
        if (res.rawHex !== '0f11640000' && res.rawHex !== '0000000000') {
          console.log(`  ${addr}  hex=${res.rawHex}  val35=${res.val35}`);
        }
      }
    }
  }

  const outPath = path.resolve(process.cwd(), 'data', `ruida-scan-${Date.now()}.json`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify({ host: HOST, scannedAt: new Date().toISOString(), registers: found }, null, 2));
  console.log(`\n[TARAMA BİTTİ] Toplam ${Object.keys(found).length} register yanıt verdi.`);
  console.log(`Kayıt: ${outPath}`);
}

async function pollOnce(client, prevSnapshot, isFirst) {
  const ts = new Date().toISOString();
  const snap = {};
  const changes = [];

  for (const reg of CORE_REGISTERS) {
    const res = await client.query(reg.hi, reg.lo);
    snap[reg.key] = res ? { rawHex: res.rawHex, val35: res.val35, valSigned: res.valSigned } : null;

    if (prevSnapshot) {
      const prev = prevSnapshot[reg.key];
      const prevHex = prev ? prev.rawHex : null;
      const curHex = res ? res.rawHex : null;
      if (prevHex !== curHex && reg.key !== 'openTime') {
        changes.push({
          key: reg.key,
          label: reg.label,
          from: prev ? prev.val35 : null,
          to: res ? res.val35 : null,
          fromHex: prevHex,
          toHex: curHex,
        });
      }
    }
  }

  if (isFirst || ONCE) {
    console.log(`\n=== Ruida RDC6442G Anlık Durum (${HOST}:${REMOTE_PORT}) @ ${new Date().toLocaleTimeString('tr-TR')} ===`);
    for (const reg of CORE_REGISTERS) {
      const res = snap[reg.key];
      console.log(`  ${reg.label.padEnd(32)} : ${formatRegisterValue(reg, res)}`);
    }
    if (ENABLE_LOG) {
      appendLog({ type: 'snapshot', ts, snap });
    }
  } else if (changes.length > 0) {
    console.log(`\n[${new Date().toLocaleTimeString('tr-TR')}] DEĞİŞİM ALGILANDI (${changes.length} alan):`);
    for (const ch of changes) {
      const reg = CORE_REGISTERS.find((r) => r.key === ch.key);
      console.log(`  • ${ch.label.padEnd(30)} : ${ch.from} (${ch.fromHex})  -->  ${formatRegisterValue(reg, snap[ch.key])}`);
    }
    if (ENABLE_LOG) {
      appendLog({ type: 'change', ts, changes, snap });
    }
  } else {
    process.stdout.write('.');
  }

  return snap;
}

async function main() {
  const client = new RuidaClient();
  try {
    await client.bind();
  } catch (err) {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n[HATA] Yerel UDP port ${LOCAL_PORT} şu an başka bir program (muhtemelen RDWorks veya LightBurn) tarafından kullanılıyor.`);
      console.error('RDWorks / LightBurn kapatıp tekrar deneyin veya testi ayrı bir cihazdan çalıştırın.');
    } else {
      console.error(`\n[HATA] UDP soketi açılamadı: ${err.message}`);
    }
    process.exit(1);
  }

  if (SCAN) {
    await runScan(client);
    client.close();
    return;
  }

  if (ONCE) {
    await pollOnce(client, null, true);
    client.close();
    return;
  }

  console.log(`Ruida RDC6442G canlı izleme başlatıldı (${HOST}:${REMOTE_PORT}, aralık: ${INTERVAL_MS}ms).`);
  if (ENABLE_LOG) {
    console.log(`Değişim günlüğü aktif: ${LOG_FILE}`);
  }
  console.log('Çıkmak için Ctrl+C. Değişim olmayan turlarda "." basılır.\n');

  let prev = null;
  let running = true;

  process.on('SIGINT', () => {
    running = false;
    console.log('\nİzleme durduruldu.');
    client.close();
    process.exit(0);
  });

  prev = await pollOnce(client, null, true);
  while (running) {
    await new Promise((r) => setTimeout(r, INTERVAL_MS));
    if (!running) break;
    prev = await pollOnce(client, prev, false);
  }
}

main();
