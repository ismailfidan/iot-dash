/**
 * TEK FİKİR - IOT • ESP32-C3 Mini Canlı Keşif & Pin Test Yazılımı (Faz 4.1)
 *
 * Harici kütüphane GEREKTİRMEZ (yalnızca yerleşik WiFi.h ve WiFiUdp.h kullanır).
 * Hem Arduino IDE hem PlatformIO ile tek tıkla derlenir.
 *
 * Kurulum:
 * 1. Aşağıdaki WIFI_SSID ve WIFI_PASS alanlarına yerel Wi-Fi bilgilerini yaz.
 * 2. ESP32-C3 Mini karta yükle (USB CDC On Boot: Enabled).
 * 3. /admin -> ESP32 Modülleri -> "+ Yeni ESP32 Tara (60 sn)" butonuna bas!
 */

#include <Arduino.h>
#include <WiFi.h>
#include <WiFiUdp.h>

// --- YEREL WI-FI AYARLARI (Sadece burayı düzenle) ---
const char* WIFI_SSID = "WI-FI_ADINIZ";
const char* WIFI_PASS = "WI-FI_SIFRENIZ";

// --- SUNUCU KEŞİF PORTU (tfr-iot varsayılanı: UDP 3005) ---
const uint16_t TFR_UDP_PORT = 3005;
const char* TFR_MODEL = "ESP32 C3 MINI";
const char* TFR_FIRMWARE = "v1.0-c3-test";

// ESP32-C3 SuperMini dahili mavi LED pini (Active-Low: LOW = YANAR, HIGH = SÖNER)
const int ONBOARD_LED_PIN = 8;
const bool ONBOARD_LED_ACTIVE_LOW = true;

WiFiUDP udp;
IPAddress lastServerIp(0, 0, 0, 0);
unsigned long lastHelloMs = 0;

// Devam eden pin/LED testi takibi (non-blocking)
bool testActive = false;
int testPinNum = ONBOARD_LED_PIN;
bool testActiveLow = ONBOARD_LED_ACTIVE_LOW;
unsigned long testEndsAtMs = 0;

void writePinState(int pin, bool on, bool activeLow) {
  pinMode(pin, OUTPUT);
  digitalWrite(pin, (on ^ activeLow) ? HIGH : LOW);
}

int parseJsonInt(const String& json, const char* key, int fallback) {
  String token = String("\"") + key + "\":";
  int idx = json.indexOf(token);
  if (idx < 0) return fallback;
  int start = idx + token.length();
  while (start < (int)json.length() && (json[start] == ' ' || json[start] == '"')) start++;
  if (start >= (int)json.length()) return fallback;
  if (json.substring(start, start + 4) == "null") return fallback;
  return json.substring(start).toInt();
}

bool parseJsonBool(const String& json, const char* key, bool fallback) {
  String token = String("\"") + key + "\":";
  int idx = json.indexOf(token);
  if (idx < 0) return fallback;
  int start = idx + token.length();
  while (start < (int)json.length() && json[start] == ' ') start++;
  if (json.startsWith("true", start)) return true;
  if (json.startsWith("false", start)) return false;
  return fallback;
}

void sendUdpTo(IPAddress targetIp, const String& payload) {
  if (WiFi.status() != WL_CONNECTED) return;
  udp.beginPacket(targetIp, TFR_UDP_PORT);
  udp.print(payload);
  udp.endPacket();
}

void sendHello(IPAddress targetIp) {
  String mac = WiFi.macAddress();
  mac.toUpperCase();
  String payload = "{";
  payload += "\"type\":\"tfr:hello\",";
  payload += "\"mac\":\"" + mac + "\",";
  payload += "\"model\":\"" + String(TFR_MODEL) + "\",";
  payload += "\"firmware\":\"" + String(TFR_FIRMWARE) + "\",";
  payload += "\"rssi\":" + String(WiFi.RSSI()) + ",";
  payload += "\"freeHeap\":" + String(ESP.getFreeHeap()) + ",";
  payload += "\"uptimeSec\":" + String(millis() / 1000) + ",";
  payload += "\"ledPin\":" + String(ONBOARD_LED_PIN);
  payload += "}";
  sendUdpTo(targetIp, payload);
}

void broadcastHello() {
  IPAddress bcast = WiFi.broadcastIP();
  sendHello(bcast);
  if (lastServerIp != IPAddress(0, 0, 0, 0)) {
    sendHello(lastServerIp);
  }
}

void handleIncomingPacket(const String& msg, IPAddress remoteIp) {
  if (msg.indexOf("\"tfr:discover\"") >= 0) {
    lastServerIp = remoteIp;
    Serial.printf("[TFR] Sunucu taraması yakalandı (%s) -> Yanıt gönderiliyor\n", remoteIp.toString().c_str());
    sendHello(remoteIp);
    return;
  }

  if (msg.indexOf("\"tfr:hello_ack\"") >= 0) {
    lastServerIp = remoteIp;
    return;
  }

  if (msg.indexOf("\"tfr:assigned\"") >= 0) {
    lastServerIp = remoteIp;
    Serial.println("[TFR] Bu kart bir odaya bağlandı! Kısa onay flaşı yapılıyor.");
    for (int i = 0; i < 3; i++) {
      writePinState(ONBOARD_LED_PIN, true, ONBOARD_LED_ACTIVE_LOW);
      delay(120);
      writePinState(ONBOARD_LED_PIN, false, ONBOARD_LED_ACTIVE_LOW);
      delay(120);
    }
    return;
  }

  if (msg.indexOf("\"tfr:config\"") >= 0) {
    lastServerIp = remoteIp;
    Serial.println("[TFR] Sunucudan yapılandırma alındı -> ACK gönderiliyor");
    String mac = WiFi.macAddress();
    mac.toUpperCase();
    sendUdpTo(remoteIp, "{\"type\":\"tfr:config_ack\",\"mac\":\"" + mac + "\"}");
    return;
  }

  if (msg.indexOf("\"tfr:test\"") >= 0) {
    lastServerIp = remoteIp;
    int pin = parseJsonInt(msg, "gpio", ONBOARD_LED_PIN);
    int durationMs = parseJsonInt(msg, "durationMs", 2000);
    bool activeLow = parseJsonBool(msg, "activeLow", pin == ONBOARD_LED_PIN ? ONBOARD_LED_ACTIVE_LOW : true);
    if (durationMs < 300) durationMs = 300;
    if (durationMs > 5000) durationMs = 5000;

    Serial.printf("[TFR] Pin testi: GPIO %d (%d ms, activeLow=%d)\n", pin, durationMs, activeLow ? 1 : 0);
    testPinNum = pin;
    testActiveLow = activeLow;
    testActive = true;
    testEndsAtMs = millis() + (unsigned long)durationMs;
    writePinState(testPinNum, true, testActiveLow);

    String mac = WiFi.macAddress();
    mac.toUpperCase();
    sendUdpTo(remoteIp, "{\"type\":\"tfr:test_ack\",\"mac\":\"" + mac + "\",\"gpio\":" + String(pin) + "}");
    return;
  }

  if (msg.indexOf("\"tfr:set\"") >= 0) {
    lastServerIp = remoteIp;
    int pin = parseJsonInt(msg, "gpio", -1);
    if (pin >= 0) {
      bool on = parseJsonBool(msg, "on", false);
      bool activeLow = parseJsonBool(msg, "activeLow", true);
      Serial.printf("[TFR] Canlı çıkış komutu: GPIO %d -> %s\n", pin, on ? "ACIK" : "KAPALI");
      writePinState(pin, on, activeLow);
    }
  }
}

void setup() {
  Serial.begin(115200);
  delay(400);

  writePinState(ONBOARD_LED_PIN, false, ONBOARD_LED_ACTIVE_LOW);

  Serial.println("\n[TFR-IOT] ESP32-C3 Mini Keşif & Test Modülü başlatılıyor...");
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  Serial.print("[Wi-Fi] Bağlanıyor");
  while (WiFi.status() != WL_CONNECTED) {
    delay(350);
    Serial.print(".");
  }
  Serial.println("\n[Wi-Fi] Bağlandı!");
  Serial.print("  IP  : ");
  Serial.println(WiFi.localIP());
  Serial.print("  MAC : ");
  Serial.println(WiFi.macAddress());

  udp.begin(TFR_UDP_PORT);
  broadcastHello();
  lastHelloMs = millis();
}

void loop() {
  // Test süresi dolduysa çıkışı kapat
  if (testActive && millis() >= testEndsAtMs) {
    writePinState(testPinNum, false, testActiveLow);
    testActive = false;
  }

  // Gelen UDP paketlerini dinle
  int packetSize = udp.parsePacket();
  if (packetSize > 0) {
    char buf[1024];
    int len = udp.read(buf, sizeof(buf) - 1);
    if (len > 0) {
      buf[len] = '\0';
      handleIncomingPacket(String(buf), udp.remoteIP());
    }
  }

  // Her 5 saniyede bir kendini sunucuya duyur
  if (millis() - lastHelloMs >= 5000) {
    lastHelloMs = millis();
    broadcastHello();
  }
}
