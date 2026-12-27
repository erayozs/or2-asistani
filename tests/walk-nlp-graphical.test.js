// Usage: node tests/walk-nlp-graphical.test.js [seedCount]
// js/walks/nlp-graphical.js (4.1 adım adım anlatım) için:
//   1) seed 0: Example 4.1, Example 4.2, adım 6 köşe örneği, adım 8 temiz problem sabit sayıları
//   2) bağımsız varyasyonel eşitsizlik + kaba kuvvetle closestPoint doğrulaması
//   3) adım 7 çok tepeli eğri local/global maksimumları (uç noktalar dahil)
//   4) en az 300 rastgele seed (varsayılan 350): senaryo doğrulama, T.specs, T.table, T.mcq, determinizm
const T = require('./walk-kit')('4.1', ['js/walks/nlp-graphical.js']);
const { OR, W, X, ok, near, mcq, specs, table, deterministic } = T;

ok(W.steps.length === 9, 'walk 4.1 9 adım');

// Bağımsız doğrulama: dışbükey S kümesinde x* noktasının P'ye en yakın nokta olması
// ⇔ x* ∈ S ve her y ∈ S için (P − x*) · (y − x*) ≤ 0 (varyasyonel eşitsizlik).
function verifyClosestIndep(reg, P, sol, tag) {
  const [qx, qy] = sol.q;
  const [px, py] = P;
  const ev = X.evalConstraints(reg, qx, qy);
  ok(ev.feasible, `${tag}: x* feasible`);
  near(sol.d, Math.hypot(px - qx, py - qy), 1e-9, `${tag}: uzaklık tutarlı`);

  // Bölgeden yoğun örnek al (ızgara + sınır çokgeni) ve hem uzaklık hem varyasyonel eşitsizlik kontrol et
  const poly = X.regionPoly(reg, 120);
  const samples = poly.slice();
  const [x0, x1] = reg.box.x, [y0, y1] = reg.box.y;
  for (let i = 0; i <= 30; i++) {
    for (let j = 0; j <= 30; j++) {
      const x = x0 + ((x1 - x0) * i) / 30;
      const y = y0 + ((y1 - y0) * j) / 30;
      if (X.evalConstraints(reg, x, y).feasible) samples.push([x, y]);
    }
  }
  ok(samples.length > 50, `${tag}: yeterli örnek nokta`);
  let maxDot = -Infinity, minD = Infinity;
  samples.forEach(([yx, yy]) => {
    const d = Math.hypot(px - yx, py - yy);
    if (d < minD) minD = d;
    const dot = (px - qx) * (yx - qx) + (py - qy) * (yy - qy);
    if (dot > maxDot) maxDot = dot;
  });
  ok(sol.d <= minD + 1e-4, `${tag}: kaba kuvvetten iyi veya eşit (${sol.d} <= ${minD})`);
  ok(maxDot <= 2e-3, `${tag}: varyasyonel eşitsizlik (P-x*)·(y-x*) <= 0 (max=${maxDot})`);
}

// ---------------------------------------------------------------- 1) seed 0: ders notu sayıları sabit
{
  const sc0 = W.scenario(0);
  ok(sc0.def && sc0.seed === 0, 'seed 0 = varsayılan (ders notu)');

  // Example 4.1 (s. 56)
  const e1 = sc0.ex1;
  ok(e1.notes === true, 'Ex 4.1 notes bayrağı');
  ok(e1.P[0] === 14 && e1.P[1] === 15, 'Ex 4.1 hedef (14, 15)');
  near(e1.t, 2.5, 1e-12, 'Ex 4.1 t = 2.5');
  near(e1.opt[0], 11.5, 1e-12, 'Ex 4.1 x* = 11.5');
  near(e1.opt[1], 12.5, 1e-12, 'Ex 4.1 y* = 12.5');
  near(X.r4(e1.z), 3.5355, 1e-9, 'Ex 4.1 z* = 3.5355');
  near(e1.dv, 24.5, 1e-12, 'Ex 4.1 disk sol tarafı = 24.5');
  ok(e1.dv <= 49, 'Ex 4.1 disk içinde');
  const corners0 = X.regionCorners(e1.reg);
  ok(corners0.length === 5, `NOTES_REGION 5 köşe (got ${corners0.length})`);
  ok(corners0.some((k) => Math.abs(k[0] - 13) < 1e-6 && Math.abs(k[1] - 11) < 1e-6), 'köşe (13, 11) mevcut');
  ok(corners0.some((k) => Math.abs(k[0] - 8) < 1e-6 && Math.abs(k[1] - 16) < 1e-6), 'köşe (8, 16) mevcut');
  near(e1.bestCorner.q[0], 13, 1e-6, 'Ex 4.1 en yakın köşe x = 13');
  near(e1.bestCorner.q[1], 11, 1e-6, 'Ex 4.1 en yakın köşe y = 11');
  near(e1.bestCorner.d, Math.sqrt(17), 1e-6, 'Ex 4.1 en yakın köşe uzaklığı √17');
  verifyClosestIndep(e1.reg, e1.P, X.closestPoint(e1.reg, e1.P), 'seed 0 Ex 4.1');

  // Example 4.2 (s. 57)
  const e2 = sc0.ex2;
  ok(e2.notes === true, 'Ex 4.2 notes bayrağı');
  ok(e2.P[0] === 8 && e2.P[1] === 8, 'Ex 4.2 hedef (8, 8)');
  ok(e2.opt[0] === 8 && e2.opt[1] === 8 && e2.z === 0, 'Ex 4.2 optimum (8, 8), z* = 0');
  near(e2.dv, 1, 1e-12, 'Ex 4.2 disk değeri 1');
  near(e2.lv, 16, 1e-12, 'Ex 4.2 x+y değeri 16');
  const sol2 = X.closestPoint(e2.reg, e2.P);
  ok(sol2.kind === 'interior' && sol2.active.length === 0, 'Ex 4.2 iç nokta, bağlayıcı kısıt yok');
  verifyClosestIndep(e2.reg, e2.P, sol2, 'seed 0 Ex 4.2');

  // Adım 6 seed 0: köşe (17, 12) → (13, 11)
  ok(sc0.loc.P[0] === 17 && sc0.loc.P[1] === 12 && sc0.loc.expect === 'corner', 'adım 6 seed 0 köşe tahmini');
  near(sc0.loc.sol.q[0], 13, 1e-6, 'adım 6 (17, 12) optimum x = 13');
  near(sc0.loc.sol.q[1], 11, 1e-6, 'adım 6 (17, 12) optimum y = 11');
  near(sc0.loc.sol.d, Math.sqrt(17), 1e-6, 'adım 6 (17, 12) uzaklık √17');
  verifyClosestIndep(e1.reg, sc0.loc.P, sc0.loc.sol, 'seed 0 adım 6');

  // Çember yayı testi (8, 0.5) → (8, 2)
  const arcSol = X.closestPoint(e1.reg, [8, 0.5]);
  ok(arcSol.kind === 'arc', 'çember yayı sınıflandırması');
  near(arcSol.q[0], 8, 1e-6, 'yay x = 8');
  near(arcSol.q[1], 2, 1e-6, 'yay y = 2');
  near(arcSol.d, 1.5, 1e-6, 'yay d = 1.5');
  verifyClosestIndep(e1.reg, [8, 0.5], arcSol, 'çember yayı (8, 0.5)');

  // Adım 8 seed 0: x + 2y ≤ 15, P = (9, 8) → t = 2, (7, 4), z = √20
  const tr0 = sc0.turn;
  ok(tr0.notInNotes === true, 'adım 8 seed 0 notInNotes');
  ok(tr0.P[0] === 9 && tr0.P[1] === 8, 'adım 8 seed 0 P = (9, 8)');
  near(tr0.t, 2, 1e-12, 'adım 8 seed 0 t = 2');
  near(tr0.opt[0], 7, 1e-12, 'adım 8 seed 0 x* = 7');
  near(tr0.opt[1], 4, 1e-12, 'adım 8 seed 0 y* = 4');
  near(X.r4(tr0.z), 4.4721, 1e-9, 'adım 8 seed 0 z* = 4.4721');
  near(tr0.dv, 4, 1e-12, 'adım 8 seed 0 disk değeri 4');
  verifyClosestIndep(tr0.reg, tr0.P, X.closestPoint(tr0.reg, tr0.P), 'seed 0 adım 8');

  // Seed 0 specs, table, MCQs
  specs(X.step4Specs(e1), 'seed 0 adım 4');
  table(X.step5Table(e2), 'seed 0 adım 5');
  specs(X.step8Specs(tr0), 'seed 0 adım 8');
  Object.entries(sc0.mcqs).forEach(([k, v]) => {
    if (Array.isArray(v)) v.forEach((q, i) => mcq(q, `seed 0 quiz ${i + 1}`));
    else mcq(v, `seed 0 ${k}`);
  });
  ok(sc0.mcqs.quiz.length === 5, 'tuzak testi 5 soru');
  const ansPos = sc0.mcqs.quiz.map((q) => q.ans);
  ok(new Set(ansPos).size > 1, `quiz doğru şık konumları karışık (${ansPos.join(',')})`);
}

// ---------------------------------------------------------------- 2) Adım 7: local/global 1D eğri
{
  const mFull = X.findLocalMaxima(0, 1);
  ok(mFull.length === 3, `[0, 1] 3 local max (got ${mFull.length})`);
  ok(mFull.map((m) => m.label).join(',') === 'A,B,C', '[0, 1] etiketler A,B,C');
  ok(mFull.every((m) => !m.endpoint), '[0, 1] uç noktalar local max değil');
  ok(mFull[0].y < mFull[1].y && mFull[1].y < mFull[2].y, 'f(A) < f(B) < f(C)');
  ok(!mFull[0].global && !mFull[1].global && mFull[2].global, 'yalnız C global');

  const mB = X.findLocalMaxima(0, 0.50);
  ok(mB.length === 2 && mB.find((m) => m.global).label === 'B', '[0, 0.50] B global max');

  const mEnd = X.findLocalMaxima(0, 0.62);
  const gEnd = mEnd.find((m) => m.global);
  ok(gEnd && gEnd.endpoint && gEnd.label === 'sağ uç', '[0, 0.62] sağ uç hem local hem global max');

  const mLeft = X.findLocalMaxima(0.20, 1);
  ok(mLeft.some((m) => m.endpoint && m.label === 'sol uç'), '[0.20, 1] sol uç local max');
  ok(mLeft.find((m) => m.global).label === 'C', '[0.20, 1] C hâlâ global max');
}

// ---------------------------------------------------------------- 3) Etiket yerleştirici (çakışma & sınır)
{
  const bounds = { x0: 37, x1: 321, y0: 19, y1: 305 };
  const sample = [
    { x: 320, y: 20, text: 'P(17, 17)', dx: 12, dy: -12 },
    { x: 318, y: 22, text: 'x*', dx: 12, dy: -12 },
    { x: 315, y: 25, text: 'x+y=24', dx: 6, dy: -12 },
    { x: 40, y: 300, text: 'uygun bölge', dx: 0, dy: 0 },
  ];
  const pl = X.placeLabels(sample, bounds);
  pl.forEach((l, i) => {
    ok(l.cx - l.w / 2 >= bounds.x0 - 0.1 && l.cx + l.w / 2 <= bounds.x1 + 0.1, `etiket ${i} x sınır içinde`);
    ok(l.cy - l.h / 2 >= bounds.y0 - 0.1 && l.cy + l.h / 2 <= bounds.y1 + 0.1, `etiket ${i} y sınır içinde`);
  });
  for (let i = 0; i < pl.length; i++) {
    for (let j = i + 1; j < pl.length; j++) {
      const a = pl[i], b = pl[j];
      const ox = (a.w + b.w) / 2 - Math.abs(a.cx - b.cx);
      const oy = (a.h + b.h) / 2 - Math.abs(a.cy - b.cy);
      ok(!(ox > 0 && oy > 0), `etiket ${i} ve ${j} çakışmıyor`);
    }
  }
}

// ---------------------------------------------------------------- 4) Rastgele seed'ler (en az 300)
const N = +(process.argv[2] || 350);
const locKinds = new Set();
const turnABs = new Set();

for (let i = 1; i <= N; i++) {
  const s = i * 7919;
  const sc = W.scenario(s);
  const tag = `seed ${s}`;
  ok(!sc.def && sc.seed === s, `${tag}: rastgele bayrak`);

  // ex1
  const sol1 = X.closestPoint(sc.ex1.reg, sc.ex1.P);
  ok(sol1.kind === 'edge' && sol1.active.length === 1 && sol1.active[0] === 'line', `${tag} ex1: eğik kenar`);
  near(sol1.q[0], sc.ex1.opt[0], 1e-6, `${tag} ex1 x*`);
  near(sol1.q[1], sc.ex1.opt[1], 1e-6, `${tag} ex1 y*`);
  near(sol1.d, sc.ex1.z, 1e-6, `${tag} ex1 z*`);
  ok(sc.ex1.bestCorner.d - sc.ex1.z >= 0.34, `${tag} ex1: kenar köşeden belirgin yakın`);

  // ex2
  const sol2 = X.closestPoint(sc.ex2.reg, sc.ex2.P);
  ok(sol2.kind === 'interior' && sol2.d === 0 && sol2.active.length === 0, `${tag} ex2: iç nokta`);

  // loc
  locKinds.add(sc.loc.expect);
  const solL = X.closestPoint(sc.ex1.reg, sc.loc.P);
  ok(solL.kind === sc.loc.expect, `${tag} loc türü tutarlı`);

  // turn
  const T8 = sc.turn;
  turnABs.add(`${T8.reg.a},${T8.reg.b}`);
  const sol8 = X.closestPoint(T8.reg, T8.P);
  ok(sol8.kind === 'edge' && sol8.active.length === 1 && sol8.active[0] === 'line', `${tag} turn: eğik kenar`);
  near(sol8.q[0], T8.opt[0], 1e-6, `${tag} turn x*`);
  near(sol8.q[1], T8.opt[1], 1e-6, `${tag} turn y*`);
  near(sol8.d, T8.z, 1e-6, `${tag} turn z*`);
  ok(OR.F(T8.t).isNice(2) && OR.F(T8.opt[0]).isNice(2) && OR.F(T8.opt[1]).isNice(2), `${tag} turn temiz ondalık`);

  // İlk 40 seed'de bağımsız kaba kuvvet + varyasyonel eşitsizlik doğrulaması
  if (i <= 40) {
    verifyClosestIndep(sc.ex1.reg, sc.ex1.P, sol1, `${tag} ex1`);
    verifyClosestIndep(sc.ex1.reg, sc.loc.P, solL, `${tag} loc`);
    verifyClosestIndep(T8.reg, T8.P, sol8, `${tag} turn`);
  }

  // Sayı soruları, tablo, MCQ
  specs(X.step4Specs(sc.ex1), `${tag} adım 4`);
  table(X.step5Table(sc.ex2), `${tag} adım 5`);
  specs(X.step8Specs(T8), `${tag} adım 8`);
  Object.entries(sc.mcqs).forEach(([k, v]) => {
    if (Array.isArray(v)) v.forEach((q, idx) => mcq(q, `${tag} quiz ${idx + 1}`));
    else mcq(v, `${tag} ${k}`);
  });

  if (i <= 25) deterministic(s);
}

ok(locKinds.size === 3, `adım 6 üç türü de üretiyor (${[...locKinds].join(', ')})`);
ok(turnABs.size >= 3, `adım 8 çeşitli (a, b) katsayıları üretiyor (${[...turnABs].join(' | ')})`);

T.done(`${N} seed · loc=[${[...locKinds].join(',')}] · ab=${turnABs.size} çeşit`);
