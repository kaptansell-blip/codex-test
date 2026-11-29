# DESIGN.md — Demir Defteri

Bu repodaki antrenman defteri Demir Defteri'nin her ekranı için tasarım referansı ve kurallar.

**1. Bölüm**, alanımızdaki 10 gerçek web sitesini (antrenman takip uygulamaları, antrenman programları ve bağlantılı fitness) inceler ve her birini neyin iyi yaptığını çıkarır. **2. Bölüm** bu bulguları her sayfanın uyacağı kurallara dönüştürür. Bağlayıcı olan 2. Bölümdür; 1. Bölüm onun dayanağıdır.

> Ekran görüntüleri 29 Kasım 2026'da başsız (headless) Chromium ile 1440×900 (masaüstü) ve
> 390×844 (telefon) boyutunda alınıp [`design-refs/`](design-refs/) klasörüne kaydedildi. Yazı tipi,
> boyut ve renkler görüntüden tahmin edilmedi; her sitenin canlı sayfasındaki hesaplanmış stillerden
> okundu. Sayfalar sık değişir; o gün Tonal ve Ladder'da Black Friday kampanyası vardı.

---

## 1. Bölüm — On referans site

| # | Site | Tür | Neden burada |
|---|------|-----|--------------|
| 1 | [Hevy](https://www.hevyapp.com) | Antrenman takibi | Bize en yakın ürün; set tablosu bizim set tablomuzla aynı |
| 2 | [Strong](https://www.strong.app) | Antrenman takibi | En sakin, en ölçülü takip uygulaması markası |
| 3 | [Boostcamp](https://www.boostcamp.app) | Program + takip | En gür, en "salon" havalı tipografi |
| 4 | [Liftosaur](https://www.liftosaur.com) | Programlanabilir takip | Samimi, açık renkli, özellik dolu |
| 5 | [MacroFactor](https://macrofactor.com) | Beslenme + antrenman | Siyah-beyaz disiplin, ürün veri olarak gösteriliyor |
| 6 | [Runna](https://www.runna.com) | Antrenman planları | Setteki en iyi koyu tema, tek sıcak vurgu rengi |
| 7 | [Strava](https://www.strava.com) | Sporcu sosyal ağı | Her yerde tek marka rengi, başka hiçbir şey yok |
| 8 | [Tonal](https://tonal.com) | Bağlantılı kuvvet aleti | Premium tipografi, nane yeşili vurgu bandı |
| 9 | [Future](https://future.co) | Birebir koçluk | Fotoğraf ağırlıklı, sessiz, üst segment |
| 10 | [Ladder](https://www.joinladder.com) | Kuvvet programları | Siyah zemin, tek neon buton |

---

### 1. Hevy — set tablosunun doğru hali

<img src="design-refs/hevy-desk.jpg" alt="Hevy ana sayfası, masaüstü" width="640"> <img src="design-refs/hevy-phone.jpg" alt="Hevy ana sayfası, telefon" width="180">

- **Yerleşim:** Klasik ikiye bölünmüş giriş: solda metin, sağda telefon ve saat. Altında her özellik bir satır alıyor; ekran görüntüsü ile metin sırayla yer değiştiriyor.
- **Tipografi:** Inter 600, 64px / 1.2 başlık, üç kısa satır ("Log Workouts / **Get Stronger** / Stay Motivated"). Ortadaki satır renkli. Gövde metni 14px.
- **Renk:** Beyaz ve `#F7F9FB` soğuk gri yüzeyler, metin `#191A1B`, başlıktaki kelime, bağlantılar ve ana buton için tek mavi `#267FE8`. Ürün görüntüsünde tamamlanan setler **yeşil dolu satırlar** olarak görünüyor.
- **Boşluk:** Dar bir sütunun etrafında geniş kenar boşlukları. Butonlar 49px yüksekliğinde, 12px köşe yuvarlaklığında.
- **Alınacak ders:** Set tablosunda tamamlanan set yalnızca tik işaretiyle değil, satırın tamamı doldurularak gösterilir. Eylemler için tek vurgu rengi, "tamam" için yeşil.

### 2. Strong — az söyle

<img src="design-refs/strong-desk.jpg" alt="Strong ana sayfası, masaüstü" width="640"> <img src="design-refs/strong-phone.jpg" alt="Strong ana sayfası, telefon" width="180">

- **Yerleşim:** Karartılmış fotoğraf üzerinde ortalanmış giriş, ardından her biri neredeyse bir ekran kaplayan uzun telefon-metin bölümleri. Tek bir tam genişlik **sarı bant** ("Strength in Numbers") ritmi bozuyor.
- **Tipografi:** Yalnızca Inter. Başlıklar 600 ağırlıkta 56px / 1.2, iki kelimelik cümlelerle ("Think less. Lift more.", "Workout. Notebook. Reinvented.").
- **Renk:** Arduvaz laciverti `#202A35` giriş, `#F3F3F3` ve beyaz bölümler, metin `#161616`. Sarı `#FCCB26` yalnızca istatistik bandında.
- **Boşluk:** Çok fazla boşluk; ekran başına yaklaşık tek fikir. Sayfada hiçbir şey telefon görüntüsüyle yarışmıyor.
- **Alınacak ders:** Kısa, kendinden emin etiketler. Doygun bir rengi tek bir amaç için kullan; burada amaç sayıları göstermek.

### 3. Boostcamp — sporcunun sesi

<img src="design-refs/boostcamp-desk.jpg" alt="Boostcamp ana sayfası, masaüstü" width="640"> <img src="design-refs/boostcamp-phone.jpg" alt="Boostcamp ana sayfası, telefon" width="180">

- **Yerleşim:** Düşük opaklıkta salon fotoğrafı olan tam genişlik koyu giriş, ortalanmış başlık. Telefonda butonun hemen altında istatistik satırı var (1,5M+ kullanıcı / 120M+ antrenman / 14.000+ program). Sonraki bölümler sıcak kırık beyaza geçiyor.
- **Tipografi:** HM Archivo **900, dar (condensed), büyük harf**, 124px, satır yüksekliği 0.86, harf aralığı yaklaşık +1,5px. Etiketler Inter Tight 12px büyük harf, **+1,9px harf aralığı**.
- **Renk:** Siyaha yakın `#0B0B0A`, hem metin hem açık yüzeyler için sıcak kırık beyaz `#F3F1EC`, ikincil metin için soluk vizon `#A8A49B`. Sarı `#FCC100` yalnızca başlıktaki tek kelimede ("ACTUALLY") ve ana butonda.
- **Boşluk:** Çok büyük bölüm boşlukları (masaüstünde üstte yaklaşık 280–330px). Başlık satırları sıkı, geri kalan her şey ferah.
- **Alınacak ders:** Dar ve kalın büyük harfler salon hissi verir. Yanına geniş aralıklı küçük büyük harf etiket stili eşlik etsin. Büyük sayı, altında küçük açıklama.

### 4. Liftosaur — samimi yoğunluk

<img src="design-refs/liftosaur-desk.jpg" alt="Liftosaur ana sayfası, masaüstü" width="640"> <img src="design-refs/liftosaur-phone.jpg" alt="Liftosaur ana sayfası, telefon" width="180">

- **Yerleşim:** İkiye bölünmüş giriş, ardından her biri tek bir özelliği taşıyan **renk tonlu yuvarlak paneller** (lavanta `#EFEAFF`, krem `#FFF8EC`). Sayfa uzun ama göz gezdirmesi kolay.
- **Tipografi:** Poppins 700, 48px / 1.2. Başlıktaki iki kelime farklı renkte ("**planner**" mor, "**tracker**" kırmızı). Gövde 18px / 1.55.
- **Renk:** Beyaz üzerinde mor `#8356F6` ana renk ve camgöbeği `#28839F` bağlantılar. Paneller aynı renklerin pastel tonları.
- **Boşluk:** Paneller 24–32px iç boşluklu ve büyük köşe yuvarlaklıklı. Çok içerik sığıyor ama sıkışık görünmüyor.
- **Alınacak ders:** Renk tonlu paneller yoğun araç içeriğini iyi gruplar; Araçlar sekmemize uyar. Başlıkta en fazla iki renkli kelime; fazlası gürültü olur.

### 5. MacroFactor — süs yerine veri

<img src="design-refs/macrofactor-desk.jpg" alt="MacroFactor ana sayfası, masaüstü" width="640"> <img src="design-refs/macrofactor-phone.jpg" alt="MacroFactor ana sayfası, telefon" width="180">

- **Yerleşim:** Kısa ortalanmış başlıklı siyah giriş, ardından perspektifte üç telefon. Telefonlarda yaşam tarzı fotoğrafı değil, **grafik ve sayılar** var.
- **Tipografi:** "Macro Sans", 700 ağırlıkta geniş (extended) bir yazı tipi, büyük harf, 52px, satır yüksekliği 1'in altında ("EAT SMARTER"). Gövde DM Sans 16 / 24, `#4C4C4C`.
- **Renk:** Kesinlikle siyah `#000`, beyaz ve `#F9F9F9`; hiç marka vurgu rengi yok. Sayfadaki tek renk uygulama ekranlarındaki grafik çizgilerinden geliyor.
- **Boşluk:** Bölümler 64px dikey boşluklu. Hap şeklindeki "DOWNLOAD" butonu küçük ve çerçeveli.
- **Alınacak ders:** Tek renkli bir çerçeve, kullanıcının kendi verisinin renk olmasına izin verir. Grafikler koyu ve sakin bir çevreyi hak eder.

### 6. Runna — setteki en iyi koyu tema

<img src="design-refs/runna-desk.jpg" alt="Runna ana sayfası, masaüstü" width="640"> <img src="design-refs/runna-phone.jpg" alt="Runna ana sayfası, telefon" width="180">

- **Yerleşim:** Silik topografik çizgiler üzerinde ortalanmış koyu giriş, beş telefonluk bir sıra, ardından beyaz bölümlere **çapraz bir kesimle** geçiş. Sonra camgöbeği yorum kartları, "Nasıl çalışır" ikon satırı ve SSS listesi geliyor.
- **Tipografi:** Manrope 700, **96px / 0.95, harf aralığı −4,8px (−%5)**. Gövde Inter 24 / 1.3, %60 opaklıkta beyaz. Setteki en sıkı ve en kendinden emin başlık.
- **Renk:** Kömür grisi `#161616`, başlık kelimeleri ve butonlar için mercan `#F07561`, ikincil camgöbeği `#72BAAF`, soluk metin için gri `#70767C`.
- **Boşluk:** Butonlar derli toplu (48px yükseklik, 4px köşe), ortalı ve altında tek satır güven veren bir not var ("First week free. Cancel anytime.").
- **Alınacak ders:** Koyu zemin sıcak bir vurgu rengi ister. Büyük başlıklarda negatif harf aralığı. Ana butonun hemen altına sakin bir güvence satırı koy.

### 7. Strava — tek renk, tam tutarlılık

<img src="design-refs/strava-desk.jpg" alt="Strava ana sayfası, masaüstü" width="640"> <img src="design-refs/strava-phone.jpg" alt="Strava ana sayfası, telefon" width="180">

- **Yerleşim:** Masaüstünde ortada kayıt kartı, iki yanında aksiyon fotoğrafları. Telefonda tam genişlik fotoğraf ve ortalanmış hap buton.
- **Tipografi:** Strava'nın kendi Boathouse yazı tipi; ölçülü boyutlar (başlık 24px civarı) ve hafif pozitif harf aralıklı 14px arayüz metni.
- **Renk:** Beyaz ve `#F9F8F5` sıcak gri, metin `#43423F`, logo, ana buton ve bağlantılar için tek turuncu `#FC5200`. İkincil butonlar ince çerçeveli, beyaza yakın.
- **Boşluk:** Derli toplu, işlevsel formlar. Butonlar 43px yüksekliğinde, 4px köşeli ve kart içinde tam genişlikte.
- **Alınacak ders:** Bir marka disiplinle uygulanan tek bir renkle yaşayabilir. Arayüzün güçlü görünmesi için büyük yazıya gerek yok.

### 8. Tonal — premium tipografi, tek vurgu bandı

<img src="design-refs/tonal-desk.jpg" alt="Tonal ana sayfası, masaüstü" width="640"> <img src="design-refs/tonal-phone.jpg" alt="Tonal ana sayfası, telefon" width="180">

- **Yerleşim:** Sola hizalı metinli tam genişlik fotoğraf/video giriş. Hemen altında en önemli mesajı ve iki metin bağlantısını taşıyan tam genişlik **nane yeşili bant**.
- **Tipografi:** GT Extended 500, **72px / 1.0, harf aralığı −%4**; gövde GT America 18px / 1.4 (o da hafif negatif aralıklı). Butonlar sonunda ok olan küçük büyük harf etiketler.
- **Renk:** Sıcak beyaz `#FCF8F5`, siyah metin, krem `#F8F0E6` ana buton, rozetler ve bant için nane yeşili `#80FFBA`, daha koyu yeşil `#31CC93`.
- **Boşluk:** Butonlar 52px yüksekliğinde, 10px köşeli, 8 × 24px iç boşluklu. Sayfa kenar boşlukları geniş, sola hizalama katı.
- **Alınacak ders:** Büyük boyutta geniş bir yazı tipi premium okunur. Birden fazla değil, tek bir parlak bant kullan.

### 9. Future — sayfayı fotoğraf taşıyor

<img src="design-refs/future-desk.jpg" alt="Future ana sayfası, masaüstü" width="640"> <img src="design-refs/future-phone.jpg" alt="Future ana sayfası, telefon" width="180">

- **Yerleşim:** Sol altta metin bloğu olan tam genişlik portre fotoğraf. Telefonda metin ortalanıyor, uygulama ekranı altta.
- **Tipografi:** "seasonMix", **ince** (400 ağırlık) bir başlık yazı tipi, 84px / 1.0, harf aralığı −%1; gövde seasonSans 16px, 550 ağırlık. Buradaki tek fısıldayan, bağırmayan site.
- **Renk:** Siyah, beyaz, `#F0F0F0` ve gri `#B6B7B8`. Tüm renk fotoğraftan geliyor.
- **Boşluk:** Yumuşak gölgeli tek beyaz hap buton. Fiyat ve koşullar hemen altında küçük yazıyla.
- **Alınacak ders:** Ölçülülük işe yarar: ince başlık, tek buton ve eylemin hemen yanında gerçekler (fiyat).

### 10. Ladder — siyah ve tek neon

<img src="design-refs/ladder-desk.jpg" alt="Ladder ana sayfası, masaüstü" width="640"> <img src="design-refs/ladder-phone.jpg" alt="Ladder ana sayfası, telefon" width="180">

> Ladder'ın giriş fotoğrafı bu ortamın izin vermediği bir görsel sunucusundan yükleniyor; bu yüzden
> ekran görüntüsünde fotoğrafın yerinde siyah bir alan var. Yazı tipi, renk ve yerleşim doğru.

- **Yerleşim:** Üstte kampanya şeridi, ortada kalın başlık ve tek hap buton olan siyah sayfa.
- **Tipografi:** EK Modena Extended Heavy, büyük harf, 50 / 60, **+1,5px harf aralığı**. Gövde SF Pro Display 18px / 1.4.
- **Renk:** Yalnızca `#0E0E0E` ve `#FAFAFA`, artı buton ve yardımcı küçük metin için neon sarı-yeşil `#E6FF00`.
- **Boşluk:** Buton geniş bir hap (yaklaşık 190 × 45px). Yardımcı metin altında tek satır.
- **Alınacak ders:** Siyah zeminde tek bir parlak vurgu rengi, ana eylemi gözden kaçırılamaz yapmaya yeter.

---

### On sitenin ortak noktaları

1. **Eylem için kullanılan tek vurgu rengi.** Her sitede tek bir doygun "bunu yap" rengi var: Hevy mavisi, Strava turuncusu, Runna mercanı, Ladder neonu, Boostcamp sarısı. İkinci bir renk varsa başka bir işi vardır (Hevy yeşili = tamam, Tonal nanesi = duyuru).
2. **Başlıklar büyük ve sıkı, gövde sakin.** 48–124px başlık boyutları, 0,86–1,2 satır yüksekliği, çoğu zaman negatif harf aralığı (Runna −%5, Tonal −%4). Gövde sıradan 14–18px bir sans-serif.
3. **Sporcu markaları dar ya da geniş büyük harf kullanıyor.** Boostcamp, Ladder ve MacroFactor kalın büyük harf yazı tipleri kullanıyor. Daha geniş kitleye seslenen takip uygulamaları (Hevy, Strong, Liftosaur) samimi geometrik bir sans-serif ve normal cümle düzeni kullanıyor.
4. **Sayılar anlatılmıyor, gösteriliyor.** Görsel olarak istatistik satırları (Boostcamp, Strong), set tabloları (Hevy, Liftosaur) ve grafikler (MacroFactor) kullanılıyor; satışı ürünün kendisi yapıyor.
5. **Nötrler saf gri değil, renk tonlu.** Sıcak: Boostcamp `#F3F1EC`, Strava `#F9F8F5`, Tonal `#FCF8F5`. Soğuk: Hevy `#F7F9FB`, Strong `#202A35`.
6. **Dokunma alanları 42–52px, köşeler ölçülü** (Strava/Runna/Boostcamp 4px, Tonal/Hevy 10–12px ya da Ladder/Future/Strava mobilde tam hap).
7. **Telefonda ekran başına tek fikir.** Telefon yerleşimleri tek sütuna iner ve aynı anda tek bir ana buton görünür kalır.

---

## 2. Bölüm — Demir Defteri'nin her sayfası için kurallar

Bu kurallar [`styles.css`](styles.css) dosyasının başında tanımlı belirteçlerle (token) birebir uyumludur. Bu dosya ile CSS çelişirse yanlış olanı düzelt; ikisinin sessizce ayrışmasına izin verme.

### Tek cümlede kimlik

**Bir sporcu defteri: başlıklarda Boostcamp'in dar büyük harfleri, iş için Hevy'nin set tablosu, tek bir plaka mavisi vurgu rengi ve ana görsel olarak kullanıcının kendi sayıları.**

### Yerleşim

- **Önce telefon.** Tek sütun, en fazla `35rem` (560px) genişlik, yan boşluk `max(16px, safe-area)`. Büyük ekranlar daha geniş bir ızgara değil, ortalanmış aynı sütunu alır.
- **Ekran başına tek iş.** Her sekme tek bir soruyu yanıtlar (başla, kaydet, geçmişe bak, ilerlemeyi gör, ayarla). Ana eylem her zaman görünür: antrenman başlat, seti tamamla, bitir.
- **Sabit öğeler en az düzeyde:** yapışkan üst çubuk, sabit alt sekmeler ve antrenman sırasında dinlenme sayacı çubuğu. Başka hiçbir şey yüzmez.
- **Her yere çizgi değil, yüzeylerle grupla.** Bir egzersiz ya da araç paneli için beyaz kart (`--surface`, 1px `--line` çerçeve, `--r` köşe) kullan. Kartın içinde satırları ince çizgilerle ayır. Kart içine asla kart koyma.
- **Önce özet, sonra ayrıntı.** Önce istatistikler, sonra grafik, sonra bir `<details>` içinde tablo.

### Tipografi

| Rol | Yazı tipi | Boyut / satır yüksekliği | Ağırlık | Harf düzeni ve aralık | Kaynak |
|-----|-----------|--------------------------|---------|----------------------|--------|
| Ekran başlığı (`.bar-h`) | Barlow Condensed | 26px / 1.0 | 700 | BÜYÜK HARF, +0.02em | Boostcamp, Ladder |
| Büyük başlık (`.h-display`) | Barlow Condensed | 38px / 1.02 | 700 | BÜYÜK HARF, +0.01em | Boostcamp |
| Bölüm etiketi (`.sec`, `.eyebrow`) | Barlow Condensed / Barlow | 17px / 12px | 600 | BÜYÜK HARF, +0.07–0.08em | Boostcamp etiketleri |
| Egzersiz adı | Barlow Condensed | 22px / 1.1 | 600 | Normal cümle düzeni | — |
| Giriş alanı ve istatistiklerdeki veri | Barlow Condensed | 24–36px / 1.0 | 600–700 | Yalnızca sütunlarda `tabular-nums` | Hevy, MacroFactor |
| Gövde | Barlow | 16px / 1.4 | 400 | Normal cümle düzeni | Strava, Hevy |
| İkincil / meta | Barlow | 13–14px | 400 | `--ink-3` rengi | — |

- **En fazla iki yazı ailesi** (Barlow ve Barlow Condensed). Üçüncüsünü ekleme.
- **Büyük harf yalnızca başlık ve etiketler için.** Bir cümleyi ya da butonu asla tamamen büyük harfle yazma. Türkçe büyük harflerde i harfinin İ olması için `lang="tr"` şart.
- **Ekrandaki en gür metin sayılardır.** Kaydedilen kilo, egzersizin meta bilgisinden daha büyük yazılır.
- **İnce ağırlık yok** (Future'ın havası salona uymaz): gövde en az 400, başlıklar en az 600.

### Renk

| Belirteç | Açık tema | Koyu tema | Görevi (yalnızca bu) |
|----------|-----------|-----------|----------------------|
| `--accent` | `#1B5BD0` | `#5C9DFF` | Ana eylem, seçili sekme, grafik işaretleri. Strava'nın turuncusu gibi **tek vurgu rengimiz**. |
| `--good` | `#16824A` | `#3CCB7F` | Tamamlanan set, ilerleme. Hevy'nin yeşil satırları. Yalnızca gezinen butonlarda asla kullanılmaz. |
| `--bad` | `#C4332A` | `#FF7468` | Yalnızca silme gibi geri dönüşsüz eylemler ve hatalar. |
| `--bg` / `--surface` / `--surface-2` | soğuk griler / beyaz | `#0F1216` / `#181C22` / `#212730` | Sayfa, kart, giriş alanı zemini. Hafif mavi tonlu, asla saf gri değil. |
| `--ink` / `--ink-2` / `--ink-3` | `#14181D` / `#47515C` / `#5E6975` | `#EEF1F4` / `#B7C0CA` / `#8E99A5` | Ana, ikincil ve soluk metin. |
| `--plate-*` | 25 kırmızı, 20 mavi, 15 sarı, 10 yeşil, 5 beyaz | aynı | **Yalnızca** ağırlık plakası çizmek için (plaka hesaplayıcı, haftalık şeritteki plakalar). Arayüz durumları için asla. |

- **Ekran başına tek vurgu rengi.** Bir ekranda iki şey vurgu mavisiyse, biri çerçeveli (ghost) buton olmalı.
- **Renk geçişi (gradient), parlama ya da renkli gölge yok.** Gölge yalnızca alt sayfada (sheet) ve bildirimde (toast) var.
- **Koyu tema ters çevrilerek değil, tasarlanarak yapılır.** Koyu yüzeyler açıklıkta adım adım yükselir (`bg` < `surface` < `surface-2`), tıpkı Runna'nın koyu arayüzü gibi. Her renk iki temada da tanımlı bir belirteç olarak kalır.
- **Kontrast:** her iki temada gövde metni ≥ 4,5:1, büyük sayılar ≥ 3:1. Yeni bir belirteci kullanmadan önce kontrol et.

### Boşluk

Tek bir ölçek kullan, aradaki değerleri kullanma: **4 · 8 · 12 · 16 · 24 · 32 · 48 px** (`0.25 · 0.5 · 0.75 · 1 · 1.5 · 2 · 3 rem`).

| Nerede | Değer |
|--------|-------|
| Sayfa bölümleri arası (`#view`) | 24px |
| Bir bölüm / kart yığını içinde | 12px |
| Kart iç boşluğu | dikeyde 12–14px, yatayda 14px |
| Set satırı aralığı / giriş alanları arası | 8px |
| Yan boşluk | ≥ 16px (+ güvenli alan) |
| Kayan bir görünümün alt boşluğu | sekme çubuğu + dinlenme çubuğu + 16px, böylece hiçbir şey sabit öğelerin altında kalmaz |

- **Boşluk, alt öğelerdeki kenar boşluklarından (margin) değil, yerleşimin `gap` değerinden gelir.**
- **Dokunma alanları ≥ 44px**, kayıt kontrolleri (set giriş alanları ve tik butonu) **48px**. Bu, referans sitelerdeki 42–52px aralığına uyar; salonda eller terli ve acelecidir.
- **Köşe yuvarlaklıkları:** kartlarda 14px, buton ve giriş alanlarında 10px, alt sayfanın üst köşelerinde 18px, küçük satır içi öğelerde (set çipleri, ipuçları) 8px; tam hap yalnızca çipler ve bildirim için. Başka değer yok.

### Bileşenler (her yeni sayfanın yeniden kullandığı kalıplar)

- **Ana buton:** `--accent` dolgu, 48px yükseklik, 10px köşe, normal cümle düzeninde etiket. **Ekran başına en fazla bir tane.**
- **Çerçeveli (ghost) buton:** yüzey dolgu, 1px `--line` çerçeve; diğer tüm eylemler için.
- **Set satırı:** numara · kilo · tekrar · tik (48px). Tamamlanan setin **bütün satırı** `--good-soft` ile dolar, giriş alanlarının çerçevesi kaybolur ve tik düz `--good` olur. Bu Hevy'nin kalıbı ve bizim imzamız olarak kalır.
- **İstatistik satırı:** ince çizgilerle ayrılmış, altında etiketi olan üç değer (Boostcamp ve Strong'un istatistik bantları). Büyük sayı başlık yazı tipinde, etiket 13px `--ink-3`. Ana sayfada haftanın özeti (antrenman sayısı, aralıksız seri, hacim) bu kalıpla gösterilir.
- **Durum etiketi** (ör. "Sıradaki"): nötr `--surface-2` zemin, `--ink-2` metin. Vurgu rengi butona ayrılmıştır.
- **Bölüm etiketi:** dar büyük harf, geniş harf aralıklı, `--ink-2`, isteğe bağlı sağa hizalı bir sayı ile.
- **Alt sayfa (sheet):** her ayrıntı, düzenleyici ya da onay için alttan açılan sayfa. Asla ortalanmış pencere (modal) değil.
- **Geri dönüşsüz eylem onayı:** aynı butona ikinci dokunuş; buton etiketi ne olacağını söyleyecek şekilde değişir. Tarayıcı diyalogları yok.
- **Boş durum:** kesikli çerçeveli kutu, dar yazı tipinde başlık, tek cümle ve onu dolduracak tek eylem.
- **Grafikler:** 1px düz ince ızgara, 2px çizgiler, üstü 4px yuvarlak ≤ 24px sütunlar, yalnızca vurgu renginde işaretler, metin renkleri belirteçlerden, üzerine gelince ya da odaklanınca ipucu ve `<details>` içinde tablo görünümü.

### Metin

- **Türkçe, kısa ve etken**, Strong'un ruhuyla: "Başlat", "Kaydet ve bitir", "Set ekle". Etiketler sistemin iç terimleriyle değil, sporcunun tanıdığı şeylerle (kg, tekrar, set) adlandırılır.
- **Şüpheyi gideriyorsa ana eylemin altına bir güvence satırı koy**, Runna ve Future'ın yaptığı gibi ("Tamamlanmamış 3 set kaydedilmeyecek.").
- **Teknik terimler ilk geçtikleri yerde sade bir açıklama ister** (örneğin 1TM → "tek tekrar maksimum").

### Yapılmayacaklar

- İkinci bir vurgu rengi, renk geçişli giriş bölümü ya da emoji bölüm ikonları ekleme.
- Plaka renklerini durum göstermek için, durum renklerini süs için kullanma.
- Birimi olmayan sayı gösterme (kg, tekrar, sn, dk).
- Set satırında ya da istatistikte metnin kesilmesine izin verme; satır kaydır ya da etiketi küçült.
- Anlaşılması için masaüstü gereken bir sayfa ekleme.

### Her yeni ya da değişen sayfa için kontrol listesi

- [ ] 390px genişlikte yatay kaydırma olmadan çalışıyor; hiçbir şey sekme çubuğunun ya da dinlenme çubuğunun altında kalmıyor.
- [ ] Ekranda tam olarak bir ana (vurgu renkli) eylem var.
- [ ] Yazılar yalnızca yukarıdaki tablodaki rolleri kullanıyor; sayılar başlık yazı tipinde.
- [ ] Her renk bir belirteç ve ekran **hem açık hem koyu** temada kontrol edildi.
- [ ] Boşluk değerleri ölçekten geliyor; dokunma alanları ≥ 44px (kayıt için 48px).
- [ ] Bir boş durum var ve onu dolduracak eyleme yönlendiriyor.
- [ ] Geri dönüşsüz eylemler ikinci dokunuş onayını kullanıyor.
