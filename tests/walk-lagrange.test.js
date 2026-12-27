// Usage: node tests/walk-lagrange.test.js [seedCount]
// js/walks/lagrange.js (4.7.1 adım adım anlatım) için:
//   1) seed 0: Ex 4.23 kontrol sayıları birebir (λ = 0.25, x = 2.4643, y = 2.6071, z = 15.0179, H, PM'ler)
//      + adım 8 seed 0 (min x² + y² − 2x, x + 3y = 16)
//   2) saf geometri ve matematik yardımcıları (tangencyInfo, solveAtB, placeLabels2D)
//   3) >= 350 rastgele seed: bağımsız 3×3 çözücü doğrulaması, T.specs, T.table, T.mcq,
//      ilk 25 seed'de T.deterministic (JSON.stringify — BigInt yok)
const T = require('./walk-kit')('4.7.1', [
  'js/drills/nlp-constrained.js',
  'js/walks/lagrange.js',
]);
const { W, X, ok, near, text, mcq, specs, table, deterministic, done } = T;

ok(W.steps.length === 9, '9 adım');

// ---------------------------------------------------------------- bağımsız 3×3 çözücü (drill çözücüsünü çağırmadan)
function indepLagrange(P, bOverride) {
  const b = bOverride !== undefined ? bOverride : P.b;
  // [ h11  h12  -a1 ] [ x ]   [ -c1 ]
  // [ h12  h22  -a2 ] [ y ] = [ -c2 ]
  // [  a1   a2    0 ] [ λ ]   [  b  ]
  const M = [
    [P.h11, P.h12, -P.a1, -P.c1],
    [P.h12, P.h22, -P.a2, -P.c2],
    [P.a1, P.a2, 0, b],
  ];
  // Gauss-Jordan (kısmi pivotlu)
  for (let col = 0; col < 3; col++) {
    let piv = col;
    for (let r = col + 1; r < 3; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    [M[col], M[piv]] = [M[piv], M[col]];
    const pv = M[col][col];
    for (let j = col; j < 4; j++) M[col][j] /= pv;
    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const f = M[r][col];
      for (let j = col; j < 4; j++) M[r][j] -= f * M[col][j];
    }
  }
  const x = M[0][3], y = M[1][3], lam = M[2][3];
  const z = 0.5 * (P.h11 * x * x + 2 * P.h12 * x * y + P.h22 * y * y) + P.c1 * x + P.c2 * y;
  return { x, y, lam, z };
}

function isNice2(v) {
  return Math.abs(v * 100 - Math.round(v * 100)) < 1e-8;
}

// ---------------------------------------------------------------- 1) Seed 0: Ders notu kontrol sayıları (Ex 4.23)
{
  const sc = W.scenario(0);
  ok(sc.def && sc.seed === 0, 'seed 0 = ders notu');
  const M = sc.main;
  ok(M.notes && M.sense === 'max', 'Ex 4.23 max');
  near(M.lam, 0.25, 1e-12, 'Ex 4.23 λ = 0.25');
  near(M.x, 69 / 28, 1e-12, 'Ex 4.23 x = 2.4643 (tam)');
  near(M.x, 2.4643, 5e-5, 'Ex 4.23 x ≈ 2.4643');
  near(M.y, 73 / 28, 1e-12, 'Ex 4.23 y = 2.6071 (tam)');
  near(M.y, 2.6071, 5e-5, 'Ex 4.23 y ≈ 2.6071');
  near(M.z, 841 / 56, 1e-12, 'Ex 4.23 z = 15.017857 (tam)');
  near(M.z, 15.0179, 5e-5, 'Ex 4.23 z ≈ 15.0179');
  ok(M.h11 === -4 && M.h12 === 1 && M.h22 === -2, 'Ex 4.23 H = [[-4, 1], [1, -2]]');
  ok(M.pm1[0] === -4 && M.pm1[1] === -2 && M.pm2 === 7, 'Ex 4.23 PM: −4, −2, 7');
  near(M.xu[0], 19 / 7, 1e-12, 'Ex 4.23 xu_x = 19/7');
  near(M.xu[1], 20 / 7, 1e-12, 'Ex 4.23 xu_y = 20/7');
  near(M.gu, 11, 1e-12, 'Ex 4.23 g(xu) = 11');

  // Duyarlılık kontrolü (b = 10.1 ve b = 11)
  const s101 = X.solveAtB(M, 10.1);
  near(s101.z, 15.041607142857, 1e-6, 'Ex 4.23 b=10.1 tam z ≈ 15.0416');
  const s11 = X.solveAtB(M, 11);
  near(s11.z - M.z, 0.125, 1e-9, 'Ex 4.23 b=11 gerçek Δz = 0.125');
  near(M.approxDz, 0.25, 1e-12, 'Ex 4.23 b=11 doğrusal Δz ≈ 0.25');

  // Adım 8 seed 0 (notlarda yok)
  const U = sc.turn;
  ok(U.notInNotes && U.sense === 'min', 'Adım 8 seed 0 min (notlarda yok)');
  near(U.lam, 3, 1e-12, 'Adım 8 λ = 3');
  near(U.x, 2.5, 1e-12, 'Adım 8 x = 2.5');
  near(U.y, 4.5, 1e-12, 'Adım 8 y = 4.5');
  near(U.z, 21.5, 1e-12, 'Adım 8 z = 21.5');
  near(U.approxDz, 3, 1e-12, 'Adım 8 approxDz = 3');
  near(U.exactNz, 24.6, 1e-12, 'Adım 8 exactNz = 24.6');

  // Seed 0 tablo, soru ve MCQ kontrolleri
  mcq(sc.s1q, 'seed 0 s1q');
  mcq(sc.s2q, 'seed 0 s2q');
  sc.s3qs.forEach((q, i) => mcq(q, `seed 0 s3q${i + 1}`));
  table(X.s4TableSpec(M), 'seed 0 adım 4 tablo');
  specs(X.solveSpecs(M, false), 'seed 0 adım 5');
  table(X.s6TableSpec(M), 'seed 0 adım 6 tablo');
  mcq(sc.s6q, 'seed 0 s6q');
  specs([X.s7Spec(M)], 'seed 0 adım 7');
  mcq(sc.s8eq, 'seed 0 s8eq');
  specs(X.solveSpecs(U, true), 'seed 0 adım 8');
  mcq(sc.s8opt, 'seed 0 s8opt');
  ok(sc.quiz.length === 5, 'seed 0 5 quiz sorusu');
  sc.quiz.forEach((q, i) => mcq(q, `seed 0 quiz${i + 1}`));
  deterministic(0);
}

// ---------------------------------------------------------------- 2) Saf yardımcılar (tangencyInfo, solveAtB, placeLabels2D)
{
  const M = W.scenario(0).main;
  const tiOpt = X.tangencyInfo(M, M.x, M.y);
  ok(tiOpt.parallel && tiOpt.devDeg < 1e-6, 'optimumda ∇f ∥ ∇g (sapma = 0°)');
  near(tiOpt.dfAlong, 0, 1e-9, 'optimumda doğru boyunca eğim = 0');
  near(tiOpt.ratio, M.lam, 1e-9, 'optimumda ∇f/∇g oranı = λ*');

  const [px, py] = X.pointOnLine(M, 0.05);
  const tiOff = X.tangencyInfo(M, px, py);
  ok(!tiOff.parallel && tiOff.devDeg > 5 && Math.abs(tiOff.dfAlong) > 0.5, 'optimum dışında ∇f ile ∇g paralel değil');

  // Merkez fark türevi: dz*/db = λ*
  const h = 1e-4;
  const dzdb = (X.solveAtB(M, M.b + h).z - X.solveAtB(M, M.b - h).z) / (2 * h);
  near(dzdb, M.lam, 1e-6, 'sayısal türev dz*/db = λ*');

  // placeLabels2D: çakışan aynı çapa noktasından bile çakışmasız ve kutu içi yerleşim
  const box = { x0: 40, x1: 320, y0: 22, y1: 260 };
  const placed = X.placeLabels2D([
    { id: 'a', ax: 150, ay: 120, w: 30, h: 16, prefs: [[0, 0]] },
    { id: 'b', ax: 150, ay: 120, w: 30, h: 16, prefs: [[0, 0]] },
    { id: 'c', ax: 150, ay: 120, w: 30, h: 16, prefs: [[0, 0]] },
  ], box);
  ok(placed.length === 3, 'placeLabels2D 3 etiket döndürür');
  placed.forEach((p) => {
    ok(p.x - p.w / 2 >= box.x0 - 1e-6 && p.x + p.w / 2 <= box.x1 + 1e-6, `placeLabels2D ${p.id} x kutu içinde`);
    ok(p.y - p.h / 2 >= box.y0 - 1e-6 && p.y + p.h / 2 <= box.y1 + 1e-6, `placeLabels2D ${p.id} y kutu içinde`);
  });
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i], b = placed[j];
      const ovX = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
      const ovY = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2);
      ok(!(ovX > 0 && ovY > 0), `placeLabels2D ${a.id} × ${b.id} çakışmaz`);
    }
  }
}

// ---------------------------------------------------------------- 3) Rastgele seed'ler (varsayılan 400)
function checkProblem(P, tag) {
  const ind = indepLagrange(P);
  near(P.x, ind.x, 1e-9, `${tag} x bağımsız`);
  near(P.y, ind.y, 1e-9, `${tag} y bağımsız`);
  near(P.lam, ind.lam, 1e-9, `${tag} λ bağımsız`);
  near(P.z, ind.z, 1e-9, `${tag} z bağımsız`);

  // ∇L = 0 kontrolü
  near(P.h11 * P.x + P.h12 * P.y + P.c1 - P.a1 * P.lam, 0, 1e-9, `${tag} Lx = 0`);
  near(P.h12 * P.x + P.h22 * P.y + P.c2 - P.a2 * P.lam, 0, 1e-9, `${tag} Ly = 0`);
  near(P.b - P.a1 * P.x - P.a2 * P.y, 0, 1e-9, `${tag} Lλ = 0`);

  // Hessian kesinlik kontrolü
  const det = P.h11 * P.h22 - P.h12 * P.h12;
  near(P.pm2, det, 1e-9, `${tag} det H`);
  if (P.sense === 'max') ok(P.h11 < 0 && P.h22 < 0 && det > 0, `${tag} max için H ND`);
  else ok(P.h11 > 0 && P.h22 > 0 && det > 0, `${tag} min için H PD`);

  // Temiz ondalık kontrolü (≤ 2 ondalık)
  ok(isNice2(P.x) && isNice2(P.y) && isNice2(P.lam) && isNice2(P.z) && isNice2(P.approxDz), `${tag} temiz ≤2 ondalık`);

  // Duyarlılık bağımsız kontrol
  const indN = indepLagrange(P, P.b + P.delta);
  near(P.exactNz, indN.z, 1e-9, `${tag} b+Δb tam z`);
  near(P.approxDz, P.lam * P.delta, 1e-9, `${tag} approxDz = λ·Δb`);
  const sB = X.solveAtB(P, P.b + P.delta);
  near(sB.z, indN.z, 1e-9, `${tag} solveAtB(b+Δb)`);

  // Metinler temiz (NaN/kesir yok)
  text([P.fTxt, P.gTxt, P.lxTxt, P.lyTxt, P.llTxt].join(' '), tag);
}

const N = +(process.argv[2] || 400);
let mainMax = 0, mainMin = 0, turnMax = 0, turnMin = 0;

for (let i = 1; i <= N; i++) {
  const s = i * 7919;
  const sc = W.scenario(s);
  const tag = `seed ${s}`;
  ok(!sc.def && sc.seed === s, `${tag} rastgele`);
  checkProblem(sc.main, `${tag} main`);
  checkProblem(sc.turn, `${tag} turn`);

  if (sc.main.sense === 'max') mainMax++; else mainMin++;
  if (sc.turn.sense === 'max') turnMax++; else turnMin++;

  mcq(sc.s1q, `${tag} s1q`);
  mcq(sc.s2q, `${tag} s2q`);
  sc.s3qs.forEach((q, k) => mcq(q, `${tag} s3q${k + 1}`));
  table(X.s4TableSpec(sc.main), `${tag} adım 4 tablo`);
  specs(X.solveSpecs(sc.main, false), `${tag} adım 5`);
  table(X.s6TableSpec(sc.main), `${tag} adım 6 tablo`);
  mcq(sc.s6q, `${tag} s6q`);
  specs([X.s7Spec(sc.main)], `${tag} adım 7`);
  mcq(sc.s8eq, `${tag} s8eq`);
  specs(X.solveSpecs(sc.turn, true), `${tag} adım 8`);
  mcq(sc.s8opt, `${tag} s8opt`);
  sc.quiz.forEach((q, k) => mcq(q, `${tag} quiz${k + 1}`));

  if (i <= 25) deterministic(s);
}

ok(mainMax > 0 && mainMin > 0, `main max/min karışık (max=${mainMax}, min=${mainMin})`);
ok(turnMax > 0 && turnMin > 0, `turn max/min karışık (max=${turnMax}, min=${turnMin})`);

done(`${N} seed (main max=${mainMax}/min=${mainMin}, turn max=${turnMax}/min=${turnMin})`);
