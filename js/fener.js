/* =============================================================
   SON FENER · fener.js
   Fenerin dört sistemi:
     - Işık ve mercek: huzmenin yönü, menzili; mercek tuz tutar
     - Kandil ve gaz: ışık gaz yakar, depodan teneke boşaltılır
     - El çarkı: döndürdükçe kollar yorulur, fener yavaşlar
     - Sis düdüğü: basınç dolunca çalınır, gemiler cevap verir
   ============================================================= */

const fener = {
  lx: 0, ly: 0,                  // lambanın ekrandaki yeri
  aci: -Math.PI / 2,             // huzmenin şu anki yönü (yukarı = kuzey)
  hedef: -Math.PI / 2,           // farenin gösterdiği yön
  guclu: false,
  gaz: 100,                      // kandildeki gaz (0..100)
  teneke: 4,                     // depodaki dolu teneke sayısı
  tenekeKesir: 0,                // limana giren gemilerin bıraktığı yarım tenekeler
  mercek: 100,                   // merceğin temizliği (0..100)
  kol: 100,                      // bekçinin kol gücü (0..100)
  duduk: 100,                    // düdüğün hava basıncı (0..100)
  islem: null,                   // { tur: 'doldur' | 'sil', kalan, sure }
};

const girdi = { fare: false, bosluk: false, dugme: false, sol: false, sag: false };

function fenerSifirla(Z) {
  Object.assign(fener, {
    aci: -Math.PI / 2, hedef: -Math.PI / 2, guclu: false,
    gaz: 100, teneke: Z.teneke, tenekeKesir: 0,
    mercek: 100, kol: 100, duduk: 100, islem: null,
  });
}

function fenerGuncelle(dt) {
  const f = fener, o = oyun;

  // Süren bir iş varsa (teneke boşaltmak ya da mercek silmek) bitir
  if (f.islem) {
    f.islem.kalan -= dt;
    if (f.islem.kalan <= 0) {
      if (f.islem.tur === 'doldur') {
        f.gaz = Math.min(100, f.gaz + AYAR.doldurmaMiktar);
        yaziEkle(f.lx, f.ly - 5 * u, 'Kandil doldu', RENK.fener);
      } else {
        f.mercek = 100;
        yaziEkle(f.lx, f.ly - 5 * u, 'Mercek tertemiz', RENK.kopuk);
      }
      f.islem = null;
    }
  }
  const siliyor = !!f.islem && f.islem.tur === 'sil';

  f.guclu = (girdi.fare || girdi.bosluk || girdi.dugme) && f.gaz > 0 && !f.islem;

  // Gaz: güçlü ışık dört kat hızlı yakar; zor modda kandil iki kat yakar (kat)
  if (!siliyor) f.gaz = Math.max(0, f.gaz - (f.guclu ? AYAR.gazGuclu : AYAR.gazNormal) * o.Z.kat * dt);

  // Fırtınada deniz serpintisi merceği tuzlar; zor modda iki kat hızlı
  f.mercek = Math.max(0, f.mercek - o.Z.kat * (0.1 + 0.75 * o.firtina) * dt);

  // Düdüğün hava basıncı yavaşça dolar
  f.duduk = Math.min(100, f.duduk + AYAR.dudukDolum * dt);

  // El çarkı: ne kadar dönersen o kadar yorulursun; durunca dinlenirsin
  const once = f.aci;
  if (!siliyor) feneriDondur(dt);
  const donus = Math.abs(aciFarki(f.aci, once));
  const acisalHiz = donus / Math.max(dt, 0.001);
  const harcanan = donus * AYAR.kolMaliyet * (1 + 0.5 * o.firtina);
  const dinlenme = (acisalHiz < 0.15 ? AYAR.kolDinlenme : AYAR.kolDinlenme * 0.2) * dt;
  f.kol = sinirla(f.kol - harcanan + dinlenme, 0, 100);
}

function feneriDondur(dt) {
  const f = fener;
  let hiz = (AYAR.donmeHizi * Math.PI) / 180;
  if (durum === 'oyun') {
    hiz *= 0.3 + 0.7 * (f.kol / 100);           // yorgun kollar feneri yavaş çevirir
    if (f.guclu) hiz *= AYAR.gucluDonmeCarpan;
  }
  if (girdi.sol) f.hedef = f.aci - 0.4;
  if (girdi.sag) f.hedef = f.aci + 0.4;
  f.hedef = huzmeSinirla(f.hedef);
  f.aci += sinirla(aciFarki(f.hedef, f.aci), -hiz * dt, hiz * dt);   // fener bir anda dönemez
}

function isikMenzili() {
  const R0 = 0.6 * Math.hypot(width, height);
  const sis = oyun.sis;
  let r = fener.guclu ? R0 * 1.5 * (1 - 0.25 * sis) : R0 * (1 - 0.45 * sis);
  if (durum !== 'oyun') return r;
  const f = fener;
  if (f.islem && f.islem.tur === 'sil') return 0;   // bekçi dışarıda, ışık sönük
  r *= 0.5 + 0.5 * (f.mercek / 100);              // tuzlu mercek ışığı boğar
  if (f.islem && f.islem.tur === 'doldur') r *= 0.45;
  if (f.gaz <= 0) r *= 0.2;
  return r;
}

function isikYariAci() {
  return ((fener.guclu ? AYAR.gucluAci : AYAR.normalAci) * Math.PI) / 180;
}

// (x, y) ışığın içinde mi? pay: nesnenin yarı boyu kadar tolerans.
// Sis bankasının içini yalnızca güçlü ışık deler (bankaBak = false ise bu kural atlanır).
function isikta(x, y, pay, bankaBak = true) {
  const R = isikMenzili();
  if (R <= 0) return false;
  const dx = x - fener.lx, dy = y - fener.ly;
  const d = Math.hypot(dx, dy);
  if (d > R * 0.92) return false;
  const fark = Math.abs(aciFarki(Math.atan2(dy, dx), fener.aci));
  if (fark >= isikYariAci() + Math.atan2(pay, Math.max(d, 1))) return false;
  if (bankaBak && !fener.guclu && sisBankasiIcinde(x, y)) return false;
  return true;
}

/* ---------- Bekçinin işleri ---------- */

function gazDoldur() {
  const f = fener;
  if (durum !== 'oyun' || f.islem) return;
  if (f.teneke <= 0) {
    olayBandi('Depo boş', 'Teneke kalmadı. Büyük gemiler limana girince fenere teneke bırakır.', 'uyari');
    return;
  }
  if (f.gaz > 90) { yaziEkle(f.lx, f.ly - 5 * u, 'Kandil zaten dolu', RENK.kopuk); return; }
  f.teneke--;
  f.islem = { tur: 'doldur', kalan: AYAR.doldurmaSuresi, sure: AYAR.doldurmaSuresi };
  oyun.istatistik.teneke++;
  Ses.doldur();
}

function mercegiSil() {
  const f = fener;
  if (durum !== 'oyun' || f.islem) return;
  if (f.mercek > 92) { yaziEkle(f.lx, f.ly - 5 * u, 'Mercek zaten temiz', RENK.kopuk); return; }
  f.islem = { tur: 'sil', kalan: AYAR.silmeSuresi, sure: AYAR.silmeSuresi };
  oyun.istatistik.temizlik++;
  Ses.sil();
}

function sisDuduguCal() {
  const f = fener, o = oyun;
  if (durum !== 'oyun') return;
  if (f.duduk < 100) { yaziEkle(f.lx, f.ly - 5 * u, 'Basınç dolmadı', RENK.kopuk); return; }
  f.duduk = 0;
  o.cevapSayac = 0;
  o.istatistik.duduk++;
  Ses.duduk();
  o.halkalar.push({ t: 0 });

  // Düdüğü duyan gemiler fenerini yakar ve makinelerini yavaşlatır.
  // Ses yol alır: uzaktaki gemi daha geç cevap verir.
  const menzil = AYAR.dudukMenzil * Math.hypot(width, height);
  for (const g of o.gemiler) {
    if (g.durum !== 'kayip') continue;
    const d = Math.hypot(g.x - f.lx, g.y - f.ly);
    if (d > menzil) continue;
    g.cevapGecikme = 0.5 + (d / menzil) * 1.6;
    g.yavas = 7;
  }
  // Saldakiler işaret fişeği yakar
  for (const s of o.saller) {
    if (s.durum === 'suruklen' && Math.hypot(s.x - f.lx, s.y - f.ly) < menzil) s.fisekGecikme = 1;
  }
}
