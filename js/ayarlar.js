/* =============================================================
   SON FENER · ayarlar.js
   Oyunun bütün sayıları, gemi türleri, zorluklar, gece olayları
   ve telsiz metinleri burada. Oyunu dengelemek için önce bu
   dosyaya bakılır; mantık başka dosyalarda.
   ============================================================= */

const AYAR = {
  saatSuresi: 30,          // oyunda 1 saat = 30 gerçek saniye (21:00 → 05:00 = 4 dakika)
  geceSaati: 8,

  // ışık
  donmeHizi: 85,           // fenerin en hızlı dönüşü (derece/sn), kollar dinçken
  gucluDonmeCarpan: 0.6,   // güçlü ışıkta mercek ağırlaşır
  normalAci: 13,           // huzmenin yarı açısı (derece)
  gucluAci: 6.5,

  // kandil ve gaz
  gazNormal: 0.65,         // normal ışığın saniyede yaktığı gaz (depo 100)
  gazGuclu: 2.6,           // güçlü ışık dört kat yakar
  doldurmaSuresi: 3,       // bir teneke boşaltmak (sn); bu sırada ışık kısılır
  doldurmaMiktar: 65,

  // mercek
  silmeSuresi: 2.2,        // merceği silerken ışık tamamen söner

  // el çarkı
  kolMaliyet: 7,           // döndürülen her radyan için harcanan kol gücü
  kolDinlenme: 14,         // fener dururken saniyede geri gelen kol gücü

  // sis düdüğü
  dudukDolum: 7,           // basınç / sn (≈14 sn'de dolar)
  dudukMenzil: 0.6,        // duyulma mesafesi (ekran köşegeninin oranı)

  // can salı ve kurtarma botu
  salOmur: 55,             // sal soğuk suda kaç saniye dayanır
  salGorme: 0.9,           // salın fark edilmesi için ışıkta kalma süresi
  botHiz: 3.6,             // kurtarma botunun hızı (u / sn)
};

// Oyun modları: kolay, orta, zor.
// kat: gemilerin gelme sıklığı, merceğin tuzlanması ve kandilin gaz tüketimi bu sayıyla
// çarpılır. Orta asıl gecedir (×1); zor bunların hepsinin iki katı (×2).
// Anahtarlar (sakin, firtina, kor) tarayıcıda saklanan en iyi skorlar bozulmasın diye aynı kaldı.
const ZORLUK = {
  sakin: {
    ad: 'Kolay', gece: 'Sakin gece',
    aciklama: 'İlk nöbetin için. Gemiler seyrek gelir, sis hafif, kandil az yakar. Altı hata hakkın var.',
    kat: 0.75, maxKayip: 6, sis: 0.8, teneke: 4,
  },
  firtina: {
    ad: 'Orta', gece: 'Fırtına gecesi',
    aciklama: 'Asıl gece. Poyraz dokuz bofora çıkar, dört gemi kaybı nöbeti bitirir.',
    kat: 1, maxKayip: 4, sis: 1, teneke: 3,
  },
  kor: {
    ad: 'Zor', gece: 'Kör sis',
    aciklama: 'Ortanın iki katı: gemiler iki kat sık gelir, mercek iki kat hızlı tuzlanır, kandil iki kat gaz yakar. Sis de daha kalın.',
    kat: 2, maxKayip: 4, sis: 1.15, teneke: 3,
  },
};

const RENK = {
  gece: '#070f1f',
  deniz: '#0d2742',
  fener: '#ffd37a',
  kopuk: '#e8eef2',
  pas: '#e0603a',
  yesil: '#5fd38d',
  turuncu: '#ff8a3d',
  kaya: '#26313f',
  kara: '#121b25',
  karanlik: '#0b1936',     // gecenin karanlık katmanı: simsiyah değil, koyu lacivert
};

// boy/en/hiz "u" biriminde; gorme: ışıkta kalması gereken saniye; donus: radyan/sn
// ruzgar: rüzgârda sürüklenme katsayısı; teneke: limana girince fenere bıraktığı gaz
const GEMI_TURLERI = {
  tekne: {
    ad: 'balıkçı teknesi', baslik: 'Balıkçı teknesi',
    boy: 4.0, en: 1.55, hiz: 2.3, gorme: 0.5, donus: 1.5, ekip: [3, 6], ruzgar: 0.5, teneke: 0.1,
    govde: '#c8553d', ust: '#e8e1d0',
    metre: '12 m', hizYazi: '9 knot', donusYazi: 'çevik', surukYazi: 'orta',
    aciklama: 'Şile limanının hamsi tekneleri. Işığı hemen görür ama küçüktür; sisin içinde kolay kaybolur.',
  },
  yelkenli: {
    ad: 'yelkenli', baslik: 'Yelkenli',
    boy: 3.6, en: 1.3, hiz: 1.6, gorme: 0.7, donus: 1.0, ekip: [2, 4], ruzgar: 1.5, teneke: 0.1,
    govde: '#e8e1d0', ust: '#c9b48a',
    metre: '10 m', hizYazi: '6 knot', donusYazi: 'orta', surukYazi: 'çok fazla',
    aciklama: 'Rüzgârın oyuncağı. Motoru zayıftır, fırtına onu kayalara iter; erken bulmak gerekir.',
  },
  yolcu: {
    ad: 'yolcu motoru', baslik: 'Yolcu motoru',
    boy: 5.4, en: 1.95, hiz: 2.0, gorme: 0.8, donus: 1.1, ekip: [24, 46], ruzgar: 0.4, teneke: 0.25,
    govde: '#e8eef2', ust: '#3f6f8f',
    metre: '28 m', hizYazi: '8 knot', donusYazi: 'orta', surukYazi: 'az',
    aciklama: 'Kıyı köyleri arasında yolcu taşır. Kalabalıktır: tek bir yolcu motoru gecenin sonucunu değiştirir.',
  },
  yuk: {
    ad: 'yük gemisi', baslik: 'Yük gemisi',
    boy: 8.2, en: 2.4, hiz: 1.45, gorme: 1.3, donus: 0.6, ekip: [10, 16], ruzgar: 0.25, teneke: 0.5,
    govde: '#3a5a78', ust: '#d9a441',
    metre: '90 m', hizYazi: '6 knot', donusYazi: 'ağır', surukYazi: 'az',
    aciklama: 'Boğaz\'a giden yük gemisi. Işığı fark etmesi zaman alır, dönmesi daha da çok. Kayaya geç kalırsa döneme…',
  },
  tanker: {
    ad: 'tanker', baslik: 'Tanker',
    boy: 11, en: 3.0, hiz: 1.15, gorme: 1.8, donus: 0.35, ekip: [18, 26], ruzgar: 0.15, teneke: 1,
    govde: '#5b2f2a', ust: '#c8c2b4',
    metre: '140 m', hizYazi: '5 knot', donusYazi: 'çok ağır', surukYazi: 'çok az',
    aciklama: 'Gecenin en ağır yükü. Dümeni çok geç cevap verir; erken bulmazsan ışığı görse bile kayalardan dönemeyebilir.',
  },
};

const GEMI_ISIMLERI = [
  'Yakamoz', 'Poyraz', 'Karadeniz Kızı', 'Hamsi Reis', 'Deniz Yıldızı', 'Martı',
  'Şileli', 'Mavi Dalga', 'Gece Kuşu', 'Lodos', 'Yıldız Reis', 'Bereket', 'Umut',
  'Sabah Yıldızı', 'Fırtına Kuşu', 'Kumru', 'Gümüş Balık', 'İskorpit', 'Kalkan',
  'Sarı Kayık', 'Kıyı Kızı', 'Ağva', 'Akçakese', 'Kızılcık', 'Tirebolu', 'Ege Reis',
];

// Kerteriz: ekranın üstü kuzey. Şile'nin denizi kuzeyde.
const YONLER = [
  { ad: 'kuzey', yer: 'kuzeyindeyiz' },
  { ad: 'kuzeydoğu', yer: 'kuzeydoğusundayız' },
  { ad: 'doğu', yer: 'doğusundayız' },
  { ad: 'güneydoğu', yer: 'güneydoğusundayız' },
  { ad: 'güney', yer: 'güneyindeyiz' },
  { ad: 'güneybatı', yer: 'güneybatısındayız' },
  { ad: 'batı', yer: 'batısındayız' },
  { ad: 'kuzeybatı', yer: 'kuzeybatısındayız' },
];

const TELSIZ = {
  geldi: [
    (y) => `“Fenerin ${y.yer}, ${y.mil} mil açıkta. Sisten hiçbir şey görmüyoruz!”`,
    (y) => `“Pusula şaşırdı. Sanırım fenerin ${y.yer}. Işık gönderin!”`,
    (y) => `“Dalgalar çok büyük! Fenerin ${y.yer}, kıyı ne tarafta?”`,
  ],
  tehlike: [
    (y) => `“Köpük görüyoruz, kayalara çok yakınız! Fenerin ${y.yer}!”`,
    (y) => `“Kayalık sesi geliyor! Fenerin ${y.yer}, ${y.mil} mil!”`,
  ],
  gordu: ['“Işığı gördük! Limana dönüyoruz.”', '“Tamam fener, yolu bulduk.”', '“Sağ ol bekçi, dümen limana!”'],
  kurtuldu: ['“Limandayız. Çay bizden!”', '“Herkes sağ salim karada.”', '“Fenere teneke bıraktık, bekçi.”'],
  batti: ['“Kayalara vurduk! Sala biniyoruz!”', '“Su alıyoruz! Herkes sala!”', '“Göremedik… kayalık! Salı indirin!”'],
  duduk: ['“Düdüğü duyduk! Makineleri durdurduk.”', '“Sizi duyuyoruz fener, fenerimizi yaktık!”'],
};

// Oyun başlayınca sağ üstte çıkan kısa hikâye. Sesli kitap gibi cümle cümle ilerler;
// oyun duraklayınca o da durur. Son cümle seçilen moda göre değişir.
const HIKAYE = {
  bolum: 'Bölüm 1 · Dişli kırıldı',
  satirSuresi: 4.5,          // her cümle kaç saniye ekranda kalır
  satirlar: [
    'Aralık gecesi, Şile. Poyraz dokuz bofora çıktı, sis kıyıya çöktü.',
    'Fenerin ışığını döndüren dişli az önce kırıldı. Usta ancak sabah gelebilir.',
    'Denizde balıkçı tekneleri, bir yolcu motoru ve ağır yüklü gemiler limanı arıyor.',
    'Işığı sabaha kadar sen çevireceksin, bekçi. Kandili doldur, merceği sil, düdüğü unutma.',
  ],
  son: {
    sakin: 'Bu gece deniz biraz merhametli. Yine de 05:00\'e kadar kimse karanlıkta kalmasın.',
    firtina: 'Fırtına 03:00 civarında en sert hâline varacak. Şafak 05:00\'te; o saate kadar dayan.',
    kor: 'Bu gece sis kör, gemiler iki kat sık. Şafağa kadar onların tek umudu senin ışığın.',
  },
};

// Gecenin olayları. saat: 21:00'den sonra geçen saat (1.5 = 22:30)
const OLAYLAR = [
  { saat: 0.2, tur: 'mesaj', baslik: 'Nöbet başladı', kim: 'Liman',
    metin: '“Bekçi, dişli kırıldı! Işığı sabaha kadar elle çevirmen lazım.”' },
  { saat: 1.5, tur: 'yolcu', baslik: 'Yolcu motoru yolda', kim: 'Liman',
    metin: '“Kerpe yolcu motoru yola çıktı, otuzdan fazla yolcusu var. Gözün denizde olsun!”' },
  { saat: 2.5, tur: 'elektrik', baslik: 'Köyde elektrik kesildi', kim: 'Liman',
    metin: '“Hat koptu! Mendirek lambaları söndü. Limana yaklaşan gemilere ışık tut, ağzı görsünler.”' },
  { saat: 3.5, tur: 'sisBankasi', baslik: 'Sis bankası', kim: 'Liman',
    metin: '“Kuzeydoğudan kalın bir sis bankası geliyor. İçini ancak güçlü ışık deler.”' },
  { saat: 4.25, tur: 'elektrikGeldi', baslik: 'Elektrik geldi', kim: 'Liman',
    metin: '“Jeneratör çalıştı, mendirek lambaları yandı.”' },
  { saat: 5, tur: 'ruzgar', baslik: 'Rüzgâr döndü', kim: 'Liman',
    metin: '“Poyraz karayele dönüyor. Sürüklenen gemiler artık doğuya kayacak.”' },
  { saat: 6, tur: 'tanker', baslik: 'Makine arızası', kim: 'Demir Yıldız',
    metin: '“Makinemiz arızalı, dümen çok ağır! Yirmi iki kişiyiz, fener neredesiniz?”' },
  { saat: 7.25, tur: 'mesaj', baslik: 'Fırtına diniyor', kim: 'Liman',
    metin: '“Barometre yükseliyor bekçi. Sabaha az kaldı, dayan!”' },
];

// Durumdan doğan ipuçları: her biri bir gecede bir kez gösterilir
const IPUCLARI = {
  gaz: 'Kandilin gazı azalıyor. Doldur (R) ile bir teneke boşalt; doldururken ışık kısılır.',
  gazYok: 'Depoda teneke kalmadı! Büyük gemiler limana girince fenere teneke bırakır.',
  mercek: 'Mercek tuz tuttu, ışık kısaldı. Sil (T): iki saniye boyunca ışık tamamen söner.',
  kol: 'Kolların yoruldu, fener ağır dönüyor. Bir an sabit tut, dinlen.',
  duduk: 'Uzaktaki gemiyi bulamıyorsan sis düdüğünü çal (F). Duyan gemiler fenerini yakar ve yavaşlar.',
  sal: 'Mürettebat sala bindi! Sala ışık tut; liman kurtarma botunu gönderir. Sal soğukta uzun dayanmaz.',
  karanlikLiman: 'Gemi limanın ağzını göremiyor. Limanın önüne ışık tut.',
  sisBankasi: 'Sis bankasının içindeki gemiyi yalnızca güçlü ışık (basılı tut) bulur.',
};

// Gece sonunda verilen unvan (kurtarılan insanların oranına göre)
const RUTBELER = [
  { oran: 0.95, ad: 'Karadeniz\'in Feneri', metin: 'Bu gece Şile kıyısında kimse karanlıkta kalmadı.' },
  { oran: 0.85, ad: 'Usta Bekçi', metin: 'Fırtına seni zorladı ama ışığın hep doğru yerdeydi.' },
  { oran: 0.7, ad: 'Nöbetçi', metin: 'Gemilerin çoğu limanı senin ışığınla buldu.' },
  { oran: 0.5, ad: 'Fener Çırağı', metin: 'Sis bu gece senden güçlüydü. Bir dahaki nöbet daha iyi geçer.' },
  { oran: 0, ad: 'Acemi Bekçi', metin: 'Fener kolay iş değil. Düdüğü ve güçlü ışığı daha çok kullan.' },
];
