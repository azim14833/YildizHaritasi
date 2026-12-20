# Yıldız Haritası

Astroloji eğitimleri için hazırlanmış bir site: video dersler, burç rehberi,
galeri ve şifreyle korunan bir yönetim paneli.

Site artık küçük bir Node.js sunucusuyla çalışır. Sunucu üç iş yapar:

- sayfaları ve görselleri sunar,
- `/admin/` panelinde şifreyle giriş yaptırır,
- panelden yüklediğin görsel, video ve yazıları `data/content.json` dosyasına kaydeder.

## Çalıştırma

Klasördeki **`baslat.bat`** dosyasına çift tıkla. Bir komut penceresi açılır ve
şunları yazar:

```
Site : http://localhost:4173/
Panel: http://localhost:4173/admin/
```

`baslat.bat` çalışmazsa komut satırında:

```bash
cd C:\Users\pc\yildiz-haritasi
node server.js
```

Sunucu açık kaldığı sürece site çalışır. Pencereyi kapatırsan site de kapanır.

## Giriş bilgileri

- Panel adresi: `http://localhost:4173/admin/`
- Şifre: **`329961`**

Şifreyi panelin **Ayarlar** sekmesinden değiştirebilirsin.

Şifreyi komut satırından sıfırlamak istersen (sunucu kapalıyken):

```bash
node server.js --sifre YENI_SIFRE
```

Şifre düz metin olarak tutulmaz; `data/auth.json` içinde scrypt ile üretilmiş
bir özet durur. `data/` klasörünü kimseyle paylaşma.

## Panelde neler yapabilirsin

**Dersler sekmesi**

- “Yeni ders” ile ders ekle, sürükle yerine oklarla sırala, kopyala, sil.
- Kapak görselini yükle.
- Video için iki yol var:
  - **YouTube:** bağlantıyı yapıştır.
  - **Dosya:** “Video dosyası” kutusundan MP4/WebM yükle (800 MB'a kadar).
- Ders adı, açıklama, konu ve süre alanlarını doldur.
- “Henüz yayında değil” işaretliyse kartta “Yakında” görünür.

**Galeri sekmesi**

- Görsel yükle (JPG, PNG, WebP, GIF, AVIF, SVG · 30 MB'a kadar).
- Başlık, alt metin ve kısa not yaz. Sırayı oklarla değiştir.
- Görselin piksel ölçüsü yükleme sırasında otomatik doldurulur.

**Metinler sekmesi**

- Ana sayfa başlığı, giriş paragrafı, hakkında ve iletişim metinleri.
- “Üst duyuru şeridi” doldurulursa sitenin en üstünde ince bir şerit çıkar;
  boş bırakırsan görünmez.

**Ayarlar sekmesi**

- E-posta, Instagram ve YouTube bağlantıları.
- Şifre değiştirme.

Değişiklikler **Kaydet** düğmesine bastığında yayına girer. Kaydetmeden
sekmeyi kapatırsan tarayıcı seni uyarır.

## Dosya düzeni

```
yildiz-haritasi/
├─ baslat.bat            Çift tıkla, site açılsın
├─ server.js             Sunucu: giriş, yükleme, kayıt
├─ index.html            Ana sayfa
├─ admin/                Yönetim paneli (index.html + admin.js)
├─ css/
│  ├─ style.css          Sitenin tasarımı
│  └─ admin.css          Panelin tasarımı
├─ js/
│  ├─ content.js         Site içeriği (panel otomatik yazar)
│  └─ main.js            Oynatıcı, galeri, burç aracı, etkileşimler
├─ data/
│  ├─ content.json       Asıl içerik (panel buraya yazar)
│  ├─ auth.json          Şifre özeti — paylaşma
│  └─ ilk-sifre.txt      İlk şifre — okuduktan sonra sil
└─ assets/
   ├─ gorseller/         Hazır kapaklar ve galeri görselleri
   └─ uploads/           Panelden yüklenen dosyalar
```

## GitHub Pages'te panel (sunucusuz)

Site GitHub Pages'te de tam çalışır, yönetim paneli dahil:
`https://azim14833.github.io/YildizHaritasi/admin/`

Panel orada Node sunucusu yerine **GitHub API** ile çalışır; kaydettiğin her şey
depoya tek bir commit olarak gider ve GitHub Pages siteyi 1–2 dakikada yeniler.

**Her cihazda bir kez yapılacak kurulum**

1. https://github.com/settings/personal-access-tokens/new adresinde yeni anahtar oluştur:
   - Repository access → *Only select repositories* → `YildizHaritasi`
   - Permissions → **Contents: Read and write** (isteğe bağlı: **Actions: Read-only**,
     panel yayın durumunu gösterir)
2. Paneli aç, `github_pat_…` anahtarını yapıştır ve panel şifresi olarak **`329961`** yaz.
3. Anahtar o cihazda bu şifreyle şifrelenip (AES-GCM) saklanır. Sonraki girişlerde
   yalnızca şifreni yazarsın.

Şifreni unutursan girişteki “Şifremi unuttum / başka anahtarla bağlan” bağlantısıyla
anahtarı yeniden yapıştırırsın. Anahtarı kaybettiğinden şüphelenirsen GitHub'daki
anahtar sayfasından sil; panel anında erişimini kaybeder.

GitHub kipinde sınırlar: görsel 20 MB, video 95 MB. Uzun videoları YouTube'a
yükleyip bağlantısını eklemek daha iyi.

## Android uygulaması

APK'nın kaynağı deponun `android` dalındadır. O dala her gönderimde GitHub Actions APK'yı derler
ve `apk` dalına yazar. İndirme bağlantısı (sitenin alt kısmında da var):
https://github.com/azim14833/YildizHaritasi/raw/apk/YildizHaritasi.apk

## Sunucusuz açmak

`index.html` dosyasına çift tıklarsan site `js/content.js` içindeki içerikle açılır.
Yerel sunucuda kaydettiğin her değişiklik bu dosyaya da yazılır; yani klasörü
olduğu gibi GitHub'a yüklersen site panelde yaptığın hâliyle görünür.

## Yayına alma

- **GitHub Pages:** klasörü depoya yükle (yukarıdaki bölüm). Panel GitHub kipinde çalışır.
- **Kendi bilgisayarın / VPS / Render / Railway:** `node server.js`. İnternete açacaksan
  HTTPS kullan.

**`data/auth.json` dosyasını asla depoya yükleme.** `.gitignore` bunu engeller ama
GitHub sitesinden sürükle-bırakla yüklemede `.gitignore` çalışmaz; yüklediysen depodan sil.

## Yedekleme

Tüm içerik tek dosyada: `data/content.json`. Ara sıra bu dosyayı ve
`assets/uploads/` klasörünü bir yere kopyala; bilgisayar değişirse yanında
götürebilirsin.

## Burç metinleri

Panelin **Burçlar** sekmesinde on iki burcun adı, tarih aralığı, yönetici
gezegeni, anahtar kelimeleri, açıklaması, güçlü yanı ve zorlandığı yer
düzenlenir. `baslangic` / `bitis` alanları “Güneş burcunu bul” aracının
kullandığı `AA-GG` tarihleridir; art arda gelmeleri gerekir.

Burçların elementi (`Ateş`, `Toprak`, `Hava`, `Su`) panelden değiştirilmez;
filtre düğmeleri bu sabit listeye göre çalışır.
