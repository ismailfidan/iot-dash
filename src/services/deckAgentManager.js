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
    if (!conn || !conn.ws || conn.ws.readyState !== WebSocket.OPEN) {
      return {
        online: false,
        hostname: conn?.hostname || '',
        connectedAt: null,
        discoveredApps: conn?.discoveredApps || [],
        openKeys: [],
        focusedKeyId: '',
      };
    }
    return {
      online: true,
      hostname: conn.hostname || '',
      connectedAt: conn.connectedAt,
      discoveredApps: conn.discoveredApps || [],
      openKeys: Array.isArray(conn.openKeys) ? conn.openKeys : [],
      focusedKeyId: conn.focusedKeyId || '',
    };
  }

  sendWatchKeys(pcId, force = false) {
    const conn = this.connections.get(pcId);
    if (!conn?.ws || conn.ws.readyState !== WebSocket.OPEN) return false;
    const pc = this.stateManager?.getDeckPcRaw(pcId);
    if (!pc) return false;
    const keys = (Array.isArray(pc.keys) ? pc.keys : [])
      .filter((k) => k && (k.actionType === 'launch_app' || k.actionType === 'open_url') && k.target)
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
      openKeys: [],
      focusedKeyId: '',
      lastWatchSig: '',
    });

    console.log(`[DECK-AGENT] Bağlandı: ${pcId} (${remoteIp})`);
    this.stateManager?.broadcastFullSnapshot('deck-agent');
  }

  unregisterConnection(pcId, ws) {
    const conn = this.connections.get(pcId);
    if (!conn || conn.ws !== ws) return;
    conn.ws = null;
    conn.connectedAt = null;
    conn.openKeys = [];
    conn.focusedKeyId = '';
    conn.lastWatchSig = '';
    console.log(`[DECK-AGENT] Ayrıldı: ${pcId}`);
    this.stateManager?.broadcastFullSnapshot('deck-agent');
  }

  disconnectPc(pcId) {
    const conn = this.connections.get(pcId);
    if (!conn) return;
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

    if (msg.type === 'keys_status') {
      const nextOpen = Array.isArray(msg.openKeys)
        ? [...new Set(msg.openKeys.map((id) => String(id || '').trim()).filter(Boolean))].slice(0, 100)
        : [];
      const nextFocused = typeof msg.focusedKeyId === 'string' ? msg.focusedKeyId.trim().slice(0, 64) : '';
      const prevSig = `${(conn.openKeys || []).join(',')}|${conn.focusedKeyId || ''}`;
      const nextSig = `${nextOpen.join(',')}|${nextFocused}`;
      if (prevSig !== nextSig) {
        conn.openKeys = nextOpen;
        conn.focusedKeyId = nextFocused;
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

  /**
   * Güvenli Whitelist Aksiyon Tetikleyici:
   * Sadece stateManager içinde kayıtlı keyId aksiyonlarını çalıştırır.
   */
  async triggerKey(pcId, keyId) {
    if (!this.stateManager) {
      return { ok: false, status: 500, error: 'State yöneticisi hazır değil.' };
    }
    const pc = this.stateManager.getDeckPcRaw(pcId);
    if (!pc) {
      return { ok: false, status: 404, error: 'Hedef bilgisayar bulunamadı.' };
    }
    const key = pc.keys.find((k) => k.id === keyId);
    if (!key) {
      return { ok: false, status: 404, error: 'Stream Deck tuşu bulunamadı.' };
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
        .map((subId) => pc.keys.find((k) => k.id === subId && k.id !== key.id && k.actionType !== 'multi_launch'))
        .filter(Boolean);

      if (subKeys.length === 0) {
        return { ok: false, status: 400, error: 'Çoklu aksiyon içinde geçerli hedef tuş yok.' };
      }

      const results = [];
      for (const sub of subKeys) {
        const res = await this.sendRawCommand(pcId, {
          type: 'execute',
          actionType: sub.actionType,
          target: sub.target,
          windowStyle: sub.windowStyle || 'normal',
          title: sub.title,
        });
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

    const res = await this.sendRawCommand(pcId, {
      type: 'execute',
      actionType: key.actionType,
      target: key.target,
      windowStyle: key.windowStyle || 'normal',
      title: key.title,
    });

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
    const template = fs.readFileSync(AGENT_TEMPLATE_PATH, 'utf8');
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
}

export const deckAgentManager = new DeckAgentManager();
