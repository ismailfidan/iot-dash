#!/usr/bin/env node
/**
 * Ruida RDC6442G Canlı İzleme Tablosu (Salt-Okunur / Read-Only)
 *
 * GÜVENLİK: Yalnızca `0xDA 0x00` okuma sorguları gönderir; makineye hiçbir
 * yazma, hareket veya lazer komutu göndermez.
 *
 * Doğrudan Ruida Anakartından Okunan Canlı İlerleme Register'ları (RDLC-V8.00.67):
 *   - 0x0617 : Aktif işin gerçek geçen süresi (ms)
 *   - 0x0620 : Aktif işin toplam ilerleme birimi (Loading Bar %100 değeri)
 *   - 0x0621 : Aktif işin tamamlanan ilerleme birimi (Loading Bar anlık değeri)
 *
 * Kullanım:
 *   node scripts/ruida-dashboard.mjs
 *   node scripts/ruida-dashboard.mjs --once
 *   node scripts/ruida-dashboard.mjs --host=192.168.1.21 --interval=1000
 */

import dgram from 'node:dgram';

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
const INTERVAL_MS = Math.max(500, Number(getArg('interval', '1000')));
const TIMEOUT_MS = Number(getArg('timeout', '400'));
const ONCE = hasFlag('once');

// ANSI renkler
const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
  white: '\x1b[37m',
  gray: '\x1b[90m',
};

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

function buildReadPacket(hi, lo) {
  const payload = [0xda, 0x00, hi & 0xff, lo & 0xff];
  const swizzled = Buffer.from(payload.map(swizzleByte));
  let sum = 0;
  for (const b of swizzled) sum = (sum + b) & 0xffff;
  const pkt = Buffer.alloc(2 + swizzled.length);
  pkt.writeUInt16BE(sum, 0);
  swizzled.copy(pkt, 2);
  return pkt;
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

function decodeAscii(bytes) {
  if (!bytes || !bytes.length) return '';
  return bytes.toString('ascii').replace(/\0+$/g, '').trim();
}

function formatHMS(totalSec) {
  if (totalSec === null || totalSec === undefined || totalSec < 0 || !Number.isFinite(totalSec)) return '-';
  const s = Math.floor(totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatHoursTurkish(totalSec) {
  if (totalSec === null || totalSec === undefined || totalSec < 0) return '-';
  const s = Math.floor(totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${h.toLocaleString('tr-TR')} sa ${String(m).padStart(2, '0')} dk ${String(r).padStart(2, '0')} sn`;
}

function formatMs(ms) {
  if (ms === null || ms === undefined || ms < 0) return '-';
  const sec = Math.floor(ms / 1000);
  const rem = Math.floor(ms % 1000);
  return `${formatHMS(sec)}.${String(rem).padStart(3, '0')}`;
}

function stripAnsi(str) {
  return String(str).replace(/\x1b\[[0-9;]*m/g, '');
}

function padRight(str, width) {
  const len = stripAnsi(str).length;
  if (len >= width) return str;
  return str + ' '.repeat(width - len);
}

function renderProgressBar(pct, width = 36) {
  const clamped = Math.max(0, Math.min(100, pct));
  const filled = Math.round((clamped / 100) * width);
  const empty = width - filled;
  const barColor = clamped >= 100 ? C.green : C.cyan;
  return `${barColor}${'█'.repeat(filled)}${C.gray}${'░'.repeat(empty)}${C.reset}`;
}

class RuidaClient {
  constructor() {
    this.sock = dgram.createSocket('udp4');
  }

  bind() {
    return new Promise((resolve, reject) => {
      this.sock.once('error', reject);
      this.sock.bind(LOCAL_PORT, resolve);
    });
  }

  query(hi, lo) {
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
      }, TIMEOUT_MS);

      const onMsg = (msg) => {
        if (done) return;
        const decoded = Buffer.from([...msg].map(unswizzleByte));
        if (decoded.length === 1 && (decoded[0] === 0xcc || decoded[0] === 0xc6)) return;
        if (decoded.length >= 4 && decoded[0] === 0xda && decoded[1] === 0x01 && decoded[2] === hi && decoded[3] === lo) {
          done = true;
          clearTimeout(timer);
          this.sock.off('message', onMsg);
          const payload = decoded.slice(4);
          resolve({
            latencyMs: Date.now() - t0,
            payload,
            rawHex: payload.toString('hex'),
            val35: decodeRuida35(payload),
            valSigned: decodeSigned32(payload),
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

const session = {
  firmware: '-',
  cardId: '-',
  wasRunning: null,
  lastEvent: 'İzleme başlatıldı.',
  lastFinishedMs: null,
};

async function fetchStaticInfo(client) {
  const fw = await client.query(0x05, 0x7f);
  const cid = await client.query(0x05, 0x7e);
  if (fw) session.firmware = decodeAscii(fw.payload) || `0x${fw.rawHex}`;
  if (cid) session.cardId = `0x${cid.rawHex.toUpperCase()}`;
}

async function fetchLiveData(client) {
  const status = await client.query(0x04, 0x00);
  if (!status) {
    return { online: false };
  }

  // Sıralı sorgulama (UDP paket çakışmasını önler, LAN'da toplam ~10 ms sürer)
  const openTime = await client.query(0x04, 0x01);
  const workTime = await client.query(0x04, 0x02);
  const workCount = await client.query(0x04, 0x03);
  const docCount = await client.query(0x04, 0x05);
  const prevWorkMs = await client.query(0x04, 0x08);
  const laser1Time = await client.query(0x04, 0x11);
  const posX = await client.query(0x04, 0x21);
  const posY = await client.query(0x04, 0x31);

  // Canlı aktif iş ilerleme ve süre register'ları (RDC6442G)
  const liveElapsedMs = await client.query(0x06, 0x17);
  const progressTotal = await client.query(0x06, 0x20);
  const progressDone = await client.query(0x06, 0x21);

  const statusVal = status.val35 ?? 0;
  const isRunning = (statusVal & 0x01) === 1;
  const isPaused = (statusVal & 0x02) === 2;
  const nowStr = new Date().toLocaleTimeString('tr-TR');

  if (session.wasRunning === null) {
    if (isPaused) {
      session.lastEvent = `${nowStr} — Makine duraklatılmış durumda.`;
    } else if (isRunning) {
      session.lastEvent = `${nowStr} — Aktif kesim izleniyor.`;
    } else {
      session.lastEvent = `${nowStr} — Makine beklemede (hazır).`;
    }
  } else if (!session.wasRunning && isRunning) {
    session.lastEvent = `${nowStr} — Yeni kesim işi başladı!`;
  } else if (session.wasRunning && !isRunning) {
    const doneMs = prevWorkMs?.val35 || liveElapsedMs?.val35 || 0;
    session.lastFinishedMs = doneMs;
    session.lastEvent = `${nowStr} — İş tamamlandı! (Süre: ${formatMs(doneMs)})`;
    if (!ONCE) process.stdout.write('\x07');
  }
  session.wasRunning = isRunning;

  if (prevWorkMs?.val35 > 0) {
    session.lastFinishedMs = prevWorkMs.val35;
  }

  const totalUnits = progressTotal?.val35 ?? 0;
  const doneUnits = progressDone?.val35 ?? 0;
  const elapsedMs = liveElapsedMs?.val35 ?? 0;

  let pctDone = null;
  let pctRemaining = null;
  let estRemainingMs = null;
  let estFinishTime = null;

  if (totalUnits > 0 && doneUnits >= 0) {
    pctDone = Math.max(0, Math.min(100, (doneUnits / totalUnits) * 100));
    pctRemaining = Math.max(0, 100 - pctDone);
    if ((isRunning || isPaused) && doneUnits > 0 && totalUnits > doneUnits && elapsedMs > 0) {
      estRemainingMs = Math.round((elapsedMs / doneUnits) * (totalUnits - doneUnits));
      estFinishTime = new Date(Date.now() + estRemainingMs).toLocaleTimeString('tr-TR');
    } else if (!isRunning && pctDone >= 100) {
      estRemainingMs = 0;
    }
  }

  return {
    online: true,
    latencyMs: status.latencyMs,
    statusVal,
    isRunning,
    isPaused,
    openTimeSec: openTime?.val35 ?? null,
    workTimeSec: workTime?.val35 ?? null,
    workCount: workCount?.val35 ?? null,
    docCount: docCount?.val35 ?? null,
    prevWorkMs: prevWorkMs?.val35 ?? null,
    laser1TimeSec: laser1Time?.val35 ?? null,
    posXmm: posX ? posX.valSigned / 1000 : null,
    posYmm: posY ? posY.valSigned / 1000 : null,
    elapsedMs,
    totalUnits,
    doneUnits,
    pctDone,
    pctRemaining,
    estRemainingMs,
    estFinishTime,
  };
}

function renderTable(data) {
  const col1 = 24;
  const col2 = 30;
  const col3 = 52;

  const lineTop = `┌${'─'.repeat(col1 + 2)}┬${'─'.repeat(col2 + 2)}┬${'─'.repeat(col3 + 2)}┐`;
  const lineMid = `├${'─'.repeat(col1 + 2)}┼${'─'.repeat(col2 + 2)}┼${'─'.repeat(col3 + 2)}┤`;
  const lineBot = `└${'─'.repeat(col1 + 2)}┴${'─'.repeat(col2 + 2)}┴${'─'.repeat(col3 + 2)}┘`;
  const row = (a, b, c) =>
    `│ ${padRight(a, col1)} │ ${padRight(b, col2)} │ ${padRight(c, col3)} │`;

  const nowStr = new Date().toLocaleTimeString('tr-TR');
  const connBadge = data.online
    ? `${C.green}${C.bold}● BAĞLI${C.reset} ${C.gray}(${data.latencyMs} ms)${C.reset}`
    : `${C.red}${C.bold}● BAĞLANTI YOK${C.reset}`;

  let statusText = `${C.red}Okunamadı${C.reset}`;
  if (data.online) {
    if (data.isPaused) {
      statusText = `${C.yellow}${C.bold}⏸ DURAKLATILDI${C.reset}`;
    } else if (data.isRunning) {
      statusText = `${C.green}${C.bold}▶ ÇALIŞIYOR (KESİMDE)${C.reset}`;
    } else {
      statusText = `${C.yellow}${C.bold}■ BEKLEMEDE (HAZIR)${C.reset}`;
    }
  }

  const lines = [];
  lines.push('');
  lines.push(
    `${C.cyan}${C.bold}  RUIDA RDC6442G CANLI LAZER İZLEME PANELİ${C.reset}   ${C.gray}|${C.reset}  ${HOST}:${REMOTE_PORT}  ${C.gray}|${C.reset}  ${connBadge}  ${C.gray}|  ${nowStr}${C.reset}`,
  );

  // Üst Görsel Loading Bar (Ruida ekranındaki ilerleme çubuğu)
  if (data.online && data.pctDone !== null) {
    const bar = renderProgressBar(data.pctDone, 48);
    const pctColor = data.isRunning ? C.cyan : data.pctDone >= 100 ? C.green : C.yellow;
    lines.push('');
    lines.push(
      `  ${C.bold}İLERLEME:${C.reset}  [${bar}]  ${pctColor}${C.bold}%${data.pctDone.toFixed(2)}${C.reset}  ${C.gray}(Kalan: %${data.pctRemaining.toFixed(2)})${C.reset}`,
    );
  }

  lines.push('');
  lines.push(lineTop);
  lines.push(
    row(
      `${C.bold}Veri / Parametre${C.reset}`,
      `${C.bold}Anlık Değer${C.reset}`,
      `${C.bold}Ne Anlama Gelir?${C.reset}`,
    ),
  );
  lines.push(lineMid);

  if (data.online) {
    // 1. Aktif İş ve İlerleme Bloğu
    lines.push(row('Makine Durumu', statusText, `0x0400 durum kodu: 0x${data.statusVal.toString(16).padStart(6, '0')}`));

    const pctStr =
      data.pctDone !== null
        ? `${C.cyan}${C.bold}%${data.pctDone.toFixed(2)}${C.reset} ${C.gray}/ Kalan %${data.pctRemaining.toFixed(2)}${C.reset}`
        : `${C.gray}-${C.reset}`;
    lines.push(row('Tamamlanma / Kalan', pctStr, '0x0621 ÷ 0x0620 • Makine ekranındaki bar oranı'));

    const stepStr =
      data.totalUnits > 0
        ? `${data.doneUnits.toLocaleString('tr-TR')} / ${data.totalUnits.toLocaleString('tr-TR')}`
        : '-';
    lines.push(row('İş İlerleme Sayacı', stepStr, '0x0621 / 0x0620 • İşlenen / toplam veri birimi'));

    const elapsedStr =
      data.elapsedMs > 0
        ? `${C.white}${C.bold}${formatHMS(data.elapsedMs / 1000)}${C.reset}`
        : `${C.gray}00:00:00${C.reset}`;
    lines.push(row('Aktif İş Geçen Süre', elapsedStr, '0x0617 • Anakartın gerçek aktif kesim süresi'));

    let remStr = `${C.gray}-${C.reset}`;
    let remDesc = 'Geçen süre ve ilerleme oranına göre tahmini';
    if (data.estRemainingMs !== null) {
      if (data.estRemainingMs === 0) {
        remStr = `${C.green}00:00:00 (Bitti)${C.reset}`;
      } else {
        remStr = `${C.yellow}${C.bold}~${formatHMS(data.estRemainingMs / 1000)}${C.reset} ${C.gray}(${data.estFinishTime})${C.reset}`;
        remDesc = 'Orantılı tahmini kalan süre (tahmini bitiş saati)';
      }
    }
    lines.push(row('Tahmini Kalan Süre', remStr, remDesc));

    let lastJobText = `${C.gray}00:00:00.000${C.reset}`;
    if (data.prevWorkMs > 0) {
      lastJobText = `${C.white}${formatMs(data.prevWorkMs)}${C.reset}`;
    } else if (data.isRunning && session.lastFinishedMs) {
      lastJobText = `${C.gray}${formatMs(session.lastFinishedMs)} (önceki)${C.reset}`;
    } else if (data.isRunning) {
      lastJobText = `${C.gray}İş bitince güncellenir${C.reset}`;
    }
    lines.push(row('Son Biten İş Süresi', lastJobText, '0x0408 • Tamamlanan son kesimin kesin süresi'));

    lines.push(lineMid);

    // 2. Anlık Kafa Pozisyonu
    lines.push(
      row(
        'Anlık X Konumu',
        data.posXmm !== null ? `${C.cyan}${data.posXmm.toFixed(3)} mm${C.reset}` : '-',
        '0x0421 • Lazer kafasının yatay (X) pozisyonu',
      ),
    );
    lines.push(
      row(
        'Anlık Y Konumu',
        data.posYmm !== null ? `${C.cyan}${data.posYmm.toFixed(3)} mm${C.reset}` : '-',
        '0x0431 • Lazer kafasının dikey (Y) pozisyonu',
      ),
    );

    lines.push(lineMid);

    // 3. Kümülatif Makine Sayaçları
    lines.push(
      row(
        'Toplam İş Adedi',
        data.workCount !== null ? `${C.bold}${data.workCount.toLocaleString('tr-TR')} adet${C.reset}` : '-',
        '0x0403 • Makinede tamamlanan toplam iş sayısı',
      ),
    );
    lines.push(
      row(
        'Hafızadaki Dosya Sayısı',
        data.docCount !== null ? `${data.docCount} dosya` : '-',
        '0x0405 • Anakart dahili hafızasındaki dosya adedi',
      ),
    );
    lines.push(
      row(
        'Toplam Çalışma Süresi',
        formatHoursTurkish(data.workTimeSec),
        '0x0402 • Toplam kesim/işlem çalışma saati',
      ),
    );
    lines.push(
      row(
        'Lazer-1 Tüp Ömrü',
        formatHoursTurkish(data.laser1TimeSec),
        '0x0411 • Lazer tüpünün ateşleme yaptığı süre',
      ),
    );
    lines.push(
      row(
        'Makine Açık Kalma',
        formatHoursTurkish(data.openTimeSec),
        '0x0401 • Anakartın enerjili kaldığı toplam süre',
      ),
    );

    lines.push(lineMid);

    // 4. Donanım Bilgisi
    lines.push(
      row(
        'Anakart & Firmware',
        `${C.gray}${session.firmware}${C.reset}`,
        `0x057F/0x057E • Kart ID: ${session.cardId}`,
      ),
    );
  } else {
    lines.push(
      row(
        'Bağlantı Durumu',
        `${C.red}Yanıt Alınamadı${C.reset}`,
        `${HOST}:${REMOTE_PORT} erişilemiyor veya makine kapalı`,
      ),
    );
  }

  lines.push(lineBot);
  lines.push(`  ${C.bold}Son Olay:${C.reset} ${session.lastEvent}`);
  if (!ONCE) {
    lines.push(
      `  ${C.gray}Yenileme: ${(INTERVAL_MS / 1000).toFixed(1)} sn  •  Salt-okunur mod (güvenli)  •  Kapatmak için Ctrl+C${C.reset}`,
    );
  }
  lines.push('');

  if (!ONCE) {
    process.stdout.write('\x1b[2J\x1b[H');
  }
  process.stdout.write(lines.join('\n'));
}

async function main() {
  const client = new RuidaClient();
  try {
    await client.bind();
  } catch (err) {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n[HATA] Yerel UDP port ${LOCAL_PORT} başka bir program tarafından kullanılıyor.`);
      console.error('RDWorks, LightBurn veya başka bir lazer-izle penceresi açıksa kapatıp tekrar deneyin.\n');
    } else {
      console.error(`\n[HATA] UDP soketi açılamadı: ${err.message}\n`);
    }
    process.exit(1);
  }

  await fetchStaticInfo(client);

  if (ONCE) {
    const data = await fetchLiveData(client);
    renderTable(data);
    client.close();
    return;
  }

  let running = true;
  process.on('SIGINT', () => {
    running = false;
    console.log(`\n${C.gray}İzleme kapatıldı.${C.reset}`);
    client.close();
    process.exit(0);
  });

  while (running) {
    const data = await fetchLiveData(client);
    renderTable(data);
    await new Promise((r) => setTimeout(r, INTERVAL_MS));
  }
}

main();
