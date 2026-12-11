/* ============================================================
   ÇEVRİMDIŞI YEDEK İÇERİK
   ------------------------------------------------------------
   Site normalde "node server.js" ile çalıştırılır ve içerik
   data/content.json dosyasından okunur. Bu dosya yalnızca
   index.html'i sunucusuz (çift tıklayarak) açtığında devreye
   girer; o durumda panelden yapılan değişiklikler görünmez.

   İçerik düzenlemek için http://localhost:4173/admin/ panelini
   kullan. Bu dosyayı elle düzenlemek zorunda değilsin.
   ============================================================ */

window.ICERIK = {
  "site": {
    "eposta": "merhaba@example.com",
    "instagram": "https://www.instagram.com/",
    "youtube": "https://www.youtube.com/",
    "metinler": {
      "duyuru": "",
      "ustBaslik": "Yıldız haritası eğitimleri",
      "baslik": "Kendi gökyüzünü",
      "baslikVurgu": "okumaya başla.",
      "giris": "Doğum haritası, gökyüzünün sen doğduğun andaki fotoğrafı. Burada sembolleri tek tek çözüyor; gezegenleri, evleri ve açıları kendi haritan üzerinden okumayı öğreniyorsun.",
      "hakkimdaBaslik": "Astroloji, kendine başka bir dille bakmak.",
      "hakkimdaMetin": "Bu atölye, astrolojiyi gizemli kehanetlerden arındırıp anlaşılır bir dile çevirmek için var. Derslerde sembollerin ne anlattığını, gezegenlerin birbirleriyle nasıl konuştuğunu ve bunların gündelik hayatta nasıl göründüğünü adım adım işliyoruz.\n\nEzberlenecek kalıplar yerine haritayı okuma alışkanlığı kazandırmayı hedefliyorum. Böylece bir yorumu tekrar etmek yerine, önündeki haritaya bakıp kendi cümlelerini kurabiliyorsun.",
      "iletisimBaslik": "Aklında bir soru mu var?",
      "iletisimMetin": "Ders önerisi, içerik fikri ya da sadece merhaba... Yazman yeterli."
    }
  },
  "videolar": [
    {
      "id": "harita-nedir",
      "baslik": "Gökyüzüne ilk bakış: harita nedir?",
      "aciklama": "Doğum haritasının ne olduğunu, hangi bilgilerle hazırlandığını ve çemberin nasıl okunduğunu birlikte keşfediyoruz.",
      "kategori": "Temeller",
      "sure": "12 dk",
      "kapak": "assets/gorseller/kapak-1.svg",
      "youtube": "",
      "src": "",
      "yakinda": true
    },
    {
      "id": "uc-temel",
      "baslik": "Güneş, Ay ve Yükselen: üç temel",
      "aciklama": "Haritanın üç ana sütunu: Güneş'in niyeti, Ay'ın ihtiyacı ve yükselen burcun dünyaya açılan kapısı.",
      "kategori": "Temeller",
      "sure": "18 dk",
      "kapak": "assets/gorseller/kapak-2.svg",
      "youtube": "",
      "src": "",
      "yakinda": true
    },
    {
      "id": "gezegen-sembolleri",
      "baslik": "Gezegenlerin dili: semboller ve döngüler",
      "aciklama": "Her gezegenin neyi temsil ettiğini, sembolünü ve kendi ritmini nasıl kurduğunu adım adım okuyoruz.",
      "kategori": "Gezegenler",
      "sure": "21 dk",
      "kapak": "assets/gorseller/kapak-3.svg",
      "youtube": "",
      "src": "",
      "yakinda": true
    },
    {
      "id": "evler",
      "baslik": "Evler: haritanın sahnesi",
      "aciklama": "On iki evin hayatın hangi alanına baktığını ve gezegenlerin bu sahneye nasıl yerleştiğini inceliyoruz.",
      "kategori": "Evler",
      "sure": "16 dk",
      "kapak": "assets/gorseller/galeri-03.svg",
      "youtube": "",
      "src": "",
      "yakinda": true
    },
    {
      "id": "acilar",
      "baslik": "Açılar: gezegenler nasıl konuşur?",
      "aciklama": "Kavuşumdan karşıtlığa, üçgenden kareye; gezegenler arası açıların haritadaki diyaloğunu okuyoruz.",
      "kategori": "Açılar",
      "sure": "24 dk",
      "kapak": "assets/gorseller/galeri-04.svg",
      "youtube": "",
      "src": "",
      "yakinda": true
    }
  ],
  "galeri": [
    {
      "src": "assets/gorseller/galeri-01.svg",
      "alt": "Altı farklı ay evresinin koyu mavi zemin üzerindeki çizimi",
      "genislik": 1200,
      "yukseklik": 1500,
      "baslik": "Ay'ın altı hâli",
      "aciklama": "Ay evreleri, ders notlarından bir sayfa."
    },
    {
      "src": "assets/gorseller/galeri-02.svg",
      "alt": "Orion takımyıldızının yıldızları ve bağlantı çizgileri",
      "genislik": 1600,
      "yukseklik": 1100,
      "baslik": "Orion'un kemeri",
      "aciklama": "Kış gökyüzünün en tanıdık deseni."
    },
    {
      "src": "assets/gorseller/galeri-03.svg",
      "alt": "Zodyak sembolleri, ev çizgileri ve gezegenleri gösteren örnek doğum haritası",
      "genislik": 1200,
      "yukseklik": 1200,
      "baslik": "Örnek doğum haritası",
      "aciklama": "Burç, ev ve gezegen yerleşimleri bir arada."
    },
    {
      "src": "assets/gorseller/galeri-04.svg",
      "alt": "On iki burcun sembolünü taşıyan altın çember",
      "genislik": 1400,
      "yukseklik": 1000,
      "baslik": "Zodyak kuşağı",
      "aciklama": "On iki burcun sembolik çemberi."
    },
    {
      "src": "assets/gorseller/galeri-05.svg",
      "alt": "Koyu gökyüzünde parlayan yıldız kümesi",
      "genislik": 1200,
      "yukseklik": 1500,
      "baslik": "Ülker kümesi",
      "aciklama": "Boğa takımyıldızındaki açık yıldız kümesi."
    },
    {
      "src": "assets/gorseller/galeri-06.svg",
      "alt": "Daire biçiminde, derece çizgileri ve kolları olan astrolab çizimi",
      "genislik": 1600,
      "yukseklik": 1100,
      "baslik": "Astrolab",
      "aciklama": "Eski gökyüzü ölçüm aletlerinden bir iz."
    }
  ],
  "burclar": [
    {
      "ad": "Koç",
      "sembol": "♈",
      "baslangic": "03-21",
      "bitis": "04-19",
      "tarih": "21 Mart – 19 Nisan",
      "element": "Ateş",
      "nitelik": "Öncü",
      "yonetici": "Mars",
      "anahtar": "başlangıç, cesaret, hız",
      "aciklama": "Harekete geçmek için izin beklemez. Bir fikir onu ilk kez heyecanlandırdığında çoktan yola çıkmıştır; başlatmak onun işi, sürdürmek çoğu zaman başkalarının.",
      "guc": "İlk adımı atma cesareti; işi uzatmadan netleştirme.",
      "golge": "Beklemek ve sırasını gözetmek; yavaş ilerleyen süreçler."
    },
    {
      "ad": "Boğa",
      "sembol": "♉",
      "baslangic": "04-20",
      "bitis": "05-20",
      "tarih": "20 Nisan – 20 Mayıs",
      "element": "Toprak",
      "nitelik": "Sabit",
      "yonetici": "Venüs",
      "anahtar": "istikrar, haz, sahiplenme",
      "aciklama": "Bir şeyin gerçekten iyi olup olmadığını dokunarak, tadarak ve zamanla anlar. Aceleye değil birikime güvenir; kurduğu düzeni de kolay bırakmaz.",
      "guc": "Sabır, bedensel farkındalık, sözünü tutan bir istikrar.",
      "golge": "Değişimi çağıran zorunluluklar; alıştığı şeyi bırakmak."
    },
    {
      "ad": "İkizler",
      "sembol": "♊",
      "baslangic": "05-21",
      "bitis": "06-20",
      "tarih": "21 Mayıs – 20 Haziran",
      "element": "Hava",
      "nitelik": "Değişken",
      "yonetici": "Merkür",
      "anahtar": "merak, dil, bağlantı",
      "aciklama": "Dünyayı sorularla açar. Bir konuya iki farklı yerden bakmak onun için çelişki değil zenginlik; dili ve merakı sürekli çalışır.",
      "guc": "Öğrenme hızı, espri, insanlar arasında köprü kurma.",
      "golge": "Tek bir şeyde derinleşmek; dağılan dikkat."
    },
    {
      "ad": "Yengeç",
      "sembol": "♋",
      "baslangic": "06-21",
      "bitis": "07-22",
      "tarih": "21 Haziran – 22 Temmuz",
      "element": "Su",
      "nitelik": "Öncü",
      "yonetici": "Ay",
      "anahtar": "güven, hafıza, koruma",
      "aciklama": "Güvende hissettiği yerde açılır; hissettiklerini önce içeride büyütüp sonra paylaşır. Hatırlamak, korumak ve beslemek onun doğal dili.",
      "guc": "Duygusal hafıza, şefkat, koruma içgüdüsü.",
      "golge": "Sınır koymak; geçmişe fazla yaslanmak."
    },
    {
      "ad": "Aslan",
      "sembol": "♌",
      "baslangic": "07-23",
      "bitis": "08-22",
      "tarih": "23 Temmuz – 22 Ağustos",
      "element": "Ateş",
      "nitelik": "Sabit",
      "yonetici": "Güneş",
      "anahtar": "ifade, cömertlik, sahne",
      "aciklama": "Kendini ortaya koymaktan çekinmez; bir işi sahiplendiğinde ona kendi imzasını atar. Görülmek onun için gösteriş değil, var olma biçimi.",
      "guc": "Cömertlik, sadakat, sahneye çıkma cesareti.",
      "golge": "Eleştiri karşısında savunmaya geçmek; gölgede kalmak."
    },
    {
      "ad": "Başak",
      "sembol": "♍",
      "baslangic": "08-23",
      "bitis": "09-22",
      "tarih": "23 Ağustos – 22 Eylül",
      "element": "Toprak",
      "nitelik": "Değişken",
      "yonetici": "Merkür",
      "anahtar": "ayrıntı, düzen, iyileştirme",
      "aciklama": "Bir şeyin işleyişine bakar ve nerede tıkandığını görür. İyileştirmek onun sevgisini gösterme biçimi; kusursuzluk değil, düzgün işleyen bir düzen peşinde.",
      "guc": "Ayrıntı, analiz, işe yarar çözüm üretme.",
      "golge": "Yeterince iyi olduğuna inanmak; kendine karşı sertlik."
    },
    {
      "ad": "Terazi",
      "sembol": "♎",
      "baslangic": "09-23",
      "bitis": "10-22",
      "tarih": "23 Eylül – 22 Ekim",
      "element": "Hava",
      "nitelik": "Öncü",
      "yonetici": "Venüs",
      "anahtar": "denge, adalet, zarafet",
      "aciklama": "İki tarafı da dinlemeden karar vermez; ilişkide adaleti ve dengeyi arar. Zarafet onun için süs değil, çatışmayı taşınabilir kılma yöntemi.",
      "guc": "Uzlaşma, estetik, diplomatik dil.",
      "golge": "Karar vermek; kendi isteğini öne koymak."
    },
    {
      "ad": "Akrep",
      "sembol": "♏",
      "baslangic": "10-23",
      "bitis": "11-21",
      "tarih": "23 Ekim – 21 Kasım",
      "element": "Su",
      "nitelik": "Sabit",
      "yonetici": "Mars (modern: Plüton)",
      "anahtar": "derinlik, sadakat, dönüşüm",
      "aciklama": "Yüzeyde olanla yetinmez; bir konunun altındaki niyeti arar. Yoğunluk ve sadakat onun dilidir, ama güveni bir kez sarsılırsa kolay onarılmaz.",
      "guc": "Derinlik, dayanıklılık, koşulsuz sadakat.",
      "golge": "Kontrolü bırakmak; kuşkuyla kapanmak."
    },
    {
      "ad": "Yay",
      "sembol": "♐",
      "baslangic": "11-22",
      "bitis": "12-21",
      "tarih": "22 Kasım – 21 Aralık",
      "element": "Ateş",
      "nitelik": "Değişken",
      "yonetici": "Jüpiter",
      "anahtar": "anlam, ufuk, iyimserlik",
      "aciklama": "Ufkun ötesinde ne olduğunu merak eder; anlam arayışı onu yola çıkarır. İyimserliği bulaşıcıdır, ama bazen ayrıntıları atlar.",
      "guc": "Geniş bakış, iyimserlik, açık sözlülük.",
      "golge": "Sözünü tutmakta zorlanmak; ayrıntıya inmek."
    },
    {
      "ad": "Oğlak",
      "sembol": "♑",
      "baslangic": "12-22",
      "bitis": "01-19",
      "tarih": "22 Aralık – 19 Ocak",
      "element": "Toprak",
      "nitelik": "Öncü",
      "yonetici": "Satürn",
      "anahtar": "hedef, sorumluluk, zaman",
      "aciklama": "Uzun vadeli düşünür; bir hedefe varmak için bugünün konforundan vazgeçebilir. Sorumluluk onun için yük değil, kim olduğunu kurma yolu.",
      "guc": "Disiplin, planlama, zor koşullarda dayanma.",
      "golge": "Kendine izin vermek; duyguyu ertelemek."
    },
    {
      "ad": "Kova",
      "sembol": "♒",
      "baslangic": "01-20",
      "bitis": "02-18",
      "tarih": "20 Ocak – 18 Şubat",
      "element": "Hava",
      "nitelik": "Sabit",
      "yonetici": "Satürn (modern: Uranüs)",
      "anahtar": "özgürlük, fikir, topluluk",
      "aciklama": "Kalıbın dışından bakmayı sever; bir grubun parçası olmakla kendi yolunu gitmek arasında kendine özgü bir denge kurar. Farklılık onun için sorun değil, fikir.",
      "guc": "Özgün düşünce, topluluk bilinci, serinkanlı bakış.",
      "golge": "Duygusal yakınlık; fazla kurala katlanmak."
    },
    {
      "ad": "Balık",
      "sembol": "♓",
      "baslangic": "02-19",
      "bitis": "03-20",
      "tarih": "19 Şubat – 20 Mart",
      "element": "Su",
      "nitelik": "Değişken",
      "yonetici": "Jüpiter (modern: Neptün)",
      "anahtar": "empati, hayal, merhamet",
      "aciklama": "Sınırların kolayca geçtiği bir yerden bakar dünyaya; başkalarının duygusunu kendi duygusu gibi hisseder. Hayal gücü, onun en pratik aracıdır.",
      "guc": "Empati, hayal gücü, merhamet.",
      "golge": "Sınır çizmek; gerçekle hayali ayırmak."
    }
  ]
};
