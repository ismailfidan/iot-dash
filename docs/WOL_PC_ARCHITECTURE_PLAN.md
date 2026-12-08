# Bilgisayar & Sunucu (WOL) — Mimari ve Canlıya Geçiş Planı

Bu doküman, `tfr-iot` akıllı yaşam panelindeki **`wol` (Bilgisayar / Sunucu)** cihazlarının sadece görsel bir kart olmaktan çıkıp canlı ortamda **gerçek Wake-on-LAN, anlık durum takibi ve güvenli Kapat / Uyut / Yeniden Başlat** kontrolüne geçmesi için onaylanan tasarımı tanımlar.

> **Durum:** Onaylandı — Bir sonraki uygulama adımı olarak Faz 1 → Faz 2 → Faz 3 sırasıyla hayata geçirilecektir.

---

## 1. Onaylanan Tasarım Kararları

| Konu | Karar |
| :--- | :--- |
| **Yetenek Kapsamı** | **Aç (WOL)** + **Uyut / Yeniden Başlat / Kapat** + **Anlık Durum** (`Çevrimdışı`, `Açılıyor...`, `Çevrimiçi`, `Uyutuluyor...`, `Yeniden Başlatılıyor...`, `Kapanıyor...`) |
| **Hedef İşletim Sistemleri** | **Karma:** Windows masaüstü PC'ler + Linux sunucu / NAS (Ubuntu, Debian, Proxmox, TrueNAS vb.) |
| **Canlı Sunucu Konumu** | `tfr-iot` Node.js sunucusu **aynı yerel ağda (LAN)** 7/24 açık bir cihazda (Mini PC / Raspberry Pi / Linux sunucu) çalışır; uzaktan erişim **Tailscale** ile sağlanır. |
| **Kontrol & Durum Yöntemi** | **Cihaz Bazlı Hibrit:** `/admin` panelinden her cihaz için ayrı seçilir → `Ajan` / `SSH` / `Sadece WOL + Ping` / `Simülasyon` |
| **Hedef Ajan Teknolojisi** | **Sıfır Ek Kurulum (Yerleşik Runtime):** Windows'ta PowerShell + Task Scheduler (SYSTEM görevi), Linux'ta `systemd` + Python3. `/admin` üzerinden tek satır kurulum komutu kopyalanır. |
| **Kart Etkileşimi (UX)** | **Çevrimdışıyken** dokununca güvenlik geri sayımıyla doğrudan **WOL (Aç)**; **Çevrimiçiyken** dokununca kompakt **Güç Menüsü (`Uyut` · `Yeniden Başlat` · `Kapat`)** açılır, seçim sonrası güvenlik geri sayımı çalışır. |
| **Toplu Kontrol Koruması** | `wol` cihazları varsayılan olarak odadaki **Tümünü Aç / Kapat** ve genel senaryolardan **hariç tutulur** (`includeInBulk: false`). İstenen cihaz `/admin`'den manuel dahil edilebilir. |

---

## 2. Sistem Mimarisi ve Veri Akışı

```mermaid
flowchart LR
    UI["Kiosk / Tablet / Tarayıcı<br/>(/ws/client)"] <-->|"Anlık Durum &<br/>Güç Komutları"| SRV["tfr-iot Node.js Sunucusu<br/>(LAN • 7/24 • Port 3004)"]
    TS["Uzaktan Erişim<br/>(Tailscale)"] -.->|"HTTPS / WS"| SRV

    SRV -->|"1. UDP Port 9<br/>Magic Packet (Broadcast)"| LAN["Yerel Ağ (LAN)"]
    LAN -->|"Uyandırma (Layer-2)"| WIN["Windows PC<br/>(tfr-agent • PowerShell)"]
    LAN -->|"Uyandırma (Layer-2)"| LNX["Linux / Proxmox / NAS<br/>(SSH veya tfr-agent)"]
    LAN -->|"Uyandırma (Layer-2)"| DUMB["Ajansız Cihaz<br/>(Sadece WOL + Ping/TCP)"]

    WIN <-->|"2. Giden WS (/ws/agent)<br/>0ms Anlık Durum + Kapat/Uyut/Reboot"| SRV
    SRV <-->|"3. SSH Key + Ping/TCP<br/>Kapat/Reboot + Durum"| LNX
    SRV <-->|"4. Periyodik Ping / TCP<br/>(5-10 sn) Durum Yoklama"| DUMB
```

### Neden Giden WebSocket (`/ws/agent`)?
Windows bilgisayarlarda gelen port açmaya (Windows Firewall kuralı, WinRM veya OpenSSH Server ayarı) gerek kalmaz. Ajan, bilgisayar açıldığı anda **Windows giriş ekranına bile gelmeden (SYSTEM görevi)** sunucuya bağlanır; bu sayede hem **0ms gecikmeyle "Çevrimiçi"** görünür hem de ağ güvenliği korunur.

---

## 3. Cihaz Durum Makinesi (`wolStatus`)

Bir bilgisayar ampul gibi 10 milisaniyede açılıp kapanmaz. Kartın gerçeği doğru yansıtması için ara geçiş durumları yönetilir:

```mermaid
stateDiagram-v2
    [*] --> offline
    offline --> waking: WOL Magic Packet gönderildi
    waking --> online: Ajan bağlandı veya Ping/TCP yanıt verdi
    waking --> offline: Zaman aşımı (90 sn) / Yanıt yok

    online --> sleeping: Uyut komutu
    sleeping --> offline: Ajan koptu / Ping düştü

    online --> shutting_down: Kapat komutu
    shutting_down --> offline: Ajan koptu / Ping düştü

    online --> rebooting: Yeniden Başlat komutu
    rebooting --> online: Yeniden bağlandı / Ping döndü
    rebooting --> offline: Zaman aşımı (120 sn)

    online --> offline: Beklenmedik kopma (elektrik / elle kapatma)
    offline --> online: Elle düğmeden açıldı (Ajan / Ping algıladı)
```

### Kart Üzerindeki Görsel Karşılık
- **`offline` (`Çevrimdışı`):** İndigo sol şerit, sönük LED nokta, kapalı güç butonu.
- **`waking` (`Açılıyor...`):** Amber/cyan nabız atan LED nokta + ince ilerleme vurgusu.
- **`online` (`Çevrimiçi`):** Zümrüt yeşili (`#22c55e`) sol şerit, parlak yeşil LED nokta, yeşil güç butonu.
- **`sleeping` / `shutting_down` / `rebooting`:** Amber/kırmızı nabız atan LED ve ilgili metin (`Uyutuluyor...`, `Kapanıyor...`, `Yeniden Başlatılıyor...`).

---

## 4. Veri Modeli ve `/admin` Yapılandırması

Her `type: 'wol'` cihazı şu alanları destekleyecek (hassas alanlar tarayıcıya yayınlanmaz):

```json
{
  "id": "master-pc-wol",
  "name": "Çalışma PC",
  "type": "wol",
  "size": "m",
  "rightControl": "power",
  "icon": "monitor",
  "on": false,
  "wolStatus": "offline",
  "macAddress": "A4:BB:6D:1F:82:0C",
  "host": "192.168.1.50",
  "broadcastAddress": "192.168.1.255",
  "wolPort": 9,
  "controlMode": "agent",
  "checkPort": null,
  "sshUser": "",
  "includeInBulk": false,
  "safetyDelaySec": 2
}
```

### Kontrol Modları (`controlMode`)
1. **`simulation` (Simülasyon):** Geliştirme ve temsili cihazlar için. Gerçek paket atmaz; gerçekçi geçiş süreleriyle (`Açılıyor...` → 2.5 sn → `Çevrimiçi`) tüm arayüz akışını test ettirir.
2. **`agent` (Yerel Ajan — Windows / Linux Önerilen):**
   - Açma: UDP Magic Packet (`macAddress` → `broadcastAddress:9`).
   - Durum: `/ws/agent` anlık bağlantı durumu (+ ajan yoksa Ping yedeği).
   - Aksiyonlar: `sleep`, `reboot`, `shutdown` WebSocket üzerinden güvenli sabit komutla iletilir.
3. **`ssh` (Linux / Proxmox / TrueNAS):**
   - Açma: UDP Magic Packet.
   - Durum: Periyodik Ping veya TCP port `22` yoklaması (5–10 sn).
   - Aksiyonlar: Sunucudaki kısıtlı SSH anahtarıyla sabit komut (`sudo -n /sbin/poweroff`, `reboot`, `systemctl suspend`).
4. **`ping` (Sadece WOL + Durum):**
   - Açma: UDP Magic Packet.
   - Durum: Periyodik ICMP Ping veya TCP `checkPort` yoklaması.
   - Çevrimiçiyken güç menüsünde kapatma seçenekleri pasif görünür ve bilgi notu gösterir.

---

## 5. Güvenlik Tasarımı (`SYSTEM_PLAN_AND_RULES.md` Uyumlu)

- **Sıfır Serbest Komut (Zero Arbitrary Command Execution):** Ne `/ws/agent` ne de SSH modülü istemciden gelen serbest shell metnini çalıştırmaz. Yalnızca sabit 3 aksiyon enum'ı kabul edilir: `'sleep' | 'reboot' | 'shutdown'`.
- **Cihaz Bazlı Token İzolasyonu:** Her `agent` cihazı için sunucuda `crypto.randomBytes(32).toString('hex')` ile benzersiz gizli token üretilir ve `data/agent-secrets.json` (`.gitignore` içinde) dosyasında saklanır. Doğrulama `crypto.timingSafeEqual` ile yapılır.
- **Sızdırmaz Snapshot:** `getPublicSnapshot()` hiçbir zaman `agentToken` veya `sshKeyPath` bilgilerini `/api/state` veya `/ws/client` üzerinden tarayıcıya göndermez.
- **Bağlantı Limitleri:** `/ws/agent` `maxPayload: 4096` (4 KB) ile sınırlanır; heartbeat (`15s`) ile ölü bağlantılar anında temizlenir.
- **SSH İzolasyonu:** Parola saklanmaz. Hedef Linux/Proxmox sunucuda özel düşük yetkili bir kullanıcı (`tfr-power`) oluşturulup `/etc/sudoers.d/tfr-power` dosyasında **yalnızca** `poweroff`, `reboot`, `systemctl suspend` komutlarına `NOPASSWD` izni verilir.

---

## 6. Canlıya Geçiş (Production) Hazırlık Kontrol Listesi

Canlı ortama alırken ağ ve işletim sistemi tarafında yapılacak tek seferlik hazırlıklar:

1. **Router / Modem (Statik IP):**
   - Kontrol edilecek her PC/sunucuya router üzerinden **DHCP Reservation (Statik LAN IP)** atanır (`MAC ↔ IP` sabit kalır).
2. **Sunucu Konumu (Önemli Docker Notu):**
   - `tfr-iot` sunucusu 7/24 açık Mini PC / Raspberry Pi / Linux cihazda `systemd` (veya PM2) ile doğrudan host ağında çalıştırılır.
   - Eğer Docker kullanılacaksa UDP WOL broadcast'inin LAN'a çıkabilmesi için **`network_mode: host`** zorunludur (bridge modunda WOL paketi ağa ulaşmaz).
3. **Windows PC Ayarları (Tek Seferlik):**
   - **BIOS/UEFI:** `Wake on PCI-E` / `Resume by PCI-E Device` = **Enabled**, `ErP Ready` = **Disabled**.
   - **Aygıt Yöneticisi → Ağ Bağdaştırıcısı → Güç Yönetimi:** *"Bu aygıtın bilgisayarı uyandırmasına izin ver"* + *"Yalnızca sihirli paketin bilgisayarı uyandırmasına izin ver"* işaretlenir.
   - **Güç Seçenekleri:** *Hızlı Başlatmayı Aç (Fast Startup)* kapatılır (açık kalırsa Windows tam kapanmada NIC'i uyandırmayabilir).
   - **Ajan Kurulumu:** `/admin` panelinden kopyalanan tek satır PowerShell komutu Yönetici olarak bir kez çalıştırılır.
4. **Linux / Proxmox / NAS Ayarları:**
   - Ethernet arayüzünde WOL kalıcı açılır (`ethtool -s <iface> wol g`).
   - `ssh` modu kullanılacaksa sunucunun public key'i `tfr-power` kullanıcısına eklenir.

---

## 7. Uygulama Yol Haritası

- [ ] **Faz 1 — Kart UX, Durum Makinesi & Toplu Kontrol Koruması (Simülasyon Hazır):**
  - `wolStatus` geçişleri (`offline / waking / online / sleeping / rebooting / shutting_down`).
  - Çevrimiçi `wol` kartına dokununca açılan kompakt **Güç Menüsü (`Uyut` · `Yeniden Başlat` · `Kapat`)** + güvenlik geri sayımı.
  - `includeInBulk` koruması (varsayılan `false`, `/admin`'de isteğe bağlı açılabilir).
  - `/admin` cihaz formunda `IP`, `Broadcast IP`, `Kontrol Modu`, `Toplu Kontrole Dahil Et` alanları.
  - Master odadaki `Sunucu WOL` ve `Çalışma PC` için gerçekçi simülasyon testi.
- [ ] **Faz 2 — Gerçek UDP WOL Motoru & Ping/TCP Sağlık Tarayıcı (`src/services/wolService.js`):**
  - Node.js yerleşik `dgram` ile gerçek UDP Port 9 Magic Packet gönderimi (harici paket yok).
  - Arka planda düşük maliyetli Ping / TCP port tarayıcısı (`wolStatus` değişince anında `/ws/client` yayını).
- [ ] **Faz 3 — `/ws/agent` Kanalı, Sıfır Kurulum Ajan Üreticisi & SSH Desteği:**
  - `wsHandler.js` içine güvenli `/ws/agent` uç noktası + `data/agent-secrets.json` token yöneticisi.
  - Windows PowerShell (Task Scheduler SYSTEM) ve Linux `systemd`+Python tek satır kurulum betiği üreticisi (`/admin` içinde "Kurulum Komutunu Kopyala" butonu).
  - Linux/Proxmox/NAS için kısıtlı SSH anahtarlı kapatma/yeniden başlatma/uyutma desteği.
