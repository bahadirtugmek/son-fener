/* =============================================================
   SON FENER · dunya.js
   Haritayı kurar: kıyı çizgisi, fener, liman, kayalar, köy.
   Ekran boyutu değişince yeniden kurulur. Kara, köy ve fener
   kulesi "statik" katmana bir kez çizilir (her karede değil).
   ============================================================= */

const D = {};               // dünya: kıyı, fener, liman, kayalar, evler
let u = 10;                 // ölçü birimi: ekran büyüdükçe büyür, her şey bununla ölçülür
let statik = null;          // kara, köy ve fener kulesi katmanı
let karanlik = null;        // gece + sis katmanı (performans için yarım çözünürlük)
let karanlikCtx = null;
const KARANLIK_OLCEK = 0.5;
const ortam = { t: 0, dalgalar: [], sis: [], yagmur: [] };

// Kıyı çizgisi: verilen x için kıyının y'si. Fenerin durduğu yerde denize doğru bir burun var.
function kiyiY(x) {
  const W = width, H = height;
  // Dikey, dar ya da alçak ekranda (telefon düzeni) kıyı yukarıda: alttaki kontroller karanın üstüne düşsün
  const oran = H > W || H < 520 || W <= 720 ? 0.72 : 0.86;
  let y = H * oran
    + Math.sin(x * 0.011 + 1.3) * H * 0.012
    + Math.sin(x * 0.031 + 0.4) * H * 0.006;
  const b = (x - D.fx) / Math.max(W * 0.07, 9 * u);
  y -= H * 0.065 * Math.exp(-b * b);
  return y;
}

function dunyaKur() {
  const W = width, H = height;
  u = sinirla(Math.sqrt(W * H) / 110, 5, 13);
  const dikey = H > W;

  // fener (kule tabanı ve lambanın yeri)
  D.fx = W * (dikey ? 0.42 : 0.4);
  D.fy = kiyiY(D.fx) + 2.6 * u;
  fener.lx = D.fx;
  fener.ly = D.fy - 8.8 * u;

  // liman: iki mendireğin arasındaki ağız
  D.lx = W * (dikey ? 0.8 : 0.82);
  D.ky = kiyiY(D.lx);
  D.ly = D.ky - 1.6 * u;
  D.havuzX = D.lx;
  D.havuzY = D.ky + 2.2 * u;

  // Kayalar: sabit tohumlu rastgele sayı, böylece harita her açılışta aynı olur
  const rnd = tohumluRastgele(7);
  D.kayalar = [];
  const kayaSayisi = Math.round(sinirla((W * H) / 75000, 7, 15));
  for (let deneme = 0; deneme < 800 && D.kayalar.length < kayaSayisi; deneme++) {
    const x = W * (0.04 + rnd() * 0.92);
    const ust = H * 0.38, alt = kiyiY(x) - 7 * u;
    if (alt <= ust) continue;
    const y = ust + rnd() * (alt - ust);
    const r = (1.8 + rnd() * 2.4) * u;
    if (Math.abs(x - D.lx) < 10 * u) continue;                         // limana giden yol açık kalsın
    if (Math.hypot(x - fener.lx, y - fener.ly) < 14 * u) continue;     // fenerin dibi açık kalsın
    if (D.kayalar.some((k) => Math.hypot(x - k.x, y - k.y) < k.r + r + 5 * u)) continue;
    D.kayalar.push({ x, y, r, sekil: kayaSekli(r, rnd), faz: rnd() * 6 });
  }

  // Köy evleri (kıyının arkasında)
  D.evler = [];
  const evSayisi = Math.round(W / (8 * u));
  for (let deneme = 0; deneme < 500 && D.evler.length < evSayisi; deneme++) {
    const x = rnd() * W;
    const ust = kiyiY(x) + 5.5 * u, alt = H - 1.2 * u;
    if (alt - ust < 2 * u) continue;
    const y = ust + rnd() * (alt - ust);
    if (Math.abs(x - D.fx) < 8 * u) continue;
    if (Math.abs(x - D.lx) < 9 * u && y < D.ky + 7 * u) continue;
    if (D.evler.some((e) => Math.abs(e.x - x) < 4.5 * u && Math.abs(e.y - y) < 3.4 * u)) continue;
    D.evler.push({
      x, y,
      w: (2.4 + rnd() * 1.4) * u,
      h: (1.5 + rnd() * 0.8) * u,
      isik: rnd() < 0.6,
      cati: rnd() < 0.5 ? '#7a3b2e' : '#5c4a3a',
      duvar: rnd() < 0.5 ? '#cfc8b8' : '#b3ad9e',
    });
  }
  D.evler.sort((a, b) => a.y - b.y); // arkadakiler önce çizilsin

  D.agaclar = [];
  for (let i = 0; i < Math.round(W / (5 * u)); i++) {
    const x = rnd() * W;
    const y = kiyiY(x) + (2 + rnd() * 14) * u;
    if (y > H || Math.abs(x - D.fx) < 6 * u || Math.abs(x - D.lx) < 8 * u) continue;
    D.agaclar.push({ x, y, r: (0.8 + rnd() * 0.8) * u });
  }

  // Elektrikle yanan ışıklar (kesintide söner) ve bekçi evinin gaz lambası
  D.mendirekLambalari = [
    { x: D.lx - 2.4 * u, y: D.ly, renk: '#ff5a4a' },
    { x: D.lx + 2.4 * u, y: D.ly, renk: RENK.yesil },
  ];
  D.pencereler = D.evler.filter((e) => e.isik).map((e) => ({
    x: e.x - e.w * 0.18, y: e.y - e.h * 0.5, w: 0.7 * u,
  }));
  D.bekciPenceresi = { x: D.fx - 4.15 * u, y: D.fy - 1.15 * u };

  // Katmanları yeniden oluştur
  if (statik) statik.remove();
  statik = createGraphics(W, H);
  statikCiz(statik);

  karanlik = document.createElement('canvas');
  karanlik.width = Math.ceil(W * KARANLIK_OLCEK);
  karanlik.height = Math.ceil(H * KARANLIK_OLCEK);
  karanlikCtx = karanlik.getContext('2d');

  ortamKur();
}

function kayaSekli(r, rnd) {
  const n = 9, noktalar = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (0.72 + rnd() * 0.38);
    noktalar.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr * 0.85 });
  }
  return noktalar;
}

// Dalgalar, sis bulutları ve yağmur damlaları
function ortamKur() {
  const W = width, H = height;
  ortam.dalgalar = [];
  const dalgaSayisi = Math.round((W * H) / 5500);
  for (let i = 0; i < dalgaSayisi; i++) {
    ortam.dalgalar.push({ x: Math.random() * W, y: Math.random() * H, l: (1.2 + Math.random() * 1.6) * u, f: Math.random() * 6.28 });
  }
  ortam.sis = [];
  for (let i = 0; i < 24; i++) {
    ortam.sis.push({ x: Math.random() * W, y: Math.random() * H * 0.9, r: (10 + Math.random() * 16) * u, a: 0.35 + Math.random() * 0.3, h: 0.6 + Math.random() * 0.8 });
  }
  ortam.yagmur = [];
  for (let i = 0; i < 320; i++) {
    ortam.yagmur.push({ x: Math.random() * W, y: Math.random() * H, l: (1.2 + Math.random() * 1.6) * u, h: 0.8 + Math.random() * 0.5 });
  }
}

// Deniz, sis ve yağmur rüzgârın estiği yöne akar
function ortamGuncelle(dt) {
  const W = width, H = height, f = oyun.firtina;
  const rx = oyun.ruzgarVx, ry = oyun.ruzgarVy;
  ortam.t += dt;

  const dalgaHiz = (0.6 + 1.6 * f) * u;
  for (const d of ortam.dalgalar) {
    d.x += rx * dalgaHiz * dt;
    d.y += ry * dalgaHiz * dt * 0.6;
    d.f += dt * (1 + f);
    if (d.x < -3 * u) d.x += W + 6 * u;
    if (d.x > W + 3 * u) d.x -= W + 6 * u;
    if (d.y > H) d.y -= H;
  }

  const sisHiz = (0.8 + 2.2 * f) * u;
  for (const b of ortam.sis) {
    b.x += rx * sisHiz * b.h * dt;
    b.y += ry * sisHiz * b.h * dt * 0.4;
    if (b.x < -b.r) { b.x = W + b.r; b.y = Math.random() * H * 0.9; }
    if (b.x > W + b.r) { b.x = -b.r; b.y = Math.random() * H * 0.9; }
    if (b.y > H + b.r) b.y = -b.r;
  }

  const yagmurHiz = (40 + 30 * f) * u;
  for (const y of ortam.yagmur) {
    y.x += rx * 0.45 * yagmurHiz * y.h * dt;
    y.y += yagmurHiz * y.h * dt;
    if (y.y > H) { y.y -= H + 5 * u; y.x = Math.random() * (W + 10 * u) - 5 * u; }
    if (y.x < -5 * u) y.x += W + 10 * u;
    if (y.x > W + 5 * u) y.x -= W + 10 * u;
  }
}

// Kara, köy, liman ve fener: ekran boyutu değişmedikçe yeniden çizilmez
function statikCiz(g) {
  const W = width, H = height;
  g.clear();

  // kara
  g.noStroke();
  g.fill(RENK.kara);
  g.beginShape();
  g.vertex(-20, H + 20);
  for (let x = -20; x <= W + 20; x += 6) g.vertex(x, kiyiY(x));
  g.vertex(W + 20, H + 20);
  g.endShape(CLOSE);

  // kıyıya vuran köpük
  g.noFill();
  g.stroke(232, 238, 242, 70);
  g.strokeWeight(0.35 * u);
  g.beginShape();
  for (let x = -20; x <= W + 20; x += 6) g.vertex(x, kiyiY(x) - 0.15 * u);
  g.endShape();

  // sahil yolu
  g.stroke('#202b37');
  g.strokeWeight(0.9 * u);
  g.beginShape();
  for (let x = -20; x <= W + 20; x += 12) g.vertex(x, kiyiY(x) + 3.4 * u + Math.sin(x * 0.02) * u);
  g.endShape();

  // ağaçlar
  g.noStroke();
  for (const a of D.agaclar) {
    g.fill('#15261f');
    g.circle(a.x, a.y, a.r * 2);
    g.fill('#1c3329');
    g.circle(a.x - a.r * 0.25, a.y - a.r * 0.25, a.r * 1.1);
  }

  // limanın havuzu: karayı silip altındaki denizi gösteriyoruz (gemiler içeri girebilsin)
  g.erase();
  g.ellipse(D.havuzX, D.havuzY, 12 * u, 7.5 * u);
  g.noErase();

  // mendirekler
  g.stroke('#4f5a66');
  g.strokeWeight(1.2 * u);
  g.strokeCap(ROUND);
  g.line(D.lx - 7.5 * u, kiyiY(D.lx - 7.5 * u) + 0.8 * u, D.lx - 2.4 * u, D.ly);
  g.line(D.lx + 7.5 * u, kiyiY(D.lx + 7.5 * u) + 0.8 * u, D.lx + 2.4 * u, D.ly);

  // limanda bağlı iki kayık
  g.noStroke();
  g.fill('#8a4a3a');
  g.ellipse(D.lx - 3 * u, D.ky + 3.4 * u, 2.6 * u, 1 * u);
  g.fill('#6f8fa6');
  g.ellipse(D.lx + 2.6 * u, D.ky + 4.2 * u, 2.2 * u, 0.9 * u);

  // evler: önden duvar, üstte çatı (pencerelerin ışığı her karede ayrıca çizilir)
  for (const e of D.evler) {
    g.fill(e.duvar);
    g.rect(e.x - e.w / 2, e.y - e.h, e.w, e.h);
    g.fill(e.cati);
    g.quad(e.x - e.w / 2 - 0.3 * u, e.y - e.h, e.x + e.w / 2 + 0.3 * u, e.y - e.h,
      e.x + e.w / 2 - 0.4 * u, e.y - e.h - 1.4 * u, e.x - e.w / 2 + 0.4 * u, e.y - e.h - 1.4 * u);
    g.fill('#2b3440');
    g.rect(e.x - e.w * 0.18 - 0.35 * u, e.y - e.h * 0.5 - 0.35 * u, 0.7 * u, 0.7 * u);
    g.rect(e.x + e.w * 0.18, e.y - 1.1 * u, 0.6 * u, 1.1 * u);
  }

  fenerKulesiCiz(g, D.fx, D.fy);
}

function fenerKulesiCiz(g, x, y) {
  const s = u;
  g.noStroke();
  // kayalık taban
  g.fill('#232c36');
  g.ellipse(x, y + 0.6 * s, 10 * s, 3.4 * s);
  // bekçi evi
  g.fill('#cfc8b8');
  g.rect(x - 5.6 * s, y - 2.2 * s, 3.4 * s, 2.4 * s);
  g.fill('#7a3b2e');
  g.quad(x - 6 * s, y - 2.2 * s, x - 1.8 * s, y - 2.2 * s, x - 2.6 * s, y - 3.6 * s, x - 5.2 * s, y - 3.6 * s);
  g.fill(RENK.fener);
  g.rect(x - 4.6 * s, y - 1.6 * s, 0.9 * s, 0.9 * s);
  // depo (gaz tenekeleri burada)
  g.fill('#9a948a');
  g.rect(x + 2.4 * s, y - 1.4 * s, 2.2 * s, 1.6 * s);
  g.fill('#5c4a3a');
  g.rect(x + 2.2 * s, y - 1.8 * s, 2.6 * s, 0.5 * s);
  // kule (sağ yarısı gölgede)
  g.fill('#e6e1d6');
  g.quad(x - 1.6 * s, y, x + 1.6 * s, y, x + 1.1 * s, y - 7.6 * s, x - 1.1 * s, y - 7.6 * s);
  g.fill('#c3bdb0');
  g.quad(x, y, x + 1.6 * s, y, x + 1.1 * s, y - 7.6 * s, x, y - 7.6 * s);
  // kapı ve küçük pencere
  g.fill('#2b3440');
  g.rect(x - 0.45 * s, y - 1.4 * s, 0.9 * s, 1.4 * s, 0.4 * s, 0.4 * s, 0, 0);
  g.rect(x - 0.25 * s, y - 4.6 * s, 0.5 * s, 0.8 * s);
  // balkon
  g.fill('#1d2733');
  g.rect(x - 1.7 * s, y - 8.1 * s, 3.4 * s, 0.6 * s);
  // fener odası ve camı
  g.fill('#2b3440');
  g.rect(x - 1 * s, y - 9.6 * s, 2 * s, 1.6 * s);
  g.fill(RENK.fener);
  g.rect(x - 0.7 * s, y - 9.4 * s, 1.4 * s, 1.2 * s);
  // kubbe
  g.fill('#8b3a2b');
  g.arc(x, y - 9.6 * s, 2.2 * s, 1.8 * s, PI, TWO_PI);
}
