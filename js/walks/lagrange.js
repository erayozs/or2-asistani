/* Adım adım interaktif anlatım — 4.7.1 Lagrange Multipliers (ders notu s. 75–77, Winston 11.8).
   OR.registerWalk({ topic: '4.7.1', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Example 4.23: max −2x² − y² + xy + 8x + 3y, 3x + y = 10) ve adım 8 için min x² + y² − 2x, x + 3y = 16;
   başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar (≤ 2 ondalık).
   Çözücü yeniden yazılmaz: OR.drills['lagrange'].lagrangeSolve çağrı anında kullanılır;
   dönen senaryo nesnesi JSON-serileştirilebilir düz sayılardan oluşur (BigInt yok).
   Saf kısım Node'da test edilir: tests/walk-lagrange.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    mi, dec, f2, num, near, clamp, trap, mcq, placePair, lineInBox, contour,
    $, kick, frac, mountQ, mountMcq, chain, qslots, mountQuiz, mountTable,
    fitW, onResize, plane, drag, injectStyle, mountWalk,
  } = K;

  const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
  const r2 = (x) => Math.round(x * 100) / 100 + 0;

  // Yuvarlama hatasında asla tetiklenmeyen güvenli tuzak (T.specs'te ±3·tol kontrolünü de geçer)
  function safeTrap(ans, bad, specTol, trapTol, msg) {
    const gap = 3.5 * (specTol || 0.005) + trapTol + 0.015;
    if (!Number.isFinite(bad) || Math.abs(bad - ans) <= gap) return null;
    return trap(ans, bad, trapTol, msg);
  }

  // ------------------------------------------------------------------ biçimlendirme (saf)
  function fmtTerm(coef, sym, first) {
    if (Math.abs(coef) < 1e-12) return '';
    const neg = coef < 0;
    const mag = Math.abs(coef);
    const numStr = sym && Math.abs(mag - 1) < 1e-12 ? '' : dec(mag, 4);
    if (first) return `${neg ? '−' : ''}${numStr}${sym}`;
    return `${neg ? ' − ' : ' + '}${numStr}${sym}`;
  }

  // f(x, y) = (h11/2)x² + (h22/2)y² + h12·xy + c1·x + c2·y
  function fmtQuad2(h11, h12, h22, c1, c2) {
    const parts = [
      [h11 / 2, 'x<sup>2</sup>'],
      [h22 / 2, 'y<sup>2</sup>'],
      [h12, 'xy'],
      [c1, 'x'],
      [c2, 'y'],
    ];
    let out = '';
    parts.forEach(([v, s]) => {
      if (Math.abs(v) > 1e-12) out += fmtTerm(v, s, !out);
    });
    return out || '0';
  }

  function fmtLin2(a1, a2) {
    let out = '';
    if (Math.abs(a1) > 1e-12) out += fmtTerm(a1, 'x', !out);
    if (Math.abs(a2) > 1e-12) out += fmtTerm(a2, 'y', !out);
    return out || '0';
  }

  // c_x·x + c_y·y + c_0 + c_lam·λ = 0  (Ex 4.23 sırası: −4x + y + 8 − 3λ = 0)
  function fmtGradEq(cx, cy, c0, clam) {
    let out = '';
    [[cx, 'x'], [cy, 'y'], [c0, ''], [clam, 'λ']].forEach(([v, s]) => {
      if (Math.abs(v) > 1e-12) out += fmtTerm(v, s, !out);
    });
    return (out || '0') + ' = 0';
  }

  // x = x0 + xLam·λ veya y = y0 + yLam·λ (ondalık, kesir yok)
  function fmtOfLam(v0, vLam) {
    let out = '';
    if (Math.abs(v0) > 1e-12) out += fmtTerm(v0, '', !out);
    if (Math.abs(vLam) > 1e-12) out += fmtTerm(vLam, 'λ', !out);
    return out || '0';
  }

  // ------------------------------------------------------------------ matematik yardımcıları (saf)
  function evalF(P, x, y) {
    return 0.5 * (P.h11 * x * x + 2 * P.h12 * x * y + P.h22 * y * y) + P.c1 * x + P.c2 * y;
  }

  function gradF(P, x, y) {
    return [P.h11 * x + P.h12 * y + P.c1, P.h12 * x + P.h22 * y + P.c2];
  }

  function evalG(P, x, y) {
    return P.a1 * x + P.a2 * y;
  }

  // b sağ tarafına göre tam çözüm (x*(b), y*(b), λ*(b), z*(b))
  function solveAtB(P, bVal) {
    const lam = (bVal - P.gu) / P.denom;
    const x = P.xu[0] + P.v[0] * lam;
    const y = P.xu[1] + P.v[1] * lam;
    const z = P.zu + 0.5 * P.denom * lam * lam;
    return { b: bVal, x, y, lam, z };
  }

  // Çizim kutusu içinde kısıt doğrusunun uçları [pA, pB] (soldan sağa) ve parametre t ∈ [0, 1]
  function lineSeg(P) {
    const { x0, x1, y0, y1 } = P.box;
    const seg = lineInBox(P.a1, P.a2, P.b, x0, x1, y0, y1);
    if (!seg) return null;
    const [pA, pB] = seg[0][0] <= seg[1][0] ? seg : [seg[1], seg[0]];
    const dx = pB[0] - pA[0], dy = pB[1] - pA[1];
    const len2 = dx * dx + dy * dy;
    const tOpt = len2 > 1e-12 ? ((P.x - pA[0]) * dx + (P.y - pA[1]) * dy) / len2 : 0.5;
    return { pA, pB, tOpt: clamp(tOpt, 0, 1) };
  }

  function pointOnLine(P, t) {
    const s = lineSeg(P);
    if (!s) return [P.x, P.y];
    const tc = clamp(t, 0, 1);
    return [s.pA[0] + tc * (s.pB[0] - s.pA[0]), s.pA[1] + tc * (s.pB[1] - s.pA[1])];
  }

  // Adım 2: (x, y) noktasında ∇f, ∇g, doğru boyunca eğim ve paralellik açısı
  function tangencyInfo(P, x, y) {
    const gf = gradF(P, x, y);
    const gg = [P.a1, P.a2];
    const normG = Math.hypot(gg[0], gg[1]);
    const normF = Math.hypot(gf[0], gf[1]);
    // Doğru boyunca sağa-aşağı birim teğet vektörü (a1·tx + a2·ty = 0)
    const tx = gg[1] / normG, ty = -gg[0] / normG;
    const dfAlong = gf[0] * tx + gf[1] * ty;
    const dotFG = gf[0] * gg[0] + gf[1] * gg[1];
    const crossFG = gf[0] * gg[1] - gf[1] * gg[0];
    const angleDeg = normF > 1e-12 ? (Math.atan2(Math.abs(crossFG), dotFG) * 180) / Math.PI : 0;
    const devDeg = Math.min(angleDeg, 180 - angleDeg);
    const ratio = dotFG / (normG * normG);
    return { gf, gg, normF, normG, tx, ty, dfAlong, angleDeg, devDeg, ratio, parallel: devDeg < 1.5 };
  }

  // Adım 1 & 2 SVG: 2B etiketlerin birbirleriyle ve kenarlarla çakışmaması (saf geometri)
  function placeLabels2D(items, box) {
    const placed = [];
    const pad = 6;
    const hits = (r) => placed.some((p) => (
      r.x - r.w / 2 - pad < p.x + p.w / 2 && r.x + r.w / 2 + pad > p.x - p.w / 2
      && r.y - r.h / 2 - pad < p.y + p.h / 2 && r.y + r.h / 2 + pad > p.y - p.h / 2
    ));
    const clampBox = (cx, cy, w, h) => ({
      x: clamp(cx, box.x0 + w / 2, box.x1 - w / 2),
      y: clamp(cy, box.y0 + h / 2, box.y1 - h / 2),
      w,
      h,
    });
    const dirs = [[0, -1], [0, 1], [1, 0], [-1, 0], [0.8, -0.8], [-0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]];
    items.forEach((it) => {
      const cands = [];
      (it.prefs || []).forEach(([dx, dy]) => cands.push(clampBox(it.ax + dx, it.ay + dy, it.w, it.h)));
      [22, 36, 52, 70].forEach((rad) => dirs.forEach(([ux, uy]) => cands.push(clampBox(it.ax + ux * rad, it.ay + uy * rad, it.w, it.h))));
      // Son çare: ızgara tarama
      for (let gy = box.y0 + it.h / 2; gy <= box.y1 - it.h / 2; gy += 18) {
        for (let gx = box.x0 + it.w / 2; gx <= box.x1 - it.w / 2; gx += 32) {
          cands.push({ x: gx, y: gy, w: it.w, h: it.h });
        }
      }
      const chosen = cands.find((c) => !hits(c)) || cands[0];
      placed.push(Object.assign({ id: it.id }, chosen));
    });
    return placed;
  }

  // ------------------------------------------------------------------ problem kurucu (drill çözücüsüyle)
  function computeBox(x, y, xu, a1, a2, b, fixedBox) {
    if (fixedBox) return fixedBox;
    const cx = (x + xu[0]) / 2;
    const cy = (y + xu[1]) / 2;
    const dx = Math.abs(x - xu[0]), dy = Math.abs(y - xu[1]);
    const span = Math.max(4, Math.ceil(Math.max(dx, dy) * 2.6 + 2.4));
    const half = span / 2;
    let x0 = Math.floor(cx - half);
    let y0 = Math.floor(cy - half);
    if (x0 < 0 && x0 > -1.5 && x > 0.6 && xu[0] > 0.3) x0 = 0;
    if (y0 < 0 && y0 > -1.5 && y > 0.6 && xu[1] > 0.3) y0 = 0;
    const s = Math.max(4, Math.ceil(Math.max(x + 1.2 - x0, xu[0] + 0.8 - x0, y + 1.2 - y0, xu[1] + 0.8 - y0, span)));
    const x1 = x0 + s;
    const y1 = y0 + s;
    const step = s <= 6 ? 1 : s <= 12 ? 2 : 3;
    return { x0, x1, y0, y1, xt: step, yt: step };
  }

  function buildProblem(o) {
    const F = OR.F;
    const [h11, h12, h22] = [o.H[0][0], o.H[0][1], o.H[1][1]];
    const [c1, c2] = o.c;
    const [a1, a2] = o.a;
    const b = o.b;

    // Drill çözücüsünü çağrı anında kullan (OR.drills['lagrange'].lagrangeSolve)
    const HF = [[F(h11), F(h12)], [F(h12), F(h22)]];
    const cF = [F(c1), F(c2)];
    const aF = [[F(a1), F(a2)]];
    const bF = [F(b)];
    const sol = OR.drills.lagrange.lagrangeSolve(HF, cF, aF, bF);
    if (!sol) return null;

    const xF = sol.x[0], yF = sol.x[1], lamF = sol.lam[0];
    const detF = HF[0][0].mul(HF[1][1]).sub(HF[0][1].mul(HF[1][0]));
    if (detF.isZero()) return null;

    // H⁻¹ = (1/det) [[h22, −h12], [−h12, h11]]
    const inv00 = HF[1][1].div(detF), inv01 = HF[0][1].neg().div(detF), inv11 = HF[0][0].div(detF);
    // x_u = −H⁻¹ c,  v = H⁻¹ a  ⇒  x(λ) = x_u + v·λ
    const xu0F = inv00.mul(cF[0]).add(inv01.mul(cF[1])).neg();
    const xu1F = inv01.mul(cF[0]).add(inv11.mul(cF[1])).neg();
    const v0F = inv00.mul(aF[0][0]).add(inv01.mul(aF[0][1]));
    const v1F = inv01.mul(aF[0][0]).add(inv11.mul(aF[0][1]));
    const guF = aF[0][0].mul(xu0F).add(aF[0][1].mul(xu1F));
    const denomF = aF[0][0].mul(v0F).add(aF[0][1].mul(v1F));

    const evalExact = (xf, yf) => HF[0][0].mul(xf).mul(xf).div(2)
      .add(HF[0][1].mul(xf).mul(yf))
      .add(HF[1][1].mul(yf).mul(yf).div(2))
      .add(cF[0].mul(xf))
      .add(cF[1].mul(yf));
    const zF = evalExact(xF, yF);
    const zuF = evalExact(xu0F, xu1F);

    // Temizlik kontrolleri (not örneği hariç ≤ 2 ondalık)
    if (!o.notes) {
      if (![xF, yF, lamF, zF].every((q) => q.isNice(2))) return null;
    }

    // Duyarlılık adımı için uygun Δb seç
    const candDeltas = o.deltaPref !== undefined ? [o.deltaPref] : [1, 0.5, 2, -1];
    let delta = null, approxDzF = null, exactNzF = null;
    for (const d of candDeltas) {
      const dF = F(d);
      const ap = lamF.mul(dF);
      if (!ap.isNice(2) || Math.abs(ap.toNumber()) < 0.2) continue;
      const nSol = OR.drills.lagrange.lagrangeSolve(HF, cF, aF, [F(b).add(dF)]);
      if (!nSol) continue;
      const nz = evalExact(nSol.x[0], nSol.x[1]);
      if (!o.notes && !nz.isNice(2) && o.strictDelta) continue;
      delta = d;
      approxDzF = ap;
      exactNzF = nz;
      break;
    }
    if (delta === null) return null;

    const x = xF.toNumber(), y = yF.toNumber(), lam = lamF.toNumber(), z = zF.toNumber();
    const xu = [xu0F.toNumber(), xu1F.toNumber()];
    const v = [v0F.toNumber(), v1F.toNumber()];
    const gu = guF.toNumber(), denom = denomF.toNumber(), zu = zuF.toNumber();
    const pm2 = detF.toNumber();
    const box = computeBox(x, y, xu, a1, a2, b, o.fixedBox);

    const P = {
      sense: o.sense,
      notes: !!o.notes,
      notInNotes: !!o.notInNotes,
      h11, h12, h22, c1, c2, a1, a2, b,
      x, y, lam, z,
      xNice: xF.isNice(2),
      yNice: yF.isNice(2),
      lamNice: lamF.isNice(2),
      zNice: zF.isNice(2),
      xu, v, gu, denom, zu,
      pm1: [h11, h22],
      pm2,
      delta,
      approxDz: approxDzF.toNumber(),
      exactNz: exactNzF.toNumber(),
      exactDz: exactNzF.sub(zF).toNumber(),
      fTxt: fmtQuad2(h11, h12, h22, c1, c2),
      gTxt: fmtLin2(a1, a2),
      lxTxt: fmtGradEq(h11, h12, c1, -a1),
      lyTxt: fmtGradEq(h12, h22, c2, -a2),
      llTxt: `${dec(b)} − ${a1 === 1 ? '' : dec(a1)}x − ${a2 === 1 ? '' : dec(a2)}y = 0`,
      box,
    };
    const seg = lineSeg(P);
    if (!seg || seg.tOpt < 0.18 || seg.tOpt > 0.82) return null;
    P.tOpt = seg.tOpt;
    return P;
  }

  function notesExample() {
    return buildProblem({
      sense: 'max',
      H: [[-4, 1], [1, -2]],
      c: [8, 3],
      a: [3, 1],
      b: 10,
      notes: true,
      deltaPref: 1,
      fixedBox: { x0: 0, x1: 5, y0: 0, y1: 5, xt: 1, yt: 1 },
    });
  }

  function turnSeed0() {
    return buildProblem({
      sense: 'min',
      H: [[2, 0], [0, 2]],
      c: [-2, 0],
      a: [1, 3],
      b: 16,
      notInNotes: true,
      deltaPref: 1,
      strictDelta: true,
    });
  }

  function genProblem(rng, sensePref) {
    const H_MAX = [
      [[-2, 0], [0, -2]],
      [[-4, 0], [0, -2]],
      [[-2, 0], [0, -4]],
      [[-4, 1], [1, -2]],
      [[-2, 1], [1, -4]],
      [[-4, 2], [2, -2]],
      [[-2, 2], [2, -4]],
      [[-4, -1], [-1, -2]],
      [[-2, 1], [1, -2]],
      [[-6, 2], [2, -2]],
    ];
    const H_MIN = H_MAX.map((M) => M.map((row) => row.map((v) => -v)));
    for (let t = 0; t < 4000; t++) {
      const sense = sensePref || rng.pick(['max', 'min']);
      const H = rng.pick(sense === 'max' ? H_MAX : H_MIN);
      const c = [rng.int(-6, 10), rng.int(-6, 10)];
      const a = [rng.int(1, 3), rng.int(1, 3)];
      if (a[0] === 1 && a[1] === 1 && rng.chance(0.5)) continue;
      const b = rng.int(4, 16);
      const P = buildProblem({ sense, H, c, a, b, strictDelta: false });
      if (!P) continue;
      if (P.x <= 0.4 || P.x >= 8 || P.y <= 0.4 || P.y >= 8) continue;
      if (Math.abs(P.x - P.y) < 0.25) continue;
      if (Math.abs(P.lam) < 0.25 || Math.abs(P.lam) > 8) continue;
      if (Math.abs(P.z) > 80) continue;
      const distU = Math.hypot(P.x - P.xu[0], P.y - P.xu[1]);
      if (distU < 0.45 || distU > 4.5) continue;
      if (P.xu[0] < P.box.x0 + 0.35 || P.xu[0] > P.box.x1 - 0.35) continue;
      if (P.xu[1] < P.box.y0 + 0.35 || P.xu[1] > P.box.y1 - 0.35) continue;
      return P;
    }
    throw new Error('Lagrange scenario generation failed');
  }

  // ------------------------------------------------------------------ saf MCQ ve soru üreteçleri
  function s1Mcq(r, P) {
    const isMax = P.sense === 'max';
    const gu = dec(P.gu, 2), bv = dec(P.b, 2);
    return mcq(r,
      `Kısıtsız ${isMax ? 'tepe' : 'çukur'} noktası x<sub>u</sub> = (${dec(P.xu[0], 2)}, ${dec(P.xu[1], 2)}) neden bu problemin çözümü olamaz?`,
      [
        `Kısıtı sağlamıyor: ${P.gTxt} = ${gu} ≠ ${bv}; yalnızca doğru üzerindeki noktalar geçerlidir`,
        `Bu noktada ∇f sıfır değildir`,
        `Kısıt doğrusu üzerinde f'nin değeri her zaman daha ${isMax ? 'büyüktür' : 'küçüktür'}`,
        `f fonksiyonu bu noktada tanımlı değildir`,
      ],
      0,
      `Kısıtsız optimumda ∇f(x<sub>u</sub>) = 0 ama ${P.gTxt} = ${gu} ≠ ${bv}. Eşitlik kısıtlı problemde yalnızca ${P.gTxt} = ${bv} doğrusu üzerindeki adaylar kabul edilir.`,
      {
        1: `Tam tersine, kısıtsız optimum ∇f = 0 noktasıdır; sorun kısıt eşitliğini bozmasıdır.`,
        2: `Kısıt ekleyince amaç değeri kısıtsız optimumdan daha iyi olamaz (${isMax ? 'en fazla eşit ya da daha küçük' : 'en az eşit ya da daha büyük'}).`,
        3: `f bir polinomdur, her (x, y) noktasında tanımlıdır; sorun ${P.gTxt} = ${bv} eşitliğinin sağlanmamasıdır.`,
      });
  }

  function s2Mcq(r, P) {
    const isMax = P.sense === 'max';
    return mcq(r,
      `Kısıt doğrusu üzerindeki bir P noktasında ∇f ile ∇g <b>paralel değilse</b> ne olur?`,
      [
        `∇f'nin doğru boyunca sıfırdan farklı bir bileşeni vardır; doğru üstünde hareket ederek f daha da ${isMax ? 'artırılabilir' : 'azaltılabilir'} (P optimum değildir)`,
        `P kesinlikle global optimumdur`,
        `Kısıt doğrusu dışına çıkmak gerekir`,
        `λ sıfıra eşittir`,
      ],
      0,
      `∇f'nin doğruya teğet bileşeni sıfır değilse o yönde (min'de ters yönde) yürüyerek f iyileştirilir. İyileşme ancak ∇f doğruya dik, yani ∇g'ye paralel olduğunda (∇f = λ∇g) durur.`,
      {
        1: `Optimumda ∇f ile ∇g paralel olmak zorundadır; paralel değillerse daha iyi bir komşu nokta vardır.`,
        2: `Doğru üzerinde kalarak bile f'yi iyileştiren bir yön bulunur.`,
        3: `λ = 0 olması ∇f = 0 (kısıtsız durağan nokta) demektir; paralel olmamakla aynı şey değildir.`,
      });
  }

  function s3Mcqs(r, P) {
    const gPar = `(${P.gTxt})`;
    const bS = dec(P.b);
    const gNeg = `${P.a1 === 1 ? '' : dec(P.a1)}x + ${P.a2 === 1 ? '' : dec(P.a2)}y`;
    const wrongExp = `− ${P.a1 === 1 ? '' : dec(P.a1)}x + ${P.a2 === 1 ? '' : dec(P.a2)}y`;
    const q1 = mcq(r,
      `Bu problem için ders notlarının işaret düzeniyle (L = f + λ(b − g)) doğru <b>Lagrangian</b> hangisidir?`,
      [
        `L(x, y, λ) = ${P.fTxt} + λ(${bS} − ${P.a1 === 1 ? '' : dec(P.a1)}x − ${P.a2 === 1 ? '' : dec(P.a2)}y)`,
        `L(x, y, λ) = ${P.fTxt} + λ(${gNeg} − ${bS})`,
        `L(x, y, λ) = ${P.fTxt} + λ(${bS} ${wrongExp})`,
        `L(x, y, λ) = (${P.fTxt}) · λ(${bS} − ${gPar})`,
      ],
      0,
      `L = f + λ(b − g) = ${P.fTxt} + λ(${bS} − (${P.gTxt})). Parantez açılınca g'nin her iki terimi de eksi işareti alır.`,
      {
        1: `Bu g − b düzenidir. Notlar b − g kullanır; aksi hâlde λ'nın işareti ters döner ve yorumu (−λ) olur.`,
        2: `Parantez hatası! −(${P.gTxt}) açılınca ikinci terim de eksi olur.`,
        3: `Lagrangian çarpım değil, amaç fonksiyonu ile λ(b − g) teriminin toplamıdır.`,
      });

    const q2 = mcq(r,
      `L(x, y, λ) = f(x, y) + λ[b − g(x, y)] fonksiyonunda <b>∂L/∂λ = 0</b> koşulu neyi verir?`,
      [
        `b − g(x, y) = 0, yani eşitlik kısıtının kendisini (g(x, y) = b)`,
        `∇f(x, y) = 0 kısıtsız optimallik koşulunu`,
        `λ = 0 koşulunu`,
        `Hessian determinantının sıfır olmasını`,
      ],
      0,
      `f ve g içinde λ olmadığı için ∂L/∂λ = b − g(x, y) çıkar. Bunu sıfırlamak doğrudan g(x, y) = b kısıtını geri verir.`,
      {
        1: `∇f = 0 yalnız λ = 0 olduğunda ∂L/∂x = ∂L/∂y = 0'dan gelir.`,
        2: `λ'nın türevi λ değil, λ'nın katsayısı olan [b − g(x, y)]'dir.`,
        3: `∂L/∂λ birinci dereceden bir türevdir, Hessian'la ilgisi yoktur.`,
      });
    return [q1, q2];
  }

  // Adım 4: Üç denklemin katsayı tablosu (saf)
  function s4TableSpec(P) {
    const tol = 1e-6;
    const cell = (ans, aria, traps, hint) => ({
      ans, tol, show: dec(ans), aria, traps: (traps || []).filter(Boolean), hint,
    });
    const d1 = safeTrap(P.h11, P.h11 / 2, tol, 0.01, 'Kareli terimin türevinde 2 çarpanını unuttun: ∂(a·x²)/∂x = 2a·x.');
    const d2 = safeTrap(P.h22, P.h22 / 2, tol, 0.01, 'Kareli terimin türevinde 2 çarpanını unuttun: ∂(a·y²)/∂y = 2a·y.');
    const l1Sign = safeTrap(-P.a1, P.a1, tol, 0.01, 'İşaret hatası: λ(b − g) teriminin x türevi −a₁·λ olur.');
    const l2Sign = safeTrap(-P.a2, P.a2, tol, 0.01, 'İşaret hatası: λ(b − g) teriminin y türevi −a₂·λ olur.');
    const g1Sign = safeTrap(-P.a1, P.a1, tol, 0.01, 'L_λ = b − g = 0 biçiminde b pozitif olduğundan g terimleri eksi gelir.');
    const g2Sign = safeTrap(-P.a2, P.a2, tol, 0.01, 'L_λ = b − g = 0 biçiminde b pozitif olduğundan g terimleri eksi gelir.');
    return {
      head: ['Denklem', 'x', 'y', 'λ', 'Sabit'],
      rows: [
        [
          '<b>L<sub>x</sub> = 0</b>',
          cell(P.h11, 'Lx denkleminde x katsayısı', [d1], '∂f/∂x içindeki x katsayısı (x² teriminin türevi 2·katsayı·x).'),
          cell(P.h12, 'Lx denkleminde y katsayısı', [safeTrap(P.h12, -P.h12, tol, 0.01, 'xy teriminin x türevi doğrudan katsayının kendisidir (işaretine dikkat).')], 'f içindeki xy teriminin x türevi y katsayısını verir (xy yoksa 0).'),
          cell(-P.a1, 'Lx denkleminde lambda katsayısı', [l1Sign, safeTrap(-P.a1, -P.a2, tol, 0.01, 'Bu y\'nin kısıt katsayısı; burada x\'in kısıt katsayısı gerekir.')], '∂[λ(b − g)]/∂x = −λ·∂g/∂x.'),
          cell(P.c1, 'Lx denkleminde sabit terim', [safeTrap(P.c1, -P.c1, tol, 0.01, 'Eşitliğin sol tarafındaki işareti koru: ax + by + c − dλ = 0.')], 'f içindeki doğrusal x teriminin katsayısı.'),
        ],
        [
          '<b>L<sub>y</sub> = 0</b>',
          cell(P.h12, 'Ly denkleminde x katsayısı', [safeTrap(P.h12, -P.h12, tol, 0.01, 'xy teriminin y türevi doğrudan katsayının kendisidir.')], 'f içindeki xy teriminin y türevi x katsayısını verir (xy yoksa 0).'),
          cell(P.h22, 'Ly denkleminde y katsayısı', [d2], '∂f/∂y içindeki y katsayısı (y² teriminin türevi 2·katsayı·y).'),
          cell(-P.a2, 'Ly denkleminde lambda katsayısı', [l2Sign, safeTrap(-P.a2, -P.a1, tol, 0.01, 'Bu x\'in kısıt katsayısı; burada y\'nin kısıt katsayısı gerekir.')], '∂[λ(b − g)]/∂y = −λ·∂g/∂y.'),
          cell(P.c2, 'Ly denkleminde sabit terim', [safeTrap(P.c2, -P.c2, tol, 0.01, 'Eşitliğin sol tarafındaki işareti koru.')], 'f içindeki doğrusal y teriminin katsayısı.'),
        ],
        [
          '<b>L<sub>λ</sub> = 0</b>',
          cell(-P.a1, 'L_lambda denkleminde x katsayısı', [g1Sign], 'b − g(x, y) = 0 içinde x terimi eksi işaretlidir.'),
          cell(-P.a2, 'L_lambda denkleminde y katsayısı', [g2Sign], 'b − g(x, y) = 0 içinde y terimi eksi işaretlidir.'),
          '0',
          dec(P.b),
        ],
      ],
      hint: 'Kırmızı hücreleri kontrol et: L = f + λ(b − g) için her satır c_x·x + c_y·y + c_λ·λ + sabit = 0 biçimindedir.',
    };
  }

  // Adım 5 (ve Adım 8): Sistemi çözme sayı soruları (saf)
  function solveSpecs(P, includeDelta) {
    const tolL = 0.006;
    const tolXY = P.notes ? 0.006 : 0.005;
    const tolZ = P.notes ? 0.01 : 0.006;
    const shL = dec(P.lam, P.lamNice ? 2 : 4);
    const shX = dec(P.x, P.xNice ? 2 : 4);
    const shY = dec(P.y, P.yNice ? 2 : 4);
    const shZ = dec(P.z, P.zNice ? 2 : 4);
    const rNote = P.notes ? ' (4 ondalığa yuvarlanmış)' : '';

    const list = [
      {
        label: '① Lagrange çarpanı λ* =',
        aria: 'Lagrange çarpanı lambda',
        ans: P.lam, tol: tolL, show: shL,
        sol: `λ* = ${shL}`,
        ok: `λ* = ${shL}`,
        hint: 'x(λ) ve y(λ) ifadelerini kısıt denklemine koyup λ için çöz.',
        traps: [
          safeTrap(P.lam, -P.lam, tolL, 0.01, 'İşaret ters! L = f + λ(b − g) düzeninde b − g türevi −λ·∇g verir.'),
        ].filter(Boolean),
      },
      {
        label: `② x* =${P.notes ? ' <span class="w-note">(4 ondalık)</span>' : ''}`,
        aria: 'optimal x değeri',
        ans: P.x, tol: tolXY, show: shX,
        sol: `x* = ${shX}${rNote}`,
        ok: `x* = ${shX}`,
        hint: 'Bulduğun λ* değerini x(λ) ifadesinde yerine koy.',
        traps: [
          safeTrap(P.x, P.y, tolXY, 0.01, 'Bu y* değeri; x ve y\'yi karıştırmış olabilirsin.'),
          safeTrap(P.x, P.xu[0], tolXY, 0.01, 'Bu kısıtsız optimumun x koordinatı; λ* terimini eklemeyi unutma.'),
        ].filter(Boolean),
      },
      {
        label: `③ y* =${P.notes ? ' <span class="w-note">(4 ondalık)</span>' : ''}`,
        aria: 'optimal y değeri',
        ans: P.y, tol: tolXY, show: shY,
        sol: `y* = ${shY}${rNote}`,
        ok: `y* = ${shY}`,
        hint: 'Bulduğun λ* değerini y(λ) ifadesinde ya da kısıt denkleminde yerine koy.',
        traps: [
          safeTrap(P.y, P.x, tolXY, 0.01, 'Bu x* değeri; x ve y\'yi karıştırmış olabilirsin.'),
          safeTrap(P.y, P.xu[1], tolXY, 0.01, 'Bu kısıtsız optimumun y koordinatı; λ* terimini eklemeyi unutma.'),
        ].filter(Boolean),
      },
      {
        label: `④ Amaç değeri z* = f(x*, y*) =${P.notes ? ' <span class="w-note">(4 ondalık)</span>' : ''}`,
        aria: 'optimal amaç değeri z',
        ans: P.z, tol: tolZ, show: shZ,
        sol: `z* = f(${shX}, ${shY}) = ${shZ}${rNote}`,
        ok: `z* = ${shZ}`,
        hint: 'x* ve y* değerlerini amaç fonksiyonu f(x, y) içine koy.',
        traps: [
          safeTrap(P.z, P.zu, tolZ, 0.01, 'Bu kısıtsız optimumdaki f değeri; kısıt üzerindeki (x*, y*) noktasını kullan.'),
        ].filter(Boolean),
      },
    ];

    if (includeDelta) {
      const bNew = r4(P.b + P.delta);
      const tolD = 0.006;
      const shD = dec(P.approxDz, 2);
      list.push({
        label: `⑤ Sağ taraf b = ${dec(P.b)} değerinden ${dec(bNew)} değerine değişirse (Δb = ${dec(P.delta)}), doğrusal yaklaşımla <b>Δz ≈ λ*·Δb</b> =`,
        aria: 'yaklaşık amaç değeri değişimi delta z',
        ans: P.approxDz, tol: tolD, show: shD,
        sol: `Δz ≈ λ*·Δb = ${shL} · (${dec(P.delta)}) = ${shD}`,
        ok: `Δz ≈ ${shD} (gerçek değişim ${dec(P.exactDz, 4)})`,
        hint: 'Lagrange çarpanı yorumunu kullan: Δz ≈ λ* · Δb.',
        traps: [
          safeTrap(P.approxDz, -P.approxDz, tolD, 0.01, 'İşaret ters! Δb ile λ* çarpımının işaretine dikkat et.'),
          safeTrap(P.approxDz, P.z + P.approxDz, tolD, 0.01, 'Yeni toplam z* değerini yazdın; soru yalnızca değişimi (Δz) soruyor.'),
        ].filter(Boolean),
      });
    }
    return list;
  }

  // Adım 6: Hessian & principal minor tablosu (saf)
  function s6TableSpec(P) {
    const tol = 1e-6;
    const c = (ans, aria, traps, hint) => ({
      ans, tol, show: dec(ans), aria, traps: (traps || []).filter(Boolean), hint,
    });
    return {
      head: ['Büyüklük', 'Formül', 'Değer'],
      rows: [
        ['H<sub>11</sub> = f<sub>xx</sub>', '∂²f / ∂x²', c(P.h11, 'H11 ikinci türevi', [safeTrap(P.h11, P.h11 / 2, tol, 0.01, 'x² teriminin ikinci türevi 2·katsayıdır.')], 'L_x içindeki x katsayısının kendisidir.')],
        ['H<sub>12</sub> = H<sub>21</sub> = f<sub>xy</sub>', '∂²f / ∂x∂y', c(P.h12, 'H12 karma ikinci türev', [], 'f içindeki xy teriminin katsayısıdır (xy yoksa 0).')],
        ['H<sub>22</sub> = f<sub>yy</sub>', '∂²f / ∂y²', c(P.h22, 'H22 ikinci türevi', [safeTrap(P.h22, P.h22 / 2, tol, 0.01, 'y² teriminin ikinci türevi 2·katsayıdır.')], 'L_y içindeki y katsayısının kendisidir.')],
        ['2. principal minor (det H)', 'H<sub>11</sub>·H<sub>22</sub> − H<sub>12</sub>²', c(P.pm2, 'ikinci principal minor determinant', [safeTrap(P.pm2, P.h11 * P.h22 + P.h12 * P.h12, tol, 0.01, 'Determinantta çapraz çarpım çıkarılır: H₁₁·H₂₂ − H₁₂².')], 'Köşegen çarpımından H₁₂² çıkar: H₁₁·H₂₂ − H₁₂².')],
      ],
      hint: 'Hessian girdilerini ve 2. principal minor (det H) değerini yeniden hesapla.',
    };
  }

  function s6Mcq(r, P) {
    const isMax = P.sense === 'max';
    const pm1Txt = `${dec(P.h11)} ve ${dec(P.h22)} ${isMax ? '< 0' : '> 0'}`;
    return mcq(r,
      `Hessian sonuçlarına göre (1. principal minor'lar ${pm1Txt}; 2. principal minor = ${dec(P.pm2)} &gt; 0) bulunan durağan nokta hakkında ne söylenebilir?`,
      [
        `f kesin ${isMax ? 'concave' : 'convex'} ve kısıt doğrusal olduğu için bulunan nokta kesinlikle global ${isMax ? 'maksimumdur' : 'minimumdur'}`,
        `Yalnızca λ* ≠ 0 olduğu için optimumdur; Hessian kontrolüne gerek yoktur`,
        `Hessian indefinite olduğu için nokta eyer (saddle) noktasıdır`,
        `Lagrange yöntemi hiçbir zaman global optimallik garanti edemez`,
      ],
      0,
      `H ${isMax ? 'negative' : 'positive'} definite ⇒ f ${isMax ? 'concave' : 'convex'}. Kısıt doğrusal olduğu için L(x, y, λ*) da ${isMax ? 'concave' : 'convex'} olur ⇒ durağan nokta global ${isMax ? 'maksimumdur' : 'minimumdur'}.`,
      {
        1: `λ* ≠ 0 olması optimallik kanıtı değildir; kısıt üzerinde yanlış türde bir ekstremum (ör. max sorusunda min) da olabilir.`,
        2: `2. principal minor (${dec(P.pm2)}) pozitif olduğu için H indefinite değil, ${isMax ? 'negative' : 'positive'} definite'tir.`,
        3: `f ${isMax ? 'concave' : 'convex'} ve kısıtlar doğrusal ise durağan nokta global ${isMax ? 'maksimumu' : 'minimumu'} garanti eder.`,
      });
  }

  // Adım 7: Duyarlılık sayı sorusu (saf)
  function s7Spec(P) {
    const tol = 0.006;
    const bNew = r4(P.b + P.delta);
    const sh = dec(P.approxDz, 2);
    return {
      label: `Sağ taraf b = ${dec(P.b)} değerinden ${dec(bNew)} değerine çıkarsa (Δb = ${dec(P.delta)}), <b>λ* = ${dec(P.lam, P.lamNice ? 2 : 4)}</b> yorumuna göre optimal değer z* yaklaşık ne kadar değişir (Δz)?`,
      aria: 'duyarlılık yaklaşık delta z',
      ans: P.approxDz, tol, show: sh,
      sol: `Δz ≈ λ*·Δb = ${dec(P.lam, P.lamNice ? 2 : 4)} · (${dec(P.delta)}) = ${sh}`,
      ok: `Δz ≈ ${sh} (gerçek değişim: ${dec(P.exactDz, 4)})`,
      hint: 'λ*, sağ taraf b bir birim arttığında z* değerinin değişim hızıdır: Δz ≈ λ*·Δb.',
      traps: [
        safeTrap(P.approxDz, -P.approxDz, tol, 0.01, 'İşaret ters! L = f + λ(b − g) düzeninde Δz ≈ +λ*·Δb.'),
        safeTrap(P.approxDz, P.z + P.approxDz, tol, 0.01, 'Yeni toplam z* değerini yazdın; soru yalnızca değişimi (Δz) soruyor.'),
      ].filter(Boolean),
    };
  }

  // Adım 8: Sıra sende L_x = 0 seçme sorusu ve optimallik sorusu (saf)
  function s8McqEq(r, T) {
    const good = T.lxTxt;
    const wrongSign = fmtGradEq(T.h11, T.h12, T.c1, T.a1);
    const wrongHalf = fmtGradEq(T.h11 / 2, T.h12, T.c1, -T.a1);
    const wrongSwap = fmtGradEq(T.h11, T.h12, T.c1, -T.a2);
    const cands = [
      { txt: wrongSign, why: 'İşaret hatası: L = f + λ(b − g) olduğu için −g türevi −a₁·λ verir.' },
      { txt: wrongHalf, why: 'x² teriminin türevinde 2 çarpanını unuttun.' },
      { txt: wrongSwap, why: 'λ katsayısı y\'nin değil, x\'in kısıt katsayısı (−a₁) olmalıdır.' },
      { txt: fmtGradEq(T.h11, T.h12, -T.c1, -T.a1), why: 'Sabit terimin (∂(c₁x)/∂x) işareti değişmez.' },
      { txt: fmtGradEq(T.h11, T.h12, T.c1, 0), why: 'Kısıttan gelen −a₁·λ terimini eklemeyi unuttun.' },
    ];
    const opts = [good];
    const why = {};
    for (const c of cands) {
      if (!opts.includes(c.txt) && opts.length < 4) {
        why[opts.length] = c.why;
        opts.push(c.txt);
      }
    }
    return mcq(r,
      `Önce <b>L<sub>x</sub> = 0</b> denklemini doğru kuralım. Hangisi doğrudur?`,
      opts,
      0,
      `∂f/∂x − λ·∂g/∂x = 0 ⇒ <b>${good}</b>.`,
      why);
  }

  function s8McqOpt(r, T) {
    const isMax = T.sense === 'max';
    return mcq(r,
      `Bulduğun durağan nokta (${dec(T.x, 2)}, ${dec(T.y, 2)}) neden bu problemin global ${isMax ? 'maksimumudur' : 'minimumudur'}?`,
      [
        `Hessian'ın 1. principal minor'ları (${dec(T.h11)}, ${dec(T.h22)}) ${isMax ? '< 0' : '> 0'} ve det H = ${dec(T.pm2)} &gt; 0 ⇒ f ${isMax ? 'concave' : 'convex'}, kısıt da doğrusal`,
        `λ* = ${dec(T.lam, 2)} sıfırdan farklı çıktığı için`,
        `Tüm eşitlik kısıtlı problemlerde her durağan nokta global optimumdur`,
        `z* = ${dec(T.z, 2)} değeri kısıtsız optimumdan daha iyi olduğu için`,
      ],
      0,
      `H ${isMax ? 'negative' : 'positive'} definite ⇒ f ${isMax ? 'concave' : 'convex'} ve kısıt doğrusal ⇒ Lagrange durağan noktası global ${isMax ? 'maksimumdur' : 'minimumdur'}.`,
      {
        1: `λ* ≠ 0 olması optimallik kanıtı değildir; ikinci türev (Hessian) kontrolü gerekir.`,
        2: `Yanlış! Nonconvex fonksiyonlarda durağan nokta eyer noktası ya da ters ekstremum olabilir.`,
        3: `Kısıt eklemek amaç değerini kısıtsız optimumdan daha iyi yapamaz.`,
      });
  }

  // Adım 9: 5 soruluk tuzak testi (saf)
  function genQuiz(r, M, T) {
    // 1) İşaret düzeni tuzağı
    const a1 = M.a1, a2 = M.a2;
    const q1 = mcq(r,
      `Ders notlarındaki <b>L(x, λ) = f(x) + λ[b − g(x)]</b> biçiminde kısıt <b>${M.gTxt} = ${dec(M.b)}</b> ise, ∂L/∂x = 0 denkleminde λ terimi nasıl yer alır?`,
      [
        `−${a1 === 1 ? '' : dec(a1)}λ (kısıtın x katsayısı eksi işaretle)`,
        `+${a1 === 1 ? '' : dec(a1)}λ (kısıtın x katsayısı artı işaretle)`,
        `−${a2 === 1 ? '' : dec(a2)}λ (kısıtın y katsayısı eksi işaretle)`,
        `+${dec(M.b)}λ (sağ taraf b katsayısıyla)`,
      ],
      0,
      `λ[b − (${M.gTxt})] teriminin x'e göre türevi −${a1 === 1 ? '' : dec(a1)}λ olur (∂f/∂x − λ·∂g/∂x = 0).`,
      {
        1: `g − b biçimindeki işaret bu! Notlar b − g kullanır; türev eksi gelir.`,
        2: `Bu ∂L/∂y içindeki λ katsayısıdır; ∂L/∂x için g'nin x türevi alınır.`,
        3: `b sabit olduğu için ∂(λb)/∂x = 0'dır; b türevde kaybolur.`,
      });
    // Eğer a1 === a2 ise şık 2 çakışmasın diye kontrol et:
    if (a1 === a2) {
      q1.opts[q1.opts.indexOf(`−${a2 === 1 ? '' : dec(a2)}λ (kısıtın y katsayısı eksi işaretle)`)] = `−${dec(a1 + 1)}λ`;
    }

    // 2) Eşitlik kapsamı ve λ işareti
    const q2 = mcq(r,
      `Lagrange multiplier yöntemi hangi tür kısıtlar için kullanılır ve eşitlik kısıtında λ'nın işareti ne olabilir?`,
      [
        `Yalnızca eşitlik kısıtları (g(x) = b) için; λ işaretsizdir (pozitif, negatif ya da 0 olabilir)`,
        `Tüm ≤ ve ≥ kısıtları için; λ her zaman ≥ 0 olmalıdır`,
        `Yalnızca eşitlik kısıtları için; max probleminde λ mutlaka ≥ 0 olmalıdır`,
        `Yalnızca kısıtsız problemler için; λ her zaman 0'dır`,
      ],
      0,
      `Lagrange yöntemi eşitlik kısıtlı (veya aktif kabul edilen) kısıtları çözer; eşitlik kısıtında λ serbesttir (urs). Eşitsizlikler (≤ / ≥) ve işaret kısıtları KKT'nin (4.7.2) konusudur.`,
      {
        1: `≤ ve ≥ kısıtları için KKT koşulları (complementary slackness + işaret kısıtları) gerekir.`,
        2: `Eşitlik kısıtında b artınca optimum düşebilir de artabilir de; bu yüzden λ işaretsizdir (urs).`,
        3: `Kısıtsız problemlerde λ yoktur, doğrudan ∇f = 0 çözülür.`,
      });

    // 3) Stationary point yetmez
    const q3 = mcq(r,
      `Bir <b>max f(x, y)</b>, s.t. g(x, y) = b probleminde (x*, y*, λ*) noktası ∇L = 0 koşulunu sağlıyor. Bu noktanın global maksimum olduğunu garanti etmek için hangisi <b>yeterlidir</b>?`,
      [
        `f concave (Hessian negative definite/semidefinite) ve kısıt g(x, y) = b doğrusal olması`,
        `λ* &gt; 0 çıkması`,
        `f convex (Hessian positive definite) ve kısıt doğrusal olması`,
        `x* &gt; 0 ve y* &gt; 0 olması`,
      ],
      0,
      `Notlar: (x*, λ*) L'nin durağan noktası ve x*, L(x, λ*)'ın kısıtsız maksimumu ise optimumdur. Pratikte max için f concave + doğrusal kısıt yeterlidir.`,
      {
        1: `λ* > 0 olması optimallik kanıtı değildir (ör. max x² + y², x + y = 4 probleminde (2, 2) için λ = 4 > 0 ama nokta minimumdur!).`,
        2: `Convex f ve doğrusal kısıt global minimumu garanti eder, maksimumu değil.`,
        3: `Değişkenlerin pozitif olması fonksiyonun eğriliği (concavity) hakkında bilgi vermez.`,
      });

    // 4) λ yorumu (sayısal)
    const lamV = T.lam;
    const dB = 0.2;
    const dz = r4(lamV * dB);
    const wrong1 = r4(lamV);
    const wrong2 = r4(-dz);
    const wrong3 = r4(lamV * 2);
    const opts4 = [
      `Yaklaşık ${dz > 0 ? '+' : ''}${dec(dz, 3)} değişir`,
      `Yaklaşık ${wrong1 > 0 ? '+' : ''}${dec(wrong1, 3)} değişir`,
      `Yaklaşık ${wrong2 > 0 ? '+' : ''}${dec(wrong2, 3)} değişir`,
      `Yaklaşık ${wrong3 > 0 ? '+' : ''}${dec(wrong3, 3)} değişir`,
    ];
    const q4 = mcq(r,
      `Bir eşitlik kısıtlı NLP'de optimal çarpan <b>λ* = ${dec(lamV, 2)}</b> bulundu. Sağ taraf b <b>0.2</b> birim artarsa (Δb = 0.2), optimal amaç değeri z* nasıl değişir?`,
      opts4,
      0,
      `λ* = dz*/db (birim artış başına değişim hızı). Küçük Δb = 0.2 için Δz* ≈ λ*·Δb = ${dec(lamV, 2)} · 0.2 = ${dec(dz, 3)}.`,
      {
        1: `λ* birim artış (Δb = 1) hızıdır; Δb = 0.2 ile çarpmalı ve bunun doğrusal bir yaklaşım olduğunu unutmamalısın.`,
        2: `L = f + λ(b − g) düzeninde Δz* ≈ +λ*·Δb'dir; işareti ters çevirme.`,
        3: `0.2 ile çarpmak yerine 2 ile çarptın.`,
      });

    // 5) Geometri & sınırlama
    const q5 = mcq(r,
      `Lagrange yönteminin geometrik anlamı ve pratik sınırlaması aşağıdakilerden hangisidir?`,
      [
        `Optimumda ∇f = λ∇g (gradyanlar paralel); durağanlık denklemleri doğrusal veya çok basit değilse çözmesi zorlaşır`,
        `Optimumda ∇f ile ∇g diktir (∇f · ∇g = 0); her NLP'yi tek adımda analitik çözer`,
        `Optimumda her zaman ∇f = 0 olur; yalnızca 2 değişkenli problemlerde çalışır`,
        `Optimum her zaman kısıt doğrusunun eksenleri kestiği köşededir`,
      ],
      0,
      `Geometrik olarak eş-değer eğrisi kısıta teğettir, yani ∇f ∥ ∇g (∇f = λ∇g). Notlardaki sınırlama: ∇L = 0 sistemi doğrusal ya da çok basit değilse çözümü orijinal problemi aramaktan bile zor olabilir.`,
      {
        1: `∇f ve ∇g dik değil, paraleldir (ikisi de kısıta diktir!). Ayrıca karmaşık sistemlerde analitik çözüm zorlaşır.`,
        2: `∇f = 0 yalnızca kısıt bağlayıcı değilmiş gibi tesadüfen kısıtsız optimum kısıtın üstündeyse olur; yöntem n değişkene genellenir.`,
        3: `Köşede olma özelliği LP'ye aittir; NLP'de optimum kısıt üzerinde herhangi bir iç noktada olabilir.`,
      });

    return [q1, q2, q3, q4, q5];
  }

  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const main = def ? notesExample() : genProblem(r);
    const turn = def ? turnSeed0() : genProblem(r);
    return {
      seed,
      def,
      main,
      turn,
      s1q: s1Mcq(rs, main),
      s2q: s2Mcq(rs, main),
      s3qs: s3Mcqs(rs, main),
      s6q: s6Mcq(rs, main),
      s8eq: s8McqEq(rs, turn),
      s8opt: s8McqOpt(rs, turn),
      quiz: genQuiz(rs, main, turn),
    };
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'Kısıt üzerinde yürü', sc: true, nt: true },
    { t: 'Teğetlik: ∇f = λ∇g', sc: true, nt: true },
    { t: 'Lagrangian kur', sc: true, nt: true },
    { t: 'Üç denklem', sc: true, nt: true },
    { t: 'Sistemi çöz', sc: true, nt: true },
    { t: 'Gerçekten optimum mu?', sc: true, nt: true },
    { t: 'λ ne söyler?', sc: true, nt: true },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .lg-legend { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 12.5px; color: var(--muted); justify-content: center; margin: 6px 0 2px; }
    .lg-dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; vertical-align: -1px; margin-right: 4px; }
    .lg-ln { display: inline-block; width: 16px; height: 0; border-top: 2.5px solid currentColor; vertical-align: 3px; margin-right: 4px; }
    .lg-eqbox { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 14px; margin: 10px 0; font-family: var(--mono); font-size: 14px; line-height: 1.7; overflow-x: auto; }
    .lg-badge { display: inline-block; padding: 2px 9px; border-radius: 999px; font: 600 12px var(--mono); background: var(--good-soft); color: var(--good); }
    .lg-badge.warn { background: var(--warn-soft); color: var(--warn); }
    .lg-partinfo { background: var(--bg); border: 1px solid var(--line); border-radius: 9px; padding: 9px 12px; margin-top: 8px; font-size: 14px; min-height: 44px; }
    .lg-fwrap { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 4px 6px; white-space: normal; font-size: 19px; line-height: 1.5; }
    .lg-sub { font-size: 13px; color: var(--muted); }
    .lg-arrow-lbl { font-family: var(--mono); font-weight: 700; font-size: 12px; }
  `;

  // Yardımcı: 2D eş-değer eğrileri seviyelerini hesapla (optimum + kısıtsız optimum etrafında)
  function contourLevels(P, currentZ) {
    const zOpt = P.z, zU = P.zu;
    const span = Math.max(2, Math.abs(zU - zOpt) * 6);
    const s = P.sense === 'max' ? -1 : 1; // max için zU > zOpt, konturlar aşağı doğru azalır
    const lvls = [zOpt];
    [0.2, 0.55, 1.0, 1.6, 2.4, 3.5].forEach((k) => lvls.push(zU + s * span * 0.25 * k));
    if (Number.isFinite(currentZ)) lvls.push(currentZ);
    return lvls;
  }

  function arrowHead(x1, y1, x2, y2, color) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 6) return '';
    const ux = dx / len, uy = dy / len, sz = 8;
    const ax = x2 - ux * sz - uy * (sz * 0.48), ay = y2 - uy * sz + ux * (sz * 0.48);
    const bx = x2 - ux * sz + uy * (sz * 0.48), by = y2 - uy * sz - ux * (sz * 0.48);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${(x2 - ux * 3).toFixed(1)}" y2="${(y2 - uy * 3).toFixed(1)}" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/><polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}" fill="${color}"/>`;
  }

  /* ---------------- 1 · Kısıt üzerinde yürü (sezgi) */
  function s1(el, sc) {
    const P = sc.main;
    const isMax = P.sense === 'max';
    let t = P.tOpt > 0.5 ? 0.16 : 0.84;

    el.innerHTML = `${kick('Sezgi · Eşitlik kısıtlı optimizasyon')}<h2>Kısıt doğrusu üzerinde en iyi noktayı ara</h2>
    <p><b>${P.sense}</b> f(x, y) = ${P.fTxt}, kısıt: <b>${P.gTxt} = ${dec(P.b)}</b>${P.notes ? ' (Örnek 4.23: x = TV dk, y = radyo dk, bütçe $10 000)' : ''}. Noktayı doğru boyunca sürükle (ya da kaydırıcıyı oynat); f(x, y) değerinin en ${isMax ? 'yüksek' : 'düşük'} olduğu yeri bul.</p>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c1" role="img" aria-label="Kısıt doğrusu ve eş-değer eğrileri"></svg></div>
      <div class="lg-legend">
        <span><i class="lg-ln" style="color:var(--acc)"></i>Kısıt: ${P.gTxt} = ${dec(P.b)}</span>
        <span><i class="lg-ln" style="color:var(--c-conf)"></i>Seçili eş-değer eğrisi</span>
        <span><i class="lg-dot" style="background:var(--bad)"></i>Kısıtsız ${isMax ? 'tepe' : 'çukur'} x<sub>u</sub></span>
      </div>
      <div class="w-row" style="margin-top:8px">
        <label style="flex:1;min-width:190px;font-size:13.5px">Doğru boyunca konum: <b>(<span id="v1xy"></span>)</b>
          <input type="range" id="r1" min="0" max="1" step="0.005" value="${t.toFixed(3)}" aria-label="kısıt doğrusu üzerindeki nokta konumu">
        </label>
        <button class="btn ghost sm" id="b1opt" type="button">Optimuma git</button>
      </div>
      <div class="w-kpi" id="k1"></div>
      <div id="st1"></div>
    </div>
    <div id="m1"></div>`;

    const svgEl = $(el, '#c1');
    const slider = $(el, '#r1');
    let pl = null;

    function draw() {
      const [px, py] = pointOnLine(P, t);
      const fv = evalF(P, px, py);
      const gv = evalG(P, px, py);
      const nearOpt = Math.hypot(px - P.x, py - P.y) < 0.14;

      $(el, '#v1xy').textContent = `${dec(px, 2)}, ${dec(py, 2)}`;
      slider.value = t.toFixed(3);

      pl = plane(svgEl, {
        x: [P.box.x0, P.box.x1],
        y: [P.box.y0, P.box.y1],
        xt: P.box.xt,
        yt: P.box.yt,
        xl: 'x',
        yl: 'y',
      });
      const { X, Y, W, H } = pl;
      const fFn = (x, y) => evalF(P, x, y);
      const lvls = contourLevels(P, null);

      let g = '';
      // Arka plan eş-değer eğrileri
      lvls.forEach((lv) => {
        const segs = contour(fFn, lv, P.box.x0, P.box.x1, P.box.y0, P.box.y1, 44);
        g += pl.segs(segs, 'stroke="var(--line)" stroke-width="1.2"');
      });
      // Seçili noktadan geçen eş-değer eğrisi
      g += pl.segs(contour(fFn, fv, P.box.x0, P.box.x1, P.box.y0, P.box.y1, 52), 'stroke="var(--c-conf)" stroke-width="2" stroke-dasharray="5 3"');
      // Eksenler
      g += pl.axes();
      // Kısıt doğrusu
      g += pl.line(P.a1, P.a2, P.b, 'stroke="var(--acc)" stroke-width="3"');
      // Kısıtsız optimum x_u
      g += `<circle cx="${X(P.xu[0]).toFixed(1)}" cy="${Y(P.xu[1]).toFixed(1)}" r="5" fill="var(--bad)" stroke="var(--card)" stroke-width="1.8"/>`;
      // Sürüklenebilir nokta P
      const pX = X(px), pY = Y(py);
      g += `<g class="w-handle" data-h="p">
        <circle cx="${pX.toFixed(1)}" cy="${pY.toFixed(1)}" r="18" fill="transparent"/>
        <circle cx="${pX.toFixed(1)}" cy="${pY.toFixed(1)}" r="6.5" fill="${nearOpt ? 'var(--good)' : 'var(--acc)'}" stroke="var(--card)" stroke-width="2.2"/>
      </g>`;

      // Çakışmasız etiketler (P ve xu)
      const lbls = placeLabels2D([
        { id: 'xu', ax: X(P.xu[0]), ay: Y(P.xu[1]), w: 28, h: 16, prefs: [[18, -12], [18, 14], [-20, -12], [-20, 14]] },
        { id: 'p', ax: pX, ay: pY, w: 22, h: 16, prefs: [[-18, -14], [18, 14], [-18, 14], [18, -14]] },
      ], { x0: 40, x1: W - 20, y0: 22, y1: H - 38 });
      lbls.forEach((lb) => {
        if (lb.id === 'xu') {
          g += `<text x="${lb.x.toFixed(1)}" y="${(lb.y + 4).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--bad);font-family:var(--mono);font-weight:700;font-size:12px">xᵤ</text>`;
        } else {
          g += `<text x="${lb.x.toFixed(1)}" y="${(lb.y + 4).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:${nearOpt ? 'var(--good)' : 'var(--acc)'};font-family:var(--mono);font-weight:700;font-size:12.5px">P</text>`;
        }
      });

      svgEl.innerHTML = g;

      const diff = Math.abs(fv - P.z);
      $(el, '#k1').innerHTML = `
        <div><div class="k">Nokta (x, y)</div><div class="v">(${dec(px, 2)}, ${dec(py, 2)})</div></div>
        <div><div class="k">Kısıt ${P.gTxt}</div><div class="v hi">${dec(gv, 2)} = ${dec(P.b)} ✓</div></div>
        <div><div class="k">Amaç f(x, y)</div><div class="v ${nearOpt ? 'hi' : 'ac'}">${dec(fv, 4)}</div></div>
        <div><div class="k">Kısıtsız f(x<sub>u</sub>)</div><div class="v bad">${dec(P.zu, 4)}</div></div>`;
      $(el, '#st1').innerHTML = nearOpt
        ? `<span class="lg-badge">✓ Kısıt üzerindeki en iyi noktaya ulaştın: f ≈ ${dec(P.z, 4)} (eş-değer eğrisi doğruya teğet!)</span>`
        : `<span class="w-note">Eş-değer eğrisi kısıt doğrusunu hâlâ <b>kesiyor</b>; optimumdan fark: ${dec(diff, 3)}.</span>`;
    }

    slider.addEventListener('input', () => { t = +slider.value; draw(); });
    $(el, '#b1opt').onclick = () => { t = P.tOpt; draw(); };
    drag(svgEl, (_, ev) => {
      if (!pl) return;
      const [mx, my] = pl.inv(ev);
      const seg = lineSeg(P);
      if (!seg) return;
      const dx = seg.pB[0] - seg.pA[0], dy = seg.pB[1] - seg.pA[1];
      const len2 = dx * dx + dy * dy;
      if (len2 > 1e-12) {
        t = clamp(((mx - seg.pA[0]) * dx + (my - seg.pA[1]) * dy) / len2, 0, 1);
        draw();
      }
    });
    mountMcq($(el, '#m1'), sc.s1q);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 2 · Teğetlik: ∇f = λ∇g */
  function s2(el, sc) {
    const P = sc.main;
    const isMax = P.sense === 'max';
    let t = P.tOpt > 0.5 ? 0.2 : 0.8;

    el.innerHTML = `${kick('Geometri · Gradyanların paralelliği')}<h2>Optimumda ∇f ile ∇g paralel olur</h2>
    <p><b>∇f</b> eş-değer eğrisine, <b>∇g = (${dec(P.a1)}, ${dec(P.a2)})</b> ise kısıt doğrusuna diktir. Noktayı kaydır: iki ok aynı doğrultuya geldiğinde doğru boyunca hareket ederek f'yi artık iyileştiremezsin.</p>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c2" role="img" aria-label="Gradyan vektörleri nabla f ve nabla g paralellik grafiği"></svg></div>
      <div class="lg-legend">
        <span><i class="lg-ln" style="color:var(--c-conf)"></i>∇f (amaç gradyanı)</span>
        <span><i class="lg-ln" style="color:var(--c-var)"></i>∇g (kısıt gradyanı)</span>
        <span><i class="lg-ln" style="color:var(--acc)"></i>Kısıt doğrusu</span>
      </div>
      <div class="w-row" style="margin-top:8px">
        <label style="flex:1;min-width:190px;font-size:13.5px">Doğru boyunca konum: <b>(<span id="v2xy"></span>)</b>
          <input type="range" id="r2" min="0" max="1" step="0.005" value="${t.toFixed(3)}" aria-label="gradyan karşılaştırması için nokta konumu">
        </label>
        <button class="btn ghost sm" id="b2opt" type="button">Optimuma zıpla (∇f ∥ ∇g)</button>
      </div>
      <div class="w-kpi" id="k2"></div>
      <div id="st2"></div>
    </div>
    <div class="w-callout"><b>Temel eşitlik:</b> İki vektörün paralel olması birinin diğerinin skaler katı olması demektir ⇒ <b>∇f(x*) = λ·∇g(x*)</b>. Bu skaler oran <b>λ</b> (Lagrange multiplier) adını alır.</div>
    <div id="m2"></div>`;

    const svgEl = $(el, '#c2');
    const slider = $(el, '#r2');
    let pl = null;

    function draw() {
      const [px, py] = pointOnLine(P, t);
      const fv = evalF(P, px, py);
      const info = tangencyInfo(P, px, py);

      $(el, '#v2xy').textContent = `${dec(px, 2)}, ${dec(py, 2)}`;
      slider.value = t.toFixed(3);

      pl = plane(svgEl, {
        x: [P.box.x0, P.box.x1],
        y: [P.box.y0, P.box.y1],
        xt: P.box.xt,
        yt: P.box.yt,
        xl: 'x',
        yl: 'y',
      });
      const { X, Y, W, H } = pl;
      const fFn = (x, y) => evalF(P, x, y);

      let g = '';
      contourLevels(P, null).forEach((lv) => {
        g += pl.segs(contour(fFn, lv, P.box.x0, P.box.x1, P.box.y0, P.box.y1, 40), 'stroke="var(--line)" stroke-width="1.1"');
      });
      g += pl.segs(contour(fFn, fv, P.box.x0, P.box.x1, P.box.y0, P.box.y1, 48), 'stroke="var(--c-conf)" stroke-width="1.7" stroke-dasharray="4 3"');
      g += pl.axes();
      g += pl.line(P.a1, P.a2, P.b, 'stroke="var(--acc)" stroke-width="2.8"');

      const pX = X(px), pY = Y(py);
      // ∇g oku (sabit ok uzunluğu 44px) ve ∇f oku (farklı uzunluk 64px, paralelken üst üste binmesin!)
      const gux = info.gg[0] / info.normG, guy = -info.gg[1] / info.normG; // SVG y aşağı pozitif
      const lenG = 42;
      const gx2 = clamp(pX + gux * lenG, 40, W - 20);
      const gy2 = clamp(pY + guy * lenG, 22, H - 38);

      let fx2 = pX, fy2 = pY, hasF = info.normF > 1e-6;
      if (hasF) {
        const fux = info.gf[0] / info.normF, fuy = -info.gf[1] / info.normF;
        const lenF = info.parallel ? 70 : 58;
        fx2 = clamp(pX + fux * lenF, 40, W - 20);
        fy2 = clamp(pY + fuy * lenF, 22, H - 38);
      }

      if (hasF) g += arrowHead(pX, pY, fx2, fy2, 'var(--c-conf)');
      g += arrowHead(pX, pY, gx2, gy2, 'var(--c-var)');

      g += `<g class="w-handle" data-h="p">
        <circle cx="${pX.toFixed(1)}" cy="${pY.toFixed(1)}" r="18" fill="transparent"/>
        <circle cx="${pX.toFixed(1)}" cy="${pY.toFixed(1)}" r="6" fill="${info.parallel ? 'var(--good)' : 'var(--acc)'}" stroke="var(--card)" stroke-width="2"/>
      </g>`;

      const labelItems = [
        { id: 'g', ax: gx2, ay: gy2, w: 28, h: 16, prefs: [[14, 14], [18, -10], [-18, 12], [-18, -12]] },
      ];
      if (hasF) {
        labelItems.push({ id: 'f', ax: fx2, ay: fy2, w: 28, h: 16, prefs: [[-14, -14], [16, -14], [-18, 14], [18, 14]] });
      }
      labelItems.push({ id: 'p', ax: pX, ay: pY, w: 20, h: 16, prefs: [[-18, 16], [-20, -14], [18, 16], [18, -14]] });

      const lbls = placeLabels2D(labelItems, { x0: 40, x1: W - 20, y0: 22, y1: H - 38 });
      lbls.forEach((lb) => {
        if (lb.id === 'g') {
          g += `<text x="${lb.x.toFixed(1)}" y="${(lb.y + 4).toFixed(1)}" text-anchor="middle" class="w-halo lg-arrow-lbl" style="fill:var(--c-var)">∇g</text>`;
        } else if (lb.id === 'f') {
          g += `<text x="${lb.x.toFixed(1)}" y="${(lb.y + 4).toFixed(1)}" text-anchor="middle" class="w-halo lg-arrow-lbl" style="fill:var(--c-conf)">∇f</text>`;
        } else {
          g += `<text x="${lb.x.toFixed(1)}" y="${(lb.y + 4).toFixed(1)}" text-anchor="middle" class="w-halo lg-arrow-lbl" style="fill:${info.parallel ? 'var(--good)' : 'var(--acc)'}">P</text>`;
        }
      });

      svgEl.innerHTML = g;

      $(el, '#k2').innerHTML = `
        <div><div class="k">∇f(x, y)</div><div class="v">(${dec(info.gf[0], 2)}, ${dec(info.gf[1], 2)})</div></div>
        <div><div class="k">∇g(x, y)</div><div class="v">(${dec(P.a1)}, ${dec(P.a2)})</div></div>
        <div><div class="k">Paralellikten sapma</div><div class="v ${info.parallel ? 'hi' : 'bad'}">${dec(info.devDeg, 1)}°</div></div>
        <div><div class="k">Doğru boyunca eğim</div><div class="v ${Math.abs(info.dfAlong) < 0.15 ? 'hi' : ''}">${dec(info.dfAlong, 2)}</div></div>`;

      const dirTxt = isMax
        ? (info.dfAlong > 0 ? 'sağa (x artır)' : 'sola (x azalt)')
        : (info.dfAlong < 0 ? 'sağa (x artır)' : 'sola (x azalt)');
      $(el, '#st2').innerHTML = info.parallel
        ? `<span class="lg-badge">✓ ∇f ∥ ∇g · Oran λ ≈ ${dec(info.ratio, 2)} (doğru boyunca iyileşme kalmadı)</span>`
        : `<span class="w-note">∇f'nin doğru boyunca bileşeni sıfır değil ⇒ ${dirTxt} yönünde yürüyerek f iyileştirilebilir.</span>`;
    }

    slider.addEventListener('input', () => { t = +slider.value; draw(); });
    $(el, '#b2opt').onclick = () => { t = P.tOpt; draw(); };
    drag(svgEl, (_, ev) => {
      if (!pl) return;
      const [mx, my] = pl.inv(ev);
      const seg = lineSeg(P);
      if (!seg) return;
      const dx = seg.pB[0] - seg.pA[0], dy = seg.pB[1] - seg.pA[1];
      const len2 = dx * dx + dy * dy;
      if (len2 > 1e-12) {
        t = clamp(((mx - seg.pA[0]) * dx + (my - seg.pA[1]) * dy) / len2, 0, 1);
        draw();
      }
    });
    mountMcq($(el, '#m2'), sc.s2q);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 3 · Lagrangian'ı kur */
  function s3(el, sc) {
    const P = sc.main;
    const parts = [
      { id: 'f', txt: 'f(x, y)', cls: 'w-conf', desc: `<b>Amaç fonksiyonu f(x, y):</b> ${P.sense} etmek istediğimiz fonksiyon. Bu problemde f(x, y) = ${P.fTxt}.` },
      { id: 'lam', txt: 'λ', cls: 'w-acc', desc: `<b>Lagrange multiplier (λ):</b> Her eşitlik kısıtı için bir çarpan eklenir. Eşitlik kısıtında λ işaretsizdir (pozitif, negatif veya 0 olabilir).` },
      { id: 'bg', txt: '[b − g(x, y)]', cls: 'w-var', desc: `<b>Notlardaki işaret düzeni (b − g):</b> g − b değil, <b>b − g</b> yazılır. Bu sayede ∂L/∂x<sub>j</sub> = 0 denklemi ∇f = λ∇g verir ve λ doğrudan b'nin marjinal etkisi olur.` },
    ];
    let cur = 'f';

    el.innerHTML = `${kick('Model · Çarpan yöntemi')}<h2>İki koşulu tek fonksiyonda topla</h2>
    <p>Teğetlik (∇f = λ∇g) ve kısıt (g(x, y) = b) koşullarını tek bir fonksiyona sığdırırız. Aşağıdaki formülün parçalarına tıkla:</p>
    <div class="w-box">
      <div class="w-formula lg-fwrap" id="f3">
        <span>L(x, y, λ) =</span>
        <button class="w-part w-conf on" type="button" data-p="f" style="border:0;background:transparent;font:inherit">f(x, y)</button>
        <span>+</span>
        <button class="w-part w-acc" type="button" data-p="lam" style="border:0;background:transparent;font:inherit">λ</button>
        <button class="w-part w-var" type="button" data-p="bg" style="border:0;background:transparent;font:inherit">[b − g(x, y)]</button>
      </div>
      <div class="lg-partinfo" id="pi3">${parts[0].desc}</div>
      <div class="w-quote" style="margin-top:10px">
        <b>Bu problem:</b> <b>${P.sense}</b> f(x, y) = ${P.fTxt}, &nbsp; s.t. <b>${P.gTxt} = ${dec(P.b)}</b>
      </div>
      <p class="w-note" style="margin-bottom:0">Durağan nokta (stationary point) koşulu <b>∇L = 0</b>: yani ${frac('∂L', '∂x')} = 0, ${frac('∂L', '∂y')} = 0 ve ${frac('∂L', '∂λ')} = 0. Birden fazla eşitlik kısıtı varsa her biri için + λ<sub>i</sub>[b<sub>i</sub> − g<sub>i</sub>(x)] eklenir.</p>
    </div>
    <div id="m3a"></div>
    <div id="m3b"></div>
    <div id="done3"></div>`;

    const btns = [...el.querySelectorAll('[data-p]')];
    btns.forEach((b) => (b.onclick = () => {
      cur = b.dataset.p;
      btns.forEach((x) => x.classList.toggle('on', x.dataset.p === cur));
      $(el, '#pi3').innerHTML = parts.find((p) => p.id === cur).desc;
    }));
    const s3st = { a: false, b: false };
    const upd3 = () => {
      if (s3st.a && s3st.b) {
        $(el, '#done3').innerHTML = `<div class="w-callout"><b>Lagrangian hazır:</b> L(x, y, λ) = ${P.fTxt} + λ(${dec(P.b)} − ${P.a1 === 1 ? '' : dec(P.a1)}x − ${P.a2 === 1 ? '' : dec(P.a2)}y). Sıradaki adımda kısmi türevlerini sıfırlayacağız.</div>`;
      }
    };
    mountMcq($(el, '#m3a'), sc.s3qs[0], null, () => { s3st.a = true; upd3(); });
    mountMcq($(el, '#m3b'), sc.s3qs[1], null, () => { s3st.b = true; upd3(); });
  }

  /* ---------------- 4 · Üç denklem: Lx, Ly, Lλ */
  function s4(el, sc) {
    const P = sc.main;
    el.innerHTML = `${kick('Türevler · Durağanlık sistemi')}<h2>Kısmi türevleri sıfırla: L<sub>x</sub>, L<sub>y</sub>, L<sub>λ</sub></h2>
    <div class="w-quote">L(x, y, λ) = <b>${P.fTxt}</b> + λ(<b>${dec(P.b)} − ${P.a1 === 1 ? '' : dec(P.a1)}x − ${P.a2 === 1 ? '' : dec(P.a2)}y</b>)</div>
    <p>Her satırı <b>(…)x + (…)y + (…)λ + (sabit) = 0</b> biçiminde katsayılarıyla doldur. Son satırda L<sub>λ</sub> = b − g = 0 için sabit = ${dec(P.b)} hazır verildi.</p>
    <div class="w-box"><div id="tb4"></div></div>
    <div id="done4"></div>`;

    mountTable($(el, '#tb4'), s4TableSpec(P), () => {
      $(el, '#done4').innerHTML = `<div class="w-callout"><b>Sistem hazır (3 denklem, 3 bilinmeyen):</b>
        <div class="lg-eqbox" style="margin:6px 0 0">
          L<sub>x</sub>: ${P.lxTxt}<br>
          L<sub>y</sub>: ${P.lyTxt}<br>
          L<sub>λ</sub>: ${P.llTxt}
        </div>
      </div>`;
    });
  }

  /* ---------------- 5 · Sistemi çöz (ders notu sırasıyla) */
  function s5(el, sc) {
    const P = sc.main;
    const xExpr = fmtOfLam(r4(P.xu[0]), r4(P.v[0]));
    const yExpr = fmtOfLam(r4(P.xu[1]), r4(P.v[1]));

    const notesSteps = P.notes
      ? `<div>1) L<sub>x</sub> = 0 ⇒ y = 3λ − 8 + 4x &nbsp;ve&nbsp; L<sub>y</sub> = 0 ⇒ x = λ − 3 + 2y</div>
         <div>2) x'i y'de yerine koy: y = 3λ − 8 + 4(λ − 3 + 2y) ⇒ −7y = 7λ − 20 ⇒ <b>y = 2.8571 − λ</b> <span class="lg-sub">(4 ondalığa yuvarlanmış)</span></div>
         <div>3) y'yi x'te yerine koy: x = λ − 3 + 2(2.8571 − λ) ⇒ <b>x = 2.7143 − λ</b></div>
         <div>4) Kısıta (10 − 3x − y = 0) koy: 10 − 3(2.7143 − λ) − (2.8571 − λ) = 0 ⇒ 4λ − 1 = 0 ⇒ <b>λ</b>'yı çöz, sonra x, y ve z'yi bul.</div>`
      : `<div>1) İlk iki denklem (L<sub>x</sub> = 0, L<sub>y</sub> = 0) doğrusal bir 2×2 sistemdir; x ve y'yi λ cinsinden yaz:</div>
         <div>&nbsp;&nbsp;&nbsp;<b>x = ${xExpr}</b>, &nbsp;&nbsp;<b>y = ${yExpr}</b></div>
         <div>2) Bunları kısıt denklemine (${P.gTxt} = ${dec(P.b)}) koyup tek bilinmeyenli denklemden <b>λ*</b> değerini bul.</div>
         <div>3) λ* değerini yukarıda yerine koyarak <b>x*</b>, <b>y*</b> ve <b>z* = f(x*, y*)</b> değerlerini hesapla.</div>`;

    el.innerHTML = `${kick(P.notes ? 'Ders notu örneği · Çözüm' : 'Doğrusal sistem · Çözüm')}<h2>Yerine koyma sırasıyla sistemi çöz</h2>
    <div class="lg-eqbox">
      L<sub>x</sub>: ${P.lxTxt}<br>
      L<sub>y</sub>: ${P.lyTxt}<br>
      L<sub>λ</sub>: ${P.llTxt}
    </div>
    <div class="w-box">
      <div style="font-size:14px;line-height:1.65">${notesSteps}</div>
    </div>
    ${qslots(4)}
    <div id="done5"></div>`;

    chain(el, solveSpecs(P, false), () => {
      const extra = P.notes
        ? ` Firma yaklaşık <b>2.4643 dakika TV</b> ve <b>2.6071 dakika radyo</b> almalı; beklenen gelir <b>$15,017.86</b> (z = 15.0179 bin $).`
        : '';
      $(el, '#done5').innerHTML = `<div class="w-callout"><b>Durağan nokta bulundu:</b> x* = ${dec(P.x, P.xNice ? 2 : 4)}, y* = ${dec(P.y, P.yNice ? 2 : 4)}, λ* = ${dec(P.lam, P.lamNice ? 2 : 4)}, z* = ${dec(P.z, P.zNice ? 2 : 4)}.${extra} Sıradaki adım: bu noktanın gerçekten global ${P.sense === 'max' ? 'maksimum' : 'minimum'} olduğunu doğrulamak.</div>`;
    });
  }

  /* ---------------- 6 · Gerçekten maksimum/minimum mu? (Hessian + ters örnek) */
  function s6(el, sc) {
    const P = sc.main;
    const isMax = P.sense === 'max';
    let mode = 'cur'; // 'cur' | 'bad'

    el.innerHTML = `${kick('Yeterlilik · İkinci türev kontrolü')}<h2>Durağan nokta bulmak tek başına yetmez</h2>
    <p>∇L = 0 koşulu yalnızca bir <b>stationary point</b> verir. Notlara göre bu nokta L(x, y, λ*) fonksiyonunun kısıtsız optimumuysa problemin de optimumudur. Kısıt doğrusal olduğundan L'nin Hessian'ı f'nin Hessian'ına eşittir (H<sub>L</sub> = H<sub>f</sub>).</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
        <b>Kısıt doğrusu boyunca f(x, y) kesiti</b>
        <div class="w-seg" role="group" aria-label="Kesit örneği seçimi">
          <button type="button" class="on" data-m="cur">Bu problem</button>
          <button type="button" data-m="bad">Ters örnek (notlarda yok)</button>
        </div>
      </div>
      <svg class="w-chart" id="c6" viewBox="0 0 680 185" role="img" aria-label="Kısıt doğrusu üzerinde amaç fonksiyonu kesiti"></svg>
      <div id="cap6" class="w-note" style="margin-top:6px"></div>
    </div>
    <div class="w-box">
      <p style="margin-top:0"><b>Bu problem için Hessian kontrolü:</b> f(x, y) = ${P.fTxt}</p>
      <div id="tb6"></div>
    </div>
    <p class="w-note" id="w6m">Sonuç sorusu Hessian tablosu tamamlanınca açılır.</p>
    <div id="m6" hidden></div>
    <div id="done6"></div>`;

    const svgEl = $(el, '#c6');

    function drawSlice() {
      const H = 185, L = 42, Rt = 18, T = 26, B = 32;
      const W = fitW(svgEl, H);
      let fn, xMin, xMax, xStar, zStar, title, color, labelTxt;

      if (mode === 'cur') {
        const seg = lineSeg(P);
        xMin = seg.pA[0];
        xMax = seg.pB[0];
        fn = (x) => evalF(P, x, (P.b - P.a1 * x) / P.a2);
        xStar = P.x;
        zStar = P.z;
        color = 'var(--good)';
        labelTxt = `${isMax ? 'Global max' : 'Global min'} (x*=${dec(P.x, 2)})`;
        title = `${P.sense} ${P.fTxt}, kısıt ${P.gTxt} = ${dec(P.b)}: kısıt boyunca eğri ${isMax ? 'aşağı bakan (concave)' : 'yukarı bakan (convex)'} parabol ⇒ durağan nokta gerçekten global ${isMax ? 'maksimum' : 'minimum'}.`;
      } else {
        // Ters örnek (notlarda yok): max x² + y², s.t. x + y = 4
        xMin = 0; xMax = 4;
        fn = (x) => x * x + (4 - x) * (4 - x);
        xStar = 2; zStar = 8;
        color = 'var(--bad)';
        labelTxt = 'Durağan nokta (2, 2) = MİNİMUM!';
        title = `(Notlarda yok) <b>max x² + y²</b>, s.t. <b>x + y = 4</b>: ∇L = 0 çözümü (2, 2), λ = 4, z = 8 verir; ama H = [[2, 0], [0, 2]] convex olduğu için bu nokta aslında <b>minimumdur</b>! (0, 4) noktasında z = 16 > 8.`;
      }

      let ymin = Infinity, ymax = -Infinity;
      const N = 80;
      for (let i = 0; i <= N; i++) {
        const v = fn(xMin + ((xMax - xMin) * i) / N);
        if (v < ymin) ymin = v;
        if (v > ymax) ymax = v;
      }
      const pad = Math.max(0.5, (ymax - ymin) * 0.2);
      ymin -= pad; ymax += pad;
      const X = (v) => L + ((v - xMin) / (xMax - xMin)) * (W - L - Rt);
      const Y = (v) => H - B - ((v - ymin) / (ymax - ymin)) * (H - T - B);

      let g = `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="var(--line)" stroke-width="1"/>`;
      for (let i = 0; i <= 4; i++) {
        const xv = xMin + ((xMax - xMin) * i) / 4;
        g += `<text x="${X(xv).toFixed(1)}" y="${H - B + 17}" text-anchor="middle" style="font-family:var(--mono);font-size:11px">${dec(xv, 1)}</text>`;
      }
      [ymin + (ymax - ymin) * 0.15, ymax - (ymax - ymin) * 0.15].forEach((yv) => {
        g += `<text x="${L - 6}" y="${(Y(yv) + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${dec(yv, 1)}</text>`;
      });

      const pts = [];
      for (let i = 0; i <= N; i++) {
        const xv = xMin + ((xMax - xMin) * i) / N;
        pts.push(`${X(xv).toFixed(1)},${Y(fn(xv)).toFixed(1)}`);
      }
      g += `<polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="2.6"/>`;
      const px = X(xStar), py = Y(zStar);
      // Yatay teğet çizgisi (türev = 0)
      g += `<line x1="${Math.max(L, px - 36).toFixed(1)}" y1="${py.toFixed(1)}" x2="${Math.min(W - Rt, px + 36).toFixed(1)}" y2="${py.toFixed(1)}" stroke="${color}" stroke-dasharray="4 3" stroke-width="1.6"/>`;
      g += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.5" fill="${color}" stroke="var(--card)" stroke-width="2"/>`;
      const ly = mode === 'bad' ? Math.max(T + 12, py - 14) : (isMax ? Math.max(T + 12, py - 12) : Math.max(T + 12, py - 14));
      const lx = clamp(px, L + 80, W - Rt - 80);
      g += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:${color};font-weight:700;font-size:12px">${labelTxt}</text>`;

      svgEl.innerHTML = g;
      $(el, '#cap6').innerHTML = title;
    }

    el.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => {
      mode = b.dataset.m;
      el.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('on', x.dataset.m === mode));
      drawSlice();
    }));

    mountTable($(el, '#tb6'), s6TableSpec(P), () => {
      $(el, '#w6m').hidden = true;
      $(el, '#m6').hidden = false;
    });
    mountMcq($(el, '#m6'), sc.s6q, null, () => {
      $(el, '#done6').innerHTML = `<div class="w-callout"><b>Doğrulandı:</b> H = [[${dec(P.h11)}, ${dec(P.h12)}], [${dec(P.h12)}, ${dec(P.h22)}]], 1. minor'lar ${dec(P.h11)}, ${dec(P.h22)}, 2. minor = ${dec(P.pm2)} &gt; 0 ⇒ f ${isMax ? 'concave' : 'convex'} ve kısıt doğrusal ⇒ global ${isMax ? 'maksimum' : 'minimum'}.</div>`;
    });

    onResize(el, drawSlice);
    drawSlice();
  }

  /* ---------------- 7 · λ ne söyler? (duyarlılık / shadow price) */
  function s7(el, sc) {
    const P = sc.main;
    const b0 = P.b;
    const bMin = r2(b0 - 2.5), bMax = r2(b0 + 2.5);
    let bCur = r2(b0 + 0.1);

    el.innerHTML = `${kick('Duyarlılık · Gölge fiyat yorumu')}<h2>λ* = sağ taraf b arttıkça z* nasıl değişir?</h2>
    <p>Notlara göre optimal Lagrange çarpanı <b>λ* = ${dec(P.lam, P.lamNice ? 2 : 4)}</b>, sağ taraf <b>b</b> bir birim arttığında optimal amaç değerindeki <b>değişim hızıdır</b> (eğrinin b = ${dec(b0)} noktasındaki teğet eğimi): küçük Δb için <b>Δz* ≈ λ*·Δb</b>.</p>
    <div class="w-box">
      <svg class="w-chart" id="c7" viewBox="0 0 680 220" role="img" aria-label="Optimal değer z*(b) eğrisi ve lambda teğeti"></svg>
      <div class="lg-legend">
        <span><i class="lg-ln" style="color:var(--acc)"></i>Gerçek z*(b) eğrisi</span>
        <span><i class="lg-ln" style="color:var(--c-var)"></i>Doğrusal tahmin: z*(b₀) + λ*·Δb</span>
      </div>
      <div class="w-row" style="margin-top:8px">
        <label style="flex:1;min-width:190px;font-size:13.5px">Sağ taraf <b>b = <span id="v7b">${dec(bCur, 2)}</span></b> (Δb = <span id="v7db">${dec(bCur - b0, 2)}</span>)
          <input type="range" id="r7" min="${bMin}" max="${bMax}" step="0.1" value="${bCur}" aria-label="kısıt sağ tarafı b değeri">
        </label>
        <button class="btn ghost sm" type="button" data-db="0">b = ${dec(b0)}</button>
        <button class="btn ghost sm" type="button" data-db="0.1">Δb = +0.1</button>
        <button class="btn ghost sm" type="button" data-db="${P.delta === 2 ? -1 : 2}">Δb = ${P.delta === 2 ? '−1' : '+2'}</button>
      </div>
      <div class="w-kpi" id="k7"></div>
      <div id="note7" class="w-note"></div>
    </div>
    <div id="q7"></div>`;

    const svgEl = $(el, '#c7');
    const slider = $(el, '#r7');

    function draw() {
      const db = r4(bCur - b0);
      const exact = solveAtB(P, bCur);
      const approxZ = P.z + P.lam * db;
      const gap = exact.z - approxZ;

      $(el, '#v7b').textContent = dec(bCur, 2);
      $(el, '#v7db').textContent = (db > 0 ? '+' : '') + dec(db, 2);
      slider.value = String(bCur);

      const H = 220, L = 48, Rt = 18, T = 26, B = 32;
      const W = fitW(svgEl, H);

      let ymin = Infinity, ymax = -Infinity;
      const N = 80;
      for (let i = 0; i <= N; i++) {
        const bv = bMin + ((bMax - bMin) * i) / N;
        const z1 = solveAtB(P, bv).z;
        const z2 = P.z + P.lam * (bv - b0);
        ymin = Math.min(ymin, z1, z2);
        ymax = Math.max(ymax, z1, z2);
      }
      const pad = Math.max(0.4, (ymax - ymin) * 0.16);
      ymin -= pad; ymax += pad;

      const X = (v) => L + ((v - bMin) / (bMax - bMin)) * (W - L - Rt);
      const Y = (v) => H - B - ((v - ymin) / (ymax - ymin)) * (H - T - B);

      let g = `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="var(--line)" stroke-width="1"/>`;
      for (let i = 0; i <= 4; i++) {
        const bv = bMin + ((bMax - bMin) * i) / 4;
        g += `<line x1="${X(bv).toFixed(1)}" y1="${H - B}" x2="${X(bv).toFixed(1)}" y2="${H - B + 4}" stroke="var(--ink)"/>`;
        g += `<text x="${X(bv).toFixed(1)}" y="${H - B + 18}" text-anchor="middle" style="font-family:var(--mono);font-size:11px">${dec(bv, 1)}</text>`;
      }
      [ymin + (ymax - ymin) * 0.12, (ymin + ymax) / 2, ymax - (ymax - ymin) * 0.12].forEach((yv) => {
        g += `<text x="${L - 6}" y="${(Y(yv) + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${dec(yv, 1)}</text>`;
      });

      // Teğet doğrusu: z*(b0) + λ*(b − b0)
      g += `<line x1="${X(bMin).toFixed(1)}" y1="${Y(P.z + P.lam * (bMin - b0)).toFixed(1)}" x2="${X(bMax).toFixed(1)}" y2="${Y(P.z + P.lam * (bMax - b0)).toFixed(1)}" stroke="var(--c-var)" stroke-width="2" stroke-dasharray="6 4"/>`;

      // Gerçek z*(b) eğrisi
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const bv = bMin + ((bMax - bMin) * i) / N;
        pts.push(`${X(bv).toFixed(1)},${Y(solveAtB(P, bv).z).toFixed(1)}`);
      }
      g += `<polyline points="${pts.join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2.6"/>`;

      const x0p = X(b0), y0p = Y(P.z);
      const xcp = X(bCur), ycp = Y(exact.z), yap = Y(approxZ);

      // Fark çizgisi
      if (Math.abs(db) > 0.01) {
        g += `<line x1="${xcp.toFixed(1)}" y1="${ycp.toFixed(1)}" x2="${xcp.toFixed(1)}" y2="${yap.toFixed(1)}" stroke="var(--bad)" stroke-width="2" stroke-dasharray="3 2"/>`;
        g += `<circle cx="${xcp.toFixed(1)}" cy="${yap.toFixed(1)}" r="4.5" fill="var(--c-var)" stroke="var(--card)" stroke-width="1.6"/>`;
        g += `<circle cx="${xcp.toFixed(1)}" cy="${ycp.toFixed(1)}" r="5.5" fill="var(--acc)" stroke="var(--card)" stroke-width="1.8"/>`;
      }
      g += `<circle cx="${x0p.toFixed(1)}" cy="${y0p.toFixed(1)}" r="5" fill="var(--good)" stroke="var(--card)" stroke-width="1.8"/>`;

      // Çakışmasız üst şerit etiketleri (b0 ve b)
      if (Math.abs(xcp - x0p) < 62) {
        const cx = clamp(x0p, L + 44, W - Rt - 44);
        g += `<text x="${cx.toFixed(1)}" y="${T - 7}" text-anchor="middle" style="fill:var(--good);font-family:var(--mono);font-weight:700;font-size:11.5px">b₀ = ${dec(b0, 1)}</text>`;
      } else {
        const leftIs0 = x0p < xcp;
        const [l1, l2] = placePair(
          leftIs0 ? x0p : xcp, 58,
          leftIs0 ? xcp : x0p, 58,
          L + 4, W - Rt - 4
        );
        const lx0 = leftIs0 ? l1 : l2;
        const lxc = leftIs0 ? l2 : l1;
        g += `<text x="${lx0.toFixed(1)}" y="${T - 7}" text-anchor="middle" style="fill:var(--good);font-family:var(--mono);font-weight:700;font-size:11.5px">b₀ = ${dec(b0, 1)}</text>`;
        g += `<text x="${lxc.toFixed(1)}" y="${T - 7}" text-anchor="middle" style="fill:var(--acc);font-family:var(--mono);font-weight:700;font-size:11.5px">b = ${dec(bCur, 1)}</text>`;
      }

      svgEl.innerHTML = g;

      $(el, '#k7').innerHTML = `
        <div><div class="k">Başlangıç z*(${dec(b0)})</div><div class="v">${dec(P.z, 4)}</div></div>
        <div><div class="k">Doğrusal tahmin (z₀ + λΔb)</div><div class="v ac">${dec(approxZ, 4)}</div></div>
        <div><div class="k">Gerçek z*(${dec(bCur, 2)})</div><div class="v hi">${dec(exact.z, 4)}</div></div>
        <div><div class="k">Eğrilik farkı</div><div class="v ${Math.abs(gap) < 0.02 ? 'hi' : 'bad'}">${dec(gap, 4)}</div></div>`;

      $(el, '#note7').innerHTML = Math.abs(db) <= 0.15
        ? `Küçük Δb için teğet ile gerçek z*(b) eğrisi neredeyse üst üsteyken, Δb büyüdükçe eğrilik (ikinci mertebe etki) farkı açar.`
        : `Δb = ${dec(db, 2)} görece büyük: doğrusal tahmin ${dec(P.lam * db, 4)}, gerçek değişim ${dec(exact.z - P.z, 4)}. λ* sabit bir adım değil, <b>anlık değişim hızıdır</b>.`;
    }

    slider.addEventListener('input', () => { bCur = r2(+slider.value); draw(); });
    el.querySelectorAll('[data-db]').forEach((b) => (b.onclick = () => {
      bCur = clamp(r2(b0 + Number(b.dataset.db)), bMin, bMax);
      draw();
    }));

    mountQ($(el, '#q7'), s7Spec(P));
    onResize(el, draw);
    draw();
  }

  /* ---------------- 8 · Sıra sende */
  function s8(el, sc) {
    const T = sc.turn;
    const tag = T.notInNotes ? 'Sıra sende · Yeni problem (notlarda yok)' : 'Sıra sende · Yeni sayılar';

    el.innerHTML = `${kick(tag)}<h2>Baştan sona kendin çöz</h2>
    <div class="w-quote">
      <b>${T.sense}</b> z = ${T.fTxt}<br>
      s.t. <b>${T.gTxt} = ${dec(T.b)}</b>
      <span class="w-note"> (tüm cevaplar en fazla 2 ondalıklı${T.notInNotes ? ', notlarda yok' : ''})</span>
    </div>
    <div id="m8eq"></div>
    <p class="w-note" id="w8num">Sayı soruları L<sub>x</sub> = 0 denklemi doğru seçilince açılır.</p>
    <div id="p8num" hidden>
      ${qslots(5)}
      <div id="m8opt" hidden></div>
    </div>
    <div id="done8"></div>`;

    const st = { eq: false, numDone: false, opt: false };
    const upd = () => {
      $(el, '#p8num').hidden = !st.eq;
      $(el, '#w8num').hidden = st.eq;
      $(el, '#m8opt').hidden = !st.numDone;
      if (st.eq && st.numDone && st.opt) {
        $(el, '#done8').innerHTML = `<div class="w-callout"><b>Çözüm tamam.</b> x* = ${dec(T.x, 2)}, y* = ${dec(T.y, 2)}, λ* = ${dec(T.lam, 2)}, z* = ${dec(T.z, 2)} (global ${T.sense === 'max' ? 'maksimum' : 'minimum'}). Sağ taraf ${dec(T.delta)} değişince Δz ≈ ${dec(T.approxDz, 2)}.</div>`;
      }
    };

    mountMcq($(el, '#m8eq'), sc.s8eq, null, () => { st.eq = true; upd(); });
    chain(el, solveSpecs(T, true), () => { st.numDone = true; upd(); });
    mountMcq($(el, '#m8opt'), sc.s8opt, null, () => { st.opt = true; upd(); });
    upd();
  }

  /* ---------------- 9 · Özet ve tuzak testi */
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 5 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Lagrangian'ı kur:</b> Eşitlik kısıtları g<sub>i</sub>(x) = b<sub>i</sub> için <b>L(x, λ) = f(x) + Σ λ<sub>i</sub>[b<sub>i</sub> − g<sub>i</sub>(x)]</b> yaz (işaret düzeni b − g).</li>
      <li><b>Türevleri sıfırla:</b> Her değişken için ∂L/∂x<sub>j</sub> = 0 (∇f = Σ λ<sub>i</sub>∇g<sub>i</sub>) ve her kısıt için ∂L/∂λ<sub>i</sub> = 0 (kısıtın kendisi).</li>
      <li><b>Sistemi çöz:</b> Değişkenleri λ cinsinden yaz, kısıtta yerine koy; λ*, x* ve z* = f(x*) değerlerini bul.</li>
      <li><b>Optimalliği doğrula:</b> Durağan nokta yetmez! Hessian'ın principal minor'larıyla f'nin concave (max) / convex (min) olduğunu ve kısıtların doğrusallığını kontrol et.</li>
      <li><b>λ*'ı yorumla:</b> b<sub>i</sub> bir birim arttığında optimal amaç değerindeki değişim hızı λ<sub>i</sub>*'dır; küçük Δb için Δz* ≈ λ<sub>i</sub>*·Δb. (Eşitsizlik kısıtları ≤ / ≥ varsa KKT'ye geç.)</li>
    </ol></div>
    <div id="qz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/lagrange">🧮 Lagrange alıştırması</a>
      <a class="btn ghost" href="#/t/4.7.1/kavram">✅ 4.7.1 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 75–77 (Winston 11.8).</p>`;

    mountQuiz($(el, '#qz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    injectStyle('lg-walk-style', CSS);
    mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '4.7.1',
    title: 'Adım adım: Lagrange Multipliers',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      evalF, gradF, evalG, solveAtB, lineSeg, pointOnLine, tangencyInfo, placeLabels2D,
      buildProblem, notesExample, turnSeed0, genProblem,
      s4TableSpec, solveSpecs, s6TableSpec, s7Spec,
    },
  });
})();
