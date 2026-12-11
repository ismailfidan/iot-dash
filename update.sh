#!/bin/bash
# ====================================================
# 🌐 TEKFİKİR - IOT DASHBOARD SUNUCU GÜNCELLEME BETİĞİ (update.sh)
# Kullanım:
#   ./update.sh                     → Kod + Git'teki local kayıtları (data/admin-config.json, layout.json, deck-icons) sunucuya uygular
#   ./update.sh --keep-server-data  → Sadece kodu günceller, sunucudaki mevcut data/ kayıtlarını korur
# ====================================================
set -e

GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

KEEP_SERVER_DATA=0
for arg in "$@"; do
  if [ "$arg" = "--keep-server-data" ]; then
    KEEP_SERVER_DATA=1
  fi
done

# Node.js / PM2 PATH tespiti (aaPanel + sistem yolları)
for node_bin in /www/server/nodejs/v24.19.0/bin /www/server/nodejs/*/bin /usr/local/bin; do
  if [ -d "$node_bin" ]; then
    export PATH="$node_bin:$PATH"
  fi
done

# .env içinden PORT oku (varsayılan 3004)
APP_PORT="3004"
if [ -f ".env" ]; then
  ENV_PORT="$(grep -E '^PORT=' .env | tail -n 1 | cut -d'=' -f2 | tr -d ' "\r')"
  if [ -n "$ENV_PORT" ]; then
    APP_PORT="$ENV_PORT"
  fi
fi

# sudo yardımcısı: root ise doğrudan, değilse önce şifresiz (sudo -n), gerekirse interaktif sudo
run_priv() {
  if [ "$(id -u)" -eq 0 ]; then
    "$@"
  elif sudo -n true 2>/dev/null; then
    sudo -n "$@"
  else
    sudo "$@"
  fi
}

# Çalışan servis yöneticisini algıla (aaPanel → systemd → PM2)
AAPANEL_PY="/www/server/panel/pyenv/bin/python"
AAPANEL_NODE_SCRIPT="/www/server/panel/script/nodejs-service.py"
AAPANEL_PROJECT="iot_tekfikir"
SERVICE_MANAGER="none"

# tfr_server kullanıcısı /www/server/panel içine doğrudan erişemeyebilir;
# bu nedenle /www/server/panel veya /www/server/nodejs dizini varsa aaPanel ortamı olarak algıla
if [ -d "/www/server/panel" ] || [ -d "/www/server/nodejs" ]; then
  SERVICE_MANAGER="aapanel"
fi

if [ "$SERVICE_MANAGER" = "aapanel" ]; then
  # aaPanel ortamında tek seferlik sudo yetkisi al (şifresiz sudo yoksa 1 kez sorar)
  if [ "$(id -u)" -ne 0 ] && ! sudo -n true 2>/dev/null && [ -t 0 ]; then
    echo -e "${YELLOW}🔐 aaPanel Node servisini yönetmek için sudo şifresi gerekebilir...${NC}"
    sudo -v || true
  fi

  # aaPanel nodejs.json içinden bu dizine (PROJECT_DIR) karşılık gelen gerçek proje adını otomatik bul
  DETECTED_NAME="$(run_priv "$AAPANEL_PY" -c "
import json, os
p = '/www/server/panel/data/nodejs.json'
target = os.path.realpath('$PROJECT_DIR')
if os.path.isfile(p):
    data = json.load(open(p, 'r', encoding='utf-8'))
    items = data if isinstance(data, list) else (data.values() if isinstance(data, dict) else [])
    for item in items:
        if not isinstance(item, dict):
            continue
        item_path = os.path.realpath(str(item.get('path') or ''))
        if item_path == target:
            print(item.get('name') or '')
            break
" 2>/dev/null || true)"

  if [ -n "$DETECTED_NAME" ]; then
    AAPANEL_PROJECT="$DETECTED_NAME"
  elif ! run_priv test -f "$AAPANEL_NODE_SCRIPT" 2>/dev/null; then
    SERVICE_MANAGER="none"
  fi
fi

if [ "$SERVICE_MANAGER" = "none" ] && command -v systemctl &> /dev/null && systemctl list-unit-files 2>/dev/null | grep -q '^iot_tekfikir\.service'; then
  SERVICE_MANAGER="systemd"
fi
if [ "$SERVICE_MANAGER" = "none" ] && command -v pm2 &> /dev/null; then
  SERVICE_MANAGER="pm2"
fi

echo -e "\n${CYAN}====================================================${NC}"
echo -e "${CYAN}🌐 TEKFİKİR - IOT GÜNCELLEME SÜRECİ BAŞLATILIYOR...${NC}"
echo -e "${CYAN}📍 Dizin            : ${PROJECT_DIR}${NC}"
if [ "$SERVICE_MANAGER" = "aapanel" ]; then
  echo -e "${CYAN}🔧 Servis Yöneticisi: aaPanel Node (${AAPANEL_PROJECT} • Port: ${APP_PORT})${NC}"
else
  echo -e "${CYAN}🔧 Servis Yöneticisi: ${SERVICE_MANAGER} (Port: ${APP_PORT})${NC}"
fi
if [ "$KEEP_SERVER_DATA" = "1" ]; then
  echo -e "${YELLOW}📦 Veri Modu        : Sunucu kayıtları korunacak (--keep-server-data)${NC}"
else
  echo -e "${GREEN}📦 Veri Modu        : Git/Local kayıtları senkronize edilecek (admin-config, layout, deck-icons)${NC}"
fi
echo -e "${CYAN}====================================================${NC}\n"

# 0. Güvenlik Yedeği (/tmp) & Çalışan Servisi Geçici Durdurma
BACKUP_DIR="/tmp/tfr-iot-backup-$(date +%Y%m%d-%H%M%S)"
if [ -d "data" ]; then
  mkdir -p "$BACKUP_DIR"
  cp -a data/. "$BACKUP_DIR/" 2>/dev/null || true
  echo -e "${CYAN}💾 Güvenlik yedeği alındı: ${BACKUP_DIR}${NC}"
fi

echo -e "${YELLOW}⏸️  [1/5] Veri çakışmasını önlemek için aktif servis durduruluyor...${NC}"
case "$SERVICE_MANAGER" in
  aapanel)
    run_priv "$AAPANEL_PY" "$AAPANEL_NODE_SCRIPT" "$AAPANEL_PROJECT" stop > /dev/null 2>&1 || true
    # Çakışan (port 3004 EADDRINUSE döngüsüne giren) eski PM2 kaydı varsa temizle
    if command -v pm2 &> /dev/null && pm2 describe iot_tekfikir > /dev/null 2>&1; then
      pm2 delete iot_tekfikir > /dev/null 2>&1 || true
      pm2 save > /dev/null 2>&1 || true
      echo -e "${YELLOW}🧹 Çakışan eski PM2 kaydı (iot_tekfikir) temizlendi — servis artık yalnızca aaPanel üzerinden çalışacak.${NC}"
    fi
    ;;
  pm2)
    if pm2 describe iot_tekfikir > /dev/null 2>&1; then
      pm2 stop iot_tekfikir > /dev/null 2>&1 || true
    fi
    ;;
  systemd)
    run_priv systemctl stop iot_tekfikir 2>/dev/null || true
    ;;
esac
echo -e "${GREEN}✔ Servis durdurma adımı tamamlandı.${NC}\n"

# 1. Git Güncellemesi
echo -e "${YELLOW}📥 [2/5] Git deposundan güncel dosyalar ve kayıtlar çekiliyor...${NC}"
git config --global --add safe.directory "$PROJECT_DIR" 2>/dev/null || true
git fetch origin main
git reset --hard origin/main

if [ "$KEEP_SERVER_DATA" = "1" ] && [ -d "$BACKUP_DIR" ]; then
  mkdir -p data data/deck-icons
  [ -f "$BACKUP_DIR/admin-config.json" ] && cp -f "$BACKUP_DIR/admin-config.json" data/admin-config.json
  [ -f "$BACKUP_DIR/layout.json" ] && cp -f "$BACKUP_DIR/layout.json" data/layout.json
  if [ -d "$BACKUP_DIR/deck-icons" ]; then
    cp -a "$BACKUP_DIR/deck-icons/." data/deck-icons/ 2>/dev/null || true
  fi
  echo -e "${YELLOW}ℹ️ Sunucudaki mevcut data/ kayıtları korundu (--keep-server-data).${NC}"
fi

mkdir -p data data/deck-icons bin
# aaPanel Node 'www' kullanıcısı ile çalışır; data/ klasöründe okuma+yazma izni garanti edilir
if id www &>/dev/null; then
  CURRENT_USER="$(id -un)"
  run_priv chown -R "${CURRENT_USER}:www" "$PROJECT_DIR/data" 2>/dev/null || true
  run_priv chmod -R 775 "$PROJECT_DIR/data" 2>/dev/null || true
else
  chmod -R ug+rwX "$PROJECT_DIR/data" 2>/dev/null || true
fi
echo -e "${GREEN}✔ Git deposu ve data/ izinleri güncellendi.${NC}\n"

# 2. .env Dosyası Kontrolü
echo -e "${YELLOW}⚙️  [3/5] Ortam değişkenleri (.env) kontrol ediliyor...${NC}"
if [ ! -f .env ]; then
  if [ -f .env.production ]; then
    echo -e "${YELLOW}ℹ️ .env bulunamadı, .env.production kopyalanıyor...${NC}"
    cp .env.production .env
  elif [ -f .env.example ]; then
    cp .env.example .env
  fi
fi
echo -e "${GREEN}✔ .env dosyası hazır.${NC}\n"

# 3. Bağımlılıkların Güncellenmesi & Medya Motorları
echo -e "${YELLOW}📦 [4/5] Node.js bağımlılıkları güncelleniyor (npm install)...${NC}"
npm install --omit=dev --no-audit --no-fund
if command -v ffmpeg &> /dev/null; then
  echo -e "${GREEN}✔ FFmpeg hazır: $(ffmpeg -version | head -n 1)${NC}"
else
  echo -e "${YELLOW}⚠️ FFmpeg bulunamadı! H.264/MJPEG yedeği için: sudo apt update && sudo apt install -y ffmpeg${NC}"
fi

# go2rtc (düşük gecikmeli MSE çoklu kamera motoru) otomatik kontrol & tek seferlik kurulum
if [ -x "bin/go2rtc" ] || [ -x "/usr/local/bin/go2rtc" ] || command -v go2rtc &> /dev/null; then
  echo -e "${GREEN}✔ go2rtc hazır (düşük gecikmeli MSE aktif).${NC}"
else
  ARCH="$(uname -m)"
  GO2RTC_ASSET=""
  case "$ARCH" in
    x86_64|amd64) GO2RTC_ASSET="go2rtc_linux_amd64" ;;
    aarch64|arm64) GO2RTC_ASSET="go2rtc_linux_arm64" ;;
    armv7l|armv6l) GO2RTC_ASSET="go2rtc_linux_arm" ;;
  esac
  if [ -n "$GO2RTC_ASSET" ] && command -v curl &> /dev/null; then
    echo -e "${YELLOW}📥 go2rtc (${GO2RTC_ASSET}) indiriliyor...${NC}"
    if curl -fsSL "https://github.com/AlexxIT/go2rtc/releases/latest/download/${GO2RTC_ASSET}" -o bin/go2rtc; then
      chmod +x bin/go2rtc
      echo -e "${GREEN}✔ go2rtc kuruldu: $(./bin/go2rtc -version 2>&1 || echo 'hazır')${NC}"
    else
      rm -f bin/go2rtc
      echo -e "${YELLOW}⚠️ go2rtc indirilemedi; dahili FFmpeg MJPEG yedeği kullanılacak.${NC}"
    fi
  else
    echo -e "${YELLOW}⚠️ go2rtc otomatik indirilemedi (${ARCH}); dahili FFmpeg MJPEG yedeği kullanılacak.${NC}"
  fi
fi
echo -e "${GREEN}✔ Bağımlılıklar başarıyla yüklendi.${NC}\n"

# 4. Uygulama Servisini Başlatma / Yeniden Başlatma (aaPanel / PM2 / systemd)
echo -e "${YELLOW}🔄 [5/5] Uygulama servisi başlatılıyor...${NC}"
RESTARTED=0
case "$SERVICE_MANAGER" in
  aapanel)
    if run_priv "$AAPANEL_PY" "$AAPANEL_NODE_SCRIPT" "$AAPANEL_PROJECT" restart > /dev/null 2>&1; then
      RESTARTED=1
      echo -e "${GREEN}✔ aaPanel Node servisi (${AAPANEL_PROJECT} - Port ${APP_PORT}) yeniden başlatıldı.${NC}"
    elif run_priv "$AAPANEL_PY" "$AAPANEL_NODE_SCRIPT" "$AAPANEL_PROJECT" start > /dev/null 2>&1; then
      RESTARTED=1
      echo -e "${GREEN}✔ aaPanel Node servisi (${AAPANEL_PROJECT} - Port ${APP_PORT}) başlatıldı.${NC}"
    fi
    ;;
  pm2)
    if pm2 describe iot_tekfikir > /dev/null 2>&1; then
      pm2 restart iot_tekfikir --update-env
      RESTARTED=1
      echo -e "${GREEN}✔ PM2 servisi (iot_tekfikir - Port ${APP_PORT}) yeniden başlatıldı.${NC}"
    else
      pm2 start server.js --name "iot_tekfikir" --time
      pm2 save
      RESTARTED=1
      echo -e "${GREEN}✔ PM2 servisi 'iot_tekfikir' adıyla başlatıldı ve kaydedildi.${NC}"
    fi
    ;;
  systemd)
    if run_priv systemctl restart iot_tekfikir 2>/dev/null; then
      RESTARTED=1
      echo -e "${GREEN}✔ systemd servisi (iot_tekfikir - Port ${APP_PORT}) yeniden başlatıldı.${NC}"
    fi
    ;;
esac

if [ "$RESTARTED" -eq 0 ]; then
  echo -e "${RED}⚠️ UYARI: Servis otomatik yeniden başlatılamadı!${NC}"
  echo -e "${YELLOW}   Lütfen aaPanel → Website → Node Project üzerinden '${AAPANEL_PROJECT}' servisini Restart yapın.${NC}"
fi

# 5. Yüklenen Kayıt Doğrulaması (Disk + Canlı HTTP /api/health)
echo -e "\n${CYAN}🔎 Disk ve Canlı Sunucu Kayıt Doğrulaması:${NC}"
if command -v node &> /dev/null && [ -f "data/admin-config.json" ]; then
  node -e "
    const fs = require('fs');
    const c = JSON.parse(fs.readFileSync('data/admin-config.json', 'utf8'));
    const spaces = Array.isArray(c.spaces) ? c.spaces.length : 0;
    const devices = Array.isArray(c.spaces) ? c.spaces.reduce((a, s) => a + (Array.isArray(s.devices) ? s.devices.length : 0), 0) : 0;
    const scenes = Array.isArray(c.scenes) ? c.scenes.length : 0;
    const cameras = Array.isArray(c.cameras) ? c.cameras.length : 0;
    const deckPcs = Array.isArray(c.deckPcs) ? c.deckPcs.length : 0;
    const deckKeys = Array.isArray(c.deckPcs) ? c.deckPcs.reduce((a, p) => a + (Array.isArray(p.keys) ? p.keys.length : 0), 0) : 0;
    const icons = fs.existsSync('data/deck-icons') ? fs.readdirSync('data/deck-icons').filter(f => /\.(png|jpe?g|webp)$/i.test(f)).length : 0;
    const ts = c.updatedAt ? new Date(c.updatedAt).toLocaleString('tr-TR') : 'bilinmiyor';
    console.log('   📁 Disk (data/admin-config.json): ' + spaces + ' oda, ' + devices + ' cihaz, ' + scenes + ' senaryo, ' + cameras + ' kamera, ' + deckPcs + ' Deck PC (' + deckKeys + ' tuş), ' + icons + ' özel ikon');
    console.log('   🕒 Son Kayıt Zamanı             : ' + ts);
  " 2>/dev/null || true
fi

# Servisin açılması için kısa bekleme (en fazla 6 sn)
HEALTH_JSON=""
if command -v curl &> /dev/null; then
  for i in 1 2 3 4; do
    sleep 1.5
    HEALTH_JSON="$(curl -fsS --max-time 3 "http://127.0.0.1:${APP_PORT}/api/health" 2>/dev/null || true)"
    [ -n "$HEALTH_JSON" ] && break
  done
  if [ -n "$HEALTH_JSON" ]; then
    if command -v node &> /dev/null; then
      HEALTH_JSON="$HEALTH_JSON" node -e "
        const h = JSON.parse(process.env.HEALTH_JSON);
        if (h.counts) {
          const k = h.counts;
          console.log('   🟢 Canlı RAM (Port ${APP_PORT})       : ' + k.spaces + ' oda, ' + k.devices + ' cihaz, ' + k.scenes + ' senaryo, ' + k.cameras + ' kamera, ' + k.deckPcs + ' Deck PC (' + k.deckKeys + ' tuş) [PID: ' + h.pid + ']');
        } else {
          console.log('   🟢 Canlı Sunucu Yanıt Verdi (Port ${APP_PORT})');
        }
      " 2>/dev/null || echo -e "   ${GREEN}🟢 Canlı sunucu yanıt verdi (Port ${APP_PORT}).${NC}"
    else
      echo -e "   ${GREEN}🟢 Canlı sunucu yanıt verdi (Port ${APP_PORT}).${NC}"
    fi
  else
    echo -e "   ${RED}🔴 Port ${APP_PORT} üzerinde /api/health yanıt vermedi — aaPanel Node loglarını kontrol edin!${NC}"
  fi
fi

echo -e "\n${GREEN}====================================================${NC}"
echo -e "${GREEN}🎉 TEKFİKİR - IOT GÜNCELLEME TAMAMLANDI!${NC}"
echo -e "${CYAN}🌐 Web Adresi : http://iot.tfrserver.com.tr (Port: ${APP_PORT})${NC}"
echo -e "${CYAN}🌿 Son Commit : $(git log -1 --format='%h - %s (%cr)')${NC}"
echo -e "${GREEN}====================================================${NC}\n"
