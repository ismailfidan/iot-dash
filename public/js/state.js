/**
 * İstemci Durum Deposu & Gerçek Zamanlı WebSocket Senkronizasyonu
 */
class ClientStateStore {
  constructor() {
    this.snapshot = null;
    this.activeFilter = 'hub-main'; // Kiosk varsayılanı: doğrudan Merkez odası
    this.ws = null;
    this.reconnectDelay = 1000;
    this.reconnectTimer = null;
    this.pingTimer = null;
    this.pongTimeout = null;
    this.fallbackPollTimer = null;
    this.isIntentionalClose = false;
    this.lifecycleBound = false;
    this.listeners = new Set();
    this.wsStatusListeners = new Set();
    this.throttleTimers = new Map();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  onWsStatus(fn) {
    this.wsStatusListeners.add(fn);
    return () => this.wsStatusListeners.delete(fn);
  }

  notify(event) {
    for (const fn of this.listeners) fn(event, this.snapshot);
  }

  notifyWsStatus(status) {
    for (const fn of this.wsStatusListeners) fn(status);
  }

  setFilter(filter) {
    this.activeFilter = filter;
    this.notify({ type: 'filter:changed' });
  }

  async fetchInitialState() {
    const res = await fetch('/api/state', { credentials: 'same-origin', cache: 'no-store' });
    if (!res.ok) throw new Error('Durum alınamadı');
    this.snapshot = await res.json();
    this.notify({ type: 'state:snapshot' });
  }

  /**
   * Mevcut DOM'u bozmadan yalnızca değişen cihazları yama olarak günceller (sıfır titreşim)
   */
  syncSnapshotDiff(nextSnapshot) {
    if (!this.snapshot || !Array.isArray(this.snapshot.spaces) || !Array.isArray(nextSnapshot?.spaces)) {
      this.snapshot = nextSnapshot;
      this.notify({ type: 'state:snapshot' });
      return;
    }

    const prevSig =
      this.snapshot.spaces
        .map(
          (s) =>
            `${s.id}:${s.name}:${(s.widgets || []).join(',')}:${JSON.stringify(s.sensorCalibration || {})}:${s.devices.map((d) => d.id).join(',')}`
        )
        .join('|') +
      '::scenes=' +
      JSON.stringify(this.snapshot.scenes || []) +
      '::widgets=' +
      JSON.stringify(this.snapshot.settings?.widgets || {});
    const nextSig =
      nextSnapshot.spaces
        .map(
          (s) =>
            `${s.id}:${s.name}:${(s.widgets || []).join(',')}:${JSON.stringify(s.sensorCalibration || {})}:${s.devices.map((d) => d.id).join(',')}`
        )
        .join('|') +
      '::scenes=' +
      JSON.stringify(nextSnapshot.scenes || []) +
      '::widgets=' +
      JSON.stringify(nextSnapshot.settings?.widgets || {});

    if (prevSig !== nextSig) {
      this.snapshot = nextSnapshot;
      this.notify({ type: 'state:snapshot' });
      return;
    }

    const prevActiveScene = this.snapshot.activeScene;
    const prevDeckSig =
      JSON.stringify(this.snapshot.deckPcs || []) +
      '::grid=' +
      JSON.stringify(this.snapshot.settings?.deckGrid || {});
    const nextDeckSig =
      JSON.stringify(nextSnapshot.deckPcs || []) +
      '::grid=' +
      JSON.stringify(nextSnapshot.settings?.deckGrid || {});
    const prevCamSig = JSON.stringify(this.snapshot.cameras || []);
    const nextCamSig = JSON.stringify(nextSnapshot.cameras || []);

    this.snapshot.activeScene = nextSnapshot.activeScene;
    this.snapshot.hubConnected = nextSnapshot.hubConnected;
    this.snapshot.settings = nextSnapshot.settings;
    if (Array.isArray(nextSnapshot.deckPcs)) {
      this.snapshot.deckPcs = nextSnapshot.deckPcs;
    }
    if (Array.isArray(nextSnapshot.cameras)) {
      this.snapshot.cameras = nextSnapshot.cameras;
    }

    if (prevDeckSig !== nextDeckSig) {
      this.notify({ type: 'deck:updated' });
    }
    if (prevCamSig !== nextCamSig) {
      this.notify({ type: 'cameras:updated' });
    }

    let anyDeviceChanged = false;
    for (const nextSpace of nextSnapshot.spaces) {
      const prevSpace = this.snapshot.spaces.find((s) => s.id === nextSpace.id);
      if (!prevSpace) continue;
      prevSpace.sensors = nextSpace.sensors;
      for (let i = 0; i < nextSpace.devices.length; i += 1) {
        const nextDev = nextSpace.devices[i];
        const prevDev = prevSpace.devices[i];
        if (JSON.stringify(prevDev) !== JSON.stringify(nextDev)) {
          prevSpace.devices[i] = nextDev;
          anyDeviceChanged = true;
          this.notify({
            type: 'device:updated',
            spaceId: nextSpace.id,
            deviceId: nextDev.id,
            device: nextDev,
          });
        }
      }
    }

    const isLiveSceneApply = Boolean(nextSnapshot.source && nextSnapshot.activeScene);
    if (prevActiveScene !== nextSnapshot.activeScene || isLiveSceneApply) {
      this.notify({
        type: 'scene:updated',
        activeScene: nextSnapshot.activeScene,
        showToast: isLiveSceneApply,
      });
    }
  }

  async refreshStateSilently() {
    if (document.visibilityState === 'hidden') return;
    try {
      const res = await fetch('/api/state', { credentials: 'same-origin', cache: 'no-store' });
      if (!res.ok) return;
      const next = await res.json();
      this.syncSnapshotDiff(next);
    } catch {
      // Ağ geçici erişilemez
    }
  }

  clearWsTimers() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.pongTimeout) {
      clearTimeout(this.pongTimeout);
      this.pongTimeout = null;
    }
  }

  startFallbackPolling() {
    if (this.fallbackPollTimer) return;
    this.fallbackPollTimer = setInterval(() => {
      if (this.isIntentionalClose) return;
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.stopFallbackPolling();
        return;
      }
      this.refreshStateSilently();
    }, 2500);
  }

  stopFallbackPolling() {
    if (this.fallbackPollTimer) {
      clearInterval(this.fallbackPollTimer);
      this.fallbackPollTimer = null;
    }
  }

  sendWsPing(timeoutMs = 4500) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    if (this.pongTimeout) return;
    try {
      this.ws.send(JSON.stringify({ type: 'ping' }));
      this.pongTimeout = setTimeout(() => {
        this.pongTimeout = null;
        // Yarı-açık (zombie) tablet/Wi-Fi soketini zorla kapatıp anında yeniden bağlan
        if (this.ws) {
          try {
            this.ws.close();
          } catch {
            // Yoksay
          }
        }
      }, timeoutMs);
    } catch {
      try {
        this.ws?.close();
      } catch {
        // Yoksay
      }
    }
  }

  bindLifecycleListeners() {
    if (this.lifecycleBound) return;
    this.lifecycleBound = true;

    const handleWakeOrFocus = () => {
      if (this.isIntentionalClose || document.visibilityState === 'hidden') return;
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
        this.reconnectDelay = 1000;
        this.connectWebSocket();
        this.refreshStateSilently();
      } else if (this.ws.readyState === WebSocket.OPEN) {
        // Tablet uykudan/arka plandan döndüğünde soket gerçekten canlı mı 2.5sn içinde doğrula
        this.sendWsPing(2500);
        this.refreshStateSilently();
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') handleWakeOrFocus();
    });
    window.addEventListener('focus', handleWakeOrFocus);
    window.addEventListener('pageshow', handleWakeOrFocus);
    window.addEventListener('online', handleWakeOrFocus);
  }

  scheduleReconnect() {
    if (this.isIntentionalClose || this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.reconnectDelay = Math.min(this.reconnectDelay * 1.5, 5000);
      this.connectWebSocket();
    }, this.reconnectDelay);
  }

  connectWebSocket() {
    this.isIntentionalClose = false;
    this.bindLifecycleListeners();

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.notifyWsStatus('connecting');
    const ws = new WebSocket(`${proto}//${location.host}/ws/client`);
    this.ws = ws;

    ws.addEventListener('open', () => {
      if (this.ws !== ws) return;
      this.reconnectDelay = 1000;
      this.stopFallbackPolling();
      this.clearWsTimers();
      this.notifyWsStatus('connected');

      // 10 saniyede bir uygulama düzeyi ping ile tablet Wi-Fi soketini uyanık ve canlı tut
      this.pingTimer = setInterval(() => {
        if (this.ws !== ws) return;
        this.sendWsPing(4500);
      }, 10_000);
    });

    ws.addEventListener('message', (ev) => {
      if (this.ws !== ws) return;
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }

      if (msg.type === 'pong') {
        if (this.pongTimeout) {
          clearTimeout(this.pongTimeout);
          this.pongTimeout = null;
        }
        return;
      }

      if (msg.type === 'state:snapshot') {
        if (this.snapshot) {
          this.syncSnapshotDiff(msg);
        } else {
          this.snapshot = msg;
          this.notify({ type: 'state:snapshot' });
        }
      } else if (msg.type === 'device:updated') {
        this.applyLocalDeviceUpdate(msg.spaceId, msg.deviceId, msg.device);
        this.notify({
          type: 'device:updated',
          spaceId: msg.spaceId,
          deviceId: msg.deviceId,
          device: msg.device,
        });
      } else if (msg.type === 'space:toggled') {
        if (this.snapshot) this.snapshot.activeScene = null;
        this.applyLocalSpaceLayout(msg.spaceId, msg.devices);
        this.notify({
          type: 'space:toggled',
          spaceId: msg.spaceId,
          on: msg.on,
          devices: msg.devices,
        });
      } else if (msg.type === 'space:layout') {
        this.applyLocalSpaceLayout(msg.spaceId, msg.devices);
        this.notify({
          type: 'space:layout',
          spaceId: msg.spaceId,
          devices: msg.devices,
        });
      } else if (msg.type === 'space:reordered') {
        this.applyLocalReorder(msg.spaceId, msg.deviceIds);
        this.notify({
          type: 'space:reordered',
          spaceId: msg.spaceId,
          deviceIds: msg.deviceIds,
        });
      } else if (msg.type === 'hub:status' && this.snapshot) {
        this.snapshot.hubConnected = msg.hubConnected;
        this.notify({ type: 'hub:status' });
      }
    });

    ws.addEventListener('error', () => {
      if (this.ws !== ws) return;
      try {
        ws.close();
      } catch {
        // Yoksay
      }
    });

    ws.addEventListener('close', () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.clearWsTimers();
      this.notifyWsStatus('disconnected');
      if (!this.isIntentionalClose) {
        this.startFallbackPolling();
        this.scheduleReconnect();
      }
    });
  }

  disconnectWebSocket() {
    this.isIntentionalClose = true;
    this.clearWsTimers();
    this.stopFallbackPolling();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Yoksay
      }
      this.ws = null;
    }
  }

  applyLocalDeviceUpdate(spaceId, deviceId, newDevice) {
    if (!this.snapshot) return;
    const space = this.snapshot.spaces.find((s) => s.id === spaceId);
    if (!space) return;
    const idx = space.devices.findIndex((d) => d.id === deviceId);
    if (idx !== -1) {
      space.devices[idx] = newDevice;
      this.snapshot.activeScene = null;
    }
  }

  /**
   * Kullanıcı dokunduğu anda 0ms gecikmeyle yerel cihaz durumunu günceller (Optimistic UI)
   */
  applyOptimisticPatch(spaceId, deviceId, patch) {
    if (!this.snapshot) return;
    const space = this.snapshot.spaces.find((s) => s.id === spaceId);
    if (!space) return;
    const device = space.devices.find((d) => d.id === deviceId);
    if (!device) return;

    if (device.type === 'radar') {
      const explicitMode =
        patch.sensorMode === 'auto' || patch.sensorMode === 'manual' ? patch.sensorMode : null;
      if (explicitMode) {
        device.sensorMode = explicitMode;
      }
      if (typeof patch.motionDetected === 'boolean') {
        device.motionDetected = patch.motionDetected;
        if (device.sensorMode === 'auto' && typeof patch.on !== 'boolean') {
          device.on = device.motionDetected;
        }
      }
      if (typeof patch.on === 'boolean') {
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
        } else if (!device.pwm) {
          const restored = device.lastPwm || 50;
          device.pwm = restored;
          device.speed = restored <= 35 ? 1 : restored <= 70 ? 2 : 3;
        }
      } else if (device.type === 'dimmer' || device.type === 'slider') {
        if (!device.on) {
          if (device.value > 0) device.lastValue = device.value;
          device.value = 0;
        } else if (!device.value) {
          device.value = device.lastValue || 80;
        }
      }
    }

    if (typeof patch.value === 'number') {
      device.value = Math.max(device.min ?? 0, Math.min(device.max ?? 100, Math.round(patch.value)));
      device.on = device.value > 0;
    }

    if (device.type === 'fan') {
      if (typeof patch.speed === 'number') {
        const clamped = Math.max(0, Math.min(3, Math.round(patch.speed)));
        device.speed = clamped;
        device.on = clamped > 0;
        const speedToPwm = { 0: 0, 1: 30, 2: 55, 3: 90 };
        if (typeof patch.pwm !== 'number') device.pwm = speedToPwm[clamped];
      }
      if (typeof patch.pwm === 'number') {
        device.pwm = Math.max(0, Math.min(100, Math.round(patch.pwm)));
        device.on = device.pwm > 0;
        device.speed = device.pwm === 0 ? 0 : device.pwm <= 35 ? 1 : device.pwm <= 70 ? 2 : 3;
      }
    }

    if (device.type === 'climate') {
      if (typeof patch.targetTemp === 'number') {
        device.targetTemp = Math.max(device.min ?? 16, Math.min(device.max ?? 30, Math.round(patch.targetTemp)));
        device.on = true;
      }
      if (typeof patch.mode === 'string') {
        device.mode = patch.mode;
        device.on = true;
      }
    }

    this.snapshot.activeScene = null;
    this.notify({
      type: 'device:updated',
      spaceId,
      deviceId,
      device,
    });
  }

  applyLocalSpaceLayout(spaceId, devices) {
    if (!this.snapshot || !Array.isArray(devices)) return;
    const space = this.snapshot.spaces.find((s) => s.id === spaceId);
    if (!space) return;
    space.devices = devices;
  }

  applyLocalReorder(spaceId, deviceIds) {
    if (!this.snapshot || !Array.isArray(deviceIds)) return;
    const space = this.snapshot.spaces.find((s) => s.id === spaceId);
    if (!space) return;
    const map = new Map(space.devices.map((d) => [d.id, d]));
    const next = [];
    for (const entry of deviceIds) {
      const id = typeof entry === 'string' ? entry : entry?.id;
      if (id && map.has(id)) {
        const dev = map.get(id);
        if (entry && typeof entry === 'object') {
          if (entry.size) {
            dev.size = entry.size;
            if (dev.type === 'dimmer' || dev.type === 'slider' || dev.type === 'fan') {
              dev.sliderStyle = entry.size === 'l' ? 'bar' : 'surface';
            }
          }
          if (entry.rightControl) dev.rightControl = entry.rightControl;
        }
        next.push(dev);
        map.delete(id);
      }
    }
    for (const leftover of map.values()) next.push(leftover);
    space.devices = next;
  }

  sendSpaceLayout(spaceId, items) {
    this.applyLocalReorder(spaceId, items);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'space:layout', spaceId, items }));
    } else {
      fetch('/api/spaces/layout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ spaceId, items }),
      }).catch(() => {});
      this.connectWebSocket();
    }
  }

  sendDeviceReorder(spaceId, deviceIds) {
    this.sendSpaceLayout(spaceId, deviceIds);
  }

  /**
   * Optimistik UI güncellemesi + WebSocket (veya HTTP Fallback) üzerinden yayın
   */
  sendDeviceUpdate(spaceId, deviceId, patch, throttleMs = 0) {
    // Dokunulduğu anda ekranı 0ms gecikmeyle güncelle
    if (throttleMs === 0) {
      this.applyOptimisticPatch(spaceId, deviceId, patch);
    }

    const sendNow = () => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'device:update', spaceId, deviceId, patch }));
      } else {
        fetch('/api/devices/update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ spaceId, deviceId, patch }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.device) {
              this.applyLocalDeviceUpdate(data.spaceId, data.deviceId, data.device);
              this.notify({
                type: 'device:updated',
                spaceId: data.spaceId,
                deviceId: data.deviceId,
                device: data.device,
              });
            }
          })
          .catch(() => {});
        this.connectWebSocket();
      }
    };

    if (throttleMs > 0) {
      const key = `${spaceId}:${deviceId}`;
      if (this.throttleTimers.has(key)) {
        clearTimeout(this.throttleTimers.get(key));
      }
      this.throttleTimers.set(
        key,
        setTimeout(() => {
          this.throttleTimers.delete(key);
          sendNow();
        }, throttleMs)
      );
    } else {
      sendNow();
    }
  }

  applyOptimisticSpaceToggle(spaceId, on) {
    if (!this.snapshot) return;
    const space = this.snapshot.spaces.find((s) => s.id === spaceId);
    if (!space) return;

    const targetOn = Boolean(on);
    for (const device of space.devices) {
      device.on = targetOn;
      if (device.type === 'fan') {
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

    this.notify({
      type: 'space:toggled',
      spaceId,
      on: targetOn,
      devices: space.devices,
    });
  }

  sendSpaceToggleAll(spaceId, on) {
    const targetOn = Boolean(on);
    this.applyOptimisticSpaceToggle(spaceId, targetOn);

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'space:toggle_all', spaceId, on: targetOn }));
    } else {
      fetch('/api/spaces/toggle-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ spaceId, on: targetOn }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.devices) {
            this.applyLocalSpaceLayout(data.spaceId, data.devices);
            this.notify({
              type: 'space:toggled',
              spaceId: data.spaceId,
              on: data.on,
              devices: data.devices,
            });
          }
        })
        .catch(() => {});
      this.connectWebSocket();
    }
  }

  sendSceneApply(sceneId) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'scene:apply', sceneId }));
    } else {
      fetch('/api/scenes/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ sceneId }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((snapshot) => {
          if (snapshot?.spaces) {
            this.snapshot = snapshot;
            this.notify({ type: 'state:snapshot' });
          }
        })
        .catch(() => {});
      this.connectWebSocket();
    }
  }
}

export const store = new ClientStateStore();
