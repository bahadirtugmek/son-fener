/* =============================================================
   SON FENER · oyun.js
   Oyunun kalbi: durum makinesi ve p5.js döngüsü.
     giris    site açık; arkada canlı harita döner, gemiler limana girer
     oyun     nöbet sürüyor
     duraklat nöbet bekliyor
     bitti    sabah oldu ya da çok gemi battı; bitiş ekranı açık
   ============================================================= */

let durum = 'giris';
let oyun = null;
let sonZaman = 0;
let girisGemiSayac = 2;

function yeniGece(mod) {
  const Z = ZORLUK[mod];
  const o = {
    mod, Z,
    t: 0, p: 0, firtina: 0, sis: 0.2, ruzgar: 2, gorus: 3, safak: 0,
    ruzgarAci: 0, ruzgarVx: 0, ruzgarVy: 0, ruzgarAdi: 'Poyraz',
    gemiler: [], saller: [], bot: null, parcalar: [], yazilar: [], halkalar: [], kerterizler: [],
    telsizKaydi: [], defter: [], ipuclari: new Set(),
    bant: [], bantSure: 0, bantAra: 0, bantSimdiki: null,
    olayNo: 0, bekleyenler: [], sisBankasi: null, elektrikYok: false,
    sonrakiGemi: 3, ilkGemi: true, ipucu: null,
    isimler: karistir([...GEMI_ISIMLERI]), isimNo: 0,
    simsek: 0, ikinciSimsek: 0, gokGecikme: 0, sonrakiSimsek: 14, cevapSayac: 0,
    istatistik: {
      kurtarilanGemi: 0, batanGemi: 0, kurtarilanCan: 0, kaybedilenCan: 0,
      salKurtarma: 0, teneke: 0, duduk: 0, temizlik: 0,
    },
    kaybedildi: false, bitisBekle: 0, bitisT: 0, sabah: false,
  };
  oyun = o;
  ruzgarAyarla(RUZGAR_POYRAZ);
  return o;
}

/* ---------- p5.js ---------- */

function setup() {
  const tuval = createCanvas(windowWidth, windowHeight);
  tuval.parent('sahne');
  pixelDensity(Math.min(2, displayDensity()));
  arayuzKur();
  yeniGece('firtina');
  fenerSifirla(oyun.Z);
  dunyaKur();
  girisKur();
  frameRate(30);   // sitede arka plan: pili yormasın
  sonZaman = millis() / 1000;
  sonBoyut = { w: width, h: height };
}

function draw() {
  const simdi = millis() / 1000;
  const dt = Math.min(0.05, simdi - sonZaman);
  sonZaman = simdi;

  if (durum === 'oyun') oyunGuncelle(dt);
  else if (durum === 'giris') girisGuncelle(dt);
  else if (durum === 'bitti') bitisGuncelle(dt);
  sarsinti = Math.max(0, sarsinti - dt * 3);

  sahneCiz();
  if (durum === 'oyun') arayuzGuncelle(dt);
}

let boyutZamanlayici = null;
let sonBoyut = { w: 0, h: 0 };

function windowResized() {
  // Telefonda adres çubuğu açılıp kapanınca yükseklik biraz değişir; sitede bunu yok sayıyoruz
  const w = windowWidth, h = windowHeight;
  if (durum === 'giris' && w === sonBoyut.w && Math.abs(h - sonBoyut.h) < 140) return;
  clearTimeout(boyutZamanlayici);
  boyutZamanlayici = setTimeout(() => boyutlandir(windowWidth, windowHeight), 120);
}

function boyutlandir(w, h) {
  const eskiW = width, eskiH = height;
  sonBoyut = { w, h };
  resizeCanvas(w, h);
  dunyaKur();
  // gemiler, sallar ve bot yeni ekranda aynı oranda yerlerine taşınır
  const kx = width / eskiW, ky = height / eskiH;
  for (const g of oyun.gemiler) {
    g.x *= kx; g.y *= ky; g.hedefX *= kx; g.hedefY = kiyiY(g.hedefX);
  }
  for (const s of oyun.saller) { s.x *= kx; s.y *= ky; }
  if (oyun.bot && oyun.bot.durum === 'limanda') oyun.bot = null;
  else if (oyun.bot) { oyun.bot.x *= kx; oyun.bot.y *= ky; }
  if (oyun.sisBankasi) { oyun.sisBankasi.x *= kx; oyun.sisBankasi.y *= ky; }
}

/* ---------- Nöbet ---------- */

function oyunGuncelle(dt) {
  const o = oyun;
  o.t += dt;
  havaGuncelle(dt);
  olaylariIsle();
  fenerGuncelle(dt);
  ortamGuncelle(dt);
  Ses.ruzgar(o.firtina);

  // Yeni gemiler: fırtına sertleştikçe daha sık ve daha çok; zor modda (kat 2) iki kat
  o.sonrakiGemi -= dt;
  if (o.sonrakiGemi <= 0 && o.p < 0.93) {
    const denizde = o.gemiler.filter((g) => g.durum === 'kayip' || g.durum === 'yonlu').length;
    const tavan = Math.round((1.8 + 2.2 * o.firtina) * o.Z.kat);
    if (denizde < tavan) gemiDogur();
    o.sonrakiGemi = ((8.5 - 4.5 * o.firtina) / o.Z.kat) * rastgeleAralik(0.8, 1.2);
  }

  for (const g of o.gemiler) gemiGuncelle(g, dt);
  o.gemiler = o.gemiler.filter((g) => !g.sil);
  for (const s of o.saller) salGuncelle(s, dt);
  o.saller = o.saller.filter((s) => !s.sil);
  botGuncelle(dt);
  parcalarGuncelle(dt);
  yazilarGuncelle(dt);
  for (const k of o.kerterizler) k.t += dt;
  o.kerterizler = o.kerterizler.filter((k) => k.t < 10);
  ipucuKontrol();

  if (o.kaybedildi) {
    o.bitisBekle -= dt;
    if (o.bitisBekle <= 0) geceBitti(false);
  } else if (o.p >= 1) {
    geceBitti(true);
  }
}

function geceBaslat(mod) {
  try { localStorage.setItem('sonFener.zorluk', mod); } catch (e) { /* gizli sekme */ }
  yeniGece(mod);
  fenerSifirla(oyun.Z);
  durum = 'oyun';
  arayuzOyunaGec();
  frameRate(60);
  Ses.baslat();
  Ses.devam();
  sonZaman = millis() / 1000;
}

function geceBitti(sabah) {
  const o = oyun;
  if (durum !== 'oyun') return;

  // Gün ağarınca köyün tekneleri denizdeki salları toplar (deftere yazılsın diye durum değişmeden önce)
  if (sabah) {
    for (const s of o.saller) if (s.durum !== 'kayboldu') salKurtuldu(s, 'sabah');
    if (o.bot && o.bot.kisi) { salKurtuldu({ kisi: o.bot.kisi, gemi: o.bot.gemi }, 'bot'); o.bot.kisi = 0; }
    o.saller = o.saller.filter((s) => !s.sil);
  }

  durum = 'bitti';
  o.sabah = sabah;
  o.bitisT = 0;
  girdiSifirla();
  // denizde kalan gemiler artık puana sayılmaz; kendi yollarını bulurlar
  for (const g of o.gemiler) {
    if (g.durum === 'kayip' || g.durum === 'yonlu') { g.durum = 'yonlu'; g.kendi = true; }
  }

  Ses.bitis(sabah);
  sonEkraniGoster(sabah);
}

function bitisGuncelle(dt) {
  const o = oyun;
  o.bitisT += dt;
  ortamGuncelle(dt);
  for (const g of o.gemiler) gemiGuncelle(g, dt);
  o.gemiler = o.gemiler.filter((g) => !g.sil);
  for (const s of o.saller) {
    s.faz += dt;
    if (s.durum === 'kayboldu') { s.silT += dt; if (s.silT > 2.5) s.sil = true; }
  }
  o.saller = o.saller.filter((s) => !s.sil);
  parcalarGuncelle(dt);
  yazilarGuncelle(dt);
  o.simsek = Math.max(0, o.simsek - dt * 3.2);
}

function oyunuDuraklat() {
  if (durum !== 'oyun') return;
  durum = 'duraklat';
  girdiSifirla();
  dom.duraklat.hidden = false;
  dom.devamDugme.focus({ preventScroll: true });
  Ses.duraklat();
}

function devamEt() {
  if (durum !== 'duraklat') return;
  durum = 'oyun';
  dom.duraklat.hidden = true;
  Ses.devam();
  sonZaman = millis() / 1000;
}

function siteyeDon() {
  durum = 'giris';
  Ses.duraklat();
  yeniGece('firtina');
  fenerSifirla(oyun.Z);
  arayuzSiteyeGec();
  frameRate(30);
  girisYenile();
  document.getElementById('nobet').scrollIntoView({ behavior: 'instant' });
}

/* ---------- Site açıkken arkadaki canlı harita ---------- */

function girisGuncelle(dt) {
  const o = oyun;
  const k = kaydirmaOrani();
  o.t += dt;

  // Sayfa aşağı kaydıkça fırtına sertleşir, sis kalınlaşır
  o.firtina += (0.12 + 0.8 * k - o.firtina) * Math.min(1, dt * 1.5);
  o.sis = 0.15 + 0.6 * o.firtina;
  o.ruzgar = Math.round(2 + o.firtina * 7);
  o.safak = 0;

  // Işık kendi kendine denizi tarar
  fener.hedef = huzmeSinirla(-Math.PI / 2 + Math.sin(o.t * 0.32) * 1.15);
  feneriDondur(dt);
  fener.guclu = false;

  ortamGuncelle(dt);

  // Arada bir, ışığı bulmuş bir gemi limana süzülür
  girisGemiSayac -= dt;
  if (girisGemiSayac <= 0 && o.gemiler.length < 3) {
    gemiDogur({ dekor: true });
    girisGemiSayac = rastgeleAralik(5, 9);
  }
  for (const g of o.gemiler) gemiGuncelle(g, dt);
  o.gemiler = o.gemiler.filter((g) => !g.sil);
}
