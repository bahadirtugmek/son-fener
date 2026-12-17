/* =============================================================
   SON FENER · cizim.js
   Her karede ekrana çizilen her şey. Katman sırası:
     deniz → kayalar → sallar → gemiler → bot → kara/köy/fener
     → karanlık + sis (ışık burada delik açar) → ışık huzmesi
     → yağmur → küçük ışıklar → pusula → oyun yazıları → şafak
   ============================================================= */

let sarsinti = 0;   // gemi kayaya vurunca ekran kısa bir an sarsılır

function sahneCiz() {
  const o = oyun;
  push();
  if (sarsinti > 0) translate((Math.random() - 0.5) * sarsinti * u * 0.8, (Math.random() - 0.5) * sarsinti * u * 0.8);
  denizCiz();
  kayalarCiz();
  for (const s of o.saller) salCiz(s);
  for (const g of o.gemiler) gemiCiz(g);
  if (o.bot) botCiz(o.bot);
  parcalarCiz();
  image(statik, 0, 0, width, height);
  pop();

  karanlikCiz();
  huzmeCiz();
  yagmurCiz();
  isiklarCiz();
  pusulaCiz();
  if (durum === 'oyun') haritaEtiketleri();
  oyunYazilariCiz();
  safakVeSimsekCiz();
}

function safakDegeri() {
  let s = oyun.safak || 0;
  if (durum === 'bitti' && oyun.sabah) s = Math.max(s, Math.min(1, oyun.bitisT / 3));
  return s;
}

/* ---------- Deniz ve kayalar ---------- */

function denizCiz() {
  const c = drawingContext;
  const gr = c.createLinearGradient(0, 0, 0, height);
  gr.addColorStop(0, '#081a2e');
  gr.addColorStop(1, RENK.deniz);
  c.fillStyle = gr;
  c.fillRect(-20, -20, width + 40, height + 40);

  // Dalga tepeleri: hızlı olsun diye üç parlaklık grubunda toplu çiziliyor
  const gruplar = [[], [], []];
  for (const d of ortam.dalgalar) gruplar[Math.min(2, Math.floor((Math.sin(d.f) + 1) * 1.5))].push(d);
  const alfa = [0.06, 0.14, 0.24];
  c.lineWidth = Math.max(1, 0.18 * u);
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    c.strokeStyle = `rgba(170, 205, 235, ${alfa[i] * (0.6 + oyun.firtina * 0.8)})`;
    c.beginPath();
    for (const d of gruplar[i]) {
      c.moveTo(d.x - d.l * 0.5, d.y + d.l * 0.25);
      c.quadraticCurveTo(d.x, d.y - d.l * 0.15, d.x + d.l * 0.5, d.y + d.l * 0.05);
    }
    c.stroke();
  }
}

function kayalarCiz() {
  const c = drawingContext;
  for (const k of D.kayalar) {
    // köpük halkası: fırtına arttıkça büyür
    const nabiz = 1.15 + 0.08 * Math.sin(ortam.t * 1.6 + k.faz) + 0.1 * oyun.firtina;
    c.strokeStyle = `rgba(232, 238, 242, ${0.25 + 0.25 * oyun.firtina})`;
    c.lineWidth = 0.3 * u;
    kayaYolu(c, k, nabiz, 0, 0);
    c.stroke();
    c.fillStyle = RENK.kaya;
    kayaYolu(c, k, 1, 0, 0);
    c.fill();
    c.fillStyle = '#3a4656';
    kayaYolu(c, k, 0.62, -0.12 * k.r, -0.15 * k.r);
    c.fill();
  }
}

function kayaYolu(c, k, olcek, ox, oy) {
  c.beginPath();
  k.sekil.forEach((p, i) => {
    const x = k.x + ox + p.x * olcek, y = k.y + oy + p.y * olcek;
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  });
  c.closePath();
}

/* ---------- Gemiler (bu fonksiyon giriş sayfasındaki gemi kartlarında da kullanılır) ---------- */

// Burun +x yönünde olacak şekilde, (0,0) merkezli bir gemi çizer
function gemiSekliCiz(c, tur, L, E) {
  const T = GEMI_TURLERI[tur];
  c.fillStyle = T.govde;
  c.beginPath();
  if (tur === 'tanker' || tur === 'yuk') {
    c.moveTo(L * 0.5, 0);
    c.quadraticCurveTo(L * 0.44, -E * 0.5, L * 0.26, -E * 0.5);
    c.lineTo(-L * 0.5, -E * 0.48);
    c.lineTo(-L * 0.5, E * 0.48);
    c.lineTo(L * 0.26, E * 0.5);
    c.quadraticCurveTo(L * 0.44, E * 0.5, L * 0.5, 0);
  } else {
    c.moveTo(L * 0.5, 0);
    c.quadraticCurveTo(L * 0.3, -E * 0.55, L * 0.05, -E * 0.5);
    c.lineTo(-L * 0.5, -E * 0.42);
    c.lineTo(-L * 0.5, E * 0.42);
    c.lineTo(L * 0.05, E * 0.5);
    c.quadraticCurveTo(L * 0.3, E * 0.55, L * 0.5, 0);
  }
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  c.lineWidth = Math.max(1, E * 0.06);
  c.stroke();

  if (tur === 'tekne') {
    c.fillStyle = T.ust;
    c.fillRect(-L * 0.35, -E * 0.28, L * 0.3, E * 0.56);
    c.fillStyle = '#2b3440';
    c.fillRect(L * 0.08, -E * 0.06, L * 0.25, E * 0.12);
  } else if (tur === 'yelkenli') {
    c.fillStyle = '#b89a6a';
    c.fillRect(-L * 0.32, -E * 0.2, L * 0.46, E * 0.4);
    c.fillStyle = 'rgba(245, 240, 228, 0.95)';
    c.beginPath();
    c.moveTo(L * 0.18, 0);
    c.quadraticCurveTo(-L * 0.02, -E * 1.25, -L * 0.42, -E * 0.22);
    c.closePath();
    c.fill();
    c.fillStyle = '#2b3440';
    c.beginPath();
    c.arc(L * 0.18, 0, E * 0.12, 0, Math.PI * 2);
    c.fill();
  } else if (tur === 'yolcu') {
    c.fillStyle = T.ust;
    c.fillRect(-L * 0.38, -E * 0.3, L * 0.6, E * 0.6);
    c.fillStyle = 'rgba(255, 211, 122, 0.9)';
    for (let i = 0; i < 4; i++) c.fillRect(-L * 0.32 + i * L * 0.14, -E * 0.08, L * 0.06, E * 0.16);
  } else if (tur === 'yuk') {
    const konteyner = ['#d9a441', '#c8553d', '#5f8f6a', '#d9a441'];
    for (let i = 0; i < 4; i++) {
      c.fillStyle = konteyner[i];
      c.fillRect(-L * 0.22 + i * L * 0.13, -E * 0.34, L * 0.11, E * 0.68);
    }
    c.fillStyle = '#e8eef2';
    c.fillRect(-L * 0.46, -E * 0.32, L * 0.16, E * 0.64);
  } else if (tur === 'tanker') {
    c.fillStyle = '#7a3a33';
    c.fillRect(-L * 0.32, -E * 0.36, L * 0.7, E * 0.72);
    c.fillStyle = '#9b4a40';
    for (let i = 0; i < 4; i++) {
      for (const yan of [-1, 1]) {
        c.beginPath();
        c.arc(-L * 0.2 + i * L * 0.16, yan * E * 0.18, E * 0.13, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.strokeStyle = T.ust;
    c.lineWidth = Math.max(1, E * 0.08);
    c.beginPath();
    c.moveTo(-L * 0.3, 0);
    c.lineTo(L * 0.36, 0);
    c.stroke();
    c.fillStyle = T.ust;
    c.fillRect(-L * 0.47, -E * 0.4, L * 0.13, E * 0.8);
    c.fillStyle = '#2b3440';
    c.fillRect(-L * 0.44, -E * 0.1, L * 0.04, E * 0.2);
  }
}

function gemiCiz(g) {
  const c = drawingContext;
  const L = g.T.boy * u, E = g.T.en * u;
  c.save();
  c.translate(g.x, g.y);
  let alfa = 1;
  if (g.durum === 'batti') {
    const b = Math.min(1, g.batma / 4);
    c.rotate(g.aci + b * 0.6);
    c.scale(1 - b * 0.3, 1 - b * 0.3);
    alfa = 1 - b;
  } else {
    c.rotate(g.aci);
  }
  if (g.durum === 'kurtuldu') alfa = 1 - Math.min(1, g.kurtulma / 2.4);
  c.globalAlpha = alfa;

  if (g.durum !== 'batti') {
    c.strokeStyle = 'rgba(232, 238, 242, 0.35)';
    c.lineWidth = Math.max(1, 0.2 * u);
    c.beginPath();
    c.moveTo(-L * 0.45, -E * 0.3); c.lineTo(-L * 0.65 - 2.5 * u, -E * 0.9);
    c.moveTo(-L * 0.45, E * 0.3); c.lineTo(-L * 0.65 - 2.5 * u, E * 0.9);
    c.stroke();
  }
  gemiSekliCiz(c, g.tur, L, E);
  c.restore();
}

function salCiz(s) {
  const c = drawingContext;
  const alfa = s.durum === 'kayboldu' ? 1 - Math.min(1, s.silT / 2.5) : 1;
  const r = 1.1 * u;
  c.save();
  c.globalAlpha = alfa;
  c.translate(s.x, s.y);
  c.rotate(Math.sin(s.faz * 1.3) * 0.3);
  c.fillStyle = RENK.turuncu;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
  c.fill();
  c.fillStyle = '#b4501a';
  c.beginPath();
  c.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function botCiz(b) {
  const c = drawingContext;
  const L = 3.2 * u, E = 1.3 * u;
  c.save();
  c.translate(b.x, b.y);
  c.rotate(b.aci);
  if (b.durum !== 'limanda') {
    c.strokeStyle = 'rgba(232, 238, 242, 0.45)';
    c.lineWidth = Math.max(1, 0.2 * u);
    c.beginPath();
    c.moveTo(-L * 0.45, -E * 0.3); c.lineTo(-L - 2 * u, -E * 1.1);
    c.moveTo(-L * 0.45, E * 0.3); c.lineTo(-L - 2 * u, E * 1.1);
    c.stroke();
  }
  c.fillStyle = RENK.turuncu;
  c.beginPath();
  c.moveTo(L * 0.5, 0);
  c.quadraticCurveTo(L * 0.25, -E * 0.6, -L * 0.5, -E * 0.45);
  c.lineTo(-L * 0.5, E * 0.45);
  c.quadraticCurveTo(L * 0.25, E * 0.6, L * 0.5, 0);
  c.fill();
  c.fillStyle = '#e8eef2';
  c.fillRect(-L * 0.25, -E * 0.25, L * 0.35, E * 0.5);
  c.restore();
}

function parcalarCiz() {
  const c = drawingContext;
  for (const p of oyun.parcalar) {
    const a = 1 - p.t / p.omur;
    c.fillStyle = p.kopuk ? `rgba(232, 238, 242, ${a * 0.8})` : `rgba(110, 72, 48, ${a})`;
    c.fillRect(p.x, p.y, 0.5 * u, 0.35 * u);
  }
}

/* ---------- Karanlık, sis ve ışık ---------- */

// Karanlığın rengi ayarlar.js'ten: '#0b1936' → '11, 25, 54'
const KARANLIK_RGB = [1, 3, 5].map((i) => parseInt(RENK.karanlik.slice(i, i + 2), 16)).join(', ');

// Gece: ekranı karartan koyu lacivert katman. Işık huzmesi ve lambalar bu karanlıkta delik açar.
function karanlikCiz() {
  const o = oyun, c = karanlikCtx, s = KARANLIK_OLCEK;
  const safak = safakDegeri();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, karanlik.width, karanlik.height);
  c.setTransform(s, 0, 0, s, 0, 0);

  let alfa = (o.elektrikYok ? 0.92 : 0.88) * (1 - 0.8 * safak);
  alfa *= 1 - (azHareket ? 0.3 : 0.75) * o.simsek;
  c.fillStyle = `rgba(${KARANLIK_RGB}, ${alfa})`;
  c.fillRect(0, 0, width, height);

  // delikler
  c.globalCompositeOperation = 'destination-out';
  if (isikMenzili() > 0) {
    huzmeYolu(c, 1, 1);
    huzmeYolu(c, 1.7, 0.45);                              // yumuşak kenar
  }
  delik(c, fener.lx, fener.ly, 10 * u, 0.9);              // lambanın çevresi
  delik(c, D.fx, D.fy - 4 * u, 7 * u, 0.5);               // kule
  delik(c, D.bekciPenceresi.x, D.bekciPenceresi.y, 2.2 * u, 0.5);
  if (!o.elektrikYok) {
    for (const p of D.pencereler) delik(c, p.x, p.y, 2.2 * u, 0.55);
    for (const l of D.mendirekLambalari) delik(c, l.x, l.y, 3.2 * u, 0.6);
  }
  for (const g of o.gemiler) {
    if (g.durum === 'yonlu' || g.durum === 'kurtuldu') delik(c, g.x, g.y, g.T.boy * u * 0.8, 0.35);
    if (g.cevap > 0) delik(c, g.x, g.y, 5 * u, 0.5 * (g.cevap / 2.8));
  }
  for (const sl of o.saller) if (sl.fisek > 0) delik(c, sl.x, sl.y, 6 * u, 0.6 * Math.min(1, sl.fisek));
  if (o.bot && o.bot.durum !== 'limanda') delik(c, o.bot.x, o.bot.y, 3.5 * u, 0.45);

  // sis: karanlığın üstünde gri-mavi bulutlar
  c.globalCompositeOperation = 'source-over';
  const sisGuc = o.sis * (1 - 0.7 * safak) * 0.55;
  for (const b of ortam.sis) bulut(c, b.x, b.y, b.r, b.a * sisGuc);

  // sis bankası: ışığın da üstünde, kalın bir duvar
  const banka = o.sisBankasi;
  if (banka) {
    const guc = (fener.guclu ? 0.32 : 0.55) * (1 - safak);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + ortam.t * 0.05;
      const rr = i % 3 === 0 ? banka.r * 0.15 : banka.r * 0.5;
      bulut(c, banka.x + Math.cos(a) * rr, banka.y + Math.sin(a) * rr * 0.8, banka.r * 0.6, guc);
    }
  }

  drawingContext.drawImage(karanlik, 0, 0, width, height);
}

function bulut(c, x, y, r, a) {
  const gr = c.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(120, 140, 170, ${a})`);
  gr.addColorStop(1, 'rgba(120, 140, 170, 0)');
  c.fillStyle = gr;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function huzmeYolu(c, genislik, guc) {
  const R = isikMenzili(), a = isikYariAci() * genislik;
  const gr = c.createRadialGradient(fener.lx, fener.ly, 0, fener.lx, fener.ly, R);
  gr.addColorStop(0, `rgba(0, 0, 0, ${guc})`);
  gr.addColorStop(0.55, `rgba(0, 0, 0, ${guc * 0.85})`);
  gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = gr;
  c.beginPath();
  c.moveTo(fener.lx, fener.ly);
  c.arc(fener.lx, fener.ly, R, fener.aci - a, fener.aci + a);
  c.closePath();
  c.fill();
}

function delik(c, x, y, r, guc) {
  const gr = c.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(0, 0, 0, ${guc})`);
  gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = gr;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

// Işık huzmesinin parıltısı (sisli havada ışık daha belirgin görünür)
function huzmeCiz() {
  const c = drawingContext, f = fener;
  const R = isikMenzili(), a = isikYariAci();
  let parlak = 0.24 + 0.22 * oyun.sis + (f.guclu ? 0.1 : 0);
  if (durum === 'oyun') {
    if (f.gaz < 15) parlak *= 0.55 + Math.random() * 0.45;      // gaz bitiyor: titrer
    parlak *= 0.55 + 0.45 * (f.mercek / 100);                  // tuzlu mercek
  }
  parlak *= 1 - 0.7 * safakDegeri();

  c.save();
  c.globalCompositeOperation = 'lighter';
  if (R > 0) {
    for (const [genislik, guc] of [[1, 1], [1.7, 0.3]]) {
      const gr = c.createRadialGradient(f.lx, f.ly, 0, f.lx, f.ly, R);
      gr.addColorStop(0, `rgba(255, 190, 95, ${parlak * guc})`);
      gr.addColorStop(0.35, `rgba(255, 190, 95, ${parlak * guc * 0.5})`);
      gr.addColorStop(1, 'rgba(255, 190, 95, 0)');
      c.fillStyle = gr;
      c.beginPath();
      c.moveTo(f.lx, f.ly);
      c.arc(f.lx, f.ly, R, f.aci - a * genislik, f.aci + a * genislik);
      c.closePath();
      c.fill();
    }
  }
  const haleR = (R > 0 ? 6 : 3) * u;
  const h = c.createRadialGradient(f.lx, f.ly, 0, f.lx, f.ly, haleR);
  h.addColorStop(0, 'rgba(255, 240, 200, 0.95)');
  h.addColorStop(0.25, 'rgba(255, 211, 122, 0.5)');
  h.addColorStop(1, 'rgba(255, 211, 122, 0)');
  c.fillStyle = h;
  c.fillRect(f.lx - haleR, f.ly - haleR, haleR * 2, haleR * 2);
  c.restore();
}

function yagmurCiz() {
  const c = drawingContext;
  const n = Math.round(60 + 260 * oyun.firtina);
  const isikli = new Path2D(), karanlikta = new Path2D();
  const egim = -oyun.ruzgarVx * 0.45;
  for (let i = 0; i < n && i < ortam.yagmur.length; i++) {
    const y = ortam.yagmur[i];
    const yol = isikta(y.x, y.y, 0, false) ? isikli : karanlikta;
    yol.moveTo(y.x, y.y);
    yol.lineTo(y.x + egim * y.l, y.y - y.l);
  }
  c.lineWidth = Math.max(1, 0.12 * u);
  c.strokeStyle = 'rgba(190, 210, 235, 0.13)';
  c.stroke(karanlikta);
  c.strokeStyle = 'rgba(255, 236, 190, 0.5)';
  c.stroke(isikli);
}

// Pencereler, mendirek lambaları, gemi fenerleri, sal işaretleri: karanlığın üstünde parlar
function isiklarCiz() {
  const c = drawingContext, o = oyun;
  const safak = safakDegeri();
  const gece = 1 - safak;

  // yanan pencereler (elektrik varsa)
  if (!o.elektrikYok) {
    c.fillStyle = renkAlfa(RENK.fener, 0.9 * gece + 0.1);
    for (const p of D.pencereler) c.fillRect(p.x - p.w / 2, p.y - p.w / 2, p.w, p.w);
  }

  c.save();
  c.globalCompositeOperation = 'lighter';
  if (!o.elektrikYok) {
    for (const p of D.pencereler) parilti(c, p.x, p.y, 1.6 * u, RENK.fener, 0.35 * gece);
    for (const l of D.mendirekLambalari) parilti(c, l.x, l.y, 2.6 * u, l.renk, 0.8 * (0.6 + 0.4 * Math.sin(ortam.t * 2 + l.x)) * gece);
  }
  parilti(c, D.bekciPenceresi.x, D.bekciPenceresi.y, 1.6 * u, RENK.fener, 0.4 * gece);

  for (const g of o.gemiler) {
    if (g.durum === 'batti' || g.durum === 'kurtuldu') continue;
    if (g.cevap > 0) {
      // düdüğe cevap veren gemi: sisi delen parlak bir fener
      parilti(c, g.x, g.y, 6 * u, '#fff1c9', 0.9 * Math.min(1, g.cevap));
      continue;
    }
    let gorunur = (1 - 0.75 * o.sis) * gece;
    let yanik = true, renk = '#fff1c9';
    if (g.durum === 'kayip') {
      // kaybolmuş gemi yanıp söner; tehlikedeyse kırmızı ve hızlı
      const periyot = g.tehlike ? 0.55 : 2.2;
      yanik = g.faz % periyot < periyot * (g.tehlike ? 0.5 : 0.22);
      if (sisBankasiIcinde(g.x, g.y)) gorunur *= 0.25;
      if (g.tehlike) { renk = RENK.pas; gorunur = Math.max(gorunur, 0.6 * gece); }
    } else {
      gorunur *= 0.45;
    }
    if (yanik) parilti(c, g.x, g.y, (g.tehlike ? 3 : 2.4) * u, renk, gorunur);
  }

  // can sallarının çakarı ve işaret fişekleri
  for (const s of o.saller) {
    if (s.durum === 'kayboldu') continue;
    if (s.fisek > 0) parilti(c, s.x, s.y, 7 * u, RENK.pas, 0.9 * Math.min(1, s.fisek));
    if (s.faz % 1.2 < 0.15) parilti(c, s.x, s.y, 1.8 * u, '#ffffff', (1 - 0.6 * o.sis) * gece);
  }

  if (o.bot && o.bot.durum !== 'limanda') parilti(c, o.bot.x, o.bot.y, 2.2 * u, '#ffffff', 0.6 * gece);
  c.restore();
}

function parilti(c, x, y, r, renk, guc) {
  if (guc <= 0.01) return;
  const gr = c.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, renkAlfa(renk, guc));
  gr.addColorStop(0.18, renkAlfa(renk, guc * 0.6));
  gr.addColorStop(1, renkAlfa(renk, 0));
  c.fillStyle = gr;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/* ---------- Pusula halkası ve düdük dalgaları ---------- */

function pusulaCiz() {
  if (durum !== 'oyun' && durum !== 'duraklat') return;
  const c = drawingContext, x = fener.lx, y = fener.ly, R = 15 * u;
  const yaziBoyu = Math.max(10, 1.05 * u);
  c.save();
  c.strokeStyle = 'rgba(232, 238, 242, 0.22)';
  c.lineWidth = 1;
  c.beginPath();
  c.arc(x, y, R, -Math.PI, 0);
  c.stroke();
  for (let d = -90; d <= 90; d += 10) {
    const a = ((d - 90) * Math.PI) / 180;
    const buyuk = d % 45 === 0;
    const r1 = R - (buyuk ? 1.2 : 0.55) * u;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R);
    c.stroke();
  }
  c.lineWidth = 1;
  c.fillStyle = 'rgba(232, 238, 242, 0.45)';
  c.font = `600 ${yaziBoyu}px "IBM Plex Mono", monospace`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const [d, ad] of [[-90, 'B'], [-45, 'KB'], [0, 'K'], [45, 'KD'], [90, 'D']]) {
    const a = ((d - 90) * Math.PI) / 180;
    c.fillText(ad, x + Math.cos(a) * (R + 1.5 * u), y + Math.sin(a) * (R + 1.5 * u));
  }
  // telsizden gelen kerterizler: gemi "fenerin kuzeydoğusundayız" dediyse o yön birkaç saniye işaretlenir
  for (const k of oyun.kerterizler) {
    const ka = ((k.derece - 90) * Math.PI) / 180;
    const alfa = 1 - k.t / 10;
    c.strokeStyle = renkAlfa(k.kotu ? RENK.pas : RENK.kopuk, 0.85 * alfa);
    c.lineWidth = Math.max(2, 0.35 * u);
    c.beginPath();
    c.moveTo(x + Math.cos(ka) * (R - 2.6 * u), y + Math.sin(ka) * (R - 2.6 * u));
    c.lineTo(x + Math.cos(ka) * (R - 0.3 * u), y + Math.sin(ka) * (R - 0.3 * u));
    c.stroke();
  }

  // huzmenin kerterizi
  const a = fener.aci;
  c.fillStyle = RENK.fener;
  c.beginPath();
  c.moveTo(x + Math.cos(a) * (R - 1.4 * u), y + Math.sin(a) * (R - 1.4 * u));
  c.lineTo(x + Math.cos(a + 0.05) * (R + 0.2 * u), y + Math.sin(a + 0.05) * (R + 0.2 * u));
  c.lineTo(x + Math.cos(a - 0.05) * (R + 0.2 * u), y + Math.sin(a - 0.05) * (R + 0.2 * u));
  c.closePath();
  c.fill();

  // sis düdüğünün yayılan ses dalgası
  const menzil = AYAR.dudukMenzil * Math.hypot(width, height);
  for (const h of oyun.halkalar) {
    const k = h.t / 2.5;
    c.strokeStyle = `rgba(255, 211, 122, ${0.5 * (1 - k)})`;
    c.lineWidth = Math.max(1.5, 0.25 * u);
    c.beginPath();
    c.arc(x, y, k * menzil, -Math.PI, 0);
    c.stroke();
  }
  c.restore();
}

/* ---------- Harita etiketleri ----------
   Yolu bulan gemilerin yanında küçük bir künye (adı, kaç kişi, ne yaptığı)
   ve limana giden kesik çizgi; görülen ya da ışıktaki salların yanında
   kaç kişi olduğu ve kaç saniye dayanacağı. */

function haritaEtiketleri() {
  const c = drawingContext, o = oyun;
  c.save();
  c.font = `600 ${Math.round(sinirla(1.25 * u, 10, 12))}px "IBM Plex Mono", monospace`;
  c.textBaseline = 'middle';

  // limana giden rota: ağzın önündeki noktaya kesik çizgi
  c.setLineDash([0.6 * u, 0.9 * u]);
  c.lineWidth = 1;
  for (const g of o.gemiler) {
    if (g.durum !== 'yonlu' || g.kendi) continue;
    c.strokeStyle = g.sasirdi ? 'rgba(224, 96, 58, 0.35)' : 'rgba(255, 211, 122, 0.22)';
    c.beginPath();
    c.moveTo(g.x, g.y);
    if (Math.abs(g.x - D.lx) > 3 * u) c.lineTo(D.lx, D.ly - 9 * u);
    c.lineTo(D.lx, D.ly);
    c.stroke();
  }
  c.setLineDash([]);

  for (const g of o.gemiler) {
    if (g.kendi || g.y < 0) continue;
    if (g.durum === 'yonlu') {
      etiketKutusu(c, g.x, g.y, g.T.boy * u * 0.45, g.isim,
        g.sasirdi ? 'ağzı görmüyor' : `${g.ekip} kişi · limana`,
        g.sasirdi ? RENK.pas : RENK.fener, 1);
    } else if (g.durum === 'kayip' && g.gorme > 0.35) {
      // ışığı seçmeye başlayan gemi: adı soluk görünür
      etiketKutusu(c, g.x, g.y, g.T.boy * u * 0.45, g.isim, 'ışığı seçiyor', RENK.kopuk, Math.min(1, (g.gorme - 0.35) * 3));
    }
  }
  for (const s of o.saller) {
    if (s.durum === 'kayboldu') continue;
    const goruluyor = s.durum === 'goruldu' || isikta(s.x, s.y, u);
    if (!goruluyor) continue;
    etiketKutusu(c, s.x, s.y, 1.4 * u, `${s.kisi} kişi salda`,
      s.durum === 'goruldu' ? 'bot geliyor' : `${Math.ceil(s.omur)} sn dayanır`,
      s.omur < 15 ? RENK.pas : RENK.turuncu, 1);
  }
  c.restore();
}

// (x, y) nesnenin yeri, pay: nesneden ne kadar uzakta başlasın.
// Künye sağ üste çizilir; ekranın kenarına taşarsa sola geçer.
function etiketKutusu(c, x, y, pay, ust, alt, renk, alfa) {
  if (alfa <= 0) return;
  const satir = Math.round(sinirla(1.25 * u, 10, 12)) + 3;
  const gen = Math.max(c.measureText(ust).width, c.measureText(alt).width) + 12;
  const yuk = satir * 2 + 6;
  const sag = x + pay + 1.5 * u + gen < width - 8;
  // üst şeridin altı: telefonda yatayken şerit daha alçak
  const tavan = height < 520 ? 62 : width <= 720 ? 98 : 104;
  // üste sığmazsa künye geminin altına iner
  const asagi = y - pay * 0.7 - 1.5 * u - yuk < tavan;
  const ux = sag ? x + pay * 0.7 : x - pay * 0.7;
  const uy = asagi ? y + pay * 0.7 : y - pay * 0.7;
  const kx = sag ? ux + 1.5 * u : ux - 1.5 * u - gen;
  const ky = asagi ? Math.max(tavan, uy + 1.5 * u) : uy - 1.5 * u - yuk;
  c.globalAlpha = alfa;
  // ince bağlantı çizgisi
  c.strokeStyle = renkAlfa(renk, 0.55);
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(ux, uy);
  c.lineTo(sag ? kx : kx + gen, asagi ? ky : ky + yuk);
  c.stroke();
  // kutu
  c.fillStyle = 'rgba(7, 15, 31, 0.78)';
  c.fillRect(kx, ky, gen, yuk);
  c.fillStyle = renk;
  c.fillRect(kx, ky, 2, yuk);
  c.fillStyle = RENK.kopuk;
  c.fillText(ust, kx + 7, ky + 3 + satir / 2);
  c.fillStyle = renk;
  c.fillText(alt, kx + 7, ky + 3 + satir * 1.5);
  c.globalAlpha = 1;
}

/* ---------- Oyun yazıları ---------- */

function oyunYazilariCiz() {
  const c = drawingContext, o = oyun, f = fener;
  c.save();
  c.lineCap = 'round';
  for (const g of o.gemiler) {
    // ışığı görme halkası
    if (g.durum === 'kayip' && g.gorme > 0.02) halka(c, g.x, g.y, g.T.boy * u * 0.75, g.gorme, RENK.fener);
    // kaza yeri: genişleyen kırmızı halka
    if (g.durum === 'batti' && g.batma < 3) {
      const k = g.batma / 3;
      c.strokeStyle = `rgba(224, 96, 58, ${1 - k})`;
      c.lineWidth = Math.max(2, 0.25 * u);
      c.beginPath();
      c.arc(g.x, g.y, (2 + k * 5) * u, 0, Math.PI * 2);
      c.stroke();
    }
  }
  for (const s of o.saller) {
    if (s.durum === 'suruklen' && s.gorme > 0.02) halka(c, s.x, s.y, 2.4 * u, s.gorme, RENK.turuncu);
    // salın kalan ömrü: küçük turuncu yay
    if (s.durum === 'goruldu') halka(c, s.x, s.y, 2.4 * u, s.omur / AYAR.salOmur, 'rgba(255, 138, 61, 0.6)');
  }
  // fenerde süren iş
  if (durum === 'oyun' && f.islem) {
    halka(c, f.lx, f.ly, 4 * u, 1 - f.islem.kalan / f.islem.sure, f.islem.tur === 'doldur' ? RENK.fener : RENK.kopuk);
  }
  c.restore();

  if (durum === 'oyun' && f.islem) {
    yaziYaz(f.islem.tur === 'doldur' ? 'Kandil dolduruluyor…' : 'Mercek siliniyor…', f.lx, f.ly - 5.5 * u, RENK.kopuk, 0.9);
  }
  for (const g of o.gemiler) if (g.sasirdi) yaziYaz('?', g.x, g.y - 2 * u, RENK.pas, 0.6 + 0.4 * Math.sin(g.faz * 6));

  // ilk gemi için ipucu
  const ip = o.ipucu;
  if (durum === 'oyun' && ip && ip.durum === 'kayip' && ip.y > 0) {
    yaziYaz('Sisin içinde bir ışık var. Feneri ona çevir.', ip.x, ip.y - 3 * u, RENK.kopuk, 0.95);
  }
  for (const y of o.yazilar) yaziYaz(y.metin, y.x, y.y - y.t * 2 * u, y.renk, 1 - y.t / 1.8);
}

function halka(c, x, y, r, oran, renk) {
  c.strokeStyle = renk;
  c.lineWidth = Math.max(2, 0.3 * u);
  c.beginPath();
  c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sinirla(oran, 0, 1));
  c.stroke();
}

function yaziYaz(metin, x, y, renk, alfa) {
  push();
  textFont('IBM Plex Mono');
  textStyle(BOLD);
  textSize(Math.max(13, 1.5 * u));
  textAlign(CENTER, BOTTOM);
  const yarim = textWidth(metin) / 2 + 8;
  x = sinirla(x, yarim, width - yarim);
  y = Math.max(y, 110);
  noStroke();
  fill(0, 0, 0, 160 * alfa);
  text(metin, x + 1, y + 1);
  const r = color(renk);
  r.setAlpha(255 * alfa);
  fill(r);
  text(metin, x, y);
  pop();
}

function safakVeSimsekCiz() {
  const c = drawingContext;
  const safak = safakDegeri();
  if (safak > 0) {
    c.fillStyle = `rgba(255, 170, 120, ${0.1 * safak})`;
    c.fillRect(0, 0, width, height);
  }
  if (oyun.simsek > 0 && !azHareket) {
    c.fillStyle = `rgba(220, 230, 255, ${0.16 * oyun.simsek})`;
    c.fillRect(0, 0, width, height);
  }
}
