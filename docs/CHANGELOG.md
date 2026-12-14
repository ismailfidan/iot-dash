# Değişiklik Günlüğü (CHANGELOG)

Projede yapılan tüm değişiklikler geriye dönük takip ve hata kurtarma amacıyla burada kayıt altına alınır.

---

## [2026-12-14 11:48] — Tablet Önbellek (Cache) Sıkışma Düzeltmesi & 30 Günlük Dashboard Oturumu
- **Özet:**
  1. **Network-First HTML/JS/CSS (`public/sw.js` `v134` & `server.js`):** Service Worker artık `.html`, `.js` ve `.css` dosyalarını Stale-While-Revalidate yerine **Network-First (`cache: 'no-cache'`)** ile sunar (yalnızca ağ yoksa önbelleğe düşer); `server.js` statik servisi de bu uzantılara `Cache-Control: no-cache` başlığı ekler. Böylece tablette gizli sekmeyi kapatıp açmadan her yenilemede güncel sürüm yüklenir.
  2. **Otomatik SW Yenileme & `no-store` Oturum Kontrolü (`public/js/app.js`):** `/api/auth/me` isteğine `cache: 'no-store'` eklendi; yeni Service Worker aktif olduğunda (`controllerchange`) sayfa tek seferlik temiz yenilenir.
  3. **30 Günlük Dashboard Oturumu (`src/security/auth.js` & `server.js`):** Duvar/masa tabletlerinin 12 saatte bir çıkış yapmaması için dashboard oturum süresi **30 gün** yapıldı (`/admin` paneli güvenlik gereği 12 saat kalmaya devam eder).
- **Etkilenen Dosyalar:**
  - `public/sw.js` (`tekfikir-iot-v134`)
  - `public/js/app.js`
  - `server.js`
  - `src/security/auth.js`
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-12-14 11:44] — Stream Deck v1.7: Klavye Kısayolları (Hotkey + Metin), Yüklü Web Uygulamaları (PWA) Keşfi & Genişletilmiş PC Cihaz Kontrolleri
- **Özet:**
  1. **Klavye Kısayolu (`hotkey`) & Metin Yazdırma:** `TfrWin32V5` sınıfına `SendHotkey` ve `SendInput` tabanlı `SendTextUnicode` eklendi. `/admin → Stream Deck → Tuş Formu` içinde etkileşimli **Tuş Kaydet** kaydedicisi, popüler kısayol şablonları (`Ctrl+C`, `Ctrl+V`, `Alt+Tab`, `Win+D`, `Win+Shift+S`, `F5`, `Ctrl+Shift+M` vb.) ve Unicode **Metin Yazdır** modu eklendi.
  2. **Chrome / Edge / Firefox Yüklü Web Uygulamaları (PWA) Otomatik Keşfi:** `Get-StartMenuApps` artık `Chrome Uygulamaları` / `Chrome Apps` / `Edge Apps` / `Firefox Web Uygulamaları` klasörlerindeki ve `chrome_proxy.exe --app-id=...` kısayollarındaki PWA'ları `Web Uygulaması (PWA)` kategorisiyle tanır. Admin program seçicisine `Tümü / Web Uygulamaları (PWA) / Uygulamalar` filtre sekmeleri ve `PWA` rozeti eklendi; seçilen PWA'lar mevcut akıllı öne getir/küçült + canlı yeşil açık göstergesiyle çalışır.
  3. **Genişletilmiş PC Cihaz / Sistem Kontrolleri (`system_control`) & Onay Penceresi:** `Ekranı Kilitle`, `Monitörü Kapat (Karart)`, `Uyku Modu`, `Ekran Görüntüsü (Win+Shift+S)`, `Masaüstünü Göster (Win+D)`, `Oturumu Kapat`, `Bilgisayarı Yeniden Başlat` ve `Bilgisayarı Kapat` eklendi. Riskli güç aksiyonlarında (`shutdown`, `restart`, `sign_out`) tablette 1-dokunuşluk onay penceresi (`#deck-confirm-overlay`) açılır.
- **Etkilenen Dosyalar:**
  - `agent/tfr-deck-agent.ps1` (v1.6 → v1.7)
  - `src/state/stateManager.js`
  - `public/js/admin.js`
  - `public/css/admin.css`
  - `public/js/deckView.js`
  - `public/css/components.css`
  - `public/sw.js` (`tekfikir-iot-v133`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir ve yerel ajan eski sürümle yeniden başlatılabilir.

---

## [2026-12-14 11:25] — Stream Deck Web Siteleri İçin Akıllı Web Uygulaması Modu (`Chrome --app` + Canlı Durum + Toggle)
- **Özet:**
  1. **Chrome `--app` Pencere Modu (`agent/tfr-deck-agent.ps1` v1.6):** `open_url` tuşları (`YT Music`, `YouTube`, `Facebook` vb.) artık tekrar tekrar yeni sekme açmak yerine Chrome/Edge/Brave `--app=<URL>` penceresiyle (mevcut oturum/giriş bilgileri korunarak) tekil web uygulaması olarak açılır.
  2. **Akıllı Öne Getir / Simgeye Küçült & `EnumWindows` Takibi:** `TfrWin32V4` sınıfına eklenen `EnumWindows` tarayıcı pencere tarayıcısı sayesinde hem `--app` pencereleri hem de kullanıcının normal tarayıcıda açtığı aktif sekmeler algılanır; site arkadaysa/simge durumundaysa öne getirilir (`windowStyle` ayarını koruyarak), zaten öndeyse müzik kesilmeden simge durumuna küçültülür.
  3. **Canlı Açık/Aktif Gösterge & Admin `windowStyle`:** `src/services/deckAgentManager.js` (`sendWatchKeys`) artık `open_url` tuşlarını da ajana bildirir; açık web siteleri Deck butonlarında canlı yeşil nokta/çerçeve ile görünür. `/admin → Stream Deck → Tuş Formu` içinde `Web Sitesi Aç` için de `Pencere Açılış Stili` (`Normal` / `Tam Ekran` / `Simge Durumu`) seçimi açıldı.
- **Etkilenen Dosyalar:**
  - `agent/tfr-deck-agent.ps1` (v1.5 → v1.6)
  - `src/services/deckAgentManager.js`
  - `public/js/admin.js`
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir ve yerel ajan eski sürümle yeniden başlatılabilir.

---

## [2026-12-13 19:06] — Stream Deck Varsayılan Başlangıç Bilgisayarı (Yıldız Seçimi)
- **Özet:** `/admin → Stream Deck` PC kartlarında `Düzenle` butonunun soluna boş/dolu yıldız (`star` / `starFilled`) butonu eklendi. Yıldızlanan bilgisayar `settings.deckGrid.defaultPcId` olarak kaydedilir ve tüm cihazlarda ilk açılışta (veya varsayılan değiştirildiğinde) Stream Deck doğrudan o bilgisayar ile açılır.
- **Etkilenen Dosyalar:**
  - `public/js/icons.js` (`star`, `starFilled`)
  - `src/state/stateManager.js` (`settings.deckGrid.defaultPcId`)
  - `public/js/admin.js`
  - `public/css/admin.css`
  - `public/js/deckView.js`
  - `public/sw.js` (`tekfikir-iot-v132`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e döndürülebilir.

---

## [2026-12-13 19:03] — `/admin → Stream Deck` Kompakt 3 Sekmeli Düzen & 2 Sütunlu Tuş Izgarası
- **Özet:** Uzun dikey kaydırma oluşturan `/admin → Stream Deck` sayfası 3 temiz sekmeye (`Tuşlar`, `Görünüm & Izgara`, `PC Ajanı & Bağlantı`) ayrıldı; tuş listesi arama kutusu, açılır-kapanır Hızlı Kontrol Paleti ve **2 sütunlu kompakt kart ızgarasına** (`.deck-keys-compact-grid`) geçirildi; `Görünüm & Izgara` sekmesindeki 4 şablon butonunun `.deck-preset-chip` çakışması yüzünden alt alta dizilme hatası `.deck-view-preset-btn` ile düzeltildi.
- **Etkilenen Dosyalar:**
  - `public/js/admin.js`
  - `public/css/admin.css`
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e döndürülebilir.

---

## [2026-12-13 18:54] — Üst Header Çubuğu Gizle/Göster Orta Ok Kulakçığı & Yatay Tablet Topbar Çakışma Düzeltmesi
- **Özet:**
  1. **Header Gizle / Göster Butonu (`#topbar-collapse-btn`):** Tüm dashboard sayfalarında (`Alanlar`, `Kameralar`, `Sunucu`, `Deck`) üst çubuğun tam alt-ortasında yukarı ok (`chevronUp`) kulakçığı eklendi. Tıklandığında üst bar gizlenir, kulakçık ekranın en üst-ortasında aşağı ok (`chevronDown`) olarak kalır ve tüm içerik alanı/Deck gridi tam yüksekliğe genişler; tercih cihaz bazlı `localStorage` (`tfr_topbar_collapsed_v1`) içinde saklanır.
  2. **Yatay Tablet Topbar Düzeni (`860px–1120px`):** Deck sayfasında 6 sağ aksiyon butonu varken orta modül hapları ile Wi-Fi butonunun çakışması giderildi.
- **Etkilenen Dosyalar:**
  - `public/index.html`
  - `public/js/icons.js` (`chevronUp`)
  - `public/js/app.js`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v131`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e döndürülebilir.

---

## [2026-12-13 17:23] — Stream Deck "Sadece İkon" Modunda Dış Çerçeve Alt Mesafesi Sıfırlandı (`0px`)
- **Özet:** `.deck-grid[data-deck-view='icon-only'] .deck-key` kuralı `padding: 0` olarak sıfırlandı.
- **Etkilenen Dosyalar:**
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v130`)
- **Geri Alma (Rollback):** İstenirse tekrar `padding-bottom` değeri verilebilir.

---

## [2026-12-13 17:10] — Stream Deck & Kamera WebSocket Anlık Senkronizasyon Düzeltmesi (`syncSnapshotDiff`)
- **Özet:** `public/js/state.js` içindeki `syncSnapshotDiff()` fonksiyonunun gelen WebSocket `state:snapshot` mesajlarında yalnızca `spaces`/`scenes`/`widgets` değişimini kontrol edip `deckPcs`, `settings.deckGrid` ve `cameras` güncellemelerini atlaması giderildi. Artık Stream Deck açık/kapalı uygulama durumu, PC bağlantısı, grid ayarları ve kamera değişiklikleri sayfa yenilemeden anlık `deck:updated` / `cameras:updated` olaylarıyla DOM'a sıfır yenilemeyle yansıtılır; ajan durum tarama aralığı `1500ms → 1000ms` yapıldı.
- **Etkilenen Dosyalar:**
  - `public/js/state.js`
  - `public/js/app.js`
  - `agent/tfr-deck-agent.ps1`
  - `public/sw.js` (`tekfikir-iot-v127`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e döndürülebilir.

---

## [2026-12-13 17:08] — Stream Deck Canlı Uygulama Açık/Aktif Durum Takibi (Ajan v1.5 + Gerçek Zamanlı Yeşil Gösterge)
- **Özet:**
  1. **Windows PC Ajanı v1.5 (`agent/tfr-deck-agent.ps1`):** Sunucudan gelen `watch_keys` listesini (`launch_app` tuşları) düşük maliyetli tekil `Get-Process` + `TfrWin32V3.IsRealAppWindow` + `GetForegroundPid` kontrolüyle 1.5 sn'de bir (ve uygulama çalıştırdıktan 350ms sonra) tarar; yalnızca değişiklik olduğunda `keys_status` (`openKeys`, `focusedKeyId`) gönderir (`DWMWA_CLOAKED` sayesinde kapalı/askıda UWP hayaletleri elenir).
  2. **Sunucu Senkronizasyonu (`src/services/deckAgentManager.js`, `src/state/stateManager.js`):** Ajan bağlandığında ve admin tuşları değiştiğinde `watch_keys` gönderilir; `keys_status` değişiklikleri WebSocket üzerinden tüm istemcilere `key.running` ve `key.focused` alanlarıyla yayınlanır.
  3. **Sıfır Yenilemeli Dashboard Göstergesi (`public/js/deckView.js`, `public/css/carousel.css`):** Sadece uygulama açık/kapalı durumu değiştiğinde DOM yeniden kurulmadan yalnızca `.is-app-open` / `.is-app-focused` sınıfları güncellenir; PC'de açık olan uygulamalar sol üstte yeşil nokta + yeşil kenarlık, önde/aktif pencere ise parlak yeşil halka + belirgin kenarlıkla gösterilir (Android 5.0+ uyumlu).
- **Etkilenen Dosyalar:**
  - `agent/tfr-deck-agent.ps1` (v1.5)
  - `src/services/deckAgentManager.js`
  - `src/state/stateManager.js`
  - `public/js/deckView.js`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v126`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e döndürülebilir.

---

## [2026-12-13 16:01] — Windows PC Ajanı v1.4.1: Hesap Makinesi (UWP `DWMWA_CLOAKED`) Açılmama Hatası Düzeltmesi
- **Özet:** Windows 10/11'de kapatılmış/askıda UWP uygulamalarının (`Hesap Makinesi` — `CalculatorApp` / `ApplicationFrameHost`) arka planda `IsWindowVisible=true` ancak `DWMWA_CLOAKED=2` (`DWM_CLOAKED_SHELL`) olarak hayalet pencere bırakması nedeniyle ajanın kapalı Hesap Makinesi'ni açık sanıp başlatmaması sorunu giderildi. `TfrWin32V3.IsRealAppWindow()` içine `dwmapi.dll` `DwmGetWindowAttribute(..., DWMWA_CLOAKED=14)` kontrolü eklendi ve `calc.exe` eşleştirmesi yalnızca aktif/gerçek `ApplicationFrameHost` penceresini hedefleyecek şekilde düzeltildi.
- **Etkilenen Dosyalar:**
  - `agent/tfr-deck-agent.ps1` (v1.4.1)
- **Geri Alma (Rollback):** `agent/tfr-deck-agent.ps1` önceki sürüme döndürülebilir.

---

## [2026-12-13 15:32] — Android 5.0 Deck Tek Tıklamada Çoklu Yanıp Sönme Düzeltmesi
- **Özet:** Android 5.0 dokunmatik ekranında `touchstart`/`pointerdown` (`.is-pressed`), sentetik `:active` ve `click` (`.is-fired`) olaylarının peş peşe tetiklenerek tek tıklamayı 2–3 kez yanıp sönüyor gibi göstermesi giderildi; basış vurgusu yalnızca tekil zamanlayıcılı `pulseKeyFired` (`.is-fired`, `170ms`) üzerinden çalışacak şekilde sadeleştirildi.
- **Etkilenen Dosyalar:**
  - `public/css/carousel.css`
  - `public/js/deckView.js`
  - `public/sw.js` (`tekfikir-iot-v125`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e döndürülebilir.

---

## [2026-12-13 15:30] — Stream Deck Kesin 1:1 Kare İkon Kutusu & Kutusuz "Sadece İkon" Görünümü
- **Özet:**
  1. **Kesin 1:1 Kare İkon Kutucuğu (Android 5.0+ Uyumlu):** `deckView.js` içindeki `applyGridLayout()` fonksiyonu aktif hücrenin gerçek genişlik/yüksekliğini ölçüp tek bir `--deck-icon-size` piksel değeri atar; `carousel.css` üzerinde `.deck-key-icon` daima birebir 1:1 kare boyutunda ve üst/alt eşit boşlukla ortalanır (sol/sağ boşluklar grid oranına göre doğal yerleşir).
  2. **Kutusuz "Sadece İkon" Modu:** `/admin → Stream Deck` üzerinden **Sadece İkon** (`data-deck-view="icon-only"`) seçildiğinde iç ikon kutucuğu (`border`/`background`) tamamen kaldırılır; buton içinde yalnızca ikon/logo yer alır. Başlıklı veya alt yazılı modlarda ikon 1:1 kare kutucuk içinde gösterilmeye devam eder.
- **Etkilenen Dosyalar:**
  - `public/js/deckView.js`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v124`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e döndürülebilir.

---

## [2026-12-13 15:24] — Android 5.0+ Tam CSS Uyumluluğu (`color-mix` Temizliği), Dimmer/Fan Slider Düzeltmesi & Anlık Deck Basış Tepkisi
- **Özet:**
  1. **Android 5.0 WebView / Eski Chrome `color-mix()` IACVT Hatasının Tamamen Giderilmesi:** Eski tarayıcılarda `color-mix(in srgb, var(...) ...)` kurallarının `transparent` arka plan ve parlak beyaz (`currentColor`) kenarlığa düşmesine yol açan 76 kuralın tamamı `tokens.css`, `base.css`, `components.css` ve `carousel.css` içinden temizlendi; yerine Android 5.0+ ile %100 uyumlu `--*-rgb` üçlüleri ve standart `rgba(...)` renkleri geçirildi (`index.html`, `components.js`, `camerasView.js`, `serverStatusView.js`, `deckView.js`).
  2. **Alanlar Dimmer / Fan / Slider Dolgu ve Kenarlık Revizyonu:** `.card-surface-fill` (sıcak amber / teal / oda rengi dolgu), `.touch-slider-fill`, `.device-card.is-on` kenarlıkları ve aktif üst modül sekme kenarlığı Android 5.0 tablette masaüstüyle birebir aynı görünecek şekilde düzeltildi.
  3. **Stream Deck Doğru Kenarlık & Anlık Dokunmatik Basış Tepkisi:** `.deck-key` arka planı ve vurgu kenarlığı Android 5.0'da da doğru görünür; `pointerdown` + `touchstart` üzerinden `.is-pressed` ve `180ms` `.is-fired` sınıflarıyla basıldığında net accent dolgusu, parlak kenarlık ve hafif `scale(0.95)` geri bildirimi eklendi; `100vh` fallback ve `max-width/max-height: 74%` ikon koruması eklendi.
- **Etkilenen Dosyalar:**
  - `public/css/tokens.css`
  - `public/css/base.css`
  - `public/css/components.css`
  - `public/css/carousel.css`
  - `public/index.html`
  - `public/js/components.js`
  - `public/js/camerasView.js`
  - `public/js/serverStatusView.js`
  - `public/js/deckView.js`
  - `public/sw.js` (`tekfikir-iot-v123`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e (`git checkout 1b8bd5e -- ...`) döndürülebilir.

---

## [2026-12-13 14:52] — Stream Deck Özel İkon Panodan Yapıştırma (Ctrl+V / Sürükle-Bırak) & Eşit Üst/Alt İkon Boşluğu
- **Özet:**
  1. **Panodan Doğrudan Görsel Yapıştırma (`public/js/admin.js`, `public/css/admin.css`):** Harici link indirme/hotlink yükü olmadan tarayıcıda herhangi bir görsele sağ tıklayıp **Resmi kopyala** (veya dosya kopyala / ekran görüntüsü) dedikten sonra `/admin` tuş formunda doğrudan **`Ctrl+V`**, **"Panodan Yapıştır"** butonu veya sürükle-bırak ile görsel alınır; istemcide `256×256` PNG/JPG olarak optimize edilip sunucuya (`/api/admin/deck/upload-icon`) kaydedilir.
  2. **Eşit Üst/Alt İkon Boşluğu (`public/css/carousel.css`):** `.deck-grid[data-deck-view='icon-only']` kuralı cascade sırasının en altına taşınıp `padding: 0; gap: 0; display: flex; align-items: center; justify-content: center;` ve `.deck-key-icon { margin: 0 }` ile tüm kenar boşlukları birebir eşitlendi.
- **Etkilenen Dosyalar:**
  - `public/js/admin.js`
  - `public/css/admin.css`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v122`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e döndürülebilir.

---

## [2026-12-13 14:43] — Stream Deck Sıralama Aktif Tik (`✓`) İkonu & Dengeli İkon Kutusu Büyütme
- **Özet:**
  1. Stream Deck sıralama modu aktif olduğunda header'daki `#topbar-deck-reorder-btn` ikonu `sortArrows` (⇅) yerine `check` (`✓`) tik işaretine geçer; kapatıldığında tekrar `sortArrows` olur.
  2. `.deck-key-icon` kutucukları (`clamp(52px, min(54cqw, 48cqh), 110px)`) ve içindeki SVG (`58%`) / özel görseller (`70%`) dengeli oranda büyütüldü (ultra ve sadece-ikon modları dahil).
- **Etkilenen Dosyalar:**
  - `public/js/app.js`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v121`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e döndürülebilir.

---

## [2026-12-13 14:40] — Stream Deck Üst Araç Çubuğu Kaldırıldı, Header Sırala (⇅) + PC Seçici Entegrasyonu & Eşit İkon Kutusu Boyutu
- **Özet:**
  1. **Eşit İkon Kutusu Boyutu:** `.deck-key-icon` ve `.deck-key-icon.has-custom-img` `display: flex; box-sizing: border-box; aspect-ratio: 1 / 1; flex: 0 0 auto; overflow: hidden;` ile sabitlenerek özel görselli ikon kutucuklarının standart SVG ikon kutucuklarıyla birebir aynı piksel boyutunda kalması garanti edildi.
  2. **Deck Alt Araç Çubuğu Kaldırıldı:** Stream Deck tuşlarının üstündeki kategori filtresi, sırala ve PC seçici satırı (`.deck-toolbar`) kaldırılarak ekran tamamen tuşlara ayrıldı.
  3. **Header Sağ İkonları (Deck Sayfası):**
     - Dişli (`⚙️`) simgesi Deck sayfasındayken Alanlar grid ayarları yerine **Stream Deck Bilgisayar Seçimi** modalını açar (Alanlar mavi nokta rozeti Deck'te gizlenir).
     - Dişli simgesinin hemen soluna yalnızca Deck sayfasında görünen, yan yana yukarı-aşağı ok (`sortArrows`) ikonlu **Sırala** (`#topbar-deck-reorder-btn`) butonu eklendi.
- **Etkilenen Dosyalar:**
  - `public/index.html`
  - `public/js/icons.js`
  - `public/js/app.js`
  - `public/js/deckView.js`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v120`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e (`git checkout 1b8bd5e -- ...`) döndürülebilir.

---

## [2026-12-13 14:30] — Windows PC Ajanı v1.4: CorelDRAW / Direct2D Siyah Ekran & Uygulama Açılış Hataları Düzeltmesi
- **Özet:** Stream Deck üzerinden uygulama açma/öne getirme sırasında CorelDRAW vb. ağır uygulamalarda oluşan siyah ekran, donma ve açılmama hatalarının tüm kök nedenleri giderildi:
  1. **Doğru `WorkingDirectory` + `UseShellExecute` Başlatma:** `Start-Process` yerine `[System.Diagnostics.ProcessStartInfo]` (`UseShellExecute = $true`) kullanılarak `.exe` için kendi klasörü, `.lnk` için kısayolun `WorkingDirectory` yolu atanır; ilk açılışta `Maximized` zorlaması (splash screen / Direct2D-WebView bozulması) kaldırılarak Windows Gezgini çift tıklamasıyla birebir aynı güvenli başlatma sağlandı.
  2. **Siyah Ekran Önleyici `TfrWin32V2.ForceForeground`:** Simge durumundan önce `SW_RESTORE` (`45ms`) ardından `windowStyle === 'maximized'` ise `SW_MAXIMIZE` uygulanır; `AttachThreadInput` yalnızca `SetForegroundWindow` anında kısa süreli tutulup derhal ayrılır; CorelDRAW menü çubuğunu kilitleyen `ALT` (`0x12`) tuş enjeksiyonu ve agresif `HWND_TOPMOST` çakışması kaldırıldı; Direct2D/WebView alt pencereleri için bloklamayan `RedrawWindow` eklendi; `$winStyle` ayarına artık birebir uyulur.
  3. **MSI Kısayol, Çift Tıklama & Açılış Koruması:** `Get-StartMenuApps` artık `\Windows\Installer\` MSI stub'larını ve özel `WorkingDirectory`/argümanlı `.lnk` dosyalarını bozmaz. Açılış halindeki (splash screen / ilk 18 sn) uygulama için ikinci kopya başlatılmaz; hem ajanda (`2.5 sn`) hem `deckView.js` içinde çift tıklama kilidi eklendi.
  4. **Modern Windows (UWP) & Yükseltilmiş Uygulama Desteği:** `calc.exe` (`CalculatorApp` / `ApplicationFrameHost`), `notepad.exe`, `taskmgr.exe` (UIPI uyarı tespiti) iyileştirildi ve `%APPDATA%\TEKFIKIR-IOT\agent-*.log` hata günlüğü eklendi.
- **Etkilenen Dosyalar:**
  - `agent/tfr-deck-agent.ps1` (v1.4)
  - `public/js/deckView.js`
  - `public/sw.js` (`tekfikir-iot-v119`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e (`git checkout 1b8bd5e -- agent/tfr-deck-agent.ps1 public/js/deckView.js public/sw.js`) döndürülebilir.

---

## [2026-12-13 14:25] — `/admin` Stream Deck Dizilim, Kaydırma (Scroll) ve Tuş Öğesi Görünüm Kontrolleri
- **Özet:**
  1. **Genişletilmiş `settings.deckGrid` Modeli (`src/state/stateManager.js`):** Mevcut yatay/dikey sütun sayılarına (`1..10`) ek olarak `layoutMode` (`'grid'` çok satırlı ızgara | `'row'` tek satır yan yana), `scrollEnabled` (`true/false`), `showIcon`, `showTitle`, `showSub`, `showBadge` ve `showAddSlot` alanları eklendi; ikon ve başlığın aynı anda kapanmasını önleyen güvenlik kuralı eklendi.
  2. **Yalnızca `/admin` Üzerinden Kontrol (`public/js/admin.js`, `public/css/admin.css`):** `/admin → Stream Deck` kartına 1–10 sütun seçici, `Izgara (Grid)` / `Tek Satır (Yan Yana)` dizilim seçici, `Kaydırmayı (Scroll) Aktif Et` onay kutusu, hızlı şablon butonları (`Sadece İkon`, `İkon + Başlık`, `Tam Görünüm`, `Sadece Başlık`) ve 5 adet görünüm checkbox'ı eklendi (`PUT /api/admin/deck/grid` ile canlı WebSocket yayını).
  3. **Salt Okunur Dashboard Uygulaması (`public/js/deckView.js`, `public/css/carousel.css`):** Stream Deck ekranı tüm bu ayarları yalnızca sunucu state'inden okuyarak uygular; `Sadece İkon` modunda büyük ortalanmış ikonlar, `Tek Satır + Scroll` modunda carousel kaydırmasını bozmayan (`data-no-swipe`) yatay şerit kaydırma ve `Izgara + Scroll` modunda dikey kaydırma desteklenir.
- **Etkilenen Dosyalar:**
  - `src/state/stateManager.js`
  - `public/js/admin.js`
  - `public/css/admin.css`
  - `public/js/deckView.js`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v118`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e (`git checkout 1b8bd5e -- ...`) döndürülebilir.

---

## [2026-12-13 14:18] — 0ms Anlık Hover Tepkisi & Eski Cihaz / Düşük GPU Performans Optimizasyonu
- **Özet:**
  1. **Hover Gecikmesinin Kaldırılması (`0ms`):** Stream Deck tuşları (`.deck-key`, `.deck-key-icon`), toolbar butonları (`.deck-cat-btn`, `.deck-reorder-toggle-btn`, `.deck-pc-trigger-btn`), PC seçim modalı (`.deck-pc-modal-item`, `.deck-pc-modal-close`), üst modül sekmeleri (`.carousel-nav-pill`), kamera/sunucu kartları ve senaryo/toplu kontrol butonlarındaki hover `transition` animasyonları tamamen kaldırıldı.
  2. **Eski Cihaz GPU Yükü Azaltma:** `.deck-key`, `.camera-card` ve `.server-kpi-card` üzerindeki `backdrop-filter: blur(12px)` ve çok katmanlı gradient boyamaları kaldırılarak tek katmanlı hafif yarı saydam koyu yüzeylere geçildi.
  3. **Eski Tarayıcı / WebView Uyumluluğu:** `color-mix()` ve `cqw`/`cqh` container query birimleri öncesine standart `rgba` ve `px`/`rem` yedek (fallback) değerler eklendi; `deckView.js` içinde `.is-fired` geri bildirim süresi `200ms → 120ms` yapıldı.
- **Etkilenen Dosyalar:**
  - `public/css/carousel.css`
  - `public/css/components.css`
  - `public/js/deckView.js`
  - `public/sw.js` (`tekfikir-iot-v117`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki commit'e (`git checkout 1b8bd5e -- ...`) döndürülebilir.

---

## [2026-12-13 14:15] — Stream Deck Modern Frosted-Glass Tuş Yenilemesi, Özel İkon Padding & Alt Çizgi Kaldırma
- **Özet:**
  1. **Özel İkon İç Boşluğu (Padding):** `.deck-key-icon.has-custom-img` ve `.deck-key-custom-img` kurallarında `object-fit: cover` ve tam kenara yaslanan `100%` boyut yerine ortalanmış `66%` boyut + `object-fit: contain` (admin panelinde `padding: 6px; object-fit: contain`) uygulanarak özel PNG/JPG/WebP ikonların kutucuk kenarlarına yapışması giderildi.
  2. **Modern & Profesyonel Koyu Cam Tuş Yüzeyi:** `.deck-key` ve `.deck-key-icon` üzerindeki eski ağır çok katmanlı gradientler, kalın 5px alt kenarlık (`border-bottom`), iç akrilik çerçeve (`::before`) ve parlak çapraz cam yansıması kaldırıldı; yerine diğer panellerle uyumlu ince hairline kenarlıklı, düşük kontrastlı modern koyu frosted-glass yüzey, zarif vurgu tonlaması ve sade basış tepkisi getirildi.
  3. **Alt LED Çizgisinin Kaldırılması:** `.deck-key::after` ve hover/active genişleyen alt çizgi animasyonları tamamen kaldırıldı.
- **Etkilenen Dosyalar:**
  - `public/css/carousel.css`
  - `public/css/admin.css`
  - `public/sw.js` (`tekfikir-iot-v116`)
- **Geri Alma (Rollback):** `git checkout 1b8bd5e -- public/css/carousel.css public/css/admin.css public/sw.js` ile önceki görünüme dönülebilir.

---

## [2026-12-11 13:50] — `update.sh` aaPanel `www` Servis Tespiti & Çakışan PM2 Temizliği
- **Özet:** Canlı sunucuda port `3004`'ü `www` kullanıcısındaki aaPanel Node Manager sürecinin tuttuğu, `tfr_server` kullanıcısının ise `/www/server/panel/data/nodejs.json` dosyasını doğrudan okuyamadığı için `update.sh`'nin yanlışlıkla PM2'ye düşüp port çakışmasına (`↺ 110` restart) girdiği tespit edildi. `update.sh` güncellenerek:
  1. `/www/server/panel` veya `/www/server/nodejs` varlığında `aaPanel` ortamını otomatik algılar ve `sudo` üzerinden `/www/server/panel/data/nodejs.json` içinden `PROJECT_DIR` ile eşleşen gerçek aaPanel proje adını bulur.
  2. Güncelleme öncesi aaPanel Node servisini durdurur, çakışan eski PM2 `iot_tekfikir` kaydını temizler, `data/` klasörüne `tfr_server:www` (`775`) izni verir ve sonunda aaPanel servisini yeniden başlatıp `/api/health` ile canlı RAM kayıtlarını doğrular.
- **Etkilenen Dosyalar:**
  - `update.sh`
- **Geri Alma (Rollback):** `git checkout e210440 -- update.sh` ile önceki sürüme dönülebilir.

---

## [2026-12-11 13:38] — Sunucu Güncelleme Senkronizasyonu (`update.sh`), `/admin` JSON Yedekle/İçe Aktar & Canlı Doğrulama
- **Özet:**
  1. **`update.sh` Kayıt Senkronizasyonu & Otomatik Servis Algılama:** Güncelleme sırasında eski Node sürecinin RAM'deki eski veriyi diske yazmasını engellemek için servis `git reset --hard origin/main` öncesinde durdurulur; `data/admin-config.json`, `data/layout.json` ve `data/deck-icons/` varsayılan olarak Git/local kayıtlarıyla senkronize edilir (sunucu kayıtlarını korumak için `--keep-server-data` bayrağı eklendi). `/tmp/tfr-iot-backup-*` güvenlik yedeği alınır, `data/` dosya sahipliği ve yazma izinleri korunur, **aaPanel Node Manager**, **PM2** ve **systemd** otomatik algılanıp yeniden başlatılır ve işlem sonunda disk + canlı `GET /api/health` kayıt sayıları karşılaştırılarak raporlanır.
  2. **Tanı Logları & `/api/health` (`stateManager.js`, `server.js`):** `loadAdminConfigFromDisk()` ve `saveAdminConfigToDisk()` artık sessiz hata yutmaz; başlangıçta yüklenen oda/cihaz/senaryo/kamera/Stream Deck PC & tuş sayıları konsola loglanır. Yalnızca yerel `127.0.0.1` loopback erişimine kayıt özetini dönen `GET /api/health` ucu eklendi.
  3. **`/admin` → Yedek & Aktarım (JSON Export / Import):** `GET /api/admin/backup/export` ve `POST /api/admin/backup/import` (magic-byte doğrulamalı özel ikon paketleme + tam şema sanitizasyonu) uçları ile `/admin` sol menüsüne **Yedek & Aktarım** sayfası eklendi; tüm kayıtlar (veya doğrudan `data/admin-config.json`) önizleme + onay ile tek tıkla aktarılabilir.
  4. **`scripts/git-push.mjs` Özeti:** Push sırasında yerel `data/admin-config.json` kayıt sayıları ve değişen `data/` dosyaları özet olarak yazdırılır.
- **Etkilenen Dosyalar:**
  - `update.sh`
  - `scripts/git-push.mjs`
  - `src/state/stateManager.js`
  - `server.js`
  - `public/admin.html`
  - `public/js/admin.js`
  - `public/css/admin.css`
- **Geri Alma (Rollback):** İlgili dosyalar `git checkout 1864df7 -- update.sh scripts/git-push.mjs src/state/stateManager.js server.js public/admin.html public/js/admin.js public/css/admin.css` komutuyla önceki sürüme döndürülebilir.

---

## [2026-12-10 18:27] — Yol Haritası Güncellemesi: Faz 5 Güvenlik Kameraları NVR & Gelişmiş ONVIF Kontrol Planı
- **Özet:** Yakın gelecek yol haritasına (`docs/SYSTEM_PLAN_AND_RULES.md` — Faz 5) yerel sunucu NVR kayıt arşivi, geçmiş kayıt oynatma, ONVIF yetenek taraması, canlı ses/backchannel, PTZ devriye, anlık fotoğraf, saat senkronizasyonu ve hareket-IoT otomasyon planı (`docs/CAMERA_NVR_AND_CONTROLS_PLAN.md`) eklendi.
- **Etkilenen Dosyalar:**
  - `docs/CAMERA_NVR_AND_CONTROLS_PLAN.md` (yeni)
  - `docs/SYSTEM_PLAN_AND_RULES.md`
- **Geri Alma (Rollback):** `docs/CAMERA_NVR_AND_CONTROLS_PLAN.md` silinip `docs/SYSTEM_PLAN_AND_RULES.md` içindeki Faz 5 satırı kaldırılabilir.

---

## [2026-12-10 18:22] — Tıklama Sonrası Beyaz Tarayıcı Focus Çerçevesi (`outline`) Kaldırıldı
- **Özet:** Bilgisayarda fareyle butonlara tıklandıktan sonra tarayıcının varsayılan beyaz `:focus` dış çerçevesinin buton üzerinde kalması `base.css` (`button:focus, a:focus { outline: none }`), `carousel.css` (`.deck-key:focus, .deck-key:focus-visible { outline: none }`) ve `deckView.js` (`keyBtn.blur()`) ile giderildi.
- **Etkilenen Dosyalar:**
  - `public/css/base.css`
  - `public/css/carousel.css`
  - `public/js/deckView.js`
  - `public/sw.js` (`tekfikir-iot-v115`)
- **Geri Alma (Rollback):** İlgili kurallar önceki commit'e döndürülebilir.

---

## [2026-12-10 18:12] — Stream Deck Tuş Basışında Dikey Hareket Kaldırıldı
- **Özet:** `.deck-key:active` ve `.deck-key.is-fired` durumlarındaki `translateY(3px)` ve `border-bottom-width` değişimi kaldırılarak basıldığında butonların yukarı-aşağı oynaması tamamen engellendi; basış geri bildirimi sabit pozisyonda iç aydınlanma ve alt LED şerit parlaklığı ile verilir.
- **Etkilenen Dosyalar:**
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v114`)
- **Geri Alma (Rollback):** İlgili CSS kuralı önceki commit'e döndürülebilir.

---

## [2026-12-10 18:08] — Stream Deck Çerçevesiz Üst Bar & Grid, Geniş Aralık, Dengeli İkon & Yuvarlatılmış Köşeler
- **Özet:** `.deck-toolbar` ve `.deck-grid` dış kutu çerçeveleri/arka planları kaldırıldı; butonlar arası boşluk (`16px` / kompakt `14px` / ultra `10px`) artırıldı; ikon kutucuğu daha dengeli boyuta (`clamp(44px, min(46cqw, 40cqh), 96px)`) çekilip alt kenarı kopuk gösteren koyu alt border yerine dört kenarı eşit temiz border eklendi; butonlara `16px`, ikon kutularına `14px` köşe yuvarlatma verildi.
- **Etkilenen Dosyalar:**
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v113`)
- **Geri Alma (Rollback):** İlgili CSS değişiklikleri önceki commit'e döndürülebilir.

---

## [2026-12-10 17:53] — Mobil / Dokunmatik Yapışkan `:hover` Düzeltmesi (`@media (hover: hover) and (pointer: fine)`)
- **Özet:** Mobil ve tablet tarayıcılarda herhangi bir butona dokunulduktan sonra `:hover` stilinin başka bir yere tıklanana kadar takılı kalmasını engellemek için tüm CSS dosyalarındaki 86 `:hover` kuralı yalnızca gerçek fare/imleç cihazlarında çalışacak şekilde `@media (hover: hover) and (pointer: fine)` bloğu içine alındı (`.active` gibi durum sınıfları ayrıştırılarak korundu).
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (15 kural)
  - `public/css/components.css` (19 kural)
  - `public/css/carousel.css` (16 kural)
  - `public/css/admin.css` (36 kural)
  - `public/sw.js` (`tekfikir-iot-v112`)
- **Geri Alma (Rollback):** İlgili CSS değişiklikleri önceki commit'e döndürülebilir.

---

## [2026-12-10 17:49] — Stream Deck 3D Kiosk Donanım Keycap Tasarımı
- **Özet:** `.deck-grid` gömülü koyu anodize donanım tepsisine, `.deck-key` tuşları ise üst ışıklı pah (`border-top`), 5px fiziksel alt etek (`border-bottom`), iç akrilik cam çerçevesi (`::before`), alt vurgu LED difüzör çizgisi (`::after`) ve mekanik çökme basış hissine (`:active`/`.is-fired`) sahip 3D kiosk keycap estetiğine geçirildi. İkon madalyonuna da 3D pahlı cam yansıması eklendi.
- **Etkilenen Dosyalar:**
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v111`)
- **Geri Alma (Rollback):** İlgili değişiklikler önceki commit'e döndürülebilir.

---

## [2026-12-10 17:46] — Stream Deck Konteyner Orantılı Büyük İkon & Tipografi Ölçekleme
- **Özet:** `.deck-key` kartına `container-type: size` eklendi; ikon kutusu sabit `44px` yerine buton boyutuna dinamik orantılı (`clamp(44px, min(70cqw, 60cqh), 168px)`, iç SVG `%60`) olacak şekilde büyütüldü. Tuş başlık ve alt yazı boyutları da kart boyutuna orantılı (`clamp(0.9rem, min(9.5cqw, 11.5cqh), 1.38rem)`) büyütülerek uzaktan okunabilirlik artırıldı.
- **Etkilenen Dosyalar:**
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v110`)
- **Geri Alma (Rollback):** İlgili değişiklikler önceki commit'e döndürülebilir.

---

## [2026-12-10 17:43] — Stream Deck Saydam Sürükleme Hayaleti (`.deck-key.drag-ghost`) & Scroll'suz Tam Ekran Yükseklik
- **Özet:**
  1. `carousel.css` içinde `.deck-key` kuralının `components.css`'teki `.drag-ghost { position: fixed }` kuralını ezmesi düzeltildi; `.deck-key.drag-ghost` açıkça `position: fixed; z-index: 300; opacity: 0.74; pointer-events: none` ile tanımlanarak sürüklerken Akıllı Alanlar'daki gibi saydam hayalet kartın parmak/imleç altında görünmesi sağlandı.
  2. Stream Deck sayfası (`[data-carousel-slide="deck"]`, `#deck-view-root`, `.deck-shell`, `.deck-grid`) scroll tamamen kapatılarak `100%` tam ekran yüksekliğe sabitlendi; `--deck-cols` ve hesaplanan `--deck-rows` ile butonlar dikey ve yatay olarak ekranı boşluksuz dolduracak şekilde otomatik ölçeklenir.
- **Etkilenen Dosyalar:**
  - `public/js/deckView.js`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v109`)
- **Geri Alma (Rollback):** İlgili değişiklikler önceki commit'e döndürülebilir.

---

## [2026-12-10 17:38] — Stream Deck Tablet Toolbar Yenileme, PC Seçim Modalı, Sürükle-Bırak Sıralama & Yatay/Dikey Grid Ayarı
- **Özet:**
  1. **Toolbar Düzeni:** Kategori filtreleri (`TÜMÜ`, `UYGULAMALAR`, `MEDYA & SES`, `KISAYOL & MAKRO`) en solda büyük harfli olarak konumlandırıldı; sağdaki çakışan tuş sayısı ve işlem durum rozeti tamamen kaldırıldı.
  2. **PC Seçim Modalı:** Sağ üstte yalnızca aktif PC adını gösteren buton eklendi; tıklandığında kayıtlı tüm Stream Deck bilgisayarlarını canlı `Çevrimiçi` / `Çevrimdışı` durumlarıyla listeleyen seçim modalı açılır.
  3. **Sürükle-Bırak (Drag & Drop) Sıralama:** Sağ üstteki `SIRALA / BİTTİ` butonu ile Akıllı Alanlar ile aynı dokunmatik + fare sürükle-bırak tuş sıralama eklendi (`POST /api/deck/:pcId/reorder`), sürükleme sırasında carousel kaydırma koruması eklendi.
  4. **Yatay & Dikey Izgara (Grid) Ayarı:** `/admin → Stream Deck` içine Yatay Ekran (Landscape) ve Dikey Ekran (Portrait) için ayrı ayrı `2..10` buton sütun ayarı (`PUT /api/admin/deck/grid`, `settings.deckGrid`) eklendi; 5–6 ve 7–10 sütunlarda otomatik kompakt ölçekleme uygulanır.
- **Etkilenen Dosyalar:**
  - `src/state/stateManager.js`
  - `server.js`
  - `public/js/deckView.js`
  - `public/js/app.js`
  - `public/js/carousel.js`
  - `public/js/admin.js`
  - `public/css/carousel.css`
  - `public/css/admin.css`
  - `public/sw.js` (`tekfikir-iot-v108`)
- **Geri Alma (Rollback):** İlgili değişiklikler önceki commit'e döndürülebilir.

---

## [2026-12-10 17:22] — Stream Deck Hızlı Kontrol Paleti (Medya & Standart Kontroller) + TekFikir-Fiber PC Medya Tuşları
- **Özet:**
  1. `TekFikir-Fiber PC` (`pc-laser`) deck grubuna standart multimedya ve sistem tuşları (`Oynat / Duraklat`, `Önceki Parça`, `Sonraki Parça`, `Ses Aç (+)`, `Ses Kıs (-)`, `Sessize Al`, `Ekranı Kilitle`) `Corel Draw 2019` korunarak eklendi.
  2. `/admin → Stream Deck` ekranına hem mevcut PC'ler hem de **Yeni PC Oluşturma** formu için **Hızlı Kontrol Paleti** (6 medya/ses + 4 standart Windows sistem kontrolü, tek tıkla ekleme, `+ Medya Paketi`, `+ Tüm Standartlar`, mükerrer kontrol koruması) eklendi.
  3. Backend'de `createDeckPc` için `initialKeys` ve mevcut PC'ler için toplu ekleme ucu `POST /api/admin/deck/pcs/:pcId/keys-batch` (`createDeckKeysBatch`) eklendi.
  4. `public/js/icons.js` kütüphanesine monokrom flat `playPause`, `skipBack`, `skipForward` ikonları ve ses kontrol katalog girişleri eklendi.
- **Etkilenen Dosyalar:**
  - `data/admin-config.json`
  - `src/state/stateManager.js`
  - `server.js`
  - `public/js/icons.js`
  - `public/js/admin.js`
  - `public/css/admin.css`
  - `public/sw.js` (`tekfikir-iot-v107`)
- **Geri Alma (Rollback):** İlgili değişiklikler önceki commit'e döndürülebilir.

---

## [2026-12-10 17:17] — Stream Deck Ajanı v1.3: Görev Çubuğu Yanıp Sönme Koruması (`ForceForeground`) & Kesin Tam Ekran ↔ Simge Geçişi
- **Özet:** Windows 10/11 `ForegroundLockTimeout` nedeniyle arka plandaki uygulamaların (CorelDRAW, Photoshop vb.) en öne gelmeyip görev çubuğunda turuncu yanıp sönmesi `AllowSetForegroundWindow(-1)` + `AttachThreadInput` + `SetWindowPos (TOPMOST→NOTOPMOST)` + `GetLastActivePopup` + `BringWindowToTop` + `SetForegroundWindow` + `SwitchToThisWindow` + `FlashWindowEx (FLASHW_STOP)` ve gerektiğinde `VK_MENU` yedeği ile çözüldü. Aktif pencere tespiti PID bazına (`GetForegroundPid`) alındı ve zaten açık olan uygulamalarda tuşa basıldığında yalnızca **Tam Ekran (en önde)** ile **Simge Durumu (görev çubuğu)** arasında kesin geçiş yapılması sağlandı.
- **Etkilenen Dosyalar:**
  - `agent/tfr-deck-agent.ps1`
- **Geri Alma (Rollback):** `agent/tfr-deck-agent.ps1` önceki commit'e döndürülebilir.

---

## [2026-12-10 17:15] — Stream Deck Ajanı v1.2: Akıllı Öne Getir / Simge Durumuna Küçült (Tam Ekran Koruma)
- **Özet:** `agent/tfr-deck-agent.ps1` içinde çalışan uygulama penceresi öne getirilirken koşulsuz `SW_RESTORE (9)` çağrısı kaldırıldı (`IsIconic` kontrolü ile yalnızca simge durumundaysa geri yüklenir, böylece tam ekran bozulmaz). Uygulama zaten ekranda en önde aktifken (`GetForegroundWindow`) tuşa tekrar basıldığında veya `windowStyle=minimized` ayarında `WM_SYSCOMMAND / SC_MINIMIZE` + `SW_MINIMIZE (6)` ile güvenilir biçimde simge durumuna küçültülür; `.lnk` kısayolları için de hedef `.exe` çözümlenir.
- **Etkilenen Dosyalar:**
  - `agent/tfr-deck-agent.ps1`
- **Geri Alma (Rollback):** `agent/tfr-deck-agent.ps1` önceki commit'e döndürülebilir.

---

## [2026-12-10 17:12] — Stream Deck `PC'den Seç` `40px` Simetri & Yerel Windows Gezgini + Ajan Yetenek Kontrolü
- **Özet:**
  1. `.deck-browse-btn` yüksekliği `.admin-input` ile birebir aynı **`40px`** yapıldı ve çevrimdışı durumlarda sessiz pasiflik kaldırıldı.
  2. `agent/tfr-deck-agent.ps1` `hello` mesajına `capabilities: ["browse_path", "window_style"]` eklendi. `deckAgentManager.js` içinde güncel ajan bağlıysa doğrudan hedef PC'de, yerel Windows sunucudaysa doğrudan yerel `-STA` Windows Gezgini ile diyalog açılır; uzak Linux sunucuda eski ajan bağlıysa 90 sn beklemek yerine anında net güncelleme uyarısı döner.
- **Etkilenen Dosyalar:**
  - `public/css/admin.css`
  - `public/js/admin.js`
  - `src/services/deckAgentManager.js`
  - `agent/tfr-deck-agent.ps1`
  - `public/sw.js` (`tekfikir-iot-v106`)
- **Geri Alma (Rollback):** İlgili değişiklikler önceki commit'e döndürülebilir.

---

## [2026-12-10 17:08] — Stream Deck: Windows Gezgini (PC'den Seç), Pencere Açılış Modu & Özel PNG/JPG Tuş İkonu
- **Özet:**
  1. **PC'den Seç (Yerel Windows Gezgini):** `/admin` Stream Deck tuş formuna `PC'den Seç` / `Klasör Seç` butonu eklendi (`POST /api/admin/deck/pcs/:pcId/browse`). Bağlı PC ajanı (`agent/tfr-deck-agent.ps1`) STA iş parçacığı üzerinde en önde yerel `OpenFileDialog` / `FolderBrowserDialog` açarak seçilen tam dosya/klasör yolunu forma otomatik aktarır.
  2. **Pencere Açılış Modu (`windowStyle`):** `launch_app` ve `open_folder` tuşları için **`Normal`**, **`Tam Ekran` (`Maximized`)** ve **`Simge Durumu` (`Minimized`)** seçeneği eklendi; hem yeni başlatılan hem zaten açık olup öne getirilen uygulamalarda uygulanır.
  3. **Özel Tuş Görseli (`PNG / JPG / WebP`):** `/admin` tuş formundan özel görsel yükleme (istemcide 256×256 optimize, sunucuda magic-byte doğrulamalı `POST /api/admin/deck/upload-icon` → `data/deck-icons/` → `/deck-icons/` statik sunum) ve Dashboard `Deck` tuşlarında gösterim eklendi.
- **Etkilenen Dosyalar:**
  - `src/state/stateManager.js`
  - `src/services/deckAgentManager.js`
  - `agent/tfr-deck-agent.ps1`
  - `server.js`
  - `public/js/admin.js`
  - `public/css/admin.css`
  - `public/js/deckView.js`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v105`)
- **Geri Alma (Rollback):** İlgili alanlar (`windowStyle`, `customIcon`, `/browse`, `/upload-icon`) önceki commit'e döndürülebilir.

---

## [2026-12-10 16:48] — Stream Deck Tam Entegrasyonu (`/ws/agent`, Windows PC Ajanı, `/admin` Yönetimi & Canlı Tetikleme)
- **Özet:**
  1. **Veri Modeli & Güvenlik (`stateManager.js`, `wsHandler.js`, `server.js`):** `data/admin-config.json` içine `deckPcs` (her PC için 32-byte `agentToken`, `keys` beyaz listesi) eklendi. Giden WebSocket `/ws/agent` kanalı `crypto.timingSafeEqual` token doğrulaması ve `15 sn` heartbeat ile bağlandı; token ve yerel dosya yolları dashboard istemcilerine yayınlanmaz.
  2. **Canlı Ajan Yöneticisi & Windows PC Ajanı (`deckAgentManager.js`, `agent/tfr-deck-agent.ps1`):** Sıfır ek kurulumlu PowerShell 5.1+ (.NET `ClientWebSocket`) ajanı oluşturuldu. Bağlandığında Windows Başlat Menüsü kısayollarını otomatik tarayıp sunucuya bildirir; beyaz listedeki `launch_app` (açıksa öne getirir), `open_folder`, `open_url`, `media_key`, `lock_screen` ve `multi_launch` aksiyonlarını kullanıcı masaüstü oturumunda çalıştırır (`-InstallStartup` ile sessiz başlangıç destekli).
  3. **`/admin` → Stream Deck Sekmesi (`admin.html`, `admin.js`, `admin.css`):** PC ekle/düzenle/sil, tek tık `.ps1` indir, başlatma/başlangıca kur komutu kopyala, `Programları Tara`, `Token Yenile`, tuş `↑ ↓` sıralama, `Test Et` ve bağlı PC'nin kurulu programlarını arayıp tek tıkla dolduran program seçici eklendi.
  4. **Canlı Dashboard (`deckView.js`, `app.js`):** WebSocket üzerinden canlı PC çevrimiçi durumu ve tuş senkronizasyonu, cihaza özel son seçilen PC tercihi (`localStorage`) ve gerçek `POST /api/deck/:pcId/trigger/:keyId` çalıştırma geri bildirimi eklendi.
- **Etkilenen Dosyalar:**
  - `src/services/deckAgentManager.js` *(yeni)*
  - `agent/tfr-deck-agent.ps1` *(yeni)*
  - `src/state/stateManager.js`
  - `src/ws/wsHandler.js`
  - `server.js`
  - `public/admin.html`
  - `public/js/admin.js`
  - `public/css/admin.css`
  - `public/js/deckView.js`
  - `public/js/app.js`
  - `public/sw.js` (`tekfikir-iot-v104`)
- **Geri Alma (Rollback):** `src/services/deckAgentManager.js` ve `agent/tfr-deck-agent.ps1` silinip diğer dosyalar önceki commit'e döndürülebilir.

---

## [2026-12-10 16:40] — Carousel Dokunmatik & Fare Sürükleme Düzeltmesi
- **Özet:** Dokunmatik cihazlarda `.carousel-slide` üzerinde `touch-action: pan-y` eksikliği ve PointerEvent iptalleri nedeniyle sağa-sola kaydırmanın çalışmaması giderildi. `carousel.js` dokunmatik için `{ passive: false }` `touchstart/touchmove/touchend`, masaüstü için `window` tabanlı `mousedown/mousemove/mouseup` + `dragstart` koruması ve yatay trackpad `wheel` desteğiyle yenilendi; geçiş eşiği `min(width * 0.16, 140px)` / `32px` hızlı flick olarak optimize edildi.
- **Etkilenen Dosyalar:**
  - `public/js/carousel.js`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v103`)
- **Geri Alma (Rollback):** `public/js/carousel.js` ve `public/css/carousel.css` önceki commit'e döndürülebilir.

---

## [2026-12-10 16:36] — 4. Carousel Sayfası: Stream Deck Tasarım & Yerleşim İskeleti
- **Özet:**
  1. **4 Modüllü Kiosk Carousel (`index.html`, `carousel.css`, `app.js`):** Üst çubuk geçiş haplarına ve alt nokta göstergesine 4. modül olarak mor vurgu tonlu (`#a78bfa`) **Deck (`Stream Deck`)** eklendi (`1 ↔ 2 ↔ 3 ↔ 4` sınırlı kaydırma).
  2. **Stream Deck Sayfası (`public/js/deckView.js`, `public/js/icons.js`):** Full-width yerleşimde üstte **Hedef PC seçici** (`Çalışma PC`, `Atölye Lazer PC`) ve kategori filtreleri (`Tümü`, `Uygulamalar`, `Medya & Ses`, `Kısayol & Makro`), altta gölgesiz frosted-glass donanım tuş (keycap) ızgarası (masaüstünde 6 sütun, tablette 4, mobilde 3/2 sütun) ve gelecekteki `/admin` + Windows PC ajanı (`/ws/agent`) bağlantısına hazır `data-deck-slot` / `update()` kancaları oluşturuldu.
- **Etkilenen Dosyalar:**
  - `public/js/deckView.js` *(yeni)*
  - `public/index.html`
  - `public/css/carousel.css`
  - `public/js/app.js`
  - `public/js/icons.js`
  - `public/sw.js` (`tekfikir-iot-v102`)
- **Geri Alma (Rollback):** `public/js/deckView.js` silinip `index.html`, `carousel.css`, `app.js`, `icons.js` ve `sw.js` önceki commit durumuna döndürülebilir.

---

## [2026-12-10 15:09] — Kamera Tam Ekran Önizleme Modalı Scroll'suz Sığdırma (Sabit PTZ Çubuğu)
- **Özet:** Tek lens büyütüldüğünde videonun `16:9` yüksekliği yüzünden PTZ/Preset/HD-SD kontrol çubuğunun ekran dışına taşması ve scroll gerektirmesi düzeltildi. `.camera-preview-modal` tam ekran yüksekliğine (`calc(100dvh - 20px)`) sabitlenip `.camera-preview-stage` esnek (`flex: 1; min-height: 0`) yapıldı; başlık ve PTZ çubuğu daima görünür kalır.
- **Etkilenen Dosyalar:**
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v101`)
- **Geri Alma (Rollback):** `.camera-preview-modal` ve `.camera-preview-stage` kuralları önceki haline döndürülebilir.

---

## [2026-12-10 15:06] — `go2rtc` Runtime YAML & PTZ Lens MJPEG Yedek Düzeltmesi
- **Özet:**
  1. `src/camera/go2rtcManager.js` içinde başlangıç `data/go2rtc-runtime.yaml` dosyasındaki `streams: {}` satırı kaldırılarak `go2rtc v1.10.0` `PUT /api/streams` dinamik kayıt sırasında oluşan `400 yaml: line 9` hatası giderildi. Artık `/ws/camera` üzerinden hem Sabit (`23 ms`) hem PTZ (`45 ms`) lensi doğrudan **`MSE Canlı`** (`hvc1.1.6.L153.B0`) olarak açılıyor.
  2. `src/camera/cameraStreamManager.js` içindeki MJPEG yedeğinde PTZ lens (`8001` bant içi VPS/SPS/PPS) için `probesize=3000000` ve `analyzeduration=4500000` geri yüklenip `-avioflags direct` kaldırılarak yedek modda da 2. lensin kararlı açılması sağlandı.
- **Etkilenen Dosyalar:**
  - `src/camera/go2rtcManager.js`
  - `src/camera/cameraStreamManager.js`
- **Geri Alma (Rollback):** İlgili iki dosya önceki commit durumuna döndürülebilir.

---

## [2026-12-10 15:02] — Dinamik `go2rtc` MSE Canlı Yayın Motoru (`/ws/camera` Proxy + `/admin` Otomatik Senkron + MJPEG Yedek)
- **Özet:**
  1. **Otomatik Dinamik `go2rtc` Yöneticisi (`src/camera/go2rtcManager.js`):** Node.js sunucusu başlarken yerel `bin/go2rtc(.exe)` ikilisini `127.0.0.1:1984` (ve yerel loopback `127.0.0.1:8554`) üzerinde otomatik başlatır. `/admin` üzerinden eklenen veya düzenlenen her canlı kamerayı (`Kamera 1–4`, Sabit + PTZ, HD + SD) çalışma anında `PUT /api/streams` ile `go2rtc`'ye otomatik kaydeder (manuel YAML düzenlemesi gerekmez).
  2. **Tek Port (`3004`) Oturum Korumalı `/ws/camera` Proxy (`src/ws/wsHandler.js`, `server.js`):** Tarayıcı `1984` portuna çıkmadan mevcut `iot_session` çereziyle `/ws/camera` WebSocket kanalından sıfır transcode H.265 (veya otomatik H.264 fallback) fMP4 akışı alır. HTTP/1.1 6 bağlantı limitine takılmaz; 4 kamera / 8 lens aynı anda minimum CPU ve ~0.3–0.6 sn gecikmeyle akar. Helmet CSP'ye `mediaSrc: ["'self'", 'blob:']` eklendi.
  3. **Sıfır Bağımlılıklı MSE `<video>` Oynatıcısı (`public/js/cameraPlayer.js`, `public/js/camerasView.js`):** `MediaSource` ve iOS/iPadOS `ManagedMediaSource` destekli canlı kenar (live-edge) koruyuculu oynatıcı eklendi. `go2rtc` kurulu değilse veya tarayıcı MSE desteklemiyorsa otomatik dahili FFmpeg MJPEG yedeğine geçer.
  4. **Canlı Linux Otomasyonu (`update.sh`, `.gitignore`):** `bin/` ve `data/go2rtc-runtime.yaml` Git dışında bırakıldı; `update.sh` Linux sunucuda `go2rtc` yoksa mimariye uygun resmi binary'yi (`amd64`/`arm64`/`arm`) otomatik indirip yetkilendirir.
- **Etkilenen Dosyalar:**
  - `src/camera/go2rtcManager.js` *(yeni)*
  - `public/js/cameraPlayer.js` *(yeni)*
  - `src/ws/wsHandler.js`
  - `server.js`
  - `public/js/camerasView.js`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v100`)
  - `update.sh`
  - `.gitignore`
- **Geri Alma (Rollback):** `src/camera/go2rtcManager.js` ve `public/js/cameraPlayer.js` kaldırılıp `wsHandler.js`, `server.js`, `camerasView.js`, `carousel.css`, `sw.js`, `update.sh` önceki commit'e döndürülebilir.

---

## [2026-12-10 14:52] — Canlı Dağıtım Hazırlığı (`.gitignore` `example/` Hariç Tutma & `update.sh` FFmpeg Kontrolü)
- **Özet:**
  1. `.gitignore` dosyasına `example/` eklenerek geliştirme amaçlı örnek klasörün GitHub deposuna gönderilmesi engellendi.
  2. `update.sh` içine canlı Linux sunucu dağıtımında `ffmpeg` kurulumunu doğrulayan kontrol ve kurulum komutu uyarısı eklendi; `data/admin-config.json` değişiklikleri canlı dağıtımla birlikte senkronize edilir.
- **Etkilenen Dosyalar:**
  - `.gitignore`
  - `update.sh`
  - `data/admin-config.json`
- **Geri Alma (Rollback):** `.gitignore` içindeki `example/` satırı ve `update.sh` içindeki `ffmpeg` kontrol bloğu kaldırılabilir.

---

## [2026-12-10 14:46] — Kamera MJPEG Düşük Gecikme Optimizasyonu (Kuyruksuz Frame-Drop + FFmpeg Low-Delay)
- **Özet:**
  1. **Kuyruksuz Frame-Drop & `TCP_NODELAY` (`cameraStreamManager.js`):** Tailscale / Wi-Fi üzerinden bağlanan tabletlerde TCP tampon birikmesi nedeniyle oluşan 5+ saniyelik gecikmeyi önlemek için istemci başına yazma meşguliyet kontrolü (`busy` / `writableLength > 0` ise eski kareyi atla), tek `Buffer.concat` paketiyle yazım ve `socket.setNoDelay(true)` eklendi.
  2. **Düşük Gecikmeli FFmpeg Hattı:** `-threads 1`, `-max_delay 0`, `-fps_mode passthrough`, `-fflags +nobuffer+discardcorrupt+flush_packets`, `-avioflags direct`, Sabit lens (`554`) için `500ms` hızlı analiz ve **`-q:v 12`** (SD'de `9`) JPEG sıkıştırma uygulandı; tek `stdout` bloğunda biriken karelerde yalnızca en son taze kare yayınlanır.
- **Etkilenen Dosyalar:**
  - `src/camera/cameraStreamManager.js`
- **Geri Alma (Rollback):** `src/camera/cameraStreamManager.js` bir önceki commit durumuna döndürülebilir.

---

## [2026-12-10 14:38] — Canlı Çift Lensli Wi-Fi Kamera (`192.168.1.100`) Akış & ONVIF PTZ Entegrasyonu
- **Özet:**
  1. **Çekirdek Kamera Motoru (`src/camera/`):** `example/camera-control-ptz` klasöründen yalnızca gerekli çekirdek parçalar alınarak sıfır ek bağımlılıklı **RTSP SDP Düzeltici Proxy** (`rtspSdpProxy.js` — çoklu kamera için dinamik portlu `H264→H265`), **ONVIF PTZ İstemcisi** (`onvifPtz.js`) ve talep bazlı paylaşımlı **FFmpeg → MJPEG Akış Yöneticisi** (`cameraStreamManager.js` — son izleyici ayrıldıktan 4 sn sonra FFmpeg'i otomatik durdurur) oluşturuldu.
  2. **API & Bağlantı Modu (`stateManager.js`, `server.js`, `admin.js`):** Kameralara `streamMode` (`tas-tech-dual` | `custom-rtsp` | `placeholder`) eklendi; **Kamera 01** varsayılan olarak **`192.168.1.100`** (`tas-tech-dual`) canlı modda, **Kamera 02–04** temsili bekleme modunda yapılandırıldı. Oturum korumalı `/api/cameras/:cameraId/stream/:lensRole`, `/status`, `/quality`, `/restart` ve `/ptz/{move,stop,preset,home}` uçları eklendi.
  3. **Canlı Dashboard & Tam Ekran PTZ Kontrolü (`camerasView.js`, `carousel.css`):** Canlı MJPEG akışları yalnızca **Kameralar** sayfası aktifken bağlanır (başka sayfaya geçilince veya sekme gizlenince akış otomatik kapanır). Tam ekran önizleme modalına **PTZ Yön Pedi (dokunmatik/fare basılı tut + klavye okları/Space)**, **Home**, **Preset 1–4 (Git / Konum Kaydet)**, **HD (`1280×720`) / SD (`640×360`)** ve **Yeniden Başlat** çubuğu eklendi.
- **Etkilenen Dosyalar:**
  - `src/camera/rtspSdpProxy.js` *(yeni)*
  - `src/camera/onvifPtz.js` *(yeni)*
  - `src/camera/cameraStreamManager.js` *(yeni)*
  - `src/state/stateManager.js`
  - `server.js`
  - `public/js/admin.js`
  - `public/js/camerasView.js`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v99`)
- **Geri Alma (Rollback):** `src/camera/` klasörü silinip `stateManager.js`, `server.js`, `admin.js`, `camerasView.js`, `carousel.css` ve `sw.js` bir önceki commit durumuna döndürülebilir.

---

## [2026-12-10 14:28] — Kameralar Sayfası Alt Boşluksuz Tam Yükseklik (`2×2`) & `1280×720` Varsayılan Çözünürlük
- **Özet:**
  1. **Tam Yükseklik 2×2 Kamera Duvarı (`carousel.css`, `camerasView.js`):** 4 kamera (8 lens) için masaüstü/yatay ekranlarda (`>= 961px`) `.cameras-grid.is-fit-viewport` sınıfıyla `grid-template-rows: repeat(2, minmax(0, 1fr))` uygulanarak ekranın alt kısmında kalan boşluk tamamen kaldırıldı; 1–2 aktif kamerada tek satır tam yükseklik, `<= 960px` mobilde ise `16:9` kaydırılabilir tek sütun korunur.
  2. **Varsayılan Kamera Çözünürlüğü (`stateManager.js`, `admin.js`, `camerasView.js`):** Tüm varsayılan lens çözünürlük etiketleri kameraların gerçek çıktısı olan **`1280×720`** olarak güncellendi.
- **Etkilenen Dosyalar:**
  - `public/css/carousel.css`
  - `public/js/camerasView.js`
  - `src/state/stateManager.js`
  - `public/js/admin.js`
  - `public/sw.js` (`tekfikir-iot-v98`)
- **Geri Alma (Rollback):** `carousel.css` içindeki `.cameras-grid.is-fit-viewport` bloğu kaldırılarak sabit `16:9` yüksekliğe dönülebilir.

---

## [2026-12-10 14:25] — Kamera Kartı Sağ Rozet ve Aksiyon Kutucukları Birebir `30px` Yükseklik Simetrisi
- **Özet:** Kamera kartı başlığının sağındaki yetenek rozetleri (`.camera-cap-badge`), lens durum etiketi (`.camera-status-chip`) ve tam ekran büyütme butonu (`.camera-expand-btn`) birebir aynı **`30px`** yükseklik ve `calc(var(--radius-card) - 2px)` köşe yarıçapına eşitlendi.
- **Etkilenen Dosyalar:**
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v97`)
- **Geri Alma (Rollback):** `.camera-cap-badge` (`24px`) ve `.camera-status-chip` (`26px`) yükseklikleri eski değerlerine döndürülebilir.

---

## [2026-12-10 14:22] — Full-Width & Başlıksız Kameralar Sayfası + `/admin` Güvenlik Kameraları Yönetimi
- **Özet:**
  1. **Full-Width Modül Sayfaları & Başlıksız Kameralar (`carousel.css`, `camerasView.js`):** Hem **Kameralar** hem **Sunucu Durumu** sayfalarındaki `1680px` genişlik sınırı kaldırılarak `%100` full-width yerleşime geçildi. **Kameralar** sayfasındaki üst başlık bandı kaldırıldı; kompakt 2×2 full-width kamera kartları doğrudan kenardan kenara başlayacak şekilde düzenlendi (tek lens / çift lens uyumlu, yetenek rozetli).
  2. **Merkezi Kamera Veri Modeli & Gizlilik (`stateManager.js`, `server.js`):** Kameralar `data/admin-config.json` içine kalıcı olarak eklendi. Yeni korumalı API rotaları (`POST /api/admin/cameras`, `PUT /api/admin/cameras/:cameraId`, `DELETE /api/admin/cameras/:cameraId`, `PUT /api/admin/cameras-order`) tanımlandı. Kamera kullanıcı adı, şifre ve RTSP akış yolları yalnızca sunucuda saklanır (`getSnapshot()` tarayıcı dashboard'una sızdırmaz; `/admin` yanıtında dahi şifre düz metin yerine `hasPassword` bayrağıyla döner).
  3. **`/admin` → Kameralar Sekmesi (`admin.html`, `admin.js`, `admin.css`):** Sol menüye **Kameralar** sekmesi eklendi. Kamera ekleme/düzenleme/silme, `↑ ↓` sıralama, hızlı `Göster / Gizle` anahtarı, `Çift Lens (Sabit + PTZ)` / `Tek Lens` seçimi, lens bazlı kanal/çözünürlük/RTSP alanları, IP/Port/Kullanıcı/Şifre ve `PTZ / Ses / Gece Görüşü / Hareket` yetenek anahtarları eklendi; tüm değişiklikler açık dashboard ekranlarına WebSocket ile anında yansır.
- **Etkilenen Dosyalar:**
  - `src/state/stateManager.js`
  - `server.js`
  - `public/admin.html`
  - `public/js/admin.js`
  - `public/css/admin.css`
  - `public/js/camerasView.js`
  - `public/js/app.js`
  - `public/css/carousel.css`
  - `public/sw.js` (`tekfikir-iot-v96`)
- **Geri Alma (Rollback):** İlgili commit geri alınarak `cameras` alanı `stateManager.js`, `server.js`, `/admin` ve `camerasView.js` dosyalarından çıkarılabilir.

---

## [2026-12-09 18:55] — 3 Modüllü Kiosk Carousel + Kameralar (4×2 Lens) & Sunucu Durumu Tasarım İskeleti
- **Özet:**
  1. **Ana Modül Carousel Mimarisi (`carousel.js`, `carousel.css`, `index.html`):** Tek ekran karmaşasını önlemek için üst çubukta `[Alanlar • Kameralar • Sunucu]` hap butonları, altta sayfa noktaları, dokunmatik/fare yatay kaydırma (slider/dimmer `.has-surface-slider` ve düzenleme modu kilitli) ve klavye oklarıyla sınırlı (`1 ↔ 2 ↔ 3`) geçiş yapan kaydırmalı sayfa kabuğu eklendi. Kiosk açılışında her zaman Sayfa 1 (`Akıllı Alanlar`) açılır; sol oda menüsü yalnızca 1. sayfada görünür, 2. ve 3. sayfalar tam genişliği kullanır.
  2. **Güvenlik Kameraları Temsili Grid (`camerasView.js`):** 4 adet 2 lensli Wi-Fi kamera için 2×2 frosted-glass kart ızgarası (her kartta yan yana Sabit + PTZ 16:9 lens yuvası, ileride gerçek akış bağlanması için `data-camera-slot` nitelikleri) ve Çift/Sabit/PTZ modlu tam ekran önizleme modalı eklendi.
  3. **Sunucu & Sistem Durumu Temsili Bento Grid (`serverStatusView.js`):** Gerçek canlı veri bağlanmadan tasarımsal yerleşim olarak üstte 4 KPI kartı (`CPU`, `RAM`, `Disk`, `Sıcaklık & Uptime`) ve altta 2 geniş panel (`Ağ & Tailscale`, `Servisler & ESP32 Hub`) modüler `data-server-slot` yapısıyla eklendi.
- **Etkilenen Dosyalar:**
  - `public/index.html`
  - `public/css/carousel.css` *(yeni)*
  - `public/js/carousel.js` *(yeni)*
  - `public/js/camerasView.js` *(yeni)*
  - `public/js/serverStatusView.js` *(yeni)*
  - `public/js/app.js`
  - `public/js/icons.js`
  - `public/sw.js` (`tekfikir-iot-v95`)
- **Geri Alma (Rollback):** `public/css/carousel.css`, `public/js/carousel.js`, `public/js/camerasView.js`, `public/js/serverStatusView.js` dosyaları silinip `index.html`, `app.js`, `icons.js` ve `sw.js` bir önceki commit durumuna döndürülebilir.

---

## [2026-12-09 01:09] — `/admin` Başlık Aksiyon ve Geri Butonları Birebir `44px` Simetri
- **Özet:** `.admin-page-head .admin-btn` ve `.admin-back-btn` butonlarının tamamı `.admin-page-icon` ile birebir aynı **`44px`** yükseklik, `0 16px` yatay dolgu ve `700` ağırlığa eşitlendi.
- **Etkilenen Dosyalar:**
  - `public/css/admin.css`
  - `public/sw.js` (`tekfikir-iot-v94`)
- **Geri Alma (Rollback):** `.admin-page-head .admin-btn` kuralı kaldırılabilir.

---

## [2026-12-09 01:08] — `/admin` Geri Dön Butonlarının Sağ Aksiyon Alanına Taşınması
- **Özet:** Yeni Oda Ekle, Cihaz Ekle/Düzenle ve Hızlı Senaryo Ekle/Düzenle sayfalarındaki `.admin-back-btn` geri dönüş butonları başlığın solundan alınarak `+ Yeni Senaryo Ekle` / `+ Yeni Cihaz Ekle` butonlarıyla aynı konuma (sağ üst `.admin-actions-row` alanına) taşındı.
- **Etkilenen Dosyalar:**
  - `public/js/admin.js`
  - `public/sw.js` (`tekfikir-iot-v93`)
- **Geri Alma (Rollback):** 3 form başlığındaki `.admin-back-btn` blokları tekrar `.admin-page-title-group` içine alınabilir.

---

## [2026-12-09 01:06] — `/admin` Geri Butonu Yüksekliği (`44px`) ve Hızlı Senaryo Sol Blok Genişletmesi
- **Özet:**
  1. `.admin-back-btn` geri butonunun yüksekliği yanındaki `.admin-page-icon` kutucuğuyla birebir aynı (`44px`) yapıldı.
  2. Hızlı Senaryo düzenleme sayfasındaki `.admin-split-layout` sol blok genişliği `minmax(520px, 1.08fr) minmax(0, 1fr)` olarak genişletilerek sağdaki gereksiz boşluk dengelendi.
- **Etkilenen Dosyalar:**
  - `public/css/admin.css`
  - `public/sw.js` (`tekfikir-iot-v92`)
- **Geri Alma (Rollback):** `.admin-back-btn` ve `.admin-split-layout` değerleri eski haline döndürülebilir.

---

## [2026-12-09 01:02] — `/admin` Sidebar Buton Düzeltmesi (`renderScenesView` & Service Worker Admin Önbelleği)
- **Özet:**
  1. `public/js/admin.js` içinde `renderScenesView` satırında yanlışlıkla kalan `dev.id` referansı temizlenerek **Hızlı Senaryolar** sekmesinin tıklanmama hatası giderildi.
  2. `public/sw.js` içinde `/admin` filtresi `url.pathname.includes('/admin')` yapılarak `/js/admin.js` ve `/css/admin.css` dosyalarının Service Worker önbelleğinden eski sürümle gelmesi engellendi.
- **Etkilenen Dosyalar:**
  - `public/js/admin.js`
  - `public/sw.js` (`tekfikir-iot-v91`)
- **Geri Alma (Rollback):** İlgili iki satır geri alınabilir.

---

## [2026-12-09 00:59] — `/admin` İnce UI/UX İyileştirmeleri (Özel Sayısal Stepper, Kalibrasyon, Sidebar, Güvenlik Önizleme & Kart Vurgusu)
- **Özet:**
  1. **Oda Kalibrasyon Satırları:** Oda adları büyütüldü (`1rem`), sağdaki sıfırlama (`0`) kutusu solundaki kalibreli sonuç kutusuyla birebir aynı yüksekliğe (`min-height: 48px`, `height: 100%`) getirildi.
  2. **Özel Sayısal Stepper (`enhanceNumberInputs`):** Tüm sayısal inputlardaki native Web 2.0 tarayıcı okları gizlendi; yerine inputun sağında yan yana duran düz SVG `[▼][▲]` arttırma/azaltma butonları ve mouse tekerleği (scroll) desteği eklendi.
  3. **Sidebar İnce Ayar:** Sağdaki numara kutucuklarının yazı ağırlığı `400` (regular) yapıldı; `+ Ekle` butonundaki artı işareti düz SVG ile dikeyde tam hizalandı.
  4. **İkon Seçici:** Arama kutusunun sağındaki gereksiz `Seçili: ...` rozeti kaldırıldı.
  5. **Güvenlik Süresi Sayfası:** Sol ayar bloğu genişletildi (`.safety-split-layout`) ve canlı önizleme kartı gerçek **Medium (M)** kart oranlarında (`92px` yükseklik, yatay yerleşim) gösterilecek şekilde düzenlendi.
  6. **Özel Güvenlik Süresi → `Odaya Git` Vurgusu:** Listeden `Odaya Git` butonuna tıklandığında ilgili odadaki hedef cihaz kartının kenarlık rengi (`border-color`) boyut değiştirmeden 4 kez yanıp sönerek kullanıcıya yerini gösterir.
- **Etkilenen Dosyalar:**
  - `public/admin.html`
  - `public/css/admin.css`
  - `public/js/admin.js`
  - `public/sw.js` (`tekfikir-iot-v90`)
- **Geri Alma (Rollback):** `enhanceNumberInputs` ve `.is-highlight-pulse` blokları geri alınabilir.

---

## [2026-12-09 00:46] — `/admin` 3 Kartlı Sıcak Dock Sidebar ve Kompakt Yan Yana Form Düzeni
- **Özet:**
  1. **3 Kartlı Dock Sidebar (`admin.html`, `admin.css`, `admin.js`):** Üstteki soğuk/ayrı topbar kaldırılıp referans tasarıma uygun olarak sol kenarda **1) Marka Kartı (`TEK FİKİR • IOT SYSTEMS • V1.0 | 2026`)**, **2) 4 Renkli Hızlı Aksiyon Kutusu (`Dashboard`, `ESP32`, `Widget`, `Çıkış`)** ve **3) Ana Navigasyon Kartı** oluşturuldu.
  2. **Sıcak Menü ve Sağ Numara Kutucukları:** Canlı camgöbeği (`#22d3ee`) bölüm başlıkları, çerçevesiz temiz pasif satırlar, aktif satırda yumuşak vurgulu çerçeve ve sağda büyütülmüş **`5px` radiuslu**, standart **`Plus Jakarta Sans` (`--font-sans` + `tabular-nums`)** fontlu numara kutucukları (`.admin-pill-mini`) uygulandı.
  3. **Yan Yana Kompakt Form Alanları:** Widget Yönetimi (2'li / 3'lü / 4'lü satırlar), Senaryo Düzenleme (`Senaryo Adı` + `Kısa Açıklama`), Oda Sensörleri (`2×2` dengeli form) ve Güvenlik Süresi panellerindeki gereksiz tek satıra uzayan form alanları taşma ve kırpılma olmadan yan yana hizalandı.
- **Etkilenen Dosyalar:**
  - `public/admin.html`
  - `public/css/admin.css`
  - `public/js/admin.js`
  - `public/sw.js` (`tekfikir-iot-v89`)
- **Geri Alma (Rollback):** `admin.html`, `admin.css` ve `admin.js` bir önceki commit durumuna döndürülebilir.

---

## [2026-12-09 00:37] — Hava Durumu Konum Bulucu: Türkiye İl/İlçe Tam Desteği (Nominatim)
- **Özet:** `src/services/weatherService.js` içindeki `searchWeatherLocations` fonksiyonu **OpenStreetMap Nominatim** öncelikli (+ Open-Meteo yedekli) hale getirildi. Böylece *"Aydın Efeler"*, *"Efeler"*, *"Aydın Nazilli"* gibi tüm Türkiye ilçe ve mahalleleri doğru `İl, İlçe` etiketi ve kesin koordinatlarıyla listeleniyor.
- **Etkilenen Dosyalar:**
  - `src/services/weatherService.js`
- **Geri Alma (Rollback):** `searchWeatherLocations` içindeki Nominatim bloğu kaldırılarak yalnızca Open-Meteo bırakılabilir.

---

## [2026-12-09 00:24] — 77 İkonlu Arama/Kategori Seçici + `/admin` Widget Yönetimi & Sensör Kalibrasyonu
- **Özet:**
  1. **Genişletilmiş İkon Kütüphanesi (`public/js/icons.js`):** Harici CDN kullanmadan 77 adet tek renk (monokrom flat) SVG ikon ve 6 kategori (`Işık & Güç`, `İklim & Perde`, `Atölye`, `Teknoloji`, `Güvenlik`, `Odalar`) eklendi. `/admin` içindeki tüm ikon seçicilere anlık metin arama, kategori filtre butonları ve seçili ikon adı rozeti eklendi.
  2. **Widget Yönetimi (`/admin` → `Widget Yönetimi`):**
     - **Hava Durumu:** Konum adı, Enlem/Boylam (`lat`/`lon`), saat dilimi, yenileme sıklığı (`10–60 dk`), Open-Meteo şehir/ilçe koordinat bulucu (`/api/admin/weather/geocode`) ve **`Canlı Test Et`** (`/api/admin/weather/preview`).
     - **Saat & Zaman Sayacı:** Sunucu saati (NTP) veya tarayıcı saati senkronu, saat dilimi, 24/12 saat biçimi, saniye gösterimi, sayaç bitiş sesi, ince saat ofseti (`±dk`) ve özelleştirilebilir hızlı sayaç süreleri.
     - **Sıcaklık Kadranı & Oda Kalibrasyonu:** Kadran ölçek aralığı (`minTemp`–`maxTemp`), Serin/İdeal/Sıcak renk eşikleri ve her oda için bağımsız **`Sıcaklık (±°C)` / `Nem (±%)`** ofset kalibrasyonu (canlı sonuç önizlemeli).
  3. **Canlı Dashboard Entegrasyonu:** `widgets.js`, `state.js` ve `app.js` güncellenerek yapılan widget ve kalibrasyon değişikliklerinin tüm açık dashboard ekranlarına (hem iklim kadranına hem oda üst bilgi bandına) anında yansıması sağlandı.
- **Etkilenen Dosyalar:**
  - `public/js/icons.js`
  - `src/services/weatherService.js`
  - `src/state/stateManager.js`
  - `server.js`
  - `public/js/widgets.js`, `public/js/state.js`, `public/js/app.js`
  - `public/admin.html`, `public/js/admin.js`, `public/css/admin.css`
  - `public/sw.js` (`tekfikir-iot-v88`)
- **Geri Alma (Rollback):** `settings.widgets` ve `sensorCalibration` alanları isteğe bağlıdır; önceki sürüme dönüldüğünde varsayılan değerlerle sorunsuz çalışır.

---

## [2026-12-09 00:15] — `/admin` Tam Genişlikli Yan Yana 2 Sütunlu Grid Yerleşimi
- **Özet:** Geniş ekranlarda sağ tarafta oluşan boşlukları kaldırmak için `max-width: 920px` kısıtı kaldırıldı ve tüm yönetim sayfaları taşma/kırpılma olmadan yan yana 2 sütunlu duyarlı düzene (`<= 1180px` altında tek sütuna düşen) geçirildi:
  - **Cihaz Ekle / Düzenle:** Sol sütunda `1. Temel Bilgiler & İkon`, sağ sütunda `2. ESP32 Donanım Bağlantısı` + `3. Dashboard Görünümü & Güvenlik Süresi`, altta tam genişlikli kaydet çubuğu.
  - **Oda Ayarları & Yeni Oda:** Sol sütunda `1. Oda Kimliği & İkon`, sağ sütunda `2. Oda Widget Kartları` (+ Tehlikeli Bölge).
  - **Oda → Cihazlar:** 2 sütunlu cihaz kartları ızgarası (`.admin-devices-grid`).
  - **Oda → ESP32 & Sensörler:** Solda bağlı ESP32 kartı, sağda oda sensörleri (`.admin-hw-split`).
  - **ESP32 Modülleri:** Otomatik 2–3 sütunlu dengeli ızgara (`repeat(auto-fill, minmax(400px, 1fr))`).
- **Etkilenen Dosyalar:**
  - `public/css/admin.css`
  - `public/js/admin.js`
  - `public/sw.js` (`tekfikir-iot-v87`)
- **Geri Alma (Rollback):** `.admin-steps-grid`, `.admin-devices-grid` ve `.admin-hw-split` blokları tek sütuna geri döndürülebilir.

---

## [2026-12-09 00:12] — `/admin` Paneli Sadeleştirme, Sekmeli Oda Düzeni ve Adım Adım Rehberli Formlar
- **Özet:** Mevcut görsel estetik ve koyu frosted-glass tasarım dili korunarak tüm `/admin` sayfaları 3 ay sonra dahi ilk bakışta anlaşılacak şekilde yeniden düzenlendi:
  1. **Oda Sayfaları (3 Net Sekme):** Oda bilgileri, cihaz listesi ve ESP32/sensörler üst üste yığılmak yerine **`Cihazlar`**, **`ESP32 & Sensörler`** ve **`Oda Ayarları`** sekmelerine ayrıldı; `Odayı Sil` ayrı bir **Tehlikeli Bölge** bloğuna izole edildi.
  2. **Cihaz Ekle / Düzenle & Yeni Oda (Numaralı Adımlar):** Formlar `1 • 2 • 3` numaralı bölümlere (Temel Bilgiler → ESP32 Donanım Bağlantısı → Görünüm & Güvenlik) ve sabit alt kaydet çubuğuna taşındı; 2 butonlu donanım seçici `.segment-group.is-cols-2` ile tam simetrik hale getirildi.
  3. **ESP32 Modülleri, Hızlı Senaryolar & Güvenlik Süresi:** Her sayfanın üstüne 1 satırlık "Nasıl Kullanılır / Adım Akışı" rehber şeridi eklendi; donanım hareket günlüğü kapalı akordeon (`<details>`) içine alınarak sayfa sadeleştirildi.
- **Etkilenen Dosyalar:**
  - `public/js/admin.js`
  - `public/css/admin.css`
  - `public/sw.js` (`tekfikir-iot-v86`)
- **Geri Alma (Rollback):** `public/js/admin.js` ve `public/css/admin.css` bir önceki commit durumuna döndürülebilir.

---

## [2026-12-08 23:54] — Faz 4.1: `/admin` ESP32 Modül Yönetimi, Canlı UDP Keşif, Pin Çakışma Kilidi ve `docs/` Düzenlemesi
- **Özet:**
  1. Tüm `.md` dokümanları (`SYSTEM_PLAN_AND_RULES.md`, `ESP32_HARDWARE_ARCHITECTURE_PLAN.md`, `WOL_PC_ARCHITECTURE_PLAN.md`, `CHANGELOG.md`) `docs/` klasörüne taşındı ve `docs/README.md` indeksi oluşturuldu.
  2. `src/services/esp32Manager.js` eklendi: Kart bazlı güvenli GPIO profilleri (`ESP32 C3 MINI`, `ESP32 WROOM 32D`, `ESP32-S3 MINI`), yerel ağ canlı UDP keşif dinleyicisi (`UDP :3005`), 60 sn tarama/eşleştirme penceresi, sanal kart simülasyonu, canlı/temsili LED & pin testi, konfigürasyon gönderimi (`Karta Gönder`) ve OTA ilerleme yönetimi.
  3. `src/state/stateManager.js` ve `server.js` güncellendi: Cihaz başına donanım bağlantısı (`GPIO` / `PCF8574` / `MCP23017`, duvar anahtarı, `activeLow`, `bootState`), oda sensörleri (`SHT31`, `DHT22`, `MQ-2`, `ACS712`, `Radar`), sunucu + arayüz seviyesinde pin çakışma engeli ve `/api/admin/esp32/*` uçları eklendi.
  4. `/admin` paneline (`public/admin.html`, `public/js/admin.js`, `public/css/admin.css`) **ESP32 Modülleri** sekmesi, cihaz düzenleme ekranına sade & hata korumalı **"Donanım Bağlantısı (ESP32)"** bölümü ve oda ekranına sensör yönetimi eklendi.
  5. Gerçek `ESP32-C3 Mini` ile anında canlı tarama ve LED/pin testi için harici kütüphanesiz `firmware/esp32-c3-test/` (`esp32-c3-test.ino`, `platformio.ini`, `README.md`) oluşturuldu.
- **Etkilenen Dosyalar:**
  - `docs/README.md` (yeni), `docs/*.md` (taşındı)
  - `src/services/esp32Manager.js` (yeni)
  - `src/state/stateManager.js`
  - `src/ws/wsHandler.js`
  - `server.js`
  - `public/admin.html`, `public/js/admin.js`, `public/css/admin.css`, `public/sw.js` (`tekfikir-iot-v85`)
  - `firmware/esp32-c3-test/*` (yeni)
- **Geri Alma (Rollback):** `esp32Manager.js` ve `firmware/esp32-c3-test/` kaldırılıp `server.js`, `stateManager.js`, `wsHandler.js` ve `/admin` dosyalarındaki ESP32 blokları geri alınabilir.

---

## [2026-12-08 23:44] — ESP32 Donanım, Kurulum & Yönetim Mimari Planı Eklendi
- **Özet:** ESP32 Ana Merkez + Mini Merkezler (ESP-NOW), dinamik `/admin` pin/kanal yönetimi, I2C genişletici (`PCF8574`/`MCP23017`) ve sensör (`ADS1115`, `MQ-2`, `ACS712`, radar, sıcaklık/nem) desteği, Edge güvenlik refleksleri, Tailscale erişim ayrımı ve isteğe bağlı Wi-Fi OTA kararları sadeleştirilmiş 4 alt fazlı plan olarak kayıt altına alındı.
- **Etkilenen Dosyalar:**
  - `ESP32_HARDWARE_ARCHITECTURE_PLAN.md` (yeni)
  - `SYSTEM_PLAN_AND_RULES.md` (Faz 4 referansı güncellendi)
- **Geri Alma (Rollback):** `ESP32_HARDWARE_ARCHITECTURE_PLAN.md` silinebilir ve `SYSTEM_PLAN_AND_RULES.md` Faz 4 satırı eski haline döndürülebilir.

---

## [2026-12-08 23:14] — Senaryo Modalı Kapandıktan Sonra Ana Dashboard Ekranına Yönlendirme
- **Özet:** Senaryo tamamlanıp modal otomatik (5 sn sonra) veya elle kapatıldığında sayfa artık senaryo listesinde kalmadan doğrudan ana dashboard odasına (`hub-main` / ilk oda) yönlendirilir.
- **Etkilenen Dosyalar:**
  - `public/js/components.js`
  - `public/sw.js` (`tekfikir-iot-v84`)
- **Geri Alma (Rollback):** `closeSceneExecModal` içindeki `store.setFilter(firstSpaceId)` bloğu kaldırılabilir.

---

## [2026-12-08 23:12] — Mobil Senaryo Modalı Hayalet Tıklama (Ghost Click) Düzeltmesi
- **Özet:** `components.js` içindeki `pointerdown` olayında kalan fazladan `openSceneExecModal` çağrısı kaldırıldı; modal artık yalnızca `click` olayında açılır ve açılış sonrası 250ms arka plan tıklama koruması (`sceneModalOpenedAt`) eklendi. Böylece mobilde ilk dokunuşta açılıp anında kapanma sorunu giderildi.
- **Etkilenen Dosyalar:**
  - `public/js/components.js`
  - `public/sw.js` (`tekfikir-iot-v83`)
- **Geri Alma (Rollback):** `sceneModalOpenedAt` kontrolü kaldırılabilir.

---

## [2026-12-08 23:10] — Senaryo Modalı: 5 sn Otomatik Kapanış ve Başlat Butonu Tipografi/Simetri İyileştirmesi
- **Özet:**
  1. Senaryo tamamlandıktan sonra **`TAMAMLANDI • 5 SN SONRA KAPANIYOR`** canlı geri sayımı başlar ve 5 saniye sonunda modal penceresi otomatik kapanır.
  2. Başlat/geri sayım/iptal/tamamlandı butonunun tüm metinleri büyük harfe (`SENARYOYU BAŞLAT`, `İPTAL ET`, `TAMAMLANDI`) geçirildi ve okunurluk için koyu tonda `text-shadow` eklendi.
  3. Soldaki ikonlar `30×30px` gömülü yarı saydam kutucuk (`.scene-start-icon-box`) içine alındı ve buton içeriği dikeyde tam simetrik (`line-height: 1`, `align-items: center`) hizalandı.
- **Etkilenen Dosyalar:**
  - `public/js/components.js`
  - `public/css/components.css`
  - `public/sw.js` (`tekfikir-iot-v82`)
- **Geri Alma (Rollback):** `startSceneAutoCloseCountdown` çağrısı ve `.scene-start-icon-box` kapsayıcısı geri alınabilir.

---

## [2026-12-08 23:06] — Cihaz Değişikliğinde Aktif Senaryo Temizleme ve 5 sn Başlatma Geri Sayımı
- **Özet:**
  1. Herhangi bir odadan tekil cihaz veya toplu oda değişikliği yapıldığında `public/js/state.js` tarafında `activeScene` anında `null` yapılarak **Senaryolar** sayfasındaki aktif senaryo kartı ve sol menü vurgusu temizlenir.
  2. Senaryo Çalıştırma Modalı'ndaki **`Senaryoyu Başlat`** butonuna basıldığında işlem anında başlamaz; buton içinde ilerleme dolgusuyla birlikte **5'ten geriye sayım (`5 → 4 → 3 → 2 → 1`)** başlar. 5 saniye dolunca sıralı tetikleme başlar; geri sayım sırasında butona tekrar basılırsa işlem anında iptal edilir.
- **Etkilenen Dosyalar:**
  - `public/js/state.js`
  - `public/js/components.js`
  - `public/css/components.css`
  - `public/sw.js` (`tekfikir-iot-v81`)
- **Geri Alma (Rollback):** `SCENE_PRE_COUNTDOWN_SEC` kaldırılarak `beginSceneSequentialSteps` doğrudan çağrılabilir.

---

## [2026-12-08 23:02] — Senaryo Çalıştırma Modalı ve Sıralı Cihaz Kartı Akışı
- **Özet:**
  1. Senaryo kartlarına tıklandığında kart üstünde geri sayım başlatmak yerine özel **Senaryo Çalıştırma Modalı** (`#scene-exec-modal`) açılacak şekilde güncellendi.
  2. Modalın en üstüne büyük **`Senaryoyu Başlat`** (çalışırken **`İptal Et (X / Y)`**, bitince **`Tamamlandı`**) butonu, altına ise senaryoya dahil (ve `Diğerlerini Kapat` modunda etkilenecek) cihazların oda içindeki gerçek `.device-card` görünümleriyle canlı listesi yerleştirildi.
  3. **Başlat** butonuna basıldığında tüm cihazlar tek tek sırasıyla (her kart kendi yeşil açılış / kırmızı kapanış dairesel geri sayım halkasıyla) işlenir ve her kart kapandığında/açıldığında modal içindeki cihaz kartı oda içindekiyle birebir canlı güncellenir.
- **Etkilenen Dosyalar:**
  - `public/index.html`
  - `public/js/components.js` (`openSceneExecModal`, `startSceneSequentialRun`, `patchDeviceCard` çoklu DOM desteği)
  - `public/css/components.css` (`.scene-exec-*` stilleri)
  - `public/sw.js` (`tekfikir-iot-v80`)
- **Geri Alma (Rollback):** `[data-scene-card]` tıklaması eski `triggerSceneWithSafety` davranışına döndürülebilir.

---

## [2026-12-08 22:55] — Senaryo Kartı Uygulama Senkronizasyonu ve Canlı Güncelleme Düzeltmesi
- **Özet:**
  1. `state.js` içindeki `syncSnapshotDiff` fonksiyonu `activeScene` ve `scenes` / `widgets` değişikliklerini fark edecek şekilde güncellendi; senaryo uygulandığında cihaz durumları değişmese dahi `scene:updated` olayı tetiklenerek kart anında aktif duruma geçer ve bildirim (toast) gösterir.
  2. `components.js` içindeki düzenleme modu dalında kalan fazladan `sceneCard` kontrolü temizlendi.
- **Etkilenen Dosyalar:**
  - `public/js/state.js`
  - `public/js/app.js`
  - `public/js/components.js`
  - `public/sw.js` (`tekfikir-iot-v79`)
- **Geri Alma (Rollback):** `scene:updated` olayı ve `scenes` imza kontrolü `state.js` ve `app.js` içinden geri alınabilir.

---

## [2026-12-08 22:52] — Senaryo Kartı Eski `.scene-card` CSS Çakışması Düzeltmesi
- **Özet:** Senaryo kartlarındaki eski `.scene-card` sınıfı kaldırılarak `align-items: center` çakışması giderildi; senaryo kartları artık normal cihaz kartlarıyla birebir aynı tam genişlikli iç hizalamada (`.device-card[data-type="scene"]`) render ediliyor.
- **Etkilenen Dosyalar:**
  - `public/js/components.js`
  - `public/sw.js` (`tekfikir-iot-v78`)
- **Geri Alma (Rollback):** Kart sınıfına `scene-card` geri eklenebilir.

---

## [2026-12-08 22:50] — Sidebar Senaryolar Sayfası Filtre Düzeltmesi
- **Özet:** `public/js/app.js` içindeki filtre sıfırlama kontrolüne `store.activeFilter !== 'scenes'` istisnası eklenerek sol menüden **Senaryolar** butonuna tıklandığında sayfanın açılmaması hatası giderildi.
- **Etkilenen Dosyalar:**
  - `public/js/app.js`
  - `public/sw.js` (`tekfikir-iot-v77`)
- **Geri Alma (Rollback):** `store.activeFilter !== 'scenes'` satırı kaldırılabilir.

---

## [2026-12-08 22:48] — Daraltılmış Sol Menüde Numara Rozeti Kırpılma Düzeltmesi
- **Özet:** Daraltılmış sidebar (`.app-shell.is-collapsed`) içinde `.sidebar-scroll` kapsayıcısına `width: 100%` eklenerek sağ üstteki `.nav-badge` numara kutucuklarının sağdan kırpılması giderildi.
- **Etkilenen Dosyalar:**
  - `public/css/base.css`
  - `public/sw.js` (`tekfikir-iot-v76`)
- **Geri Alma (Rollback):** `.app-shell.is-collapsed .sidebar-scroll` içindeki `width: 100%` satırı kaldırılabilir.

---

## [2026-12-08 22:43] — Admin Tam Satır Tıklama ve Dashboard Tekil Senaryolar Sayfası
- **Özet:**
  1. `/admin` senaryo cihaz seçim listesinde üst/alt boşluklar dahil tüm `.scene-device-row` satır alanı tıklanabilir hale getirildi (sağdaki kontrol butonları/slider/sıcaklık alanı tıklandığında satır seçimi bozulmaz) ve hover vurgusu eklendi.
  2. Dashboard sol sidebar'ındaki çoklu senaryo listesi yerine odaların altında tek bir **`Senaryolar`** sayfası butonu (`data-filter="scenes"`) eklendi.
  3. **`Senaryolar`** sayfasına tıklandığında tüm kayıtlı senaryolar normal cihaz kartlarıyla birebir aynı ızgara (`.devices-grid`) ve kart standardında (`.device-card`, `86px`, ikon kutusu, sağ güç butonu ve dairesel iptal edilebilir güvenlik geri sayım halkası) açılır.
- **Etkilenen Dosyalar:**
  - `public/css/admin.css`, `public/js/admin.js`
  - `public/index.html`, `public/js/app.js`, `public/js/components.js`, `public/css/components.css`
  - `public/sw.js` (`tekfikir-iot-v75`)
- **Geri Alma (Rollback):** `renderNavigation` içindeki `data-filter="scenes"` butonu kaldırılıp `v72` sidebar senaryo listesine dönülebilir.

---

## [2026-12-08 22:36] — Admin İki Sütunlu Yan Yana Düzen ve Senaryo Cihaz Satırı Standardizasyonu
- **Özet:**
  1. `/admin` sayfalarındaki (Oda Bilgileri + Odadaki Cihazlar, Senaryo Bilgileri + Cihaz Seçimi, Güvenlik Süresi + Özel Cihazlar) alt alta uzanan bloklar geniş ekranlarda **iki sütunlu yan yana düzene (`.admin-split-layout`)** geçirildi: solda sabitlenen (`sticky`) form paneli, sağda geniş içerik/cihaz listesi yer alır; tek formlu sayfalar `max-width: 860px` ile dengelendi.
  2. Senaryo cihaz seçim listesindeki aktif ve pasif tüm satırlar aynı yükseklikte (`min-height: 58px`) sabitlendi, satır başlık/ikon/etiket puntoları büyütüldü (`0.92rem`).
  3. Klima (`Soğut / Isıt / Nem / Oto`, `°C` kutusu), `Aç / Kapa` ve `Radar` kontrol kutuları `38px` standart dış yüksekliğe büyütüldü; tarayıcı sayı okları gizlenerek tüm kutucuk içindeki metin ve rakamlar dikey/yatay birebir ortalandı.
- **Etkilenen Dosyalar:**
  - `public/css/admin.css`
  - `public/js/admin.js`
  - `public/sw.js` (`tekfikir-iot-v74`)
- **Geri Alma (Rollback):** `.admin-split-layout` kapsayıcıları ve `min-height: 58px` satır kuralı geri alınabilir.

---

## [2026-12-08 22:30] — Admin Paneli: Modal Yerine Tam Sayfa Ekleme/Düzenleme Görünümleri
- **Özet:**
  1. `/admin` panelindeki **Yeni Oda Ekle**, **Cihaz Ekle / Düzenle** ve **Senaryo Oluştur / Düzenle** formları dar açılır modal penceresinden çıkarılarak ana çalışma alanı (`#admin-main`) içinde tam genişlikte açılan bağımsız sayfa görünümlerine dönüştürüldü (`← Geri` navigasyonlu).
  2. Senaryo formunda iç içe çift kaydırma çubuğu (`.scene-device-picker` sabit yükseklik sınırı) kaldırılarak **Senaryo Bilgileri** ve **Cihaz Seçimi & Hedef Değerler** iki ferah kart halinde sayfa akışına yerleştirildi.
  3. Kullanılmayan `#admin-modal-backdrop` katmanı `admin.html` içinden temizlendi.
- **Etkilenen Dosyalar:**
  - `public/admin.html`
  - `public/css/admin.css`
  - `public/js/admin.js`
  - `public/sw.js` (`tekfikir-iot-v73`)
- **Geri Alma (Rollback):** `subView` sayfa yönlendirmesi yerine modal kapsayıcısı geri eklenebilir.

---

## [2026-12-08 22:25] — Dinamik Hızlı Senaryolar Sistemi (Admin Yönetimi + Sol Sidebar)
- **Özet:**
  1. **Backend & Kalıcı Depolama:** `stateManager.js` ve `server.js` içine tam CRUD destekli (`/api/admin/scenes`, `/api/admin/scenes/:id`, `/api/admin/scenes-order`) dinamik hızlı senaryo motoru eklendi ve `data/admin-config.json` ile kalıcı hale getirildi.
  2. **Akıllı Uygulama & Koruma:** Her senaryo seçilen cihazlara türüne özel hedef değerleri uygular (`Anahtar/WOL`: Aç/Kapa, `Dimmer/Perde/Fan`: Aç + % veya Kapa, `Klima`: Aç + °C + Mod veya Kapa, `Radar`: Oto / Sürekli Açık / Kapalı). `Seçilmeyen diğerlerini kapat` modunda seçilmemiş `wol` cihazları korunur, `radar` sensörler `Otomatik` beklemede kalır.
  3. **Admin Paneli (`/admin`):** Sol menüde **Sistem → Hızlı Senaryolar** bölümü eklendi; tüm odalardan cihaz seçimi, oda bazlı toplu seçim, hedef değer ayarı, kapsam seçimi, güvenlik geri sayımı, renk/ikon seçimi ve sıralama (`↑/↓`) desteği sunuldu.
  4. **Dashboard Sol Sidebar:** Odaların altında ince ayırıcıyla **SENARYOLAR** bölümü eklendi; her senaryo kendi ikonu/rengiyle görünür, daraltılmış sidebar moduna tam uyar ve tıklanınca iptal edilebilir güvenlik geri sayımıyla çalışır.
- **Etkilenen Dosyalar:**
  - `config/spaces.config.js`
  - `src/state/stateManager.js`
  - `server.js`
  - `public/admin.html`, `public/css/admin.css`, `public/js/admin.js`
  - `public/index.html`, `public/css/base.css`, `public/js/components.js`
  - `public/sw.js` (`tekfikir-iot-v72`)
- **Geri Alma (Rollback):** `public/index.html` içindeki `#sidebar-scenes-section` bölümü ve `/api/admin/scenes` rotaları kaldırılarak eski sabit `SCENES_CONFIG` yapısına dönülebilir.

---

## [2026-12-08 18:48] — Radar Mod Kutucuğu Sabit Genişlik
- **Özet:** `.radar-mode-toggle` kutucuğuna sabit genişlik (`96px`, mobilde `88px`, `S`/dar kartta `78px`) ve yatay ortalama eklendi; `OTOMATİK` ↔ `MANUEL` geçişinde kutucuk artık daralıp genişlemez.
- **Etkilenen Dosyalar:**
  - `public/css/caomponents.css`
  - `public/sw.js` (`tekfikir-iot-v71`)
- **Geri Alma (Rollback):** `.radar-mode-toggle` üzerindeki `width` kuralı kaldırılabilir.

---

## [2026-12-08 18:46] — Radar Mod Kutucuğu Etiketleri Büyük Harf (`OTOMATİK` / `MANUEL`)
- **Özet:** Radar sensör kartındaki mod seçici kutucuğun metinleri **`OTOMATİK`** ve **`MANUEL`** olarak büyük harfe geçirildi.
- **Etkilenen Dosyalar:**
  - `public/js/components.js`
  - `public/sw.js` (`tekfikir-iot-v70`)
- **Geri Alma (Rollback):** `OTOMATİK` / `MANUEL` metinleri `Otomatik` / `Manuel` olarak geri çevrilebilir.

---

## [2026-12-08 18:44] — Radar Sensör Kartı: Sağda Güç Butonu + Başlık Altında Tekil Oto/Manuel Kutucuğu
- **Özet:**
  1. Radar sensörlü aydınlatma (`radar`) kartı standart sağdaki Aç/Kapa (`⏻`) güç butonuna döndürüldü.
  2. Başlığın hemen altına tek bir tıklanabilir **`Otomatik` / `Manuel`** kutucuğu (`.radar-mode-toggle`, `24px` yükseklik) yerleştirildi; tıklanınca anında `Otomatik ↔ Manuel` geçişi yapar.
  3. Başlık (`~18px`) + boşluk (`4px`) + mod kutucuğu (`24px`) toplam yüksekliği solundaki `48px` (mobilde `42px`) ikon kutusuyla birebir hizalandı ve yüksekliğini aşmayacak şekilde sınırlandı.
- **Etkilenen Dosyalar:**
  - `public/js/components.js`
  - `public/css/components.css`
  - `public/sw.js` (`tekfikir-iot-v69`)
- **Geri Alma (Rollback):** `.radar-mode-toggle` bloğu kaldırılıp bir önceki `v68` sürümüne dönülebilir.

---

## [2026-12-08 18:40] — Radar Sensörlü Lamba İçin Özel 2 Satırlı 3 Konumlu Seçici Kart Tasarımı
- **Özet:**
  1. Radar sensörlü aydınlatma (`radar`) kartı standart tek satırlı anahtar düzeninden ayrılarak kendi işlevine uygun **2 satırlı özel kart yapısına** (`.radar-card`) geçirildi.
  2. **Üst Satır:** Kısaltma olmadan tam cihaz adı + küçük ikon kutusu ve sağda canlı durum göstergesi (`● Sensör Aktif` / `● Hareket • Açık` / `● Sürekli Açık` / `○ Kapalı`).
  3. **Alt Satır:** Tam genişlikte gömülü donanım tarzı **3 konumlu seçici ray** (`📡 Otomatik` | `💡 Açık` | `⏻ Kapalı`) — aktif konuma göre turkuaz, amber veya nötr satin-emboss vurgu verir; `L` boyutta geniş buton + açık kalma süresi satırı, `S` boyutta kompakt ikonlu 3'lü seçici olarak uyarlanır.
- **Etkilenen Dosyalar:**
  - `public/js/components.js`
  - `public/css/components.css`
  - `public/sw.js` (`tekfikir-iot-v68`)
- **Geri Alma (Rollback):** `buildDeviceCardHTML` içindeki `if (device.type === 'radar')` özel kart dalı kaldırılıp standart kart şablonuna dönülebilir.

---

## [2026-12-08 18:34] — Radar Sensörlü Lamba Kartı İçin Dokunmatik OTO / MAN Butonu
- **Özet:**
  1. Radar sensörlü aydınlatma (`radar`) kartındaki küçük `MANUEL / OTO` alt rozeti kaldırılarak sağdaki güç (`⏻`) butonunun hemen yanına parmak dostu **`50×44px`** dokunmatik **`[📡 OTO / MAN]`** modu değiştirme butonu (`.radar-auto-btn`) yerleştirildi.
  2. Otomatik sensör modunda buton parlak turkuaz emboss (`OTO`), manuel modda koyu gömülü (`MAN`) görünür; `S` boyutta ve dar konteynerlerde (`<= 205px`) sağ üstte kompakt ikili yerleşime geçer.
- **Etkilenen Dosyalar:**
  - `public/js/components.js`
  - `public/css/components.css`
  - `public/sw.js` (`tekfikir-iot-v67`)
- **Geri Alma (Rollback):** `.radar-right-controls` bloğu kaldırılıp alt satırdaki `.radar-mode-chip` rozetine dönülebilir.

---

## [2026-12-08 18:30] — Admin Custom Select Bileşeni ve Radar Sensörlü Aydınlatma (`radar`) Cihaz Türü
- **Özet:**
  1. `/admin` cihaz ekleme/düzenleme modalındaki tüm tarayıcı varsayılan `<select>` menüleri (`Cihaz Türü`, `Kart Boyutu`, `Sağ Kontrol Stili`, `Varsayılan Sensör Modu`) sistem tasarımına tam uyumlu (`8px` radius, koyu satin-gloss yüzey, aktif tik işareti, dış tıklama/`Esc` kapatma) **Custom Select** bileşenine geçirildi.
  2. Vavien / manuel sürekli yakma ile radar sensörlü otomatik çalışma arasında geçiş yapabilen **`radar` (Radar Sensörlü Aydınlatma — Oto / Manuel)** cihaz türü uçtan uca eklendi (`sensorMode: 'auto' | 'manual'`, `motionDetected`, `holdTimeSec: 5–600 sn`).
  3. Dashboard kartlarında `radar` için turkuaz (`#14b8a6`) otomatik sensör şeridi ve amber manuel şeridi, alt satırda tek dokunuşla **`OTO` ↔ `MANUEL`** geçiş rozeti, güç butonuna basıldığında manuel geçersiz kılma ve **L** boyutunda **`Sensör (Oto)` · `Sürekli Açık` · `Kapalı`** 3'lü kontrol çubuğu eklendi.
  4. `public/js/icons.js` ikon kataloğuna monokrom flat `radar` ve `chevronDown` ikonları eklendi.
- **Etkilenen Dosyalar:**
  - `public/js/icons.js`
  - `src/state/stateManager.js`
  - `public/js/devicePrefs.js`
  - `public/js/components.js`
  - `public/css/components.css`
  - `public/js/admin.js`
  - `public/css/admin.css`
  - `public/sw.js` (`tekfikir-iot-v66`)
- **Geri Alma (Rollback):** `ALLOWED_DEVICE_TYPES` içinden `'radar'` çıkarılıp `admin.js` içindeki Custom Select yerine standart `<select>` döndürülebilir.

---

## [2026-12-08 18:19] — Admin Paneli Arka Plan Katman Düzeltmesi ve Oda Bazlı Widget Yönetimi
- **Özet:**
  1. `/admin` panelinde `body::before` duvar kağıdı katmanının `position: static` olan `.admin-shell` üzerine binerek saydam/puslu görünüm oluşturması düzeltildi (`.admin-shell { position: relative; z-index: 1; }` ve `.admin-body::before { opacity: 0.22; }`).
  2. Sadece Master odaya sabit olan widget kartları (**Saat & Tarih**, **Sıcaklık & Nem Kadranı**, **Haftalık Hava Durumu**) artık her oda için ayrı ayrı açılıp kapatılabilir hale getirildi (`space.widgets`).
  3. `/admin` panelindeki **Oda Bilgileri** ve **Yeni Oda Ekle** formlarına **Oda Widget'ları** seçicisi eklendi; seçilen widget'lar anında ilgili odada görünüyor ve Düzenleme Modu'nda boyut/sıra özelleştirmesi her odada çalışıyor.
- **Etkilenen Dosyalar:**
  - `public/css/admin.css` (`.admin-shell` z-index düzeltmesi + `.widget-picker-grid` stilleri)
  - `src/state/stateManager.js` (`space.widgets` doğrulama, varsayılan Master uyumluluğu, `createSpace` / `updateSpace`)
  - `public/js/widgets.js` (`getWidgetsForSpace`, tüm odalar için `patchMountedClimateGauge` ve `patchMountedWeatherWidget`)
  - `public/js/components.js` (`getWidgetsForSpace(space)`)
  - `public/js/admin.js` (`WIDGET_CATALOG`, `buildWidgetPickerHTML`, `bindWidgetPickers`)
  - `public/sw.js` (`tekfikir-iot-v65`)
- **Geri Alma (Rollback):** `public/css/admin.css` içindeki `.admin-shell` z-index satırı ve `space.widgets` kontrolü geri alınarak widget'lar yalnızca `hub-main` odasına döndürülebilir.

---

## [2026-12-05 18:45] — Bilgisayar & Sunucu (WOL) Mimari ve Canlıya Geçiş Planı Kaydedildi
- **Özet:**
  1. Bilgisayar ve sunucu (`wol`) cihazları için onaylanan uçtan uca mimari, durum makinesi (`wolStatus`), hibrit kontrol yöntemleri (`Ajan / SSH / Ping / Simülasyon`), güvenlik tasarımı ve canlıya geçiş kontrol listesi proje kök dizinine `WOL_PC_ARCHITECTURE_PLAN.md` olarak kaydedildi.
  2. `SYSTEM_PLAN_AND_RULES.md` yol haritasına bir sonraki öncelik (`Faz 3.5`) olarak eklendi.
- **Etkilenen Dosyalar:**
  - `WOL_PC_ARCHITECTURE_PLAN.md` (yeni)
  - `SYSTEM_PLAN_AND_RULES.md`
- **Geri Alma (Rollback):** `WOL_PC_ARCHITECTURE_PLAN.md` silinip `SYSTEM_PLAN_AND_RULES.md` içindeki `Faz 3.5` satırı kaldırılabilir.

---

## [2026-12-05 18:35] — Master Odaya Temsili WOL Bilgisayar (`Çalışma PC`) Eklendi
- **Özet:**
  1. Master odaya (`hub-main`) **Sunucu WOL** kartının yanına temsili **`Çalışma PC`** (`master-pc-wol`, `type: 'wol'`, `icon: 'monitor'`, `on: false`, `macAddress: 'A4:BB:6D:1F:82:0C'`) cihazı eklendi.
  2. Böylece Master odada `wol` kartlarının hem **Çevrimiçi** (`Sunucu WOL`) hem **Çevrimdışı** (`Çalışma PC`) halleri yan yana görülebiliyor.
- **Etkilenen Dosyalar:**
  - `data/admin-config.json`
  - `config/spaces.config.js`
- **Geri Alma (Rollback):** `master-pc-wol` kaydı `data/admin-config.json` ve `config/spaces.config.js` dosyalarından veya `/admin` panelinden silinebilir.

---

## [2026-12-05 18:32] — Bilgisayar / Sunucu (WOL) Cihaz Türü ve Kart Kimliği
- **Özet:**
  1. Yeni **`wol` (Bilgisayar / Sunucu — Wake-on-LAN)** cihaz türü sunucu (`stateManager.js`), yapılandırma (`spaces.config.js`, `admin-config.json`), `/admin` paneli (MAC adresi alanı dahil) ve dashboard kartlarına eklendi; Master odadaki **Sunucu WOL** kartı `wol` türüne geçirildi.
  2. Mevcut cihaz kartı ölçü ve bütünlüğü korunarak `wol` kartları aydınlatmalardan ilk bakışta ayrışacak şekilde tasarlandı: sol kenarda ince durum şeridi (çevrimdışı indigo, çevrimiçi zümrüt yeşil `#22c55e`), **● ÇEVRİMİÇİ / ○ ÇEVRİMDIŞI** canlı LED + `WOL` rozeti, zümrüt yeşil çevrimiçi güç butonu (aydınlatmalardaki sarı yerine) ve `L` boyutunda MAC adresi alt çubuğu.
- **Etkilenen Dosyalar:**
  - `src/state/stateManager.js` (`wol` türü ve `sanitizeMac`)
  - `config/spaces.config.js`, `data/admin-config.json` (`Sunucu WOL` → `type: 'wol'`)
  - `public/js/devicePrefs.js`, `public/js/components.js`, `public/js/admin.js`
  - `public/css/components.css` (`[data-type="wol"]`, `.wol-status-row`, `.wol-led-dot`, `.wol-badge`)
  - `public/sw.js` (`tekfikir-iot-v64`)
- **Geri Alma (Rollback):** `Sunucu WOL` cihazı `type: 'switch'` yapılıp `[data-type="wol"]` CSS kuralları kaldırılabilir.

---

## [2026-12-05 18:28] — Dimmer/Slider/Fan Seviye Ayarının Yalnızca Cihaz Açıkken Aktif Edilmesi
- **Özet:**
  1. Kapalı durumdaki (`!is-on`) veya güvenlik geri sayımındaki (`.is-pending`) dimmer, slider ve fan kartlarında yatay yüzey sürükleme (`pointerdown`) ve alt seviye çubuğu (`input` / `.touch-slider`) devre dışı bırakıldı.
  2. Artık dimmer/slider/fan kartları kapalıyken sürüklenerek açılamaz; önce karta dokunulup güvenlik süresinden geçerek açılır, seviye ayarlama yalnızca cihaz açık durumdayken aktif olur.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`pointerdown` yüzey slider ve `input` alt slider `is-on` kontrolü)
  - `public/css/components.css` (`.device-card:not(.is-on) .touch-slider` pasif görünüm ve `pointer-events: none`)
  - `public/sw.js` (`tekfikir-iot-v63`)
- **Geri Alma (Rollback):** `components.js` içindeki `!card.classList.contains('is-on')` korumaları ve `components.css` içindeki `.device-card:not(.is-on) .touch-slider` kuralı kaldırılabilir.

---

## [2026-12-05 18:11] — Saat Widget'ında Saniye Aralığı, Daha Büyük Saat Tipografisi + Dahili Kronometre & Zaman Sayacı
- **Özet:**
  1. Saat widget'ındaki `.clock-hm` boyutu `3.1rem` → `3.45rem` olarak büyütüldü ve saniyeden önceki iki nokta ile saniye arasına dengeli boşluk (`.clock-sec-wrap` `margin-left: 5px; gap: 4px;`) eklendi.
  2. Saat kartının üstüne **Saat | Kronometre | Sayaç** sekme butonları eklendi:
     - **Kronometre:** `MM:SS .d` hassas sayım, **Başlat/Duraklat/Devam** ve **Sıfırla** kontrolleri; başka sekmeye geçilse de arka planda çalışmaya devam eder (sekmede yeşil çalışma noktası).
     - **Zaman Sayacı:** Hızlı süre butonları (`1dk`, `5dk`, `10dk`, `15dk`, `30dk`), çalışırken ilerleme çubuğu, **Başlat/Duraklat/Sıfırla** kontrolleri ve süre dolduğunda nazik Web Audio uyarı sesi + bildirim toast'ı.
- **Etkilenen Dosyalar:**
  - `public/js/icons.js` (`stopwatch`, `timer`, `play`, `pause` monokrom SVG ikonları)
  - `public/js/widgets.js` (`clockState`, `buildClockInnerHTML`, `handleClockWidgetClick`, `playTimerChime`, `120ms` tick)
  - `public/js/components.js` (`widget-clock` tıklama yönlendirmesi)
  - `public/css/components.css` (büyütülen `.clock-hm`, `.clock-sec-wrap`, `.clock-mode-tabs`, `.clock-presets`, `.clock-tool-btn`)
  - `public/sw.js` (`tekfikir-iot-v62`)
- **Geri Alma (Rollback):** `widgets.js` içindeki kronometre/sayaç sekmeleri kaldırılıp yalnızca saat görünümüne dönülebilir.

---

## [2026-12-05 18:06] — Hava Durumu Üst Bilgi Satırının Dikey Ortalanması
- **Özet:**
  1. `.weather-hero` satırına `flex: 1` eklendi ve `.weather-divider` boşluğu `2px 0 8px` olarak dengelendi; böylece üstteki ikon/derece/nem/şehir satırı kartın üst kenarına yapışmak yerine ayırıcı çizgi ile üst kenar arasında dikey olarak tam ortalandı.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.weather-hero`, `.weather-divider`)
  - `public/sw.js` (`tekfikir-iot-v61`)
- **Geri Alma (Rollback):** `.weather-hero` üzerinden `flex: 1` kaldırılıp `.weather-divider` `margin: 6px 0` değerine döndürülebilir.

---

## [2026-12-05 18:04] — Widget Kartlarına Gerçek Frosted Glass Efekti & Small Hava Durumu Metin Çakışma Düzeltmesi
- **Özet:**
  1. **Gerçek Frosted Glass Widget Yüzeyi:** 3 widget kartı (`.device-card.widget-card`) koyu opak tondan çıkarılarak arka plandaki kobalt/zümrüt duvar kağıdını kırıp parlatan şeffaf frosted-glass yüzeye (`rgba(255,255,255, 0.16 → 0.02)` diyagonal cam yansıması + `rgba(28,52,104, 0.28)` cam dolgu + `backdrop-filter: blur(18px) saturate(160%)` + parlak üst/sol cam kenarlık) geçirildi.
  2. **Small (`S`) Hava Durumu Çakışma Düzeltmesi:** `S` boyutunda ve `<= 315px` dar kartlarda sağ üstteki `• Y: xx° D: xx°` eki gizlenip (zaten alttaki `Bugün` kutusunda yer alır) `.weather-hero-meta` bloğuna `flex: 1; min-width: 0; overflow: hidden;` ve `text-overflow: ellipsis` eklenerek nem oranı (`💧 %xx`) ile şehir adının üst üste binmesi tamamen giderildi.
- **Etkilenen Dosyalar:**
  - `public/js/widgets.js` (`.weather-hero-hl` sarmalayıcısı)
  - `public/css/components.css` (`.device-card.widget-card` frosted glass ve `S` / `@container` hava durumu taşma koruması)
  - `public/sw.js` (`tekfikir-iot-v60`)
- **Geri Alma (Rollback):** `components.css` içindeki `.device-card.widget-card` cam kuralları ve `.weather-hero-hl` gizleme kuralı geri alınabilir.

---

## [2026-12-05 18:00] — Hava Durumu `S / M / L` (2×2 / 3×2 / 4×2) 3 Boyut Seçeneği & Widget'lar İçin Ortak Yarı Saydam Füme Cam Kimliği
- **Özet:**
  1. **Hava Durumu 3 Boyut (`S / M / L`):** Haftalık hava durumu widget'ının boyut sistemi tüm panelle uyumlu biçimde `S (2×2 — 5 gün kompakt)`, `M (3×2 — ara genişlikte 7 gün)` ve `L (4×2 — tam geniş 7 gün, varsayılan)` olarak 3 kademeye çıkarıldı; önceki `xl` kayıtları otomatik `l` olarak eşlenir.
  2. **Widget ↔ Cihaz Kartı Görsel Ayrışması:** 3 widget kartındaki (Saat, Sıcaklık, Hava Durumu) birbirinden farklı renkli/kalın cihaz kartı kutuları kaldırılarak tamamı tek bir sakin **yarı saydam füme cam** (`rgba(10, 18, 38, 0.54 → 0.68)`, `blur(12px)`, ince nötr cam çerçeve, dış gölgesiz) bilgi paneli kimliğine geçirildi; böylece bilgi widget'ları ile basılabilir cihaz kontrol kartları ilk bakışta netçe ayrışır.
- **Etkilenen Dosyalar:**
  - `public/js/widgets.js` (`widget-weather` `S / M / L` boyutları ve araç çubuğu)
  - `public/js/devicePrefs.js` (`xl` → `l` uyumluluk eşlemesi)
  - `public/css/components.css` (`.device-card.widget-card` ortak yarı saydam füme cam yüzeyi ve `.widget-weather-card` `S/M/L` stilleri)
  - `public/sw.js` (`tekfikir-iot-v59`)
- **Geri Alma (Rollback):** `components.css` içinde `.device-card.widget-card` ortak cam stili yerine önceki ayrı renkli widget arka planları ve `L/XL` boyutları geri yüklenebilir.

---

## [2026-12-05 17:49] — Sıcaklık Kadranı Alt Boşluğun Azaltılması, İç Verilerin Büyütülmesi & Gösterge Noktası Parlaklık Yumuşatması
- **Özet:**
  1. Kadran SVG `viewBox` alanı (`0 8 180 154`), yarıçapı (`r="77"`, iç daire `r="60"`) ve konteyneri (`198×170px`) optimize edilerek alt kenardaki fazla boşluk giderildi; içteki durum (`0.84rem`), büyük derece (`3.2rem`), ondalık (`1.32rem`) ve nem (`0.96rem`) değerleri büyütüldü.
  2. Halka üzerindeki aktif sıcaklık noktasının parlama halesi (`r="14"` `0.65` → `r="10"` `0.22`) ve nokta tonu (`#e8f3ff`, `r="5.6"`) yumuşatılarak göz almayan dengeli bir görünüm elde edildi.
- **Etkilenen Dosyalar:**
  - `public/js/widgets.js` (sıkı `viewBox`, büyütülen kadran yarıçapları, yumuşatılan nokta)
  - `public/css/components.css` (`.gauge-wrap`, `.gauge-dot*`, `.gauge-temp*`, `.gauge-humidity`)
  - `public/sw.js` (`tekfikir-iot-v58`)
- **Geri Alma (Rollback):** `widgets.js` ve `components.css` içindeki önceki `viewBox` (`0 0 180 180`) ve `gauge-dot-halo` (`0.65`) değerlerine dönülebilir.

---

## [2026-12-05 17:47] — Sıcaklık Kadranında Kesikli Çizginin Kaldırılması & İç Daireye Hafif Gradient Kenarlık
- **Özet:**
  1. Oda sıcaklığı kadranındaki iç kesikli çizgi (`.gauge-ticks`) kaldırıldı.
  2. Derece yazan iç füme cam daire (`r="57"`) için üst-soldan alt-sağa yumuşak gradient çerçeve (`dialRim`: `#7dd3fc` → `#5eead4` → şeffaf beyaz, `1.5px`) eklendi.
- **Etkilenen Dosyalar:**
  - `public/js/widgets.js` (`gauge-ticks` kaldırıldı, `dialRim` gradient border eklendi)
  - `public/css/components.css` (`.gauge-ticks` kaldırıldı, `.gauge-core-bg` `stroke-width: 1.5`)
  - `public/sw.js` (`tekfikir-iot-v57`)
- **Geri Alma (Rollback):** `widgets.js` ve `components.css` içine `gauge-ticks` yeniden eklenip `dialRim` kaldırılabilir.

---

## [2026-12-05 17:40] — Modern Optik Termostat Kadranı Efektleri & Yerel Space Grotesk Saat Fontu
- **Özet:**
  1. **Saat Fontu:** Yerel `public/fonts/space-grotesk-latin.woff2` (~22 KB, harici CDN yok) eklendi ve `--font-clock` üzerinden Saat widget'ına ince geometrik `Space Grotesk (300 Light)` rakam tipografisi uygulandı.
  2. **Oda Sıcaklık Kadranı Efektleri:** Düz 2B yay görünümü yerine gömülü füme cam merkez kadranı (`.gauge-core-bg`), hassas iç derece çizgileri (`.gauge-ticks`), arkadan aydınlatmalı optik yay ışığı (`.gauge-glow` + `arcGlow` blur), ince cam üstü speküler parıltı (`.gauge-sheen`) ve ışıltılı beyaz gösterge noktası eklendi.
- **Etkilenen Dosyalar:**
  - `public/fonts/space-grotesk-latin.woff2` (yeni yerel WOFF2 saat fontu)
  - `public/css/tokens.css` (`@font-face 'Space Grotesk'`, `--font-clock`)
  - `public/js/widgets.js` (kadran katmanları: `dialCore`, `gauge-ticks`, `gauge-glow`, `gauge-sheen`)
  - `public/css/components.css` (`.clock-hm` Space Grotesk ve optik kadran stilleri)
  - `public/sw.js` (`/fonts/space-grotesk-latin.woff2` önbelleğe eklendi, `tekfikir-iot-v56`)
- **Geri Alma (Rollback):** `tokens.css` içinde `--font-clock` kaldırılıp `widgets.js` / `components.css` içindeki kadran glow/tick katmanları önceki düz yaya döndürülebilir.

---

## [2026-12-05 17:31] — Saat Widget Dikey Ortalama Düzeltmesi & Sıcaklık Halkasına Soğuk→Sıcak Gradient
- **Özet:**
  1. `.device-card[data-size="l"]` kuralının `.widget-clock-card` ve `.widget-gauge-card` üzerindeki `justify-content: center` hizalamasını ezmesi giderildi; Saat ve Yuvarlak Sıcaklık widget'ları kart içinde dikey/yatay tam merkeze oturdu.
  2. Oda sıcaklığı dairesel halkasına (`widget-climate-gauge`) soldan sağa **soğuktan sıcağa** (`#38bdf8` buz mavisi → `#14b8a6` teal → `#22c55e` yeşil → `#f59e0b` amber → `#ef4444` mercan kırmızı) SVG `linearGradient` uygulandı ve arka iz üzerinde hafif (`0.18`) soğuk-sıcak skala ipucu eklendi.
- **Etkilenen Dosyalar:**
  - `public/js/widgets.js` (`tempArcGrad` SVG gradient ve `.gauge-track-tint`)
  - `public/css/components.css` (`.device-card.widget-clock-card[data-size="l"]`, `.device-card.widget-gauge-card[data-size="l"]`, `.gauge-track-tint`)
  - `public/sw.js` (`tekfikir-iot-v55`)
- **Geri Alma (Rollback):** `widgets.js` içindeki `tempArcGrad` kaldırılıp `.gauge-progress` yeniden `stroke: var(--gauge-color)` tek rengine döndürülebilir.

---

## [2026-12-05 17:26] — Master Odaya Saat, Yuvarlak Sıcaklık/Nem Halkası ve Canlı 7 Günlük Hava Durumu Bento Widget'larının Entegrasyonu
- **Özet:**
  1. **Canlı Hava Durumu Servisi (`src/services/weatherService.js` + `GET /api/weather`):** Ücretsiz Open-Meteo API üzerinden **Aydın, Efeler** (`.env` üzerinden `WEATHER_LOCATION`, `WEATHER_LAT`, `WEATHER_LON`, `WEATHER_TIMEZONE` ile yapılandırılabilir) anlık sıcaklık, nem, hava durumu ve 7 günlük tahmini `15 dk` sunucu önbelleği + çevrimdışı yedek veriyle sunar.
  2. **Master Oda Bento Widget'ları (`public/js/widgets.js`):**
     - **Saat (`widget-clock` — `L 2×2` / `M 2×1`):** 24 saat formatında saniyeli canlı saat (`HH:MM:SS`) ve altında tam Türkçe tarih (`05 Aralık 2026 Cumartesi`).
     - **Oda Sıcaklık & Nem Halkası (`widget-climate-gauge` — `L 2×2` / `M 2×1`):** `250°` açık dairesel halka (`14px` kalınlık), sıcaklığa göre dinamik renk (`<19°C` buz mavisi, `19–24°C` zümrüt-teal, `>24°C` sıcak şeftali/amber), derece açısında duran beyaz nokta, üst üste `°C / .x` derece ve altta nem (`💧 %46`).
     - **Haftalık Hava Durumu (`widget-weather` — `XL 4×2` / `L 2×2`):** Sol ikon ile aynı yükseklikte büyük derece, yanında küçük dış ortam nem oranı (`💧 %xx`), durum/şehir özeti ve altta 7 günlük yatay tahmin şeridi.
  3. **Düzenleme Modu & Cihaza Özel Grid Entegrasyonu:** Üç widget da `.devices-grid` içinde cihaz kartlarıyla birlikte sürüklenebilir, `M/L` veya `L/XL` boyutlandırılabilir ve `devicePrefs.js` ile cihaza özel `localStorage` düzenine kaydedilir (sunucu varsayılanına ve toplu aç/kapa akışına karışmaz).
- **Etkilenen Dosyalar:**
  - `src/services/weatherService.js` (yeni Open-Meteo servisi)
  - `server.js` (`GET /api/weather` korumalı uç)
  - `.env.example` (`WEATHER_*` ortam değişkenleri)
  - `public/js/icons.js` (`clock`, `weather*` monokrom SVG ikonları)
  - `public/js/widgets.js` (yeni widget render, canlı saat, halka ve hava durumu modülü)
  - `public/js/devicePrefs.js` (`xl` boyut desteği ve `resolveSpaceGridEntries`)
  - `public/js/components.js`, `public/js/app.js` (Master oda widget entegrasyonu ve düzenleme modu boyut desteği)
  - `public/css/components.css` (`[data-size="xl"]` ve 3 widget kartının stilleri)
  - `public/sw.js` (`/js/widgets.js` önbelleğe eklendi, `tekfikir-iot-v54`)
- **Geri Alma (Rollback):** `src/services/weatherService.js` ve `public/js/widgets.js` silinip `server.js`, `components.js`, `app.js`, `devicePrefs.js` ve `components.css` içindeki widget blokları kaldırılabilir.

---

## [2026-12-05 16:18] — Duvar Kağıdı Saydamlığının Yumuşatılması (`opacity: 0.58`)
- **Özet:**
  1. `body::before` duvar kağıdı katmanına `opacity: 0.58` eklenerek koyu gece mavisi zemin (`#060d22`) üzerinde daha sakin, gözü yormayan ve yarı saydam bir görünüm elde edildi.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`body::before` `opacity: 0.58`)
  - `public/sw.js` (`tekfikir-iot-v53`)
- **Geri Alma (Rollback):** `public/css/base.css` içinde `body::before` üzerinden `opacity: 0.58;` kaldırılabilir.

---

## [2026-12-05 16:17] — Duvar Kağıdında Keskin Çizgilerin Kaldırılması & Yumuşak İpek Blur Efekti
- **Özet:**
  1. `public/img/bg-wallpaper.svg` içindeki tüm keskin kenar çizgileri (`stroke`) kaldırıldı; atmosferik ışık katmanına `feGaussianBlur (95)`, kobalt/periwinkle/zümrüt-teal dalga katmanlarına ise yumuşak ipek `feGaussianBlur (46)` uygulanarak akıcı, organik ve keskin hatsız geçiş elde edildi (kenar taşmasını önlemek için yollar tuval dışına uzatıldı).
- **Etkilenen Dosyalar:**
  - `public/img/bg-wallpaper.svg` (keskin `stroke` kaldırıldı, `deepBlur` ve `silkBlur` katmanları eklendi)
  - `public/sw.js` (`tekfikir-iot-v52`)
- **Geri Alma (Rollback):** `public/img/bg-wallpaper.svg` önceki keskin hatlı sürüme döndürülebilir.

---

## [2026-12-05 16:16] — Duvar Kağıdı Z-Index Katman Düzeltmesi (`body` Şeffaflaştırma) & Renk Derinliği Ayarı
- **Özet:**
  1. `html, body` üzerindeki opak `background-color` kuralının `z-index: -1` konumundaki `body::before` duvar kağıdını tamamen örtmesi giderildi: `body` şeffaf (`background: transparent`), `body::before` `z-index: 0` ve `.app-shell` `position: relative; z-index: 1;` olarak düzenlendi.
  2. `public/img/bg-wallpaper.svg` içindeki kobalt-mavi, periwinkle ve zümrüt-teal dalga katmanlarının görünürlüğü dengeli biçimde artırıldı.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`html`, `body`, `body::before`, `.app-shell` katman düzeni)
  - `public/img/bg-wallpaper.svg` (dalga renk/opaklık dengesi)
  - `public/sw.js` (`tekfikir-iot-v51`)
- **Geri Alma (Rollback):** `base.css` içinde `body::before` `z-index: -1` ve `body` opak arka plana döndürülebilir.

---

## [2026-12-05 16:14] — Kiosk Paneline Kobalt Mavi, Periwinkle ve Zümrüt Teal Katmanlı Dalga Duvar Kağıdı
- **Özet:**
  1. Sistemin renk paletiyle uyumlu, abartısız ve 3B derinlik hissi veren yerel vektör duvar kağıdı (`public/img/bg-wallpaper.svg`, ~3 KB, harici CDN yok) oluşturuldu: gece mavisi temel üzerinde üst kobalt-safir kavis, sol-orta periwinkle-indigo katman, derin gölge vadisi ve sağ alttan yükselen zümrüt-teal ipek dalga + yumuşak kenar vinyeti.
  2. `public/css/base.css` içinde `body::before` bu duvar kağıdını tek seferlik sabit katman olarak kullanacak şekilde güncellendi; mobil/tablet görünümde de aynı duvar kağıdının görünmesi için `body::before` korundu ve `.sidebar`/`.topbar` hafif yarı saydam koyu cam (`rgba(9, 17, 38, 0.84)`) tonuna alındı.
- **Etkilenen Dosyalar:**
  - `public/img/bg-wallpaper.svg` (yeni yerel vektör duvar kağıdı)
  - `public/css/base.css` (`body::before` ve mobil duvar kağıdı/panel arka planı)
  - `public/sw.js` (`/img/bg-wallpaper.svg` önbelleğe eklendi, `tekfikir-iot-v50`)
- **Geri Alma (Rollback):** `public/img/bg-wallpaper.svg` silinip `public/css/base.css` içindeki `body::before` önceki `radial-gradient` / `linear-gradient` kurallarına geri döndürülebilir.

---

## [2026-12-05 15:11] — Tablet/Mobil WebSocket Çift Yönlü Canlı Senkronizasyon ve Bağlantı Dayanıklılığı İyileştirmesi
- **Özet:**
  1. **Sunucu Tarafı (`wsHandler.js` & `auth.js`):** `/ws/client` soketlerinde `TCP_NODELAY` (`socket.setNoDelay(true)`) aktif edildi, istemciden gelen uygulama düzeyi `{ type: 'ping' }` mesajlarına anında `{ type: 'pong' }` yanıtı eklendi, sunucu heartbeat süresi `30sn` → `15sn` yapıldı, `isOriginAllowed` büyük/küçük harf ve proxy `x-forwarded-host` için sağlamlaştırıldı ve `/ws/client` bağlantı/ayrılma/red logları eklendi.
  2. **İstemci Tarafı (`public/js/state.js`):** Tablet/mobil Wi-Fi uyku ve yarı-açık (zombie) soket kopmalarını önlemek için `10sn` uygulama düzeyi `ping` + `4.5sn` `pong` bekçisi (watchdog), `visibilitychange` / `focus` / `pageshow` / `online` uyanma doğrulaması, tekil `reconnectTimer` + `error` işleyici ve WebSocket geçici koptuğunda titreşimsiz fark yaması (`syncSnapshotDiff`) uygulayan `2.5sn` HTTP yedek senkronizasyonu eklendi.
- **Etkilenen Dosyalar:**
  - `src/security/auth.js` (`isOriginAllowed`)
  - `src/ws/wsHandler.js` (`setNoDelay`, `ping`/`pong`, `15s` heartbeat, bağlantı/red logları)
  - `public/js/state.js` (istemci `ping`/`pong` watchdog, ekran uyanma senkronizasyonu, `syncSnapshotDiff`, yedek poll)
  - `public/sw.js` (`tekfikir-iot-v49`)
- **Geri Alma (Rollback):** `wsHandler.js` ve `state.js` içindeki `ping`/`pong`, `syncSnapshotDiff` ve `bindLifecycleListeners` eklemeleri önceki sürüme döndürülebilir.

---

## [2026-12-05 15:05] — Cihaz İsim Fontunun `2px` Küçültülmesi & İkon–Metin Aralığının Daraltılması
- **Özet:**
  1. `.device-name` yazı boyutu `1.12rem` (`~18px`) → `1rem` (`16px`), küçük `S` kartlarda `0.92rem` → `0.82rem` ve dar `@container` kartlarda `0.86rem` → `0.8rem` olarak küçültüldü.
  2. Sol `.device-icon` kutusu ile cihaz ismi/durum bloğu (`.device-info`) arasındaki `.device-identity` boşluğu `14px` → `10px` olarak daraltıldı.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-identity`, `.device-name` ve `S` / `@container` karşılıkları)
  - `public/sw.js` (`tekfikir-iot-v48`)
- **Geri Alma (Rollback):** `.device-identity` `gap: 14px` ve `.device-name` `1.12rem` değerlerine geri döndürülebilir.

---

## [2026-12-05 15:04] — Cihaz Kartı İsim Font Ağırlığının İnceltilmesi (`400` Regular)
- **Özet:**
  1. Cihaz kartlarındaki `.device-name` yazı ağırlığı `700` (Bold) → `400` (Regular) olarak inceltildi.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-name` `font-weight: 400`)
  - `public/sw.js` (`tekfikir-iot-v47`)
- **Geri Alma (Rollback):** `public/css/components.css` içinde `.device-name` `font-weight: 700` değerine geri döndürülebilir.

---

## [2026-12-05 15:02] — Cihaza Özgü Izgara (Grid) & Kart Düzeni Ayarları Paneli (Dikey/Yatay Sütun + Yerel Düzen + Sıfırlama)
- **Özet:**
  1. **Cihaza Özel Depolama (`public/js/devicePrefs.js`):** Her cihazın kendi tarayıcısında (`localStorage` — `tfr_device_grid_prefs_v1`) Dikey (Portrait) ve Yatay (Landscape) ekran yönleri için ayrı sütun sayısı (`Otomatik` veya `1–6` yan yana standart kart) ile oda bazlı kart sıralaması, `S/M/L` boyutları ve sağ kontrol stillerini saklayan modül oluşturuldu; `/admin` değişiklikleriyle akıllı birleştirme (`resolveSpaceDevices`) eklendi.
  2. **Header Ayarlar Paneli (`#topbar-settings-btn`):** Üst çubuktaki Ayarlar (dişli) butonuna canlı önizlemeli **Cihaz Görünüm Ayarları** paneli bağlandı (aktif ekran yönü göstergesi, Dikey/Yatay `Oto | 1–6` seçiciler, **Sütunları Sıfırla**, **Tüm Düzeni Sıfırla** ve **Bu Düzeni Tüm Cihazlara Varsayılan Yap** aksiyonları + aktif özel ayar göstergesi).
  3. **Düzenleme Modu (Kalem) İzolasyonu:** Kart sıralama ve `S/M/L` düzenlemeleri artık kaydedildiğinde yalnızca ilgili cihaza (`localStorage`) yazılır; sunucu varsayılanı (`data/layout.json`) yalnızca Ayarlar panelindeki varsayılan yapma butonuyla güncellenir.
  4. **Dar Kart Otomatik Adaptasyonu (`@container`):** `.device-card` öğesine `container-type: inline-size` eklenerek telefonda 2 sütun (`~145px`) veya tablette 5 sütun (`~185px`) gibi dar sütunlarda kartların otomatik kompakt/dikey karo düzenine geçmesi sağlandı; çok dar izlerde `S` kartların ezilmemesi için `data-collapse-small` koruması eklendi.
- **Etkilenen Dosyalar:**
  - `public/js/devicePrefs.js` (yeni modül)
  - `public/js/icons.js` (`smartphone`, `tablet`, `rotateCcw`, `upload` monokrom SVG ikonları)
  - `public/index.html` (`#device-settings-backdrop`, `#device-settings-popover`)
  - `public/css/base.css` (Cihaz Görünüm Ayarları paneli stilleri ve `.has-custom-badge`)
  - `public/css/components.css` (`container-type: inline-size`, `html[data-custom-grid="true"]` ızgara kuralları ve `@container device-card (max-width: 205px)` kompakt düzen)
  - `public/js/components.js` (`resolveSpaceDevices` entegrasyonu)
  - `public/js/app.js` (Ayarlar paneli yaşam döngüsü, ekran döndürme dinleyicisi, yerel `btnSaveEdit`)
  - `public/sw.js` (`/js/devicePrefs.js` önbelleğe eklendi, `tekfikir-iot-v46`)
- **Geri Alma (Rollback):** `public/js/devicePrefs.js` silinip `app.js`, `components.js`, `index.html`, `base.css` ve `components.css` dosyalarındaki `device-settings-*`, `data-custom-grid` ve `devicePrefs` referansları geri alınarak önceki ortak düzen davranışına dönülebilir.

---

## [2026-12-05 14:52] — Açık Cihaz Kartlarında Sağ Güç İkonunun Beyaz ve Hafif Koyu Gölgeli Yapılması
- **Özet:**
  1. Açık (`.device-card.is-on`) cihaz kartlarının sağındaki güç butonu (`.card-power-btn`) ikonu `#0b1120` yerine `#ffffff` beyaz renge geçirildi ve SVG ikona hafif koyu gölge (`filter: drop-shadow(0 1px 1.5px rgba(0, 0, 0, 0.45))` + `text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45)`) eklendi.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-card.is-on .card-power-btn` ve `.card-power-btn svg`)
  - `public/sw.js` (`tekfikir-iot-v45`)
- **Geri Alma (Rollback):** `public/css/components.css` içinde `.device-card.is-on .card-power-btn` rengi `#0b1120` yapılıp `text-shadow` ve `svg` `drop-shadow` kuralı kaldırılabilir.

---

## [2026-12-05 14:51] — Cihaz Kartı Satır Yüksekliğinin Hafifçe Azaltılması (`86px` / `82px`)
- **Özet:**
  1. `.devices-grid` satır yüksekliği masaüstünde `96px` → `86px`, mobilde (`361px–640px`) `92px` → `82px` olarak kontrollü biçimde azaltıldı; `/admin` canlı önizleme kartı da `86px` olarak eşitlendi.
  2. Küçük (`S`) kartların yeni satır yüksekliğine taşmadan oturması için iç boşluk (`6px 9px`), boşluk (`4px`) ve ikon kutusu (`32px`) ince ayarlandı.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.devices-grid` `grid-auto-rows` ve `[data-size="s"]` iç boşlukları)
  - `public/css/admin.css` (`.safety-preview-wrap .device-card` `height: 86px`)
  - `public/sw.js` (`tekfikir-iot-v44`)
- **Geri Alma (Rollback):** `grid-auto-rows` değerleri `96px` / `92px` ve `admin.css` kart yüksekliği `96px` değerine geri alınabilir.

---

## [2026-12-05 14:49] — Dimmer/Fan/Slider Kapatma Geri Sayımında Arka Plan Seviye Barı Renk Uyumu
- **Özet:**
  1. Dimmer, fan ve slider kartlarında kapatma geri sayımı (`.device-card.is-pending`) sürerken arka plandaki seviye barının (`.card-surface-fill`) ve büyük kartlardaki alt slider çubuğunun (`.touch-slider`) eski amber/teal/mavi renkte kalıp kırmızı kartla çakışması giderildi; seviye barı kapanış tonuna uyumlu yumuşak kırmızı cam geçişine (`rgba(239, 68, 68, 0.10 → 0.28)`, kenar `rgba(248, 113, 113, 0.78)`) ve durum alt metni `#fca5a5` tonuna geçirildi.
  2. Açılış geri sayımı (`.is-pending-on`) için aynı uyum yeşil tonda (`#22c55e` / `#86efac`) tanımlandı.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-card.is-pending` ve `.is-pending-on` içinde `.card-surface-fill`, `.touch-slider`, `.device-state-text`)
  - `public/sw.js` (`tekfikir-iot-v43`)
- **Geri Alma (Rollback):** `public/css/components.css` içinde `.is-pending` altındaki `.card-surface-fill`, `.touch-slider` ve `.device-state-text` kuralları kaldırılabilir.

---

## [2026-12-05 14:43] — Cihaz Kartlarının Eski Koyu Palete Döndürülmesi & Sadece İnce Üst Parıltı Eklenmesi
- **Özet:**
  1. `v41` ile eklenen yoğun renkli frosted-glass ve dolgulu aktif ikon kutusu değişiklikleri geri alınarak önceki dengeli koyu lacivert kart paletine ve koyu merkezli ikon tasarımına dönüldü.
  2. Mevcut koyu palet korunarak yalnızca ince bir üst-sol saten yüzey parıltısı (`rgba(255, 255, 255, 0.08–0.12)`) ve belirginleştirilmiş üst kenar çizgisi (`border-top-color` + `inset 0 1px 0`) ile kontrollü parlaklık kazandırıldı.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-card`, `.device-card.is-on`, `.device-icon`, `.card-surface-fill`, `.card-power-btn`, `.is-pending*`)
  - `public/sw.js` (`tekfikir-iot-v42`)
- **Geri Alma (Rollback):** `public/css/components.css` içindeki ince `linear-gradient` üst yansıma katmanı kaldırılarak tam `v40` haline dönülebilir.

---

## [2026-12-05 14:39] — Cihaz Kartlarında Canlı Frosted Glass Yüzey, Cam Parlaklığı & Arkadan Aydınlatmalı Aktif İkon Tasarımı
- **Özet:**
  1. Opak koyu lacivert kart arka planı yerine yarı saydam frosted-glass yüzeye (`backdrop-filter: blur(10px) saturate(135%)`, mobilde hafif `blur(6px) saturate(125%)`), üst-sol diyagonal cam yansımasına ve ince üst cam kenar parıltısına geçildi; kapalı kartlarda dahi oda/cihaz renk tonu hafifçe hissedilir.
  2. Aktif (`.device-card.is-on`) kartlar `--card-accent` renginde canlı ışıltılı radial glass yüzeye, parlak cam kenarlığa ve içten aydınlatmalı (backlit) renkli cam ikon kutusu + beyaz ikona geçirildi; yüzey slider dolgu renkleri (`.card-surface-fill`) ve pasif güç butonu (`.card-power-btn`) aynı cam diline uyarlandı.
  3. Kapatma/açma güvenlik geri sayım kartları (`.is-pending` / `.is-pending-on`) mevcut kırmızı/yeşil ayrımlarını koruyarak yarı saydam cam parıltısıyla bütünleştirildi; hover `translateY` ve ağır dış gölge kullanılmadı.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-card`, `.device-card.is-on`, `.device-icon`, `.card-surface-fill`, `.card-power-btn`, `.is-pending*`)
  - `public/sw.js` (`tekfikir-iot-v41`)
- **Geri Alma (Rollback):** `public/css/components.css` içindeki `.device-card`, `.device-card.is-on`, `.device-icon` ve `.card-power-btn` kuralları önceki opak lacivert sürüme döndürülebilir.

---

## [2026-12-05 14:37] — Mobilde Tek Logo Kaldığında Sağ Butonlarla Birebir Eşit Boyut (`34px` / `32px`)
- **Özet:**
  1. Dikey mobil görünümde marka yazısı gizlendiğinde (`<= 480px`) `.topbar-brand .brand-logo-img` boyutu sağdaki `.topbar-action-btn` butonlarıyla birebir aynı olacak şekilde `34px × 34px` (çok dar `<= 360px` ekranlarda `32px × 32px`) olarak eşitlendi.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`@media (max-width: 480px)` ve `@media (max-width: 360px)` içinde `.topbar-brand .brand-logo-img`)
  - `public/sw.js` (`tekfikir-iot-v40`)
- **Geri Alma (Rollback):** `public/css/base.css` içinde `.topbar-brand .brand-logo-img` boyutu `38px` (`<= 360px`: `36px`) değerine geri döndürülebilir.

---

## [2026-12-05 14:35] — Mobil Header Sağ Butonları ile Marka Metni Çakışma Düzeltmesi
- **Özet:**
  1. `.brand` ve `.brand-text` bloklarına `overflow: hidden`, `.brand-title` ve `.brand-sub` satırlarına `max-width: 100%; overflow: hidden; text-overflow: ellipsis;` eklenerek marka yazısının hiçbir genişlikte sağdaki buton grubunun altına taşması engellendi.
  2. Mobil görünümde (`<= 640px`) `.topbar-right` boşluğu `6px` olarak sıkılaştırıldı; dar dikey mobil ekranlarda (`<= 480px`) `.topbar-brand .brand-text` gizlenip solda yalnızca `38px` kare logo bırakılarak (sol menü ikonlarıyla hizalı) sağdaki 6 butonun ve düzenleme modu (`Vazgeç`/`Kaydet`) butonlarının çakışmadan rahatça sığması sağlandı (`<= 360px` için ek `32px` kompakt ölçü eklendi).
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`.brand*` taşma koruması, `@media (max-width: 640px)`, `@media (max-width: 480px)` ve `@media (max-width: 360px)` header kuralları)
  - `public/sw.js` (`tekfikir-iot-v39`)
- **Geri Alma (Rollback):** `public/css/base.css` içindeki `@media (max-width: 480px)` / `@media (max-width: 360px)` blokları ve `.brand*` taşma kuralları kaldırılabilir.

---

## [2026-12-05 14:32] — Cihaz Kartı İsim Fontunun Büyütülmesi & Sol İkon Kutusu Yükseklik Sınırı
- **Özet:**
  1. Cihaz kartlarındaki `.device-name` yazı boyutu `0.98rem` → `1.12rem` (küçük `S` kartlarda `0.84rem` → `0.92rem`) olarak büyütüldü.
  2. `.device-info` bloğu `height: 48px; max-height: 48px; gap: 3px;` (sol `.device-icon` kutusuyla birebir eşit) sınırına bağlandı ve `.device-state-text` tek satır (`line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`) olarak kilitlendi; böylece cihaz ismi + alt satır (veya `24px` fan/klima mod butonları) toplam yüksekliği hiçbir durumda soldaki `48px` ikon kutusunu aşmaz (`S` kartlarda `max-height: 34px`).
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-info`, `.device-name`, `.device-state-text` ve `[data-size="s"]` karşılıkları)
  - `public/sw.js` (`tekfikir-iot-v38`)
- **Geri Alma (Rollback):** `public/css/components.css` içinde `.device-name` `0.98rem` (`S`: `0.84rem`) ve `.device-info` `min-height: 48px; gap: 5px;` değerlerine geri döndürülebilir.

---

## [2026-12-05 14:26] — Açılış Geri Sayımında Sağdaki İptal (X) Butonunun Kırmızı Korunması
- **Özet:**
  1. Açılış geri sayımında (`.device-card.is-pending.is-pending-on`) sağdaki iptal (`X`) dairesi (`.card-pending-ring-btn`) için eklenen yeşil arka plan override'ı kaldırıldı; böylece iptal butonu açılış ve kapanışta tutarlı biçimde kırmızı (`#ef4444`) kalırken kart çerçevesi, arka plan parıltısı ve sol ikon yeşil tonlarda kalır.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-card.is-pending.is-pending-on .card-pending-ring-btn` kuralı kaldırıldı)
  - `public/sw.js` (`tekfikir-iot-v37`)
- **Geri Alma (Rollback):** `public/css/components.css` içine `.device-card.is-pending.is-pending-on .card-pending-ring-btn { background: #16a34a; }` kuralı yeniden eklenebilir.

---

## [2026-12-05 14:25] — Güvenlik Geri Sayımında Açılış İçin Yeşil, Kapanış İçin Kırmızı Kart Tonları
- **Özet:**
  1. Cihaz açma (`targetOn = true`) güvenlik geri sayımında karta `.is-pending-on` sınıfı eklenerek kart çerçevesi, üst köşe radial arka planı, sol ikon kutusu ve sağ geri sayım dairesi yeşil tonlara (`#22c55e` / `#4ade80` / `#16a34a`) geçirildi; kapatma (`targetOn = false`) geri sayımındaki mevcut kırmızı tonlar ve diğer tüm davranışlar aynen korundu.
  2. Hem tekil cihaz kartları hem sıralı toplu aç/kapa akışı hem de `/admin` canlı güvenlik süresi önizleme kartı aynı yeşil/kırmızı açılış-kapanış ayrımını kullanacak şekilde güncellendi.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-card.is-pending.is-pending-on` kart, ikon ve `.card-pending-ring-btn` yeşil ton kuralları)
  - `public/js/components.js` (`startPendingCountdown`, `cancelPendingToggle`, `cancelAllPendingToggles` içinde `is-pending-on` yönetimi)
  - `public/js/admin.js` (`/admin` örnek cihaz önizleme kartında `is-pending-on` yönetimi)
  - `public/sw.js` (`tekfikir-iot-v36`)
- **Geri Alma (Rollback):** `public/css/components.css` içindeki `.is-pending-on` kuralları ile `components.js` ve `admin.js` dosyalarındaki `is-pending-on` sınıf eklemeleri kaldırılarak tüm geri sayımlar yeniden kırmızı tona döndürülebilir.

---

## [2026-12-02 00:18] — Sensör Kutucukları ve Toplu Butonlarda Ortak Tipografi/İkon Ölçüsü & Masaüstü Boşluk Düzeltmesi
- **Özet:**
  1. `.space-bulk-btn > span` üzerindeki `display: inline-flex` kuralının `"Tümünü Aç"` / `"Tümünü Kapat"` kelimeleri arasındaki boşluğu yutması ve `translateY(-1px)` kaymasının masaüstünde metni yukarı çekmesi giderildi (`display: inline-block; line-height: 1;`).
  2. `.sensor-pill`, `.node-pill` ve `.space-bulk-btn` tek ortak kuralda birleştirilerek yazı boyutu (`0.76rem` masaüstü / `0.66rem` mobil), font ağırlığı (`600`), satır yüksekliği (`1`), yükseklik (`30px` / `28px`) ve ikon boyutu (`15px` / `12px`) birebir eşitlendi.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (ortak `.sensor-pill, .node-pill, .space-bulk-btn` ölçü ve hizalama kuralları)
  - `public/sw.js` (`tekfikir-iot-v35`)
- **Geri Alma (Rollback):** `public/css/components.css` içindeki ortak kural eski haline döndürülebilir.

---

## [2026-12-02 00:12] — Sensör Kutucukları ve Toplu Aç/Kapa Butonlarında Optik Dikey Metin Hizalama
- **Özet:**
  1. `.sensor-pill`, `.node-pill` ve `.space-bulk-btn` öğelerine sabit yükseklik (`30px` masaüstü / `28px` mobil), `padding-top/bottom: 0`, `line-height: 1` ve SVG'lere `display: block` uygulandı.
  2. Plus Jakarta Sans fontunun üst boşluk asimetrisini dengelemek için `.sensor-pill strong`, `.node-pill > span` ve `.space-bulk-btn > span` metin öğeleri `transform: translateY(-1px)` ile hem kutucuk çerçevesine hem de solundaki ikona dikey olarak tam ortalandı.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.sensor-pill`, `.node-pill`, `.space-bulk-btn` dikey hizalama kuralları)
  - `public/js/app.js`, `public/js/components.js` (`.node-pill` RSSI metni `<span>` sarmalaması)
  - `public/sw.js` (`tekfikir-iot-v34`)
- **Geri Alma (Rollback):** İlgili dosyalardaki `line-height: 1` ve `translateY(-1px)` kuralları kaldırılabilir.

---

## [2026-12-02 00:09] — Mobilde Sensör Rozetleri ve Toplu Aç/Kapa Butonlarının Tek Satıra Sığdırılması
- **Özet:**
  1. Mobil görünümde (`<= 640px`) `.space-telemetry` alanı tek satır (`flex-wrap: nowrap; width: 100%`) olacak şekilde düzenlendi; sıcaklık, nem ve sinyal rozetleri solda, **Aç / Kapat** butonları sağa yaslı (`margin-left: auto`) şekilde tek şeritte hizalandı.
  2. Dar mobil ekranlarda taşma olmaması için sensör/buton iç boşluk ve font boyutları (`0.66rem`, `28px` yükseklik, `12px` ikon) sıkılaştırıldı ve mobilde `.bulk-label-ext` gizlenerek buton etiketleri kompakt **`Aç`** / **`Kapat`** / **`İptal (X/Y)`** biçimine geçirildi (masaüstünde tam `Tümünü Aç` / `Tümünü Kapat` korunur).
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`.bulk-label-ext` esnek etiket sarmalayıcısı)
  - `public/css/components.css` (`@media (max-width: 640px)` tek satır `.space-telemetry` ve kompakt rozet/buton stilleri)
  - `public/sw.js` (`tekfikir-iot-v33`)
- **Geri Alma (Rollback):** İlgili dosyalardaki mobil `@media (max-width: 640px)` kuralları ve `.bulk-label-ext` sarmalayıcısı geri alınabilir.

---

## [2026-12-01 23:26] — Toplu Aç/Kapa Butonlarında Akıllı Pasif Durum & Sensör Kutucuklarıyla Eşit Radius
- **Özet:**
  1. Odadaki tüm cihazlar açıkken **Tümünü Aç** butonu, tüm cihazlar kapalıyken **Tümünü Kapat** butonu otomatik olarak pasif (`disabled`) duruma geçecek şekilde güncellendi; tekil cihaz veya toplu durum değişimlerinde anında senkronize olur (`syncBulkButtonsUI`).
  2. `.space-bulk-btn` köşe yuvarlatması solundaki sıcaklık/nem/sinyal kutucuklarıyla birebir aynı olacak şekilde `calc(var(--radius-card) - 2px)` olarak ayarlandı.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`buildBulkButtonsInnerHTML`, `syncBulkButtonsUI` dışa aktarımı)
  - `public/js/app.js` (`device:updated` ve `space:toggled` olaylarında `syncBulkButtonsUI` çağrısı)
  - `public/css/components.css` (`.space-bulk-btn` `border-radius: calc(var(--radius-card) - 2px)`)
  - `public/sw.js` (`tekfikir-iot-v32`)
- **Geri Alma (Rollback):** İlgili dosyalardaki `allOn`/`allOff` `disabled` kontrolü ve `border-radius` değişikliği geri alınabilir.

---

## [2026-12-01 23:23] — Sıralı (Kademeli) "Tümünü Aç / Kapat" Kuyruğu ve Canlı İptal Mekanizması
- **Özet:**
  1. Oda başlıklarındaki **Tümünü Aç** ve **Tümünü Kapat** butonları, durumu değişecek tüm cihazları aynı anda tetiklemek yerine sırasıyla tek tek (kademeli kuyruk ile) açıp kapatacak şekilde yeniden yapılandırıldı.
  2. Her cihaz kendi güvenlik süresi (0→100 beyaz halka + kırmızı `X`) dolduğunda açılır/kapanır ve hemen ardından sıradaki cihaza geçilir (`0 sn` ayarlı cihazlarda da sıralı kalması için `220ms` güvenli röle adımı uygulanır). Sırada bekleyen kartlar kesikli amber çerçeve (`.is-queued`) ile ayırt edilir.
  3. İşlem sürerken aktif toplu buton **`✕ İptal Et (X/Y)`** durumuna dönüşür; tıklandığında o ana kadar tamamlanmış cihazların durumuna **dokunulmaz**, yalnızca o an saymakta olan ve sırada bekleyen tüm cihazlar anında durdurulur. Ayrıca tek bir kartın kırmızı `X` butonuna veya sırada bekleyen bir karta dokunarak yalnızca o cihaz sıradan çıkarılabilir.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`bulkQueues`, `processNextInBulkQueue`, `cancelSpaceBulkQueue`, `syncBulkButtonsUI`)
  - `public/css/components.css` (`.space-bulk-btn.is-running-cancel`, `:disabled`, `.device-card.is-queued`)
  - `public/sw.js` (`tekfikir-iot-v31`)
- **Geri Alma (Rollback):** `public/js/components.js` içindeki `bulkQueues` kuyruk akışı önceki eşzamanlı toplu tetikleme sürümüne döndürülebilir.

---

## [2026-12-01 22:42] — `/admin` Tam Genişlik İçerik Alanı & Dashboard ile Birebir Uyumlu Örnek Cihaz Önizleme Kartı
- **Özet:**
  1. `.admin-main` üzerindeki `max-width: 1280px` sınırı kaldırılarak `/admin` içerik alanının sağda boşluk bırakmadan tam genişliğe (`100%`) oturması sağlandı.
  2. `/admin` sayfasına `/css/components.css` dahil edilerek "Örnek Cihaz" canlı animasyon önizleme kartı, dashboard'daki `.device-card`, `.device-icon`, `.card-power-btn` ve `.card-pending-ring-btn` sınıflarıyla birebir aynı hizalama, stil ve aç/kapa + geri sayım davranışına geçirildi.
- **Etkilenen Dosyalar:**
  - `public/admin.html` (`/css/components.css` bağlantısı)
  - `public/css/admin.css` (`.admin-main` tam genişlik, `.safety-preview-wrap`)
  - `public/js/admin.js` (dashboard `.device-card` tabanlı önizleme kartı)
- **Geri Alma (Rollback):** İlgili dosyalardaki `max-width` ve önizleme kartı kuralları önceki sürüme döndürülebilir.

---

## [2026-12-01 22:13] — Bağımsız `/admin` Yönetim Paneli (Oda/Cihaz CRUD, Tür & İkon Seçici) ve Yanlış Dokunma Korumalı Güvenlik Sayacı
- **Özet:**
  1. **Bağımsız `/admin` Kimlik Doğrulaması & Erişim:** Dashboard oturumundan (`iot_session`) tamamen ayrılmış, `.env` üzerinden okunan (`ADMIN_PANEL_USER` / `ADMIN_PANEL_PASSWORD`) ve rol izolasyonlu `iot_admin_session` (`HttpOnly`, `HMAC-SHA256`, `scryptSync` + `timingSafeEqual`, rate-limit) çerezi ile korunan `/admin` rotası oluşturuldu. `/admin` adresine yalnızca doğrudan URL üzerinden erişilir.
  2. **Oda & Cihaz Yönetimi (CRUD) + Canlı Yayın:** `/admin` arayüzünde odaların ad, alt başlık, tema rengi (`--space-accent`) ve ikonlarını düzenleme, yeni oda ekleme/silme; cihazların adını, türünü (`switch`, `dimmer`, `fan`, `slider`, `climate`), ikonunu (30 yerel monokrom SVG ikon seçici), kart boyutunu (`S/M/L`), sağ kontrol stilini (`⏻`/`%`) düzenleme ve ekleme/silme eklendi. Tüm değişiklikler `data/admin-config.json` dosyasına kalıcı olarak kaydedilir ve bağlı tüm dashboard ekranlarına WebSocket (`state:snapshot`) ile anlık yansır.
  3. **Güvenlik Süresi Ayarları & 0→100 Dönen Çerçeve Sayacı:**
     - `/admin` içinde genel sistem güvenlik süresi (`0–10 sn`, `0.5 sn` adımlı, canlı test kartı ile) ve cihaz bazında özel süre / `0 sn` anlık muafiyet ayarı eklendi.
     - Dashboard kartlarına aç/kapa için tıklandığında kart bekleme (`.is-pending`) durumuna geçer: kırmızı çerçeve, kırmızı ikon ve sağda kırmızı `X` (İptal) dairesi etrafında saat 12 yönünden 0→100 dönen beyaz SVG halka sayacı başlar; süre tamamlandığında işlem aktif olur, süre dolmadan tekrar dokunulursa iptal edilir.
     - Sağında `%`/`°C` gösteren kartlarda aç/kapa tıklamasında geçici olarak aynı kırmızı `X` + dönen sayaç görünür; dimmer/fan yüzey kaydırma işlemleri anlık ve akıcı çalışır.
     - Oda başlığındaki **Tümünü Aç / Tümünü Kapat** butonları odada durumu değişecek tüm kartlarda sayacı aynı anda başlatır; tekil kart `X` ile hariç tutulabilir veya toplu butona tekrar basılarak tüm oda iptal edilebilir.
  4. **Service Worker (`public/sw.js`):** Önbellek sürümü `tekfikir-iot-v30` olarak güncellendi ve `/admin` istekleri önbellek dışı bırakıldı.
- **Etkilenen Dosyalar:**
  - `.env.example`, `.env` (`ADMIN_PANEL_USER`, `ADMIN_PANEL_PASSWORD`)
  - `src/security/auth.js` (`ADMIN_COOKIE_NAME`, `verifyAdminPanelCredentials`, rol bazlı `createSessionToken`/`verifySessionToken`, `requireAdminAuth`)
  - `src/state/stateManager.js` (`data/admin-config.json` kalıcılığı, `settings.safetyDelaySec`, oda & cihaz CRUD, tür normalizasyonu)
  - `server.js` (`/admin` sayfası, `/api/admin/*` kimlik doğrulama ve yönetim uçları)
  - `public/admin.html`, `public/css/admin.css`, `public/js/admin.js` (bağımsız yönetim paneli)
  - `public/js/icons.js` (`ICON_CATALOG` dışa aktarımı)
  - `public/js/components.js`, `public/js/app.js`, `public/css/components.css` (güvenlik geri sayım motoru, kırmızı `X` + 0→100 dönen beyaz SVG çerçeve animasyonu, canlı oda meta güncellemesi)
  - `public/sw.js` (`tekfikir-iot-v30`, `/admin` bypass)
- **Geri Alma (Rollback):** `public/admin.html`, `public/css/admin.css`, `public/js/admin.js` ve `data/admin-config.json` silinip diğer dosyalardaki `/admin` ve `is-pending` değişiklikleri geri alınabilir.

---

## [2026-12-01 21:47] — Oda Başlıklarına "Tümünü Aç" ve "Tümünü Kapat" Toplu Kontrol Butonları
- **Özet:**
  1. Tüm odaların başlık kartlarına (hem tekil oda görünümündeki `#page-heading` hem de "Aktif Cihazlar" görünümündeki her oda başlığına) sensör rozetlerinin yanına **Tümünü Aç** (zümrüt yeşili çapraz gradient) ve **Tümünü Kapat** (mercan kırmızısı çapraz gradient) butonları eklendi.
  2. Sunucu tarafında atomik `stateManager.toggleSpaceDevices(spaceId, on)` metodu, WebSocket `space:toggle_all` olayı ve HTTP REST yedek ucu `POST /api/spaces/toggle-all` oluşturuldu; dimmer, fan, slider, klima ve switch cihazlarının son değerleri korunarak tek seferde açılıp kapatılması sağlandı.
  3. İstemcide `0ms` Optimistic UI (`store.sendSpaceToggleAll`) ve `space:toggled` canlı senkronizasyon desteği bağlandı; kartlar tam DOM yenilemesi olmadan anlık yama (`patchDeviceCard`) ile güncellenir.
- **Etkilenen Dosyalar:**
  - `src/state/stateManager.js` (`toggleSpaceDevices`)
  - `src/ws/wsHandler.js` (`space:toggle_all` WS işleyici)
  - `server.js` (`POST /api/spaces/toggle-all`)
  - `public/js/state.js` (`applyOptimisticSpaceToggle`, `sendSpaceToggleAll`, `space:toggled`)
  - `public/js/components.js` (`buildSpaceBulkActionsHTML`, çoklu oda başlığı ve tıklama delegasyonu)
  - `public/js/app.js` (tekil oda başlığı, tıklama bağlama ve `space:toggled` kart yaması)
  - `public/css/components.css` (`.space-header-divider`, `.space-bulk-actions`, `.space-bulk-btn.is-on/.is-off`)
- **Geri Alma (Rollback):** İlgili dosyalardaki `toggleSpaceDevices`, `space:toggle_all`, `buildSpaceBulkActionsHTML` ve `.space-bulk-*` kuralları kaldırılarak önceki sürüme dönülebilir.

---

## [2026-12-01 21:32] — Sidebar Altı Menü Aç/Kapa Kontrolünün Çerçevesiz Collapse/Expand İkonuna Dönüştürülmesi
- **Özet:**
  1. Sidebar altındaki kutulu/metinli "Menüyü Kapat" butonu kaldırılarak yerine çerçevesiz, arka plansız sade ikon tetikleyici (`.sidebar-toggle-icon-btn`) eklendi.
  2. `public/js/icons.js` içine monokrom flat `sidebarCollapse` (panel-sol-daralt) ve `sidebarExpand` (panel-sol-genişlet) SVG ikonları eklendi; `app.js` durum değişiminde bu ikonları güncelleyecek şekilde bağlandı.
  3. Sidebar **açık** iken ikon `.sidebar-footer` içinde **sağa yaslı** (`justify-content: flex-end`), **kapalı** (`.is-collapsed`) iken **ortalanmış** (`justify-content: center`) konumda hizalandı.
- **Etkilenen Dosyalar:**
  - `public/js/icons.js` (`sidebarCollapse`, `sidebarExpand`)
  - `public/index.html` (`#sidebar-toggle-btn` sade ikon yapısı)
  - `public/js/app.js` (`applySidebarState` ikon eşleştirmesi)
  - `public/css/base.css` (`.sidebar-footer`, `.sidebar-toggle-icon-btn`, `.is-collapsed` ve mobil hizalama kuralları)
- **Geri Alma (Rollback):** İlgili dosyalardaki `#sidebar-toggle-btn` ve `.sidebar-footer` kuralları önceki `btn-ghost` yapısına döndürülebilir.

---

## [2026-12-01 18:52] — Sidebar Butonlarına Cihaz Kartlarıyla Uyumlu Çapraz Gradient Tasarımı
- **Özet:**
  1. Sidebar oda butonlarındaki (`.nav-item`) dikeye yakın `175deg` arka plan gradienti ve aktif butondaki merkezden kenara parlama (`radial-gradient(circle at 50% 50%)`) kaldırıldı.
  2. Pasif/hover sidebar butonları cihaz kartlarıyla aynı görsel dilde **çapraz (`135deg`)** lacivert-kobalt yüzey gradientine, aktif oda butonu (`.nav-item.active`) ise `.device-card.is-on` ile uyumlu **sol üst köşeden çapraz (`at 0% 0%`)** oda rengi (`--space-accent`) aydınlatmalı gradiente geçirildi.
  3. Sidebar altındaki `.btn-ghost` ("Menüyü Kapat") butonu da aynı çapraz yüzey gradientiyle bütünleştirildi.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`.nav-item`, `.nav-item:hover`, `.nav-item.active`, `.btn-ghost`, `.btn-sidebar-toggle:hover`)
- **Geri Alma (Rollback):** `public/css/base.css` içindeki ilgili buton kuralları önceki `175deg` / merkez `radial-gradient` değerlerine döndürülebilir.

---

## [2026-12-01 18:49] — Sidebar Açık/Kapalı Durumunda Satırdaki Cihaz Sayısının Sabitlenmesi (Viewport Bazlı Çift Sütunlu Bento Izgara)
- **Özet:**
  1. Sidebar açılıp kapatıldığında satırdaki cihaz sayısının değişmemesi (kartların alt satıra kaymaması) için `.devices-grid` sütun eşikleri `@container` yerine ekran genişliğine bağlı `@media` çift sütun (`2 / 4 / 6 / 8 / 10 / 12 / 14`) kırılımlarına geçirildi.
  2. Sidebar açık veya kapalı iken her iki durumda da satırdaki cihaz sayısı aynı kalır; kartlar `minmax(0, 1fr)` ile içerik alanının tamamına sağdan sola boşluksuz oturur (`1920px` ekranda her iki durumda da satırda `5` M-kart).
  3. Artık kullanılmayan `container-type` / `container-name` tanımları `.dashboard-content` üzerinden kaldırıldı.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.devices-grid` `@media` tabanlı sabit çift sütun kırılımları)
  - `public/css/base.css` (`.dashboard-content` container-type temizliği)
- **Geri Alma (Rollback):** `public/css/components.css` ve `public/css/base.css` dosyaları bir önceki container-query sürümüne döndürülebilir.

---

## [2026-12-01 18:47] — Sidebar Açık/Kapalı Durumunda Tam Oturan Çift Sütunlu (Container Query) Bento Cihaz Izgarası
- **Özet:**
  1. `.devices-grid` üzerindeki `repeat(auto-fill, minmax(136px, 1fr))` kuralının sidebar açıkken tek sayılı sütun (ör. `11` sütun) üretmesi nedeniyle `span 2` genişliğindeki `M`/`L` cihaz kartlarının sağında 1 sütunluk boşluk kalması sorunu giderildi.
  2. `.dashboard-content` üzerine `container-type: inline-size; container-name: devices-area;` tanımlandı; `.devices-grid` sütun sayısı içerik alanı genişliğine göre `@container devices-area` eşikleriyle daima **çift sütun** (`2 / 4 / 6 / 8 / 10 / 12 / 14 / 16`) olacak şekilde yapılandırıldı. Böylece sidebar açık veya kapalı fark etmeksizin tüm cihaz kartları içerik alanına sağdan sola tam oturur.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`.dashboard-content` container query kapsayıcısı)
  - `public/css/components.css` (`.devices-grid` `@container devices-area` çift sütunlu Bento grid kuralları)
- **Geri Alma (Rollback):** `public/css/base.css` içindeki `container-type`/`container-name` satırları kaldırılıp `public/css/components.css` içindeki `.devices-grid` kuralı `grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));` olarak eski haline döndürülebilir.

---

## [2026-11-22 04:53] — 3 Boyutlu Bento Kiosk Izgarası (`S: 1x1`, `M: 2x1`, `L: 2x2`), Canlı Boyut/Stil Seçici & Kalıcı Layout Kaydı
- **Özet:**
  1. **3 Boyutlu Bento Izgara (`grid-auto-flow: dense`):** Odadaki tüm cihaz kartları tek birleşik Bento ızgarasında `S` (`1x1` kompakt dikey kare karo), `M` (`2x1` yatay yüzey-slider/güç butonlu karo) ve `L` (`2x2` alt kontrol barı, fan kademeleri ve iklimlendirme çubuğu açık büyük kontrol modülü) boyutlarında boşluksuz dizilecek şekilde yapılandırıldı. Mobilde (`<=640px`) 2 temel sütun (`S`=yarım ekran kare, `M`=tam genişlik yatay, `L`=tam genişlik yüksek) kullanılır.
  2. **Düzenleme Modu Kart Araç Çubuğu (`S | M | L` + `% | ⏻`):** Üst çubuktaki düzenleme (kalem) butonuna basıldığında her kartın sağ üstünde `S / M / L` boyut butonları, `% / ⏻` (sağ yüzde göstergesi veya yuvarlak güç butonu) geçiş butonu ve sürükleme tutamacı açılır; seçilen boyut ve stil anında canlı önizlenir.
  3. **Kalıcı Sunucu Kaydı (`data/layout.json`):** **Kaydet** butonuna basıldığında kartların yeni sırası, boyutları (`size`) ve sağ kontrol stilleri (`rightControl`) hem tüm bağlı ekranlara senkronize edilir hem de Node.js sunucusunda `data/layout.json` dosyasına kalıcı olarak kaydedilir.
- **Etkilenen Dosyalar:**
  - `config/spaces.config.js`, `src/state/stateManager.js`, `src/ws/wsHandler.js`, `server.js`
  - `public/js/state.js`, `public/js/components.js`, `public/js/app.js`, `public/css/components.css`
- **Geri Alma (Rollback):** `data/layout.json` silinerek ve ilgili dosyalar önceki sürüme döndürülerek geri alınabilir.

---

## [2026-11-22 04:41] — Yüzey Slider Göreli (Atlamasız) Sürükleme & Kart Üst Border Çift Renk Düzeltmesi
- **Özet:**
  1. Arka planı kaydırmalı (`has-surface-slider`) kartlarda karta dokunulduğunda veya kaydırmaya başlandığında değerin basılan X koordinatına doğrudan atlaması kaldırıldı; bunun yerine mevcut yüzdeden (`startPct`) itibaren parmak/fare hareket miktarı kadar (`+deltaPct`) göreli olarak artıp azalan atlamasız sürükleme mantığına geçildi.
  2. Kartlardaki `inset 0 1px 0` iç gölge ve yarı saydam `rgba` border nedeniyle yüzey slider dolgusunun (`.card-surface-fill`) olduğu sol kısım ile sağ kısım arasında üst kenarlıkta 2 farklı renk görünmesi sorunu giderildi; `inset` üst çizgi kaldırıldı ve tam opak `color-mix(..., #152342)` kenarlık renkleri tanımlandı.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`getCardCurrentPct`, `startPct + deltaPct` göreli yüzey slider hesaplaması)
  - `public/css/components.css` (`.device-card` ve `.device-card.is-on` tek renk homojen kenarlık düzeltmesi)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-22 03:06] — Mobil Kart Dokunma (Aç/Kapa) Optimistic UI, HTTP Fallback & Dokunmatik Eşik Düzeltmesi
- **Özet:** Mobil cihazda kartlara dokunulduğunda açılıp kapanmama sorununa yol açan iki neden giderildi:
  1. Dokunmatik ekranlarda parmak dokunuşu sırasında oluşan küçük yatay titremelerin (`6px`) yanlışlıkla yüzey slider sürüklemesi olarak algılanıp `click` (aç/kapa) olayını iptal etmesini önlemek için dokunmatik yatay kaydırma eşiği `16px` (`Math.abs(dx) > Math.abs(dy) * 1.25`) olarak yükseltildi.
  2. `store.sendDeviceUpdate` içine `0ms` **Optimistic UI** (`applyOptimisticPatch`) ve WebSocket kapalı/yeniden bağlanıyor durumdayken devreye giren **HTTP REST Fallback** (`POST /api/devices/update`, `/api/spaces/reorder`, `/api/scenes/apply`) eklendi; çerez `sameSite: 'lax'` yapılarak mobil WebSocket bağlantı kararlılığı artırıldı.
- **Etkilenen Dosyalar:**
  - `public/js/state.js` (`applyOptimisticPatch` ve HTTP REST fallback)
  - `public/js/components.js` (Dokunmatik `minSlideDx = 16` eşiği)
  - `server.js` (`/api/devices/update`, `/api/spaces/reorder`, `/api/scenes/apply` uçları ve `sameSite: 'lax'`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-22 03:02] — Mobil / Tailscale Giriş Ekranı Keep-Alive (`FIN_WAIT_2`) Kopma ve HSTS Düzeltmesi
- **Özet:** Mobil Chrome üzerinden Tailscale (`100.82.34.47` -> `100.124.25.27:3004`) ile bağlanıldığında, kullanıcı giriş formunu doldururken Node.js'in varsayılan `5sn` `keepAliveTimeout` süresinin dolup soketi `FIN_WAIT_2` durumuna düşürmesi ve Chrome'un `POST /api/auth/login` isteğinde bayat soket hatası (`"Sunucuya bağlanılamadı"`) vermesi sorunu giderildi. `server.keepAliveTimeout` `65sn` yapıldı, HTTP modunda `helmet` HSTS başlığı kapatıldı ve istemci giriş formuna bayat soket durumunda otomatik yeni bağlantı (`retry`) mekanizması eklendi.
- **Etkilenen Dosyalar:**
  - `server.js` (`keepAliveTimeout: 65000`, `headersTimeout: 66000`, `hsts: USE_HTTPS`)
  - `public/js/app.js` (`attemptLogin` otomatik yeni soket retry desteği)
  - `.env` (`ALLOWED_ORIGINS` içine yerel Wi-Fi IP `http://192.168.1.5:3004` eklendi)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-22 02:50] — Mobil 120Hz Scroll Akıcılığı ve GPU / Compositor Optimizasyonu (Tecno Spark 30 Pro)
- **Özet:** Mobil cihazlarda (Tecno Spark 30 Pro / Mali-G57 GPU) kaydırma sırasında takılmalara yol açan 5 ana darboğaz giderildi:
  1. `html, body` üzerindeki `background-attachment: fixed` kaldırılarak arka plan `body::before` (`position: fixed; contain: strict`) GPU katmanına taşındı (her scroll karesinde tam ekran repaint engellendi).
  2. Kartlardaki (`.device-card`) 15+ eşzamanlı `backdrop-filter: blur(14px)` FBO geçişi kaldırıldı ve `contain: layout style paint` eklendi; dokunmatik/mobil ekranlarda `.sidebar` ve `.topbar` üzerindeki `backdrop-filter` da devre dışı bırakıldı.
  3. SVG ikonlardaki pahalı `filter: drop-shadow(...)` ve `text-shadow` katmanları kaldırılarak donanım hızlandırmalı `box-shadow` ve `radial-gradient` iç aydınlatma korundu.
  4. `#dashboard-content` üzerinde compositor thread'ini bloklayan `{ passive: false }` `touchmove` dinleyicisi kaldırıldı (CSS `touch-action: pan-y` / `none` ile doğal 120Hz compositor scroll aktif edildi) ve `pointerdown`/`pointermove` içindeki `getBoundingClientRect()` layout thrashing'i önbelleğe alındı.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`body::before` sabit GPU katmanı ve dokunmatik cihazlarda `backdrop-filter: none`)
  - `public/css/components.css` (`.device-card` `contain: layout style paint`, `backdrop-filter` ve SVG `drop-shadow` temizliği)
  - `public/js/components.js` (`{ passive: false }` `touchmove` kaldırıldı, `{ passive: true }` `pointermove` ve `rect` önbelleklemesi eklendi)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-21 18:50] — Kart Sağ Taraf On/Off Güç Butonlarının Yuvarlak (`50%`) ve İkon Kutusuyla Eşit (`48×48px`) Yapılması
- **Özet:** 2. satırdaki sağ taraf On/Off güç butonları (`.card-power-btn`) tam daire (`border-radius: 50%`) yapıldı ve boyutları soldaki kart ikon kutucuğuyla (`.device-icon`) birebir eşitlenerek `48×48px` (mobilde `36×36px`) ölçüsüne getirildi.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.card-power-btn` `48×48px`, `border-radius: 50%`, `22×22px` SVG)
- **Geri Alma (Rollback):** `public/css/components.css` önceki değerlere döndürülebilir.

---

## [2026-11-21 18:47] — Sağ Tarafı On/Off Güç Kutucuklu (`rightControl: 'power'`) 2. Yüzey Slider Satırı
- **Özet:** `Merkez` odasında üst satırın altına 2. bir satır eklendi. Bu satırdaki arka planı kaydırmalı (`LED Dimmer`, `Kabin Fanı`, `Stor Perde`) ve anahtar tipi kartların sağ tarafındaki büyük yüzde (`%`) göstergesi kaldırılarak yerine aktifken kartın vurgu rengiyle parlayan, kapalıyken gömülü koyu yuva görünümünde `38×38px` (`8px` radius) **On/Off güç kutucuğu** (`.card-power-btn`) yerleştirildi.
- **Etkilenen Dosyalar:**
  - `config/spaces.config.js` (`Merkez` odasına `rightControl: 'power'` özellikli 2. satır kartları eklendi)
  - `public/js/components.js` (`rightControl: 'power'` HTML çıktısı ve `powerBoxDevices` satır grubu)
  - `public/css/components.css` (`.card-power-btn` kapalı/açık ışıklı güç kutucuğu stilleri)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-21 18:44] — Fan Kartı Durum Metninin `Hız: %XXX` Olarak Sadeleştirilmesi
- **Özet:** Fan kartlarında (`Kabin Fanı` vb.) alt durum metnindeki kademe (`Orta`, `Yüksek`) ve `PWM` ifadeleri kaldırılarak yalnızca `Hız: %55` formatında gösterilmesi sağlandı.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`getDeviceStateText`, `applySurfaceSliderPreview`)
- **Geri Alma (Rollback):** `public/js/components.js` önceki sürüme döndürülebilir.

---

## [2026-11-21 18:42] — Kiosk Kontrol Modülü Derinliği, İkon İçe Aydınlatma (Inner Glow) & Shadow Efektleri
- **Özet:** Cihaz kartlarının sıkışık ve düz görünümünü gidermek için kart aralıkları (`14px`), iç boşluklar (`15px 16px`) ve kart yükseklikleri (`88px` / `132px`) ferahlatıldı. Kartlara çok katmanlı donanım kiosk derinliği (`inset` üst ışık yansıması + dış derinlik gölgesi + aktif kartlarda vurgu rengi ambient glow), ikon kutularına (`48×48px`) ise kapalıyken gömülü koyu yuva, açıkken (`is-on`) sidebar butonlarıyla uyumlu içe doğru neon aydınlatma (`radial-gradient` + `inset` glow + `drop-shadow`) eklendi.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.devices-grid`, `.device-card`, `.device-icon`, `.card-surface-fill`, `.touch-slider` derinlik ve ışıklandırma stilleri)
  - `public/css/base.css` (`.dashboard-content` ferahlatılmış kiosk kenar boşlukları)
- **Geri Alma (Rollback):** `public/css/components.css` ve `public/css/base.css` önceki sürüme döndürülebilir.

---

## [2026-11-21 18:38] — Alt Barlı Cihaz Kartlarının (`Spot Dimmer`, `Egzoz Fanı`, `Klima Ünitesi`) Tek Satırda Toplanması
- **Özet:** Alt kısmında kontrol barı bulunan kartlar (`sliderStyle: 'bar'` olan `Spot Dimmer`, `Egzoz Fanı` ve `climate` tipi `Klima Ünitesi`) kendi özel satırında (`.devices-grid-bars`) tek satır halinde gruplandı. Alt barı olmayan kompakt kartların (`switch` ve `sliderStyle: 'surface'`) gereksiz alt boşluğu (`min-height: 98px` -> `64px`) kaldırılarak sıkı ve simetrik görünüm sağlandı.
- **Etkilenen Dosyalar:**
  - `config/spaces.config.js` (`Merkez` odası kart sırası güncellendi)
  - `public/js/components.js` (`compactDevices` ve `barDevices` satır ayrımı, `.has-bottom-bar` sınıfı)
  - `public/css/components.css` (`.devices-grid-bars`, `.device-card` ve `.device-card.has-bottom-bar` yükseklikleri)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-21 18:36] — Sidebar Numaratör Rozeti Sağ Kenar Kesilme Düzeltmesi
- **Özet:** `.nav-list` üzerindeki `overflow-y: auto` nedeniyle `.sidebar` yatay padding'inin dar alanda `right: -4px` taşan numaratör rozetlerini sağdan kesmesi sorunu giderildi; dar sidebar genişliği `74px` yapıldı ve `.sidebar` yatay padding'i kaldırılarak `.nav-list` içinde her iki yanda `12.5px` güvenli taşma alanı bırakıldı.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`.app-shell.is-collapsed`, `.app-shell.is-collapsed .sidebar`, `.app-shell.is-collapsed .nav-list`)
- **Geri Alma (Rollback):** `public/css/base.css` önceki sürüme döndürülebilir.

---

## [2026-11-21 18:35] — Sidebar Numaratör Rozetlerinin Sağ Üst Köşeye Alınması & Buton Aralığının Artırılması
- **Özet:** Sidebar butonlarındaki aktif cihaz numaratör rozetleri (`.nav-badge`) ikonu kapatmayacak şekilde sağ üst köşeye (`top: -4px; right: -4px`) taşındı ve butonlar arasındaki dikey boşluk (`gap: 10px`) artırıldı.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`.nav-list`, `.app-shell.is-collapsed .nav-list`, `.app-shell.is-collapsed .nav-badge`)
- **Geri Alma (Rollback):** `public/css/base.css` önceki değerlere döndürülebilir.

---

## [2026-11-21 14:02] — Sidebar Oda Butonları ve Logonun Eşit (`48×48px`) Büyütülmesi
- **Özet:** Sidebar içindeki oda butonları (`.nav-item`), marka logosu (`.brand-logo-img`) ve daraltılmış moddaki alt kontrol butonları `40×40px`'ten eşit şekilde **`48×48px`** (`1:1` kare) ölçüsüne büyütüldü; buton içi ikonlar `22×22px` yapıldı ve dar sidebar genişliği `68px` olarak dengelendi.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`.brand-logo-img`, `.nav-item`, `.nav-item-left svg`, `.app-shell.is-collapsed` `48×48px` eşit ölçüler)
- **Geri Alma (Rollback):** `public/css/base.css` önceki `40px` ölçülerine döndürülebilir.

---

## [2026-11-21 13:59] — Sidebar Aktif Buton İçe Doğru Işıklandırma (Inner Glow) & Aktif Cihaz Sayısı Rozeti
- **Özet:** Sidebar navigasyon butonlarında seçili (`.active`) buton için kenarlardan merkeze doğru içe aydınlatma (`radial-gradient` + `inset` glow ve parlak kenarlık) uygulandı. Aktif cihaz bulunan odalarda (`activeCount > 0`) ikon kehribar (`#f59e0b`) rengiyle vurgulanır ve hem açık hem de daraltılmış (`1:1` kare) sidebar modunda sağ üst köşede dairesel aktif cihaz sayısı rozeti (`.nav-badge`) gösterilir (`0` olanlarda gizlenir).
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`.nav-item`, `.nav-item.active` içe doğru ışıklandırma, `.nav-item.has-active`, `.nav-badge` açık ve dar mod konumlandırması)
  - `public/js/components.js` (`renderNavigation` içinde `has-active` sınıfı ve yalnızca `activeCount > 0` olduğunda rozet gösterimi)
- **Geri Alma (Rollback):** `public/css/base.css` ve `public/js/components.js` önceki sürüme döndürülebilir.

---

## [2026-11-21 13:52] — Anahtar (`switch`) Kartlarındaki Alt Durum Bloğunun Kaldırılması
- **Özet:** `switch` tipi kartların (`Tavan Işık`, `UPS Prizi`, `Sunucu WOL` vb.) alt kısmındaki `"Aktif • Kapatmak için dokun"` / `"Kapalı • Açmak için dokun"` yazılı `.switch-status-bar` bloğu tamamen kaldırıldı.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`switch-status-bar` HTML çıktısı ve güncellemesi kaldırıldı)
  - `public/css/components.css` (`.switch-status-bar` ve `.switch-bar-dot` stilleri kaldırıldı)
- **Geri Alma (Rollback):** `public/js/components.js` ve `public/css/components.css` önceki sürüme döndürülebilir.

---

## [2026-11-21 13:51] — Alt Bar Slider (`sliderStyle: 'bar'`) Kartlarının Ayrı Varyant Olarak Eklenmesi
- **Özet:** Arka plan yüzeyinden kaydırmalı (`sliderStyle: 'surface'`) kartların yanı sıra, önceki alt dokunmatik barlı (`.touch-slider`) ve fan kademeli (`.fan-steps` `0 | 1 | 2 | 3`) tasarım `sliderStyle: 'bar'` seçeneğiyle ayrı kart varyantı olarak korundu. `Merkez` (`hub-main`) odasına hem yüzey slider (`LED Dimmer`, `Kabin Fanı`) hem de alt barlı slider (`Spot Dimmer`, `Egzoz Fanı`) kartları yan yana eklendi.
- **Etkilenen Dosyalar:**
  - `config/spaces.config.js` (`Merkez` odasına `sliderStyle: 'bar'` olan `Spot Dimmer` ve `Egzoz Fanı` kartları eklendi)
  - `public/js/components.js` (`sliderStyle: 'bar'` ve `'surface'` çift varyant desteği)
- **Geri Alma (Rollback):** `config/spaces.config.js` ve `public/js/components.js` önceki sürüme döndürülebilir.

---

## [2026-11-21 13:47] — Tam Yüzey Arka Plan Slider Etkileşimi & Drag-Drop Sıralama Düzenleme Modu
- **Özet:** `dimmer`, `fan` ve `slider` kartlarında alt slider barı yerine doğrudan kartın arka plan yüzeyini yatay kaydırarak (`0–100%`) değer değiştirme (`has-surface-slider`, `.card-surface-fill`, canlı metrik/durum önizlemesi ve WebSocket senkronizasyonu) tamamlandı; karta tek dokunuş/tıklama yine aç/kapa yapar. Kart yüzeyinde kaydırma ile kart sıralama sürüklemesinin çakışmaması için üst çubuktaki düzenleme (`#btn-toggle-edit`), **Kaydet** (`#btn-save-edit`) ve **Vazgeç** (`#btn-cancel-edit`) butonlarının ikonları (`edit`, `check`, `x`) ve olay dinleyicileri bağlandı; sıralama modu aktifken kartların sağ üstünde `.card-drag-handle` (`grip`) tutamacı görünür ve kartlar sürükle-bırak ile yeniden sıralanabilir.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`applySurfaceSliderPreview`, `patchDeviceCard` içinde `.card-surface-fill` güncellemesi, yüzey slider `pointermove` ve `is-edit-mode` drag-drop ayrımı)
  - `public/js/app.js` (`#icon-toggle-edit`, `#icon-cancel-edit`, `#icon-save-edit` ikonları ve `Kaydet` / `Vazgeç` sıralama modu yönetimi)
  - `public/css/components.css` (`.is-sliding`, `.has-surface-slider` ve `body.is-edit-mode` tutamaç/metrik görünürlüğü)
- **Geri Alma (Rollback):** İlgili JS ve CSS dosyaları önceki sürüme döndürülebilir.

---

## [2026-11-20 18:36] — Cihaz Kartı İkon Arka Planlarının Koyu/Kontrast Yapılması & Menü Buton İnce Çizgisi
- **Özet:** Canlı ve açık tonlu kiosk arka planında kartların ana ikonlarının (`.device-icon`) silikleşmesini önlemek için ikon kutularına derin koyu baz (`#090e1a`) ve ince belirgin kenarlık (`rgba(255, 255, 255, 0.12)`) verildi. Aktif (`is-on`) moddaki dimmer, fan, anahtar ve iklimlendirme ikonları donuk pastel şeffaflık yerine doymuş renk karışımlı koyu arka plan (`color-mix`) ve neon kenarlıkla yüksek kontrastlı hale getirildi. Sol dock altındaki "Menüyü Kapat" ve "Oturumu Kapat" butonlarının dikey ayırıcı çizgisi ve yükseklikleri (`38px`) netleştirildi.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-icon` ve aktif varyantların arka plan & kenarlık renkleri)
  - `public/css/base.css` (`.btn-ghost`, `.btn-icon` ölçü ve ayırıcı çizgi renk netliği)
- **Geri Alma (Rollback):** İlgili CSS dosyaları önceki sürüme döndürülebilir.

---

## [2026-11-20 18:19] — Canlı Kobalt Mavi & Zümrüt Teal Kiosk Arka Planı & Frosted Glass Karolar
- **Özet:** Paylaşılan referans görseldeki canlı Kobalt Mavi, Periwinkle ve Zümrüt Teal tonlu arka plan saf CSS katmanlı gradient olarak uygulandı; kart ve paneller bu canlı arka planı şık şekilde geçiren gölgesiz frosted-glass (`rgba(14, 23, 46, 0.40)`, `blur(12px)`) tonlarına ayarlandı.
- **Etkilenen Dosyalar:**
  - `public/css/tokens.css` (Frosted-glass yarı saydamlık ve parlak cam kenarlıkları)
  - `public/css/base.css` (Canlı 4 katmanlı Kobalt Mavi / Teal kiosk duvar kağıdı)
  - `SYSTEM_PLAN_AND_RULES.md` (Canlı Kiosk Duvar Kağıdı & Frosted Glass kuralı)
- **Geri Alma (Rollback):** `public/css/tokens.css` ve `public/css/base.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 18:15] — Gerçek Donanım Kiosk / APK Paneli Dönüşümü
- **Özet:** Web sitesi hissini tamamen kaldırmak için varsayılan görünüm tek oda kiosk moduna (`Merkez`) alındı; üstteki büyük senaryo banner'ı kaldırılarak oda sensörleri ve ikonlu hızlı senaryolar tek birleşik üst durum çubuğunda toplandı. Arka plan derin grafit/karbon donanım yüzeyine geçirildi ve mobil APK ekranları için `2` sütunlu sıkı kiosk karo ızgarası eklendi.
- **Etkilenen Dosyalar:**
  - `public/index.html`, `public/js/state.js`, `public/js/app.js`, `public/js/components.js` (Tek oda varsayılanı, birleşik üst durum & ikonlu senaryo şeridi)
  - `public/css/tokens.css`, `public/css/base.css`, `public/css/components.css` (Donanım grafit yüzeyi, birleşik topbar ve `361–640px` 2 sütunlu mobil karo ızgarası)
  - `SYSTEM_PLAN_AND_RULES.md` (APK/Kiosk paneli ve donanım yüzeyi kuralları güncellendi)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-20 17:52] — Menü Kapatıldığında Logo Konumu & Boşluklarının Sabitlenmesi
- **Özet:** Menü açılıp kapatıldığında logonun üst/alt boşluklarının ve boyutunun değişmemesi için `.brand-logo-img` her iki modda `40×40px` olarak eşitlendi; `.is-collapsed` modunda `.sidebar` (`10px 8px`) ve `.brand` (`4px 0 10px`) dikey paddingleri açık modla birebir sabitlendi.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`.brand-logo-img`, `.is-collapsed .sidebar`, `.is-collapsed .brand`)
- **Geri Alma (Rollback):** `public/css/base.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 17:51] — Ana Başlıkların Letter-Spacing Değeri `0` Yapıldı
- **Özet:** Giriş ekranı ana başlığı (`.auth-logo h1`) ve üst panel ana başlığı (`.topbar-left h2`) için `letter-spacing` değerleri `0` olarak güncellendi.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`.auth-logo h1`, `.topbar-left h2`)
- **Geri Alma (Rollback):** `public/css/base.css` önceki değerlere döndürülebilir.

---

## [2026-11-20 17:49] — Alt Buton Hizalaması, İkon Ayırıcı Çizgi & Sidebar Başlık Büyütme
- **Özet:** `Menüyü Kapat` ve `Oturumu Kapat` butonları eşit `36px` yüksekliğe getirildi; ikonlar sola yaslanıp sağ kenarlarına yukarıdan aşağı tam boy ince ayırıcı çizgi (`border-right`) eklendi. Açık sidebar'da `TEKFIKIR - IOT` (`0.98rem`) ve `AKILLI YAŞAM ALANLARI` (`0.67rem`) başlık boyutları büyütüldü.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`.btn-ghost`, `.btn-icon`, `.brand-title`, `.brand-sub`)
- **Geri Alma (Rollback):** `public/css/base.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 17:47] — Sidebar Gizle Butonu Alt Kısma (`Menüyü Kapat`) Taşındı
- **Özet:** Üst logo yanındaki daraltma butonu kaldırılarak alt kısımdaki `Oturumu Kapat` butonunun hemen üstüne `.btn-ghost` stilinde **Menüyü Kapat** butonu olarak taşındı; dar modda `40×40px` `1:1` kare ikon buton olarak kalır.
- **Etkilenen Dosyalar:**
  - `public/index.html` (`#sidebar-toggle-btn` alt kısma taşındı, `Menüyü Kapat` etiketi eklendi)
  - `public/js/app.js` (`#sidebar-toggle-icon` ikonu güncellenir)
  - `public/css/base.css` (`.btn-sidebar-toggle`, `.btn-icon` ve eski `.sidebar-toggle-btn` temizliği)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-20 17:46] — Marka Başlığı: `TEKFIKIR - IOT` & Alt Başlık: `AKILLI YAŞAM ALANLARI`
- **Özet:** Sidebar, giriş ekranı ve sayfa başlığı `TEKFIKIR - IOT`, alt başlık ise `AKILLI YAŞAM ALANLARI` olarak güncellendi; `208px` sidebar içine tek satırda taşmadan sığacak şekilde font boyutları ayarlandı.
- **Etkilenen Dosyalar:**
  - `public/index.html` (`TEKFIKIR - IOT` ve `AKILLI YAŞAM ALANLARI`)
  - `public/css/base.css` (`.brand-title` `0.86rem`, `.brand-sub` `0.58rem`)
- **Geri Alma (Rollback):** `public/index.html` ve `public/css/base.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 17:43] — Sidebar ve Sistem Başlığı: Tekfikir IoT
- **Özet:** Sidebar, giriş ekranı ve sayfa başlığı **Tekfikir IoT** olarak güncellendi; tek satırda temiz sığması için `.brand-title` `0.94rem` (`white-space: nowrap`) olarak ayarlandı.
- **Etkilenen Dosyalar:**
  - `public/index.html` (`<title>`, giriş başlığı ve sidebar başlığı)
  - `public/css/base.css` (`.brand-title`)
- **Geri Alma (Rollback):** `public/index.html` ve `public/css/base.css` önceki başlığa döndürülebilir.

---

## [2026-11-20 17:41] — Özel SVG Favicon (`favicon.svg` 1:1 ViewBox) & Başlık Letter-Spacing `0`
- **Özet:** `public/img/favicon.svg` dosyası kenar kesilmelerini önlemek için dört tarafında güvenli boşluk bulunan net `1:1` kare (`256×256px`, `viewBox="-0.18 -0.33 2.64 2.64"`) oranına ayarlandı ve `index.html` içindeki tüm favicon/touch-icon alanlarına bağlandı. Sidebar başlığı (`TFR IOT`) `letter-spacing` değeri `0` yapıldı.
- **Etkilenen Dosyalar:**
  - `public/img/favicon.svg` (`1:1` güvenli `viewBox` padding)
  - `public/index.html` (`icon`, `shortcut icon`, `apple-touch-icon` -> `/img/favicon.svg`)
  - `public/css/base.css` (`.brand-title` `letter-spacing: 0`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-20 15:58] — Kart Sağ Üst Sürükleme İkonunun Kaldırılması
- **Özet:** Kartların sağ üst köşesine eklenen 6 noktalı `.drag-handle` ikonu kaldırıldı; uzun basma (`240ms`) + `touchmove`/`contextmenu` korumalı dokunmatik sürükle-bırak mekanizması korundu.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`.drag-handle` HTML öğesi kaldırıldı)
  - `public/css/components.css` (`.drag-handle` stilleri kaldırıldı)
- **Geri Alma (Rollback):** `public/js/components.js` ve `public/css/components.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:57] — Mobil & Tablet Dokunmatik Drag-Drop Tutamacı (`touch-action: none`)
- **Özet:** Tablet ve telefonlarda tarayıcının sayfa kaydırma hareketiyle çakışmasını önlemek için her kartın sağ üstüne `24×24px` 6 noktalı sürükleme tutamacı (`.drag-handle`, `touch-action: none`) eklendi. Ayrıca sürükleme sırasında `touchmove` (`passive: false`) ve `contextmenu` engellendi.
- **Etkilenen Dosyalar:**
  - `public/js/icons.js` (`grip` 6 noktalı flat ikonu eklendi)
  - `public/js/components.js` (`.drag-handle` HTML'i, anında dokunmatik sürükleme ve `touchmove`/`contextmenu` koruması)
  - `public/css/components.css` (`.drag-handle` stilleri ve `touch-action: none`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-20 15:55] — Kartlar İçin Drag & Drop Sıralama (Canlı Yerleşim & Saydam Sürükleme)
- **Özet:** Odalardaki cihaz kartları fare ile sürükleyerek veya dokunmatik ekranda kısa basılı tutarak (`240ms`) sürükle-bırak ile yeniden sıralanabilir hale getirildi. Sürüklenen kart yarı saydam (`.drag-ghost`) olurken, gezdirilen konumda grid içinde anlık yerleşmiş gibi önizleme (`.is-dragging` canlı yer değiştirme) gösterir ve yeni sıra WebSocket üzerinden tüm cihazlara senkronize edilir.
- **Etkilenen Dosyalar:**
  - `src/state/stateManager.js`, `src/ws/wsHandler.js` (`reorderDevices` ve `space:reorder` WebSocket olayı)
  - `public/js/state.js` (`applyLocalReorder`, `sendDeviceReorder`)
  - `public/js/components.js` (Pointer Events tabanlı fare + dokunmatik Drag & Drop motoru)
  - `public/css/components.css` (`.is-dragging`, `.drag-ghost`, `body.is-reordering`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-20 15:52] — Fan Oto Modu Kaldırıldı & Kart Dış Paddingleri Sıkılaştırıldı
- **Özet:** Fan kartlarından `Oto (A)` modu kaldırılarak `0 | 1 | 2 | 3` kademelerine indirildi. Tüm cihaz kartlarının dış çerçeve padding'i `12px`'den `9px`'e (`gap: 8px`) azaltılarak daha sıkı ve kompakt görünüm sağlandı.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`['0', '1', '2', '3']` fan kademeleri)
  - `src/state/stateManager.js` (fan kademesi `0..3` aralığı)
  - `public/css/components.css` (`.device-card` `padding: 9px; gap: 8px;`)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-20 15:51] — PWM / Dimmer / Slider Kartları Kapatıldığında Sıfırlanma
- **Özet:** `dimmer`, `slider` ve `fan` kartları kapatıldığında (`on: false`) dokunmatik bar ve yüzde göstergesi otomatik olarak `%0` konumuna iner; tekrar açıldığında ise önceki seviye (`lastValue` / `lastPwm`) geri yüklenir.
- **Etkilenen Dosyalar:**
  - `src/state/stateManager.js` (`updateDevice` kapatma/açma değer sıfırlama ve geri yükleme mantığı)
- **Geri Alma (Rollback):** `src/state/stateManager.js` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:49] — Kart İkon Kutusu & Başlık/Mod Kareleri Yükseklik Eşitleme + 6px Mod Radius
- **Özet:** `.device-icon` ve `.device-info` yükseklikleri tam `44px` olarak eşitlendi (`justify-content: space-between`), böylece başlık üstü ve mod karelerinin altı soldaki ikon kutusuyla piksel düzeyinde hizalandı. Fan ve klima mod karelerinin `border-radius` değeri `2px` azaltılarak `calc(var(--radius-card) - 2px)` (`6px`) yapıldı.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-icon`, `.device-info`, `.fan-step-btn`, `.climate-mode-btn`)
- **Geri Alma (Rollback):** `public/css/components.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:47] — Metrik Üst Hizalama & Fan Başlık Altı 5'li Kare Kademe Butonları
- **Özet:** Sağ üst yüzde/derece göstergeleri (`.device-metric`) ikon kutusunun üst kenarına (`align-self: flex-start`) hizalandı. Fan kartlarındaki alt durum yazısı kaldırılarak yerine klima mod butonlarıyla aynı boyutta (`24×24px`) 5 adet `1:1` kare buton (`0`, `1`, `2`, `3`, `A`) yerleştirildi; PWM slider sürüklendikçe ilgili kare anlık aktifleşir.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-metric` `align-self: flex-start`, `.fan-steps` `margin-top: 4px`)
  - `public/js/components.js` (Fan başlık altı 5 kare buton ve anlık slider senkronizasyonu)
- **Geri Alma (Rollback):** `public/css/components.css` ve `public/js/components.js` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:45] — Klima Ünite İkonu (`acUnit`) & Merkez WOL Kartı (`Sunucu WOL`)
- **Özet:** Klima Ünitesi kartının ana ikonu split klima cihazı görünümünde `acUnit` ikonuyla değiştirildi (kar tanesi ikonu Soğut modu için korundu). Merkez odasına Wake-on-LAN (WOL) için `Sunucu WOL` kartı (`wol` ikonu ile) eklendi.
- **Etkilenen Dosyalar:**
  - `public/js/icons.js` (`acUnit` ve `wol` flat ikonları eklendi)
  - `config/spaces.config.js` (`merkez-climate` ikonu `acUnit`, yeni `merkez-wol-server` / `Sunucu WOL` kartı)
- **Geri Alma (Rollback):** `public/js/icons.js` ve `config/spaces.config.js` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:43] — Tam Kart Simetrisi: Fan Hızlı Modlar Kaldırıldı & Klima İkonlu Modlar Başlık Altına Alındı
- **Özet:** Tüm cihaz kartlarının birebir aynı yükseklikte ve simetrik olması için fan kartlarındaki hızlı mod satırı kaldırıldı. Klima kartındaki mod butonları başlığın altındaki alt yazının yerine `24×24px` ikonlu butonlar (Soğut, Isıt, Nem, Oto) olarak taşındı.
- **Etkilenen Dosyalar:**
  - `public/js/icons.js` (`flame` ısıtma ikonu eklendi)
  - `public/js/components.js` (Fan hızlı mod satırı kaldırıldı, klima başlık altı ikonlu mod butonları eklendi)
  - `public/css/components.css` (`.climate-mode-btn` `24×24px` ikon buton stilleri)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-20 15:41] — Sağ Üst Yüzde/Derece Fontu Light (300) & Büyük Boyut (1.75rem)
- **Özet:** Kartların sağ üst köşesindeki yüzde ve derece göstergeleri (`.device-metric`) daha zarif görünüm için `font-weight: 300` (Light) ve `font-size: 1.75rem` olarak güncellendi.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.device-metric`)
- **Geri Alma (Rollback):** `public/css/components.css` içinde `.device-metric` değerleri `1.35rem` / `700` olarak geri alınabilir.

---

## [2026-11-20 15:39] — Sağ Üst Büyük Yüzde/Derece Göstergesi & Gereksiz Etiketlerin Kaldırılması
- **Özet:** Kartların içindeki `Parlaklık` ve `Konum` yazıları kaldırıldı. Yüzde (`%`) ve klima derece (`°C`) değerleri kartların sağ üst köşesinde büyük, yüksek kontrastlı fontla (`.device-metric`, `1.35rem`, `tabular-nums`) gösterilmeye başlandı.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`getDeviceMetricText`, `.device-metric` sağ üst yerleşimi ve canlı slider güncellemesi)
  - `public/css/components.css` (`.device-metric` tipografi ve aktif renk stilleri)
- **Geri Alma (Rollback):** `public/js/components.js` ve `public/css/components.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:37] — Klima `+/−` Dikey Hizalama & Fan `1:1` Kare Mod Butonları (`A`)
- **Özet:** Klima ünitesindeki `+` ve `−` butonları piksel hassasiyetli dikey/yatay ortalama (`display: grid; place-items: center` + vektörel flat SVG) ile düzeltildi. Fan hızlı mod butonları `24×24px` (`1:1`) tam kare yapıldı ve `Oto` etiketi `A` olarak kısaltıldı.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`['0', '1', '2', '3', 'A']` ve klima `+/−` SVG ikonları)
  - `public/css/components.css` (`.fan-steps .fan-step-btn` `24×24px` kare, `.climate-step-btn` `display: grid; place-items: center`)
- **Geri Alma (Rollback):** `public/js/components.js` ve `public/css/components.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:34] — Smoked-Glass Kontrast İyileştirmesi & Oda Renk Uyumu
- **Özet:** Çok renkli arka plan üzerinde kapalı/açık kartların net ayrışması için kart yüzeyleri yüksek kontrastlı smoked-glass (`rgba(10, 14, 24, 0.74–0.86)`) tonuna çekildi ve metin kontrastları artırıldı. Ayrıca `switch` ve `slider` kartlarındaki aktif ikon, kenarlık ve durum çubuğu renkleri odanın kendi `--space-accent` rengiyle tamamen uyumlu hale getirildi (renk çakışması giderildi).
- **Etkilenen Dosyalar:**
  - `public/css/tokens.css` (Smoked-glass yüzey ve metin kontrastları)
  - `public/css/components.css` (Oda rengiyle tam uyumlu aktif kart ikon/border/slider renkleri)
- **Geri Alma (Rollback):** `public/css/tokens.css` ve `public/css/components.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:32] — 3 Renkli Glass Mesh Arka Plan & Yarı Saydam Cam Yüzeyler
- **Özet:** Sade koyu arka plan yerine `box-shadow` ve ağır `blur()` küreleri olmadan saf CSS `radial-gradient` / `linear-gradient` tabanlı 3 renkli (Camgöbeği Mavi, Zümrüt Teal, Mor) canlı arka plan oluşturuldu; kart ve panel yüzeyleri bu renklerin cam arkasından hissedileceği şekilde daha saydam glass tonlarına çekildi.
- **Etkilenen Dosyalar:**
  - `public/css/tokens.css` (Yarı saydam glass yüzey ve kenarlık tonları)
  - `public/css/base.css` (3 renkli `radial-gradient` + `linear-gradient` arka plan)
- **Geri Alma (Rollback):** `public/css/tokens.css` ve `public/css/base.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:29] — Merkez Odası İçin Tüm Kart Stilleri (Aydınlatma, Dimmer, Fan, Klima, Priz, Perde)
- **Özet:** Merkez odasına sistemde kullanılacak tüm kart tipleri eklendi: Aydınlatma (`switch`), LED Dimmer (`dimmer`), Kabin Fanı (`fan`), Klima Ünitesi (`climate` — Soğut/Isıt/Nem/Oto modları + `-`/`+` derece kontrolü), UPS Prizi (`switch`) ve Stor Perde (`slider`). Tüm kartlar aynı yükseklik ve `8px` radius simetrisiyle hizalandı.
- **Etkilenen Dosyalar:**
  - `config/spaces.config.js` (`hub-main` / `Merkez` odası 6 farklı kart tipiyle güncellendi)
  - `src/state/stateManager.js` (`climate` tipi için `targetTemp` ve `mode` güncelleme desteği)
  - `public/js/icons.js` (`climate` flat ikonu eklendi)
  - `public/js/components.js` (`climate` kartı render, `patchDeviceCard` ve olay yönetimi)
  - `public/css/components.css` (`.climate-modes`, `.climate-bar`, `.climate-step-btn`, `.climate-meter` stilleri)
- **Geri Alma (Rollback):** İlgili dosyalar önceki sürüme döndürülebilir.

---

## [2026-11-20 15:27] — Fan Kartı Yükseklik Eşitleme (Kompakt Kademe Seçici)
- **Özet:** Fan kartlarının diğer cihaz kartlarından daha yüksek görünmesine neden olan ayrı `.fan-steps` satırı kaldırıldı; bunun yerine kompakt hızlı mod butonları (`0 | 1 | 2 | 3 | Oto`) doğrudan PWM slider başlığı satırına (`.slider-header-fan`) entegre edildi. Böylece tüm cihaz kartları eşit yüksekliğe ve tam simetriye kavuştu.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`fan` kademe butonları `.slider-header-fan` içine alındı)
  - `public/css/components.css` (`.slider-header-fan`, kompakt `.fan-steps` ve `22px` yükseklikli `.fan-step-btn`)
- **Geri Alma (Rollback):** `public/js/components.js` ve `public/css/components.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:25] — Mobil Pull-to-Refresh Düzeltmesi & Kare Buton Border Kesilme Giderimi
- **Özet:** Mobil/tablette aşağı çekerek sayfa yenilemenin (pull-to-refresh) çalışmasını engelleyen `body/main-content` `overflow: hidden` kilidi kaldırıldı; sidebar ve topbar `position: sticky` yapıldı. Ayrıca kapalı sidebar genişliği `58px` -> `60px` (`padding: 8px`) yapılarak `40×40px` aktif butonun sağ border'ının `1px` kesilmesi düzeltildi.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (Doğal sayfa kaydırma + sticky dock/topbar + `60px` dar sidebar genişliği)
- **Geri Alma (Rollback):** `public/css/base.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:23] — Kalıcı Oturum (`.env`) & Gölgesiz Glass / Gradient Kiosk Tasarımı
- **Özet:** `node --watch` yeniden başlarken rastgele `SESSION_SECRET` üretilmesi nedeniyle tablet oturumunun düşmesi sorunu kalıcı `.env` oluşturularak çözüldü. Web 2.0 düz görünüm yerine `box-shadow` olmadan yarı saydam glass yüzeyler, arka plan `radial-gradient` derinliği ve aktif kartlarda `linear-gradient` stillendirmeler uygulandı.
- **Etkilenen Dosyalar:**
  - `.env` (Oluşturuldu — `.gitignore` ile korunur; kalıcı `SESSION_SECRET` ve `PORT=3004`)
  - `public/css/tokens.css`, `public/css/base.css`, `public/css/components.css` (Gölgesiz glass & gradient yüzeyler)
  - `SYSTEM_PLAN_AND_RULES.md` (Gölgesiz Glass & Gradient kuralı güncellendi)
- **Geri Alma (Rollback):** CSS dosyaları önceki sürüme döndürülebilir.

---

## [2026-11-20 15:21] — Daraltılmış Aktif Kare Çizgi Düzeltmesi & Genişlik Taşma Önlemi
- **Özet:** Kapalı sidebar'daki `1:1` kare aktif butonun sol kenarında köşeli taşmaya neden olan `::before` çubuğu gizlendi; `.app-shell` genişliği `100vw` yerine `100%` yapılarak yatay taşma engellendi ve `.topbar` dar ekranlar için `flex-wrap: wrap` ile güvenli hale getirildi.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`.is-collapsed .nav-item.active::before` gizlendi, `width: 100%`, `.topbar` `flex-wrap: wrap`)
- **Geri Alma (Rollback):** `public/css/base.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:20] — Daraltılmış Sidebar Butonları Net 1:1 Kare (40×40px)
- **Özet:** Sidebar gizli (ikon) modundayken logo, aç/kapa butonu, tüm oda/alan butonları, durum göstergesi ve çıkış butonu net `40×40px` (`1:1`) kare oranına getirildi.
- **Etkilenen Dosyalar:**
  - `public/css/base.css` (`.app-shell.is-collapsed` altındaki tüm öğeler `40×40px` `1:1` kare)
- **Geri Alma (Rollback):** `public/css/base.css` önceki `.is-collapsed` kurallarına döndürülebilir.

---

## [2026-11-20 15:18] — Gizlenebilir & Sabitlenebilir Sidebar (İkon Şeridi + Kalıcı Tercih)
- **Özet:** Sidebar hem gizlenebilir (ikonlar kalacak şekilde `58px` dar mod) hem de açık şekilde sabitlenebilir (`208px` tam mod) hale getirildi. Kullanıcının seçimi `localStorage` (`tfr_sidebar_collapsed`) üzerinden kalıcı olarak saklanır.
- **Etkilenen Dosyalar:**
  - `public/index.html` (`#sidebar-toggle-btn` eklendi)
  - `public/js/icons.js` (`chevronLeft`, `chevronRight` ikonları eklendi)
  - `public/css/base.css` (`.app-shell.is-collapsed` ve `.sidebar-toggle-btn` stilleri)
  - `public/js/app.js` (Açma/gizleme ve `localStorage` sabitleme mantığı)
- **Geri Alma (Rollback):** `public/js/app.js` ve `public/css/base.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:16] — Kart Simetrisi, Switch Durum Çubuğu & Fan Kademe Taşma Düzeltmesi
- **Özet:** Fan kartındaki 5'li kademe seçicinin sağdan taşma sorunu (`minmax(0, 1fr)`, `0.68rem`, `overflow: hidden`) çözüldü. Priz/anahtar kartlarındaki boşluğu gidermek ve tüm kartları aynı taban çizgisinde simetrik hizalamak için `38px` yüksekliğinde `.switch-status-bar` eklendi ve `.slider-wrap` alt hizaya (`margin-top: auto`) sabitlendi.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`switch` cihazlar için `.switch-status-bar` ve `patchDeviceCard` güncellemesi)
  - `public/css/components.css` (`.devices-grid` minimum `255px`, `.device-card` `min-width: 0; overflow: hidden`, `.fan-steps` taşma düzeltmesi, `.switch-status-bar` simetrik alt çubuk)
- **Geri Alma (Rollback):** `public/js/components.js` ve `public/css/components.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:13] — Kart Üzerine Basarak Aç/Kapa & 2 Kelimelik Kısa İsimlendirmeler
- **Özet:** Cihaz kartlarındaki sağ üst toggle switch butonları kaldırıldı; artık kartın üzerine basıldığında cihaz açılıp kapanır (PWM `.touch-slider` ve fan kademe butonları bağımsız çalışır). Tüm cihaz ve senaryo isimleri en fazla 2 kelime olacak şekilde kısaltıldı.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (Switch HTML'i kaldırıldı, kart tıklama ile `on/off` tetiklemesi eklendi)
  - `public/css/components.css` (`.device-card` `cursor: pointer`)
  - `config/spaces.config.js` (Tüm cihaz ve senaryo isimleri 2 kelimeye kısaltıldı)
- **Geri Alma (Rollback):** `public/js/components.js` ve `config/spaces.config.js` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:11] — Dış Çerçevesiz Oda Kartları, Standart Font & Standart 8px Radius
- **Özet:** Oda/alan bölümlerinin dış çerçeve kutuları kaldırılarak cihaz kartları doğrudan panele yerleştirildi. Derece, `dBm`, yüzde (`%`) ve saat dahil tüm sayısal alanlar standart `Plus Jakarta Sans` fontuna (`tabular-nums`) alındı; sensör/düğüm rozetleri standart `8px` (`--radius-card`) radius ile hizalandı.
- **Etkilenen Dosyalar:**
  - `public/css/base.css`, `public/css/components.css` (`.space-section` dış çerçeve kaldırıldı, `--font-mono` -> `--font-sans`, rozetlerde `--radius-card`)
  - `SYSTEM_PLAN_AND_RULES.md` (Sayısal değerlerde standart font kuralı eklendi)
- **Geri Alma (Rollback):** `public/css/base.css` ve `public/css/components.css` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:08] — Tam Ekran Kiosk Paneli İskeleti & Mat Karbon Renk Paleti
- **Özet:** Web sitesi görünümünden tamamen çıkılarak `100vw × 100dvh` kenardan kenara tam ekran kiosk paneli iskeleti kuruldu. Standart lacivert/mavi tonlar yerine mat karbon/obsidyen donanım tonları (`#08090c`, `#0e1015`, `#14171f`), ince üst durum çubuğu, sol sabit dock ve sıkı kontrol ızgarası uygulandı.
- **Etkilenen Dosyalar:**
  - `SYSTEM_PLAN_AND_RULES.md` (Kiosk Paneli İskeleti kuralı eklendi)
  - `public/css/tokens.css`, `public/css/base.css`, `public/css/components.css` (Tam ekran kiosk iskeleti ve mat karbon palet)
- **Geri Alma (Rollback):** `git checkout dba1e6d` veya önceki CSS dosyalarına dönüş.

---

## [2026-11-20 15:06] — Dokunmatik Dostu Geniş Bar Slider (HomeKit PWM Stili)
- **Özet:** Dimmer, perde ve PWM fan hızı slider'ları dokunmatik ekranlarda çok daha rahat kullanılabilen kalın bar stiline (`.touch-slider`, dolgu çubuğu + beyaz dikey tutamaç çizgisi) geçirildi.
- **Etkilenen Dosyalar:**
  - `public/css/components.css` (`.touch-slider`, `.touch-slider-fill`, `.touch-slider-handle` stilleri)
  - `public/js/components.js` (Slider HTML yapısı, `patchDeviceCard` ve `input` event güncellemesi)
- **Geri Alma (Rollback):** `components.css` ve `components.js` içindeki slider bloğunu önceki `<input type="range">` stiline döndürün.

---

## [2026-11-20 15:05] — Sidebar Renk Noktalarının Kaldırılması, Buton Font Boyutu & Logo Letter-Spacing
- **Özet:** Sidebar butonlarının solundaki küçük renk daireleri kaldırıldı, buton yazı boyutu ~1px küçültüldü (`0.82rem`) ve logo başlığındaki (`TFR IOT`) `letter-spacing` değeri `-0.04em` olarak azaltıldı.
- **Etkilenen Dosyalar:**
  - `public/js/components.js` (`.nav-color-dot` HTML çıktısı kaldırıldı)
  - `public/css/base.css` (`.nav-color-dot` stilleri kaldırıldı, `.nav-item` `font-size: 0.82rem`, `.brand-title` `letter-spacing: -0.04em`)
- **Geri Alma (Rollback):** `public/js/components.js` ve `public/css/base.css` önceki değerlere döndürülebilir.

---

## [2026-11-20 15:02] — Sidebar Oda İsimleri & İkonları (Merkez, Ofis, Koridor, Makina, Montaj, Gözcü)
- **Özet:** Sidebar ve yaşam alanı isimleri/ikonları **Merkez**, **Ofis**, **Koridor**, **Makina**, **Montaj** ve **Gözcü** olarak güncellendi; her alana uygun özel flat ikonlar ve renk tonları eklendi.
- **Etkilenen Dosyalar:**
  - `public/js/icons.js` (`hub`, `door`, `cog`, `wrench`, `eye` ikonları eklendi)
  - `config/spaces.config.js` (6 alan ve cihazları yeni isimlere göre güncellendi)
  - `src/state/stateManager.js` (`home` ve `night` senaryoları yeni alan/cihaz ID'leriyle uyumlu hale getirildi)
- **Geri Alma (Rollback):** `config/spaces.config.js`, `public/js/icons.js` ve `src/state/stateManager.js` önceki sürüme döndürülebilir.

---

## [2026-11-20 15:00] — Sidebar SVG Logo (`logo-mini.svg`) & Sayfa İsmi (`TFR IOT`)
- **Özet:** Sidebar logosu yüksek keskinlikli vektörel `/img/logo-mini.svg` olarak güncellendi (ayrıca favicon olarak eklendi) ve sayfa/uygulama ismi **TFR IOT** yapıldı.
- **Etkilenen Dosyalar:**
  - `public/index.html` (`<title>TFR IOT</title>`, favicon, sidebar `logo-mini.svg` `<img>` ve marka adı)
  - `public/css/base.css` (`.brand-logo-img` vektörel logo stili)
  - `public/js/app.js` (eski `brand-icon` SVG ataması kaldırıldı)
- **Geri Alma (Rollback):** `public/index.html` ve `public/js/app.js` içindeki marka alanını önceki haline döndürün.

---

## [2026-11-20 14:55] — Varsayılan Sistem Fontu: Plus Jakarta Sans (Self-Hosted Variable WOFF2)
- **Özet:** Google Sans karakterine yakın, `200–800` (Light–ExtraBold) ağırlık aralığına ve tam Türkçe karakter desteğine sahip **Plus Jakarta Sans** yerel olarak eklendi ve sistemin varsayılan fontu yapıldı.
- **Etkilenen Dosyalar:**
  - `public/fonts/plus-jakarta-sans-latin.woff2` (Yeni, 27.3 KB)
  - `public/fonts/plus-jakarta-sans-latin-ext.woff2` (Yeni, 21.7 KB)
  - `public/css/tokens.css` (`@font-face` tanımları ve `--font-sans` güncellemesi)
  - `SYSTEM_PLAN_AND_RULES.md` (Tipografi kuralı eklendi)
- **Geri Alma (Rollback):** `tokens.css` içinde `--font-sans` değerini sistem fontlarına döndürün ve `public/fonts/` klasörünü kaldırın.

---

## [2026-11-20 14:52] — Kart Hover Yukarı/Aşağı Kayma (`translateY`) Stilinin Kaldırılması
- **Özet:** Senaryo ve cihaz kartlarında üzerine gelindiğinde oluşan yukarı/aşağı kayma (`translateY`) hareketi kaldırıldı ve bu kural kalıcı olarak sistem kurallarına eklendi.
- **Etkilenen Dosyalar:**
  - `SYSTEM_PLAN_AND_RULES.md` (`translateY` yasağı eklendi)
  - `public/css/components.css` (`.scene-card:hover` ve `.device-card:hover` üzerindeki `translateY` kaldırıldı)
- **Geri Alma (Rollback):** İstenirse `components.css` içinde hover renk geçişleri korunarak önceki sürüme dönülebilir.

---

## [2026-11-20 14:50] — Mobil Sol Sidebar, Sıkı Yerleşim & Tek Renk Line/Solid İkon Güncellemesi
- **Özet:** Mobil ve tablet ekranlarda da sidebar ekranın solunda (kompakt ikon şeridi olarak) konumlandırıldı, gereksiz padding ve boşluklar azaltıldı ve ikonlar tek renk (`currentColor`) line flat formata güncellendi.
- **Etkilenen Dosyalar:**
  - `SYSTEM_PLAN_AND_RULES.md` (Mobil sol sidebar, sıkı yerleşim ve monokrom flat ikon kuralları güncellendi)
  - `public/css/base.css`, `public/css/components.css` (Mobil/tablet sol sidebar 58px rail, sıkı padding ve boşluklar)
  - `public/js/icons.js` (Tek renk `currentColor` line flat ikonlar)
- **Geri Alma (Rollback):** `git checkout dba1e6d` veya önceki CSS/ikon dosyalarına dönüş.

---

## [2026-11-20 14:48] — Tailscale / LAN HTTP Erişimi İçin CSP `upgrade-insecure-requests` Düzeltmesi
- **Özet:** Tailscale IP (`http://100.124.25.27:3004`) üzerinden tablet/mobil erişimde tarayıcıların CSS/JS dosyalarını HTTPS'e yükseltip engellemesine neden olan `upgrade-insecure-requests` CSP direktifi HTTP modunda devre dışı bırakıldı ve sunucu açıkça `0.0.0.0` arayüzüne bağlandı.
- **Etkilenen Dosyalar:**
  - `server.js` (`helmet` CSP `upgradeInsecureRequests: null`, `0.0.0.0` bind)
- **Geri Alma (Rollback):** `server.js` içinde `helmet` yapılandırmasını önceki haline döndürün.

---

## [2026-11-20 14:45] — Flat İkon Kütüphanesi & Hafif CSS3 Kart Efektleri
- **Özet:** Tüm ikonlar keskin Flat (düz dolgu) SVG stiline geçirildi; kartlara GPU ve RAM'i zorlamayan estetik CSS3 `linear-gradient` vurguları ve akıcı `cubic-bezier` mikro etkileşimler eklendi.
- **Etkilenen Dosyalar:**
  - `SYSTEM_PLAN_AND_RULES.md` (Flat İkon ve Hafif CSS3 Efekt kuralları güncellendi)
  - `public/js/icons.js` (Tüm ikonlar flat dolgu SVG olarak yeniden yazıldı)
  - `public/css/components.css` (Hafif CSS3 gradient yüzeyler ve `translateY` / `rotate` mikro etkileşimleri eklendi)
- **Geri Alma (Rollback):** `git checkout dba1e6d` veya önceki `icons.js` / `components.css` sürümüne dönüş.

---

## [2026-11-20 14:42] — GPU Dostu Performans Optimizasyonu (Shadow, Glass Blur & Ağır Animasyonların İptali)
- **Özet:** Orta seviye mobil cihazlarda dahi sıfır takılma ile çalışması için `backdrop-filter`, `box-shadow`, arka plan `blur()` küreleri ve sürekli çalışan `@keyframes` animasyonları tamamen kaldırıldı; düz ve net yüksek kontrastlı yüzeylere geçildi.
- **Etkilenen Dosyalar:**
  - `SYSTEM_PLAN_AND_RULES.md` (Performans & Mobil Akıcılık kuralı eklendi)
  - `public/index.html` (`.ambient-bg` blur katmanı kaldırıldı)
  - `public/css/tokens.css`, `public/css/base.css`, `public/css/components.css` (Tüm `box-shadow`, `backdrop-filter`, `will-change` ve `@keyframes` kuralları kaldırıldı)
- **Geri Alma (Rollback):** `git checkout dba1e6d` veya ilgili CSS kurallarının geri yüklenmesi.

---

## [2026-11-20 14:39] — Tasarım Kuralları: Tek Noktadan 8px Radius & Oda Bazlı Renk Tonları
- **Özet:** Bütünleşik tek sayfa kuralı, oda bazlı özel renk tonları ve tüm sistemde tek noktadan yönetilen `8px` kart/bileşen radius kuralı eklendi ve uygulandı.
- **Etkilenen Dosyalar:**
  - `SYSTEM_PLAN_AND_RULES.md` (Bütünleşik mimari, oda renk tonu ve `8px` radius kuralları eklendi)
  - `config/spaces.config.js` (Her yaşam alanına `theme: { accent, glow }` renk tonu tanımlandı)
  - `public/css/tokens.css` (`--radius-card: 8px` merkezi radius değişkeni eklendi)
  - `public/css/base.css`, `public/css/components.css` (Sabit radius değerleri `--radius-card` ile birleştirildi; `--space-accent` oda renk stilleri eklendi)
  - `public/js/components.js` (Oda kartları, navigasyon ve topoloji kartlarına oda renk tonları bağlandı)
- **Geri Alma (Rollback):** `git checkout dba1e6d` veya `tokens.css` içindeki `--radius-card` değerini değiştirin.

---

## [2026-11-20 14:29] — Sistem Planı, Kurallar ve `npm run push` Otomasyonu
- **Özet:** Proje kuralları ve yol haritası belirlendi; değişiklik takip sistemi ve GitHub push komutu eklendi.
- **Etkilenen Dosyalar:**
  - `SYSTEM_PLAN_AND_RULES.md` (Yeni)
  - `CHANGELOG.md` (Yeni)
  - `scripts/git-push.mjs` (Yeni)
  - `package.json` (`"push"` scripti eklendi)
- **Geri Alma (Rollback):** `git checkout HEAD~1` veya ilgili dosyaların önceki commit'e döndürülmesi.

---

## [2026-11-20 14:08] — Sunucu Portu 3004 Olarak Güncellendi
- **Özet:** Varsayılan sunucu portu `3000` yerine `3004` olarak ayarlandı ve `node --watch server.js` servisi başlatıldı.
- **Etkilenen Dosyalar:**
  - `server.js` (`PORT` varsayılanı `3004`)
  - `.env.example` (`PORT=3004`, `ALLOWED_ORIGINS` `3004`)
- **Geri Alma (Rollback):** `server.js` ve `.env.example` içinde `3004` değerlerini önceki porta döndürün.

---

## [2026-11-20 14:06] — İlk Kurulum (v1.0.0 Tasarım ve Güvenlik İskeleti)
- **Özet:** Node.js (Express + `ws`) tabanlı ham dashboard dosyaları, üst düzey güvenlik katmanı ve 1 Ana Merkez + 4 Mini Merkez ESP32 simülasyon/tasarım arayüzü oluşturuldu.
- **Etkilenen Dosyalar:**
  - `package.json`, `.env.example`, `.gitignore`, `server.js`
  - `config/spaces.config.js`, `src/security/auth.js`, `src/state/stateManager.js`, `src/ws/wsHandler.js`
  - `public/index.html`, `public/css/*`, `public/js/*`
- **Geri Alma (Rollback):** İlk commit referansı.
