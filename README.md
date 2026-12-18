# Son Fener

Link: https://bahadirtugmek.github.io/son-fener/
Hazırlayan: Bahadır Tüğmek (24YOBI1018)

## Fikir
Fırtınalı bir aralık gecesinde Şile Feneri'nin bekçisisin; fırtına feneri döndüren dişliyi kırmış, ışığı sabaha kadar sen çeviriyorsun. Sisin içinde kaybolan gemileri ışığınla bulup kayalara vurmadan limana getirmen gerekiyor. Ama ışık bedava değil: kandil gaz yakıyor, mercek tuz tutuyor, kolların yoruluyor; gece boyunca elektrik kesiliyor, sis bankası geliyor, rüzgâr dönüyor. Site önce kaydırmalı bir giriş sayfasıyla hikâyeyi, feneri, gemileri ve geceyi anlatıyor, sonra nöbet başlıyor. Onu farklı yapan şey, ekranın neredeyse tamamen karanlık olması ve oyuncunun her şeyi yalnızca kendi ışığıyla görebilmesi.

Hocanın listesindeki hazır projelerden birini değil, "bunu ben buldum" diyebileceğim bir fikri yapmak istedim; karanlık bir denizde tek bir ışığı elle çevirmek, hem oyunun tek kontrolü hem de hikâyesi olabilecek kadar sade bir fikirdi, Şile Feneri de Karadeniz kıyısında hâlâ yanan gerçek bir fener olduğu için mekân oldu.

## İmza etkileşimi
Fareyle (telefonda parmakla) fenerin ışığını çevirmek. Işık huzmesi karanlığın içinde bir koni gibi açılıyor; değdiği yerde kayalar, dalgalar ve kaybolmuş gemi görünüyor. Işık bir gemiye yeterince uzun değince geminin etrafında sarı bir halka doluyor, gemi kornayla cevap veriyor ve limana dönüyor.

Nasıl çalışıyor: Ekranın üstünde yarı saydam bir "karanlık" katmanı var. Her karede bu katmanda, fenerin lambasından farenin yönüne doğru koni biçiminde bir delik açılıyor (`destination-out` ile silme). Fener ağır olduğu için fareyi bir anda takip etmiyor; kollar dinçken saniyede en fazla 85 derece dönüyor, kollar yoruldukça yavaşlıyor. Bir geminin ışığın içinde olup olmadığı, gemiyle lamba arasındaki açıya ve uzaklığa bakılarak hesaplanıyor (`js/fener.js` içindeki `isikta()` fonksiyonu).

## Simülasyon
- **Dört fener sistemi:** ışık ve mercek (güçlü ışık, tuz tutan mercek), kandil ve gaz (sınırlı teneke), el çarkı (yorulan kollar), sis düdüğü (duyan gemiler fenerini yakar ve yavaşlar).
- **Beş gemi türü:** balıkçı teknesi, yelkenli, yolcu motoru, yük gemisi, tanker. Boyları, hızları, mürettebatları, dümenleri ve rüzgârda kaymaları farklı; büyük gemiler ışığı görse bile kayadan dönemeyebilir.
- **Can salı ve kurtarma botu:** Batan geminin hayatta kalanları sala biner; sala ışık tutulursa limandan bot çıkar.
- **Telsiz ve pusula:** Gemiler yerini kerterizle bildirir, fenerin pusula halkasında o yön işaretlenir.
- **Sekiz gece olayı:** yolcu motoru Kerpe, köyde elektrik kesintisi (mendirek lambaları söner), sis bankası (içini yalnızca güçlü ışık deler), rüzgârın poyrazdan karayele dönmesi, makinesi arızalı tanker ve fırtınanın dinmesi.
- **Gecenin hikâyesi:** oyun başlayınca sağ üstte sesli kitap oynatıcısına benzeyen bir kart açılır; kısa hikâye cümle cümle ilerler, son cümle seçilen moda göre değişir, bitince kendiliğinden kapanır.
- **Üç oyun modu:** Kolay (sakin gece, ×0,75), Orta (fırtına gecesi, ×1) ve Zor (kör sis, ×2). Zorda gemilerin gelme sıklığı, merceğin tuzlanması ve kandilin gaz tüketimi ortanın iki katı. **Puan** kurtarılan insan sayısı; sonunda unvan ve fener defteri.
- **Fener konsolu (oyun arayüzü):**
  - Üst şerit: saat, gecenin olaylarını önceden gösteren çizelge, batan gemi yuvaları (her biri bir hata hakkı), rüzgâr gülü ve bofor ölçeği, görüş ve sis durumu.
  - Sol alttaki konsol: huzmenin yönünü ve telsiz kerterizlerini gösteren küçük bir pusula, ışığın durumu ve menzili, gaz, mercek, kol ve düdük için dört ibreli kadran, depodaki teneke bidonları.
  - Sağda telsiz ve seyir panosu: denizde bilinen gemiler ne yapıyor, kaç kişiler, fenere göre hangi yönde.
  - Haritada yolu bulan gemilerin yanında küçük bir künye ve limana giden kesik çizgi; ışıktaki salın yanında kaç kişi taşıdığı ve kaç saniye dayanacağı.
  - Kadranlar ve pusula SVG olarak `js/arayuz.js` içinde kodla üretiliyor.
- Bütün sayılar `js/ayarlar.js` dosyasında; dengeyi oradan değiştirebilirim. Dengeyi, geceyi hızlandırılmış oynayan bir test botuyla ölçtüm. Fırtına gecesinde gaza ve merceğe hiç bakmayan bot üç gecenin ikisinde sabahı göremedi; güçlü ışığı hiç kullanmayan bot her gece 1–3 gemi kaybetti; bütün sistemleri kullanan bot gemi kaybetmedi. Zor modda (her şey iki kat) aynı bot on bir gecenin beşinde sabahı gördü; üç hata hakkıyla neredeyse hiç göremediği için zorda da dört hata hakkı bıraktım. (Bot sisin içindeki gemilerin yerini biliyor; insan oyuncu bilmediği için oyun ondan daha zor.)

## Görsel dil
- **Tarz:** Kuşbakışı, düz renkli, sade bir gece haritası. Karanlık esas; ışık yalnızca fenerden, pencerelerden ve gemilerin fenerlerinden geliyor. Giriş sitesinde aynı harita arkada canlı olarak dönüyor; sayfa aşağı kaydıkça fırtına sertleşiyor. Neden bu tarz: Oyunun asıl işi karanlıkta ışıkla aramak olduğu için karanlığı esas aldım; kuşbakışı harita ışığın nereye düştüğünü, gemilerin ve kayaların nerede olduğunu tek bakışta gösteriyor. Düz renkler sayesinde ışık sahnedeki en parlak şey oluyor ve göz hep ona gidiyor.
- **Renkler:** gece laciverti `#070f1f`, gecenin karanlık katmanı `#0b1936` (simsiyah değil, koyu lacivert), deniz `#0d2742`, fener sarısı `#ffd37a`, köpük beyazı `#e8eef2`, pas kırmızısı `#e0603a`
- **Yazı tipleri:** Başlıklar için Fraunces, arayüz için IBM Plex Mono (ikisi de Google Fonts'tan, açık lisanslı ve Türkçe harfleri var)
- **Görsellerimi nasıl ürettim:** Sitedeki bütün görseller kodla çizildi; hazır fotoğraf, logo ya da gerçek kişi yok. Harita (deniz, kayalar, gemiler, sallar, bot, köy, liman, fener kulesi, sis, yağmur) p5.js ile her karede çiziliyor. Gemiler bölümündeki portreler oyundaki gemi çizim fonksiyonuyla (`gemiSekliCiz`) aynı ölçekte çiziliyor. Gece grafiği JavaScript ile SVG olarak üretiliyor. Fener sistemlerinin simgeleri ve `resimler/fener.svg`, `resimler/favicon.svg` elle yazılmış SVG. Kodu yapay zekâ (Claude) yazdı.

## Teknolojiler ve kütüphaneler
- **p5.js 1.11.1:** Oyun döngüsünü çalıştırıyor ve haritadaki her şeyi çiziyor; kaybolmuş gemilerin sisin içinde yalpalaması için p5'in `noise()` fonksiyonunu kullanıyorum.
- **GSAP 3.12.5 + ScrollTrigger:** Giriş sitesinde bölümlerin ve kartların kaydırınca belirmesi, gece grafiğindeki fırtına çizgisinin kaydırdıkça çizilmesi. Hareketi azaltmayı seçenlerde hiç çalışmıyor.
- **Web Audio API** (tarayıcının kendi özelliği): Rüzgâr, dalga, gemi kornası, liman çanı, sis düdüğü, gaz boşaltma, mercek silme, telsiz cızırtısı, çarpma sesi ve gök gürültüsü kodla üretiliyor; projede hiç ses dosyası yok.
- **localStorage** (tarayıcının kendi özelliği): Her zorluk için en iyi nöbet ve son seçilen zorluk ziyaretçinin tarayıcısında saklanıyor; sunucu gerekmiyor.

Dosyalar (`index.html`'de bu sırayla yükleniyor):
- `index.html`: giriş sitesinin bölümleri ve oyunun arayüzü
- `stil.css`: renkler, yazı tipleri, site ve oyun düzeni, telefon görünümü
- `js/ses.js`: kodla üretilen bütün sesler
- `js/ayarlar.js`: oyunun bütün sayıları, gemi türleri, zorluklar, gece olayları, telsiz metinleri
- `js/yardimci.js`: küçük matematik ve yazı fonksiyonları
- `js/dunya.js`: haritayı kurar (kıyı, fener, liman, kayalar, köy)
- `js/gece.js`: fırtına, rüzgâr, sis bankası, şimşek, saatli olaylar, ipuçları
- `js/fener.js`: fenerin dört sistemi ve ışığın kimi aydınlattığı
- `js/gemiler.js`: gemiler, can salları, kurtarma botu
- `js/cizim.js`: her karede ekrana çizilen her şey (harita etiketleri dahil)
- `js/arayuz.js`: üst şerit, fener konsolu (kadranlar, pusula), telsiz, seyir panosu, bitiş ekranı, kontroller
- `js/giris.js`: giriş sitesi (gemi kataloğu, gece grafiği, zorluk seçimi, animasyonlar)
- `js/oyun.js`: durum makinesi (site, oyun, duraklat, bitti) ve p5.js döngüsü

## Yapay zekâ ile nasıl çalıştım
- **Kullandığım araçlar:** Claude (Claude Code). Siteyi yayınlamak için GitHub ve GitHub Pages.
- **En çok işe yarayan üç prompt:**
  1. "Proje güzel ama siteye bir giriş olsun, biraz basit olmuş; baya bir detaya gir, kolay bir simülasyon olmasın." Bu prompttan sonra kaydırmalı giriş sitesi, dört fener sistemi, beş gemi türü ve gece olayları geldi.
  2. "Arayüzde seyir panosu, telsiz ve sol alttaki kısım haritayı çok kapatıyor, bunları düzelt." Paneller küçüldü; telsiz mesajları eskiyince kayboluyor, pano gizlenebiliyor, altında gemi kalan panel saydamlaşıyor.
  3. "Zor 2 kat olacak şekilde kolay, orta, zor oyun modu ekle." Gemi sıklığını, mercek tuzlanmasını ve gaz tüketimini tek bir sayıyla çarpan "kat" ayarı geldi; zor, ortanın tam iki katı oldu.
- **Ajanın yanlış yaptığı ve benim düzelttiğim bir şey:** Ajan fener konsolunu, telsizi ve seyir panosunu fazla büyük yaptı; paneller feneri, limanın ağzını ve gelen gemileri kapatıyordu, oyunu oynarken bunu fark edip düzelttirdim. Benzer şekilde gecenin karanlığı neredeyse simsiyahtı; koyu lacivert yaptırdım. İlk zor mod da ortadan sadece biraz zordu; gerçekten iki kat olmasını istedim.
- **İlk hâlden son hâle yaptığım en önemli tasarım değişikliği ve nedeni:** İlk sürüm tek ekranlık, basit bir oyundu ve kolay bir simülasyon gibi duruyordu. Önce hikâyeyi, feneri, gemileri ve geceyi anlatan kaydırmalı bir giriş sitesi ve derin bir simülasyon ekledim; sonra oyunun arayüzünü ibreli kadranları ve pusulası olan bir fener konsoluna çevirdim. Nedeni: oyuncu bir fenerin başında nöbet tuttuğunu hissetsin ve oyunun ne kadar sistemli çalıştığı görünsün istedim.
- **Yapay zekânın önerdiği ama kabul etmediğim bir şey ve nedeni:** Ajan, sayfayı denemek için projeye bir yerel sunucu ayar dosyası (`.claude/launch.json`) eklemek istedi; kabul etmedim. Proje klasöründe yalnızca sitenin kendi dosyaları kalsın, sergiye giden depoda oyunla ilgisi olmayan bir dosya olmasın istedim; denemeleri yayındaki site üzerinden yaptık.

## Kaynaklar ve lisanslar
- p5.js: LGPL-2.1 lisanslı, jsDelivr üzerinden yükleniyor
- GSAP ve ScrollTrigger: GreenSock'un ücretsiz standart lisansı, jsDelivr üzerinden yükleniyor
- Fraunces ve IBM Plex Mono: SIL Open Font License, Google Fonts üzerinden yükleniyor
- Görseller ve sesler: bu proje için kodla üretildi
