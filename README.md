# Yıldız Haritası · Android uygulaması

Bu dal (`android`) sitenin Android uygulamasının kaynağıdır. Site `main` dalındadır.

- Uygulama çevrimiçiyken canlı siteyi açar: https://azim14833.github.io/YildizHaritasi/
- İnternet yoksa derleme anındaki site kopyasını (uygulamanın içine gömülü) açar.
- Bu dala her gönderimde GitHub Actions APK'yı derler ve `apk` dalına `YildizHaritasi.apk` olarak yazar.
- Elle derlemek için: GitHub → Actions → "Android APK" → Run workflow.

## İmza

Depoda imza anahtarı yoktur. Derleme sunucusu kendi anahtarını üretip GitHub önbelleğinde
tutar; böylece yeni sürümler telefondaki eskisinin üzerine kurulur. Önbellek 7 gün
kullanılmazsa silinebilir; o zaman bir sonraki sürümü kurmadan önce eski uygulamayı kaldırman gerekir.

Kalıcı anahtar istersen deponun Settings → Secrets and variables → Actions bölümüne şunları ekle:
`YH_KEYSTORE_B64` (anahtar dosyasının base64 hâli), `YH_STORE_PASS`, isteğe bağlı `YH_KEY_ALIAS`, `YH_KEY_PASS`.
Derleme bunları görünce otomatik olarak kalıcı anahtarla imzalar.
