# Codex için talimat: Askı mankenlerini üret

Bu dosya Codex (OpenAI Codex CLI) içindir. Kullanıcı "MANKEN.md'deki talimatları uygula"
dediğinde aşağıdaki **Görev 1**'i yap. "Kıyafet fotoğraflarını düzelt" derse **Görev 2**'yi yap.
Bu iki görev dışında projedeki hiçbir dosyayı değiştirme.

---

## Görev 1: 6 gerçekçi manken fotoğrafı

Uygulama, kullanıcının cinsiyetine ve boy–kilo oranına göre bu 6 fotoğraftan birini gösterir
ve kıyafetleri sanal olarak bu fotoğrafın üstüne giydirir (FASHN try-on). Bu yüzden
fotoğrafların aşağıdaki kurallara **tam** uyması gerekir.

### Dosyalar

`assets/models/` klasörüne, **tam bu adlarla**:

| Dosya | Kişi | Beden |
|---|---|---|
| `kadin-ince.jpg` | Kadın | İnce, zayıf yapılı |
| `kadin-orta.jpg` | Kadın | Ortalama yapılı |
| `kadin-dolgun.jpg` | Kadın | Dolgun, büyük beden (curvy / plus-size) |
| `erkek-ince.jpg` | Erkek | İnce, zayıf yapılı |
| `erkek-orta.jpg` | Erkek | Ortalama, hafif atletik |
| `erkek-iri.jpg` | Erkek | İri, geniş yapılı, hafif göbekli |

Başlamadan önce mevcut 6 dosyayı `assets/models/eski/` klasörüne **taşı** (yedek).

### Her fotoğrafta olması gerekenler

- Gerçek fotoğraf gibi (fotorealistik), stüdyo moda çekimi. İllüstrasyon ya da 3B değil.
- **Tam boy:** baştan ayağa görünür, başın üstünde ve ayakların altında boşluk var.
- Kamera karşıdan, göz hizasında. Kişi **dimdik, tam önden** bakıyor.
- Kollar gövdeden hafifçe ayrık, rahat aşağıda; eller cepte değil, kollar kavuşmamış.
  (Kıyafet giydirmede kolların gövdeyi kapatmaması önemli.)
- Doğal, sakin, hafif gülümseyen ifade.
- Arka plan: düz, açık sıcak gri, dikişsiz stüdyo fonu. Gölge yumuşak, ışık eşit.
- Kıyafet: **sade, dar kesim beyaz bisiklet yaka tişört** ve **dar kesim açık bej düz pantolon**.
  Kadında nude babet, erkekte sade beyaz spor ayakkabı. Takı, şapka, çanta, desen, logo yok.
- Kişi Akdeniz / Türkiye görünümlü, 25–35 yaş arası.
  - Kadın: koyu kahve saç, alçak at kuyruğu (saç omuzları ve boynu kapatmasın).
  - Erkek: kısa koyu saç, hafif sakal izi.
- Dikey kadraj, oran **2:3**. Kayıt: JPG, genişlik yaklaşık 768–1024 piksel.

### Aynı yüz, üç beden

Önce `kadin-orta.jpg` ve `erkek-orta.jpg` üret. Sonra ince ve dolgun/iri sürümleri
**orta sürümü referans görsel olarak vererek** üret: "aynı kişi, aynı yüz, aynı saç,
aynı kıyafet, aynı poz ve ışık; sadece vücut daha ince / daha dolgun". Böylece kullanıcı
kilosunu değiştirdiğinde manken başka biri olmaz.

### Örnek komut (orta kadın)

> Photorealistic full-body studio fashion photo of a natural-looking Mediterranean woman
> in her late 20s, average build, standing straight and facing the camera at eye level,
> arms relaxed slightly away from the body, calm friendly expression, dark brown hair in a
> low ponytail, wearing a plain fitted white crew-neck t-shirt and fitted light beige
> straight trousers, nude ballet flats, no jewelry, head to toe fully visible with space
> above the head and below the feet, plain warm light-grey seamless background, soft even
> studio lighting, realistic skin texture, vertical 2:3.

Erkek için aynı yapıyı kullan: "Mediterranean man in his early 30s, short dark hair, light
stubble, ... fitted light beige chino trousers, simple white minimal sneakers".

### Dosya türü

Uygulama `.jpg` bekler. Görsel PNG olarak gelirse JPG'ye çevir (kalite ~85). Çeviremiyorsan
PNG olarak kaydet ve şu iki dosyada `.jpg` uzantısını `.png` yap:
`src/lib/real-model.ts` ve `src/app/api/tryon+api.ts`.

### Bitince

Kullanıcıya 6 dosyanın kaydedildiğini, her birinin boyutunu söyle. Uygulamayı yeniden
başlatmasını (BASLAT.bat penceresini kapatıp tekrar açmasını) hatırlat. Telefondaki eski
giydirme sonuçları önbellekte kalabilir; yeni mankenle denemek için başka bir kombin seçmesi yeter.

---

## Görev 2: Kıyafet fotoğraflarını düzelt

Kullanıcı kendi kıyafet fotoğraflarını `kiyafet-ham/` klasörüne koyar (koltukta, yatakta,
askıda, buruşuk çekilmiş olabilir). Her fotoğraf için:

- Aynı kıyafeti **temiz bir ürün fotoğrafına** çevir: ütülenmiş, buruşuksuz, düz beyaz
  zeminde, yukarıdan çekilmiş (flat lay) ya da görünmez mankende.
- Kıyafetin **rengi, deseni, dokusu, düğmeleri, yakası, cepleri, logosu ve kesimi aynen
  korunmalı**. Yeni ayrıntı ekleme, rengi değiştirme.
- Kıyafetin tamamı kadrajda olsun; kişi, el, koltuk, askı görünmesin.
- Kare (1:1) JPG olarak `kiyafet-temiz/` klasörüne, aynı dosya adıyla kaydet.

Kullanıcı bu temiz fotoğrafları telefonuna atıp uygulamada "Galeriden seç" ile ekler.
