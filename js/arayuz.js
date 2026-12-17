/* =============================================================
   SON FENER · arayuz.js
   Oyunun HTML arayüzü: üst gösterge (HUD), fener paneli, telsiz
   kaydı, olay bandı, bitiş ekranı, en iyi skorlar ve kontroller
   (fare, klavye, dokunmatik).
   ============================================================= */

const dom = {};
const onbellek = {};        // aynı değeri her karede DOM'a tekrar yazmamak için
let azHareket = false;      // "hareketi azalt" seçilmişse şimşek ve sarsıntı yok
let dokunmatik = false;

const YON_KISA = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];

function arayuzKur() {
  document.querySelectorAll('[id]').forEach((e) => { dom[e.id] = e; });
  azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  dokunmatik = window.matchMedia('(pointer: coarse)').matches;

  dom.sesDugme.addEventListener('click', sesiDegistir);
  dom.duraklatDugme.addEventListener('click', oyunuDuraklat);
  dom.devamDugme.addEventListener('click', devamEt);
  dom.duraklatSiteDugme.addEventListener('click', siteyeDon);
  dom.tekrarDugme.addEventListener('click', () => geceBaslat(oyun.mod));
  dom.siteyeDonDugme.addEventListener('click', siteyeDon);

  // Paneldeki düğmeler (telefonda da çalışsın diye)
  const panelDugmesi = (dugme, is) => dugme.addEventListener('click', () => { is(); dugme.blur(); });
  panelDugmesi(dom.doldurDugme, gazDoldur);
  panelDugmesi(dom.silDugme, mercegiSil);
  panelDugmesi(dom.dudukDugme, sisDuduguCal);
  dom.panoDugme.addEventListener('click', panoyuAcKapat);
  dom.hikayeGec.addEventListener('click', () => { hikayeyiKapat(); dom.hikayeGec.blur(); });

  konsolKur();
  girdiKur();
}

/* ---------- Kontroller ---------- */

function girdiKur() {
  const sahne = dom.sahne;

  sahne.addEventListener('pointerdown', (e) => {
    if (durum !== 'oyun') return;
    nisanAl(e);
    if (e.pointerType === 'mouse' && e.button === 0) girdi.fare = true;
  });
  sahne.addEventListener('pointermove', (e) => {
    if (durum !== 'oyun') return;
    if (e.pointerType === 'mouse' || e.buttons) nisanAl(e);
  });
  const birak = () => { girdi.fare = false; };
  window.addEventListener('pointerup', birak);
  window.addEventListener('pointercancel', birak);
  sahne.addEventListener('contextmenu', (e) => { if (durum === 'oyun') e.preventDefault(); });

  // Dokunmatik güçlü ışık düğmesi: basılı tutuldukça yanar
  const g = dom.gucluDugme;
  const bas = (e) => { e.preventDefault(); girdi.dugme = true; g.classList.add('basili'); };
  const kaldir = () => { girdi.dugme = false; g.classList.remove('basili'); };
  g.addEventListener('pointerdown', bas);
  g.addEventListener('pointerup', kaldir);
  g.addEventListener('pointercancel', kaldir);
  g.addEventListener('pointerleave', kaldir);
  g.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (durum === 'oyun') {
      if (k === ' ') { girdi.bosluk = true; e.preventDefault(); }
      else if (k === 'arrowleft' || k === 'a') { girdi.sol = true; e.preventDefault(); }
      else if (k === 'arrowright' || k === 'd') { girdi.sag = true; e.preventDefault(); }
      else if (e.repeat) return;
      else if (k === 'f') sisDuduguCal();
      else if (k === 'r') gazDoldur();
      else if (k === 't') mercegiSil();
      else if (k === 'p' || k === 'escape') oyunuDuraklat();
      else if (k === 'm') sesiDegistir();
    } else if (durum === 'duraklat') {
      if (k === 'p' || k === 'escape') { e.preventDefault(); devamEt(); }
      else if (k === 'm') sesiDegistir();
    }
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === ' ') girdi.bosluk = false;
    if (k === 'arrowleft' || k === 'a') girdi.sol = false;
    if (k === 'arrowright' || k === 'd') girdi.sag = false;
  });

  // Sekme değişince oyun kendiliğinden duraklar
  window.addEventListener('blur', () => { girdiSifirla(); if (durum === 'oyun') oyunuDuraklat(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && durum === 'oyun') oyunuDuraklat(); });
}

function nisanAl(e) {
  const r = dom.sahne.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  fener.hedef = huzmeSinirla(Math.atan2(y - fener.ly, x - fener.lx));
}

function girdiSifirla() {
  girdi.fare = girdi.bosluk = girdi.dugme = girdi.sol = girdi.sag = false;
  dom.gucluDugme.classList.remove('basili');
}

function sesiDegistir() {
  const acik = Ses.acKapat();
  dom.sesDugme.textContent = acik ? 'Ses açık' : 'Ses kapalı';
  dom.sesDugme.setAttribute('aria-pressed', String(acik));
}

/* ---------- Site ↔ oyun geçişi ---------- */

function arayuzOyunaGec() {
  document.body.classList.add('oyunda');
  dom.site.hidden = true;
  dom.hud.hidden = false;
  dom.panel.hidden = false;
  dom.sagSutun.hidden = false;
  dom.gucluDugme.hidden = !dokunmatik;
  dom.son.hidden = true;
  dom.duraklat.hidden = true;
  dom.islem.hidden = true;
  dom.telsizListe.textContent = '';
  dom.panoListe.textContent = '';
  dom.pkKerteriz.textContent = '';
  for (const ad of ORTEN_PANELLER) dom[ad].classList.remove('ortu');
  dom.bant.classList.remove('gorunur');
  // hata hakkı kadar boş gemi yuvası
  dom.yuvalar.innerHTML = '<i></i>'.repeat(oyun.Z.maxKayip);
  // üst şeritte oyun modu: Kolay ×0,75 · Orta ×1 · Zor ×2
  dom.modRozet.textContent = `${oyun.Z.ad} ${katYazisi(oyun.Z)}`;
  sinifAyarla(dom.modRozet, 'zor', oyun.Z.kat > 1);
  dom.cizelge.querySelectorAll('.cz-olay').forEach((e) => e.classList.remove('gecti'));
  for (const k in onbellek) delete onbellek[k];
  hikayeBaslat();
  girdiSifirla();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function arayuzSiteyeGec() {
  document.body.classList.remove('oyunda');
  dom.hud.hidden = true;
  dom.panel.hidden = true;
  dom.sagSutun.hidden = true;
  dom.gucluDugme.hidden = true;
  dom.son.hidden = true;
  dom.duraklat.hidden = true;
  dom.bant.classList.remove('gorunur');
  dom.site.hidden = false;
}

/* ---------- Her karede güncellenen göstergeler ---------- */

function yaz(id, metin) {
  if (onbellek[id] === metin) return;
  onbellek[id] = metin;
  dom[id].textContent = metin;
}

function sinifAyarla(eleman, sinif, var_) {
  if (eleman.classList.contains(sinif) !== var_) eleman.classList.toggle(sinif, var_);
}

/* ---------- Konsolun parçaları (sayfa açılınca bir kez kurulur) ---------- */

const kadranlar = {};
const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEkle(ebeveyn, ad, ozellik, metin) {
  const e = document.createElementNS(SVG_NS, ad);
  for (const k in ozellik) e.setAttribute(k, ozellik[k]);
  if (metin) e.textContent = metin;
  ebeveyn.append(e);
  return e;
}

function konsolKur() {
  // İbreli kadranlar: yarım daire, kırmızı bölge, değer yayı, çentikler ve ibre
  const yay = 'M10 52A40 40 0 0 1 90 52';
  document.querySelectorAll('.kadran-kutu').forEach((kutu) => {
    const ad = kutu.dataset.kadran;
    const kirmizi = Number(kutu.dataset.kirmizi) || 0;
    const svg = svgEkle(kutu, 'svg', { class: 'kadran', viewBox: '0 0 100 60', 'aria-hidden': 'true' });
    svgEkle(svg, 'path', { class: 'kd-zemin', d: yay, pathLength: 100 });
    if (kirmizi) svgEkle(svg, 'path', { class: 'kd-kirmizi', d: yay, pathLength: 100, 'stroke-dasharray': `${kirmizi} 100` });
    const deger = svgEkle(svg, 'path', { class: 'kd-deger', d: yay, pathLength: 100, 'stroke-dasharray': '100 100' });
    const cizgiler = svgEkle(svg, 'g', { class: 'kd-cizgi' });
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI + (i / 10) * Math.PI, buyuk = i % 5 === 0, r1 = buyuk ? 28 : 31;
      svgEkle(cizgiler, 'line', {
        x1: (50 + Math.cos(a) * r1).toFixed(1), y1: (52 + Math.sin(a) * r1).toFixed(1),
        x2: (50 + Math.cos(a) * 35).toFixed(1), y2: (52 + Math.sin(a) * 35).toFixed(1),
        class: buyuk ? 'buyuk' : '',
      });
    }
    const ibre = svgEkle(svg, 'line', { class: 'kd-ibre', x1: 50, y1: 52, x2: 50, y2: 20 });
    svgEkle(svg, 'circle', { class: 'kd-merkez', cx: 50, cy: 52, r: 4 });
    kadranlar[ad] = { olcer: kutu.parentElement, deger, ibre };
  });

  // Küçük pusula: 10 derecede bir çentik, dört ana yön
  for (let d = 0; d < 360; d += 10) {
    const a = ((d - 90) * Math.PI) / 180, buyuk = d % 90 === 0;
    const r1 = buyuk ? 38 : d % 30 === 0 ? 41 : 43;
    svgEkle(dom.pkCizgiler, 'line', {
      x1: (Math.cos(a) * r1).toFixed(1), y1: (Math.sin(a) * r1).toFixed(1),
      x2: (Math.cos(a) * 46).toFixed(1), y2: (Math.sin(a) * 46).toFixed(1),
      class: buyuk ? 'buyuk' : '',
    });
  }
  for (const [d, harf] of [[0, 'K'], [90, 'D'], [180, 'G'], [270, 'B']]) {
    const a = ((d - 90) * Math.PI) / 180;
    svgEkle(dom.pkCizgiler, 'text', {
      x: (Math.cos(a) * 29).toFixed(1), y: (Math.sin(a) * 29).toFixed(1),
      'text-anchor': 'middle', 'dominant-baseline': 'central', class: d === 0 ? 'kuzey' : '',
    }, harf);
  }

  // Bofor ölçeği: 12 bölme
  dom.bofor.innerHTML = '<i></i>'.repeat(12);

  // Gecenin çizelgesi: saat çizgileri ve olay işaretleri
  for (let s = 1; s < AYAR.geceSaati; s++) {
    const cizgi = document.createElement('span');
    cizgi.className = 'cz-saat';
    cizgi.style.left = (s / AYAR.geceSaati) * 100 + '%';
    dom.cizelge.append(cizgi);
  }
  for (const olay of OLAYLAR) {
    const nokta = document.createElement('span');
    nokta.className = 'cz-olay';
    nokta.style.left = (olay.saat / AYAR.geceSaati) * 100 + '%';
    dom.cizelge.append(nokta);
  }
}

function kadran(ad, deger, uyari) {
  const k = kadranlar[ad];
  const v = Math.round(sinirla(deger, 0, 100));
  if (onbellek['kd' + ad] !== v) {
    onbellek['kd' + ad] = v;
    k.deger.setAttribute('stroke-dasharray', `${v} 100`);
    k.ibre.style.transform = `rotate(${-90 + 1.8 * v}deg)`;
    k.olcer.setAttribute('aria-valuenow', v);
    dom[ad + 'Deger'].textContent = v;
  }
  sinifAyarla(k.olcer, 'az', uyari);
}

/* ---------- Her karede güncellenen göstergeler ---------- */

function arayuzGuncelle(dt) {
  const o = oyun, f = fener, s = o.istatistik;

  // saat ve gecenin çizelgesi
  yaz('saat', saatYazisi(o.t));
  const kalan = Math.max(0, Math.ceil((1 - o.p) * AYAR.geceSaati * 60));
  yaz('safakYazi', kalan >= 60 ? `şafağa ${Math.floor(kalan / 60)} sa ${String(kalan % 60).padStart(2, '0')} dk` : `şafağa ${kalan} dk`);
  const doluluk = Math.round(o.p * 1000) / 10;
  if (onbellek.cz !== doluluk) { onbellek.cz = doluluk; dom.cizelgeDolum.style.width = doluluk + '%'; }
  if (onbellek.olayNo !== o.olayNo) {
    onbellek.olayNo = o.olayNo;
    dom.cizelge.querySelectorAll('.cz-olay').forEach((e, i) => e.classList.toggle('gecti', i < o.olayNo));
  }

  // kurtarılan ve batan
  yaz('kurtarilan', String(s.kurtarilanCan));
  yaz('kurtarilanGemi', `${s.kurtarilanGemi} gemi limanda`);
  yaz('batan', `${s.batanGemi} / ${o.Z.maxKayip}`);
  if (onbellek.yuva !== s.batanGemi) {
    onbellek.yuva = s.batanGemi;
    [...dom.yuvalar.children].forEach((e, i) => e.classList.toggle('batik', i < s.batanGemi));
    dom.yuvalar.setAttribute('aria-label', `${s.batanGemi} / ${o.Z.maxKayip} gemi battı`);
  }
  sinifAyarla(dom.batanKutu, 'tehlike', s.batanGemi >= o.Z.maxKayip - 1);

  // rüzgâr gülü ve bofor
  const okAci = Math.round((o.ruzgarAci * 180) / Math.PI);
  if (onbellek.ok !== okAci) { onbellek.ok = okAci; dom.ruzgarOk.setAttribute('transform', `rotate(${okAci})`); }
  yaz('ruzgarYazi', o.ruzgarAdi);
  yaz('boforYazi', `${o.ruzgar} bofor`);
  if (onbellek.bofor !== o.ruzgar) {
    onbellek.bofor = o.ruzgar;
    [...dom.bofor.children].forEach((e, i) => {
      e.className = i >= o.ruzgar ? '' : i >= 7 ? 'sert' : i >= 5 ? 'orta' : 'dolu';
    });
  }
  yaz('gorus', `${sayiYaz(o.gorus, 1)} mil`);
  const hava = [sisAdi(o.sis)];
  if (o.sisBankasi) hava.push('sis bankası');
  if (o.elektrikYok) hava.push('elektrik yok');
  yaz('sisYazi', hava.join(' · '));

  // konsol: yön, pusula, ışığın durumu, menzil
  const derece = aciDerece(f.aci);
  yaz('yonYazi', `${dereceYaz(derece)} ${YON_KISA[Math.round(derece / 45) % 8]}`);
  if (onbellek.pk !== derece) { onbellek.pk = derece; dom.pkHuzme.setAttribute('transform', `rotate(${derece})`); }
  if (onbellek.kama !== f.guclu) {
    onbellek.kama = f.guclu;
    const a = isikYariAci() * 1.4;   // küçük pusulada biraz abartılı çizilir, seçilsin
    const x = (Math.sin(a) * 41).toFixed(1), y = (-Math.cos(a) * 41).toFixed(1);
    dom.pkKama.setAttribute('d', `M0 0L${-x} ${y}A41 41 0 0 1 ${x} ${y}Z`);
  }
  let isik = ['normal', 'Normal ışık'];
  if (f.islem && f.islem.tur === 'sil') isik = ['sonuk', 'Işık sönük'];
  else if (f.islem) isik = ['kisik', 'Işık kısık'];
  else if (f.gaz <= 0) isik = ['sonuk', 'Gaz bitti'];
  else if (f.guclu) isik = ['guclu', 'Güçlü ışık'];
  else if (f.mercek < 45) isik = ['kisik', 'Mercek tuzlu'];
  if (onbellek.isik !== isik[0]) { onbellek.isik = isik[0]; dom.isikDurum.className = 'isik-durum ' + isik[0]; }
  yaz('isikDurumYazi', isik[1]);
  yaz('menzilYazi', `${sayiYaz(isikMenzili() / (25 * u), 1)} mil`);

  // süren iş
  if (dom.islem.hidden === !!f.islem) dom.islem.hidden = !f.islem;
  if (f.islem) {
    yaz('islemYazi', f.islem.tur === 'doldur' ? 'Teneke boşaltılıyor' : 'Mercek siliniyor');
    dom.islemDolum.style.width = (100 * (1 - f.islem.kalan / f.islem.sure)).toFixed(1) + '%';
  }

  // dört kadran
  kadran('gaz', f.gaz, f.gaz < 20);
  kadran('mercek', f.mercek, f.mercek < 45);
  kadran('kol', f.kol, f.kol < 25);
  kadran('duduk', f.duduk, false);
  sinifAyarla(dom.dudukOlcer, 'hazir', f.duduk >= 100);
  tenekeleriCiz(f);
  yaz('mercekDurum', f.mercek > 75 ? 'temiz' : f.mercek > 45 ? 'tuzlanıyor' : 'tuzlu');
  sinifAyarla(dom.mercekDurum, 'tehlike', f.mercek <= 45);
  yaz('kolDurum', f.kol > 60 ? 'dinç' : f.kol > 25 ? 'yorgun' : 'bitkin');
  sinifAyarla(dom.kolDurum, 'tehlike', f.kol <= 25);
  yaz('dudukDurum', f.duduk >= 100 ? 'hazır' : `${Math.ceil((100 - f.duduk) / AYAR.dudukDolum)} sn`);

  const dugmeAnahtar = `${!!f.islem}|${f.teneke > 0}|${f.duduk >= 100}`;
  if (onbellek.dugmeler !== dugmeAnahtar) {
    onbellek.dugmeler = dugmeAnahtar;
    dom.doldurDugme.disabled = !!f.islem || f.teneke <= 0;
    dom.silDugme.disabled = !!f.islem;
    dom.dudukDugme.disabled = f.duduk < 100;
  }

  // telsiz lambası yeni mesajda yanar
  o.ledT = Math.max(0, (o.ledT || 0) - dt);
  sinifAyarla(dom.telsizLed, 'acik', o.ledT > 0 && o.ledT % 0.3 < 0.2);

  // pano ve pusuladaki kerterizler saniyede dört kez yenilenir
  o.panoT = (o.panoT || 0) - dt;
  if (o.panoT <= 0) {
    o.panoT = 0.25;
    panoGuncelle();
    kerterizCiz();
    telsiziYaslandir();
    panelleriSaydamla();
  }

  hikayeGuncelle(dt);
  bantGuncelle(dt);
}

/* ---------- Gecenin hikâyesi: sağ üstte, sesli kitap gibi cümle cümle ---------- */

let hikayeZamanlayici = null;

function hikayeBaslat() {
  const o = oyun;
  clearTimeout(hikayeZamanlayici);
  o.hikayeSatirlari = [...HIKAYE.satirlar, HIKAYE.son[o.mod]];
  o.hikayeT = 0;
  o.hikayeNo = -1;
  dom.hikayeBolum.textContent = HIKAYE.bolum;
  dom.hikayeKarti.classList.remove('bitti');
  dom.hikayeKarti.hidden = false;
  hikayeGuncelle(0);
}

function hikayeGuncelle(dt) {
  const o = oyun;
  if (!(o.hikayeT >= 0)) return;            // hikâye bitti ya da geçildi
  o.hikayeT += dt;
  const satirlar = o.hikayeSatirlari;
  const toplam = satirlar.length * HIKAYE.satirSuresi;
  if (o.hikayeT >= toplam + 0.6) { hikayeyiKapat(); return; }

  const no = Math.min(satirlar.length - 1, Math.floor(o.hikayeT / HIKAYE.satirSuresi));
  if (no !== o.hikayeNo) {
    o.hikayeNo = no;
    const p = dom.hikayeMetin;
    p.textContent = satirlar[no];
    p.classList.remove('yeni');
    void p.offsetWidth;                       // animasyon her cümlede baştan oynasın
    p.classList.add('yeni');
    yaz('hikayeSayac', `${no + 1} / ${satirlar.length}`);
  }
  dom.hikayeDolum.style.width = (Math.min(1, o.hikayeT / toplam) * 100).toFixed(1) + '%';
  yaz('hikayeSure', `${hikayeSuresi(o.hikayeT)} / ${hikayeSuresi(toplam)}`);
}

// 12.4 → "0:12"
function hikayeSuresi(t) {
  const sn = Math.floor(t);
  return Math.floor(sn / 60) + ':' + String(sn % 60).padStart(2, '0');
}

// Kart solarak kapanır; altındaki telsiz ve pano yukarı kayar
function hikayeyiKapat() {
  oyun.hikayeT = -1;
  dom.hikayeKarti.classList.add('bitti');
  clearTimeout(hikayeZamanlayici);
  hikayeZamanlayici = setTimeout(() => { dom.hikayeKarti.hidden = true; }, azHareket ? 0 : 400);
}

// Depodaki tenekeler küçük bidonlarla; limandan gelen yarım teneke yarı dolu çizilir
function tenekeleriCiz(f) {
  const kesir = Math.round(f.tenekeKesir * 10) / 10;
  const anahtar = f.teneke + '|' + kesir;
  if (onbellek.teneke === anahtar) return;
  onbellek.teneke = anahtar;
  const kap = dom.tenekeler;
  kap.textContent = '';
  sinifAyarla(kap, 'tehlike', f.teneke === 0);
  if (f.teneke === 0 && kesir === 0) { kap.textContent = 'depo boş'; return; }
  for (let i = 0; i < Math.min(f.teneke, 6); i++) {
    const t = document.createElement('i');
    t.className = 'teneke';
    kap.append(t);
  }
  if (f.teneke > 6) {
    const fazla = document.createElement('span');
    fazla.className = 'fazla';
    fazla.textContent = '+' + (f.teneke - 6);
    kap.append(fazla);
  }
  if (kesir > 0) {
    const t = document.createElement('i');
    t.className = 'teneke kesir';
    t.style.setProperty('--dolu', Math.round(kesir * 100) + '%');
    kap.append(t);
  }
  kap.title = `Depoda ${f.teneke} teneke`;
}

function kerterizCiz() {
  const g = dom.pkKerteriz;
  g.textContent = '';
  for (const k of oyun.kerterizler) {
    const a = ((k.derece - 90) * Math.PI) / 180;
    svgEkle(g, 'line', {
      x1: (Math.cos(a) * 30).toFixed(1), y1: (Math.sin(a) * 30).toFixed(1),
      x2: (Math.cos(a) * 46).toFixed(1), y2: (Math.sin(a) * 46).toFixed(1),
      class: k.kotu ? 'kotu' : '', opacity: (1 - k.t / 10).toFixed(2),
    });
  }
}

/* ---------- Seyir panosu: telsizden ya da ışıktan bilinen gemiler ---------- */

// sıra: önce tehlikedekiler, sonra bilgi gelenler, sistekiler, yoldakiler; limana giren ve batan en sonda
const PANO_SIRA = { kotu: 0, bilgi: 1, sis: 2, yolda: 3, bitti: 4 };
let panoKapali = false;   // oyuncu "gizle" derse pano yalnızca başlığını gösterir

function panoyuAcKapat() {
  panoKapali = !panoKapali;
  sinifAyarla(dom.pano, 'kapali', panoKapali);
  dom.panoDugme.textContent = panoKapali ? 'göster' : 'gizle';
  dom.panoDugme.setAttribute('aria-expanded', String(!panoKapali));
  dom.panoDugme.blur();
}

function panoGuncelle() {
  const o = oyun, satirlar = [];
  for (const g of o.gemiler) {
    // ışık değmeye başlayan gemi de panoya düşer: bekçi onu artık görüyor
    const seciliyor = g.durum === 'kayip' && g.gorme > 0.05;
    if (g.kendi || !(g.bilinen || seciliyor)) continue;
    let yazi, sinif, sira, yon;
    if (g.durum === 'batti') { yazi = 'battı'; sinif = 'kotu'; sira = 'bitti'; }
    else if (g.durum === 'kurtuldu') { yazi = 'limanda'; sinif = 'iyi'; sira = 'bitti'; }
    else if (g.durum === 'yonlu') { yazi = g.sasirdi ? 'ağzı görmüyor' : 'limana dönüyor'; sinif = g.sasirdi ? 'kotu yanip' : 'yolda'; }
    else if (g.tehlike) { yazi = 'kayaya yakın'; sinif = 'kotu yanip'; }
    else if (seciliyor) { yazi = `görüyor %${Math.round(g.gorme * 100)}`; sinif = 'bilgi'; }
    else if (g.cevap > 0 || g.yavas > 0) { yazi = 'düdüğü duydu'; sinif = 'bilgi'; }
    else { yazi = 'siste kayıp'; sinif = 'sis'; }
    // sisteki geminin yeri ancak son telsizinden ya da kornasından bilinir
    if (g.durum === 'yonlu' || seciliyor || g.tehlike) yon = yonBilgisi(g.x, g.y);
    else yon = g.sonYon;
    satirlar.push({ ad: g.isim, kisi: g.ekip, yazi, sinif, sira: sira || sinif.split(' ')[0], yon, boy: g.T.boy, renk: g.T.govde });
  }
  for (const sl of o.saller) {
    if (sl.durum === 'kayboldu') continue;
    const goruldu = sl.durum === 'goruldu';
    satirlar.push({
      ad: `${sl.gemi} salı`, kisi: sl.kisi, sal: true, yon: yonBilgisi(sl.x, sl.y),
      yazi: goruldu ? 'bot yolda' : `sal · ${Math.ceil(sl.omur)} sn`,
      sinif: goruldu ? 'yolda' : 'kotu yanip', sira: goruldu ? 'yolda' : 'kotu',
    });
  }
  satirlar.sort((a, b) => PANO_SIRA[a.sira] - PANO_SIRA[b.sira]);

  const denizde = satirlar.filter((r) => r.sira !== 'bitti').length;
  yaz('panoSayi', denizde ? `denizde ${denizde} bilinen` : 'denizde bilinen yok');
  if (panoKapali) return;

  const ol = dom.panoListe;
  ol.textContent = '';
  // pano kısa kalır: en önemli dört (alçak ekranda üç) kayıt
  const gosterilen = satirlar.slice(0, innerHeight < 800 ? 3 : 4);
  for (const r of gosterilen) {
    const li = document.createElement('li');
    li.className = r.sinif;
    const ikon = document.createElement('span');
    ikon.className = r.sal ? 'gi sal' : 'gi';
    if (!r.sal) { ikon.style.width = Math.round(r.boy * 1.3) + 'px'; ikon.style.background = r.renk; }
    const ad = document.createElement('span');
    ad.className = 'p-ad';
    ad.textContent = r.ad;
    const kisi = document.createElement('span');
    kisi.className = 'p-kisi';
    kisi.textContent = r.kisi;
    ad.append(kisi);
    const durumYazi = document.createElement('span');
    durumYazi.className = 'p-durum';
    durumYazi.textContent = r.yazi;
    const yon = document.createElement('span');
    yon.className = 'p-yon';
    yon.textContent = r.yon ? `${dereceYaz(r.yon.derece)} ${r.yon.mil}` : '';
    li.title = `${r.ad}: ${r.kisi} kişi, ${r.yazi}` + (r.yon ? `, fenerden ${dereceYaz(r.yon.derece)} yönünde ${r.yon.mil} mil` : '');
    li.append(ikon, ad, durumYazi, yon);
    ol.append(li);
  }
  if (satirlar.length > gosterilen.length) {
    const li = document.createElement('li');
    li.className = 'fazla';
    li.textContent = `+${satirlar.length - gosterilen.length} kayıt daha`;
    ol.append(li);
  }
}

/* ---------- Telsiz mesajları eskir: ilk mesaj 30, ikincisi 15 saniye görünür ---------- */

function telsiziYaslandir() {
  const o = oyun;
  [...dom.telsizListe.children].forEach((li, i) => {
    sinifAyarla(li, 'eski', o.t - Number(li.dataset.t) > (i === 0 ? 30 : 15));
  });
}

/* ---------- Altında gemi ya da sal kalan panel saydamlaşır ---------- */

const ORTEN_PANELLER = ['panel', 'hikayeKarti', 'telsizKaydi', 'pano'];

function panelleriSaydamla() {
  const o = oyun, pay = 1.5 * u, noktalar = [];
  for (const g of o.gemiler) {
    if (!g.kendi && (g.durum === 'kayip' || g.durum === 'yonlu') && g.y > -pay) noktalar.push(g);
  }
  for (const s of o.saller) if (s.durum !== 'kayboldu') noktalar.push(s);
  for (const ad of ORTEN_PANELLER) {
    const e = dom[ad];
    const r = e.getBoundingClientRect();
    const ortu = r.width > 0 && noktalar.some((n) =>
      n.x > r.left - pay && n.x < r.right + pay && n.y > r.top - pay && n.y < r.bottom + pay);
    sinifAyarla(e, 'ortu', ortu);
  }
}

/* ---------- Olay bandı (olaylar ve ipuçları sırayla gösterilir) ---------- */

function olayBandi(baslik, metin, tur = 'bilgi') {
  const o = oyun;
  if (!o || durum !== 'oyun') return;
  if (o.bantSimdiki === baslik || o.bant.some((b) => b.baslik === baslik)) return;
  o.bant.push({ baslik, metin, tur });
}

function bantGuncelle(dt) {
  const o = oyun;
  if (o.bantSure > 0) {
    o.bantSure -= dt;
    if (o.bantSure <= 0) { dom.bant.classList.remove('gorunur'); o.bantAra = 0.5; o.bantSimdiki = null; }
    return;
  }
  if (o.bantAra > 0) { o.bantAra -= dt; return; }
  const b = o.bant.shift();
  if (!b) return;
  dom.bantBaslik.textContent = b.baslik;
  dom.bantMetin.textContent = b.metin;
  dom.bant.className = 'bant gorunur ' + b.tur;
  o.bantSimdiki = b.baslik;
  o.bantSure = b.tur === 'ipucu' ? 7 : 5.5;
}

/* ---------- Telsiz ---------- */

// ayar: { kotu, onemli, sessiz, yon }
function telsiz(kim, metin, ayar = {}) {
  const o = oyun;
  if (!o || durum !== 'oyun') return;
  const kayit = { t: o.t, saat: saatYazisi(o.t), kim, metin, kotu: !!ayar.kotu, onemli: !!ayar.onemli, yon: ayar.yon || null };
  o.telsizKaydi.unshift(kayit);
  if (o.telsizKaydi.length > 30) o.telsizKaydi.pop();
  if (kayit.yon) o.kerterizler.push({ derece: kayit.yon.derece, t: 0, kotu: kayit.kotu });
  if (!ayar.sessiz) Ses.cizirti();
  o.ledT = 1.2;   // konsoldaki telsiz lambası bir süre yanıp söner
  telsizCiz();
}

function telsizCiz() {
  const ol = dom.telsizListe;
  ol.textContent = '';
  oyun.telsizKaydi.slice(0, 3).forEach((k, i) => {
    const li = document.createElement('li');
    if (i === 0) li.className = 'yeni';
    li.dataset.t = k.t;
    if (k.kotu) li.classList.add('kotu');
    if (k.onemli) li.classList.add('onemli');
    const ust = document.createElement('p');
    ust.className = 't-ust';
    const saat = document.createElement('span');
    saat.textContent = k.saat;
    const kim = document.createElement('b');
    kim.textContent = k.kim;
    ust.append(saat, ' ', kim);
    if (k.yon) {
      const yon = document.createElement('span');
      yon.className = 't-yon';
      yon.textContent = `${dereceYaz(k.yon.derece)} · ${k.yon.mil} mil`;
      ust.append(' ', yon);
    }
    const metin = document.createElement('p');
    metin.className = 't-metin';
    metin.textContent = k.metin;
    li.append(ust, metin);
    ol.append(li);
  });
}

/* ---------- Fener defteri ---------- */

function defterEkle(metin, kotu = false, olay = false) {
  if (!oyun || durum !== 'oyun') return;
  oyun.defter.push({ saat: saatYazisi(oyun.t), metin, kotu, olay });
}

/* ---------- En iyi skorlar (tarayıcının hafızasında) ---------- */

function enIyiOku(mod) {
  try { return JSON.parse(localStorage.getItem('sonFener.enIyi.' + mod)); } catch (e) { return null; }
}

function enIyiKaydet(mod, kayit) {
  const eski = enIyiOku(mod);
  if (eski && eski.can >= kayit.can) return false;
  try { localStorage.setItem('sonFener.enIyi.' + mod, JSON.stringify(kayit)); } catch (e) { /* gizli sekme */ }
  return true;
}

/* ---------- Bitiş ekranı ---------- */

function sonEkraniGoster(sabah) {
  const o = oyun, s = o.istatistik;
  const toplam = s.kurtarilanCan + s.kaybedilenCan;
  const oran = toplam ? s.kurtarilanCan / toplam : 1;
  // Nöbeti yarıda bırakan "Fener Çırağı"ndan yükseğe çıkamaz
  const rutbe = RUTBELER.find((r) => (sabah ? oran : Math.min(oran, 0.5)) >= r.oran);

  const mod = `${o.Z.ad} ${katYazisi(o.Z)}`;
  dom.sonUst.textContent = sabah ? `05:00 · Şafak söktü · ${mod}` : `${saatYazisi(o.t)} · Nöbet yarıda kaldı · ${mod}`;
  dom.sonBaslik.textContent = sabah ? 'Sabah oldu.' : 'Fener karanlıkta kaldı.';
  dom.sonRutbe.textContent = rutbe.ad;
  dom.sonRutbeMetin.textContent = rutbe.metin;
  dom.sonOzet.textContent = sabah
    ? `${o.Z.gece} (${o.Z.ad.toLocaleLowerCase('tr')} mod) bitti. Işığın ${s.kurtarilanGemi} gemiyi limana getirdi; ${s.kurtarilanCan} kişi sabahı karada karşıladı. Kurtarma oranı %${Math.round(oran * 100)}.`
    : `${o.Z.maxKayip} gemi kayalara vurdu ve liman reisi nöbeti devraldı. O ana kadar ${s.kurtarilanCan} kişiyi karaya ulaştırdın.`;

  const rekor = enIyiKaydet(o.mod, { can: s.kurtarilanCan, rutbe: rutbe.ad, sabah });
  const satirlar = [
    ['Kurtarılan insan', s.kurtarilanCan, 'iyi'],
    ['Kaybedilen insan', s.kaybedilenCan, s.kaybedilenCan ? 'kotu' : ''],
    ['Limana giren gemi', s.kurtarilanGemi, ''],
    ['Batan gemi', `${s.batanGemi} / ${o.Z.maxKayip}`, s.batanGemi ? 'kotu' : ''],
    ['Saldan kurtarılan', s.salKurtarma ? `${s.salKurtarma} sal` : '–', ''],
    ['Boşaltılan teneke', s.teneke, ''],
    ['Sis düdüğü', `${s.duduk} kez`, ''],
    ['Mercek silme', `${s.temizlik} kez`, ''],
  ];
  dom.sonIstatistik.textContent = '';
  for (const [ad, deger, sinif] of satirlar) {
    const kutu = document.createElement('div');
    if (sinif) kutu.className = sinif;
    const dt = document.createElement('dt');
    dt.textContent = ad;
    const dd = document.createElement('dd');
    dd.textContent = deger;
    kutu.append(dt, dd);
    dom.sonIstatistik.append(kutu);
  }
  if (rekor && s.kurtarilanCan > 0) {
    const kutu = document.createElement('div');
    kutu.className = 'rekor';
    kutu.innerHTML = '<dt>Rekor</dt><dd>Bu gecenin en iyisi</dd>';
    dom.sonIstatistik.append(kutu);
  }

  dom.defterListe.textContent = '';
  const kayitlar = o.defter.length ? o.defter : [{ saat: saatYazisi(o.t), metin: 'Bu gece deftere bir şey yazılmadı.' }];
  for (const k of kayitlar) {
    const li = document.createElement('li');
    if (k.kotu) li.className = 'batti';
    if (k.olay) li.className = 'olay';
    const zaman = document.createElement('time');
    zaman.textContent = k.saat;
    const metin = document.createElement('span');
    metin.textContent = k.metin;
    li.append(zaman, metin);
    dom.defterListe.append(li);
  }

  dom.bant.classList.remove('gorunur');
  dom.panel.hidden = true;
  dom.sagSutun.hidden = true;
  dom.gucluDugme.hidden = true;
  dom.son.hidden = false;
  dom.son.scrollTop = 0;
  dom.tekrarDugme.focus({ preventScroll: true });
}
