# ESP32 Donanım, Kurulum & Yönetim — Sadeleştirilmiş Mimari Planı

Bu doküman, `tfr-iot` sisteminin **Ana Merkez (`ESP32-MAIN-00`)**, **Oda Mini Merkezleri (`ESP32-MINI-xx`)**, röle kartları, PWM sürücüleri ve sensörlerle nasıl koordine edileceğini; ayrıca tüm bu sürecin **`/admin` panelinden hatasız, hızlı ve tek tıkla** nasıl yönetileceğini tanımlar.

> **Temel İlke:** Karmaşık protokoller (şifreleme, kanal tarama, yeniden deneme, NVS kaydı) **tamamen arka planda otomatik çalışır.** Yönetici `/admin` panelinde yalnızca **Tara → Odaya Bağla → Kanal Seç → Karta Gönder** akışını görür.

---

## 1. Onaylanan Tasarım Kararları

| Konu | Karar |
| :--- | :--- |
| **Haberleşme Topolojisi** | **1 Ana Merkez** (`ESP32-MAIN-00` ↔ Wi-Fi `/ws/hub`) + **Oda Mini Merkezleri** (`ESP32-MINI-xx` ↔ ESP-NOW) + otomatik Wi-Fi kanal bulma |
| **Kurulum & Pin Eşleme** | **Tek tip evrensel Mini firmware** + `/admin` panelinden dinamik pin/kanal eşleme (ESP32 NVS kalıcı hafızasına kayıt) |
| **Fiziksel Anahtar & Çevrimdışı** | **Hibrit (Edge-First):** Duvar anahtarları (kalıcı veya yaylı buton) ESP32 girişlerine bağlı; sunucu/Wi-Fi kopsa bile oda yerelde çalışır |
| **Röle & I/O Donanımı** | **Doğrudan GPIO + Opsiyonel I2C Genişletici** (`PCF8574` / `MCP23017`), kanal bazlı `Active-Low / Active-High` seçimi |
| **Özel Yükler & Sensörler** | **DC MOSFET PWM** (LED dimmer, DC fan), **Motorlu Stor Perde** (%0–100), **Radar**, **Sıcaklık/Nem**, **`ACS712` Akım**, **`MQ-2` Duman** *(5V analog sensörler için `ADS1115` I2C ADC veya gerilim bölücü)* |
| **Otomasyon & Güvenlik Tepkisi** | **Anlık/kritik tepkiler ESP32'de (Edge):** Radar lambası, MQ-2 duman refleksi (egzoz fanı / röle kesme), aşırı akım koruması. **Çoklu oda alarmı ve izleme sunucuda** |
| **Elektrik Kesintisi & Senkron** | **Cihaz bazlı açılış politikası** (`off` [varsayılan] / `on` / `last`) + ağ geri gelince **Donanım Gerçeği Kazanır** |
| **Güvenlik & Erişim** | ESP-NOW uygulama katmanı **şifreleme/HMAC + paket sayacı + ACK/3x retry + 60 sn eşleştirme penceresi**. Tüm kullanıcı cihazları (PC, mobil, tablet) sisteme **yalnızca Tailscale** (`100.64.0.0/10`) üzerinden erişir |
| **Uzaktan Güncelleme (OTA)** | **İsteğe Bağlı Wi-Fi OTA:** `/admin`'den tek tıkla ilgili Mini ESP32 geçici Wi-Fi'a geçip SHA-256 doğrulamalı `.bin` indirir, günceller ve ESP-NOW'a döner |
| **Geliştirme & İlk Kurulum** | **PlatformIO (Arduino/C++)** + Ana Merkez ilk kurulum / kurtarma için geçici **Wi-Fi Captive Portal** |

---

## 2. Sistem Mimarisi (Büyük Resim)

```mermaid
flowchart LR
    USR["PC / Mobil / Tablet<br/>(Yalnızca Tailscale)"] <-->|"HTTPS / /ws/client"| SRV["tfr-iot Node.js Sunucusu<br/>(LAN • Port 3004)"]
    SRV <-->|"LAN Sabit IP + /ws/hub<br/>(Bearer + HMAC)"| HUB["Ana Merkez ESP32<br/>(ESP32-MAIN-00 • WROOM-32D)"]

    HUB <-->|"Şifreli ESP-NOW<br/>(ACK + 3x Retry)"| M1["Mini 1 • Ofis<br/>(C3 Mini)"]
    HUB <-->|"Şifreli ESP-NOW"| M2["Mini 2 • Lazer<br/>(C3 Mini + MQ-2 + Fan)"]
    HUB <-->|"Şifreli ESP-NOW"| M3["Mini 3 • Montaj<br/>(C3 Mini + PCF8574)"]
    HUB <-->|"Şifreli ESP-NOW"| M4["Mini 4 • Koridor<br/>(C3 Mini + Radar)"]
    HUB <-->|"Şifreli ESP-NOW"| M5["Mini 5 • Gözcü<br/>(C3 Mini + İkaz)"]
```

### Ağ Güvenliği Ayrımı
- **Kullanıcı Erişimi (`/`, `/admin`, `/api/*`, `/ws/client`):** Yalnızca **Tailscale IP bloğu (`100.64.0.0/10`)** ve `localhost`.
- **Donanım Köprüsü (`/ws/hub`):** Yalnızca yerel ağdaki Ana Merkez ESP32'nin sabit IP'si + `HUB_AUTH_TOKEN` + `HMAC-SHA256`.

---

## 3. Karmaşıklığı Ortadan Kaldıran `/admin` Yönetim Tasarımı

Sistem **bugün temsili (simülasyon) modda, yarın canlı ESP32 ile birebir aynı ekranlardan** yönetilir. Karmaşık teknik detaylar kullanıcıya yansıtılmaz; `/admin` panelinde 3 sade adım bulunur:

### A) `/admin` → `ESP32 Modülleri` Sekmesi (Merkezi Donanım Ekranı)
1. **Ana Merkez Kartı (En Üstte):**
   - Bağlantı durumu (`Simülasyon Modu` veya `Canlı Bağlı`), yerel IP, Wi-Fi kanalı, RSSI, firmware sürümü ve **`Güncelle (OTA)`** butonu.
2. **Tek Büyük Eylem Butonu — `+ Yeni ESP32 Tara (60 sn)`:**
   - Tıklandığında 60 saniyelik güvenli eşleştirme penceresi açılır (simülasyon modunda sanal bir `ESP32-C3 Mini` keşfedilir; canlı modda enerji verilen gerçek kart görünür).
   - Keşfedilen kart listede **"Yeni Modül Bulundu (`AA:BB:CC:...` • ESP32-C3 Mini)"** olarak belirir.
   - Yönetici sadece açılır listeden **Oda seçer** (ör. `Montaj`) ve **`Odaya Bağla`** butonuna basar.
3. **Bağlı Modül Kartları (Her Oda İçin Bir Kart):**
   - Çevrimiçi/Çevrimdışı rozeti, sinyal gücü (`dBm`), bağlı kanal doluluğu (`6/8 kanal`), **`Senkron Durumu`** (`Güncel` / `Karta Gönder Bekliyor`), **`Karta Gönder`**, **`OTA Güncelle`** ve **`Yeniden Başlat`** aksiyonları.

### B) Oda Cihazlarında Sadeleştirilmiş "Donanım Bağlantısı" Bloğu
Mevcut oda/cihaz düzenleme ekranının altına sade ve hatasız bir blok eklenir:
- **Bağlı Modül:** Odanın ESP32'si otomatik seçili gelir.
- **Çıkış Kanalı:** Kartın modeline göre yalnızca **güvenli ve boşta olan pin/kanallar** listelenir. Başka bir cihazın kullandığı pin veya tehlikeli boot/USB pinleri **asla seçilemez** (çakışma koruması %100).
- **Duvar Anahtarı Girişi:** `Yok` / `Kalıcı Anahtar (Toggle)` / `Yaylı Buton (Momentary)` + boşta güvenli giriş pini.
- **Tek Tıkla `Test Et` Butonu:** Röleyi 2 saniye açıp kapatır (fiziksel kablolamayı anında doğrulamak için).
- **Gelişmiş Ayarlar (Varsayılan Olarak Kapalı Akordeon):**
  - `Active-Low / Active-High` röle mantığı
  - Elektrik kesintisi açılış durumu (`Kapalı` / `Açık` / `Son Durum`)
  - I2C genişletici adresi (`PCF8574` / `MCP23017`) veya `ADS1115` sensör kanalı
  - Sensör güvenlik eşikleri (`MQ-2` duman eşiği, `ACS712` akım limiti, acil refleks aksiyonu)

### C) Hata Önleyici 4 Altın Kural
1. **Pin Çakışma Kilidi:** Aynı ESP32 üzerinde aynı GPIO veya I2C kanalı iki cihaza atanamaz.
2. **Güvenli Pin Sözlüğü:** `ESP32-C3 Mini` ve `ESP32 WROOM-32D` için strapping/flash/USB pinleri listeden otomatik hariç tutulur.
3. **Değişiklik Takibi (`configVersion`):** `/admin`'de yapılan değişiklikler tek tek değil, **`Karta Gönder`** ile atomik paket olarak ESP32'ye gönderilir ve `CONFIG_ACK` gelmeden "Güncel" işareti yanmaz.
4. **Kart Değiştirme Kolaylığı:** Bir odadaki ESP32 arızalanırsa yeni kartı taratıp **"Eski Kartın Yerine Koy"** demek yeterlidir; odanın tüm pin, röle ve sensör haritası yeni karta tek tıkla aktarılır.

---

## 4. Önerilen Veri Modeli (Geriye Dönük Uyumlu)

Mevcut [admin-config.json](file:///c:/xampp/htdocs/tfr-iot/data/admin-config.json) yapısını bozmadan her odaya `node` güncellemesi ve her cihaza opsiyonel `hardware` bloğu eklenir:

```json
{
  "id": "montaj-tavan-led-1",
  "name": "Tavan Led 1. Bölge",
  "type": "switch",
  "hardware": {
    "driver": "pcf8574",
    "busAddress": "0x20",
    "channel": 0,
    "activeLow": true,
    "bootState": "off",
    "wallSwitch": {
      "enabled": true,
      "mode": "toggle",
      "driver": "pcf8574",
      "busAddress": "0x21",
      "channel": 0
    }
  }
}
```

Sensörler ve yerel refleksler oda seviyesindeki `node.sensorsConfig` altında tutulur:

```json
{
  "sensorsConfig": [
    {
      "id": "lazer-smoke-mq2",
      "kind": "mq2",
      "driver": "ads1115",
      "busAddress": "0x48",
      "channel": 0,
      "threshold": 650,
      "emergencyAction": {
        "forceFanMax": "lazer-pencere-fani",
        "cutRelay": null,
        "notifyServer": true
      }
    }
  ]
}
```

---

## 5. Kademeli Uygulama Yol Haritası (Basitten İleriye)

Her şeyi tek seferde karmaşıklaştırmak yerine 4 temiz fazda ilerlenir:

- [x] **Faz 4.1 — `/admin` ESP32 Yönetim & Simülasyon Arayüzü (Tamamlandı — Hem Temsili Hem Canlı UDP Keşif Hazır):**
  - `/admin` içinde **`ESP32 Modülleri`** sekmesi (Ana Merkez durumu, 60 sn tarama & keşif simülasyonu, odaya atama, kart değiştirme, senkron rozeti, OTA simülasyonu).
  - Cihaz düzenleme ekranında çakışma korumalı **"Donanım Bağlantısı"** ve **"Test Et"** akışı.
  - Oda bazlı sensör (`Sıcaklık/Nem`, `MQ-2`, `ACS712`) ve eşik tanımlama formu.
- [ ] **Faz 4.2 — İlk Gerçek Donanım Çekirdeği (MVP):**
  - PlatformIO projesi: `firmware/hub-main` (Captive Portal + `/ws/hub` + ESP-NOW Master) ve `firmware/mini-node` (Evrensel Mini: Röle + Duvar Anahtarı + DC PWM + Sıcaklık/Nem + NVS Config).
  - Tailscale IP erişim kısıtlamasının sunucuda aktif edilmesi.
- [ ] **Faz 4.3 — Sensör & Güvenlik Katmanı:**
  - `PCF8574` / `MCP23017` I2C genişletici, `ADS1115` 16-bit ADC, `MQ-2` duman refleksi, `ACS712` akım ölçümü ve Radar varlık sensörü entegrasyonu.
  - Uygulama katmanı ESP-NOW şifreleme/HMAC + paket sayacı sertleştirmesi.
- [ ] **Faz 4.4 — Stor Perde & Uzaktan OTA:**
  - Motorlu Stor Perde sürücüsü (yukarı/aşağı + süre kalibrasyonu ile %0–100 dimmer mantığı).
  - `/admin`'den tek tıkla SHA-256 doğrulamalı İsteğe Bağlı Wi-Fi OTA sistemi.
