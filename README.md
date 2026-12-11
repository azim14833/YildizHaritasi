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
- Şifre: **`yildiz2026`**

Şifresi `data/ilk-sifre.txt` dosyasında da yazılı. Girdikten sonra panelin
**Ayarlar** sekmesinden şifreni değiştir ve `data/ilk-sifre.txt` dosyasını sil.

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
│  ├─ content.js         Sunucusuz açılış için yedek içerik
│  └─ main.js            Oynatıcı, galeri, burç aracı, etkileşimler
├─ data/
│  ├─ content.json       Asıl içerik (panel buraya yazar)
│  ├─ auth.json          Şifre özeti — paylaşma
│  └─ ilk-sifre.txt      İlk şifre — okuduktan sonra sil
└─ assets/
   ├─ gorseller/         Hazır kapaklar ve galeri görselleri
   └─ uploads/           Panelden yüklenen dosyalar
```

## Sunucusuz açmak

`index.html` dosyasına çift tıklarsan site yine açılır ama `js/content.js`
içindeki yedek içerik görünür; panelden yaptığın değişiklikler görünmez.
Giriş ve yükleme çalışmaz. Normal kullanım için `baslat.bat` ile başlat.

## Yayına alma

Panelin çalışması için Node.js'in çalıştığı bir yere ihtiyacın var. Ücretsiz
statik servisler (Netlify Drop, GitHub Pages) yalnızca dosyaları sunar; panel
orada çalışmaz.

Seçenekler:

- **Kendi bilgisayarın / VPS:** `node server.js` ile çalıştır. İnternete açacaksan
  bir ters vekil (nginx, Caddy) arkasına al ve HTTPS kullan.
- **Render / Railway / Fly.io:** Depoyu bağla, başlatma komutu `node server.js`
  olsun. `PORT` değişkenini servis kendi verir.
- **Netlify / Vercel:** Paneli kullanmak istiyorsan sunucu kısmını oraya taşımak
  gerekir (serverless fonksiyonlar). Bu hâliyle statik yayında sadece görüntüleme
  çalışır.

Yayına alırken `data/` klasörünü herkese açık bir yere koyma. Panel şifresi ve
içerik orada durur; sunucu bu klasörü dışarıya kapatır ama yine de dikkatli ol.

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
