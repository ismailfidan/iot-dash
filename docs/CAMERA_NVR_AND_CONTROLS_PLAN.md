# Güvenlik Kameraları — NVR Kayıt Arşivi & Gelişmiş ONVIF Kontrol Planı (Faz 5)

Bu doküman, `tfr-iot` paneline entegre edilen çift lensli Wi-Fi kameralar (`iCam365` / `TAS-Tech` `cloudCam` vb.) için yakın gelecekte eklenecek yerel kayıt (NVR), geri oynatma (playback) ve gelişmiş kamera/IoT otomasyon özelliklerinin yol haritasını tanımlar.

---

## 1. Kapsam ve Temel Karar (SD Kart Yerine Sunucu NVR)
- `iCam365` / `TAS-Tech` tabanlı kameralar SD kart kayıtlarını kapalı P2P/bulut formatında saklar; yerel ONVIF Profile G (SD kart okuma) desteği çoğu yazılımda kapalıdır.
- Bunun yerine 7/24 çalışan **`TekFikir-Server`** üzerinde `ffmpeg -c copy` (yeniden kodlamasız, ~%0 CPU yükü) ile **yerel döngüsel NVR kayıt arşivi** kurulması hedeflenir.
- Kamera sökülse veya SD kartı bozulsa dahi tüm kayıtlar sunucu diskinde güvenle saklanır ve doğrudan `tfr-iot` arayüzünden tarih/saat seçilerek izlenebilir.

---

## 2. Alt Fazlar

### Faz 5.1 — ONVIF Yetenek Keşfi & Temel Gelişmiş Kontroller
- [ ] **Salt-Okunur ONVIF Yetenek Taraması (`GetCapabilities`, `GetServices`, `GetProfiles`, `GetImagingSettings`):**
  - Kameranın açık servislerini otomatik tespit etme (ses akışı, çift yönlü ses `backchannel`, IR gece görüşü / beyaz spot LED, ONVIF hareket olayları, Profile G varsa SD kart erişimi, görüntü çevirme/parlaklık).
- [ ] **Anlık Fotoğraf (Snapshot):**
  - `/onvif/snapshot` veya akış üzerinden tek tıkla JPEG fotoğraf çekme, sunucuda arşivleme ve indirme.
- [ ] **Otomatik Saat Senkronizasyonu (`SetSystemDateAndTime`):**
  - İnterneti güvenlik için kesilen kameralarda saat kaymasını önlemek için `tfr-iot` sunucusundan periyodik ONVIF saat güncelleme.
- [ ] **PTZ Otomatik Devriye (Patrol) & Senaryo Bağlantısı:**
  - Belirlenen Preset noktaları arasında (örn. 30 sn arayla) otomatik tur.
  - Hızlı Senaryolar ile entegrasyon (örn. *Gece Modu* aktif edildiğinde PTZ kameranın otomatik giriş kapısına dönmesi).

### Faz 5.2 — Canlı Ses & Çift Yönlü Konuşma
- [ ] **Tek Yönlü Ortam Sesi Dinleme:** `go2rtc` MSE/WebRTC akışı üzerinden canlı kamera mikrofonunu panelden tek tıkla açma/kapatma.
- [ ] **Çift Yönlü Ses (Backchannel — Donanım Destekliyorsa):** Tablet/tarayıcı mikrofonundan kameranın hoparlörüne bas-konuş (Push-to-Talk).

### Faz 5.3 — Yerel Sunucu NVR Kayıt & Zaman Çizelgesi (Playback)
- [ ] **7/24 Döngüsel Kayıt Motoru (`ffmpeg -c copy`):**
  - Kamera ve lens bazlı 10'ar dakikalık MP4/MKV segmentler halinde kayıt.
  - `/admin → Kameralar` üzerinden kamera başına kayıt açık/kapalı, saklama süresi (örn. 3 / 7 / 15 gün) ve disk kota limiti (otomatik en eski kaydı silme).
- [ ] **Manuel Kayıt Başlat / Durdur:** Canlı önizleme modalından anlık klip kaydetme.
- [ ] **Geçmiş Kayıt İzleme Arayüzü (Timeline Playback):**
  - Kameralar sayfasında tarih + saat seçerek geçmiş kayıtları tarayıcıda doğrudan oynatma ve MP4 olarak indirme.

### Faz 5.4 — Hareket Algılama & IoT Otomasyon Köprüsü
- [ ] **Hareket Olayı Dinleyici:** ONVIF Event (`PullPointSubscription`) veya düşük CPU'lu sunucu tabanlı hareket tespiti.
- [ ] **Otomatik Bildirim & Fotoğraf:** Hareket anında panel bildirimi + anlık fotoğraf kaydı (opsiyonel Telegram/Webhook uyarısı).
- [ ] **Akıllı Alanlar Entegrasyonu:** Belirlenen saat aralığında (örn. 23:00–06:00) kamera hareket algıladığında ilgili alanın aydınlatmasını veya ikaz rölesini otomatik tetikleme.

### Faz 5.5 — Donanıma Bağlı Ekstra Kontroller (Yetenek Taramasına Göre)
- [ ] IR Gece Görüşü modu (Otomatik / Açık / Kapalı) ve Beyaz Spot LED (Projektör) kontrolü.
- [ ] Görüntü ayarları (Parlaklık, Kontrast, Doygunluk, Tavan Montajı Flip/Mirror).
- [ ] Uzaktan kamera yeniden başlatma (`SystemReboot`).
