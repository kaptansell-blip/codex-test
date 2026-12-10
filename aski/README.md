# Askı

Sanal gardırop ve kombin asistanı. Kıyafetlerini ekle; Askı hava durumuna, ortama ve
isteğine göre kombin önersin ve senin ölçülerindeki mankenin üstünde göstersin.

Expo (React Native) ile yazıldı. iPhone'da Mac olmadan denenebilir ve yayına çıkarılabilir.

## iPhone'unda denemek (Windows bilgisayarla)

Bir kez yapılacaklar:

1. **Node.js** kur: https://nodejs.org adresinden "LTS" sürümünü indirip kur.
2. iPhone'una App Store'dan **Expo Go** uygulamasını kur.
3. Bu projeyi bilgisayarına indir: GitHub'da depoyu aç, dal (branch) olarak
   `claude/tender-turing-ez934i` seç, **Code → Download ZIP** ile indirip bir klasöre çıkar.
   (Git kullanıyorsan `git clone` da olur.)
   **Önemli:** Klasörü OneDrive içine (Masaüstü, Belgeler genelde OneDrive'dadır) değil,
   örneğin `C:\Projeler` gibi bir yere çıkar. OneDrive içinde uygulama açılmaz.

Her denemede:

1. Çıkardığın klasördeki `aski` klasöründe **BASLAT.bat** dosyasına çift tıkla.
   İlk seferde paketleri kendisi yükler (birkaç dakika sürer), sonra uygulamayı başlatır.
   Windows "Bilgisayarınız korundu" derse **Ek bilgi → Yine de çalıştır**; güvenlik duvarı
   sorarsa **İzin ver** de.
2. Pencerede bir **QR kod** çıkar. iPhone'un **Kamera** uygulamasıyla okut; uygulama Expo Go
   içinde açılır. Bilgisayar ve telefon **aynı Wi-Fi ağında** olmalı.
   - Açılmazsa pencereyi kapatıp **BASLAT-TUNEL.bat** ile dene.

(Komutla çalıştırmak istersen: `npm install`, ardından `npx expo start`.)

Kodda değişiklik yaptıkça telefondaki uygulama kendiliğinden yenilenir.

## Neler var

- **Bugün:** İsteğini yaz ("club için siyah bir şey", "rahat ama şık", "toplantım var",
  "uzun bir şey") ya da hazır seçeneklere dokun. Uygulama ne anladığını etiketlerle gösterir. Kombin mankenin üstünde gelir, her önerinin gerekçesi yazar. Parçaları mankenden
  çıkarıp geri giydirebilir, "Kendim giydireyim" ile kendin seçebilirsin.
- **Gardırop:** En üstteki **Kıyafet ekle** düğmesiyle (ya da her bölmenin sonundaki
  **Ekle** kutusuyla) parça eklenir. Ahşap dolap bölmelere ayrılır (dış giyim, üstler,
  altlar, ayakkabılık, çanta–şapka, takı çekmecesi); her bölme yana kayar. Arama kutusu
  ve "Liste" görünümü çok parçada işi kolaylaştırır. Parçaya dokun → mankende dene,
  "Mankende gör" ile büyük mankende bak. Basılı tut → sil.
- **Hafta:** Önümüzdeki 7 günün hava durumuna göre plan; her günün ortamı değiştirilebilir.
- **Profil:** Boy, kilo, kadın/erkek manken ve ten alt tonu; manken bunlara göre şekil alır.

## Gerçek manken (FASHN)

- Uygulamada yalnızca gerçekçi manken var (çizim manken kaldırıldı). Kadın ve erkek
  için üçer beden (ince / orta / dolgun–iri) yapay zekâyla üretildi (`assets/models/`);
  boy–kiloya göre uygun olan gösterilir.
- Giydirme ve fotoğraf düzeltme **arka planda** çalışır: kıyafet ekleyince beklemeden
  kaydedilir, fotoğraf sonra düzelir; giydirme sürerken başka ekrana geçilebilir.
  "İlk 3 öneriyi önceden giydir" (Bugün) ve "Haftanın kombinlerini önceden giydir" (Hafta)
  tek dokunuşla sıraya koyar. Ara adımlar (alt, alt+üst) saklanır; sadece üst değişirse
  oradan devam edilir.
- **Bu kombini mankene giydir** düğmesi, fotoğrafı olan üst, alt ve dış giyim
  parçalarını FASHN `tryon-max` ile mankene giydirir. Parça başına yaklaşık 20 saniye ve
  2 kredi (~0,15 $). Aynı kombin tekrar istenirse telefondaki kayıttan gelir, kredi harcamaz.
- FASHN anahtarı telefona inmez: `src/app/api/tryon+api.ts` bilgisayarda çalışan ara
  sunucudur ve anahtarı `.env.local` dosyasından okur. BASLAT.bat ilk açılışta anahtarı
  sorar ve bu dosyaya yazar. Anahtarı değiştirmek için `.env.local` dosyasını silip
  BASLAT.bat'ı yeniden aç.
- **Fotoğraf düzeltme:** Kıyafet eklerken çekilen fotoğraf (yatakta, koltukta, buruşuk)
  FASHN `packshot` ile beyaz zeminli, ütülü, askıda bir ürün fotoğrafına çevrilir
  (~20 sn, 2 kredi). "Orijinal" seçilerek ham fotoğraf da kullanılabilir. Eski parçalarda
  gardıropta parçaya basılı tutup "Fotoğrafı düzelt" seçilir.
- Fotoğraflar uygulamanın kendi klasörüne kopyalanır (iOS geçici klasörü silebilir).
- Uygulama App Store'a çıkarken bu ara sunucu internete (ör. EAS Hosting) taşınacak.

Gardırop boş başlar; yalnızca fotoğrafı çekilen gerçek kıyafetler eklenir. Manken fotoğrafına
dokununca tam ekran açılır; iki parmakla ya da çift dokunarak yakınlaştırılır.

Veriler yalnızca telefonda saklanır; gerçek mankende denenen kıyafet fotoğrafları
giydirme için FASHN'a gönderilir.

## Otomatik tanıma, düzenleme ve kombinlerim

- **Fotoğraftan tanıma:** Fotoğraf seçilince renk her zaman ücretsiz olarak bulunur (bilgisayardaki
  sunucu piksellere bakar). `.env.local` içinde `ANTHROPIC_API_KEY` varsa Claude türü, adı, kalınlığı ve
  şıklığı da doldurur (fotoğraf başına yaklaşık 0,01 $'dan az). BASLAT.bat anahtarı bir kez sorar;
  boş geçtiysen sonradan eklemek için `.tanima-soruldu` dosyasını silip BASLAT'ı yeniden aç.
- **Düzenleme:** Gardıropta parçaya uzun bas → **Düzenle**. Ad, tür, renk, kalınlık, ortam değişir;
  yeni fotoğraf çekilebilir ya da fotoğraf yeniden düzeltilebilir.
- **Ayakkabı (deneme):** Profil → Manken → "Ayakkabıyı da giydir". Her giydirmeye +2 kredi ekler.
- **Kombinlerim:** Giydirilmiş mankenin sol üstündeki kalp favorilere ekler; "Bugün bunu giyeceğim"
  dendiğinde giydirilmiş kombin tarihiyle geçmişe kaydedilir. Bugün ve Gardırop ekranlarındaki kalp
  simgesinden açılır; oradan paylaşılabilir ya da tekrar mankende denenebilir.

## Kredisiz kombin birleştirme

Her kıyafet mankene **yalnızca bir kez, tek başına** giydirilir (FASHN, 2 kredi). FASHN mankenin
geri kalanını neredeyse piksel piksel aynı bıraktığı için, giydirmede "mankene göre değişen bölge"
o kıyafetin kendisidir. Bilgisayardaki sunucu (`/api/compose`, `src/server/compose.ts`) bu bölgeleri
katman katman birleştirir: alt giydirmesi zemin, üstüne üst kıyafet, dış giyim ve ayakkabı.
Birleştirme kredisizdir ve yaklaşık 1 saniye sürer.

Örnek: 3 pantolon, 4 gömlek, 4 kaban = 11 kıyafet × 2 = **22 kredi**; 48 kombinin hepsi kredisiz.
Sonradan eklenen bir tişört yalnızca 2 kredi tutar.

**Yeşil giydirme mankeni:** Normal mankendeki beyaz tişört ve bej pantolon birçok kıyafete
benzediği için kıyafet sınırı karışabiliyordu. Bu yüzden kıyafetler, mankenin yeşil tişörtlü ve
yeşil pantolonlu hâline (`assets/models/<manken>-yesil.jpg`) giydirilir. Birleştirmeden sonra kalan
yeşil yerler temizlenir: geniş alanlar normal mankenden alınır, ince şeritler komşu piksellerle
doldurulur. Dış giyim (kaban, palto) kendi sınırı dışına taşan alttaki kolları da örter.
Şimdilik yalnızca `erkek-orta` mankeninin yeşil hâli var; diğerleri normal mankeni kullanır.

## Kombin motoru

`src/lib/stylist.ts` içindeki kurallar: renk uyumu (nötr taban + tek vurgu, açık–koyu kontrast,
ton sür ton, analog/tamamlayıcı renkler), ayakkabı–kemer uyumu, ortama göre resmiyet,
sıcaklığa göre kalınlık ve dış giyim, yağmurda bot, ten alt tonuna göre takı metali,
son 3 günde giyilenleri tekrar etmeme ve beğen/beğenme geri bildirimi.

## Notlar

- Hava durumu Open-Meteo'dan (İstanbul) alınır. Ücretsiz katmanı ticari olmayan kullanım
  içindir; App Store'a çıkmadan önce ticari plana ya da başka bir sağlayıcıya geçilmeli.
- Fotoğraftan otomatik etiketleme ve kişiye özel manken (premium) sonraki adımlar.

## Geliştirici komutları

```
npx tsc --noEmit     # tip kontrolü
npx expo start       # geliştirme sunucusu
```
