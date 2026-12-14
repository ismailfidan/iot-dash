/**
 * Sunucu & Sistem Durumu Görünümü (Sayfa 3 — Tasarımsal / Temsili Bento Yerleşimi)
 * - Üst satır: 4 kompakt KPI kartı (CPU, RAM, Disk, Sıcaklık / Uptime)
 * - Alt satır: 2 geniş panel (Ağ & Tailscale Durumu + Servisler & ESP32 Hub Sağlığı)
 * - Gerçek veri dosyası entegre edildiğinde tek noktadan bağlanması için `data-server-slot` alanları hazır
 */
import { getIcon } from './icons.js';

function hexToRgbTriplet(hex, fallback = '52, 211, 153') {
  const m = typeof hex === 'string' && hex.trim().match(/^#([0-9a-fA-F]{6})$/);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

const PLACEHOLDER_KPIS = [
  {
    slot: 'cpu',
    label: 'İşlemci (CPU)',
    icon: 'cpu',
    accent: '#34d399',
    tag: '4 Çekirdek',
    value: '%18',
    detail: 'Yük: 0.42 • 2.4 GHz',
    percent: 18,
  },
  {
    slot: 'ram',
    label: 'Bellek (RAM)',
    icon: 'memory',
    accent: '#38bdf8',
    tag: '8 GB DDR4',
    value: '%41',
    detail: '3.3 / 8.0 GB',
    percent: 41,
  },
  {
    slot: 'disk',
    label: 'Depolama (Disk)',
    icon: 'hardDrive',
    accent: '#a78bfa',
    tag: 'NVMe SSD',
    value: '%34',
    detail: '86 / 256 GB',
    percent: 34,
  },
  {
    slot: 'thermal',
    label: 'Sıcaklık & Uptime',
    icon: 'thermometer',
    accent: '#fb923c',
    tag: 'Normal',
    value: '46°C',
    detail: 'Açık: 14g 06s',
    percent: 46,
  },
];

const PLACEHOLDER_SPARK_HEIGHTS = [24, 34, 28, 46, 52, 38, 62, 54, 44, 68, 58, 49, 72, 60, 48, 56];

const PLACEHOLDER_SERVICES = [
  { name: 'tfr-iot Dashboard Sunucusu', meta: 'Node.js • HTTP + WS • Port 3004', badge: 'Çalışıyor', standby: false },
  { name: 'ESP32 Ana Merkez & UDP Keşif', meta: 'ESP-NOW Gateway • UDP 3005', badge: 'Aktif', standby: false },
  { name: 'Tailscale Uzak Erişim Ağı', meta: 'WireGuard Tünel • LAN Köprüsü', badge: 'Bağlı', standby: false },
  { name: 'Kamera Akış Köprüsü (4×2 Lens)', meta: 'RTSP / WebRTC Modülü', badge: 'Beklemede', standby: true },
  { name: 'Bilgisayar & Sunucu (WOL) Ajanı', meta: 'UDP Port 9 + Durum Yoklama', badge: 'Beklemede', standby: true },
];

function buildKpiCardHTML(kpi) {
  return `
    <article class="server-kpi-card" data-server-slot="${kpi.slot}" style="--kpi-accent: ${kpi.accent}; --kpi-accent-rgb: ${hexToRgbTriplet(kpi.accent)}">
      <div class="server-kpi-top">
        <div class="server-kpi-label-wrap">
          <span class="server-kpi-icon">${getIcon(kpi.icon)}</span>
          <span class="server-kpi-label">${kpi.label}</span>
        </div>
        <span class="server-kpi-tag">${kpi.tag}</span>
      </div>

      <div class="server-kpi-value-row">
        <span class="server-kpi-value">${kpi.value}</span>
        <span class="server-kpi-detail">${kpi.detail}</span>
      </div>

      <div class="server-meter-track" aria-hidden="true">
        <div class="server-meter-fill" style="width: ${kpi.percent}%"></div>
      </div>
    </article>
  `;
}

export function mountServerStatusView(rootEl) {
  if (!rootEl) return null;

  rootEl.innerHTML = `
    <header class="page-heading space-header" style="--space-accent: #34d399">
      <div class="space-title-group">
        <div class="space-icon-box">${getIcon('hub')}</div>
        <div>
          <h2>Sunucu & Sistem Durumu</h2>
          <p class="space-subtitle">Ana IoT Sunucusu • Kaynak, Ağ ve Servis İzleme İskeleti</p>
        </div>
      </div>
      <div class="space-telemetry" style="--space-accent: #34d399">
        <span class="module-design-pill">${getIcon('activity')} <span>Temsili Veri</span></span>
        <span class="sensor-pill"><strong>Yerleşim Önizleme</strong></span>
      </div>
    </header>

    <div class="server-bento">
      <!-- Üst 4 Kompakt KPI Kartı -->
      <section class="server-kpi-grid" aria-label="Sistem Kaynak Özeti">
        ${PLACEHOLDER_KPIS.map(buildKpiCardHTML).join('')}
      </section>

      <!-- Alt 2 Geniş Bento Paneli -->
      <section class="server-panels-grid" aria-label="Ağ ve Servis Detayları">
        <!-- Sol Panel: Ağ & Tailscale -->
        <article class="server-panel" data-server-slot="network">
          <div class="server-panel-head">
            <div class="server-panel-title-wrap">
              <span class="server-panel-icon">${getIcon('router')}</span>
              <div>
                <h3 class="server-panel-title">Ağ & Tailscale Durumu</h3>
                <p class="server-panel-sub">Yerel Ağ + Uzak Erişim Trafik Alanı</p>
              </div>
            </div>
            <span class="server-service-badge">1 Gbps LAN</span>
          </div>

          <div class="server-net-stats">
            <div class="server-mini-box">
              <span class="server-mini-label">Yerel Ağ (LAN IP)</span>
              <span class="server-mini-val">192.168.1.10</span>
            </div>
            <div class="server-mini-box">
              <span class="server-mini-label">Tailscale IP</span>
              <span class="server-mini-val">100.64.0.10</span>
            </div>
            <div class="server-mini-box">
              <span class="server-mini-label">Anlık İndirme (RX)</span>
              <span class="server-mini-val">12.4 Mbps</span>
            </div>
            <div class="server-mini-box">
              <span class="server-mini-label">Anlık Yükleme (TX)</span>
              <span class="server-mini-val">4.8 Mbps</span>
            </div>
          </div>

          <div class="server-spark-wrap">
            <div class="server-spark-head">
              <span>Ağ Aktivite Grafiği (Temsili)</span>
              <span>Son 16 Örnek</span>
            </div>
            <div class="server-spark-bars" aria-hidden="true">
              ${PLACEHOLDER_SPARK_HEIGHTS.map(
                (h) => `<span class="server-spark-bar" style="height: ${h}%"></span>`
              ).join('')}
            </div>
          </div>
        </article>

        <!-- Sağ Panel: Servisler & ESP32 Hub -->
        <article class="server-panel" data-server-slot="services">
          <div class="server-panel-head">
            <div class="server-panel-title-wrap">
              <span class="server-panel-icon">${getIcon('shield')}</span>
              <div>
                <h3 class="server-panel-title">Servisler & ESP32 Hub</h3>
                <p class="server-panel-sub">Çalışan Modüller ve Bağlantı Sağlığı</p>
              </div>
            </div>
            <span class="server-service-badge">5 Modül</span>
          </div>

          <div class="server-service-list">
            ${PLACEHOLDER_SERVICES.map(
              (svc) => `
              <div class="server-service-row">
                <div class="server-service-left">
                  <span class="server-service-dot ${svc.standby ? 'is-standby' : ''}"></span>
                  <div>
                    <div class="server-service-name">${svc.name}</div>
                    <div class="server-service-meta">${svc.meta}</div>
                  </div>
                </div>
                <span class="server-service-badge ${svc.standby ? 'is-standby' : ''}">${svc.badge}</span>
              </div>
            `
            ).join('')}
          </div>
        </article>
      </section>
    </div>
  `;

  return {
    onActivate() {
      // Gerçek sunucu metrik dosyası entegre edildiğinde canlı güncelleme buradan başlatılacak
    },
    onDeactivate() {
      // Sayfadan çıkıldığında canlı telemetri aboneliği buradan duraklatılacak
    },
  };
}
