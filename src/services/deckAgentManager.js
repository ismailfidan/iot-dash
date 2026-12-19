import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { WebSocket } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AGENT_TEMPLATE_PATH = path.join(__dirname, '../../agent/tfr-deck-agent.ps1');
const ACK_TIMEOUT_MS = 6000;
const BROWSE_TIMEOUT_MS = 90000; // Kullanıcının Explorer penceresinde dosya seçmesi için 90 sn

function sanitizeDiscoveredApps(rawApps) {
  if (!Array.isArray(rawApps)) return [];
  const seen = new Set();
  const clean = [];
  for (const item of rawApps) {
    if (!item || typeof item !== 'object') continue;
    const name = String(item.name || '').trim().slice(0, 72);
    const appPath = String(item.path || '').replace(/[\r\n\0]/g, '').trim().slice(0, 420);
    if (!name || !appPath) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({
      name,
      path: appPath,
      category: String(item.category || 'Uygulama').trim().slice(0, 32),
    });
    if (clean.length >= 300) break;
  }
  clean.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  return clean;
}

class DeckAgentManager {
  constructor() {
    this.stateManager = null;
    this.connections = new Map(); // pcId -> { ws, connectedAt, hostname, remoteIp, discoveredApps }
    this.pendingAcks = new Map(); // reqId -> { resolve, timer }
  }

  attach(stateManager) {
    this.stateManager = stateManager;
    this.stateManager.setDeckRuntimeProvider((pcId) => this.getRuntimeInfo(pcId));
    this.stateManager.on('state:changed', (payload) => {
      const src = String(payload?.source || '');
      if (src === 'deck-status' || src === 'deck-agent') return;
      if (payload?.type !== 'state:snapshot') return;
      for (const pcId of this.connections.keys()) {
        this.sendWatchKeys(pcId, false);
      }
    });
  }

  getRuntimeInfo(pcId) {
    const conn = this.connections.get(pcId);
    const hasLiveSocket = Boolean(conn && conn.ws && conn.ws.readyState === WebSocket.OPEN);
    const inReconnectGrace = Boolean(conn && conn.offlineTimer);
    if (!hasLiveSocket && !inReconnectGrace) {
      return {
        online: false,
        hostname: conn?.hostname || '',
        connectedAt: null,
        discoveredApps: conn?.discoveredApps || [],
        openKeys: [],
        focusedKeyId: '',
        notifications: {},
      };
    }
    return {
      online: true,
      hostname: conn.hostname || '',
      connectedAt: conn.connectedAt,
      discoveredApps: conn.discoveredApps || [],
      openKeys: Array.isArray(conn.openKeys) ? conn.openKeys : [],
      focusedKeyId: conn.focusedKeyId || '',
      notifications: conn.notifications && typeof conn.notifications === 'object' ? conn.notifications : {},
    };
  }

  sendWatchKeys(pcId, force = false) {
    const conn = this.connections.get(pcId);
    if (!conn?.ws || conn.ws.readyState !== WebSocket.OPEN) return false;
    const pc = this.stateManager?.getDeckPcRaw(pcId);
    if (!pc) return false;
    const flatKeys = [];
    for (const k of Array.isArray(pc.keys) ? pc.keys : []) {
      if (!k) continue;
      if (k.actionType === 'folder' && Array.isArray(k.children)) {
        for (const c of k.children) {
          if (c) flatKeys.push(c);
        }
      } else {
        flatKeys.push(k);
      }
    }
    const keys = flatKeys
      .filter((k) => (k.actionType === 'launch_app' || k.actionType === 'open_url') && k.target)
      .map((k) => ({ id: k.id, actionType: k.actionType, target: k.target, title: k.title || '' }));
    const sig = JSON.stringify(keys);
    if (!force && conn.lastWatchSig === sig) return false;
    conn.lastWatchSig = sig;
    try {
      conn.ws.send(JSON.stringify({ type: 'watch_keys', keys }));
      return true;
    } catch {
      return false;
    }
  }

  getDiscoveredApps(pcId) {
    return this.connections.get(pcId)?.discoveredApps || [];
  }

  registerConnection(pcId, ws, remoteIp = '') {
    const prev = this.connections.get(pcId);
    const wasOnline = Boolean(
      prev && ((prev.ws && prev.ws.readyState === WebSocket.OPEN) || prev.offlineTimer)
    );
    if (prev?.offlineTimer) {
      clearTimeout(prev.offlineTimer);
      prev.offlineTimer = null;
    }
    if (prev?.ws && prev.ws !== ws && prev.ws.readyState === WebSocket.OPEN) {
      try {
        prev.ws.close(4000, 'replaced');
      } catch {}
    }

    this.connections.set(pcId, {
      ws,
      connectedAt: Date.now(),
      hostname: prev?.hostname || '',
      remoteIp,
      capabilities: [],
      discoveredApps: prev?.discoveredApps || [],
      openKeys: wasOnline && Array.isArray(prev?.openKeys) ? prev.openKeys : [],
      focusedKeyId: wasOnline && typeof prev?.focusedKeyId === 'string' ? prev.focusedKeyId : '',
      notifications:
        wasOnline && prev?.notifications && typeof prev.notifications === 'object'
          ? { ...prev.notifications }
          : {},
      lastWatchSig: '',
      offlineTimer: null,
    });

    console.log(`[DECK-AGENT] Bağlandı: ${pcId} (${remoteIp})`);
    if (!wasOnline) {
      this.stateManager?.broadcastFullSnapshot('deck-agent');
    }
  }

  unregisterConnection(pcId, ws) {
    const conn = this.connections.get(pcId);
    if (!conn || conn.ws !== ws) return;
    conn.ws = null;
    conn.lastWatchSig = '';
    if (conn.offlineTimer) {
      clearTimeout(conn.offlineTimer);
    }
    // Kısa ağ/yeniden bağlanma anlarında Stream Deck butonlarının pasife düşüp titremesini önle (2.5 sn bekleme)
    conn.offlineTimer = setTimeout(() => {
      const latest = this.connections.get(pcId);
      if (!latest || latest.ws) return;
      latest.offlineTimer = null;
      latest.connectedAt = null;
      latest.openKeys = [];
      latest.focusedKeyId = '';
      latest.notifications = {};
      console.log(`[DECK-AGENT] Ayrıldı: ${pcId}`);
      this.stateManager?.broadcastFullSnapshot('deck-agent');
    }, 2500);
  }

  disconnectPc(pcId) {
    const conn = this.connections.get(pcId);
    if (!conn) return;
    if (conn.offlineTimer) {
      clearTimeout(conn.offlineTimer);
      conn.offlineTimer = null;
    }
    if (conn.ws && (conn.ws.readyState === WebSocket.OPEN || conn.ws.readyState === WebSocket.CONNECTING)) {
      try {
        conn.ws.close(4001, 'revoked');
      } catch {}
    }
    this.connections.delete(pcId);
  }

  handleMessage(pcId, raw) {
    let msg;
    try {
      msg = JSON.parse(raw.toString('utf8'));
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    const conn = this.connections.get(pcId);
    if (!conn) return;

    if (msg.type === 'hello') {
      if (typeof msg.hostname === 'string' && msg.hostname.trim()) {
        conn.hostname = msg.hostname.trim().slice(0, 64);
      }
      if (Array.isArray(msg.capabilities)) {
        conn.capabilities = msg.capabilities.map((c) => String(c));
      }
      if (Array.isArray(msg.apps)) {
        conn.discoveredApps = sanitizeDiscoveredApps(msg.apps);
      }
      this.sendWatchKeys(pcId, true);
      this.stateManager?.broadcastFullSnapshot('deck-agent');
      return;
    }

    if (msg.type === 'ping') {
      if (conn.ws && conn.ws.readyState === WebSocket.OPEN) {
        try {
          conn.ws.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
        } catch {}
      }
      return;
    }

    if (msg.type === 'keys_status') {
      const nextOpen = Array.isArray(msg.openKeys)
        ? [...new Set(msg.openKeys.map((id) => String(id || '').trim()).filter(Boolean))].slice(0, 100)
        : [];
      const nextFocused = typeof msg.focusedKeyId === 'string' ? msg.focusedKeyId.trim().slice(0, 64) : '';
      const nextNotifications = {};
      if (msg.notifications && typeof msg.notifications === 'object' && !Array.isArray(msg.notifications)) {
        for (const [rawId, rawCount] of Object.entries(msg.notifications).slice(0, 100)) {
          const id = String(rawId || '').trim().slice(0, 64);
          const count = Math.floor(Number(rawCount) || 0);
          if (id && count > 0) {
            nextNotifications[id] = Math.min(999, count);
          }
        }
      }
      const serializeNotifs = (map) =>
        Object.keys(map || {})
          .sort()
          .map((k) => `${k}=${map[k]}`)
          .join(',');
      const prevSig = `${(conn.openKeys || []).join(',')}|${conn.focusedKeyId || ''}|${serializeNotifs(conn.notifications)}`;
      const nextSig = `${nextOpen.join(',')}|${nextFocused}|${serializeNotifs(nextNotifications)}`;
      if (prevSig !== nextSig) {
        conn.openKeys = nextOpen;
        conn.focusedKeyId = nextFocused;
        conn.notifications = nextNotifications;
        this.stateManager?.broadcastFullSnapshot('deck-status');
      }
      return;
    }

    if (msg.type === 'apps_list') {
      conn.discoveredApps = sanitizeDiscoveredApps(msg.apps);
      this.stateManager?.broadcastFullSnapshot('deck-agent');
      return;
    }

    if (msg.type === 'ack' && typeof msg.reqId === 'string') {
      const pending = this.pendingAcks.get(msg.reqId);
      if (pending) {
        clearTimeout(pending.timer);
        this.pendingAcks.delete(msg.reqId);
        pending.resolve({
          ok: Boolean(msg.ok),
          cancelled: Boolean(msg.cancelled),
          path: typeof msg.path === 'string' ? msg.path.replace(/[\r\n\0]/g, '').slice(0, 420) : '',
          name: typeof msg.name === 'string' ? msg.name.trim().slice(0, 64) : '',
          message: String(msg.message || (msg.ok ? 'Çalıştırıldı' : 'İşlem başarısız')).slice(0, 180),
        });
      }
    }
  }

  requestRescan(pcId) {
    const conn = this.connections.get(pcId);
    if (!conn?.ws || conn.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    try {
      conn.ws.send(JSON.stringify({ type: 'rescan_apps' }));
      return true;
    } catch {
      return false;
    }
  }

  sendRawCommand(pcId, payload, timeoutMs = ACK_TIMEOUT_MS) {
    const conn = this.connections.get(pcId);
    if (!conn?.ws || conn.ws.readyState !== WebSocket.OPEN) {
      return Promise.resolve({
        ok: false,
        offline: true,
        message: 'Hedef bilgisayar ajanı çevrimdışı.',
      });
    }

    const reqId = crypto.randomBytes(8).toString('hex');
    const message = JSON.stringify({ ...payload, reqId });

    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pendingAcks.delete(reqId);
        resolve({ ok: false, timeout: true, message: 'Ajan yanıt zaman aşımı.' });
      }, timeoutMs);

      this.pendingAcks.set(reqId, { resolve, timer });

      try {
        conn.ws.send(message);
      } catch (err) {
        clearTimeout(timer);
        this.pendingAcks.delete(reqId);
        resolve({ ok: false, message: err?.message || 'Gönderim hatası.' });
      }
    });
  }

  /**
   * Yerel Windows sunucu üzerinde doğrudan -STA Windows Gezgini dosya/klasör seçici açar.
   */
  openLocalWindowsBrowseDialog(mode = 'file', initialPath = '') {
    return new Promise((resolve) => {
      const psScript = `
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Windows.Forms
$mode = $env:TFR_BROWSE_MODE
$init = $env:TFR_BROWSE_INIT
$owner = New-Object System.Windows.Forms.Form
$owner.TopMost = $true
$owner.ShowInTaskbar = $false
$owner.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
$owner.Location = New-Object System.Drawing.Point(-2000, -2000)
$owner.Size = New-Object System.Drawing.Size(1, 1)
$owner.Show()
$owner.Activate()
try {
  if ($mode -eq 'folder') {
    $dlg = New-Object System.Windows.Forms.FolderBrowserDialog
    $dlg.Description = 'Stream Deck icin acilacak klasoru secin'
    $dlg.ShowNewFolderButton = $true
    if ($init -and (Test-Path $init -PathType Container)) { $dlg.SelectedPath = $init }
    if ($dlg.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK -and $dlg.SelectedPath) {
      $n = Split-Path -Path $dlg.SelectedPath -Leaf
      if (-not $n) { $n = $dlg.SelectedPath }
      Write-Output (@{ ok=$true; cancelled=$false; path=$dlg.SelectedPath; name=$n } | ConvertTo-Json -Compress)
    } else {
      Write-Output (@{ ok=$true; cancelled=$true; path=''; name='' } | ConvertTo-Json -Compress)
    }
  } else {
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.Title = 'Stream Deck icin uygulama / dosya secin'
    $dlg.Filter = 'Uygulamalar (*.exe;*.lnk;*.bat;*.cmd)|*.exe;*.lnk;*.bat;*.cmd|Tum Dosyalar (*.*)|*.*'
    $dlg.DereferenceLinks = $false
    if ($init) {
      $dir = if (Test-Path $init -PathType Container) { $init } else { Split-Path -Path $init -Parent }
      if ($dir -and (Test-Path $dir -PathType Container)) { $dlg.InitialDirectory = $dir }
    }
    if ($dlg.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK -and $dlg.FileName) {
      $n = [System.IO.Path]::GetFileNameWithoutExtension($dlg.FileName)
      Write-Output (@{ ok=$true; cancelled=$false; path=$dlg.FileName; name=$n } | ConvertTo-Json -Compress)
    } else {
      Write-Output (@{ ok=$true; cancelled=$true; path=''; name='' } | ConvertTo-Json -Compress)
    }
  }
} finally {
  $owner.Close()
  $owner.Dispose()
}
`;
      const encoded = Buffer.from(psScript, 'utf16le').toString('base64');
      const proc = spawn(
        'powershell.exe',
        ['-NoProfile', '-STA', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded],
        {
          windowsHide: true,
          env: {
            ...process.env,
            TFR_BROWSE_MODE: mode,
            TFR_BROWSE_INIT: initialPath,
          },
        }
      );

      let stdout = '';
      let settled = false;
      const done = (val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(val);
      };

      const timer = setTimeout(() => {
        try {
          proc.kill('SIGKILL');
        } catch {}
        done({ ok: false, status: 504, error: 'Seçim penceresi zaman aşımına uğradı.' });
      }, BROWSE_TIMEOUT_MS);

      proc.stdout.on('data', (d) => {
        stdout += d.toString('utf8');
      });
      proc.on('error', (err) => {
        done({ ok: false, status: 500, error: `Gezgin açılamadı: ${err.message}` });
      });
      proc.on('close', () => {
        const line = stdout.trim().split(/\r?\n/).pop() || '';
        try {
          const parsed = JSON.parse(line);
          done({
            ok: Boolean(parsed.ok),
            status: 200,
            cancelled: Boolean(parsed.cancelled),
            path: typeof parsed.path === 'string' ? parsed.path : '',
            name: typeof parsed.name === 'string' ? parsed.name : '',
          });
        } catch {
          done({ ok: false, status: 502, error: 'Gezgin yanıtı okunamadı.' });
        }
      });
    });
  }

  /**
   * Hedef Windows PC üzerinde yerel Gezgin (Dosya/Klasör Seçici) penceresi açar.
   */
  async browsePathOnPc(pcId, mode = 'file', initialPath = '') {
    const safeMode = mode === 'folder' ? 'folder' : 'file';
    const cleanInitial = String(initialPath || '').replace(/[\r\n\0]/g, '').trim().slice(0, 420);

    const conn = this.connections.get(pcId);
    const agentOnline = Boolean(conn?.ws && conn.ws.readyState === WebSocket.OPEN);
    const agentSupportsBrowse = agentOnline && Array.isArray(conn.capabilities) && conn.capabilities.includes('browse_path');

    // 1. Bağlı güncel ajan varsa doğrudan o PC üzerinde aç
    if (agentSupportsBrowse) {
      const res = await this.sendRawCommand(
        pcId,
        {
          type: 'browse_path',
          mode: safeMode,
          initialPath: cleanInitial,
        },
        BROWSE_TIMEOUT_MS
      );

      if (res.offline) {
        return { ok: false, status: 503, error: 'Hedef bilgisayar ajanı çevrimdışı.' };
      }
      if (res.timeout) {
        return { ok: false, status: 504, error: 'Seçim penceresi zaman aşımına uğradı (90 sn).' };
      }
      if (res.cancelled) {
        return { ok: true, status: 200, cancelled: true };
      }
      if (!res.ok || !res.path) {
        return { ok: false, status: 502, error: res.message || 'Yol seçilemedi.' };
      }
      return { ok: true, status: 200, cancelled: false, path: res.path, name: res.name || '' };
    }

    // 2. Sunucu yerel Windows makinedeyse doğrudan yerel Windows Gezgini aç
    if (process.platform === 'win32') {
      return this.openLocalWindowsBrowseDialog(safeMode, cleanInitial);
    }

    // 3. Uzak Linux sunucuda ajan eski sürümse net uyarı ver
    if (agentOnline) {
      return {
        ok: false,
        status: 409,
        error: 'Bu PC\'deki ajan eski sürüm. Gözat özelliği için /admin → Stream Deck üzerinden güncel .ps1 dosyasını indirip yeniden başlatın.',
      };
    }

    return { ok: false, status: 503, error: 'Hedef bilgisayar ajanı çevrimdışı.' };
  }

  executeIotStep(stepType, opts = {}, source = 'deck') {
    if (!this.stateManager) {
      return { ok: false, message: 'State yöneticisi hazır değil.' };
    }
    if (stepType === 'iot_scene') {
      const sceneId = String(opts.iotSceneId || opts.target || '').trim();
      if (!sceneId) return { ok: false, message: 'Senaryo seçilmemiş.' };
      const res = this.stateManager.applyScene(sceneId, source);
      if (!res) return { ok: false, message: 'IoT senaryosu bulunamadı.' };
      return { ok: true, message: 'IoT senaryosu uygulandı.' };
    }

    if (stepType === 'iot_device') {
      const spaceId = String(opts.iotSpaceId || '').trim();
      const deviceId = String(opts.iotDeviceId || '').trim();
      const space = this.stateManager.spaces?.find((s) => s.id === spaceId);
      const dev = space?.devices?.find((d) => d.id === deviceId);
      if (!space || !dev) {
        return { ok: false, message: 'IoT cihazı bulunamadı.' };
      }
      const action = opts.iotAction || 'toggle';
      const nextOn = action === 'on' ? true : action === 'off' ? false : !Boolean(dev.on);
      const res = this.stateManager.updateDevice(spaceId, deviceId, { on: nextOn }, source);
      if (!res) return { ok: false, message: 'IoT cihazı güncellenemedi.' };
      return { ok: true, message: `${dev.name} ${nextOn ? 'açıldı' : 'kapatıldı'}.` };
    }

    if (stepType === 'iot_space') {
      const spaceId = String(opts.iotSpaceId || '').trim();
      const space = this.stateManager.spaces?.find((s) => s.id === spaceId);
      if (!space) return { ok: false, message: 'IoT odası bulunamadı.' };
      const action = opts.iotAction || 'toggle';
      let nextOn;
      if (action === 'on') nextOn = true;
      else if (action === 'off') nextOn = false;
      else {
        const anyOn = (space.devices || []).some(
          (d) => d.type !== 'sensor' && d.type !== 'wol' && Boolean(d.on)
        );
        nextOn = !anyOn;
      }
      const res = this.stateManager.toggleSpaceDevices(spaceId, nextOn, source);
      if (!res) return { ok: false, message: 'Oda cihazları güncellenemedi.' };
      return { ok: true, message: `${space.name} ${nextOn ? 'açıldı' : 'kapatıldı'}.` };
    }

    return { ok: false, message: 'Desteklenmeyen IoT adımı.' };
  }

  async dispatchPcAction(pcId, actionType, target, windowStyle = 'normal', title = '') {
    if (actionType === 'system_control' && target === 'print_screen') {
      const conn = this.connections.get(pcId);
      const supportsNative =
        Array.isArray(conn?.capabilities) && conn.capabilities.includes('print_screen');
      if (!supportsNative) {
        // Eski ajanlarla %100 geriye dönük uyumluluk: mevcut hotkey "PrintScreen" (VK_SNAPSHOT 0x2C)
        return this.sendRawCommand(pcId, {
          type: 'execute',
          actionType: 'hotkey',
          target: 'PrintScreen',
          title,
        });
      }
    }

    if (actionType === 'text_snippet') {
      const text = String(target || '');
      if (!text) return { ok: false, message: 'Yazdırılacak metin boş.' };
      const conn = this.connections.get(pcId);
      const supportsNative =
        Array.isArray(conn?.capabilities) && conn.capabilities.includes('text_snippet');
      if (supportsNative) {
        return this.sendRawCommand(pcId, {
          type: 'execute',
          actionType: 'text_snippet',
          target: text,
          title,
        });
      }
      // Eski ajanlarla %100 geriye dönük uyumluluk: mevcut hotkey "text:" desteği
      return this.sendRawCommand(pcId, {
        type: 'execute',
        actionType: 'hotkey',
        target: `text:${text.replace(/\r?\n/g, ' ')}`,
        title,
      });
    }

    return this.sendRawCommand(pcId, {
      type: 'execute',
      actionType,
      target,
      windowStyle: windowStyle || 'normal',
      title,
    });
  }

  /**
   * Güvenli Whitelist Aksiyon Tetikleyici:
   * Sadece stateManager içinde kayıtlı keyId aksiyonlarını çalıştırır (kök veya klasör içi).
   */
  async triggerKey(pcId, keyId) {
    if (!this.stateManager) {
      return { ok: false, status: 500, error: 'State yöneticisi hazır değil.' };
    }
    const pc = this.stateManager.getDeckPcRaw(pcId);
    if (!pc) {
      return { ok: false, status: 404, error: 'Hedef bilgisayar bulunamadı.' };
    }
    const loc = this.stateManager.findDeckKeyLocation(pc, keyId);
    const key = loc?.key || null;
    if (!key) {
      return { ok: false, status: 404, error: 'Stream Deck tuşu bulunamadı.' };
    }

    if (key.actionType === 'folder') {
      return { ok: false, status: 400, error: 'Klasör tuşu doğrudan çalıştırılamaz.' };
    }
    if (key.actionType === 'clock') {
      return { ok: true, status: 200, message: 'Canlı Tarih & Saat widgetı.' };
    }

    // Tekil IoT tuşları (hedef PC çevrimdışı olsa bile çalışır)
    if (
      key.actionType === 'iot_scene' ||
      key.actionType === 'iot_device' ||
      key.actionType === 'iot_space'
    ) {
      const res = this.executeIotStep(key.actionType, key, `deck:${pcId}`);
      return {
        ok: res.ok,
        status: res.ok ? 200 : 400,
        message: res.message,
        error: res.ok ? undefined : res.message,
      };
    }

    // Gelişmiş Çok Adımlı Makro (PC + IoT + Delay + Metin; PC çevrimdışıysa IoT adımları yine çalışır)
    if (key.actionType === 'macro') {
      const steps = Array.isArray(key.macroSteps) ? key.macroSteps : [];
      if (steps.length === 0) {
        return { ok: false, status: 400, error: 'Bu makro içinde henüz adım tanımlanmamış.' };
      }

      let executedIot = 0;
      let executedPc = 0;
      let skippedPc = 0;
      let failedSteps = 0;

      for (const step of steps) {
        if (step.type === 'delay') {
          const ms = Math.max(100, Math.min(30000, Math.round(Number(step.delayMs) || 1000)));
          await new Promise((r) => setTimeout(r, ms));
          continue;
        }

        if (
          step.type === 'iot_scene' ||
          step.type === 'iot_device' ||
          step.type === 'iot_space'
        ) {
          const r = this.executeIotStep(step.type, step, `deck-macro:${pcId}`);
          if (r.ok) executedIot += 1;
          else failedSteps += 1;
          continue;
        }

        // PC adımı
        const rt = this.getRuntimeInfo(pcId);
        if (!rt.online) {
          skippedPc += 1;
          continue;
        }

        const r = await this.dispatchPcAction(
          pcId,
          step.type,
          step.target,
          step.windowStyle || 'normal',
          key.title
        );
        if (r.ok) executedPc += 1;
        else if (r.offline) skippedPc += 1;
        else failedSteps += 1;
      }

      if (skippedPc > 0 && executedIot > 0) {
        return {
          ok: true,
          status: 200,
          partial: true,
          executedIot,
          executedPc,
          skippedPc,
          message: `"${key.title}": IoT adımları çalıştırıldı; "${pc.name}" çevrimdışı olduğu için ${skippedPc} PC adımı atlandı.`,
        };
      }

      if (skippedPc > 0 && executedIot === 0 && executedPc === 0) {
        return {
          ok: false,
          status: 503,
          skippedPc,
          error: `"${pc.name}" çevrimdışı. Bilgisayarda Stream Deck ajanının açık olduğundan emin olun.`,
        };
      }

      const totalRan = executedIot + executedPc;
      return {
        ok: totalRan > 0 || failedSteps === 0,
        status: totalRan > 0 || failedSteps === 0 ? 200 : 502,
        executedIot,
        executedPc,
        skippedPc,
        message:
          failedSteps > 0
            ? `"${key.title}" kısmen tamamlandı (${totalRan} başarılı, ${failedSteps} hata).`
            : `"${key.title}" makrosu tamamlandı.`,
      };
    }

    const runtime = this.getRuntimeInfo(pcId);
    if (!runtime.online) {
      return {
        ok: false,
        status: 503,
        error: `"${pc.name}" çevrimdışı. Bilgisayarda Stream Deck ajanının açık olduğundan emin olun.`,
      };
    }

    if (key.actionType === 'multi_launch') {
      const subKeys = (key.multiTargets || [])
        .map((subId) => {
          const found = this.stateManager.findDeckKeyLocation(pc, subId)?.key;
          return found && found.id !== key.id && found.actionType !== 'multi_launch' && found.actionType !== 'folder'
            ? found
            : null;
        })
        .filter(Boolean);

      if (subKeys.length === 0) {
        return { ok: false, status: 400, error: 'Çoklu aksiyon içinde geçerli hedef tuş yok.' };
      }

      const results = [];
      for (const sub of subKeys) {
        const res = await this.dispatchPcAction(
          pcId,
          sub.actionType,
          sub.target,
          sub.windowStyle || 'normal',
          sub.title
        );
        results.push({ id: sub.id, title: sub.title, ...res });
      }
      const okCount = results.filter((r) => r.ok).length;
      return {
        ok: okCount > 0,
        status: okCount > 0 ? 200 : 502,
        message: `"${key.title}" çalıştırıldı (${okCount}/${results.length} başarılı).`,
        results,
      };
    }

    if ((key.actionType === 'launch_app' || key.actionType === 'open_folder' || key.actionType === 'open_url') && !key.target) {
      return { ok: false, status: 400, error: 'Bu tuş için hedef yol/adres tanımlanmamış.' };
    }

    const res = await this.dispatchPcAction(
      pcId,
      key.actionType,
      key.target,
      key.windowStyle || 'normal',
      key.title
    );

    return {
      ok: res.ok,
      status: res.ok ? 200 : res.offline ? 503 : 502,
      message: res.message,
      error: res.ok ? undefined : res.message,
    };
  }

  /**
   * Hedef PC'ye özel token ve sunucu adresi gömülü hazır PowerShell ajan betiği üretir.
   */
  buildAgentScriptForPc(pc, wsUrl) {
    const template = fs.readFileSync(AGENT_TEMPLATE_PATH, 'utf8').replace(/^\uFEFF/, '');
    const safeUrl = String(wsUrl || '').replace(/"/g, '');
    const safeToken = String(pc.agentToken || '').replace(/"/g, '');
    const safePcId = String(pc.id || '').replace(/"/g, '');
    const safePcName = String(pc.name || 'PC').replace(/"/g, '');

    return template
      .replace(/\{\{SERVER_URL\}\}/g, safeUrl)
      .replace(/\{\{AGENT_TOKEN\}\}/g, safeToken)
      .replace(/\{\{PC_ID\}\}/g, safePcId)
      .replace(/\{\{PC_NAME\}\}/g, safePcName);
  }

  /**
   * Hedef PC'de tek satır (irm ... | iex) ile çalıştırılabilen hızlı kurulum / test / kaldırma PowerShell betiği üretir.
   */
  buildQuickInstallScriptForPc(pc, httpBase, mode = 'install') {
    const safeId = String(pc.id || 'pc').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safePcName = String(pc.name || 'PC').replace(/["'`$]/g, '');
    const cleanBase = String(httpBase || '').replace(/\/+$/, '');
    const downloadUrl = `${cleanBase}/api/deck/agent-download/${encodeURIComponent(pc.id)}?token=${encodeURIComponent(pc.agentToken)}`;

    if (mode === 'uninstall') {
      return [
        '$ErrorActionPreference = "Continue"',
        '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
        `$safeId = "${safeId}"`,
        '$appDir = Join-Path $env:APPDATA "TEKFIKIR-IOT"',
        '$scriptPath = Join-Path $appDir ("tfr-deck-agent-" + $safeId + ".ps1")',
        '$startupVbs = Join-Path ([Environment]::GetFolderPath("Startup")) ("TEKFIKIR-Deck-" + $safeId + ".vbs")',
        '$needle = "tfr-deck-agent-" + $safeId + ".ps1"',
        'Get-CimInstance Win32_Process -Filter "Name=\'powershell.exe\' OR Name=\'pwsh.exe\'" -ErrorAction SilentlyContinue | ForEach-Object {',
        '  if ($_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.IndexOf($needle, [System.StringComparison]::OrdinalIgnoreCase) -ge 0) {',
        '    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue',
        '  }',
        '}',
        'Remove-Item -Path $startupVbs -Force -ErrorAction SilentlyContinue',
        'Remove-Item -Path $scriptPath -Force -ErrorAction SilentlyContinue',
        `Write-Host "[TFR-DECK] ${safePcName} ajani durduruldu ve Windows baslangicindan kaldirildi." -ForegroundColor Yellow`,
        '',
      ].join('\r\n');
    }

    const commonDownload = [
      '$ErrorActionPreference = "Stop"',
      '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
      'try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072 } catch {}',
      `$safeId = "${safeId}"`,
      '$appDir = Join-Path $env:APPDATA "TEKFIKIR-IOT"',
      'New-Item -ItemType Directory -Force -Path $appDir | Out-Null',
      '$scriptPath = Join-Path $appDir ("tfr-deck-agent-" + $safeId + ".ps1")',
      `$downloadUrl = "${downloadUrl}"`,
      `Write-Host "[TFR-DECK] ${safePcName} ajani indiriliyor..." -ForegroundColor Cyan`,
      'Invoke-WebRequest -Uri $downloadUrl -UseBasicParsing -TimeoutSec 20 -OutFile $scriptPath',
    ];

    if (mode === 'once') {
      return [
        ...commonDownload,
        '$needle = "tfr-deck-agent-" + $safeId + ".ps1"',
        'Get-CimInstance Win32_Process -Filter "Name=\'powershell.exe\' OR Name=\'pwsh.exe\'" -ErrorAction SilentlyContinue | ForEach-Object {',
        '  if ($_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.IndexOf($needle, [System.StringComparison]::OrdinalIgnoreCase) -ge 0) {',
        '    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue',
        '  }',
        '}',
        `Write-Host "[TFR-DECK] ${safePcName} ajani tek seferlik test modunda baslatiliyor (Kapatmak icin Ctrl+C)..." -ForegroundColor Green`,
        '& $scriptPath',
        '',
      ].join('\r\n');
    }

    return [
      ...commonDownload,
      '& $scriptPath -InstallStartup',
      `Write-Host "[TFR-DECK] Hazir! ${safePcName} Stream Deck ajani arka planda calisiyor." -ForegroundColor Green`,
      '',
    ].join('\r\n');
  }

  /**
   * Hedef PC'de çift tıklanarak çalıştırılabilen tek dosya .cmd kurucu üretir.
   * Antivirüs / Defender engeline takılmaması için Invoke-Expression (iex) kullanmaz;
   * .ps1 dosyasını doğrudan %APPDATA%\TEKFIKIR-IOT içine indirip -File ile çalıştırır.
   */
  buildCmdInstallerForPc(pc, httpBase) {
    const safeId = String(pc.id || 'pc').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safePcName = String(pc.name || 'PC').replace(/[&|<>^%"\r\n]/g, '');
    const cleanBase = String(httpBase || '').replace(/\/+$/, '');
    const downloadUrl = `${cleanBase}/api/deck/agent-download/${encodeURIComponent(pc.id)}?token=${encodeURIComponent(pc.agentToken)}`;

    return [
      '@echo off',
      'chcp 65001 >nul',
      `title TEK FIKIR - IOT ^| Stream Deck Kurulumu (${safePcName})`,
      'echo ============================================================',
      `echo   TEK FIKIR - IOT Stream Deck Hizli Kurulum (${safePcName})`,
      'echo ============================================================',
      'echo.',
      'set "APPDIR=%APPDATA%\\TEKFIKIR-IOT"',
      `set "SCRIPT=%APPDIR%\\tfr-deck-agent-${safeId}.ps1"`,
      'if not exist "%APPDIR%" mkdir "%APPDIR%"',
      'echo [1/2] Ajan indiriliyor...',
      'where curl.exe >nul 2>&1',
      'if %errorlevel%==0 (',
      `  curl.exe -fsSL "${downloadUrl}" -o "%SCRIPT%"`,
      ') else (',
      `  powershell.exe -NoProfile -Command "try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072 } catch {}; Invoke-WebRequest -Uri '${downloadUrl}' -UseBasicParsing -TimeoutSec 20 -OutFile '%SCRIPT%'"`,
      ')',
      'if errorlevel 1 (',
      '  echo.',
      '  echo [HATA] Ajan indirilemedi. Sunucu adresine erisilebildigini kontrol edin.',
      '  pause',
      '  exit /b 1',
      ')',
      'echo [2/2] Windows baslangicina ekleniyor ve ajan baslatiliyor...',
      'powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%" -InstallStartup',
      'if errorlevel 1 (',
      '  echo.',
      '  echo [HATA] Ajan kurulumu basarisiz oldu.',
      '  pause',
      '  exit /b 1',
      ')',
      'echo.',
      'echo Kurulum basariyla tamamlandi! Bu pencere 4 saniye icinde kapanacak...',
      'timeout /t 4 /nobreak >nul',
      '',
    ].join('\r\n');
  }
}

export const deckAgentManager = new DeckAgentManager();
