// Usage: node tests/walk-unconstrained.test.js [seedCount]
// js/walks/unconstrained.js (4.6 adım adım anlatım) için:
//   1) seed 0: Ex 4.19, Ex 4.21, Ex 4.22 kontrol sayıları birebir + adım 8 varsayılan sayıları
//   2) adım 6 zigzagRun doğrulaması (a = 1 tek adım; a > 1 ardışık gradyanlar dik ve f kesin azalan)
//   3) >= 350 rastgele seed: bağımsız Hessian / Gradient / Newton doğrulaması, T.specs, T.table, T.mcq,
//      ilk 25 seed'de determinizm
const T = require('./walk-kit')('4.6', [
  'js/drills/nlp-calc.js',
  'js/drills/nlp-search.js',
  'js/walks/unconstrained.js',
]);
const { OR, W, X, ok, near, mcq, specs, table, deterministic, done } = T;

ok(W.steps.length === 9, '9 adım');

// ---------------------------------------------------------------- bağımsız doğrulayıcılar (drill çözücülerini çağırmadan)
const toN = (q) => (typeof q === 'number' ? q : q.toNumber());

// Polinomu ve kısmi türevlerini bağımsız olarak sayısal (tam terim bazlı) değerlendir
function indepEval(p, x, y) {
  let s = 0;
  for (const t of p) s += toN(t.c) * Math.pow(x, t.e[0] || 0) * Math.pow(y, t.e[1] || 0);
  return s;
}
function indepGrad(p, x, y) {
  let gx = 0, gy = 0;
  for (const t of p) {
    const c = toN(t.c), ex = t.e[0] || 0, ey = t.e[1] || 0;
    if (ex > 0) gx += c * ex * Math.pow(x, ex - 1) * Math.pow(y, ey);
    if (ey > 0) gy += c * ey * Math.pow(x, ex) * Math.pow(y, ey - 1);
  }
  return [gx, gy];
}
function indepHess(p, x, y) {
  let hxx = 0, hxy = 0, hyy = 0;
  for (const t of p) {
    const c = toN(t.c), ex = t.e[0] || 0, ey = t.e[1] || 0;
    if (ex > 1) hxx += c * ex * (ex - 1) * Math.pow(x, ex - 2) * Math.pow(y, ey);
    if (ex > 0 && ey > 0) hxy += c * ex * ey * Math.pow(x, ex - 1) * Math.pow(y, ey - 1);
    if (ey > 1) hyy += c * ey * (ey - 1) * Math.pow(x, ex) * Math.pow(y, ey - 2);
  }
  return [[hxx, hxy], [hxy, hyy]];
}

// Bağımsız 1 gradient iterasyonu
function indepGradStep(H, c, c0, v0, sense) {
  const h = H.map((r) => r.map(toN));
  const cv = c.map(toN);
  const v = v0.map(toN);
  const g = [h[0][0] * v[0] + h[0][1] * v[1] + cv[0], h[1][0] * v[0] + h[1][1] * v[1] + cv[1]];
  const d = sense === 'max' ? g : [-g[0], -g[1]];
  const gDotD = g[0] * d[0] + g[1] * d[1];
  const dHd = d[0] * (h[0][0] * d[0] + h[0][1] * d[1]) + d[1] * (h[1][0] * d[0] + h[1][1] * d[1]);
  const t = -gDotD / dHd;
  const nv = [v[0] + t * d[0], v[1] + t * d[1]];
  const gEnd = [h[0][0] * nv[0] + h[0][1] * nv[1] + cv[0], h[1][0] * nv[0] + h[1][1] * nv[1] + cv[1]];
  const f = (p) => 0.5 * (p[0] * (h[0][0] * p[0] + h[0][1] * p[1]) + p[1] * (h[1][0] * p[0] + h[1][1] * p[1])) + cv[0] * p[0] + cv[1] * p[1] + toN(c0);
  return { g, d, t, nv, gEnd, fv: f(v), fnv: f(nv) };
}

// Bağımsız 1 Newton adımı (2 değişken)
function indepNewtonStep(p, x0) {
  const [x, y] = x0.map(toN);
  const g = indepGrad(p, x, y);
  const H = indepHess(p, x, y);
  const det = H[0][0] * H[1][1] - H[0][1] * H[1][0];
  const dx = [-(H[1][1] * g[0] - H[0][1] * g[1]) / det, -(H[0][0] * g[1] - H[1][0] * g[0]) / det];
  const nx = [x + dx[0], y + dx[1]];
  const gEnd = indepGrad(p, nx[0], nx[1]);
  return { g, H, det, dx, nx, gEnd };
}

// ---------------------------------------------------------------- 1) Seed 0: Ders notu kontrol sayıları
{
  const sc = W.scenario(0);
  ok(sc.def && sc.seed === 0, 'seed 0 = ders notu');

  // Example 4.19: f = x² − x²y + (y + 1)²
  const H = sc.hess;
  ok(H.notes && H.pts.length === 3, 'Ex 4.19 3 durağan nokta');
  const exp419 = [
    { x: 0, y: -1, h11: 4, h12: 0, h22: 2, det: 8, kind: 'min' },
    { x: 2, y: 1, h11: 0, h12: -4, h22: 2, det: -16, kind: 'saddle' },
    { x: -2, y: 1, h11: 0, h12: 4, h22: 2, det: -16, kind: 'saddle' },
  ];
  exp419.forEach((e, i) => {
    const q = H.pts[i];
    near(toN(q.p[0]), e.x, 1e-9, `Ex 4.19 pt${i} x`);
    near(toN(q.p[1]), e.y, 1e-9, `Ex 4.19 pt${i} y`);
    near(toN(q.h[0][0]), e.h11, 1e-9, `Ex 4.19 pt${i} fxx`);
    near(toN(q.h[0][1]), e.h12, 1e-9, `Ex 4.19 pt${i} fxy`);
    near(toN(q.h[1][1]), e.h22, 1e-9, `Ex 4.19 pt${i} fyy`);
    near(toN(q.det), e.det, 1e-9, `Ex 4.19 pt${i} det`);
    ok(q.kind === e.kind, `Ex 4.19 pt${i} kind=${e.kind}`);
  });

  // Example 4.21: max −(x1 − 3)² − (x2 − 2)², v0 = (1, 1)
  const G = sc.grad;
  const gIt = G.run.its[0];
  ok(G.notes && G.sense === 'max', 'Ex 4.21 max');
  near(toN(gIt.g[0]), 4, 1e-9, 'Ex 4.21 ∇f1 = 4');
  near(toN(gIt.g[1]), 2, 1e-9, 'Ex 4.21 ∇f2 = 2');
  near(toN(gIt.t), 0.5, 1e-9, 'Ex 4.21 t0 = 0.5');
  near(toN(gIt.nv[0]), 3, 1e-9, 'Ex 4.21 v1 x1 = 3');
  near(toN(gIt.nv[1]), 2, 1e-9, 'Ex 4.21 v1 x2 = 2');
  near(toN(G.run.gEnd[0]), 0, 1e-9, 'Ex 4.21 ∇f(v1)1 = 0');
  near(toN(G.run.gEnd[1]), 0, 1e-9, 'Ex 4.21 ∇f(v1)2 = 0');
  near(toN(gIt.fnv), 0, 1e-9, 'Ex 4.21 z = 0');

  // Example 4.22: min (x + 1)⁴ + xy + (y + 1)⁴, x0 = (0, 1)
  const N = sc.newtonEx;
  const nIt = N.run.its[0];
  ok(N.notes && N.sense === 'min', 'Ex 4.22 min');
  near(toN(nIt.g[0]), 5, 1e-9, 'Ex 4.22 ∇x = 5');
  near(toN(nIt.g[1]), 32, 1e-9, 'Ex 4.22 ∇y = 32');
  near(toN(nIt.H[0][0]), 12, 1e-9, 'Ex 4.22 H11 = 12');
  near(toN(nIt.H[0][1]), 1, 1e-9, 'Ex 4.22 H12 = 1');
  near(toN(nIt.H[1][1]), 48, 1e-9, 'Ex 4.22 H22 = 48');
  near(toN(N.detH), 575, 1e-9, 'Ex 4.22 det H = 575');
  near(toN(nIt.dx[0]), -0.3617, 1e-4, 'Ex 4.22 Δx ≈ −0.3617');
  near(toN(nIt.dx[1]), -0.6591, 1e-4, 'Ex 4.22 Δy ≈ −0.6591');
  near(toN(nIt.nx[0]), -0.3617, 1e-4, 'Ex 4.22 x1 ≈ −0.3617');
  near(toN(nIt.nx[1]), 0.3409, 1e-4, 'Ex 4.22 y1 ≈ 0.3409');

  // Adım 8 seed 0 (notlarda yok)
  const TG = sc.turnGrad, tgIt = TG.run.its[0];
  ok(TG.sense === 'min' && TG.notInNotes, 'Adım 8 seed 0 grad min');
  near(toN(tgIt.g[0]), 6, 1e-9, 'Adım 8 grad ∇f1 = 6');
  near(toN(tgIt.g[1]), 6, 1e-9, 'Adım 8 grad ∇f2 = 6');
  near(toN(tgIt.t), 0.25, 1e-9, 'Adım 8 grad t0 = 0.25');
  near(toN(tgIt.nv[0]), 2.5, 1e-9, 'Adım 8 grad v1 x1 = 2.5');
  near(toN(tgIt.nv[1]), 0.5, 1e-9, 'Adım 8 grad v1 x2 = 0.5');

  const TN = sc.turnNewton, tnIt = TN.run.its[0];
  ok(TN.sense === 'min' && TN.notInNotes, 'Adım 8 seed 0 Newton min');
  near(toN(tnIt.g[0]), -6, 1e-9, 'Adım 8 Newton ∇f1 = −6');
  near(toN(tnIt.g[1]), -2, 1e-9, 'Adım 8 Newton ∇f2 = −2');
  near(toN(tnIt.dx[0]), 2, 1e-9, 'Adım 8 Newton Δx1 = 2');
  near(toN(tnIt.dx[1]), -1, 1e-9, 'Adım 8 Newton Δx2 = −1');
  near(toN(tnIt.nx[0]), 2, 1e-9, 'Adım 8 Newton x1 = 2');
  near(toN(tnIt.nx[1]), 1, 1e-9, 'Adım 8 Newton x2 = 1');
  near(toN(TN.run.gEnd[0]), 0, 1e-9, 'Adım 8 Newton ∇f(x1)1 = 0');
  near(toN(TN.run.gEnd[1]), 0, 1e-9, 'Adım 8 Newton ∇f(x1)2 = 0');

  // Seed 0 specs / tables / mcqs
  mcq(sc.s1q, 'seed 0 s1q');
  mcq(sc.s3q, 'seed 0 s3q');
  mcq(sc.s6q, 'seed 0 s6q');
  mcq(sc.hessStatQ, 'seed 0 hessStatQ');
  sc.hessClassQs.forEach((q, i) => mcq(q, `seed 0 hessClassQ${i}`));
  table(X.hessTableSpec(sc.hess), 'seed 0 adım 2 tablo');
  specs(X.gradStepSpecs(sc.grad, true), 'seed 0 adım 5');
  mcq(sc.gradStopQ, 'seed 0 adım 5 durma');
  table(X.newtonTableSpec(sc.newtonEx), 'seed 0 adım 7 tablo');
  specs(X.newtonStepSpecs(sc.newtonEx), 'seed 0 adım 7 sorular');
  specs(X.gradStepSpecs(sc.turnGrad, false), 'seed 0 adım 8 grad');
  mcq(sc.turnGradStopQ, 'seed 0 adım 8 grad durma');
  table(X.newtonTableSpec(sc.turnNewton), 'seed 0 adım 8 Newton tablo');
  specs(X.newtonStepSpecs(sc.turnNewton), 'seed 0 adım 8 Newton');
  ok(sc.quiz.length === 5, '5 quiz sorusu');
  sc.quiz.forEach((q, i) => mcq(q, `seed 0 quiz${i}`));
}

// ---------------------------------------------------------------- 2) Adım 6: Zigzag
{
  const z1 = X.zigzagRun(1, 5);
  ok(z1.pts.length === 2, 'zigzag a=1: 1 adımda biter');
  near(z1.pts[1][0], 0, 1e-9, 'zigzag a=1 x1=0');
  near(z1.pts[1][1], 0, 1e-9, 'zigzag a=1 x2=0');

  for (const a of [2, 4, 6, 8, 10]) {
    const zg = X.zigzagRun(a, 6);
    ok(zg.pts.length === 7, `zigzag a=${a}: 6 iterasyon`);
    for (let i = 0; i < 6; i++) {
      ok(zg.fvals[i + 1] < zg.fvals[i], `zigzag a=${a} it${i}: f kesin azalır`);
      const g0 = zg.grads[i], g1 = zg.grads[i + 1];
      near(g0[0] * g1[0] + g0[1] * g1[1], 0, 1e-7, `zigzag a=${a} it${i}: ardışık gradyanlar dik`);
    }
  }
}

// ---------------------------------------------------------------- 3) Rastgele seed'ler (>= 350)
const COUNT = +(process.argv[2] || 360);
let gradMax = 0, gradMin = 0, newtMax = 0, newtMin = 0;

function checkHess(H, tag) {
  ok(H.pts.length >= 2, `${tag}: en az 2 durağan nokta`);
  H.pts.forEach((q, i) => {
    const px = toN(q.p[0]), py = toN(q.p[1]);
    const g = indepGrad(H.f, px, py);
    near(g[0], 0, 1e-8, `${tag} pt${i} fx=0`);
    near(g[1], 0, 1e-8, `${tag} pt${i} fy=0`);
    const hm = indepHess(H.f, px, py);
    near(toN(q.h[0][0]), hm[0][0], 1e-8, `${tag} pt${i} H11`);
    near(toN(q.h[0][1]), hm[0][1], 1e-8, `${tag} pt${i} H12`);
    near(toN(q.h[1][1]), hm[1][1], 1e-8, `${tag} pt${i} H22`);
    const det = hm[0][0] * hm[1][1] - hm[0][1] * hm[1][0];
    near(toN(q.det), det, 1e-8, `${tag} pt${i} det`);
    const expKind = det < 0 ? 'saddle' : hm[0][0] > 0 ? 'min' : 'max';
    ok(q.kind === expKind, `${tag} pt${i} kind=${expKind}`);
  });
}

function checkGrad(G, tag) {
  const it = G.run.its[0];
  const ind = indepGradStep(G.H, G.c, G.c0, G.v0, G.sense);
  near(toN(it.g[0]), ind.g[0], 1e-8, `${tag} g1`);
  near(toN(it.g[1]), ind.g[1], 1e-8, `${tag} g2`);
  near(toN(it.t), ind.t, 1e-8, `${tag} t*`);
  ok(ind.t > 0, `${tag} t* > 0`);
  near(toN(it.nv[0]), ind.nv[0], 1e-8, `${tag} v1 x1`);
  near(toN(it.nv[1]), ind.nv[1], 1e-8, `${tag} v1 x2`);
  near(toN(G.run.gEnd[0]), ind.gEnd[0], 1e-8, `${tag} gEnd1`);
  near(toN(G.run.gEnd[1]), ind.gEnd[1], 1e-8, `${tag} gEnd2`);
  // Diklik: ∇f(v1) · d = 0
  near(ind.gEnd[0] * ind.d[0] + ind.gEnd[1] * ind.d[1], 0, 1e-7, `${tag} ∇f(v1) ⊥ d`);
  ok(G.sense === 'max' ? ind.fnv > ind.fv : ind.fnv < ind.fv, `${tag} f iyileşti`);
}

function checkNewton(N, tag) {
  const st = N.run.its[0];
  const ind = indepNewtonStep(N.f, N.x0);
  near(toN(st.g[0]), ind.g[0], 1e-8, `${tag} g1`);
  near(toN(st.g[1]), ind.g[1], 1e-8, `${tag} g2`);
  near(toN(st.H[0][0]), ind.H[0][0], 1e-8, `${tag} H11`);
  near(toN(st.H[0][1]), ind.H[0][1], 1e-8, `${tag} H12`);
  near(toN(st.H[1][1]), ind.H[1][1], 1e-8, `${tag} H22`);
  near(toN(N.detH), ind.det, 1e-8, `${tag} det`);
  near(toN(st.dx[0]), ind.dx[0], 1e-8, `${tag} dx1`);
  near(toN(st.dx[1]), ind.dx[1], 1e-8, `${tag} dx2`);
  near(toN(st.nx[0]), ind.nx[0], 1e-8, `${tag} nx1`);
  near(toN(st.nx[1]), ind.nx[1], 1e-8, `${tag} nx2`);
  if (N.type === 'quad') {
    near(ind.gEnd[0], 0, 1e-8, `${tag} kuadratik tek adım ∇f1=0`);
    near(ind.gEnd[1], 0, 1e-8, `${tag} kuadratik tek adım ∇f2=0`);
  }
}

for (let i = 1; i <= COUNT; i++) {
  const s = i * 7919;
  const sc = W.scenario(s);
  const tag = `seed ${s}`;
  ok(!sc.def && sc.seed === s, `${tag}: rastgele`);

  checkHess(sc.hess, `${tag} hess`);
  checkGrad(sc.grad, `${tag} grad`);
  checkNewton(sc.newtonEx, `${tag} newtonEx`);
  checkGrad(sc.turnGrad, `${tag} turnGrad`);
  checkNewton(sc.turnNewton, `${tag} turnNewton`);

  if (sc.turnGrad.sense === 'max') gradMax++; else gradMin++;
  if (sc.turnNewton.sense === 'max') newtMax++; else newtMin++;

  table(X.hessTableSpec(sc.hess), `${tag} adım 2 tablo`);
  mcq(sc.hessStatQ, `${tag} adım 2 statQ`);
  sc.hessClassQs.forEach((q, j) => mcq(q, `${tag} adım 2 clsQ${j}`));
  specs(X.gradStepSpecs(sc.grad, true), `${tag} adım 5`);
  mcq(sc.gradStopQ, `${tag} adım 5 durma`);
  table(X.newtonTableSpec(sc.newtonEx), `${tag} adım 7 tablo`);
  specs(X.newtonStepSpecs(sc.newtonEx), `${tag} adım 7`);
  specs(X.gradStepSpecs(sc.turnGrad, false), `${tag} adım 8 grad`);
  mcq(sc.turnGradStopQ, `${tag} adım 8 grad durma`);
  table(X.newtonTableSpec(sc.turnNewton), `${tag} adım 8 Newton tablo`);
  specs(X.newtonStepSpecs(sc.turnNewton), `${tag} adım 8 Newton`);
  sc.quiz.forEach((q, j) => mcq(q, `${tag} quiz${j}`));

  if (i <= 25) deterministic(s);
}

ok(gradMax > 0 && gradMin > 0, `turnGrad max/min karışık (${gradMax}/${gradMin})`);
ok(newtMax > 0 && newtMin > 0, `turnNewton max/min karışık (${newtMax}/${newtMin})`);

done(`${COUNT} seed (grad ${gradMax}/${gradMin}, newton ${newtMax}/${newtMin})`);
