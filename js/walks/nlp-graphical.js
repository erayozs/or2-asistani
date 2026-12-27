/* Adım adım interaktif anlatım — 4.1 NLP – Graphical Analysis (ders notu s. 55–57).
   OR.registerWalk({ topic: '4.1', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örnekleri (Example 4.1 ve Example 4.2) + adım 8 için temiz yeni problem;
   başka seed = OR.rng(seed) ile deterministik temiz sayılar.
   Saf kısım Node'da test edilir: tests/walk-nlp-graphical.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    dec, f2, near, clamp, trap, mcq, placePair, clipHalf,
    $, kick, frac, injectStyle, mountQ, mountMcq, chain, qslots,
    mountQuiz, mountTable, hatchDef, fitW, onResize, plane, drag, mountWalk,
  } = K;

  // ------------------------------------------------------------------ sayı & tuzak yardımcıları
  const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
  const r2 = (x) => Math.round(x * 100) / 100 + 0;
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const ptTxt = (p, d = 2) => `(${dec(p[0], d)}, ${dec(p[1], d)})`;

  // Yuvarlama hatasında (ans ± 3·ansTol) kesinlikle tetiklenmeyen güvenli tuzak
  function safeTrap(ans, bad, ansTol, trapTol, msg) {
    if (!Number.isFinite(bad)) return null;
    if (Math.abs(bad - ans) <= 3.2 * ansTol + trapTol + 0.015) return null;
    return trap(ans, bad, trapTol, msg);
  }

  // a·x + b·y biçiminde temiz doğrusal ifade (a, b pozitif tam sayı)
  function fmtLin(a, b) {
    const tx = a === 1 ? 'x' : `${a}x`;
    const ty = b === 1 ? 'y' : `${b}y`;
    return `${tx} + ${ty}`;
  }

  // ------------------------------------------------------------------ bölge geometrisi & kesin çözücü (saf)
  // Bölge: (x − cx)² + (y − cy)² ≤ rad²,  xMin ≤ x ≤ xMax,  a·x + b·y ≤ c
  const NOTES_REGION = {
    cx: 8, cy: 9, rad: 7, xMin: 2, xMax: 13, a: 1, b: 1, c: 24,
    box: { x: [0, 18], y: [0, 18], xt: 2, yt: 2 },
  };

  function evalConstraints(reg, x, y) {
    const diskVal = (x - reg.cx) * (x - reg.cx) + (y - reg.cy) * (y - reg.cy);
    const diskMax = reg.rad * reg.rad;
    const lineVal = reg.a * x + reg.b * y;
    const diskOk = diskVal <= diskMax + 1e-9;
    const xMinOk = x >= reg.xMin - 1e-9;
    const xMaxOk = x <= reg.xMax + 1e-9;
    const lineOk = lineVal <= reg.c + 1e-9;
    return {
      diskVal, diskMax, diskOk,
      xMinOk, xMaxOk,
      lineVal, lineOk,
      feasible: diskOk && xMinOk && xMaxOk && lineOk,
    };
  }

  function projectLine(a, b, c, px, py) {
    const n2 = a * a + b * b;
    const t = (a * px + b * py - c) / n2;
    const x = px - a * t;
    const y = py - b * t;
    return { t, x, y, d: Math.abs(t) * Math.sqrt(n2) };
  }

  function regionCorners(reg) {
    const raw = [];
    const { cx, cy, rad, xMin, xMax, a, b, c } = reg;
    const r2v = rad * rad;

    // Düşey doğrular ∩ çember
    [xMin, xMax].forEach((xv) => {
      const rem = r2v - (xv - cx) * (xv - cx);
      if (rem >= -1e-9) {
        const dy = Math.sqrt(Math.max(0, rem));
        raw.push([xv, cy + dy]);
        if (dy > 1e-7) raw.push([xv, cy - dy]);
      }
      if (Math.abs(b) > 1e-9) raw.push([xv, (c - a * xv) / b]);
    });

    // Eğik doğru ∩ çember
    const pr = projectLine(a, b, c, cx, cy);
    const rem = r2v - pr.d * pr.d;
    if (rem >= -1e-9) {
      const len = Math.sqrt(a * a + b * b);
      const h = Math.sqrt(Math.max(0, rem)) / len;
      raw.push([pr.x - b * h, pr.y + a * h]);
      if (h > 1e-7) raw.push([pr.x + b * h, pr.y - a * h]);
    }

    const out = [];
    raw.forEach((p) => {
      if (!evalConstraints(reg, p[0], p[1]).feasible) return;
      if (!out.some((q) => dist(p, q) < 1e-5)) out.push([r4(p[0]), r4(p[1])]);
    });
    return out;
  }

  // Kapalı dışbükey bölge çokgeni (SVG çizimi için; K.clipHalf kullanır)
  function regionPoly(reg, samples = 160) {
    let pts = [];
    for (let i = 0; i < samples; i++) {
      const ang = (2 * Math.PI * i) / samples;
      pts.push([reg.cx + reg.rad * Math.cos(ang), reg.cy + reg.rad * Math.sin(ang)]);
    }
    pts = clipHalf(pts, -1, 0, -reg.xMin);
    pts = clipHalf(pts, 1, 0, reg.xMax);
    pts = clipHalf(pts, reg.a, reg.b, reg.c);
    return pts;
  }

  // Aktif kısıt etiketleri
  function activeConstraints(reg, x, y, eps = 1e-4) {
    const ev = evalConstraints(reg, x, y);
    const act = [];
    if (Math.abs(ev.diskVal - ev.diskMax) <= eps * 2 * reg.rad) act.push('disk');
    if (Math.abs(x - reg.xMin) <= eps) act.push('xMin');
    if (Math.abs(x - reg.xMax) <= eps) act.push('xMax');
    if (Math.abs(ev.lineVal - reg.c) <= eps * Math.hypot(reg.a, reg.b)) act.push('line');
    return act;
  }

  // Kesin Öklid projeksiyonu: min ‖(x, y) − P‖  s.t. (x, y) ∈ reg
  // Dönen: { q: [x*, y*], d, kind: 'interior'|'edge'|'arc'|'corner', active: [...] }
  function closestPoint(reg, P) {
    const [px, py] = P;
    const corners = regionCorners(reg);
    const evP = evalConstraints(reg, px, py);
    if (evP.feasible) {
      const act = activeConstraints(reg, px, py, 1e-4);
      let kind = 'interior';
      if (corners.some((k) => dist(k, P) < 1e-3) || act.length >= 2) kind = 'corner';
      else if (act.includes('disk')) kind = 'arc';
      else if (act.length === 1) kind = 'edge';
      return { q: [px, py], d: 0, kind, active: act };
    }

    const cands = [];
    const add = (pt, tag) => {
      if (evalConstraints(reg, pt[0], pt[1]).feasible) {
        cands.push({ q: pt, d: dist(pt, P), tag });
      }
    };

    // 1) Düşey kenarlar
    add([reg.xMin, py], 'xMin');
    add([reg.xMax, py], 'xMax');

    // 2) Eğik doğrusal kenar
    const pr = projectLine(reg.a, reg.b, reg.c, px, py);
    add([pr.x, pr.y], 'line');

    // 3) Çember yayı
    const dc = dist(P, [reg.cx, reg.cy]);
    if (dc > 1e-9) {
      add([reg.cx + (reg.rad * (px - reg.cx)) / dc, reg.cy + (reg.rad * (py - reg.cy)) / dc], 'disk');
    }

    // 4) Köşeler
    corners.forEach((k) => add(k, 'corner'));

    cands.sort((u, v) => u.d - v.d);
    const best = cands[0];
    const nearCorner = corners.find((k) => dist(k, best.q) < 1e-3);
    const q = nearCorner || best.q;
    const act = activeConstraints(reg, q[0], q[1], 1e-3);
    let kind = 'edge';
    if (nearCorner || act.length >= 2) kind = 'corner';
    else if (act.includes('disk') || best.tag === 'disk') kind = 'arc';
    return { q, d: dist(q, P), kind, active: act };
  }

  function bestCorner(reg, P) {
    const cs = regionCorners(reg);
    let best = cs[0], bd = dist(cs[0], P);
    cs.forEach((k) => { const d = dist(k, P); if (d < bd) { bd = d; best = k; } });
    return { q: best, d: bd };
  }

  function kindLabel(kind) {
    if (kind === 'interior') return 'İç nokta (kısıtlar bağlayıcı değil)';
    if (kind === 'corner') return 'Köşe noktası (iki kısıt kesişimi)';
    if (kind === 'arc') return 'Sınır (çember yayı)';
    return 'Sınır ortası (doğru kenar)';
  }

  function constraintName(reg, tag) {
    if (tag === 'line') return `${fmtLin(reg.a, reg.b)} = ${dec(reg.c)}`;
    if (tag === 'xMin') return `x = ${dec(reg.xMin)}`;
    if (tag === 'xMax') return `x = ${dec(reg.xMax)}`;
    return `(x − ${dec(reg.cx)})² + (y − ${dec(reg.cy)})² = ${dec(reg.rad * reg.rad)}`;
  }

  // ------------------------------------------------------------------ Adım 7: 1D çok tepeli eğri (s. 56)
  // Üç local maximum: A (≈0.16), B (≈0.43), C (≈0.70, global); [0, 1] uçlarında yükselip alçalarak iner.
  function multiPeakF(x) {
    return (
      3.1 * Math.exp(-Math.pow((x - 0.16) / 0.075, 2)) +
      4.7 * Math.exp(-Math.pow((x - 0.43) / 0.085, 2)) +
      7.2 * Math.exp(-Math.pow((x - 0.70) / 0.14, 2))
    );
  }

  function refinePeak(f, lo, hi) {
    const phi = (Math.sqrt(5) - 1) / 2;
    for (let i = 0; i < 40; i++) {
      const m1 = hi - phi * (hi - lo), m2 = lo + phi * (hi - lo);
      if (f(m1) < f(m2)) lo = m1; else hi = m2;
    }
    const x = (lo + hi) / 2;
    return { x, y: f(x) };
  }

  const PEAKS_REF = [
    Object.assign({ name: 'A' }, refinePeak(multiPeakF, 0.10, 0.24)),
    Object.assign({ name: 'B' }, refinePeak(multiPeakF, 0.35, 0.50)),
    Object.assign({ name: 'C' }, refinePeak(multiPeakF, 0.60, 0.82)),
  ];

  // [a, b] kısıt aralığındaki tüm local maxima'ları (iç tepeler + uç noktalar) ve global max'ı bulur
  function findLocalMaxima(a, b) {
    const N = 800;
    const h = (b - a) / N;
    const out = [];
    const tagName = (x) => {
      const hit = PEAKS_REF.find((p) => Math.abs(p.x - x) < 0.025);
      return hit ? hit.name : null;
    };
    // Sol uç
    if (multiPeakF(a) > multiPeakF(a + Math.min(1e-4, h / 2)) + 1e-9) {
      out.push({ x: a, y: multiPeakF(a), label: tagName(a) || 'sol uç', endpoint: true });
    }
    // İç tepeler
    for (let i = 1; i < N; i++) {
      const x0 = a + (i - 1) * h, x1 = a + i * h, x2 = a + (i + 1) * h;
      const y0 = multiPeakF(x0), y1 = multiPeakF(x1), y2 = multiPeakF(x2);
      if (y1 > y0 && y1 >= y2) {
        const pk = refinePeak(multiPeakF, x0, x2);
        if (!out.some((u) => Math.abs(u.x - pk.x) < 0.015)) {
          out.push({ x: pk.x, y: pk.y, label: tagName(pk.x) || 'tepe', endpoint: false });
        }
      }
    }
    // Sağ uç
    if (multiPeakF(b) > multiPeakF(b - Math.min(1e-4, h / 2)) + 1e-9) {
      out.push({ x: b, y: multiPeakF(b), label: tagName(b) || 'sağ uç', endpoint: true });
    }
    let bestY = -Infinity;
    out.forEach((p) => { if (p.y > bestY) bestY = p.y; });
    out.forEach((p) => { p.global = Math.abs(p.y - bestY) < 1e-5; });
    return out;
  }

  // ------------------------------------------------------------------ senaryo üreteci (saf)
  function makeEx1(r, def) {
    if (def) {
      const reg = NOTES_REGION;
      const P = [14, 15];
      const sol = closestPoint(reg, P);
      const bc = bestCorner(reg, P);
      return {
        reg, P,
        opt: [11.5, 12.5],
        t: 2.5,
        z: sol.d,
        dv: evalConstraints(reg, 11.5, 12.5).diskVal,
        bestCorner: bc,
        notes: true,
      };
    }
    for (let tries = 0; tries < 2000; tries++) {
      const c = r.pick([22, 23, 24]);
      const reg = { cx: 8, cy: 9, rad: 7, xMin: 2, xMax: 13, a: 1, b: 1, c, box: { x: [0, 18], y: [0, 18], xt: 2, yt: 2 } };
      const px = r.int(11, 16);
      const py = r.int(12, 17);
      if (px + py <= c + 2 || px + py > c + 8) continue;
      const pr = projectLine(1, 1, c, px, py);
      if (Math.abs(pr.x - pr.y) < 0.4) continue;
      if (pr.x < reg.xMin + 1 || pr.x > reg.xMax - 0.9) continue;
      const ev = evalConstraints(reg, pr.x, pr.y);
      if (!ev.feasible || ev.diskMax - ev.diskVal < 4) continue;
      const sol = closestPoint(reg, [px, py]);
      if (sol.kind !== 'edge' || sol.active.length !== 1 || sol.active[0] !== 'line') continue;
      const bc = bestCorner(reg, [px, py]);
      if (bc.d - sol.d < 0.35) continue;
      return {
        reg, P: [px, py],
        opt: [r4(pr.x), r4(pr.y)],
        t: r4(pr.t),
        z: sol.d,
        dv: r4(ev.diskVal),
        bestCorner: bc,
        notes: false,
      };
    }
    throw new Error('ex1 generation failed');
  }

  function makeEx2(r, def, reg) {
    if (def) {
      const P = [8, 8];
      const ev = evalConstraints(reg, P[0], P[1]);
      return { reg, P, opt: P, z: 0, dv: ev.diskVal, lv: ev.lineVal, notes: true };
    }
    const cands = [];
    for (let x = reg.xMin + 1; x <= reg.xMax - 1; x++) {
      for (let y = 4; y <= 14; y++) {
        if (x === reg.cx && y === reg.cy) continue;
        const ev = evalConstraints(reg, x, y);
        if (ev.feasible && ev.diskMax - ev.diskVal >= 8 && reg.c - ev.lineVal >= 2) {
          cands.push([x, y]);
        }
      }
    }
    const P = r.pick(cands);
    const ev = evalConstraints(reg, P[0], P[1]);
    return { reg, P, opt: P, z: 0, dv: ev.diskVal, lv: ev.lineVal, notes: false };
  }

  function makeLocChallenge(r, def, reg) {
    const PRESETS = [[6, 9], [15, 14], [16, 13], [8, 0.5]];
    const isPreset = (px, py) => PRESETS.some((u) => Math.abs(u[0] - px) < 0.01 && Math.abs(u[1] - py) < 0.01);
    if (def) {
      const P = [17, 12];
      const sol = closestPoint(reg, P);
      return { P, sol, expect: 'corner' };
    }
    const want = r.pick(['interior', 'edge', 'corner']);
    const pool = [];
    for (let px = 1; px <= 17; px++) {
      for (let py = 1; py <= 17; py++) {
        if (isPreset(px, py)) continue;
        const sol = closestPoint(reg, [px, py]);
        if (want === 'interior' && sol.kind === 'interior') {
          const ev = evalConstraints(reg, px, py);
          if (ev.diskMax - ev.diskVal >= 10 && reg.c - ev.lineVal >= 3 && px >= reg.xMin + 1 && px <= reg.xMax - 1) pool.push({ P: [px, py], sol });
        } else if (want === 'edge' && sol.kind === 'edge' && sol.active[0] === 'line') {
          if (sol.d >= 1.5 && sol.d <= 5 && bestCorner(reg, [px, py]).d - sol.d >= 0.4) pool.push({ P: [px, py], sol });
        } else if (want === 'corner' && sol.kind === 'corner' && sol.d >= 1.5 && sol.d <= 6) {
          const q = sol.q;
          if (Math.abs(q[0] - reg.xMax) < 0.01 && Math.abs(q[0] + q[1] - reg.c) < 0.01) {
            if (px >= reg.xMax + 2 && py >= q[1] + 1) pool.push({ P: [px, py], sol });
          }
        }
      }
    }
    const pick = r.pick(pool);
    return { P: pick.P, sol: pick.sol, expect: want };
  }

  // Adım 8 ("Sıra sende"): temiz sayılarla yeni hedef noktası ve doğrusal kısıt
  function makeTurn(r, def) {
    if (def) {
      const reg = {
        cx: 5, cy: 4, rad: 5, xMin: 1, xMax: 9, a: 1, b: 2, c: 15,
        box: { x: [0, 12], y: [0, 12], xt: 2, yt: 2 },
      };
      const P = [9, 8];
      const sol = closestPoint(reg, P);
      const pr = projectLine(1, 2, 15, 9, 8);
      const ev = evalConstraints(reg, pr.x, pr.y);
      return {
        reg, P,
        opt: [7, 4],
        t: 2,
        z: sol.d,
        dv: ev.diskVal,
        bestCorner: bestCorner(reg, P),
        notInNotes: true,
      };
    }
    const AB = [[1, 1], [1, 2], [2, 1], [3, 4], [4, 3]];
    for (let tries = 0; tries < 3000; tries++) {
      const [a, b] = r.pick(AB);
      const cx = r.pick([5, 6]), cy = r.pick([4, 5]), rad = 5;
      const xMin = cx - 4, xMax = cx + 4;
      // Doğrunun diskten üst-sağ köşeyi kesmesi için c seç
      const centerVal = a * cx + b * cy;
      const norm = Math.hypot(a, b);
      const c = Math.round(centerVal + r.int(10, 25) / 10 * norm);
      const reg = { cx, cy, rad, xMin, xMax, a, b, c, box: { x: [0, 12], y: [0, 12], xt: 2, yt: 2 } };
      const corners = regionCorners(reg);
      if (corners.length < 4) continue;
      // Hedef P seç: t temiz 1 ondalıklı olsun (Frac.isNice(1))
      const px = r.int(cx + 1, 11);
      const py = r.int(cy + 1, 11);
      const excess = a * px + b * py - c;
      if (excess <= 0) continue;
      const n2 = a * a + b * b;
      if (!OR.F(excess, n2).isNice(1)) continue;
      const t = excess / n2;
      if (t < 0.5 || t > 3.5) continue;
      const qx = r4(px - a * t), qy = r4(py - b * t);
      if (Math.abs(qx - qy) < 0.35) continue;
      if (qx < xMin + 0.5 || qx > xMax - 0.5) continue;
      const ev = evalConstraints(reg, qx, qy);
      if (!ev.feasible || ev.diskMax - ev.diskVal < 3) continue;
      const sol = closestPoint(reg, [px, py]);
      if (sol.kind !== 'edge' || sol.active.length !== 1 || sol.active[0] !== 'line') continue;
      if (sol.d < 1.2 || sol.d > 5.5) continue;
      const bc = bestCorner(reg, [px, py]);
      if (bc.d - sol.d < 0.35) continue;
      return {
        reg, P: [px, py],
        opt: [qx, qy],
        t: r4(t),
        z: sol.d,
        dv: r4(ev.diskVal),
        bestCorner: bc,
        notInNotes: false,
      };
    }
    throw new Error('turn generation failed');
  }

  function genMcqs(r, rs, def, ex1, ex2, loc, turn) {
    const lineStr1 = `${fmtLin(ex1.reg.a, ex1.reg.b)} = ${dec(ex1.reg.c)}`;
    const xMaxCorner = regionCorners(ex1.reg).find((k) => Math.abs(k[0] - ex1.reg.xMax) < 0.01 && Math.abs(k[0] + k[1] - ex1.reg.c) < 0.01);

    // Adım 1 MCQ
    const q1 = mcq(rs,
      `Feasible bölge dışbükey (convex) olsa bile bir <b>NLP</b> probleminin optimal çözümü nerede bulunabilir?`,
      [
        `Sınırın ortasında veya bölgenin içinde olabilir; köşede olmak zorunda değildir`,
        `LP gibi mutlaka bölgenin bir köşe noktasında (extreme point) bulunur`,
        `Her zaman yalnızca doğrusal olmayan kısıtın üzerinde bulunur`,
        `Her zaman bölgenin merkezinde bulunur`,
      ],
      0,
      `Ders notu (s. 55): Feasible bölge convex olsa bile NLP optimumu köşede olmak zorunda değildir; kenar ortasında (Örnek 4.1) ya da bölgenin içinde (Örnek 4.2) olabilir.`,
      {
        1: `Bu özellik LP için geçerlidir; doğrusal olmayan amaç fonksiyonunda en iyi nokta kenar ortasında veya içeride çıkabilir.`,
        2: `Bu örnekte optimum doğrusal kısıt (${lineStr1}) üzerindedir; çember üzerinde olmak zorunda değildir.`,
        3: `Optimum amaç fonksiyonunun hedef noktasına bağlıdır; bölgenin merkezinde olmak zorunda değildir.`,
      });

    // Adım 2 MCQ
    const q2 = mcq(rs,
      `f(x, y) = [(x − ${dec(ex1.P[0])})² + (y − ${dec(ex1.P[1])})²]<sup>0.5</sup> amaç fonksiyonunun <b>isocontour</b>'ları (f(x, y) = r eş-değer eğrileri) neye benzer?`,
      [
        `${ptTxt(ex1.P, 0)} merkezli, r yarıçaplı eş merkezli çemberler`,
        `Eğimi −1 olan paralel doğrular`,
        `${ptTxt([ex1.reg.cx, ex1.reg.cy], 0)} merkezli eş merkezli çemberler`,
        `Eksenlere paralel dikdörtgenler`,
      ],
      0,
      `[(x − ${dec(ex1.P[0])})² + (y − ${dec(ex1.P[1])})²]<sup>0.5</sup> = r denkleminin karesini alırsak (x − ${dec(ex1.P[0])})² + (y − ${dec(ex1.P[1])})² = r² çıkar: merkezi ${ptTxt(ex1.P, 0)}, yarıçapı r olan çemberler.`,
      {
        1: `Paralel doğrular LP'nin (doğrusal amaç fonksiyonunun) isocontour'larıdır.`,
        2: `${ptTxt([ex1.reg.cx, ex1.reg.cy], 0)} disk kısıtının merkezidir; amaç fonksiyonunun merkezi ${ptTxt(ex1.P, 0)} noktasıdır.`,
        3: `Öklid uzaklığı sabit tutulduğunda çember oluşur, dikdörtgen değil.`,
      });

    // Adım 3 MCQ
    const q3 = mcq(rs,
      `${ptTxt(ex1.P, 0)} merkezli isocontour çemberi r = 0 değerinden büyütülürken feasible bölgeye <b>ilk nerede</b> değiyor?`,
      [
        `${lineStr1} doğrusunun ortasında (köşe olmayan bir noktada)`,
        `${ptTxt(xMaxCorner, 0)} köşe noktasında`,
        `x = ${dec(ex1.reg.xMax)} düşey doğrusu üzerinde`,
        `(x − ${dec(ex1.reg.cx)})² + (y − ${dec(ex1.reg.cy)})² = 49 çember yayı üzerinde`,
      ],
      0,
      `Çember ${lineStr1} kenarına dik olarak ${ptTxt(ex1.opt, 2)} noktasında teğet olur. Bu nokta bir köşe değildir; en yakın köşe ${ptTxt(ex1.bestCorner.q, 2)} daha uzaktadır (${dec(ex1.bestCorner.d, 4)} &gt; ${dec(ex1.z, 4)}).`,
      {
        1: `Köşeye olan uzaklık ${dec(ex1.bestCorner.d, 4)} birim; çember oraya ulaşmadan önce eğik kenara değer.`,
        2: `x = ${dec(ex1.reg.xMax)} doğrusuna dik iniş y = ${dec(ex1.P[1])} verir, bu nokta ${lineStr1} kısıtını bozar.`,
        3: `Çember yayı hedefe doğru olan üst-sağ tarafta ${lineStr1} doğrusu tarafından kesilmiştir.`,
      });

    // Adım 5 MCQ
    const q5 = mcq(rs,
      `Tablodaki değerlere göre ${ptTxt(ex2.P, 0)} hedefi tüm kısıtları sıkı eşitsizlikle sağlıyor. Bu durumda optimum nerededir ve kaç kısıt bağlayıcıdır (binding)?`,
      [
        `Optimum bölgenin içindeki ${ptTxt(ex2.P, 0)} noktasıdır (z* = 0); hiçbir kısıt bağlayıcı değildir`,
        `Optimum en yakın kenardadır; en az bir kısıt mutlaka bağlayıcı olur`,
        `Optimum disk merkezi ${ptTxt([ex2.reg.cx, ex2.reg.cy], 0)} noktasıdır`,
        `Optimum ${lineStr1} doğrusu üzerindedir`,
      ],
      0,
      `Uzaklık negatif olamaz (z ≥ 0). ${ptTxt(ex2.P, 0)} zaten feasible olduğu için z = 0 değerine ulaşılır; daha küçüğü mümkün değildir. Hiçbir kısıt sınırda değildir (notlar s. 57).`,
      {
        1: `NLP'de kısıtsız optimum feasible bölgenin içindeyse sınırda olmak zorunda değildir; hiçbir kısıt bağlayıcı olmaz.`,
        2: `Disk merkezi kısıtın merkezidir; amaç ${ptTxt(ex2.P, 0)} noktasına uzaklığı minimize eder.`,
        3: `${lineStr1} üzerindeki her noktanın ${ptTxt(ex2.P, 0)} noktasına uzaklığı pozitiftir, 0 olamaz.`,
      });

    // Adım 6 MCQ (tahmin)
    const expIdx = loc.expect === 'interior' ? 0 : loc.expect === 'edge' ? 1 : 2;
    const locWhy = {
      0: loc.expect === 'interior' ? '' : `${ptTxt(loc.P, 0)} noktası en az bir kısıtı ihlal ediyor; feasible bölgenin içinde değil.`,
      1: loc.expect === 'edge' ? '' : (loc.expect === 'interior'
        ? `Önce hedef noktanın tüm kısıtları sağlayıp sağlamadığını kontrol et; sınırda olması gerekmiyor.`
        : `Tek bir kenara dik inildiğinde bulunan aday nokta diğer bir kısıtı ihlal ediyor; kenar ortasında feasible kalmıyor.`),
      2: loc.expect === 'corner' ? '' : (loc.expect === 'interior'
        ? `Önce hedef noktanın kendisi feasible mi kontrol et; köşeye gitmek uzaklığı gereksiz yere büyütür.`
        : `Eğik kenara dik inip diğer kısıtları kontrol et; köşelerden daha yakın bir feasible nokta var.`),
    };
    const locEx = loc.expect === 'interior'
      ? `${ptTxt(loc.P, 0)} tüm kısıtları sağladığı için bölgenin <b>içindedir</b> ⇒ optimum ${ptTxt(loc.sol.q, 2)}, z* = 0.`
      : loc.expect === 'edge'
        ? `${ptTxt(loc.P, 0)} noktasından ${constraintName(ex1.reg, loc.sol.active[0])} kenarına inilen dik ayak ${ptTxt(loc.sol.q, 2)} tüm kısıtları sağlar ⇒ optimum <b>sınır ortasında (kenar)</b>, z* = ${dec(loc.sol.d, 4)}.`
        : `${ptTxt(loc.P, 0)} noktasından tek kenarlara inilen dik ayaklar diğer kısıtı bozar ⇒ en yakın feasible nokta <b>köşe</b> ${ptTxt(loc.sol.q, 2)} olur, z* = ${dec(loc.sol.d, 4)}.`;
    const q6 = mcq(rs,
      `<b>Tahmin:</b> Hedef nokta <b>P = ${ptTxt(loc.P, 0)}</b> yapılırsa optimum hangi tür konumda çıkar? (Üstteki grafikte P'yi oraya taşıyıp doğrulayabilirsin.)`,
      [`İç nokta (z* = 0)`, `Sınır ortası — düz kenar`, `Köşe noktası (iki kısıt aktif)`],
      expIdx,
      locEx,
      locWhy,
      { optw: 170 });

    // Adım 7 MCQs
    const q7a = mcq(rs,
      `Ders notunun s. 56 şeklindeki <code>max f(x) s.t. 0 ≤ x ≤ 1</code> grafiğinde A, B, C üç tepedir (f(A) &lt; f(B) &lt; f(C)). Hangisi doğrudur?`,
      [
        `A, B ve C üçü de local maximum'dur; yalnızca C global maximum'dur`,
        `Yalnızca C local maximum'dur; A ve B extremum değildir`,
        `A, B ve C üçü de global maximum'dur`,
        `x = 0 ve x = 1 uç noktaları global maximum'dur`,
      ],
      0,
      `Her üç tepe de kendi yakın çevresindeki noktalardan yüksek olduğu için <b>local maximum</b>'dur; fakat tüm [0, 1] aralığındaki en yüksek değer yalnızca <b>C</b> noktasındadır (global maximum).`,
      {
        1: `A ve B de yakın komşularından büyüktür; yani ikisi de birer local maximum'dur.`,
        2: `Global maximum tüm feasible bölgedeki en büyük değerdir; f(A) ve f(B), f(C) değerinden küçüktür.`,
        3: `x = 0 noktasında eğri yükseliyor, x = 1 noktasında alçalıyor; ikisi de maksimum değil.`,
      });

    const q7b = mcq(rs,
      `Kısıt aralığını <b>0 ≤ x ≤ 0.62</b> olarak daraltırsak (sağ sınır C tepesine ulaşmadan önce kesilirse) sağ uç <b>x = 0.62</b> için ne söylenir?`,
      [
        `Eğri x = 0.62 değerinde hâlâ yükseldiği için sağ uç hem local hem global maximum olur`,
        `Türevi sıfır olmadığı için local maximum olamaz`,
        `C tepesi yine global maximum olarak kalır`,
        `Hiçbir local maximum kalmaz`,
      ],
      0,
      `Local maximum tanımı yalnız <b>feasible</b> komşulara bakar. [0, 0.62] aralığında x = 0.62 noktasının solundaki yakın noktalar daha alçaktır (f(0.62) ≈ ${dec(multiPeakF(0.62), 2)} &gt; f(B) ≈ ${dec(PEAKS_REF[1].y, 2)}); bu yüzden sağ uç hem local hem global maximum olur.`,
      {
        1: `Kısıtlı problemlerde türev sıfır olmasa da sınır (uç) noktaları local extremum olabilir.`,
        2: `C tepesi x ≈ 0.70 değerindedir ve artık [0, 0.62] feasible aralığının dışındadır.`,
        3: `A, B ve sağ uç x = 0.62 hepsi local maximum olarak kalır.`,
      });

    // Adım 8 Part A MCQ
    const turnLine = `${fmtLin(turn.reg.a, turn.reg.b)} = ${dec(turn.reg.c)}`;
    const q8 = mcq(rs,
      `<b>Karar:</b> ${ptTxt(turn.P, 0)} merkezli çember büyütülürken feasible bölgeye <b>ilk nerede</b> değiyor?`,
      [
        `${turnLine} doğrusunun üzerinde (kenar ortasında)`,
        `x = ${dec(turn.reg.xMax)} düşey sınırında`,
        `(x − ${dec(turn.reg.cx)})² + (y − ${dec(turn.reg.cy)})² = ${dec(turn.reg.rad * turn.reg.rad)} çember yayı üzerinde`,
        `${ptTxt(turn.P, 0)} zaten bölgenin içindedir (z* = 0)`,
      ],
      0,
      `Doğru: ${ptTxt(turn.P, 0)} noktası ${fmtLin(turn.reg.a, turn.reg.b)} ≤ ${dec(turn.reg.c)} kısıtını aşar (${dec(turn.reg.a * turn.P[0] + turn.reg.b * turn.P[1])} &gt; ${dec(turn.reg.c)}). Büyüyen çember ilk olarak ${turnLine} kenarına teğet olur; şimdi temas noktasını hesaplayabilirsin.`,
      {
        1: `Yarıçap kaydırıcısını büyütüp bak: çember x = ${dec(turn.reg.xMax)} doğrusuna varmadan önce eğik doğruya değiyor.`,
        2: `Üst-sağ tarafta çember yayını kesen ${turnLine} doğrusu hedefe daha yakındır.`,
        3: `${ptTxt(turn.P, 0)} için ${fmtLin(turn.reg.a, turn.reg.b)} = ${dec(turn.reg.a * turn.P[0] + turn.reg.b * turn.P[1])} &gt; ${dec(turn.reg.c)}; yani hedef feasible değil.`,
      });

    // Adım 9: 5 soruluk tuzak testi
    // 1) LP / NLP kapsam ve köşe yanılgısı
    const z1 = mcq(rs,
      `Aşağıdaki ifadelerden hangisi NLP için <b>doğrudur</b>?`,
      [
        `Feasible bölge convex olsa bile optimal çözüm köşede (extreme point) olmak zorunda değildir`,
        `Feasible bölge convex ise optimal çözüm mutlaka bir köşededir`,
        `NLP'de yalnızca amaç fonksiyonu doğrusal olmayabilir; kısıtlar her zaman doğrusaldır`,
        `LP ile NLP birbirinden tamamen ayrık problem sınıflarıdır`,
      ],
      0,
      `Ders notu (s. 55): Feasible bölge convex olsa bile NLP optimumu sınır ortasında veya iç noktada olabilir. Ayrıca LP, NLP'nin özel bir hâlidir ve NLP'de kısıtlar da doğrusal olmayabilir.`,
      {
        1: `Bu kural LP için geçerlidir; Örnek 4.1 ve 4.2 bunun NLP'de geçerli olmadığını gösterir.`,
        2: `NLP'de amaç fonksiyonu ve/veya herhangi bir kısıt doğrusal olmayabilir (örneğin disk kısıtı).`,
        3: `Notlar: "An LP is a special case of nonlinear programming!"`,
      });

    // 2) Hedef içeride mi dışarıda mı?
    const inTarget = def ? [7, 10] : ex2.P;
    const inEv = evalConstraints(ex1.reg, inTarget[0], inTarget[1]);
    const z2Lead = ex1.notes
      ? `Örnek 4.1'in kısıtları altında`
      : `Aynı kısıtlar altında (disk ≤ 49, 2 ≤ x ≤ 13, x + y ≤ ${dec(ex1.reg.c)})`;
    const z2 = mcq(rs,
      `${z2Lead} <code>min [(x − ${dec(inTarget[0])})² + (y − ${dec(inTarget[1])})²]<sup>0.5</sup></code> problemi veriliyor. (${dec(inTarget[0])} − 8)² + (${dec(inTarget[1])} − 9)² = ${dec(inEv.diskVal)} ≤ 49, x ∈ [2, 13] ve x + y = ${dec(inEv.lineVal)} ≤ ${dec(ex1.reg.c)}. Optimal çözüm nedir?`,
      [
        `${ptTxt(inTarget, 0)} ve z* = 0; nokta bölgenin içinde, bağlayıcı kısıt yok`,
        `${ptTxt(ex1.opt, 2)}; çünkü optimum daima ${lineStr1} üzerindedir`,
        `(8, 9); çünkü disk merkezi her zaman optimumdur`,
        `En yakın köşe noktası`,
      ],
      0,
      `Hedef ${ptTxt(inTarget, 0)} tüm kısıtları sağladığından feasible'dir. Uzaklık ≥ 0 olduğu için z* = 0 en küçük değerdir; çözüm bölgenin içindedir.`,
      {
        1: `${lineStr1} üzerindeki noktaların hedefe uzaklığı 0'dan büyüktür.`,
        2: `(8, 9) disk kısıtının merkezidir, amaç fonksiyonunun değil.`,
        3: `Köşeye gitmek uzaklığı 0'dan büyütür.`,
      });

    // 3) Kısıt kontrolü tuzağı (dik ayak diğer kısıtı bozarsa!)
    const z3 = mcq(rs,
      `Doğrusal bir kısıta (örneğin x + y = 24) dik inip aday nokta bulduktan sonra sınavda <b>mutlaka</b> ne yapmalısın?`,
      [
        `Aday noktanın diğer tüm kısıtları (disk, x ≥ 2, x ≤ 13) sağladığını kontrol etmelisin`,
        `Hiçbir şey; eğik doğruya dik inen nokta her zaman feasible'dir`,
        `Bulunan uzaklığın karesini alıp bırakmalısın`,
        `Noktayı en yakın tam sayıya yuvarlamalısın`,
      ],
      0,
      `Dik ayak başka bir kısıtı ihlal ediyorsa (örneğin x &gt; 13 çıkarsa) o nokta feasible değildir; bu durumda optimum genellikle iki kısıtın kesiştiği <b>köşede</b> çıkar.`,
      {
        1: `Örneğin P = (17, 13) için x + y = 24 doğrusuna dik ayak (14, 10) çıkar ama x ≤ 13 kısıtını bozar!`,
        2: `Amaç uzaklık (karekök) ise karesini bırakmak yanlış z* verir.`,
        3: `NLP sürekli değişkenlidir; tamsayıya yuvarlama gerekmez ve optimumu bozar.`,
      });

    // 4) Uzaklık vs uzaklığın karesi / fark toplamı / tek eksen farkı tuzağı
    const p4 = def ? [14, 15] : ex1.P;
    const opt4 = def ? [11.5, 12.5] : ex1.opt;
    const t4 = def ? 2.5 : ex1.t;
    const z4v = def ? 3.5355 : r4(ex1.z);
    const z4sq = r2(2 * t4 * t4);
    const z4man = r2(2 * t4);
    const z4 = mcq(rs,
      `Hedef ${ptTxt(p4, 0)} ve optimal temas noktası ${ptTxt(opt4, 2)} ise <code>min [(x − ${dec(p4[0])})² + (y − ${dec(p4[1])})²]<sup>0.5</sup></code> probleminin optimal amaç değeri z* kaçtır?`,
      [dec(z4v, 4), dec(z4sq, 2), dec(z4man, 2), dec(t4, 2)],
      0,
      `z* = √((${dec(p4[0])} − ${dec(opt4[0])})² + (${dec(p4[1])} − ${dec(opt4[1])})²) = √(${dec(z4sq, 2)}) ≈ <b>${dec(z4v, 4)}</b>.`,
      {
        1: `Karekök almayı unuttun: ${dec(z4sq, 2)} değeri uzaklığın karesidir (z*²).`,
        2: `${dec(z4man, 2)} iki farkın toplamıdır (|Δx| + |Δy|); Öklid uzaklığı √(Δx² + Δy²) olur.`,
        3: `${dec(t4, 2)} yalnız tek eksendeki farktır (Δx); iki eksen birden değiştiği için √(Δx² + Δy²) gerekir.`,
      }, { optw: 135 });

    // 5) Local vs global extremum
    const z5 = mcq(rs,
      `Bir maksimizasyon NLP'sinde feasible x noktasının yakın çevresindeki tüm feasible x' noktaları için f(x) ≥ f(x') sağlanıyor. Ne kesindir?`,
      [
        `x bir local maximum'dur; ama global maximum olmak zorunda değildir`,
        `x kesinlikle global maximum'dur`,
        `x kesinlikle feasible bölgenin köşesidir`,
        `x noktasında amaç fonksiyonu doğrusaldır`,
      ],
      0,
      `Tanım gereği x bir <b>local maximum</b>'dur. Ancak feasible bölgenin başka bir yerinde daha yüksek bir tepe bulunabilir (s. 56'daki A ve B noktaları gibi).`,
      {
        1: `Sadece yakın komşulukta en büyük olmak global optimumu garanti etmez; daha uzakta daha yüksek bir tepe olabilir.`,
        2: `Local maximum iç noktada, kenarda ya da köşede olabilir.`,
        3: `Local maximum tanımı doğrusal olmayan fonksiyonlar için de geçerlidir.`,
      });

    return { q1, q2, q3, q5, q6, q7a, q7b, q8, quiz: [z1, z2, z3, z4, z5] };
  }

  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const ex1 = makeEx1(r, def);
    const ex2 = makeEx2(r, def, ex1.reg);
    const loc = makeLocChallenge(r, def, ex1.reg);
    const turn = makeTurn(r, def);
    const mcqs = genMcqs(r, rs, def, ex1, ex2, loc, turn);
    return { seed, def, ex1, ex2, loc, turn, mcqs };
  }

  // ------------------------------------------------------------------ saf sayı soruları & tablo
  function step4Specs(ex1) {
    const { reg, P, opt, t, z, dv, bestCorner: bc } = ex1;
    const [px, py] = P, [qx, qy] = opt;
    const tol = 0.005, tolZ = 0.006, tolD = 0.01;
    return [
      {
        label: `① Dik iniş parametresi t = (${dec(px)} + ${dec(py)} − ${dec(reg.c)}) ÷ (1² + 1²) =`,
        aria: 'dik iniş parametresi t',
        ans: t, tol, show: dec(t),
        sol: `t = (${dec(px + py - reg.c)}) ÷ 2 = ${dec(t)}`,
        ok: `t = ${dec(t)}`,
        hint: 'Önce pₓ + pᵧ − c farkını bul, sonra 1² + 1² = 2 ile böl.',
        traps: [
          safeTrap(t, px + py - reg.c, tol, 0.02, '2 ile bölmeyi unuttun: x + y = c doğrusunun normal vektörü (1, 1) olduğu için 1² + 1² = 2 ile bölünür.'),
          safeTrap(t, -t, tol, 0.02, 'İşaret ters: hedef nokta doğrunun üst tarafında olduğundan t pozitif çıkar.'),
        ].filter(Boolean),
      },
      {
        label: `② Temas noktasının apsisi x* = ${dec(px)} − t =`,
        aria: 'temas noktası x yıldız',
        ans: qx, tol, show: dec(qx),
        sol: `x* = ${dec(px)} − ${dec(t)} = ${dec(qx)}`,
        ok: `x* = ${dec(qx)}`,
        hint: `Hedefin x koordinatından (${dec(px)}) bulduğun t değerini çıkar.`,
        traps: [
          safeTrap(qx, px, tol, 0.02, 'Bu hedef noktanın x koordinatı; feasible değil.'),
          safeTrap(qx, px + t, tol, 0.02, 't değerini ekledin; bölgeye doğru inmek için çıkarman gerekir.'),
          safeTrap(qx, qy, tol, 0.02, 'Bu y* değeri; x* için hedefin x koordinatından t çıkar.'),
          safeTrap(qx, reg.xMax, tol, 0.02, 'Bu sağ köşenin x değeri; dik iniş eğik kenarın ortasına düşer.'),
        ].filter(Boolean),
      },
      {
        label: `③ Temas noktasının ordinatı y* = ${dec(py)} − t =`,
        aria: 'temas noktası y yıldız',
        ans: qy, tol, show: dec(qy),
        sol: `y* = ${dec(py)} − ${dec(t)} = ${dec(qy)}`,
        ok: `y* = ${dec(qy)}`,
        hint: `Hedefin y koordinatından (${dec(py)}) bulduğun t değerini çıkar.`,
        traps: [
          safeTrap(qy, py, tol, 0.02, 'Bu hedef noktanın y koordinatı; feasible değil.'),
          safeTrap(qy, py + t, tol, 0.02, 't değerini ekledin; bölgeye doğru inmek için çıkarman gerekir.'),
          safeTrap(qy, qx, tol, 0.02, 'Bu x* değeri; y* için hedefin y koordinatından t çıkar.'),
        ].filter(Boolean),
      },
      {
        label: `④ En kısa uzaklık z* = √((${dec(px)} − x*)² + (${dec(py)} − y*)²) =`,
        aria: 'optimal uzaklık z yıldız',
        ans: r4(z), tol: tolZ, show: dec(r4(z)),
        sol: `z* = √(${dec(r2(t * t))} + ${dec(r2(t * t))}) = √${dec(r2(2 * t * t))} ≈ ${dec(r4(z))} (4 ondalık)`,
        ok: `z* ≈ ${dec(r4(z))}`,
        unit: '(4 ondalık)',
        hint: 'İki koordinat farkının karelerini topla ve karekökünü al.',
        traps: [
          safeTrap(r4(z), r2(z * z), tolZ, 0.03, 'Karekök almayı unuttun; yazdığın sayı uzaklığın karesi (z*²).'),
          safeTrap(r4(z), r2(2 * t), tolZ, 0.02, 'Farkları doğrudan topladın (|Δx| + |Δy|); Öklid uzaklığı √(Δx² + Δy²) olarak hesaplanır.'),
          safeTrap(r4(z), t, tolZ, 0.02, 'Bu yalnızca tek eksendeki fark; iki eksen birden değiştiği için √2 ile çarpılmalı.'),
          safeTrap(r4(z), r4(bc.d), tolZ, 0.02, 'Bu en yakın köşeye olan uzaklık; kenarın ortasındaki dik ayak daha yakındır.'),
        ].filter(Boolean),
      },
      {
        label: `⑤ Disk kısıtı kontrolü: (x* − ${dec(reg.cx)})² + (y* − ${dec(reg.cy)})² =`,
        aria: 'disk kısıtı kontrol değeri',
        ans: r4(dv), tol: tolD, show: dec(r4(dv)),
        sol: `(${dec(r4(qx - reg.cx))})² + (${dec(r4(qy - reg.cy))})² = ${dec(r4(dv))} ≤ ${dec(reg.rad * reg.rad)} ✓`,
        ok: `${dec(r4(dv))} ≤ ${dec(reg.rad * reg.rad)} — nokta diskin içinde ✓`,
        hint: `x* ve y* değerlerini (x − ${dec(reg.cx)})² + (y − ${dec(reg.cy)})² ifadesine yerleştir.`,
        traps: [
          safeTrap(r4(dv), r4(Math.sqrt(dv)), tolD, 0.03, 'Karekök aldın; disk kısıtının sol tarafı uzaklığın karesidir.'),
          safeTrap(r4(dv), reg.rad * reg.rad, tolD, 0.03, 'Bu kısıtın sağ tarafı (üst sınır); sol tarafın değerini hesapla.'),
        ].filter(Boolean),
      },
    ];
  }

  function step5Table(ex2) {
    const { reg, P, dv, lv } = ex2;
    const [px, py] = P;
    const tol = 0.01;
    return {
      head: ['Kısıt', `${ptTxt(P, 0)} için sol taraf`, 'Koşul'],
      hint: `${ptTxt(P, 0)} koordinatlarını ilgili kısıtın sol tarafına yerleştir.`,
      rows: [
        [
          `(x − ${dec(reg.cx)})² + (y − ${dec(reg.cy)})²`,
          {
            ans: dv, tol, show: dec(dv), aria: 'disk kısıtı sol tarafı',
            hint: `(${dec(px)} − ${dec(reg.cx)})² + (${dec(py)} − ${dec(reg.cy)})² değerini hesapla.`,
            traps: [
              safeTrap(dv, Math.sqrt(dv), tol, 0.03, 'Karekök alma; kısıtta kareler toplamı var.'),
              safeTrap(dv, reg.rad * reg.rad, tol, 0.03, 'Sağ tarafı değil, sol tarafın değerini yaz.'),
            ].filter(Boolean),
          },
          `≤ ${dec(reg.rad * reg.rad)}`,
        ],
        [
          `x`,
          {
            ans: px, tol, show: dec(px), aria: 'x koordinatı',
            hint: `Hedef noktanın x bileşenini yaz.`,
            traps: [safeTrap(px, py, tol, 0.02, 'Bu y koordinatı; x koordinatını yaz.')].filter(Boolean),
          },
          `${dec(reg.xMin)} ≤ x ≤ ${dec(reg.xMax)}`,
        ],
        [
          `${fmtLin(reg.a, reg.b)}`,
          {
            ans: lv, tol, show: dec(lv), aria: 'x artı y değeri',
            hint: `Hedef noktanın iki koordinatını topla.`,
            traps: [safeTrap(lv, reg.c, tol, 0.02, 'Sağ tarafı değil, pₓ + pᵧ toplamını yaz.')].filter(Boolean),
          },
          `≤ ${dec(reg.c)}`,
        ],
      ],
    };
  }

  function step8Specs(T) {
    const { reg, P, opt, t, z, dv, bestCorner: bc } = T;
    const [px, py] = P, [qx, qy] = opt;
    const { a, b, c, cx, cy, rad } = reg;
    const n2 = a * a + b * b;
    const excess = a * px + b * py - c;
    const tol = 0.005, tolZ = 0.006, tolD = 0.01;
    const aMul = a === 1 ? '' : `${a}·`;
    const bMul = b === 1 ? '' : `${b}·`;
    return [
      {
        label: `① Dik iniş parametresi t = (${aMul}${dec(px)} + ${bMul}${dec(py)} − ${dec(c)}) ÷ (${a}² + ${b}²) =`,
        aria: 'sıra sende t parametresi',
        ans: t, tol, show: dec(t),
        sol: `t = ${dec(excess)} ÷ ${n2} = ${dec(t)}`,
        ok: `t = ${dec(t)}`,
        hint: `Pay = ${fmtLin(a, b)} − ${dec(c)} değerini P noktasında hesapla; payda = ${a}² + ${b}² = ${n2}.`,
        traps: [
          safeTrap(t, excess, tol, 0.02, `${n2} ile bölmeyi unuttun (a² + b² = ${a}² + ${b}²).`),
          safeTrap(t, excess / (a + b), tol, 0.02, `Paydada a + b değil, a² + b² = ${n2} olmalı.`),
          safeTrap(t, -t, tol, 0.02, 'İşaret ters: P noktası doğrunun dış tarafında olduğundan t pozitif çıkar.'),
        ].filter(Boolean),
      },
      {
        label: `② Temas noktasının apsisi x* = ${dec(px)} − ${aMul}t =`,
        aria: 'sıra sende x yıldız',
        ans: qx, tol, show: dec(qx),
        sol: `x* = ${dec(px)} − ${aMul}${dec(t)} = ${dec(qx)}`,
        ok: `x* = ${dec(qx)}`,
        hint: `Normal vektör (${a}, ${b}) olduğundan x* = pₓ − ${aMul}t.`,
        traps: [
          safeTrap(qx, px, tol, 0.02, 'Bu hedef noktanın x koordinatı; feasible değil.'),
          safeTrap(qx, px + a * t, tol, 0.02, 'İşaret ters: bölgeye doğru inmek için çıkarman gerekir.'),
          safeTrap(qx, qy, tol, 0.02, 'Bu y* değeri; x* için pₓ değerini kullan.'),
          a !== 1 ? safeTrap(qx, px - t, tol, 0.02, `t değerini x katsayısı a = ${a} ile çarpmayı unuttun.`) : null,
        ].filter(Boolean),
      },
      {
        label: `③ Temas noktasının ordinatı y* = ${dec(py)} − ${bMul}t =`,
        aria: 'sıra sende y yıldız',
        ans: qy, tol, show: dec(qy),
        sol: `y* = ${dec(py)} − ${bMul}${dec(t)} = ${dec(qy)}`,
        ok: `y* = ${dec(qy)}`,
        hint: `Normal vektör (${a}, ${b}) olduğundan y* = pᵧ − ${bMul}t.`,
        traps: [
          safeTrap(qy, py, tol, 0.02, 'Bu hedef noktanın y koordinatı; feasible değil.'),
          safeTrap(qy, py + b * t, tol, 0.02, 'İşaret ters: bölgeye doğru inmek için çıkarman gerekir.'),
          safeTrap(qy, qx, tol, 0.02, 'Bu x* değeri; y* için pᵧ değerini kullan.'),
          b !== 1 ? safeTrap(qy, py - t, tol, 0.02, `t değerini y katsayısı b = ${b} ile çarpmayı unuttun.`) : null,
        ].filter(Boolean),
      },
      {
        label: `④ En kısa uzaklık z* = √((${dec(px)} − x*)² + (${dec(py)} − y*)²) =`,
        aria: 'sıra sende z yıldız',
        ans: r4(z), tol: tolZ, show: dec(r4(z)),
        sol: `z* = √((${dec(r4(px - qx))})² + (${dec(r4(py - qy))})²) ≈ ${dec(r4(z))} (4 ondalık)`,
        ok: `z* ≈ ${dec(r4(z))}`,
        unit: '(4 ondalık)',
        hint: 'İki koordinat farkının karelerini topla ve karekökünü al.',
        traps: [
          safeTrap(r4(z), r2(z * z), tolZ, 0.03, 'Karekök almayı unuttun; bu değer uzaklığın karesi.'),
          safeTrap(r4(z), r2(Math.abs(px - qx) + Math.abs(py - qy)), tolZ, 0.02, 'Farkları doğrudan topladın; Öklid uzaklığı √(Δx² + Δy²) olur.'),
          safeTrap(r4(z), t, tolZ, 0.02, `t yalnızca parametredir; uzaklık t·√(${a}² + ${b}²) olarak bulunur.`),
          safeTrap(r4(z), r4(bc.d), tolZ, 0.02, 'Bu en yakın köşeye olan uzaklık; kenardaki dik ayak daha yakındır.'),
        ].filter(Boolean),
      },
      {
        label: `⑤ Disk kısıtı kontrolü: (x* − ${dec(cx)})² + (y* − ${dec(cy)})² =`,
        aria: 'sıra sende disk kontrolü',
        ans: r4(dv), tol: tolD, show: dec(r4(dv)),
        sol: `(${dec(r4(qx - cx))})² + (${dec(r4(qy - cy))})² = ${dec(r4(dv))} ≤ ${dec(rad * rad)} ✓`,
        ok: `${dec(r4(dv))} ≤ ${dec(rad * rad)} — diğer kısıtlar da sağlanıyor ✓`,
        hint: `Bulduğun (x*, y*) noktasını (x − ${dec(cx)})² + (y − ${dec(cy)})² içine koy.`,
        traps: [
          safeTrap(r4(dv), r4(Math.sqrt(dv)), tolD, 0.03, 'Karekök alma; disk kısıtında kareler toplamı vardır.'),
          safeTrap(r4(dv), rad * rad, tolD, 0.03, 'Sağ tarafı değil, sol tarafın değerini yaz.'),
        ].filter(Boolean),
      },
    ];
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'LP ve NLP farkı', sc: true, nt: true },
    { t: 'Isocontour', sc: true, nt: true },
    { t: 'İlk temas', sc: true, nt: true },
    { t: 'Temas hesabı', sc: true, nt: true },
    { t: 'İç nokta (Ex 4.2)', sc: true, nt: true },
    { t: 'İç, kenar, köşe', sc: true },
    { t: 'Local ve global' },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .ng-wrap { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(220px, 0.85fr); gap: 14px; align-items: start; }
    @media (max-width: 720px) { .ng-wrap { grid-template-columns: 1fr; } }
    .ng-chk { list-style: none; padding: 0; margin: 8px 0; display: flex; flex-direction: column; gap: 5px; font-size: 13.5px; }
    .ng-chk li { display: flex; justify-content: space-between; gap: 8px; padding: 5px 8px; border-radius: 7px; border: 1px solid var(--line); background: var(--bg); font-family: var(--mono); font-size: 12.5px; }
    .ng-chk li.ok { border-color: var(--good); background: var(--good-soft); }
    .ng-chk li.bad { border-color: var(--bad); background: var(--bad-soft); }
    .ng-chk li.bind { border-color: var(--acc); background: var(--acc-soft); }
    .ng-badges { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
    .ng-badge { padding: 3px 9px; border-radius: 999px; font-size: 12.5px; font-weight: 600; border: 1px solid var(--line); background: var(--bg); color: var(--muted); }
    .ng-badge.on { border-color: var(--good); background: var(--good-soft); color: var(--good); }
    .ng-ctrl { display: flex; flex-direction: column; gap: 8px; }
    .ng-ctrl label { font-size: 13px; display: block; }
    .ng-ctrl label[hidden] { display: none; }
    .ng-legend { display: flex; flex-wrap: wrap; gap: 6px 12px; font-size: 12px; color: var(--muted); margin-top: 6px; justify-content: center; }
    .ng-lg { display: inline-block; width: 11px; height: 11px; border-radius: 3px; vertical-align: -1px; margin-right: 4px; }
    .ng-formula { font-size: 18px; white-space: normal; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px 10px; }
  `;

  // ------------------------------------------------------------------ SVG etiket yerleştirici (çakışma ve kesilme sıfır)
  function placeLabels(items, bounds) {
    const out = items.map((it) => {
      const fs = it.fs || 11.5;
      const w = Math.max(18, it.text.length * (fs * 0.62) + 8);
      const h = fs + 5;
      let cx = it.x + (it.dx || 0);
      let cy = it.y + (it.dy || 0);
      cx = clamp(cx, bounds.x0 + w / 2, bounds.x1 - w / 2);
      cy = clamp(cy, bounds.y0 + h / 2, bounds.y1 - h / 2);
      return Object.assign({}, it, { cx, cy, w, h, fs });
    });

    for (let iter = 0; iter < 30; iter++) {
      let moved = false;
      for (let i = 0; i < out.length; i++) {
        for (let j = i + 1; j < out.length; j++) {
          const a = out[i], b = out[j];
          const ox = (a.w + b.w) / 2 + 5 - Math.abs(a.cx - b.cx);
          const oy = (a.h + b.h) / 2 + 4 - Math.abs(a.cy - b.cy);
          if (ox > 0 && oy > 0) {
            moved = true;
            if (oy <= ox + 6) {
              const s = a.cy <= b.cy ? -1 : 1;
              if (!a.fixed) a.cy += s * (oy / 2 + 1);
              if (!b.fixed) b.cy -= s * (oy / 2 + 1);
            } else {
              const s = a.cx <= b.cx ? -1 : 1;
              if (!a.fixed) a.cx += s * (ox / 2 + 1);
              if (!b.fixed) b.cx -= s * (ox / 2 + 1);
            }
            a.cx = clamp(a.cx, bounds.x0 + a.w / 2, bounds.x1 - a.w / 2);
            a.cy = clamp(a.cy, bounds.y0 + a.h / 2, bounds.y1 - a.h / 2);
            b.cx = clamp(b.cx, bounds.x0 + b.w / 2, bounds.x1 - b.w / 2);
            b.cy = clamp(b.cy, bounds.y0 + b.h / 2, bounds.y1 - b.h / 2);
          }
        }
      }
      if (!moved) break;
    }
    return out;
  }

  function renderLabels(placed) {
    return placed.map((l) =>
      `<text x="${l.cx.toFixed(1)}" y="${(l.cy + l.fs * 0.35).toFixed(1)}" text-anchor="middle" class="w-halo" style="font-size:${l.fs}px;font-weight:${l.bold ? 700 : 600};fill:${l.color || 'var(--ink)'};font-family:${l.mono ? 'var(--mono)' : 'var(--font)'}">${l.text}</text>`
    ).join('');
  }

  // ------------------------------------------------------------------ Ortak 2B bölge çizici
  // o: { reg, id, circles: [{P, r, stroke, dash, w}], segs: [[p,q,attrs]], points: [{p, r, fill, stroke, handle, lbl, dx, dy, color}],
  //      hlActive: ['line'|'disk'|'xMin'|'xMax'], showCorners, showRegionLabel, hideConstraints }
  function drawRegionPlane(svg, o) {
    const reg = o.reg;
    const pl = plane(svg, {
      x: reg.box.x, y: reg.box.y, xt: reg.box.xt || 2, yt: reg.box.yt || 2,
      xl: 'x', yl: 'y', W: 440, narrow: 340,
    });
    const { W, H, X, Y } = pl;
    const L = 34, Rt = 16, T = 16, B = 32;
    const clipId = `ng-clip-${o.id}`;
    const hatchId = `ng-hatch-${o.id}`;
    const poly = regionPoly(reg, 150);
    const scaleX = (X(1) - X(0)); // eşit ölçek (plane H otomatik)
    const hl = new Set(o.hlActive || []);

    let g = hatchDef(hatchId, 'var(--bad)');
    g += `<defs><clipPath id="${clipId}"><rect x="${L}" y="${T}" width="${W - L - Rt}" height="${H - T - B}"/></clipPath></defs>`;

    // Izgara
    for (let xv = reg.box.x[0]; xv <= reg.box.x[1]; xv += reg.box.xt || 2) {
      g += `<line x1="${X(xv).toFixed(1)}" y1="${T}" x2="${X(xv).toFixed(1)}" y2="${H - B}" stroke="var(--line)" stroke-width="0.7"/>`;
    }
    for (let yv = reg.box.y[0]; yv <= reg.box.y[1]; yv += reg.box.yt || 2) {
      g += `<line x1="${L}" y1="${Y(yv).toFixed(1)}" x2="${W - Rt}" y2="${Y(yv).toFixed(1)}" stroke="var(--line)" stroke-width="0.7"/>`;
    }

    // Kırpılmış çizim alanı
    g += `<g clip-path="url(#${clipId})">`;
    if (!o.hideConstraints) {
      // Uygunsuz alan: hafif kırmızı tarama (yalnız renge güvenme)
      g += `<rect x="${L}" y="${T}" width="${W - L - Rt}" height="${H - T - B}" fill="url(#${hatchId})"/>`;
      // Feasible bölge: arka planı temizle + dolgu + kenarlık
      g += pl.poly(poly, `fill="var(--card)" stroke="none"`);
      g += pl.poly(poly, `fill="var(--acc)" fill-opacity="0.18" stroke="var(--acc)" stroke-width="1.8"`);

      // Kısıt sınırları
      const cDisk = hl.has('disk') ? 'var(--c-acc)' : 'var(--acc)';
      const wDisk = hl.has('disk') ? 2.8 : 1.3;
      g += `<circle cx="${X(reg.cx).toFixed(1)}" cy="${Y(reg.cy).toFixed(1)}" r="${(reg.rad * scaleX).toFixed(1)}" fill="none" stroke="${cDisk}" stroke-width="${wDisk}" ${hl.has('disk') ? '' : 'stroke-dasharray="4 3" opacity="0.75"'}/>`;

      const cXmin = hl.has('xMin') ? 'var(--c-acc)' : 'var(--acc)';
      g += pl.line(1, 0, reg.xMin, `stroke="${cXmin}" stroke-width="${hl.has('xMin') ? 2.8 : 1.2}" ${hl.has('xMin') ? '' : 'stroke-dasharray="4 3" opacity="0.7"'}`);

      const cXmax = hl.has('xMax') ? 'var(--c-acc)' : 'var(--acc)';
      g += pl.line(1, 0, reg.xMax, `stroke="${cXmax}" stroke-width="${hl.has('xMax') ? 2.8 : 1.2}" ${hl.has('xMax') ? '' : 'stroke-dasharray="4 3" opacity="0.7"'}`);

      const cLine = hl.has('line') ? 'var(--c-acc)' : 'var(--c-conf)';
      g += pl.line(reg.a, reg.b, reg.c, `stroke="${cLine}" stroke-width="${hl.has('line') ? 3 : 1.7}"`);
    }

    // LP paralel doğruları (Adım 2 karşılaştırması için)
    (o.extraLines || []).forEach((ln) => {
      g += pl.line(ln.a, ln.b, ln.c, ln.attrs);
    });

    // Isocontour çemberleri
    (o.circles || []).forEach((ci) => {
      if (ci.r <= 0.02) return;
      g += `<circle cx="${X(ci.P[0]).toFixed(1)}" cy="${Y(ci.P[1]).toFixed(1)}" r="${(ci.r * scaleX).toFixed(1)}" fill="none" stroke="${ci.stroke || 'var(--c-acc)'}" stroke-width="${ci.w || 1.8}" ${ci.dash ? `stroke-dasharray="${ci.dash}"` : ''} opacity="${ci.op || 1}"/>`;
    });

    // Doğru parçaları (dik iniş oku, vb.)
    (o.segs || []).forEach(([p, q, attrs]) => {
      g += `<line x1="${X(p[0]).toFixed(1)}" y1="${Y(p[1]).toFixed(1)}" x2="${X(q[0]).toFixed(1)}" y2="${Y(q[1]).toFixed(1)}" ${attrs || ''}/>`;
    });

    // Köşe noktaları
    if (o.showCorners) {
      regionCorners(reg).forEach((k) => {
        g += `<circle cx="${X(k[0]).toFixed(1)}" cy="${Y(k[1]).toFixed(1)}" r="3.8" fill="var(--card)" stroke="var(--c-conf)" stroke-width="1.8"/>`;
      });
    }

    // Noktalar ve sürükleme tutamaçları
    (o.points || []).forEach((pt) => {
      const px = X(pt.p[0]).toFixed(1), py = Y(pt.p[1]).toFixed(1);
      if (pt.handle) {
        g += `<g class="w-handle" data-h="${pt.handle}">
          <circle cx="${px}" cy="${py}" r="18" fill="transparent"/>
          <circle cx="${px}" cy="${py}" r="${pt.r || 6.5}" fill="${pt.fill || 'var(--card)'}" stroke="${pt.stroke || 'var(--c-acc)'}" stroke-width="2.6"/>
        </g>`;
      } else {
        g += `<circle cx="${px}" cy="${py}" r="${pt.r || 5}" fill="${pt.fill || 'var(--good)'}" stroke="${pt.stroke || 'var(--card)'}" stroke-width="1.8"/>`;
      }
    });
    g += `</g>`;

    // Eksenler
    g += pl.axes();

    // Etiketler (kırpılmadan ama plot sınırları içinde, çakışmasız)
    const labelItems = [];
    if (!o.hideConstraints && o.showRegionLabel !== false) {
      labelItems.push({ x: X(reg.cx - 1.5), y: Y(reg.cy - 2.2), text: 'uygun bölge', color: 'var(--acc)', fs: 11.5, bold: true });
    }
    if (!o.hideConstraints && o.showLineLabel !== false) {
      const lx = Math.min(reg.box.x[1] - 2.5, reg.xMax + 0.5);
      const ly = clamp((reg.c - reg.a * lx) / reg.b, reg.box.y[0] + 1.5, reg.box.y[1] - 1.5);
      labelItems.push({ x: X(lx), y: Y(ly), dx: 6, dy: -12, text: `${fmtLin(reg.a, reg.b).replace(/\s+/g, '')}=${dec(reg.c)}`, color: 'var(--c-conf)', fs: 11.5, mono: true });
    }
    (o.points || []).forEach((pt) => {
      if (!pt.lbl) return;
      labelItems.push({
        x: X(pt.p[0]), y: Y(pt.p[1]),
        dx: pt.dx !== undefined ? pt.dx : 12,
        dy: pt.dy !== undefined ? pt.dy : -14,
        text: pt.lbl, color: pt.color || 'var(--ink)', fs: 11.5, bold: true, mono: !!pt.mono,
      });
    });
    (o.extraLabels || []).forEach((elbl) => {
      labelItems.push({
        x: X(elbl.p[0]), y: Y(elbl.p[1]),
        dx: elbl.dx || 0, dy: elbl.dy || 0,
        text: elbl.text, color: elbl.color || 'var(--muted)', fs: 11.5, bold: !!elbl.bold,
      });
    });

    const placed = placeLabels(labelItems, { x0: L + 3, x1: W - Rt - 3, y0: T + 3, y1: H - B - 3 });
    g += renderLabels(placed);

    svg.innerHTML = g;
    return pl;
  }

  function constraintListHtml(reg, x, y, showBinding) {
    const ev = evalConstraints(reg, x, y);
    const act = new Set(activeConstraints(reg, x, y, 0.08));
    const cls = (ok, tag) => (!ok ? 'bad' : (showBinding && act.has(tag) ? 'bind' : 'ok'));
    const mark = (ok, tag) => (!ok ? '✗' : (showBinding && act.has(tag) ? '= sınır' : '✓'));
    return `<ul class="ng-chk">
      <li class="${cls(ev.diskOk, 'disk')}"><span>(x−${dec(reg.cx)})²+(y−${dec(reg.cy)})² ≤ ${dec(ev.diskMax)}</span><b>${dec(ev.diskVal, 2)} ${mark(ev.diskOk, 'disk')}</b></li>
      <li class="${cls(ev.xMinOk && ev.xMaxOk, act.has('xMin') ? 'xMin' : 'xMax')}"><span>${dec(reg.xMin)} ≤ x ≤ ${dec(reg.xMax)}</span><b>x = ${dec(x, 2)} ${mark(ev.xMinOk && ev.xMaxOk, act.has('xMin') ? 'xMin' : 'xMax')}</b></li>
      <li class="${cls(ev.lineOk, 'line')}"><span>${fmtLin(reg.a, reg.b)} ≤ ${dec(reg.c)}</span><b>${dec(ev.lineVal, 2)} ${mark(ev.lineOk, 'line')}</b></li>
    </ul>`;
  }

  // ================================================================== ADIM 1 · LP ile NLP farkı
  function s1(el, sc) {
    const { reg, P, bestCorner: bc, z: zOpt } = sc.ex1;
    let cur = [bc.q[0], bc.q[1]]; // en iyi köşeden başla ki köşeden daha iyi nokta keşfedilsin!
    let plRef = null;

    el.innerHTML = `${kick('Sezgi · Doğrusal olmayan programlama')}<h2>Optimum köşede olmak zorunda değil</h2>
    <p>Amaç fonksiyonu veya kısıtlardan en az biri doğrusal değilse model bir <b>NLP</b>'dir (LP bunun özel hâlidir). Aşağıdaki <b>convex</b> bölgede <b>(x, y)</b> noktasını sürükle ve <b>P = ${ptTxt(P, 0)}</b> hedefine en yakın feasible noktayı ara.</p>
    <div class="w-box">
      <div class="ng-wrap">
        <div class="w-svgwrap">
          <svg class="w-chart" id="c1" role="img" aria-label="Feasible bölgede nokta sürükleme grafiği"></svg>
          <div class="ng-legend">
            <span><i class="ng-lg" style="background:var(--acc);opacity:0.45"></i>Feasible bölge</span>
            <span><i class="ng-lg" style="background:var(--bad);opacity:0.35"></i>Taralı: uygunsuz</span>
            <span><i class="ng-lg" style="background:var(--c-acc);border-radius:50%"></i>Hedef P</span>
          </div>
        </div>
        <div class="ng-ctrl">
          <label>x = <b id="v1x">${dec(cur[0], 1)}</b>
            <input type="range" id="r1x" min="1" max="16" step="0.5" value="${cur[0]}" aria-label="noktanın x koordinatı">
          </label>
          <label>y = <b id="v1y">${dec(cur[1], 1)}</b>
            <input type="range" id="r1y" min="1" max="17" step="0.5" value="${cur[1]}" aria-label="noktanın y koordinatı">
          </label>
          <div class="w-row">
            <button class="btn ghost sm" type="button" id="b1cor">En iyi köşeye git ${ptTxt(bc.q, 1)}</button>
            <button class="btn ghost sm" type="button" id="b1mid">Kenar ortasını dene</button>
          </div>
          <div id="chk1"></div>
        </div>
      </div>
      <div class="w-kpi" id="k1"></div>
      <div class="w-fb" id="fb1"></div>
    </div>
    <div id="m1"></div>`;

    const svg = $(el, '#c1');

    function draw() {
      const ev = evalConstraints(reg, cur[0], cur[1]);
      const d = dist(cur, P);
      $(el, '#v1x').textContent = dec(cur[0], 2);
      $(el, '#v1y').textContent = dec(cur[1], 2);
      $(el, '#r1x').value = clamp(Math.round(cur[0] * 2) / 2, 1, 16);
      $(el, '#r1y').value = clamp(Math.round(cur[1] * 2) / 2, 1, 17);

      plRef = drawRegionPlane(svg, {
        reg, id: '1', showCorners: true,
        segs: [[cur, P, `stroke="${ev.feasible ? 'var(--good)' : 'var(--bad)'}" stroke-width="1.6" stroke-dasharray="4 3"`]],
        points: [
          { p: P, r: 5.5, fill: 'var(--c-acc)', stroke: 'var(--card)', lbl: 'P', dx: 12, dy: -12, color: 'var(--c-acc)' },
          { p: cur, r: 7, fill: 'var(--card)', stroke: ev.feasible ? 'var(--good)' : 'var(--bad)', handle: 'pt', lbl: '(x,y)', dx: -16, dy: 16, color: ev.feasible ? 'var(--good)' : 'var(--bad)', mono: true },
        ],
      });

      $(el, '#chk1').innerHTML = constraintListHtml(reg, cur[0], cur[1], false);
      $(el, '#k1').innerHTML = `
        <div><div class="k">Seçilen nokta</div><div class="v">${ptTxt(cur, 2)}</div></div>
        <div><div class="k">Durum</div><div class="v ${ev.feasible ? 'hi' : 'bad'}">${ev.feasible ? 'Feasible ✓' : 'Uygunsuz ✗'}</div></div>
        <div><div class="k">P'ye uzaklık z</div><div class="v ac">${dec(d, 4)}</div></div>
        <div><div class="k">En iyi köşe uzaklığı</div><div class="v">${dec(bc.d, 4)}</div></div>`;

      const fb = $(el, '#fb1');
      if (!ev.feasible) {
        fb.className = 'w-fb bad';
        fb.textContent = 'Bu nokta en az bir kısıtı bozuyor; taralı bölge dışında (feasible alanda) kalmalısın.';
      } else if (d < bc.d - 0.05) {
        fb.className = 'w-fb ok';
        const tag = Math.abs(d - zOpt) < 1e-3 ? ' (tam optimum!)' : Math.abs(d - zOpt) < 0.08 ? ' (neredeyse tam optimum!)' : '';
        fb.innerHTML = `✓ En iyi köşeden (${dec(bc.d, 4)}) daha küçük uzaklık buldun: <b>z = ${dec(d, 4)}</b>${tag}. Optimum köşede değil!`;
      } else {
        fb.className = 'w-fb';
        fb.textContent = `Şu an en iyi köşede veya daha uzaktasın. Noktayı ${fmtLin(reg.a, reg.b)} = ${dec(reg.c)} kenarının ortasına doğru kaydır.`;
      }
    }

    drag(svg, (h, ev) => {
      if (h !== 'pt' || !plRef) return;
      const [x, y] = plRef.inv(ev);
      cur = [clamp(Math.round(x * 2) / 2, 1, 16), clamp(Math.round(y * 2) / 2, 1, 17)];
      draw();
    });
    $(el, '#r1x').addEventListener('input', (e) => { cur = [+e.target.value, cur[1]]; draw(); });
    $(el, '#r1y').addEventListener('input', (e) => { cur = [cur[0], +e.target.value]; draw(); });
    $(el, '#b1cor').onclick = () => { cur = [bc.q[0], bc.q[1]]; draw(); };
    $(el, '#b1mid').onclick = () => { cur = [sc.ex1.opt[0], sc.ex1.opt[1]]; draw(); };

    mountMcq($(el, '#m1'), sc.mcqs.q1);
    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 2 · Isocontour nedir?
  function s2(el, sc) {
    const { reg, P } = sc.ex1;
    let mode = 'nlp';
    let rad = 3.5;
    let angDeg = 225;

    el.innerHTML = `${kick('Kavram · Eş-değer eğrisi')}<h2>Isocontour nedir?</h2>
    <p><b>Isocontour</b> (eş-değer eğrisi), amaç fonksiyonuna <b>aynı z değerini</b> veren tüm (x, y) noktaları kümesidir. LP'de paralel doğrular çıkar; uzaklık amaçlı NLP'de ise hedef <b>P = ${ptTxt(P, 0)}</b> merkezli <b>çemberler</b>.</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
        <div class="w-seg" role="group" aria-label="Amaç türü">
          <button type="button" class="on" data-m="nlp">NLP: uzaklık (çemberler)</button>
          <button type="button" data-m="lp">LP: x + y (paralel doğrular)</button>
        </div>
      </div>
      <div class="ng-wrap">
        <div class="w-svgwrap"><svg class="w-chart" id="c2" role="img" aria-label="Isocontour çember ve LP doğru karşılaştırması"></svg></div>
        <div class="ng-ctrl">
          <div class="w-quote" id="f2eq"></div>
          <label><span id="l2r">Yarıçap (amaç değeri) <b>r = <span id="v2r">3.5</span></b></span>
            <input type="range" id="r2r" min="1" max="8" step="0.5" value="3.5" aria-label="isocontour seviyesi">
          </label>
          <label id="w2a">Çember üzerinde gez: açı <b><span id="v2a">225</span>°</b>
            <input type="range" id="r2a" min="0" max="360" step="15" value="225" aria-label="çember üzerindeki noktanın açısı">
          </label>
          <div class="w-kpi" id="k2"></div>
        </div>
      </div>
    </div>
    <div id="m2"></div>`;

    const svg = $(el, '#c2');

    function draw() {
      const ang = (angDeg * Math.PI) / 180;
      $(el, '#v2a').textContent = String(angDeg);

      if (mode === 'nlp') {
        $(el, '#l2r').innerHTML = `Yarıçap (amaç değeri) <b>r = ${dec(rad, 1)}</b>`;
        $(el, '#w2a').hidden = false;
        $(el, '#f2eq').innerHTML = `f(x, y) = [(x − ${dec(P[0])})² + (y − ${dec(P[1])})²]<sup>0.5</sup> = <b>${dec(rad, 1)}</b><br><span class="w-note">Her nokta P = ${ptTxt(P, 0)} merkezinden tam ${dec(rad, 1)} birim uzakta.</span>`;
        const q = [P[0] + rad * Math.cos(ang), P[1] + rad * Math.sin(ang)];
        const dCheck = dist(q, P);
        const circles = [1.5, 3, 4.5, 6, 7.5].map((rr) => ({ P, r: rr, stroke: 'var(--muted)', dash: '3 3', w: 1, op: 0.45 }));
        circles.push({ P, r: rad, stroke: 'var(--c-acc)', w: 2.5 });
        const qInBox = q[0] >= 0.4 && q[0] <= 17.6 && q[1] >= 0.4 && q[1] <= 17.6;
        drawRegionPlane(svg, {
          reg, id: '2', hideConstraints: true, circles,
          segs: qInBox ? [[P, q, 'stroke="var(--c-var)" stroke-width="1.6" stroke-dasharray="3 3"']] : [],
          points: [
            { p: P, r: 5.5, fill: 'var(--c-acc)', stroke: 'var(--card)', lbl: 'P', dx: 12, dy: -12, color: 'var(--c-acc)' },
          ].concat(qInBox ? [{ p: q, r: 5.5, fill: 'var(--c-var)', stroke: 'var(--card)', lbl: 'Q', dx: -14, dy: 14, color: 'var(--c-var)' }] : []),
        });
        $(el, '#k2').innerHTML = `
          <div><div class="k">Çemberdeki Q</div><div class="v">${ptTxt(q, 2)}</div></div>
          <div><div class="k">f(Q) = ‖Q − P‖</div><div class="v hi">${dec(dCheck, 2)}</div></div>`;
      } else {
        $(el, '#w2a').hidden = true;
        const zLp = Math.round(10 + rad * 2);
        $(el, '#l2r').innerHTML = `Doğru seviyesi <b>z = ${zLp}</b>`;
        $(el, '#f2eq').innerHTML = `LP örneği: z = x + y = <b>${zLp}</b><br><span class="w-note">Doğrusal amaçta isocontour'lar paralel doğrulardır; bu yüzden LP optimumu köşeye oturur.</span>`;
        const extraLines = [12, 16, 20, 24, 28].map((c0) => ({
          a: 1, b: 1, c: c0, attrs: 'stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3" opacity="0.5"',
        }));
        extraLines.push({ a: 1, b: 1, c: zLp, attrs: 'stroke="var(--c-conf)" stroke-width="2.6"' });
        drawRegionPlane(svg, {
          reg, id: '2', hideConstraints: true, extraLines,
          extraLabels: [{ p: [clamp(zLp / 2, 2, 15), clamp(zLp / 2, 2, 15)], dx: 0, dy: -12, text: `x+y=${zLp}`, color: 'var(--c-conf)', bold: true }],
        });
        $(el, '#k2').innerHTML = `
          <div><div class="k">Biçim</div><div class="v ac">Doğru</div></div>
          <div><div class="k">Eğim</div><div class="v">−1 (sabit)</div></div>`;
      }
    }

    el.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => {
      mode = b.dataset.m;
      el.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('on', x === b));
      draw();
    }));
    $(el, '#r2r').addEventListener('input', (e) => { rad = +e.target.value; draw(); });
    $(el, '#r2a').addEventListener('input', (e) => { angDeg = +e.target.value; draw(); });
    mountMcq($(el, '#m2'), sc.mcqs.q2);
    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 3 · Büyüyen çember (Ex 4.1)
  function s3(el, sc) {
    const { reg, P, opt, z: zOpt, notes } = sc.ex1;
    let rad = 1.5;

    el.innerHTML = `${kick(notes ? 'Ders notu · Örnek 4.1' : 'Örnek · İlk temas')}<h2>Büyüyen çember bölgeye ilk nerede değer?</h2>
    <div class="w-quote"><b>min</b> [(x − ${dec(P[0])})² + (y − ${dec(P[1])})²]<sup>0.5</sup> &nbsp; <b>s.t.</b> (x − ${dec(reg.cx)})² + (y − ${dec(reg.cy)})² ≤ 49, &nbsp; ${dec(reg.xMin)} ≤ x ≤ ${dec(reg.xMax)}, &nbsp; ${fmtLin(reg.a, reg.b)} ≤ ${dec(reg.c)}</div>
    <p>Hedef <b>P = ${ptTxt(P, 0)}</b> feasible bölgenin dışında. Yarıçap <b>r</b> kaydırıcısını yavaşça büyüt: çemberin feasible bölgeye <b>ilk değdiği</b> nokta optimumdur.</p>
    <div class="w-box">
      <div class="ng-wrap">
        <div class="w-svgwrap"><svg class="w-chart" id="c3" role="img" aria-label="Örnek 4.1 büyüyen isocontour çemberi"></svg></div>
        <div class="ng-ctrl">
          <label>Çember yarıçapı <b>r = <span id="v3r">1.50</span></b>
            <input type="range" id="r3r" min="0.5" max="8" step="0.05" value="1.5" aria-label="isocontour yarıçapı">
          </label>
          <div class="w-row">
            <button class="btn primary sm" type="button" id="b3hit">Tam temas yarıçapına git</button>
            <button class="btn ghost sm" type="button" id="b3sm">r = 1.50</button>
          </div>
          <div class="w-kpi" id="k3"></div>
          <div class="w-fb" id="fb3"></div>
        </div>
      </div>
    </div>
    <div id="m3"></div>`;

    const svg = $(el, '#c3');

    function draw() {
      $(el, '#v3r').textContent = f2(rad);
      $(el, '#r3r').value = rad;
      const diff = rad - zOpt;
      const hit = Math.abs(diff) <= 0.14;
      const cuts = diff > 0.14;

      const circles = [];
      for (let rr = 0.8; rr < rad - 0.5; rr += 0.8) {
        circles.push({ P, r: rr, stroke: 'var(--muted)', dash: '2 3', w: 0.9, op: 0.4 });
      }
      circles.push({ P, r: rad, stroke: hit ? 'var(--good)' : cuts ? 'var(--warn)' : 'var(--c-acc)', w: 2.5 });

      const points = [{ p: P, r: 5.5, fill: 'var(--c-acc)', stroke: 'var(--card)', lbl: 'P', dx: 12, dy: -12, color: 'var(--c-acc)' }];
      const segs = [];
      if (hit || cuts) {
        points.push({ p: opt, r: 6, fill: 'var(--good)', stroke: 'var(--card)', lbl: 'x*', dx: -16, dy: 14, color: 'var(--good)', mono: true });
        segs.push([P, opt, 'stroke="var(--good)" stroke-width="1.6" stroke-dasharray="4 3"']);
      }

      drawRegionPlane(svg, {
        reg, id: '3', showCorners: true, circles, segs, points,
        hlActive: hit ? ['line'] : [],
      });

      $(el, '#k3').innerHTML = `
        <div><div class="k">Yarıçap r</div><div class="v ac">${f2(rad)}</div></div>
        <div><div class="k">Kesişim</div><div class="v ${hit ? 'hi' : cuts ? '' : 'bad'}">${hit ? 'İlk temas ✓' : cuts ? 'Birden çok nokta' : 'Boş (değmiyor)'}</div></div>`;

      const fb = $(el, '#fb3');
      if (hit) {
        fb.className = 'w-fb ok';
        fb.innerHTML = `✓ <b>Tam temas!</b> Çember bölgeye ilk kez <b>${fmtLin(reg.a, reg.b)} = ${dec(reg.c)}</b> kenarı üzerinde, köşe olmayan <b>${ptTxt(opt, 2)}</b> noktasında değiyor (r* ≈ ${dec(zOpt, 4)}).`;
      } else if (cuts) {
        fb.className = 'w-fb bad';
        fb.textContent = 'Çember bölgeyi kesip içeri girdi; daha küçük bir yarıçapla da feasible nokta bulunabilir. r değerini biraz azalt.';
      } else {
        fb.className = 'w-fb';
        fb.textContent = 'Çember henüz feasible bölgeye ulaşmadı; r değerini büyütmeye devam et.';
      }
    }

    $(el, '#r3r').addEventListener('input', (e) => { rad = +e.target.value; draw(); });
    $(el, '#b3hit').onclick = () => { rad = Math.round(zOpt * 20) / 20; draw(); };
    $(el, '#b3sm').onclick = () => { rad = 1.5; draw(); };
    mountMcq($(el, '#m3'), sc.mcqs.q3);
    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 4 · Temas noktasını hesapla
  function s4(el, sc) {
    const ex1 = sc.ex1;
    const { reg, P, opt, z: zOpt } = ex1;
    const specs = step4Specs(ex1);

    el.innerHTML = `${kick('Hesap · Dik iniş')}<h2>Temas noktasını cebirsel olarak bul</h2>
    <p>Grafikten çemberin ilk olarak <b>${fmtLin(reg.a, reg.b)} = ${dec(reg.c)}</b> doğrusuna teğet olduğunu gördük. Çemberin doğruya teğet olduğu nokta, merkez <b>P = ${ptTxt(P, 0)}</b> noktasından doğruya inilen <b>dik ayaktır</b>.</p>
    <div class="w-box">
      <div class="w-formula ng-formula">
        <span>(x*, y*) = (p<sub>x</sub> − a·t, p<sub>y</sub> − b·t),</span>
        <span>t = ${frac('a·p<sub>x</sub> + b·p<sub>y</sub> − c', 'a<sup>2</sup> + b<sup>2</sup>')}</span>
      </div>
      <p class="w-note" style="text-align:center;margin-top:4px">Bu doğru için a = 1, b = 1, c = ${dec(reg.c)} ⇒ normal vektör (1, 1) ve a² + b² = 2.</p>
      <div class="w-svgwrap" style="margin-top:8px"><svg class="w-chart" id="c4" role="img" aria-label="Dik iniş geometrisi"></svg></div>
    </div>
    ${qslots(specs.length)}
    <div id="done4"></div>`;

    const svg = $(el, '#c4');
    const draw = () => {
      drawRegionPlane(svg, {
        reg, id: '4', showCorners: true, hlActive: ['line'],
        circles: [{ P, r: zOpt, stroke: 'var(--c-acc)', dash: '4 3', w: 1.8 }],
        segs: [[P, opt, 'stroke="var(--good)" stroke-width="2.4"']],
        points: [
          { p: P, r: 5.5, fill: 'var(--c-acc)', stroke: 'var(--card)', lbl: `P${ptTxt(P, 0)}`, dx: 12, dy: -14, color: 'var(--c-acc)', mono: true },
          { p: opt, r: 6, fill: 'var(--good)', stroke: 'var(--card)', lbl: 'x*', dx: -16, dy: 14, color: 'var(--good)', mono: true },
        ],
      });
    };

    chain(el, specs, () => {
      $(el, '#done4').innerHTML = `<div class="w-callout"><b>Doğrulandı:</b> x* = <b>${ptTxt(opt, 2)}</b> tüm kısıtları sağlar (${dec(reg.xMin)} ≤ ${dec(opt[0])} ≤ ${dec(reg.xMax)} ✓, disk değeri ${dec(ex1.dv, 2)} ≤ 49 ✓) ve optimal uzaklık <b>z* ≈ ${dec(r4(zOpt))}</b>.</div>`;
    });
    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 5 · Hedef içerideyse (Ex 4.2)
  function s5(el, sc) {
    const ex2 = sc.ex2;
    const { reg, P, notes } = ex2;
    const tb = step5Table(ex2);
    let tbOk = false, mcqOk = false;

    el.innerHTML = `${kick(notes ? 'Ders notu · Örnek 4.2' : 'İç nokta optimumu')}<h2>Hedef bölgenin içindeyse ne olur?</h2>
    <div class="w-quote"><b>min</b> [(x − ${dec(P[0])})² + (y − ${dec(P[1])})²]<sup>0.5</sup> &nbsp; <b>s.t.</b> aynı kısıtlar: (x − ${dec(reg.cx)})² + (y − ${dec(reg.cy)})² ≤ 49, &nbsp; ${dec(reg.xMin)} ≤ x ≤ ${dec(reg.xMax)}, &nbsp; ${fmtLin(reg.a, reg.b)} ≤ ${dec(reg.c)}</div>
    <p>Önce hedef <b>P = ${ptTxt(P, 0)}</b> noktasının kısıtları sağlayıp sağlamadığını tabloda hesapla.</p>
    <div class="w-box">
      <div class="ng-wrap">
        <div class="w-svgwrap"><svg class="w-chart" id="c5" role="img" aria-label="Örnek 4.2 iç nokta optimumu grafiği"></svg></div>
        <div><div id="t5"></div></div>
      </div>
    </div>
    <div id="m5"></div>
    <div id="done5"></div>`;

    const svg = $(el, '#c5');
    const draw = () => {
      drawRegionPlane(svg, {
        reg, id: '5',
        circles: [
          { P, r: 2.2, stroke: 'var(--muted)', dash: '3 3', w: 1.2, op: 0.6 },
          { P, r: 1.1, stroke: 'var(--c-acc)', dash: '3 3', w: 1.5, op: 0.85 },
        ],
        points: [
          { p: P, r: 6.5, fill: 'var(--good)', stroke: 'var(--card)', lbl: mcqOk ? `P=x* ${ptTxt(P, 0)}` : `P${ptTxt(P, 0)}`, dx: 16, dy: -16, color: 'var(--good)', mono: true },
        ],
      });
    };

    const updDone = () => {
      draw();
      if (tbOk && mcqOk) {
        $(el, '#done5').innerHTML = `<div class="w-callout"><b>Sonuç (s. 57):</b> Optimal çözüm sınır üzerinde değil, <b>feasible bölgenin içindedir</b>: <b>x* = ${ptTxt(P, 0)}</b>, <b>z* = 0</b>. Hiçbir kısıt bağlayıcı (binding) değildir.</div>`;
      }
    };
    mountTable($(el, '#t5'), tb, () => { tbOk = true; updDone(); });
    mountMcq($(el, '#m5'), sc.mcqs.q5, null, () => { mcqOk = true; updDone(); });
    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 6 · Üç yer: iç nokta, kenar, köşe (notlarda yok)
  function s6(el, sc) {
    const reg = sc.ex1.reg;
    let P = [14, 15];
    let plRef = null;
    const found = { interior: false, edge: false, corner: false };

    el.innerHTML = `${kick('Keşif · Optimum türleri')}<h2>Üç yer: iç nokta, kenar, köşe <span class="w-note">(notlarda yok)</span></h2>
    <p>Hedef <b>P</b> noktasını düzlemde sürükle (veya kaydırıcılarla taşı). Aynı feasible bölgede NLP optimumunun <b>üç farklı türde</b> nasıl ortaya çıktığını gör; üçünü de keşfet.</p>
    <div class="w-box">
      <div class="ng-badges" id="bd6">
        <span class="ng-badge" data-k="interior">○ İç nokta (0 kısıt)</span>
        <span class="ng-badge" data-k="edge">○ Sınır ortası (1 kısıt)</span>
        <span class="ng-badge" data-k="corner">○ Köşe (2 kısıt)</span>
      </div>
      <div class="ng-wrap">
        <div class="w-svgwrap"><svg class="w-chart" id="c6" role="img" aria-label="Hedef noktayı sürükleyerek optimum türünü keşfet"></svg></div>
        <div class="ng-ctrl">
          <label>Hedef p<sub>x</sub> = <b id="v6x">${dec(P[0], 1)}</b>
            <input type="range" id="r6x" min="0.5" max="17.5" step="0.5" value="${P[0]}" aria-label="hedef nokta x koordinatı">
          </label>
          <label>Hedef p<sub>y</sub> = <b id="v6y">${dec(P[1], 1)}</b>
            <input type="range" id="r6y" min="0.5" max="17.5" step="0.5" value="${P[1]}" aria-label="hedef nokta y koordinatı">
          </label>
          <div class="w-row">
            <button class="btn ghost sm" type="button" data-p="6,9">İç (6, 9)</button>
            <button class="btn ghost sm" type="button" data-p="15,14">Kenar (15, 14)</button>
            <button class="btn ghost sm" type="button" data-p="16,13">Köşe (16, 13)</button>
            <button class="btn ghost sm" type="button" data-p="8,0.5">Çember yayı (8, 0.5)</button>
          </div>
          <div id="chk6"></div>
        </div>
      </div>
      <div class="w-kpi" id="k6"></div>
    </div>
    <div id="m6"></div>`;

    const svg = $(el, '#c6');

    function draw() {
      const sol = closestPoint(reg, P);
      if (sol.kind === 'interior') found.interior = true;
      else if (sol.kind === 'corner') found.corner = true;
      else found.edge = true;

      $(el, '#v6x').textContent = dec(P[0], 1);
      $(el, '#v6y').textContent = dec(P[1], 1);
      $(el, '#r6x').value = P[0];
      $(el, '#r6y').value = P[1];

      el.querySelectorAll('#bd6 .ng-badge').forEach((sp) => {
        const k = sp.dataset.k;
        sp.classList.toggle('on', found[k]);
        sp.textContent = (found[k] ? '✓ ' : '○ ') + (k === 'interior' ? 'İç nokta (0 kısıt)' : k === 'edge' ? 'Sınır ortası (1 kısıt)' : 'Köşe (2 kısıt)');
      });

      const same = dist(P, sol.q) < 0.05;
      const points = same
        ? [{ p: P, r: 7, fill: 'var(--card)', stroke: 'var(--good)', handle: 'target', lbl: 'P=x*', dx: 14, dy: -14, color: 'var(--good)', mono: true }]
        : [
          { p: sol.q, r: 5.5, fill: 'var(--good)', stroke: 'var(--card)', lbl: 'x*', dx: -16, dy: 14, color: 'var(--good)', mono: true },
          { p: P, r: 7, fill: 'var(--card)', stroke: 'var(--c-acc)', handle: 'target', lbl: 'P', dx: 14, dy: -14, color: 'var(--c-acc)' },
        ];

      plRef = drawRegionPlane(svg, {
        reg, id: '6', showCorners: true, hlActive: sol.active,
        circles: same ? [] : [{ P, r: sol.d, stroke: 'var(--c-acc)', dash: '4 3', w: 1.8 }],
        segs: same ? [] : [[P, sol.q, 'stroke="var(--good)" stroke-width="2"']],
        points,
      });

      $(el, '#chk6').innerHTML = constraintListHtml(reg, sol.q[0], sol.q[1], true);
      $(el, '#k6').innerHTML = `
        <div><div class="k">Optimum türü</div><div class="v hi">${kindLabel(sol.kind)}</div></div>
        <div><div class="k">Optimum x*</div><div class="v">${ptTxt(sol.q, 2)}</div></div>
        <div><div class="k">Uzaklık z*</div><div class="v ac">${dec(sol.d, 4)}</div></div>
        <div><div class="k">Bağlayıcı kısıt</div><div class="v">${sol.active.length ? sol.active.map((t) => constraintName(reg, t)).join(', ') : 'Yok (0)'}</div></div>`;
    }

    drag(svg, (h, ev) => {
      if (h !== 'target' || !plRef) return;
      const [x, y] = plRef.inv(ev);
      P = [clamp(Math.round(x * 2) / 2, 0.5, 17.5), clamp(Math.round(y * 2) / 2, 0.5, 17.5)];
      draw();
    });
    $(el, '#r6x').addEventListener('input', (e) => { P = [+e.target.value, P[1]]; draw(); });
    $(el, '#r6y').addEventListener('input', (e) => { P = [P[0], +e.target.value]; draw(); });
    el.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => {
      const [x, y] = b.dataset.p.split(',').map(Number);
      P = [x, y];
      draw();
    }));

    mountMcq($(el, '#m6'), sc.mcqs.q6);
    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 7 · Local ve global extremum
  function s7(el, sc) {
    let a = 0, b = 1;

    el.innerHTML = `${kick('Kavram · Yerel ve küresel en iyi')}<h2>Local maximum ≠ global maximum</h2>
    <p>Bir feasible nokta yakın çevresindeki tüm feasible noktalardan küçük değilse <b>local maximum</b>'dur (s. 55–56). Birden çok local maximum olabilir; <b>global maximum</b> tüm feasible bölgedeki en yüksek olandır.</p>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c7" role="img" aria-label="Çok tepeli fonksiyonda local ve global maksimumlar"></svg></div>
      <div class="w-grid2" style="margin-top:8px">
        <label style="font-size:13px">Sol sınır <b>a = <span id="v7a">0</span></b>
          <input type="range" id="r7a" min="0" max="0.45" step="0.05" value="0" aria-label="sol kısıt sınırı a">
        </label>
        <label style="font-size:13px">Sağ sınır <b>b = <span id="v7b">1</span></b>
          <input type="range" id="r7b" min="0.50" max="1" step="0.02" value="1" aria-label="sağ kısıt sınırı b">
        </label>
      </div>
      <div class="w-row" style="margin-top:6px">
        <button class="btn ghost sm" type="button" id="b7def">📘 Ders notu aralığı [0, 1]</button>
        <button class="btn ghost sm" type="button" id="b7cut">Sağ ucu 0.62 yap (uç nokta max)</button>
        <button class="btn ghost sm" type="button" id="b7b">Sağ ucu 0.50 yap (B global)</button>
      </div>
      <div class="w-kpi" id="k7"></div>
    </div>
    <div id="m7a"></div>
    <div id="m7b"></div>`;

    const svg = $(el, '#c7');

    function draw() {
      $(el, '#v7a').textContent = dec(a, 2);
      $(el, '#v7b').textContent = dec(b, 2);
      $(el, '#r7a').value = a;
      $(el, '#r7b').value = b;

      const H = 250, L = 34, Rt = 18, T = 28, B = 38;
      const W = fitW(svg, H, 680, 340);
      const X = (v) => L + v * (W - L - Rt);
      const Y = (v) => H - B - (v / 8.2) * (H - T - B);
      const maxs = findLocalMaxima(a, b);
      const glob = maxs.find((m) => m.global);

      let g = hatchDef('ng-hatch-7', 'var(--bad)');
      // Kısıt dışı alanlar (taralı)
      if (a > 0.001) {
        const wL = X(a) - X(0);
        g += `<rect x="${X(0).toFixed(1)}" y="${T}" width="${wL.toFixed(1)}" height="${H - T - B}" fill="url(#ng-hatch-7)"/>`;
        g += `<rect x="${X(0).toFixed(1)}" y="${T}" width="${wL.toFixed(1)}" height="${H - T - B}" fill="var(--bad)" opacity="0.06"/>`;
      }
      if (b < 0.999) {
        const wR = X(1) - X(b);
        g += `<rect x="${X(b).toFixed(1)}" y="${T}" width="${wR.toFixed(1)}" height="${H - T - B}" fill="url(#ng-hatch-7)"/>`;
        g += `<rect x="${X(b).toFixed(1)}" y="${T}" width="${wR.toFixed(1)}" height="${H - T - B}" fill="var(--bad)" opacity="0.06"/>`;
      }

      // Izgara & eksenler
      [0, 2, 4, 6, 8].forEach((yv) => {
        g += `<line x1="${L}" y1="${Y(yv).toFixed(1)}" x2="${W - Rt}" y2="${Y(yv).toFixed(1)}" stroke="var(--line)" stroke-width="0.7"/>`;
        g += `<text x="${L - 7}" y="${(Y(yv) + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${yv}</text>`;
      });
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      [0, 0.25, 0.5, 0.75, 1].forEach((xv) => {
        g += `<line x1="${X(xv).toFixed(1)}" y1="${H - B}" x2="${X(xv).toFixed(1)}" y2="${H - B + 4}" stroke="var(--ink)"/>`;
        g += `<text x="${X(xv).toFixed(1)}" y="${H - B + 18}" text-anchor="middle" style="font-family:var(--mono);font-size:11px">${dec(xv, 2)}</text>`;
      });

      // Eğri (tam soluk + feasible kısım canlı)
      const ptsAll = [], ptsFeas = [];
      for (let i = 0; i <= 200; i++) {
        const x = i / 200;
        const s = `${X(x).toFixed(1)},${Y(multiPeakF(x)).toFixed(1)}`;
        ptsAll.push(s);
        if (x >= a - 1e-6 && x <= b + 1e-6) ptsFeas.push(s);
      }
      g += `<polyline points="${ptsAll.join(' ')}" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.45"/>`;
      g += `<polyline points="${ptsFeas.join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2.6"/>`;

      // Sınır çizgileri (a ve b)
      g += `<line x1="${X(a).toFixed(1)}" y1="${T}" x2="${X(a).toFixed(1)}" y2="${H - B}" stroke="var(--c-conf)" stroke-width="1.4" stroke-dasharray="4 3"/>`;
      g += `<line x1="${X(b).toFixed(1)}" y1="${T}" x2="${X(b).toFixed(1)}" y2="${H - B}" stroke="var(--c-conf)" stroke-width="1.4" stroke-dasharray="4 3"/>`;

      // Üst kenarda a ve b bayrakları (placePair ile asla çakışmaz)
      const [pa, pb] = placePair(X(a), 54, X(b), 54, L + 2, W - Rt - 2);
      g += `<text x="${pa.toFixed(1)}" y="${T - 8}" text-anchor="middle" style="font-size:11px;font-weight:700;fill:var(--c-conf);font-family:var(--mono)">a=${dec(a, 2)}</text>`;
      g += `<text x="${pb.toFixed(1)}" y="${T - 8}" text-anchor="middle" style="font-size:11px;font-weight:700;fill:var(--c-conf);font-family:var(--mono)">b=${dec(b, 2)}</text>`;

      // Local ve global maksimum işaretleri
      const lbls = [];
      maxs.forEach((m) => {
        const px = X(m.x), py = Y(m.y);
        const col = m.global ? 'var(--good)' : 'var(--c-acc)';
        g += `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${H - B}" stroke="${col}" stroke-width="${m.global ? 2.2 : 1.5}" stroke-dasharray="${m.global ? '' : '3 3'}"/>`;
        g += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${m.global ? 6 : 4.8}" fill="${col}" stroke="var(--card)" stroke-width="1.8"/>`;
        lbls.push({
          x: px, y: py, dx: 0, dy: -15,
          text: m.global ? `${m.label} (global)` : m.label,
          color: col, fs: 11.5, bold: true,
        });
      });

      const placed = placeLabels(lbls, { x0: L + 3, x1: W - Rt - 3, y0: T + 3, y1: H - B - 4 });
      g += renderLabels(placed);
      svg.innerHTML = g;

      $(el, '#k7').innerHTML = `
        <div><div class="k">Feasible aralık</div><div class="v">[${dec(a, 2)}, ${dec(b, 2)}]</div></div>
        <div><div class="k">Local maxima (${maxs.length})</div><div class="v ac">${maxs.map((m) => m.label).join(', ')}</div></div>
        <div><div class="k">Global maximum</div><div class="v hi">${glob ? `${glob.label} (f = ${dec(glob.y, 2)})` : '—'}</div></div>`;
    }

    $(el, '#r7a').addEventListener('input', (e) => { a = +e.target.value; draw(); });
    $(el, '#r7b').addEventListener('input', (e) => { b = +e.target.value; draw(); });
    $(el, '#b7def').onclick = () => { a = 0; b = 1; draw(); };
    $(el, '#b7cut').onclick = () => { a = 0; b = 0.62; draw(); };
    $(el, '#b7b').onclick = () => { a = 0; b = 0.50; draw(); };
    mountMcq($(el, '#m7a'), sc.mcqs.q7a);
    mountMcq($(el, '#m7b'), sc.mcqs.q7b);
    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 8 · Sıra sende
  function s8(el, sc) {
    const T = sc.turn;
    const { reg, P, opt, z: zOpt } = T;
    const specs = step8Specs(T);
    let rad = 1.0;
    let decided = false, solvedAll = false;

    el.innerHTML = `${kick(T.notInNotes ? 'Sıra sende · Yeni problem' : 'Sıra sende · Rastgele sayılar')}<h2>Baştan sona kendin çöz${T.notInNotes ? ' <span class="w-note">(notlarda yok)</span>' : ''}</h2>
    <div class="w-quote"><b>min</b> [(x − ${dec(P[0])})² + (y − ${dec(P[1])})²]<sup>0.5</sup><br>
    <b>s.t.</b> (x − ${dec(reg.cx)})² + (y − ${dec(reg.cy)})² ≤ ${dec(reg.rad * reg.rad)}, &nbsp; ${dec(reg.xMin)} ≤ x ≤ ${dec(reg.xMax)}, &nbsp; ${fmtLin(reg.a, reg.b)} ≤ ${dec(reg.c)}</div>
    <div class="w-box">
      <div class="ng-wrap">
        <div class="w-svgwrap"><svg class="w-chart" id="c8" role="img" aria-label="Sıra sende grafik NLP problemi"></svg></div>
        <div class="ng-ctrl">
          <label>Deneme çemberi yarıçapı <b>r = <span id="v8r">1.00</span></b>
            <input type="range" id="r8r" min="0.5" max="6.5" step="0.1" value="1" aria-label="deneme çemberi yarıçapı">
          </label>
          <p class="w-note">Çemberi büyütüp bölgeye ilk hangi kısıtta değdiğini gör; ardından aşağıdaki kararı seç.</p>
          <div class="w-kpi" id="k8"></div>
        </div>
      </div>
    </div>
    <div id="m8"></div>
    <p class="w-note" id="w8b">Sayısal hesap adımları, ilk temas kısıtı doğru seçilince açılır.</p>
    <div id="p8b" hidden>${qslots(specs.length)}</div>
    <div id="done8"></div>`;

    const svg = $(el, '#c8');

    function draw() {
      $(el, '#v8r').textContent = f2(rad);
      const circles = [{ P, r: rad, stroke: 'var(--c-acc)', w: 2.2 }];
      const points = [{ p: P, r: 5.5, fill: 'var(--c-acc)', stroke: 'var(--card)', lbl: `P${ptTxt(P, 0)}`, dx: 12, dy: -12, color: 'var(--c-acc)', mono: true }];
      const segs = [];
      if (solvedAll) {
        circles.push({ P, r: zOpt, stroke: 'var(--good)', dash: '4 3', w: 2 });
        points.push({ p: opt, r: 6, fill: 'var(--good)', stroke: 'var(--card)', lbl: 'x*', dx: -16, dy: 14, color: 'var(--good)', mono: true });
        segs.push([P, opt, 'stroke="var(--good)" stroke-width="2"']);
      }
      drawRegionPlane(svg, {
        reg, id: '8', showCorners: true, circles, segs, points,
        hlActive: solvedAll ? ['line'] : [],
      });
      $(el, '#k8').innerHTML = `
        <div><div class="k">Hedef P</div><div class="v">${ptTxt(P, 0)}</div></div>
        <div><div class="k">Deneme r</div><div class="v ac">${f2(rad)}</div></div>`;
    }

    $(el, '#r8r').addEventListener('input', (e) => { rad = +e.target.value; draw(); });
    mountMcq($(el, '#m8'), sc.mcqs.q8, null, () => {
      decided = true;
      $(el, '#p8b').hidden = false;
      $(el, '#w8b').hidden = true;
    });
    chain(el, specs, () => {
      if (!decided) return;
      solvedAll = true;
      draw();
      $(el, '#done8').innerHTML = `<div class="w-callout"><b>Çözüm tamam.</b> Optimal nokta <b>x* = ${ptTxt(opt, 2)}</b> (${fmtLin(reg.a, reg.b)} = ${dec(reg.c)} kenarı üzerinde, köşe değil), en kısa uzaklık <b>z* ≈ ${dec(r4(zOpt))}</b>.</div>`;
    });
    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 9 · Özet ve tuzak testi
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 5 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Modeli tanı:</b> Amaç fonksiyonu ve/veya herhangi bir kısıt doğrusal değilse model <b>NLP</b>'dir (LP bunun özel hâlidir).</li>
      <li><b>Feasible bölgeyi çiz:</b> Doğrusal kısıtları yarı-düzlem, çember/eğri kısıtları eğri olarak çiz; kesişimi belirle.</li>
      <li><b>Hedef içeride mi bak:</b> Uzaklık problemlerinde hedef P tüm kısıtları sağlıyorsa optimum doğrudan <b>P</b>'dir (<b>z* = 0</b>, bağlayıcı kısıt yok — Örnek 4.2).</li>
      <li><b>İlk temas noktasını bul ve kontrol et:</b> Hedef dışarıdaysa isocontour'u büyütüp ilk değdiği kenara dik in: <b>t = (a·p<sub>x</sub> + b·p<sub>y</sub> − c) ÷ (a² + b²)</b>. Bulduğun noktanın <b>diğer tüm kısıtları</b> sağladığını mutlaka doğrula; bozuyorsa optimum köşede çıkar.</li>
      <li><b>Local ≠ global uyarısını unutma:</b> NLP'de optimum köşede olmak zorunda değildir ve birden çok <b>local extremum</b> olabilir; uç noktalar da local extremum olabilir.</li>
    </ol></div>
    <div id="qz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/t/4.1/kavram">✅ 4.1 kavram testi</a>
      <a class="btn ghost" href="#/t/4.1">📖 4.1 konu özeti</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 55–57.</p>`;

    mountQuiz($(el, '#qz9'), sc.mcqs.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    injectStyle('ng-walk-style', CSS);
    mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '4.1',
    title: 'Adım adım: NLP – Graphical Analysis',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      NOTES_REGION, r4, r2, dist, fmtLin, evalConstraints, projectLine,
      regionCorners, regionPoly, activeConstraints, closestPoint, bestCorner,
      multiPeakF, PEAKS_REF, findLocalMaxima,
      step4Specs, step5Table, step8Specs, placeLabels,
    },
  });
})();
