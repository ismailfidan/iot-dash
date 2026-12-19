import { WebSocketServer, WebSocket } from 'ws';
import {
  COOKIE_NAME,
  isOriginAllowed,
  parseCookies,
  verifyHubToken,
  verifySessionToken,
} from '../security/auth.js';
import { stateManager } from '../state/stateManager.js';
import { esp32Manager } from '../services/esp32Manager.js';
import { go2rtcManager } from '../camera/go2rtcManager.js';
import { deckAgentManager } from '../services/deckAgentManager.js';

const MAX_WS_PAYLOAD = 16 * 1024; // 16 KB güvenlik sınırı

export function setupWebSockets(server) {
  const clientWss = new WebSocketServer({
    noServer: true,
    maxPayload: MAX_WS_PAYLOAD,
  });

  const hubWss = new WebSocketServer({
    noServer: true,
    maxPayload: MAX_WS_PAYLOAD,
  });

  const cameraWss = new WebSocketServer({
    noServer: true,
    maxPayload: 64 * 1024,
  });

  const agentWss = new WebSocketServer({
    noServer: true,
    maxPayload: 256 * 1024,
  });

  // HTTP Upgrade isteklerini güvenli şekilde yönlendir
  server.on('upgrade', (req, socket, head) => {
    const urlPath = (req.url || '').split('?')[0];

    if (urlPath === '/ws/client') {
      if (!isOriginAllowed(req)) {
        console.warn(`[WS-CLIENT] Origin reddedildi: origin=${req.headers.origin} host=${req.headers.host}`);
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }

      const cookies = parseCookies(req.headers.cookie);
      const session = verifySessionToken(cookies[COOKIE_NAME]);
      if (!session) {
        console.warn(`[WS-CLIENT] Yetkisiz upgrade (oturum yok/geçersiz): ip=${req.socket?.remoteAddress}`);
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      socket.setNoDelay?.(true);
      clientWss.handleUpgrade(req, socket, head, (ws) => {
        ws.user = session.sub;
        ws.remoteIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
        clientWss.emit('connection', ws, req);
      });
      return;
    }

    if (urlPath === '/ws/hub') {
      if (!verifyHubToken(req)) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      hubWss.handleUpgrade(req, socket, head, (ws) => {
        hubWss.emit('connection', ws, req);
      });
      return;
    }

    if (urlPath === '/ws/camera') {
      if (!isOriginAllowed(req)) {
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }

      const cookies = parseCookies(req.headers.cookie);
      const session = verifySessionToken(cookies[COOKIE_NAME]);
      if (!session) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      socket.setNoDelay?.(true);
      cameraWss.handleUpgrade(req, socket, head, (ws) => {
        ws.user = session.sub;
        cameraWss.emit('connection', ws, req);
      });
      return;
    }

    if (urlPath === '/ws/agent') {
      const authHeader = req.headers.authorization || '';
      let token = '';
      if (authHeader.startsWith('Bearer ')) {
        token = authHeader.slice(7).trim();
      } else {
        const parsed = new URL(req.url || '/ws/agent', 'http://localhost');
        token = (parsed.searchParams.get('token') || '').trim();
      }

      const pc = stateManager.findDeckPcByToken(token);
      if (!pc) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      socket.setNoDelay?.(true);
      agentWss.handleUpgrade(req, socket, head, (ws) => {
        ws.pcId = pc.id;
        ws.remoteIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
        agentWss.emit('connection', ws, req);
      });
      return;
    }

    socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
    socket.destroy();
  });

  // İstemci (Dashboard UI) bağlantıları
  clientWss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.missedPings = 0;
    ws.on('pong', () => {
      ws.isAlive = true;
      ws.missedPings = 0;
    });

    console.log(`[WS-CLIENT] Bağlandı: ${ws.user} (${ws.remoteIp}) | Aktif istemci: ${clientWss.clients.size}`);

    // İlk bağlantıda güncel snapshot gönder
    ws.send(
      JSON.stringify({
        type: 'state:snapshot',
        ...stateManager.getSnapshot(),
      })
    );

    ws.on('message', (raw) => {
      ws.isAlive = true;
      ws.missedPings = 0;
      let msg;
      try {
        msg = JSON.parse(raw.toString('utf8'));
      } catch {
        return;
      }

      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'ping') {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
        }
        return;
      }

      if (msg.type === 'device:update') {
        const { spaceId, deviceId, patch } = msg;
        if (typeof spaceId === 'string' && typeof deviceId === 'string' && patch && typeof patch === 'object') {
          stateManager.updateDevice(spaceId, deviceId, patch, `ui:${ws.user}`);
        }
      } else if (msg.type === 'space:layout') {
        if (typeof msg.spaceId === 'string' && Array.isArray(msg.items)) {
          stateManager.saveSpaceLayout(msg.spaceId, msg.items, `ui:${ws.user}`);
        }
      } else if (msg.type === 'space:reorder') {
        if (typeof msg.spaceId === 'string' && Array.isArray(msg.deviceIds)) {
          stateManager.saveSpaceLayout(msg.spaceId, msg.deviceIds, `ui:${ws.user}`);
        }
      } else if (msg.type === 'space:toggle_all') {
        if (typeof msg.spaceId === 'string' && typeof msg.on === 'boolean') {
          stateManager.toggleSpaceDevices(msg.spaceId, msg.on, `ui:${ws.user}`);
        }
      } else if (msg.type === 'scene:apply') {
        if (typeof msg.sceneId === 'string') {
          stateManager.applyScene(msg.sceneId, `ui:${ws.user}`);
        }
      }
    });

    ws.on('close', () => {
      console.log(`[WS-CLIENT] Ayrıldı: ${ws.user} (${ws.remoteIp}) | Aktif istemci: ${clientWss.clients.size}`);
    });
  });

  // ESP32 Ana Merkez (/ws/hub) — Gelecekteki canlı senkronizasyon kanalı
  hubWss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    stateManager.setHubConnected(true);
    console.log('[ESP32-HUB] Ana Merkez bağlandı.');

    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString('utf8'));
      } catch {
        return;
      }

      // ESP32 Ana Merkez'den gelen ESP-NOW telemetri, keşif ve durum güncellemeleri
      if (msg?.type === 'device:sync' && msg.spaceId && msg.deviceId && msg.patch) {
        stateManager.updateDevice(msg.spaceId, msg.deviceId, msg.patch, 'esp32-hub');
      } else {
        esp32Manager.handleHubMessage(msg);
      }
    });

    ws.on('close', () => {
      const anyHubAlive = [...hubWss.clients].some((c) => c.readyState === WebSocket.OPEN);
      stateManager.setHubConnected(anyHubAlive);
      console.log('[ESP32-HUB] Ana Merkez bağlantısı kesildi.');
    });
  });

  // Canlı Kamera MSE WebSocket Proxy (/ws/camera -> yerel go2rtc 127.0.0.1:1984)
  cameraWss.on('connection', async (clientWs, req) => {
    const parsedUrl = new URL(req.url || '/ws/camera', 'http://localhost');
    const camId = parsedUrl.searchParams.get('cam') || '';
    const lensRole = parsedUrl.searchParams.get('lens') === 'ptz' ? 'ptz' : 'fixed';
    const quality = parsedUrl.searchParams.get('q') === 'sd' ? 'sd' : 'hd';

    if (!camId || !go2rtcManager.isReady()) {
      clientWs.close(4503, 'go2rtc unavailable');
      return;
    }

    const pendingClientMsgs = [];
    let upstream = null;
    let closed = false;

    const cleanup = () => {
      if (closed) return;
      closed = true;
      if (upstream && (upstream.readyState === WebSocket.OPEN || upstream.readyState === WebSocket.CONNECTING)) {
        try {
          upstream.close();
        } catch {}
      }
      if (clientWs.readyState === WebSocket.OPEN || clientWs.readyState === WebSocket.CONNECTING) {
        try {
          clientWs.close();
        } catch {}
      }
    };

    clientWs.on('message', (data, isBinary) => {
      if (upstream && upstream.readyState === WebSocket.OPEN) {
        upstream.send(data, { binary: isBinary });
      } else if (pendingClientMsgs.length < 8) {
        pendingClientMsgs.push({ data, isBinary });
      }
    });

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);

    const streamName = await go2rtcManager.ensureStreamRegistered(camId, lensRole, quality);
    if (closed) return;
    if (!streamName) {
      clientWs.close(4404, 'stream not found');
      return;
    }

    const upstreamUrl = `${go2rtcManager.getWsBaseUrl()}/api/ws?src=${encodeURIComponent(streamName)}`;
    upstream = new WebSocket(upstreamUrl);

    upstream.on('open', () => {
      if (closed) {
        upstream.close();
        return;
      }
      for (const item of pendingClientMsgs) {
        upstream.send(item.data, { binary: item.isBinary });
      }
      pendingClientMsgs.length = 0;
    });

    upstream.on('message', (data, isBinary) => {
      if (clientWs.readyState !== WebSocket.OPEN) return;
      // Aşırı soket birikmesini önle (2 MB üzeri birikmede yalnızca video karelerini bırak)
      if (isBinary && clientWs.bufferedAmount > 2 * 1024 * 1024) return;
      clientWs.send(data, { binary: isBinary });
    });

    upstream.on('close', cleanup);
    upstream.on('error', cleanup);
  });

  // Windows PC Stream Deck Ajanı (/ws/agent)
  agentWss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.missedPings = 0;
    ws.on('pong', () => {
      ws.isAlive = true;
      ws.missedPings = 0;
    });

    deckAgentManager.registerConnection(ws.pcId, ws, ws.remoteIp);

    ws.on('message', (raw) => {
      ws.isAlive = true;
      ws.missedPings = 0;
      deckAgentManager.handleMessage(ws.pcId, raw);
    });

    ws.on('close', () => {
      deckAgentManager.unregisterConnection(ws.pcId, ws);
    });

    ws.on('error', () => {
      deckAgentManager.unregisterConnection(ws.pcId, ws);
    });
  });

  // ESP32 Manager'a Ana Merkez (/ws/hub) gönderim kancasını bağla
  esp32Manager.setHubSender((payload) => {
    const serialized = JSON.stringify(payload);
    for (const hub of hubWss.clients) {
      if (hub.readyState === WebSocket.OPEN) {
        hub.send(serialized);
      }
    }
  });

  // StateManager'dan gelen değişiklikleri tüm bağlı UI ve Hub istemcilerine yayınla
  stateManager.on('state:changed', (payload) => {
    const serialized = JSON.stringify(payload);

    for (const client of clientWss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }

    // UI'dan gelen komutları gelecekte ESP32 Ana Merkez'e de iletmek için hazır kanca
    if (payload.source !== 'esp32-hub') {
      for (const hub of hubWss.clients) {
        if (hub.readyState === WebSocket.OPEN) {
          hub.send(serialized);
        }
      }
    }
  });

  // Ölü bağlantıları temizlemek için 15 saniyede bir heartbeat (2 kaçırılan ping / 30 sn tolerans — eski tabletler ve .NET ajanları için kararlı)
  const heartbeat = setInterval(() => {
    for (const wss of [clientWss, hubWss, agentWss]) {
      for (const ws of wss.clients) {
        if (!ws.isAlive) {
          ws.missedPings = (ws.missedPings || 0) + 1;
          if (ws.missedPings >= 2) {
            ws.terminate();
            continue;
          }
        } else {
          ws.missedPings = 0;
        }
        ws.isAlive = false;
        try {
          ws.ping();
        } catch {}
      }
    }
  }, 15_000);

  server.on('close', () => clearInterval(heartbeat));
}
