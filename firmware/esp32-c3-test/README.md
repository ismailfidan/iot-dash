# ESP32-C3 Mini — Canlı Keşif & LED Test Yazılımı (Faz 4.1)

Bu mini test yazılımı, elindeki gerçek **ESP32-C3 Mini** kartını şu anda başka bir Ana Merkez ESP32 olmadan doğrudan yerel Wi-Fi üzerinden `tfr-iot` sunucusuna tanıtmanı sağlar.

## Neden Yüklemek Gerekiyor?
Fabrikadan sıfır çıkan bir ESP32-C3 Mini karta enerji verildiğinde Wi-Fi'a bağlanmaz ve sunucuya sinyal göndermez. Bu kodu bir kez yüklediğinde kart:
1. Yerel Wi-Fi ağına bağlanır.
2. `UDP 3005` üzerinden gerçek **MAC adresi**, **IP**, **RSSI (dBm)** ve **model (`ESP32 C3 MINI`)** bilgisini `tfr-iot` sunucusuna duyurur.
3. `/admin` → **ESP32 Modülleri** → **`+ Yeni ESP32 Tara (60 sn)`** dendiğinde anında listede görünür.
4. **`LED Yak (Bul)`** butonuna bastığında kart üzerindeki mavi LED (`GPIO 8`) 2 saniye yanar.
5. Bir odaya bağlayıp bir cihaza GPIO atadığında, Dashboard'dan o cihazı açıp kapattığında fiziksel GPIO pini anında tetiklenir.

## 3 Adımda Yükleme
1. `esp32-c3-test.ino` içindeki `WIFI_SSID` ve `WIFI_PASS` satırlarına yerel Wi-Fi adını ve şifreni yaz.
2. **Arduino IDE** (`ESP32C3 Dev Module`, *USB CDC On Boot: Enabled*) veya **PlatformIO** (`pio run -t upload`) ile karta yükle.
3. Windows Güvenlik Duvarı sorarsa Node.js için **Özel Ağ (Private Network)** iznini onayla (`UDP 3005`).
4. Tarayıcıda `/admin` → **ESP32 Modülleri** → **`+ Yeni ESP32 Tara (60 sn)`** butonuna bas ve kartın ekranda belirdiğini gör!
