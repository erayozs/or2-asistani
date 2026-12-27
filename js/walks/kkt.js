/* Adım adım interaktif anlatım — 4.7.2 KKT Optimality Conditions (ders notu s. 77–79, Winston 11.9).
   OR.registerWalk({ topic: '4.7.2', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Example 4.24: monopolist) + adım 8 için temiz 2 değişkenli min örneği (notlarda yok);
   başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar.
   Çözücü yeniden yazılmaz: OR.drills['kkt'].kktCases çağrı anında kullanılır.
   Saf kısım Node'da test edilir: tests/walk-kkt.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    dec, f2, near, clamp, trap, mcq,
    clipHalf, contour,
    $, kick, injectStyle,
    mountQ, mountMcq, qslots, mountQuiz, mountTable,
    hatchDef, fitW, onResize, plane, mountWalk,
  } = K;

  const F = (x) => OR.F(x);
  const Z = () => F(0);
  const r2 = (x) => Math.round(x * 100) / 100 + 0;
  const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
  const toN = (q) => (typeof q === 'number' ? q : q.toNumber());
  const isN2 = (q) => F(q).isNice(2);
  const par = (v, p = 2) => (v < 0 ? `(${dec(v, p)})` : dec(v, p));

  // Senaryodaki OR.Frac (BigInt) nesnelerini düz sayılara çevir (T.deterministic JSON.stringify için)
  function plainify(v) {
    if (v === null || v === undefined) return v;
    if (v instanceof OR.Frac) return v.toNumber();
    if (Array.isArray(v)) return v.map(plainify);
    if (typeof v === 'object') {
      const out = {};
      for (const k of Object.keys(v)) out[k] = plainify(v[k]);
      return out;
    }
    return v;
  }

  // Güvenli tuzak: yuvarlama toleransına yakın yanlış değerlerde tetiklenmez
  function safeTrap(ans, spTol, v, trTol, msg) {
    if (!Number.isFinite(v)) return null;
    if (Math.abs(v - ans) <= Math.max(0.015, 3.2 * (spTol || 1e-6) + trTol)) return null;
    return trap(ans, v, trTol, msg);
  }

  // Drill çözücüsü (çağrı anında)
  const runKktCases = (P) => OR.drills['kkt'].kktCases(P);

  // İşaret kuralı: +1 → λ ≥ 0, −1 → λ ≤ 0, 0 → urs
  const signReq = (sense, type) => (type === '=' ? 0 : (sense === 'max') === (type === '≤') ? 1 : -1);
  const signSym = (s) => (s === 0 ? 'urs' : s > 0 ? 'λ ≥ 0' : 'λ ≤ 0');
  const signTxt = (s, name) => (s === 0 ? `${name} urs` : s > 0 ? `${name} ≥ 0` : `${name} ≤ 0`);

  // Kuadratik amaç değerlendirme: ½ xᵀ H x + cᵀ x + c0
  function evalQuad(H, c, c0, x) {
    const n = x.length;
    let s = c0 || 0;
    for (let i = 0; i < n; i++) {
      s += toN(c[i]) * x[i];
      for (let j = 0; j < n; j++) s += 0.5 * toN(H[i][j]) * x[i] * x[j];
    }
    return s;
  }
  function evalQuadFrac(H, c, c0, x) {
    const n = x.length;
    let s = F(c0 || 0);
    for (let i = 0; i < n; i++) {
      s = s.add(F(c[i]).mul(x[i]));
      for (let j = 0; j < n; j++) s = s.add(F(H[i][j]).mul(x[i]).mul(x[j]).div(2));
    }
    return s;
  }

  // Doğrusal ifade biçimlendirme: a·x
  function fmtLin(a, names, showZero) {
    let out = '';
    a.forEach((raw, j) => {
      const v = toN(raw);
      if (Math.abs(v) < 1e-12) return;
      const neg = v < 0;
      const mag = Math.abs(v);
      const cs = Math.abs(mag - 1) < 1e-12 ? '' : dec(mag, 2);
      out += !out ? `${neg ? '−' : ''}${cs}${names[j]}` : `${neg ? ' − ' : ' + '}${cs}${names[j]}`;
    });
    return out || (showZero ? '0' : '');
  }

  // Kuadratik ifade biçimlendirme: ½ xᵀ H x + cᵀ x + c0
  function fmtQuad(H, c, c0, names) {
    const n = names.length;
    const terms = [];
    for (let i = 0; i < n; i++) {
      const v = toN(H[i][i]) / 2;
      if (Math.abs(v) > 1e-12) terms.push([v, `${names[i]}<sup>2</sup>`]);
    }
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const v = toN(H[i][j]);
        if (Math.abs(v) > 1e-12) terms.push([v, `${names[i]}${names[j]}`]);
      }
    }
    for (let i = 0; i < n; i++) {
      const v = toN(c[i]);
      if (Math.abs(v) > 1e-12) terms.push([v, names[i]]);
    }
    const v0 = toN(c0 || 0);
    if (Math.abs(v0) > 1e-12) terms.push([v0, '']);
    if (!terms.length) return '0';
    return terms.map(([v, m], idx) => {
      const neg = v < 0;
      const mag = Math.abs(v);
      const cs = m && Math.abs(mag - 1) < 1e-12 ? '' : dec(mag, 2);
      return idx === 0 ? `${neg ? '−' : ''}${cs}${m}` : `${neg ? ' − ' : ' + '}${cs}${m}`;
    }).join('');
  }

  // Gradient denklemi metni: ∂f/∂xⱼ − Σ λᵢ aᵢⱼ = 0
  function fmtGradEq(H, c, A, j, names, flipSign, dropI) {
    let s = '';
    const addTerm = (val, label) => {
      if (Math.abs(val) < 1e-12) return;
      const neg = val < 0;
      const mag = Math.abs(val);
      const cs = label && Math.abs(mag - 1) < 1e-12 ? '' : dec(mag, 2);
      s += !s ? `${neg ? '−' : ''}${cs}${label}` : `${neg ? ' − ' : ' + '}${cs}${label}`;
    };
    const cj = toN(c[j]);
    if (Math.abs(cj) > 1e-12) addTerm(cj, '');
    for (let k = 0; k < names.length; k++) addTerm(toN(H[j][k]), names[k]);
    A.forEach((a, i) => {
      if (i === dropI) return;
      const coeff = toN(a[j]) * (flipSign ? 1 : -1); // −λᵢ aᵢⱼ (flipSign → +λᵢ aᵢⱼ)
      addTerm(coeff, `λ<sub>${i + 1}</sub>`);
    });
    return (s || '0') + ' = 0';
  }

  const X3 = ['x<sub>1</sub>', 'x<sub>2</sub>', 'x<sub>3</sub>'];
  const X2 = ['x<sub>1</sub>', 'x<sub>2</sub>'];

  // ------------------------------------------------------------------ Adım 1: Bağlayıcı kısıt sezgisi (saf, notlarda yok)
  // max f(x1, x2) = 16 − (x1 − 3)² − (x2 − 2)²  s.t. x1 + x2 ≤ b
  function step1Solve(b) {
    const binding = b < 5;
    const lam = binding ? r4(5 - b) : 0;
    const x1 = binding ? r4((b + 1) / 2) : 3;
    const x2 = binding ? r4((b - 1) / 2) : 2;
    const z = r4(16 - (x1 - 3) * (x1 - 3) - (x2 - 2) * (x2 - 2));
    const g = r4(x1 + x2);
    const slack = r4(b - g);
    const gradF = [r4(-2 * (x1 - 3)), r4(-2 * (x2 - 2))];
    return { b: r4(b), binding, x1, x2, z, lam, g, slack, gradF };
  }

  function step1Mcq(rs) {
    return mcq(
      rs,
      'Bu örnekte b = 7 seçildiğinde serbest optimum (3, 2) uygun bölgenin <b>içinde</b> kalır (3 + 2 = 5 &lt; 7). Bu durumda kısıt ve λ için hangisi doğrudur?',
      [
        'Kısıt inaktiftir (bağlayıcı değil), bolluk b − g = 2 &gt; 0 ve λ = 0 olur',
        'Kısıt aktiftir, optimum x₁ + x₂ = 7 doğrusuna taşınmak zorundadır ve λ &gt; 0 olur',
        'Kısıt inaktiftir ama yine de λ = 2 &gt; 0 çıkar',
        'Serbest optimum içerideyse problem çözümsüzdür',
      ],
      0,
      'Serbest optimum zaten x₁ + x₂ ≤ 7 koşulunu fazlasıyla sağlar. Kısıt optimumu sınırlamadığı için sınırı biraz oynatmak z* değerini değiştirmez ⇒ λ = ∂z*/∂b = 0.',
      {
        1: 'Sınıra gitmek f değerini düşürür; eşitsizlik (≤) kısıtı noktanın içeride kalmasına izin verir.',
        2: 'Bağlayıcı olmayan (bolluğu pozitif) bir kısıtın çarpanı sıfır olmak zorundadır (complementary slackness).',
        3: 'İç noktada optimum olması NLP\'de tamamen geçerlidir; kısıt yalnızca aktif değildir.',
      }
    );
  }

  // ------------------------------------------------------------------ Adım 2: Complementary slackness 4 durum (saf)
  const CS_ROWS = [
    {
      cond: 'Kısıt inaktif (g<sub>i</sub>(x) ≠ b<sub>i</sub>)',
      lam: 'λ<sub>i</sub> = 0',
      ok: true,
      tag: 'Mümkün',
      okMsg: 'Doğru: 0 · (sıfır olmayan bolluk) = 0. Kısıt optimumu sınırlamıyor, gölge fiyatı 0.',
      badMsg: 'Çarpımı kontrol et: çarpanlardan biri (λᵢ) sıfır olduğuna göre λᵢ[bᵢ − gᵢ(x)] sıfır olur.',
    },
    {
      cond: 'Kısıt aktif (g<sub>i</sub>(x) = b<sub>i</sub>)',
      lam: 'λ<sub>i</sub> ≠ 0',
      ok: true,
      tag: 'Mümkün',
      okMsg: 'Doğru: (λᵢ) · 0 = 0. Kısıt bağlayıcıdır ve sınırı değiştirmek z* değerini etkiler.',
      badMsg: 'Çarpımı kontrol et: kısıt aktifse bᵢ − gᵢ(x) = 0 olduğundan çarpım otomatik olarak sıfırdır.',
    },
    {
      cond: 'Kısıt inaktif (g<sub>i</sub>(x) ≠ b<sub>i</sub>)',
      lam: 'λ<sub>i</sub> ≠ 0',
      ok: false,
      tag: 'İmkânsız',
      okMsg: 'Doğru: iki çarpan da sıfırdan farklıyken çarpım 0 olamaz; complementary slackness bozulur.',
      badMsg: 'İki sıfır olmayan sayının çarpımı 0 olamaz: bağlayıcı olmayan kısıtın gölge fiyatı sıfırdan farklı çıkamaz.',
    },
    {
      cond: 'Kısıt aktif (g<sub>i</sub>(x) = b<sub>i</sub>)',
      lam: 'λ<sub>i</sub> = 0',
      ok: true,
      tag: 'Mümkün (dejenere)',
      okMsg: 'Doğru: 0 · 0 = 0 sağlanır (ör. Adım 1\'de b = 5: serbest optimum tam kısıt sınırına denk geldi).',
      badMsg: 'İki çarpanın da 0 olması λᵢ[bᵢ − gᵢ(x)] = 0 eşitliğini bozmaz; bu dejenere sınır durumudur.',
    },
  ];

  // ------------------------------------------------------------------ Adım 3: İşaret tablosu demosu & MCQ (saf)
  // Tek değişkenli sezgi: max f = 10 − (x − 4)² veya min f = (x − 4)²; kısıt x ≤ b veya x ≥ b
  function step3Demo(sense, type, b) {
    const isMax = sense === 'max';
    const isLe = type === '≤';
    const f = (x) => (isMax ? 10 - (x - 4) * (x - 4) : (x - 4) * (x - 4));
    const df = (x) => (isMax ? -2 * (x - 4) : 2 * (x - 4));
    const binding = isLe ? b < 4 : b > 4;
    const xStar = binding ? b : 4;
    const zStar = r4(f(xStar));
    const lam = binding ? r4(df(xStar)) : 0; // g(x) = x ⇒ g'(x) = 1 ⇒ λ = f'(x*)
    const req = signReq(sense, type);
    return { sense, type, b: r2(b), binding, xStar: r2(xStar), zStar, lam, req };
  }

  function step3SignMcq(r, rs, def) {
    const sense = def ? 'min' : r.pick(['min', 'max']);
    const t1 = def ? '≤' : r.pick(['≤', '≥']);
    const t2 = def ? '≥' : r.pick(['≤', '≥', '=']);
    const s1 = signReq(sense, t1);
    const s2 = signReq(sense, t2);
    const good = `${signTxt(s1, 'λ<sub>1</sub>')}, &nbsp; ${signTxt(s2, 'λ<sub>2</sub>')}`;
    const combos = [
      [s1, s2],
      [-s1 || 1, -s2 || -1],
      [-s1 || 1, s2],
      [s1, -s2 || 1],
      [1, 1],
      [-1, -1],
    ];
    const opts = [good];
    const why = {};
    for (const [a, b] of combos.slice(1)) {
      const txt = `${signTxt(a, 'λ<sub>1</sub>')}, &nbsp; ${signTxt(b, 'λ<sub>2</sub>')}`;
      if (opts.includes(txt) || opts.length >= 4) continue;
      const idx = opts.length;
      opts.push(txt);
      if (a !== s1 && b !== s2) {
        why[idx] = `İki çarpanın işareti de ters: ${sense === 'max' ? 'Maximize' : 'Minimize'} satırındaki işaretleri tekrar kontrol et.`;
      } else if (a !== s1) {
        why[idx] = `1. kısıt (${t1}) için işaret uymuyor: b₁ artınca ${sense} amaç değeri z* ne yönde değişir?`;
      } else {
        why[idx] = `2. kısıt (${t2}) için işaret uymuyor: ${t2 === '=' ? 'eşitlik kısıtında çarpan işaretsiz (urs) olur.' : `b₂ artınca ${sense} amaç değeri z* ne yönde değişir?`}`;
      }
    }
    return mcq(
      rs,
      `Bir <b>${sense === 'max' ? 'Maximize' : 'Minimize'}</b> probleminde 1. kısıt <b>${t1}</b>, 2. kısıt <b>${t2}</b> biçiminde. KKT işaret kısıtları hangisidir?`,
      opts,
      0,
      `Tabloya göre ${sense === 'max' ? 'Maximize' : 'Minimize'} için: "${t1}" ⇒ <b>${signTxt(s1, 'λ<sub>1</sub>')}</b> ve "${t2}" ⇒ <b>${signTxt(s2, 'λ<sub>2</sub>')}</b>.`,
      why,
      { optw: 190 }
    );
  }

  // ------------------------------------------------------------------ Adım 4–7: Ana problem (Ex 4.24 ve rastgele monopolist)
  function buildMainProblem(o) {
    const { a1, a2, p1, p2, m1, m2, c3, B, notes } = o;
    const r1 = p1 - m1;
    const r2v = p2 - m2;
    const H = [[F(-2 * a1), Z(), Z()], [Z(), F(-2 * a2), Z()], [Z(), Z(), Z()]];
    const c = [F(r1), F(r2v), F(-c3)];
    const A = [[F(1), F(1), F(-1)], [Z(), Z(), F(1)]];
    const b = [Z(), F(B)];
    const P = { sense: 'max', H, c, c0: Z(), A, b, types: ['≤', '≤'] };
    const cases = runKktCases(P);
    const winIdx = cases.findIndex((cs) => cs.status === 'unique' && cs.kkt);
    const win = cases[winIdx];
    const zFrac = evalQuadFrac(H, c, Z(), win.x);
    const x3C3 = F(r1 - c3).div(2 * a1).add(F(r2v - c3).div(2 * a2));
    const storyPrice1 = a1 === 1 ? `${p1} − x<sub>1</sub>` : `${p1} − ${a1}x<sub>1</sub>`;
    const storyPrice2 = a2 === 1 ? `${p2} − x<sub>2</sub>` : `${p2} − ${a2}x<sub>2</sub>`;
    const objRaw = `x<sub>1</sub>(${storyPrice1}) + x<sub>2</sub>(${storyPrice2}) − ${m1}x<sub>1</sub> − ${m2}x<sub>2</sub> − ${c3}x<sub>3</sub>`;
    const objSimp = fmtQuad(H, c, 0, X3);
    return plainify({
      notes: !!notes,
      a1, a2, p1, p2, m1, m2, r1, r2: r2v, c3, B,
      H, c, c0: 0, A, b, types: ['≤', '≤'], sense: 'max',
      cases, winIdx, z: zFrac, x3C3,
      objRaw, objSimp,
      storyPrice1, storyPrice2,
    });
  }

  function mainNotes424() {
    // Ex 4.24: max x1(30 − x1) + x2(50 − 2x2) − 3x1 − 5x2 − 10x3 ; x1 + x2 − x3 ≤ 0 ; x3 ≤ 20
    return buildMainProblem({ a1: 1, a2: 2, p1: 30, p2: 50, m1: 3, m2: 5, c3: 10, B: 20, notes: true });
  }

  function genMainWalk(r) {
    for (let t = 0; t < 3000; t++) {
      const a1 = r.pick([1, 1, 2]);
      const a2 = r.pick([1, 2, 2]);
      const m1 = r.int(2, 6);
      const m2 = r.int(3, 8);
      const c3 = r.int(6, 14);
      const p1 = r.int(24, 48);
      const p2 = r.int(32, 60);
      const r1 = p1 - m1, r2v = p2 - m2;
      if (r1 <= c3 + 4 || r2v <= c3 + 4) continue;
      if (a1 === 1 && a2 === 2 && p1 === 30 && p2 === 50 && m1 === 3 && m2 === 5 && c3 === 10) continue;
      // Case 3 x3
      const x1C3 = F(r1 - c3).div(2 * a1);
      const x2C3 = F(r2v - c3).div(2 * a2);
      const x3C3 = x1C3.add(x2C3);
      if (!x1C3.isNice(2) || !x2C3.isNice(2) || !x3C3.isNice(2)) continue;
      const x3Num = x3C3.toNumber();
      if (x3Num < 8 || x3Num > 24) continue;
      // %60 Case 3 kazansın (B > x3C3), %40 Case 4 kazansın (B < x3C3)
      const wantC4 = r.chance(0.4);
      const B = wantC4
        ? Math.round(x3Num) - r.int(3, 6)
        : Math.round(x3Num) + r.int(3, 6);
      if (B < 6 || B > 30 || Math.abs(B - x3Num) < 2) continue;
      const H = [[F(-2 * a1), Z(), Z()], [Z(), F(-2 * a2), Z()], [Z(), Z(), Z()]];
      const c = [F(r1), F(r2v), F(-c3)];
      const A = [[F(1), F(1), F(-1)], [Z(), Z(), F(1)]];
      const P = { sense: 'max', H, c, c0: Z(), A, b: [Z(), F(B)], types: ['≤', '≤'] };
      const cases = runKktCases(P);
      if (cases[0].status !== 'none') continue;
      if (cases[1].status !== 'unique' || !cases[1].signViol.includes(1)) continue;
      if (cases[2].status !== 'unique' || cases[2].degenerate) continue;
      if (cases[3].status !== 'unique' || cases[3].degenerate) continue;
      const kkts = cases.filter((cs) => cs.status === 'unique' && cs.kkt);
      if (kkts.length !== 1) continue;
      const win = kkts[0];
      if (win.x.some((q) => q.le(F(1)) || q.gt(F(30)))) continue;
      if (![...win.x, ...win.lam].every(isN2)) continue;
      // Case 3 ve Case 4 sayıları da temiz olsun (≤ 2 ondalık)
      if (![...cases[2].x, ...cases[2].lam, ...cases[3].x, ...cases[3].lam].every(isN2)) continue;
      const zFrac = evalQuadFrac(H, c, Z(), win.x);
      if (!isN2(zFrac)) continue;
      return buildMainProblem({ a1, a2, p1, p2, m1, m2, c3, B, notes: false });
    }
    return mainNotes424();
  }

  // Adım 7 duyarlılık fonksiyonu: b2 (kimyasal alım sınırı) değiştikçe optimal çözüm ve z*(b2)
  function mainSensitivity(M, b2) {
    const x3Free = M.x3C3;
    const x1Free = (M.r1 - M.c3) / (2 * M.a1);
    const x2Free = (M.r2 - M.c3) / (2 * M.a2);
    if (b2 >= x3Free) {
      const z = evalQuad(M.H, M.c, 0, [x1Free, x2Free, x3Free]);
      return {
        b2: r4(b2), binding2: false, activeCase: 3,
        x1: r4(x1Free), x2: r4(x2Free), x3: r4(x3Free),
        lam1: r4(M.c3), lam2: 0, z: r4(z),
      };
    }
    // Case 4 aktif: x1 + x2 = b2, x3 = b2
    // (r1 − λ1)/(2a1) + (r2 − λ1)/(2a2) = b2 ⇒ λ1 = (r1/(2a1) + r2/(2a2) − b2) / (1/(2a1) + 1/(2a2))
    const inv1 = 1 / (2 * M.a1), inv2 = 1 / (2 * M.a2);
    const lam1 = (M.r1 * inv1 + M.r2 * inv2 - b2) / (inv1 + inv2);
    const lam2 = lam1 - M.c3;
    const x1 = (M.r1 - lam1) * inv1;
    const x2 = (M.r2 - lam1) * inv2;
    const x3 = b2;
    const z = evalQuad(M.H, M.c, 0, [x1, x2, x3]);
    return {
      b2: r4(b2), binding2: true, activeCase: 4,
      x1: r4(x1), x2: r4(x2), x3: r4(x3),
      lam1: r4(lam1), lam2: r4(lam2), z: r4(z),
    };
  }

  // Adım 4 MCQ'ları (saf)
  function step4Mcqs(rs, M) {
    const g1 = `${M.p1} − ${2 * M.a1}x<sub>1</sub> − ${M.m1} − λ<sub>1</sub> = 0`;
    const g2 = `${M.p2} − ${2 * M.a2}x<sub>2</sub> − ${M.m2} − λ<sub>1</sub> = 0`;
    const g3 = `−${M.c3} + λ<sub>1</sub> − λ<sub>2</sub> = 0`;
    const goodGrad = `${g1} &nbsp;|&nbsp; ${g2} &nbsp;|&nbsp; ${g3}`;

    const badGrad1 = `${M.p1} − ${2 * M.a1}x<sub>1</sub> − ${M.m1} + λ<sub>1</sub> = 0 &nbsp;|&nbsp; ${M.p2} − ${2 * M.a2}x<sub>2</sub> − ${M.m2} + λ<sub>1</sub> = 0 &nbsp;|&nbsp; −${M.c3} − λ<sub>1</sub> + λ<sub>2</sub> = 0`;
    const badGrad2 = `${M.p1} − ${M.a1}x<sub>1</sub> − ${M.m1} − λ<sub>1</sub> = 0 &nbsp;|&nbsp; ${M.p2} − ${M.a2}x<sub>2</sub> − ${M.m2} − λ<sub>1</sub> = 0 &nbsp;|&nbsp; −${M.c3} + λ<sub>1</sub> − λ<sub>2</sub> = 0`;
    const badGrad3 = `${g1} &nbsp;|&nbsp; ${g2} &nbsp;|&nbsp; −${M.c3} − λ<sub>1</sub> − λ<sub>2</sub> = 0`;

    const q1 = mcq(
      rs,
      '① <b>Gradient equation</b> (∂f/∂x<sub>j</sub> − Σ λ<sub>i</sub> ∂g<sub>i</sub>/∂x<sub>j</sub> = 0) üçlüsü hangisidir?',
      [goodGrad, badGrad1, badGrad2, badGrad3],
      0,
      `∇f = (${M.r1} − ${2 * M.a1}x<sub>1</sub>, ${M.r2} − ${2 * M.a2}x<sub>2</sub>, −${M.c3}), ∇g<sub>1</sub> = (1, 1, −1), ∇g<sub>2</sub> = (0, 0, 1). Dolayısıyla 3. denklem: −${M.c3} − λ<sub>1</sub>(−1) − λ<sub>2</sub>(1) = −${M.c3} + λ<sub>1</sub> − λ<sub>2</sub> = 0.`,
      {
        1: 'L = f + Σλᵢ(bᵢ − gᵢ) türevinde −λᵢ∇gᵢ gelir; çarpanların işaretlerini ters aldın.',
        2: 'Karesel terimlerin türevinde 2 katsayısını unuttun: d(−ax²)/dx = −2ax.',
        3: '1. kısıtta x₃ katsayısı −1 olduğu için −λ₁·(−1) = +λ₁ olur; 3. denklemdeki λ₁ işareti yanlış.',
      },
      { optw: 360 }
    );

    const csGood = `λ<sub>1</sub>(−x<sub>1</sub> − x<sub>2</sub> + x<sub>3</sub>) = 0 &nbsp; ve &nbsp; λ<sub>2</sub>(${M.B} − x<sub>3</sub>) = 0`;
    const q2 = mcq(
      rs,
      '② <b>Complementary slackness</b> (λ<sub>i</sub>[b<sub>i</sub> − g<sub>i</sub>(x)] = 0) koşulları hangisidir?',
      [
        csGood,
        `λ<sub>1</sub> + (−x<sub>1</sub> − x<sub>2</sub> + x<sub>3</sub>) = 0 &nbsp; ve &nbsp; λ<sub>2</sub> + (${M.B} − x<sub>3</sub>) = 0`,
        `x<sub>1</sub> + x<sub>2</sub> − x<sub>3</sub> = 0 &nbsp; ve &nbsp; x<sub>3</sub> = ${M.B}`,
        `λ<sub>1</sub> = 0 &nbsp; ve &nbsp; λ<sub>2</sub> = 0`,
      ],
      0,
      `b<sub>1</sub> − g<sub>1</sub>(x) = 0 − (x<sub>1</sub> + x<sub>2</sub> − x<sub>3</sub>) = −x<sub>1</sub> − x<sub>2</sub> + x<sub>3</sub> ve b<sub>2</sub> − g<sub>2</sub>(x) = ${M.B} − x<sub>3</sub>. Her biri kendi λ çarpanıyla çarpılıp sıfıra eşitlenir.`,
      {
        1: 'Toplam değil çarpım sıfır olur: λᵢ[bᵢ − gᵢ(x)] = 0.',
        2: 'Bu iki kısıtın da zorla aktif olduğunu söyler; eşitsizlik kısıtları inaktif de olabilir.',
        3: 'Tüm çarpanların sıfır olması kısıtların hiç bağlayıcı olmadığı tek bir özel durumdur.',
      },
      { optw: 320 }
    );

    const q3 = mcq(
      rs,
      '③ <b>Sign restrictions</b>: Bu problem bir <b>max</b> problemi ve iki kısıt da <b>≤</b>. λ<sub>1</sub>, λ<sub>2</sub> işaretleri nedir?',
      [
        'λ<sub>1</sub> ≥ 0, &nbsp; λ<sub>2</sub> ≥ 0',
        'λ<sub>1</sub> ≤ 0, &nbsp; λ<sub>2</sub> ≤ 0',
        'λ<sub>1</sub> ≥ 0, &nbsp; λ<sub>2</sub> ≤ 0',
        'λ<sub>1</sub> urs, &nbsp; λ<sub>2</sub> urs',
      ],
      0,
      'Maximize + "≤" kısıt ⇒ b arttıkça uygun bölge büyür ve maksimum z* düşemez ⇒ λ₁ ≥ 0, λ₂ ≥ 0.',
      {
        1: 'λ ≤ 0 kuralı Minimize + "≤" (veya Maximize + "≥") içindir.',
        2: 'İki kısıt da "≤" biçiminde; işaret kuralları aynıdır.',
        3: 'İşaretsiz (urs) çarpan yalnız eşitlik (=) kısıtları içindir.',
      },
      { optw: 180 }
    );

    return [q1, q2, q3];
  }

  // Adım 5 Case sınıflandırma MCQ'ları ve kazanan case sayı soruları (saf)
  function step5CaseMcqs(rs, M) {
    const c2 = M.cases[1], c3 = M.cases[2], c4 = M.cases[3];
    const p3 = M.notes ? 4 : 2;
    const opts = [
      'Gradient denklemi çelişkili (çözüm yok)',
      'Sign restriction ihlal edilir (λ < 0)',
      'Primal kısıt ihlal edilir',
      'Tüm KKT koşulları sağlanır → KKT noktası',
    ];

    const q1 = mcq(
      rs,
      `<b>Case 1 (λ<sub>1</sub> = 0, λ<sub>2</sub> = 0):</b> 3. gradient denkleminde (−${M.c3} + λ<sub>1</sub> − λ<sub>2</sub> = 0) yerine koyunca ne olur?`,
      opts,
      0,
      `−${M.c3} + 0 − 0 = 0 ⇒ −${M.c3} = 0 çelişkisi çıkar. Case 1 doğrudan elenir.`,
      {
        1: 'λ₁ = λ₂ = 0 işaret kısıtını (≥ 0) bozmaz; sorun gradient denklemindeki çelişkidir.',
        2: 'x değerlerine geçmeden önce 3. gradient denklemi zaten çözüm vermez.',
        3: 'Gradient denklemi sağlanmadığı için KKT noktası oluşmaz.',
      },
      { optw: 220 }
    );

    const q2 = mcq(
      rs,
      `<b>Case 2 (λ<sub>1</sub> = 0, λ<sub>2</sub> &gt; 0):</b> 3. gradient denkleminden (−${M.c3} + 0 − λ<sub>2</sub> = 0) λ<sub>2</sub> çekildiğinde hangi koşul doğrudan bozulur?`,
      opts,
      1,
      `λ<sub>2</sub> = −${M.c3} &lt; 0 çıkar; bu λ<sub>2</sub> ≥ 0 işaret kısıtını ihlal eder${M.notes ? ' (ek olarak 1. primal kısıt da bozulur; notlar doğrudan λ₂ = −10 işaret ihlaliyle eler)' : ''}.`,
      {
        0: '3. denklemden tek bir λ₂ değeri bulunur, denklem sistemi çelişkili değildir.',
        2: 'x değerlerini kontrol etmeden önce zaten 3. denklemden çıkan λ₂ değeri işaret koşulunu doğrudan bozar.',
        3: 'Çarpanın işareti negatiftir; max + ≤ probleminde λ₂ ≥ 0 gerekir.',
      },
      { optw: 220 }
    );

    const c3Win = M.winIdx === 2;
    const q3 = mcq(
      rs,
      `<b>Case 3 (λ<sub>1</sub> &gt; 0, λ<sub>2</sub> = 0):</b> 3. denklemden λ<sub>1</sub> = ${dec(c3.lam[0], 2)}, x<sub>1</sub> = ${dec(c3.x[0], 2)}, x<sub>2</sub> = ${dec(c3.x[1], 2)}, 1. kısıttan x<sub>3</sub> = ${dec(c3.x[2], 2)} bulunur. Sonuç nedir?`,
      opts,
      c3Win ? 3 : 2,
      c3Win
        ? `λ<sub>1</sub> = ${dec(c3.lam[0], 2)} ≥ 0 ✓, λ<sub>2</sub> = 0 ≥ 0 ✓ ve primal 2. kısıt x<sub>3</sub> = ${dec(c3.x[2], 2)} ≤ ${M.B} ✓. Tüm KKT koşulları sağlanır → <b>KKT noktası</b>.`
        : `İşaretler tamam (λ<sub>1</sub> = ${dec(c3.lam[0], 2)} ≥ 0), ancak x<sub>3</sub> = ${dec(c3.x[2], 2)} &gt; ${M.B} olduğundan <b>2. primal kısıt (x<sub>3</sub> ≤ ${M.B}) ihlal edilir</b>.`,
      c3Win
        ? {
          0: 'Üç gradient denklemi ve 1. kısıt tek bir çözüm verir.',
          1: 'λ₁ pozitif ve λ₂ = 0 olduğu için işaret kısıtları sağlanır.',
          2: `x₃ = ${dec(c3.x[2], 2)} değeri ${M.B} sınırını aşmıyor; primal kısıtlar sağlanır.`,
        }
        : {
          0: 'Denklem sistemi benzersiz bir (x, λ) çözümü verir.',
          1: 'λ₁ pozitif ve λ₂ = 0; işaret kısıtları bozulmuyor.',
          3: `2. primal kısıtı (x₃ ≤ ${M.B}) kontrol et: bulunan x₃ bu sınırı aşıyor.`,
        },
      { optw: 220 }
    );

    const c4Win = M.winIdx === 3;
    const c4Extra = M.notes ? ' (Notlar Case 3 zaten KKT noktası verdiği için "no need to consider" notuyla parantez içinde bu ihlali gösterir.)' : '';
    const q4 = mcq(
      rs,
      `<b>Case 4 (λ<sub>1</sub> &gt; 0, λ<sub>2</sub> &gt; 0):</b> İki kısıt da aktif (x<sub>3</sub> = ${M.B}, x<sub>1</sub> + x<sub>2</sub> = ${M.B}) çözülünce x<sub>1</sub> = ${dec(c4.x[0], p3)}, x<sub>2</sub> = ${dec(c4.x[1], p3)}, λ<sub>1</sub> = ${dec(c4.lam[0], p3)}, λ<sub>2</sub> = ${dec(c4.lam[1], p3)} çıkar. Sonuç nedir?`,
      opts,
      c4Win ? 3 : 1,
      c4Win
        ? `λ<sub>1</sub> = ${dec(c4.lam[0], 2)} &gt; 0 ✓, λ<sub>2</sub> = ${dec(c4.lam[1], 2)} &gt; 0 ✓ ve iki primal kısıt da eşitlikle sağlanır ✓ → <b>KKT noktası</b>.`
        : `λ<sub>2</sub> = ${dec(c4.lam[1], p3)} &lt; 0 olduğu için <b>λ<sub>2</sub> ≥ 0 işaret kısıtı ihlal edilir</b>.${c4Extra}`,
      c4Win
        ? {
          0: 'Sistem iki kısıtla birlikte benzersiz çözüm verir.',
          1: 'Hem λ₁ hem λ₂ kesin pozitiftir; işaret kısıtları sağlanır.',
          2: 'Her iki kısıt da eşitlikle sağlandığından primal ihlal yoktur.',
        }
        : {
          0: 'Denklem sistemi benzersiz bir çözüm verir; sorun çelişki değil.',
          2: 'İki kısıt da eşitlikle sağlandığı için primal ihlal yoktur.',
          3: 'λ₂ değerinin işaretine dikkat et: max + ≤ probleminde λ₂ ≥ 0 olmalı.',
        },
      { optw: 220 }
    );

    // c2 unused warning avoid
    void c2;
    return [q1, q2, q3, q4];
  }

  function step5NumSpecs(M) {
    const win = M.cases[M.winIdx];
    const isC3 = M.winIdx === 2;
    const lam1 = win.lam[0], lam2 = win.lam[1];
    const x1 = win.x[0], x2 = win.x[1], x3 = win.x[2], z = M.z;
    const zPlaces = M.notes ? 3 : 2;
    const zTol = M.notes ? 0.005 : 0.01;
    return [
      {
        label: isC3
          ? `① 3. gradient denkleminden (λ<sub>2</sub> = 0 iken) λ<sub>1</sub> =`
          : `① İki aktif kısıttan (x<sub>1</sub> + x<sub>2</sub> = ${M.B}) bulunan λ<sub>1</sub> =`,
        aria: 'çarpan lambda 1',
        ans: lam1, tol: 0.01, show: dec(lam1, 2),
        sol: isC3
          ? `−${M.c3} + λ₁ − 0 = 0 ⇒ λ₁ = ${dec(lam1, 2)}`
          : `(${M.r1} − λ₁)/${2 * M.a1} + (${M.r2} − λ₁)/${2 * M.a2} = ${M.B} ⇒ λ₁ = ${dec(lam1, 2)}`,
        ok: `λ₁ = ${dec(lam1, 2)}`,
        hint: isC3 ? `−${M.c3} + λ₁ − λ₂ = 0 denkleminde λ₂ = 0 koy.` : `x₁ ve x₂ ifadelerini λ₁ cinsinden yazıp x₁ + x₂ = ${M.B} denkleminde topla.`,
        traps: [
          safeTrap(lam1, 0.01, -lam1, 0.01, 'İşaret hatası: max + ≤ kısıtta λ₁ ≥ 0 olmalı.'),
          safeTrap(lam1, 0.01, 0, 0.01, 'Bu case\'de 1. kısıt aktiftir; λ₁ sıfır olamaz.'),
        ].filter(Boolean),
      },
      {
        label: `② 1. gradient denkleminden (${M.r1} − ${2 * M.a1}x<sub>1</sub> − λ<sub>1</sub> = 0) x<sub>1</sub> =`,
        aria: 'optimal x1 değeri',
        ans: x1, tol: 0.01, show: dec(x1, 2),
        sol: `(${M.r1} − ${dec(lam1, 2)}) / ${2 * M.a1} = ${dec(x1, 2)}`,
        ok: `x₁ = ${dec(x1, 2)}`,
        hint: `x₁ = (${M.r1} − λ₁) / ${2 * M.a1} formülünde bulduğun λ₁ değerini yerine koy.`,
        traps: [
          safeTrap(x1, 0.01, (M.p1 - lam1) / (2 * M.a1), 0.01, `İşleme maliyetini (−${M.m1}x₁) düşmeyi unuttun: ${M.p1} − ${M.m1} = ${M.r1}.`),
          safeTrap(x1, 0.01, M.r1 / (2 * M.a1), 0.01, 'λ₁ terimini düşmeyi unuttun; bu λ₁ = 0 (serbest) değeridir.'),
          safeTrap(x1, 0.01, (M.r1 + lam1) / (2 * M.a1), 0.01, 'Denklemde −λ₁ var; λ₁ eklenmez, çıkarılır.'),
        ].filter(Boolean),
      },
      {
        label: `③ 2. gradient denkleminden (${M.r2} − ${2 * M.a2}x<sub>2</sub> − λ<sub>1</sub> = 0) x<sub>2</sub> =`,
        aria: 'optimal x2 değeri',
        ans: x2, tol: 0.01, show: dec(x2, 2),
        sol: `(${M.r2} − ${dec(lam1, 2)}) / ${2 * M.a2} = ${dec(x2, 2)}`,
        ok: `x₂ = ${dec(x2, 2)}`,
        hint: `x₂ = (${M.r2} − λ₁) / ${2 * M.a2} formülünde bulduğun λ₁ değerini yerine koy.`,
        traps: [
          safeTrap(x2, 0.01, (M.p2 - lam1) / (2 * M.a2), 0.01, `İşleme maliyetini (−${M.m2}x₂) düşmeyi unuttun: ${M.p2} − ${M.m2} = ${M.r2}.`),
          safeTrap(x2, 0.01, (M.r2 - lam1) / 2, 0.01, `x₂² katsayısı −${M.a2} olduğundan türev −${2 * M.a2}x₂ olur; böleni kontrol et.`),
          safeTrap(x2, 0.01, M.r2 / (2 * M.a2), 0.01, 'λ₁ terimini düşmeyi unuttun; bu λ₁ = 0 değeridir.'),
        ].filter(Boolean),
      },
      {
        label: `④ Aktif 1. kısıttan (x<sub>1</sub> + x<sub>2</sub> − x<sub>3</sub> = 0) x<sub>3</sub> =`,
        aria: 'optimal x3 değeri',
        ans: x3, tol: 0.01, show: dec(x3, 2),
        sol: `x₃ = x₁ + x₂ = ${dec(x1, 2)} + ${dec(x2, 2)} = ${dec(x3, 2)}`,
        ok: `x₃ = ${dec(x3, 2)}${isC3 ? ` ≤ ${M.B} ✓` : ` (= ${M.B} ✓)`}`,
        hint: '1. kısıt aktif olduğundan x₃ = x₁ + x₂ olur.',
        traps: [
          isC3 ? safeTrap(x3, 0.01, M.B, 0.01, `Bu case\'de 2. kısıt aktif değil (λ₂ = 0); x₃ üst sınır ${M.B} olmak zorunda değil.`) : null,
        ].filter(Boolean),
      },
      {
        label: isC3 ? '⑤ Bu case\'de λ<sub>2</sub> =' : `⑤ 3. gradient denkleminden (−${M.c3} + λ<sub>1</sub> − λ<sub>2</sub> = 0) λ<sub>2</sub> =`,
        aria: 'çarpan lambda 2',
        ans: lam2, tol: 0.01, show: dec(lam2, 2),
        sol: isC3 ? 'Case 3 varsayımı: λ₂ = 0 (2. kısıt inaktif).' : `λ₂ = λ₁ − ${M.c3} = ${dec(lam1, 2)} − ${M.c3} = ${dec(lam2, 2)}`,
        ok: `λ₂ = ${dec(lam2, 2)}`,
        hint: isC3 ? 'Case 3 varsayımına bak: 2. kısıt inaktif olduğundan çarpanı sıfırdır.' : `λ₂ = λ₁ − ${M.c3} denkleminden hesapla.`,
        traps: [
          safeTrap(lam2, 0.01, -lam2, 0.01, 'İşaret hatası: max + ≤ kısıtta λ₂ ≥ 0 olmalı.'),
        ].filter(Boolean),
      },
      {
        label: `⑥ Optimal kâr z* = f(x<sub>1</sub>, x<sub>2</sub>, x<sub>3</sub>)${M.notes ? ' (3 ondalıkla)' : ''} =`,
        aria: 'optimal amaç değeri z',
        ans: z, tol: zTol, show: dec(z, zPlaces),
        sol: `z* = ${dec(x1, 2)}·(${M.p1} − ${M.a1 === 1 ? '' : M.a1 + '·'}${dec(x1, 2)}) + ${dec(x2, 2)}·(${M.p2} − ${M.a2 === 1 ? '' : M.a2 + '·'}${dec(x2, 2)}) − ${M.m1}·${dec(x1, 2)} − ${M.m2}·${dec(x2, 2)} − ${M.c3}·${dec(x3, 2)} = ${dec(z, zPlaces)}`,
        ok: `z* = ${dec(z, zPlaces)}`,
        hint: `z = ${M.objSimp} ifadesinde bulduğun (x₁, x₂, x₃) değerlerini yerine koy.`,
        traps: [
          safeTrap(z, zTol, z + M.c3 * x3, 0.05, `Kimyasal satın alma maliyetini (−${M.c3}x₃) çıkarmayı unuttun.`),
          safeTrap(z, zTol, z + M.m1 * x1 + M.m2 * x2, 0.05, `İşleme maliyetlerini (−${M.m1}x₁ − ${M.m2}x₂) çıkarmayı unuttun.`),
        ].filter(Boolean),
      },
    ];
  }

  // Adım 6 Hessian tablosu ve yeterlilik/LICQ MCQ'ları (saf)
  function step6HessTable(M) {
    const h11 = -2 * M.a1, h22 = -2 * M.a2, h33 = 0, m12 = h11 * h22, det3 = 0;
    return {
      head: ['H<sub>11</sub>', 'H<sub>22</sub>', 'H<sub>33</sub>', 'det H<sub>12</sub> (2. minor)', 'det H (3. minor)'],
      hint: `f = ${M.objSimp} için ikinci türevler köşegen matris verir: H₁₁ = −${2 * M.a1}, H₂₂ = −${2 * M.a2}, H₃₃ = 0.`,
      rows: [[
        { ans: h11, tol: 0.01, show: dec(h11, 0), aria: 'H11 ikinci türev', hint: '∂²f/∂x₁² ikinci türevini al.', traps: [safeTrap(h11, 0.01, -h11, 0.01, 'İşaret hatası: −a₁x₁² teriminin 2. türevi negatiftir.')].filter(Boolean) },
        { ans: h22, tol: 0.01, show: dec(h22, 0), aria: 'H22 ikinci türev', hint: '∂²f/∂x₂² ikinci türevini al.', traps: [safeTrap(h22, 0.01, -h22, 0.01, 'İşaret hatası: −a₂x₂² teriminin 2. türevi negatiftir.')].filter(Boolean) },
        { ans: h33, tol: 0.01, show: '0', aria: 'H33 ikinci türev', hint: `x₃ amaçta doğrusal (−${M.c3}x₃) yer alır; 2. türevi kaçtır?`, traps: [safeTrap(0, 0.01, -M.c3, 0.01, 'Bu birinci türevdir; x₃ doğrusal olduğundan ikinci türev sıfırdır.')].filter(Boolean) },
        { ans: m12, tol: 0.01, show: dec(m12, 0), aria: '2. principal minor H12', hint: 'H₁₁·H₂₂ − H₁₂² determinantını hesapla.', traps: [safeTrap(m12, 0.01, -m12, 0.01, 'İki negatif sayının çarpımı pozitiftir.')].filter(Boolean) },
        { ans: det3, tol: 0.01, show: '0', aria: '3. principal minor det H', hint: 'Köşegen matriste bir satır tamamen sıfırsa determinant kaçtır?', traps: [] },
      ]],
    };
  }

  function step6Mcqs(rs, M) {
    const q1 = mcq(
      rs,
      'Hessian tablosuna ve doğrusal kısıtlara göre bu problem hakkında hangisi doğrudur?',
      [
        'f concave (H negative semidefinite) ve ≤ kısıtları doğrusal (dolayısıyla convex) ⇒ convex program ⇒ KKT noktası global maximum\'dur',
        'H₃₃ = 0 olduğu için f concave değildir; KKT noktası global optimum garantilemez',
        'f convex olduğu için problem convex programdır',
        'KKT koşulları hiçbir zaman global optimum garantisi vermez',
      ],
      0,
      `1. minor'lar (−${2 * M.a1}, −${2 * M.a2}, 0) ≤ 0, 2. minor'lar (${4 * M.a1 * M.a2}, 0, 0) ≥ 0, 3. minor 0 ⇒ H negative semidefinite ⇒ f concave. Doğrusal kısıtlar hem convex hem concave olduğundan max + concave f + convex ≤ kısıtlar bir <b>convex program</b> oluşturur.`,
      {
        1: 'Sıfır minor\'lar strict concavity\'yi bozar ama concavity\'yi bozmaz (negative semidefinite hâlâ concave\'dir).',
        2: 'Köşegen elemanlar negatif; f convex değil, concave\'dir (max problemde zaten concave f gerekir).',
        3: 'Convex program için KKT koşulları global optimallik için yeterlidir (sufficiency).',
      }
    );

    const q2 = mcq(
      rs,
      'KKT koşullarının <b>gerekliliği (necessity)</b> — yani her local optimumun mutlaka bir KKT noktası olması — hangi koşul altında garanti edilir?',
      [
        'Tüm kısıtlar doğrusal olduğunda VEYA aktif kısıtların gradyanları lineer bağımsız (LICQ) olduğunda',
        'Yalnızca amaç fonksiyonu convex olduğunda',
        'Yalnızca tüm λᵢ çarpanları sıfırdan büyük olduğunda',
        'Hiçbir koşul gerekmeden her türevlenebilir NLP\'de otomatik olarak',
      ],
      0,
      'Notlar (s. 78): "All constraints are linear OR the gradients of all constraints active at the local optimum are linearly independent (LICQ)." Convexity gereklilik değil, yeterlilik (sufficiency) içindir.',
      {
        1: 'Convexity KKT noktasının global optimum olması (sufficiency) içindir; gereklilik için constraint qualification gerekir.',
        2: 'Çarpanların sıfır veya pozitif olması gereklilik koşulu değildir (inaktif kısıtta λ = 0 olabilir).',
        3: 'LICQ bozulursa (ör. sivri köşe/teğet kısıtlar) bir local optimum KKT denklemlerini sağlamayabilir.',
      }
    );

    return [q1, q2];
  }

  // Adım 7 yorum soruları (saf)
  function step7SpecsAndMcq(rs, M) {
    const win = M.cases[M.winIdx];
    const lam1 = win.lam[0], lam2 = win.lam[1];
    const isC3 = M.winIdx === 2;
    const dB = 2;
    const approxDz = r2(lam2 * dB);

    const qNum = {
      label: `Kapasite sınırı b<sub>2</sub> = ${M.B} oz değerinden ${M.B + dB} oz değerine çıkarsa (Δb<sub>2</sub> = +${dB}), λ<sub>2</sub> = ${dec(lam2, 2)} yorumuna göre optimal kâr yaklaşık ne kadar artar (Δz*)?`,
      aria: 'b2 artışı için yaklaşık kâr değişimi',
      ans: approxDz, tol: 0.01, show: dec(approxDz, 2),
      sol: isC3
        ? `λ₂ = 0 olduğu için Δz* ≈ 0·${dB} = 0 (2. kısıt bağlayıcı değil; zaten yalnız ${dec(win.x[2], 2)} oz kimyasal kullanılıyor).`
        : `Δz* ≈ λ₂·Δb₂ = ${dec(lam2, 2)}·${dB} = ${dec(approxDz, 2)}.`,
      ok: isC3 ? 'Δz* = 0 (kapasite kısıtı bağlayıcı değil)' : `Δz* ≈ ${dec(approxDz, 2)}`,
      hint: 'Δz* ≈ λ₂ · Δb₂ formülünü kullan.',
      traps: [
        safeTrap(approxDz, 0.01, lam1 * dB, 0.05, 'b₂ değişikliği 2. kısıta aittir; λ₁ yerine λ₂ çarpanını kullanmalısın.'),
        !isC3 ? safeTrap(approxDz, 0.01, lam2, 0.01, `Bu 1 birimlik (Δb₂ = 1) artış içindir; Δb₂ = ${dB} ile çarpmayı unuttun.`) : null,
      ].filter(Boolean),
    };

    const qMcq = mcq(
      rs,
      `Optimumda <b>λ<sub>1</sub> = ${dec(lam1, 2)}</b> çıkmasının ekonomik yorumu hangisidir? (1. kısıt: x<sub>1</sub> + x<sub>2</sub> − x<sub>3</sub> ≤ 0)`,
      [
        `1. kısıtın sağ tarafı 0'dan +1'e çıkarsa (yani ücretsiz 1 oz ek kimyasal gelirse) optimal kâr yaklaşık $${dec(lam1, 2)} artar`,
        `Ürün 1'in satış fiyatı $${dec(lam1, 2)} olur`,
        `Kapasite sınırı b₂ = ${M.B} değerinden ${M.B + 1} değerine çıkınca kâr $${dec(lam1, 2)} artar`,
        `Optimal toplam kâr z* = $${dec(lam1, 2)} olur`,
      ],
      0,
      `λ<sub>1</sub> = ∂z*/∂b<sub>1</sub> = ${dec(lam1, 2)}. x<sub>1</sub> + x<sub>2</sub> − x<sub>3</sub> ≤ 1 demek, 1 oz kimyasalı satın almadan (bedelsiz) işleyebilmektir${isC3 ? ` — zaten $10'lık satın alma maliyetinden ($${M.c3}/oz) kurtulunduğu için kâr tam $${dec(lam1, 2)} artar` : ` — kapasite de bağlayıcı olduğundan ücretsiz 1 oz kimyasal hem $${M.c3} maliyeti hem $${dec(lam2, 2)} kapasite darlığını aşarak kârı yaklaşık $${dec(lam1, 2)} artırır`}.`,
      {
        1: 'λ₁ satış fiyatı değil, 1. kısıtın sağ tarafına göre kârın marjinal değişimidir.',
        2: 'b₂ artışının marjinal değeri λ₁ değil, λ₂ çarpanıdır.',
        3: 'λ₁ toplam kâr değil, birim başına marjinal kâr (shadow price) değeridir.',
      }
    );

    return { qNum, qMcq };
  }

  // ------------------------------------------------------------------ Adım 8: Sıra sende (2 değişken, 2 kısıt, kktCases)
  function turnSeed0() {
    // min f = x1² + x2² − 10x1 − 8x2  s.t. x1 + x2 ≤ 5,  x2 ≥ 1  (notlarda yok)
    // Unconstrained min (5, 4). Cases:
    //   C1 (0,0): x=(5,4), primViol [0]
    //   C2 (0,≠): x=(5,1), λ=(0,−6), signViol [1], primViol [0]
    //   C3 (≠,0): x=(3,2), λ=(−4,0), KKT ✓, z = −33
    //   C4 (≠,≠): x=(4,1), λ=(−2,−4), signViol [1]
    const H = [[F(2), Z()], [Z(), F(2)]];
    const c = [F(-10), F(-8)];
    const A = [[F(1), F(1)], [Z(), F(1)]];
    const b = [F(5), F(1)];
    const types = ['≤', '≥'];
    const P = { sense: 'min', H, c, c0: Z(), A, b, types };
    const cases = runKktCases(P);
    const winIdx = cases.findIndex((cs) => cs.kkt);
    const z = evalQuadFrac(H, c, Z(), cases[winIdx].x);
    return plainify({
      notInNotes: true,
      sense: 'min', H, c, c0: 0, A, b, types,
      xs: [5, 4], cases, winIdx, z,
      fTxt: fmtQuad(H, c, 0, X2),
      gTxt: A.map((a) => fmtLin(a, X2, true)),
      gradTxt: [fmtGradEq(H, c, A, 0, X2, false), fmtGradEq(H, c, A, 1, X2, false)],
    });
  }

  function polyArea(pts) {
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return Math.abs(a) / 2;
  }

  function genTurnWalk(r) {
    for (let t = 0; t < 5000; t++) {
      const sense = r.pick(['min', 'max']);
      const s = sense === 'max' ? -1 : 1;
      const d1 = 2 * r.int(1, 2), d2 = 2 * r.int(1, 2);
      const off = r.pick([0, 0, 0, -1, 1]);
      if (d1 * d2 - off * off <= 0) continue;
      const H = [[F(s * d1), F(s * off)], [F(s * off), F(s * d2)]];
      const xs = [F(r.int(1, 6)), F(r.int(1, 6))];
      const c = [
        H[0][0].mul(xs[0]).add(H[0][1].mul(xs[1])).neg(),
        H[1][0].mul(xs[0]).add(H[1][1].mul(xs[1])).neg(),
      ];
      if (!c[0].isInt() || !c[1].isInt()) continue;

      const a1 = [F(r.int(1, 2)), F(r.int(1, 2))];
      const a2Pool = [[1, 0], [0, 1], [1, -1], [2, 1], [1, 2]];
      const raw2 = r.pick(a2Pool);
      const a2 = [F(raw2[0]), F(raw2[1])];
      if (a1[0].mul(a2[1]).sub(a1[1].mul(a2[0])).isZero()) continue;
      const A = [a1, a2];
      const types = [r.pick(['≤', '≥']), r.pick(['≤', '≥'])];
      const b = [F(r.int(2, 10)), F(r.int(1, 8))];
      const P = { sense, H, c, c0: Z(), A, b, types };
      const cases = runKktCases(P);
      if (cases.some((cs) => cs.status !== 'unique' || cs.degenerate)) continue;
      const kkts = cases.filter((cs) => cs.kkt);
      if (kkts.length !== 1) continue;
      const winIdx = cases.findIndex((cs) => cs.kkt);
      const win = cases[winIdx];
      if (!win.act.length) continue; // En az 1 aktif kısıt olsun ki λ işareti anlamlı olsun
      if (!cases.every((cs) => [...cs.x, ...cs.lam].every(isN2))) continue;
      if (cases.some((cs) => cs.x.some((q) => q.abs().gt(10)) || cs.lam.some((q) => q.abs().gt(24)))) continue;
      if (win.x.some((q) => q.lt(F(-1)) || q.gt(F(8)))) continue;
      const z = evalQuadFrac(H, c, Z(), win.x);
      if (!isN2(z)) continue;
      // Çizim penceresinde uygun bölgenin görünür alanı olsun
      const box = [[-2, -2], [9, -2], [9, 9], [-2, 9]];
      let reg = box;
      for (let i = 0; i < 2; i++) {
        const mul = types[i] === '≤' ? 1 : -1;
        reg = clipHalf(reg, mul * toN(A[i][0]), mul * toN(A[i][1]), mul * toN(b[i]));
      }
      if (reg.length < 3 || polyArea(reg) < 2) continue;

      return plainify({
        notInNotes: false,
        sense, H, c, c0: 0, A, b, types,
        xs, cases, winIdx, z,
        fTxt: fmtQuad(H, c, 0, X2),
        gTxt: A.map((a) => fmtLin(a, X2, true)),
        gradTxt: [fmtGradEq(H, c, A, 0, X2, false), fmtGradEq(H, c, A, 1, X2, false)],
      });
    }
    return turnSeed0();
  }

  function step8Mcqs(rs, T) {
    const s1 = signReq(T.sense, T.types[0]);
    const s2 = signReq(T.sense, T.types[1]);
    const goodS = `${signTxt(s1, 'λ<sub>1</sub>')}, &nbsp; ${signTxt(s2, 'λ<sub>2</sub>')}`;
    const combos = [[s1, s2], [-s1, -s2], [-s1, s2], [s1, -s2]];
    const optsS = [];
    const whyS = {};
    combos.forEach(([a, b], idx) => {
      const txt = `${signTxt(a, 'λ<sub>1</sub>')}, &nbsp; ${signTxt(b, 'λ<sub>2</sub>')}`;
      if (!optsS.includes(txt)) {
        const k = optsS.length;
        optsS.push(txt);
        if (idx > 0) {
          whyS[k] = a !== s1 && b !== s2
            ? `İki işaret de ters: ${T.sense === 'max' ? 'Maximize' : 'Minimize'} için işaret tablosunu kontrol et.`
            : a !== s1
              ? `1. kısıt (${T.types[0]}) için ${T.sense} kuralını tekrar kontrol et.`
              : `2. kısıt (${T.types[1]}) için ${T.sense} kuralını tekrar kontrol et.`;
        }
      }
    });
    const qSign = mcq(
      rs,
      `① Bu <b>${T.sense}</b> probleminde (${T.gTxt[0]} ${T.types[0]} ${dec(T.b[0], 2)} ve ${T.gTxt[1]} ${T.types[1]} ${dec(T.b[1], 2)}) işaret kısıtları hangisidir?`,
      optsS,
      0,
      `${T.sense === 'max' ? 'Maximize' : 'Minimize'} için "${T.types[0]}" ⇒ <b>${signTxt(s1, 'λ<sub>1</sub>')}</b>, "${T.types[1]}" ⇒ <b>${signTxt(s2, 'λ<sub>2</sub>')}</b>.`,
      whyS,
      { optw: 190 }
    );

    const caseNames = [
      'Case 1: λ₁ = 0, λ₂ = 0 (hiçbir kısıt aktif değil)',
      'Case 2: λ₁ = 0, λ₂ ≠ 0 (yalnız 2. kısıt aktif)',
      'Case 3: λ₁ ≠ 0, λ₂ = 0 (yalnız 1. kısıt aktif)',
      'Case 4: λ₁ ≠ 0, λ₂ ≠ 0 (iki kısıt da aktif)',
    ];
    const whyC = {};
    T.cases.forEach((cs, idx) => {
      if (idx === T.winIdx) return;
      const reasons = [];
      if (cs.signViol.length) reasons.push(`işaret kısıtı (${cs.signViol.map((i) => `λ<sub>${i + 1}</sub>`).join(', ')}) ihlal ediliyor`);
      if (cs.primViol.length) reasons.push(`primal kısıt (${cs.primViol.map((i) => `${i + 1}. kısıt`).join(', ')}) ihlal ediliyor`);
      whyC[idx] = `Case ${idx + 1} elenir: bu case'de ${reasons.join(' ve ')}.`;
    });
    const win = T.cases[T.winIdx];
    const qCase = mcq(
      rs,
      '② Dört complementary slackness case\'inden hangisi tüm KKT koşullarını sağlar?',
      caseNames,
      T.winIdx,
      `<b>Case ${T.winIdx + 1}</b> tüm koşulları sağlar: x* = (${dec(win.x[0], 2)}, ${dec(win.x[1], 2)}), λ = (${dec(win.lam[0], 2)}, ${dec(win.lam[1], 2)}).`,
      whyC,
      { optw: 260 }
    );
    return { qSign, qCase };
  }

  function step8NumSpecs(T) {
    const win = T.cases[T.winIdx];
    const [x1, x2] = win.x;
    const [l1, l2] = win.lam;
    const z = T.z;
    const c1 = T.cases[0];
    return [
      {
        label: '① KKT noktasında x<sub>1</sub>* =',
        aria: 'KKT noktası x1',
        ans: x1, tol: 0.01, show: dec(x1, 2),
        sol: `Case ${T.winIdx + 1} çözümü: x₁* = ${dec(x1, 2)}`,
        ok: `x₁* = ${dec(x1, 2)}`,
        hint: `Seçtiğin case'de aktif kısıtları eşitlik al, diğer λ'ları 0 yap ve gradient denklemlerini çöz.`,
        traps: [
          safeTrap(x1, 0.01, c1.x[0], 0.01, 'Bu kısıtsız (λ = 0) çözümün x₁ koordinatı; aktif kısıtları denkleme dahil et.'),
        ].filter(Boolean),
      },
      {
        label: '② KKT noktasında x<sub>2</sub>* =',
        aria: 'KKT noktası x2',
        ans: x2, tol: 0.01, show: dec(x2, 2),
        sol: `Case ${T.winIdx + 1} çözümü: x₂* = ${dec(x2, 2)}`,
        ok: `x₂* = ${dec(x2, 2)}`,
        hint: `Seçtiğin case'deki doğrusal sistemden x₂* değerini bul.`,
        traps: [
          safeTrap(x2, 0.01, c1.x[1], 0.01, 'Bu kısıtsız (λ = 0) çözümün x₂ koordinatı; aktif kısıtları denkleme dahil et.'),
        ].filter(Boolean),
      },
      {
        label: '③ Çarpan λ<sub>1</sub>* =',
        aria: 'KKT çarpanı lambda 1',
        ans: l1, tol: 0.01, show: dec(l1, 2),
        sol: `λ₁* = ${dec(l1, 2)} (${signTxt(signReq(T.sense, T.types[0]), 'λ₁')} ✓)`,
        ok: `λ₁* = ${dec(l1, 2)}`,
        hint: 'Gradient denkleminden λ₁ değerini çöz; işaret kısıtıyla uyumlu olduğunu kontrol et.',
        traps: [
          safeTrap(l1, 0.01, -l1, 0.01, `İşaret hatası: bu problemde ${signTxt(signReq(T.sense, T.types[0]), 'λ₁')} olmalı.`),
        ].filter(Boolean),
      },
      {
        label: '④ Çarpan λ<sub>2</sub>* =',
        aria: 'KKT çarpanı lambda 2',
        ans: l2, tol: 0.01, show: dec(l2, 2),
        sol: `λ₂* = ${dec(l2, 2)} (${signTxt(signReq(T.sense, T.types[1]), 'λ₂')} ✓)`,
        ok: `λ₂* = ${dec(l2, 2)}`,
        hint: '2. kısıt inaktifse λ₂ = 0; aktifse gradient denkleminden çek.',
        traps: [
          safeTrap(l2, 0.01, -l2, 0.01, `İşaret hatası: bu problemde ${signTxt(signReq(T.sense, T.types[1]), 'λ₂')} olmalı.`),
        ].filter(Boolean),
      },
      {
        label: '⑤ Optimal amaç değeri z* = f(x*) =',
        aria: 'optimal amaç değeri z',
        ans: z, tol: 0.01, show: dec(z, 2),
        sol: `f(${dec(x1, 2)}, ${dec(x2, 2)}) = ${dec(z, 2)}`,
        ok: `z* = ${dec(z, 2)}`,
        hint: `f(x₁, x₂) = ${T.fTxt} içinde (x₁*, x₂*) noktasını yerine koy.`,
        traps: [
          safeTrap(z, 0.01, evalQuad(T.H, T.c, 0, c1.x), 0.02, 'Bu kısıtsız optimumdaki f değeri; kısıtlı KKT noktasını yerine koy.'),
        ].filter(Boolean),
      },
    ];
  }

  // ------------------------------------------------------------------ Adım 9: 5 soruluk tuzak testi (saf)
  function genQuiz(r, rs, def) {
    // 1) Sign restriction tuzağı
    const q1Cases = [
      { sense: 'min', type: '≤', ans: 'λ<sub>i</sub> ≤ 0', whyFlip: 'λ ≥ 0 kuralı Maximize + ≤ (veya Minimize + ≥) içindir; min + ≤ için b artınca min z* düşer.' },
      { sense: 'max', type: '≥', ans: 'λ<sub>i</sub> ≤ 0', whyFlip: 'λ ≥ 0 kuralı Maximize + ≤ içindir; max + ≥ için b artınca bölge daralır ve max z* düşer.' },
      { sense: 'min', type: '≥', ans: 'λ<sub>i</sub> ≥ 0', whyFlip: 'λ ≤ 0 kuralı Minimize + ≤ içindir; min + ≥ için b artınca bölge daralır ve min z* artar.' },
      { sense: 'max', type: '≤', ans: 'λ<sub>i</sub> ≥ 0', whyFlip: 'λ ≤ 0 kuralı Minimize + ≤ içindir; max + ≤ için b artınca bölge büyür ve max z* artar.' },
    ];
    const c1 = def ? q1Cases[0] : r.pick(q1Cases);
    const otherSym = c1.ans === 'λ<sub>i</sub> ≤ 0' ? 'λ<sub>i</sub> ≥ 0' : 'λ<sub>i</sub> ≤ 0';
    const q1 = mcq(
      rs,
      `Bir <b>${c1.sense === 'max' ? 'Maximize' : 'Minimize'}</b> NLP'sinde <b>g<sub>i</sub>(x) ${c1.type} b<sub>i</sub></b> kısıtı için KKT işaret kısıtı (notlardaki L = f + Σλ<sub>i</sub>[b<sub>i</sub> − g<sub>i</sub>] gösterimiyle) hangisidir?`,
      [c1.ans, otherSym, 'λ<sub>i</sub> urs (işaretsiz)', 'λ<sub>i</sub> = 0 (her zaman)'],
      0,
      `${c1.sense === 'max' ? 'Maximize' : 'Minimize'} + "${c1.type}" ⇒ <b>${c1.ans}</b> (λ = ∂z*/∂b mantığıyla doğrulanır).`,
      {
        1: c1.whyFlip,
        2: 'urs yalnız eşitlik (=) kısıtları içindir; eşitsizlikte çarpanın işareti sabitlenir.',
        3: 'λᵢ yalnız kısıt inaktifken 0 olur; aktifse sıfırdan farklı olabilir.',
      },
      { optw: 170 }
    );

    // 2) Complementary slackness tuzağı
    const q2 = mcq(
      rs,
      'Bir KKT noktasında g<sub>2</sub>(x*) = 14 ve b<sub>2</sub> = 20 (kısıt: g<sub>2</sub>(x) ≤ 20) bulundu. λ<sub>2</sub> için ne kesindir?',
      [
        'λ<sub>2</sub> = 0 olmalıdır (complementary slackness)',
        'λ<sub>2</sub> &gt; 0 olmalıdır',
        'λ<sub>2</sub> = 6 olmalıdır (bolluğa eşit)',
        'λ<sub>2</sub> herhangi bir pozitif sayı olabilir',
      ],
      0,
      'Complementary slackness: λ₂[20 − g₂(x*)] = λ₂·6 = 0 ⇒ <b>λ₂ = 0</b>. Bağlayıcı olmayan kısıtın gölge fiyatı sıfırdır.',
      {
        1: 'λ₂ > 0 olsaydı λ₂·6 > 0 çıkar ve complementary slackness bozulurdu.',
        2: 'Bolluk (b − g = 6) ile Lagrange çarpanı (λ) aynı şey değildir; bolluk pozitifken çarpan 0 olur.',
        3: 'Çarpımın sıfır kalması için λ₂ kesinlikle 0 olmalıdır.',
      },
      { optw: 220 }
    );

    // 3) Convex program tanımı + nottaki baskı hatası
    const q3 = mcq(
      rs,
      'Bir kısıtlı NLP\'nin <b>convex program</b> olması için kısıt fonksiyonları g<sub>i</sub>(x) hangi koşulları sağlamalıdır?',
      [
        '≤ kısıtında g<sub>i</sub> convex, ≥ kısıtında g<sub>i</sub> concave, = kısıtında g<sub>i</sub> doğrusal (linear) olmalı',
        '≤ kısıtında g<sub>i</sub> concave, ≥ kısıtında g<sub>i</sub> convex, = kısıtında g<sub>i</sub> doğrusal olmalı',
        'Tüm kısıtlar (≤, ≥, =) mutlaka doğrusal olmalı; doğrusal olmayan kısıt convex program olamaz',
        '≥ kısıtı doğrusal, = kısıtı concave olmalı',
      ],
      0,
      'Convex program: f (min: convex / max: concave), ≤ için gᵢ convex, ≥ için gᵢ concave ve <b>= için gᵢ doğrusal</b>. (Notlar s. 78\'de son madde baskı hatasıyla "≥ constraint is linear" basılmıştır; doğrusu "= constraint".)',
      {
        1: '≤ ile ≥ koşulları yer değiştirmiş: g(x) ≤ b kümesinin convex olması için g convex, g(x) ≥ b için g concave gerekir.',
        2: 'Doğrusal kısıtlar yeterlidir ama şart değildir: ör. x₁² + x₂² ≤ 4 doğrusal değil ama g convex olduğundan uygundur.',
        3: 'Notlardaki s. 78 baskı hatasına düştün: doğrusal olması gereken kısıt ≥ değil, eşitlik (=) kısıtıdır.',
      }
    );

    // 4) Necessity vs Sufficiency
    const q4 = mcq(
      rs,
      'KKT koşullarının <b>necessity</b> (gereklilik) ve <b>sufficiency</b> (yeterlilik) ayrımı için hangisi doğrudur?',
      [
        'Tüm kısıtlar doğrusal veya LICQ sağlanıyorsa local optimum ⇒ KKT (necessity); problem convex program ise KKT ⇒ global optimum (sufficiency)',
        'Her NLP\'de bir KKT noktası bulmak global optimum için yeterlidir',
        'LICQ sağlanıyorsa KKT noktası mutlaka global optimumdur',
        'Convex programlarda KKT koşulları yalnızca local optimum verir, global garanti etmez',
      ],
      0,
      'Doğrusal kısıtlar veya LICQ <b>gerekliliği</b> (local optimum KKT\'dir), convex program ise <b>yeterliliği</b> (KKT noktası global optimumdur) verir.',
      {
        1: 'Convex olmayan problemde KKT noktası local optimum, saddle hatta kötü bir durağan nokta olabilir.',
        2: 'LICQ gereklilik koşuludur; global optimallik için convex program (sufficiency) gerekir.',
        3: 'Tam tersi: convex programda her KKT noktası doğrudan global optimumdur.',
      }
    );

    // 5) Case analizi & işaret ihlali tuzağı
    const q5 = mcq(
      rs,
      'İki "≤" kısıtlı bir <b>Maximize</b> probleminde Case 4 (iki kısıt da aktif) çözüldüğünde x = (10.33, 9.67, 20), λ<sub>1</sub> = 6.33, <b>λ<sub>2</sub> = −3.67</b> çıktı. Ne yapılır?',
      [
        'Case 4 elenir: Maximize + ≤ için λ<sub>2</sub> ≥ 0 gerekir, λ<sub>2</sub> = −3.67 işaret kısıtını ihlal eder',
        'Kabul edilir: iki kısıt da aktif olduğu için primal kısıtlar ve complementary slackness sağlanıyor',
        'λ<sub>2</sub> işaretini +3.67 yapıp aynı x noktası optimal kabul edilir',
        'Kısıt sayısını 1\'e indirip yeniden başlanır',
      ],
      0,
      'Bir noktanın KKT noktası olması için 4 koşulun hepsi birlikte sağlanmalıdır. λ₂ = −3.67 < 0 işaret kısıtını bozduğu için bu case elenir (Örnek 4.24, Case 4).',
      {
        1: 'Primal ve complementary slackness yetmez; 4 koşuldan sign restriction da sağlanmalıdır.',
        2: 'λ₂ işareti keyfî değiştirilemez; değiştirdiğinde gradient denklemi bozulur.',
        3: 'Kısıt atılmaz; 2ᵏ case tablosunda diğer case\'ler (Case 3 gibi) incelenir.',
      }
    );

    return [q1, q2, q3, q4, q5];
  }

  // ------------------------------------------------------------------ senaryo üreteci (saf)
  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const main = def ? mainNotes424() : genMainWalk(r);
    const turn = def ? turnSeed0() : genTurnWalk(r);
    const s7 = step7SpecsAndMcq(rs, main);
    const s8m = step8Mcqs(rs, turn);
    return {
      seed,
      def,
      main,
      turn,
      s1q: step1Mcq(rs),
      s3q: step3SignMcq(r, rs, def),
      s4qs: step4Mcqs(rs, main),
      s5qs: step5CaseMcqs(rs, main),
      s6qs: step6Mcqs(rs, main),
      s7q: s7.qMcq,
      s8SignQ: s8m.qSign,
      s8CaseQ: s8m.qCase,
      quiz: genQuiz(r, rs, def),
    };
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'Bağlayıcı kısıt' },
    { t: 'Tamamlayıcı gevşeklik' },
    { t: 'İşaret tablosu', sc: true },
    { t: 'Dört KKT koşulu', sc: true, nt: true },
    { t: 'Case analizi', sc: true, nt: true },
    { t: 'Yeterlilik ve LICQ', sc: true, nt: true },
    { t: 'Çarpan yorumu', sc: true, nt: true },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .kk-svgbox { position: relative; touch-action: pan-y; user-select: none; }
    .kk-badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font: 600 12px var(--mono); background: var(--acc-soft); color: var(--acc); }
    .kk-badge.ok { background: var(--good-soft); color: var(--good); }
    .kk-badge.warn { background: var(--warn-soft); color: var(--warn); }
    .kk-badge.bad { background: var(--bad-soft); color: var(--bad); }
    .kk-legend { display: flex; flex-wrap: wrap; gap: 10px; font-size: 12.5px; color: var(--muted); margin-top: 6px; }
    .kk-sw { display: inline-block; width: 12px; height: 3px; border-radius: 2px; vertical-align: middle; margin-right: 4px; }
    .kk-csgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 10px; margin: 10px 0; }
    .kk-cscard { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; }
    .kk-cscard.ok { border-color: var(--good); }
    .kk-cscard.bad { border-color: var(--bad); }
    .kk-csbtns { display: flex; gap: 6px; }
    .kk-csbtns button { flex: 1; padding: 6px 8px; font: 600 12.5px var(--font); border: 1px solid var(--line); border-radius: 7px; background: var(--card); color: var(--ink); cursor: pointer; }
    .kk-csbtns button:hover { border-color: var(--acc); }
    .kk-csbtns button.right { background: var(--good-soft); border-color: var(--good); color: var(--good); }
    .kk-csbtns button.wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad); }
    .kk-stbl td { padding: 6px; }
    .kk-sgrp { display: flex; flex-wrap: wrap; gap: 4px; justify-content: center; }
    .kk-sbtn { padding: 4px 7px; font: 600 12px var(--mono); border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--ink); cursor: pointer; white-space: nowrap; }
    .kk-sbtn:hover { border-color: var(--acc); }
    .kk-sbtn.sel { background: var(--acc-soft); border-color: var(--acc); color: var(--acc); }
    .kk-sbtn.right { background: var(--good-soft); border-color: var(--good); color: var(--good); }
    .kk-sbtn.wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad); }
    .kk-4box { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px; margin: 10px 0; }
    .kk-4item { background: var(--bg); border: 1px solid var(--line); border-radius: 9px; padding: 8px 10px; font-size: 13.5px; }
    .kk-4item.ok { border-left: 4px solid var(--good); }
    .kk-4item .kk-4t { font-weight: 700; font-size: 12.5px; color: var(--muted); margin-bottom: 3px; }
    .kk-mat { display: inline-grid; grid-template-columns: auto auto auto; gap: 2px 10px; padding: 4px 10px; border-left: 2px solid var(--ink); border-right: 2px solid var(--ink); border-radius: 4px; font-family: var(--mono); font-size: 13px; vertical-align: middle; }
    .kk-formula-wrap { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 4px 10px; white-space: normal; font-size: 21px; }
  `;

  // Ok başı SVG yardımcısı
  function arrowSvg(x1, y1, x2, y2, color, width = 2.4, dash = '') {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 3) return '';
    const ux = dx / len, uy = dy / len;
    const hl = Math.min(9, len * 0.45), hw = 4.2;
    const bx = x2 - ux * hl, by = y2 - uy * hl;
    const p1x = bx - uy * hw, p1y = by + ux * hw;
    const p2x = bx + uy * hw, p2y = by - ux * hw;
    const da = dash ? ` stroke-dasharray="${dash}"` : '';
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${da}/><polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}" fill="${color}"/>`;
  }

  // Çakışmasız ve kenardan taşmayan SVG etiket yerleşimi
  function placeLabels(items, xLo, xHi, yLo, yHi) {
    const placed = [];
    const offsets = [
      [0, -14], [0, 18], [18, -10], [-18, -10], [18, 16], [-18, 16],
      [0, -28], [0, 30], [32, 0], [-32, 0], [32, -20], [-32, -20], [32, 22], [-32, 22],
      [0, -42], [0, 44], [46, -14], [-46, -14],
    ];
    const hit = (a, b) => !(a.r < b.l - 3 || a.l > b.r + 3 || a.b < b.t - 3 || a.t > b.b + 3);
    return items.map((it) => {
      const hw = (it.w || (it.text.length * 7.4 + 10)) / 2;
      const hh = (it.h || 15) / 2;
      let best = null;
      const tries = it.pref ? [it.pref].concat(offsets) : offsets;
      for (const [ox, oy] of tries) {
        const cx = clamp(it.x + ox, xLo + hw, xHi - hw);
        const cy = clamp(it.y + oy, yLo + hh, yHi - hh);
        const box = { l: cx - hw, r: cx + hw, t: cy - hh, b: cy + hh, cx, cy };
        if (!placed.some((p) => hit(box, p))) { best = box; break; }
      }
      if (!best) {
        const cx = clamp(it.x, xLo + hw, xHi - hw);
        const cy = clamp(it.y - 14, yLo + hh, yHi - hh);
        best = { l: cx - hw, r: cx + hw, t: cy - hh, b: cy + hh, cx, cy };
      }
      placed.push(best);
      return `<text x="${best.cx.toFixed(1)}" y="${(best.cy + 4).toFixed(1)}" text-anchor="middle" class="w-halo" style="${it.style || 'font-size:11.5px;font-weight:700;fill:var(--ink)'}">${it.text}</text>`;
    }).join('');
  }

  /* ---------------- 1 · Bağlayıcı kısıt (sezgi, iki değişkenli örnek — notlarda yok) */
  function s1(el, sc) {
    let b = 3.0;
    const f = (x, y) => 16 - (x - 3) * (x - 3) - (y - 2) * (y - 2);

    el.innerHTML = `${kick('Sezgi · Eşitsizlik kısıtları (notlarda yok)')}<h2>Kısıt ne zaman bağlayıcı olur?</h2>
    <p>Lagrange yöntemi yalnız eşitlik kısıtları (g = b) içindi. Eşitsizlik kısıtı <b>g(x) ≤ b</b> geldiğinde iki ihtimal doğar: serbest optimum bölgenin <b>içinde</b> kalabilir (λ = 0) ya da <b>dışında</b> kalıp duvara dayanabilir (λ &gt; 0).</p>
    <div class="w-quote"><b>max</b> f(x<sub>1</sub>, x<sub>2</sub>) = 16 − (x<sub>1</sub> − 3)<sup>2</sup> − (x<sub>2</sub> − 2)<sup>2</sup> &nbsp;&nbsp; s.t. &nbsp; <b>x<sub>1</sub> + x<sub>2</sub> ≤ b</b> &nbsp; <span class="w-note">(serbest optimum (3, 2))</span></div>
    <div class="w-box">
      <div class="kk-svgbox"><svg class="w-chart" id="c1" role="img" aria-label="Eşitsizlik kısıtında b değiştikçe optimumun hareketi"></svg></div>
      <div class="kk-legend">
        <span><i class="kk-sw" style="background:var(--good)"></i>Optimum x*</span>
        <span><i class="kk-sw" style="background:var(--c-conf)"></i>∇f(x*)</span>
        <span><i class="kk-sw" style="background:var(--c-acc)"></i>∇g = (1, 1)</span>
      </div>
      <div class="w-row" style="margin-top:8px">
        <label style="flex:1;min-width:190px;font-size:13.5px">Sağ taraf <b>b = <span id="vb1">3</span></b>
          <input type="range" id="rb1" min="1" max="8" step="0.5" value="3" aria-label="kısıt sağ tarafı b">
        </label>
        <button class="btn ghost sm" id="b1bind" type="button">Bağlayıcı (b = 3)</button>
        <button class="btn ghost sm" id="b1edge" type="button">Tam sınır (b = 5)</button>
        <button class="btn ghost sm" id="b1free" type="button">Serbest (b = 7)</button>
      </div>
      <div class="w-kpi" id="k1"></div>
      <p class="w-note" id="n1" style="margin-bottom:0"></p>
    </div>
    <div id="m1"></div>`;

    const svg = $(el, '#c1');

    function draw() {
      const S = step1Solve(b);
      $(el, '#vb1').textContent = dec(b, 1);
      $(el, '#rb1').value = String(b);

      const x0 = -0.6, x1 = 6.2, y0 = -0.6, y1 = 5.4;
      const pl = plane(svg, { x: [x0, x1], y: [y0, y1], xt: 1, yt: 1, xl: 'x₁', yl: 'x₂', W: 460, narrow: 330 });
      const box = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
      const infeas = clipHalf(box, -1, -1, -b); // x1 + x2 ≥ b (uygunsuz taraf)
      const feas = clipHalf(box, 1, 1, b);      // x1 + x2 ≤ b (uygun taraf)

      let g = hatchDef('kk-h1');
      if (feas.length > 2) g += pl.poly(feas, 'fill="var(--acc)" fill-opacity="0.06"');
      if (infeas.length > 2) {
        g += pl.poly(infeas, 'fill="url(#kk-h1)"');
        g += pl.poly(infeas, 'fill="var(--bad)" fill-opacity="0.06"');
      }
      g += pl.axes();

      // Eş-değer çemberleri
      [15.5, 14, 11.5, 8, 3.5].forEach((lv) => {
        g += pl.segs(contour(f, lv, x0, x1, y0, y1, 52), 'stroke="var(--muted)" stroke-width="1.15" opacity="0.42"');
      });
      if (S.binding) {
        g += pl.segs(contour(f, S.z, x0, x1, y0, y1, 56), 'stroke="var(--good)" stroke-width="1.9" opacity="0.85"');
      }

      // Kısıt doğrusu x1 + x2 = b
      g += pl.line(1, 1, b, 'stroke="var(--c-acc)" stroke-width="2.2"');

      // Serbest optimum (3, 2)
      const ux = pl.X(3), uy = pl.Y(2);
      g += `<circle cx="${ux.toFixed(1)}" cy="${uy.toFixed(1)}" r="4.5" fill="var(--muted)" stroke="var(--card)" stroke-width="1.5"/>`;

      // Kısıtlı optimum x*
      const sx = pl.X(S.x1), sy = pl.Y(S.x2);
      const labels = [];

      if (S.binding) {
        // ∇f(x*) = (λ, λ) ve ∇g = (1, 1) — ikisi de aynı yönde (sağ-yukarı)
        const dir = 1 / Math.SQRT2;
        const gLen = 0.85;
        const fLen = clamp(0.6 + 0.25 * S.lam, 0.8, 1.55);
        const gx2 = pl.X(clamp(S.x1 + dir * gLen, x0 + 0.3, x1 - 0.3));
        const gy2 = pl.Y(clamp(S.x2 + dir * gLen, y0 + 0.3, y1 - 0.3));
        const fx2 = pl.X(clamp(S.x1 + dir * fLen, x0 + 0.3, x1 - 0.3));
        const fy2 = pl.Y(clamp(S.x2 + dir * fLen, y0 + 0.3, y1 - 0.3));
        g += arrowSvg(sx, sy, fx2, fy2, 'var(--c-conf)', 3.0);
        g += arrowSvg(sx, sy, gx2, gy2, 'var(--c-acc)', 2.0, '4 2');
        labels.push({ x: ux, y: uy, text: 'serbest (3,2)', w: 84, pref: [0, -16], style: 'font-size:11px;font-weight:700;fill:var(--muted)' });
        labels.push({ x: sx, y: sy, text: 'x*', w: 26, pref: [-18, 16], style: 'font-size:12px;font-weight:700;fill:var(--good)' });
        labels.push({ x: fx2, y: fy2, text: '∇f = λ∇g', w: 66, pref: [26, -12], style: 'font-size:11px;font-weight:700;fill:var(--c-conf)' });
      } else {
        labels.push({ x: sx, y: sy, text: 'x* = (3,2)', w: 68, pref: [0, -16], style: 'font-size:11.5px;font-weight:700;fill:var(--good)' });
      }
      // Uygunsuz etiket (sağ üstte yer varsa)
      if (b < 7.5) {
        const ix = pl.X(clamp(Math.max(b - 1.2, 4.4), 3.6, 5.2));
        const iy = pl.Y(clamp(Math.max(b - ix + 0.8, 4.5), 4.0, 4.8));
        labels.push({ x: pl.X(5.0), y: pl.Y(4.7), text: 'uygunsuz', w: 66, pref: [0, 0], style: 'font-size:11px;font-weight:700;fill:var(--bad)' });
        void ix; void iy;
      }

      g += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="6" fill="var(--good)" stroke="var(--card)" stroke-width="1.8"/>`;
      g += placeLabels(labels, 42, pl.W - 22, 20, pl.H - 38);
      svg.innerHTML = g;

      $(el, '#k1').innerHTML = `
        <div><div class="k">Optimum x*</div><div class="v hi">(${dec(S.x1, 2)}, ${dec(S.x2, 2)})</div></div>
        <div><div class="k">z* = f(x*)</div><div class="v">${dec(S.z, 2)}</div></div>
        <div><div class="k">Bolluk b − g(x*)</div><div class="v">${dec(S.slack, 2)}</div></div>
        <div><div class="k">Çarpan λ</div><div class="v ${S.binding ? 'ac' : ''}">${dec(S.lam, 2)}</div></div>`;
      $(el, '#n1').innerHTML = S.binding
        ? `<b>Kısıt aktif (binding):</b> serbest tepe (3, 2) uygunsuz bölgede kaldığı için optimum x<sub>1</sub> + x<sub>2</sub> = ${dec(b, 1)} duvarına yaslanır. ∇f(x*) = (${dec(S.gradF[0], 2)}, ${dec(S.gradF[1], 2)}) = <b>${dec(S.lam, 2)}</b>·(1, 1) ⇒ <b>λ = ${dec(S.lam, 2)} &gt; 0</b>.`
        : b === 5
          ? `<b>Tam sınır (b = 5):</b> serbest tepe (3, 2) tam kısıt doğrusuna denk geldi. Hem b − g = 0 hem λ = 0 (dejenere durum).`
          : `<b>Kısıt inaktif:</b> serbest tepe (3, 2) zaten içeride (3 + 2 = 5 &lt; ${dec(b, 1)}). Bolluk = ${dec(S.slack, 2)} &gt; 0 ve <b>λ = 0</b>.`;
    }

    $(el, '#rb1').addEventListener('input', (e) => { b = Number(e.target.value); draw(); });
    $(el, '#b1bind').onclick = () => { b = 3; draw(); };
    $(el, '#b1edge').onclick = () => { b = 5; draw(); };
    $(el, '#b1free').onclick = () => { b = 7; draw(); };
    mountMcq($(el, '#m1'), sc.s1q);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 2 · Complementary slackness: λ(b − g) = 0 + 4 durum */
  function s2(el) {
    const PARTS = {
      lam: '<b>λ<sub>i</sub></b>: i. eşitsizlik kısıtının Lagrange çarpanı (gölge fiyatı). Kısıt optimumu sınırlamıyorsa 0 olur.',
      slack: '<b>[b<sub>i</sub> − g<sub>i</sub>(x)]</b>: kısıtın bolluğu (slack / surplus). Kısıt aktifse (g<sub>i</sub> = b<sub>i</sub>) bu parantez 0\'dır.',
      zero: '<b>= 0</b>: çarpımın sıfır olması için iki çarpandan en az biri sıfır olmalıdır — ikisi birden sıfırdan farklı olamaz.',
    };
    const solved = CS_ROWS.map(() => false);

    el.innerHTML = `${kick('KKT temel kuralı · Tamamlayıcı gevşeklik')}<h2>Ya kısıt aktif, ya çarpan sıfır</h2>
    <p>Adım 1'de gördüğün iki durumu tek bir çarpım özetler. Formüldeki parçalara tıkla:</p>
    <div class="w-box">
      <div class="w-formula kk-formula-wrap">
        <span class="w-part w-conf on" data-p="lam">λ<sub>i</sub></span>
        <span class="w-part w-var" data-p="slack">[ b<sub>i</sub> − g<sub>i</sub>(x) ]</span>
        <span class="w-part w-acc" data-p="zero">= 0</span>
        <span class="w-note" style="font-size:14px">(tüm eşitsizlik kısıtları için)</span>
      </div>
      <div class="w-callout" id="p2info" style="margin-bottom:0">${PARTS.lam}</div>
    </div>
    <p>Aşağıdaki dört kombinasyondan hangileri <b>complementary slackness</b> koşulunu sağlayabilir? Her kartta karar ver:</p>
    <div class="kk-csgrid">
      ${CS_ROWS.map((r, i) => `
        <div class="kk-cscard" id="cs2-${i}">
          <div style="font-weight:700;font-size:13.5px">${r.cond}</div>
          <div style="font-family:var(--mono);font-size:14px">${r.lam}</div>
          <div class="kk-csbtns">
            <button type="button" data-i="${i}" data-v="1">Mümkün</button>
            <button type="button" data-i="${i}" data-v="0">İmkânsız</button>
          </div>
          <div class="w-fb" id="cs2fb-${i}"></div>
        </div>`).join('')}
    </div>
    <div id="done2"></div>`;

    el.querySelectorAll('.w-part').forEach((sp) => (sp.onclick = () => {
      el.querySelectorAll('.w-part').forEach((x) => x.classList.remove('on'));
      sp.classList.add('on');
      $(el, '#p2info').innerHTML = PARTS[sp.dataset.p];
    }));

    el.querySelectorAll('.kk-csbtns button').forEach((btn) => (btn.onclick = () => {
      const i = +btn.dataset.i;
      const pick = btn.dataset.v === '1';
      const row = CS_ROWS[i];
      const right = pick === row.ok;
      const card = $(el, `#cs2-${i}`);
      const fb = $(el, `#cs2fb-${i}`);
      card.querySelectorAll('button').forEach((x) => x.classList.remove('right', 'wrong'));
      btn.classList.add(right ? 'right' : 'wrong');
      card.classList.toggle('ok', right);
      card.classList.toggle('bad', !right);
      fb.className = 'w-fb ' + (right ? 'ok' : 'bad');
      fb.innerHTML = right ? '✓ ' + row.okMsg : '✗ ' + row.badMsg;
      if (right) {
        solved[i] = true;
        if (solved.every(Boolean)) {
          $(el, '#done2').innerHTML = `<div class="w-callout"><b>Tamamlandı.</b> Complementary slackness sayesinde <b>k</b> eşitsizlik kısıtlı bir problemde her kısıt için 2 seçenek (λ<sub>i</sub> = 0 veya g<sub>i</sub>(x) = b<sub>i</sub>) vardır ⇒ toplam <b>2<sup>k</sup> case</b> incelenir. Eşitlik kısıtları (g<sub>i</sub> = b<sub>i</sub>) zaten her zaman aktif olduğundan yeni case üretmez.</div>`;
        }
      }
    }));
  }

  /* ---------------- 3 · İşaret kuralı: neden +/− + işaret tablosu oyunu */
  function s3(el, sc) {
    let sense = 'max', type = '≤', b = 2.5;
    // 6 hücre: [row(min/max), col(≤/≥/=)] -> doğru değer (-1, +1, 0)
    const CELLS = [
      { id: 'min-le', sense: 'min', type: '≤', ans: -1, hint: 'Minimize + ≤: b artınca uygun bölge büyür, en küçük z* düşer (veya sabit kalır) ⇒ ∂z*/∂b işaretini kontrol et.' },
      { id: 'min-ge', sense: 'min', type: '≥', ans: 1, hint: 'Minimize + ≥: b artınca uygun bölge daralır, en küçük z* artar ⇒ ∂z*/∂b işaretini kontrol et.' },
      { id: 'min-eq', sense: 'min', type: '=', ans: 0, hint: 'Eşitlik kısıtında b artışı z* değerini artırabilir de azaltabilir de; işaret kısıtı yoktur.' },
      { id: 'max-le', sense: 'max', type: '≤', ans: 1, hint: 'Maximize + ≤: b artınca uygun bölge büyür, en büyük z* artar ⇒ ∂z*/∂b işaretini kontrol et.' },
      { id: 'max-ge', sense: 'max', type: '≥', ans: -1, hint: 'Maximize + ≥: b artınca uygun bölge daralır, en büyük z* düşer ⇒ ∂z*/∂b işaretini kontrol et.' },
      { id: 'max-eq', sense: 'max', type: '=', ans: 0, hint: 'Eşitlik kısıtında b artışı z* değerini iki yöne de çekebilir; işaret serbesttir.' },
    ];
    const picks = {};
    let tblOk = false, mcqOk = false;

    const cellHtml = (c) => `<td class="kk-stbl" data-cid="${c.id}"><div class="kk-sgrp">${[[-1, 'λ ≤ 0'], [1, 'λ ≥ 0'], [0, 'urs']].map(([v, lb]) => `<button type="button" class="kk-sbtn" data-cid="${c.id}" data-v="${v}">${lb}</button>`).join('')}</div></td>`;

    el.innerHTML = `${kick('İşaret kısıtları · Gölge fiyat mantığı')}<h2>λ neden bazen ≥ 0, bazen ≤ 0 olur?</h2>
    <p>Lagrange çarpanı <b>λ = ∂z*/∂b</b> (b biraz artınca optimal amaç z* ne yönde değişir) demektir. Aşağıda amaç türünü ve kısıt yönünü seçip <b>b</b> değerini artır; λ işaretinin neden değiştiğini gör (tek değişkenli sezgi, notlarda yok):</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
        <div class="w-seg" id="seg3s">
          <button type="button" data-s="max" class="on">Maximize</button>
          <button type="button" data-s="min">Minimize</button>
        </div>
        <div class="w-seg" id="seg3t">
          <button type="button" data-t="≤" class="on">Kısıt: x ≤ b</button>
          <button type="button" data-t="≥">Kısıt: x ≥ b</button>
        </div>
      </div>
      <div class="kk-svgbox"><svg class="w-chart" id="c3" role="img" aria-label="Tek değişkenli amaç fonksiyonunda b arttıkça z* değişimi"></svg></div>
      <div class="w-row" style="margin-top:8px">
        <label style="flex:1;min-width:180px;font-size:13.5px">Sağ taraf <b>b = <span id="vb3">2.5</span></b>
          <input type="range" id="rb3" min="1" max="7" step="0.5" value="2.5" aria-label="kısıt sağ tarafı b">
        </label>
      </div>
      <div class="w-kpi" id="k3"></div>
      <p class="w-note" id="n3" style="margin-bottom:0"></p>
    </div>

    <div class="w-box">
      <p style="margin-top:0"><b>İşaret tablosunu doldur</b> (ders notu s. 77, L = f + Σλ<sub>i</sub>[b<sub>i</sub> − g<sub>i</sub>(x)]): her hücrede doğru işareti seçip <b>Kontrol</b>'e bas.</p>
      <div class="w-tblwrap">
        <table class="w-tbl">
          <thead><tr><th>Amaç</th><th>kısıt ≤</th><th>kısıt ≥</th><th>kısıt =</th></tr></thead>
          <tbody>
            <tr><td><b>Minimize</b></td>${cellHtml(CELLS[0])}${cellHtml(CELLS[1])}${cellHtml(CELLS[2])}</tr>
            <tr><td><b>Maximize</b></td>${cellHtml(CELLS[3])}${cellHtml(CELLS[4])}${cellHtml(CELLS[5])}</tr>
          </tbody>
        </table>
      </div>
      <div class="w-row" style="margin-top:10px">
        <button class="btn primary sm" id="b3chk" type="button">Kontrol</button>
        <button class="btn ghost sm" id="b3show" type="button">Göster</button>
      </div>
      <div class="w-fb" id="fb3t"></div>
    </div>
    <div id="m3"></div>
    <div id="done3"></div>`;

    const svg = $(el, '#c3');

    function draw() {
      const D = step3Demo(sense, type, b);
      $(el, '#vb3').textContent = dec(b, 1);
      $(el, '#rb3').value = String(b);

      const H = 200, L = 40, Rt = 18, Tp = 24, B = 34;
      const W = fitW(svg, H, 640, 330);
      const x0 = 0, x1 = 8;
      const isMax = sense === 'max';
      const f = (x) => (isMax ? 10 - (x - 4) * (x - 4) : (x - 4) * (x - 4));
      const yMin = isMax ? -8 : -1;
      const yMax = isMax ? 12 : 17;
      const X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - Rt);
      const Y = (v) => H - B - ((v - yMin) / (yMax - yMin)) * (H - Tp - B);

      let g = hatchDef('kk-h3');
      // Uygunsuz yarı aralık
      if (type === '≤') {
        const wBad = X(x1) - X(b);
        g += `<rect x="${X(b).toFixed(1)}" y="${Tp}" width="${wBad.toFixed(1)}" height="${H - Tp - B}" fill="url(#kk-h3)"/>`;
        g += `<rect x="${X(b).toFixed(1)}" y="${Tp}" width="${wBad.toFixed(1)}" height="${H - Tp - B}" fill="var(--bad)" opacity="0.06"/>`;
      } else {
        const wBad = X(b) - X(x0);
        g += `<rect x="${X(x0).toFixed(1)}" y="${Tp}" width="${wBad.toFixed(1)}" height="${H - Tp - B}" fill="url(#kk-h3)"/>`;
        g += `<rect x="${X(x0).toFixed(1)}" y="${Tp}" width="${wBad.toFixed(1)}" height="${H - Tp - B}" fill="var(--bad)" opacity="0.06"/>`;
      }

      // Eksenler
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      g += `<line x1="${L}" y1="${Tp}" x2="${L}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      [0, 2, 4, 6, 8].forEach((xv) => {
        g += `<line x1="${X(xv).toFixed(1)}" y1="${H - B}" x2="${X(xv).toFixed(1)}" y2="${H - B + 4}" stroke="var(--ink)"/>`;
        g += `<text x="${X(xv).toFixed(1)}" y="${H - B + 17}" text-anchor="middle" style="font-family:var(--mono);font-size:11px">${xv}</text>`;
      });
      const yTicks = isMax ? [-5, 0, 5, 10] : [0, 5, 10, 15];
      yTicks.forEach((yv) => {
        g += `<text x="${L - 6}" y="${(Y(yv) + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${dec(yv, 0)}</text>`;
      });

      // Fonksiyon eğrisi
      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = x0 + ((x1 - x0) * i) / 80;
        pts.push(`${X(xv).toFixed(1)},${Y(f(xv)).toFixed(1)}`);
      }
      g += `<polyline points="${pts.join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2.4"/>`;

      // b duvarı
      g += `<line x1="${X(b).toFixed(1)}" y1="${Tp}" x2="${X(b).toFixed(1)}" y2="${H - B}" stroke="var(--c-acc)" stroke-width="2" stroke-dasharray="5 3"/>`;
      g += `<circle cx="${X(D.xStar).toFixed(1)}" cy="${Y(D.zStar).toFixed(1)}" r="5.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.7"/>`;

      const labels = [
        { x: X(b), y: Tp + 12, text: `b = ${dec(b, 1)}`, w: 54, pref: [0, 0], style: 'font-size:11px;font-weight:700;fill:var(--c-acc)' },
        { x: X(D.xStar), y: Y(D.zStar), text: `x* = ${dec(D.xStar, 1)}`, w: 60, pref: [0, -16], style: 'font-size:11.5px;font-weight:700;fill:var(--good)' },
      ];
      g += placeLabels(labels, L + 6, W - Rt - 6, Tp + 6, H - B - 8);
      svg.innerHTML = g;

      const expTxt = D.req > 0 ? 'b artınca z* artar ⇒ λ ≥ 0' : 'b artınca z* azalır ⇒ λ ≤ 0';
      $(el, '#k3').innerHTML = `
        <div><div class="k">Optimum x*</div><div class="v hi">${dec(D.xStar, 1)}</div></div>
        <div><div class="k">z* = f(x*)</div><div class="v">${dec(D.zStar, 2)}</div></div>
        <div><div class="k">λ = ∂z*/∂b</div><div class="v ac">${dec(D.lam, 2)}</div></div>
        <div><div class="k">Kural</div><div class="v">${signSym(D.req)}</div></div>`;
      $(el, '#n3').innerHTML = D.binding
        ? `Kısıt aktif: <b>${expTxt}</b>. Şu anda λ = ${dec(D.lam, 2)} (${signSym(D.req)} ✓).`
        : `Serbest optimum x = 4 zaten uygun bölgede; kısıt inaktif olduğu için λ = 0 (yine ${signSym(D.req)} ✓). Bağlayıcı yapmak için b değerini ${type === '≤' ? '4\'ün altına' : '4\'ün üstüne'} çek.`;
    }

    const updDone = () => {
      if (tblOk && mcqOk) {
        $(el, '#done3').innerHTML = `<div class="w-callout"><b>İşaret tablosu tamam.</b> Kısa hatırlatma: <b>max + ≤</b> ve <b>min + ≥</b> için <b>λ ≥ 0</b>; <b>min + ≤</b> ve <b>max + ≥</b> için <b>λ ≤ 0</b>; eşitlikte <b>urs</b>.</div>`;
      }
    };

    $(el, '#seg3s').querySelectorAll('button').forEach((btn) => (btn.onclick = () => {
      sense = btn.dataset.s;
      $(el, '#seg3s').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.s === sense));
      draw();
    }));
    $(el, '#seg3t').querySelectorAll('button').forEach((btn) => (btn.onclick = () => {
      type = btn.dataset.t;
      b = type === '≤' ? 2.5 : 5.5;
      $(el, '#seg3t').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.t === type));
      draw();
    }));
    $(el, '#rb3').addEventListener('input', (e) => { b = Number(e.target.value); draw(); });

    el.querySelectorAll('.kk-sbtn').forEach((btn) => (btn.onclick = () => {
      const cid = btn.dataset.cid;
      picks[cid] = Number(btn.dataset.v);
      el.querySelectorAll(`.kk-sbtn[data-cid="${cid}"]`).forEach((x) => {
        x.classList.remove('sel', 'right', 'wrong');
        if (x === btn) x.classList.add('sel');
      });
    }));

    $(el, '#b3chk').onclick = () => {
      let empty = 0, badCell = null;
      CELLS.forEach((c) => {
        const chosen = picks[c.id];
        el.querySelectorAll(`.kk-sbtn[data-cid="${c.id}"]`).forEach((x) => x.classList.remove('right', 'wrong'));
        if (chosen === undefined) { empty++; return; }
        const btn = el.querySelector(`.kk-sbtn[data-cid="${c.id}"][data-v="${chosen}"]`);
        if (chosen === c.ans) btn.classList.add('right');
        else { btn.classList.add('wrong'); if (!badCell) badCell = c; }
      });
      const fb = $(el, '#fb3t');
      if (!empty && !badCell) {
        fb.className = 'w-fb ok';
        fb.innerHTML = '✓ Altı hücrenin hepsi doğru!';
        tblOk = true;
        updDone();
      } else if (badCell) {
        fb.className = 'w-fb bad';
        fb.innerHTML = '✗ ' + badCell.hint;
      } else {
        fb.className = 'w-fb bad';
        fb.innerHTML = `${empty} hücre henüz seçilmedi.`;
      }
    };

    $(el, '#b3show').onclick = () => {
      CELLS.forEach((c) => {
        picks[c.id] = c.ans;
        el.querySelectorAll(`.kk-sbtn[data-cid="${c.id}"]`).forEach((x) => {
          x.classList.remove('sel', 'wrong', 'right');
          if (Number(x.dataset.v) === c.ans) x.classList.add('right');
        });
      });
      const fb = $(el, '#fb3t');
      fb.className = 'w-fb ok';
      fb.innerHTML = '→ İşaret tablosu dolduruldu.';
      tblOk = true;
      updDone();
    };

    mountMcq($(el, '#m3'), sc.s3q, null, () => { mcqOk = true; updDone(); });
    onResize(el, draw);
    draw();
  }

  /* ---------------- 4 · KKT'nin 4 parçası + Ex 4.24 denklemleri */
  function s4(el, sc) {
    const M = sc.main;
    const done = [false, false, false];

    el.innerHTML = `${kick(M.notes ? 'Ders notu · Örnek 4.24' : 'KKT bileşenleri · Yeni sayılar')}<h2>KKT'nin dört koşulunu kur</h2>
    <p>Tam türevlenebilir bir NLP'de bir (x, λ) çiftine <b>KKT point</b> denmesi için dört koşulun hepsi birlikte sağlanmalıdır: <b>(1) Gradient equation</b>, <b>(2) Complementary slackness</b>, <b>(3) Sign restrictions</b>, <b>(4) Primal constraints</b>.</p>
    <div class="w-quote">
      <b>${M.notes ? 'Örnek 4.24 (Monopolist):' : 'Üretim modeli:'}</b> Bir tekel en çok <b>${M.B} oz</b> kimyasalı $${M.c3}/oz fiyatla alabilir. Kimyasal $${M.m1}/oz ile ürün 1'e (satış fiyatı $${M.storyPrice1}), $${M.m2}/oz ile ürün 2'ye (satış fiyatı $${M.storyPrice2}) işlenir. x<sub>1</sub>, x<sub>2</sub> = ürün 1, 2 (oz); x<sub>3</sub> = işlenen kimyasal (oz).
      <div style="font-family:var(--mono);font-size:13.5px;margin-top:6px">
        <b>max</b> z = ${M.objRaw}<br>
        &nbsp;&nbsp;&nbsp;&nbsp;= ${M.objSimp}<br>
        s.t. x<sub>1</sub> + x<sub>2</sub> − x<sub>3</sub> ≤ 0 &nbsp;&nbsp;(kısıt 1)<br>
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;x<sub>3</sub> ≤ ${M.B} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(kısıt 2)
      </div>
    </div>
    <div class="kk-4box" id="box4">
      <div class="kk-4item" id="b4-0"><div class="kk-4t">1 · Gradient equation</div><div class="w-note">Aşağıda ① seçilince dolar.</div></div>
      <div class="kk-4item" id="b4-1"><div class="kk-4t">2 · Complementary slackness</div><div class="w-note">Aşağıda ② seçilince dolar.</div></div>
      <div class="kk-4item" id="b4-2"><div class="kk-4t">3 · Sign restrictions</div><div class="w-note">Aşağıda ③ seçilince dolar.</div></div>
      <div class="kk-4item ok"><div class="kk-4t">4 · Primal constraints ✓</div><div style="font-family:var(--mono);font-size:13px">x<sub>1</sub> + x<sub>2</sub> − x<sub>3</sub> ≤ 0<br>x<sub>3</sub> ≤ ${M.B}</div></div>
    </div>
    <div id="m4-0"></div>
    <div id="m4-1"></div>
    <div id="m4-2"></div>
    <div id="done4"></div>`;

    const fillHtml = [
      `<div style="font-family:var(--mono);font-size:12.5px">${M.r1} − ${2 * M.a1}x<sub>1</sub> − λ<sub>1</sub> = 0<br>${M.r2} − ${2 * M.a2}x<sub>2</sub> − λ<sub>1</sub> = 0<br>−${M.c3} + λ<sub>1</sub> − λ<sub>2</sub> = 0</div>`,
      `<div style="font-family:var(--mono);font-size:12.5px">λ<sub>1</sub>(−x<sub>1</sub> − x<sub>2</sub> + x<sub>3</sub>) = 0<br>λ<sub>2</sub>(${M.B} − x<sub>3</sub>) = 0</div>`,
      `<div style="font-family:var(--mono);font-size:13px">λ<sub>1</sub> ≥ 0, &nbsp; λ<sub>2</sub> ≥ 0</div>`,
    ];

    sc.s4qs.forEach((q, i) => mountMcq($(el, `#m4-${i}`), q, null, () => {
      done[i] = true;
      const card = $(el, `#b4-${i}`);
      card.classList.add('ok');
      card.innerHTML = `<div class="kk-4t">${i + 1} · ${['Gradient equation', 'Complementary slackness', 'Sign restrictions'][i]} ✓</div>${fillHtml[i]}`;
      if (done.every(Boolean)) {
        $(el, '#done4').innerHTML = `<div class="w-callout"><b>Dört KKT koşulu hazır.</b> Şimdi iki eşitsizlik kısıtından doğan 2<sup>2</sup> = 4 case'i inceleyip KKT noktasını bulacağız.</div>`;
      }
    }));
  }

  /* ---------------- 5 · Case analizi (4 case + KKT noktasını hesapla) */
  function s5(el, sc) {
    const M = sc.main;
    const win = M.cases[M.winIdx];
    const st = { casesOk: [false, false, false, false], numsOk: 0 };
    const specs = step5NumSpecs(M);

    el.innerHTML = `${kick(M.notes ? 'Ders notu · Örnek 4.24' : 'Case analizi · Yeni sayılar')}<h2>4 case'i ele, KKT noktasını hesapla</h2>
    <div class="w-quote" style="font-family:var(--mono);font-size:13.5px">
      Gradient: ${M.r1} − ${2 * M.a1}x<sub>1</sub> − λ<sub>1</sub> = 0 &nbsp;|&nbsp; ${M.r2} − ${2 * M.a2}x<sub>2</sub> − λ<sub>1</sub> = 0 &nbsp;|&nbsp; −${M.c3} + λ<sub>1</sub> − λ<sub>2</sub> = 0<br>
      CS: λ<sub>1</sub>(−x<sub>1</sub> − x<sub>2</sub> + x<sub>3</sub>) = 0, &nbsp; λ<sub>2</sub>(${M.B} − x<sub>3</sub>) = 0 &nbsp;|&nbsp; Sign: λ<sub>1</sub> ≥ 0, λ<sub>2</sub> ≥ 0 &nbsp;|&nbsp; Primal: x<sub>1</sub> + x<sub>2</sub> − x<sub>3</sub> ≤ 0, x<sub>3</sub> ≤ ${M.B}
    </div>
    <p><b>Bölüm A:</b> 2 eşitsizlik kısıtı ⇒ 4 complementary slackness case'i. Her case için neden elendiğini ya da kabul edildiğini seç:</p>
    <div class="w-tblwrap" style="margin:8px 0">
      <table class="w-tbl" id="tbl5">
        <thead><tr><th>Case</th><th>Varsayım</th><th>Aktif kısıtlar</th><th>Durum</th></tr></thead>
        <tbody>
          <tr id="r5-0"><td><b>1</b></td><td class="num">λ<sub>1</sub> = 0, λ<sub>2</sub> = 0</td><td>Yok</td><td id="st5-0">?</td></tr>
          <tr id="r5-1"><td><b>2</b></td><td class="num">λ<sub>1</sub> = 0, λ<sub>2</sub> &gt; 0</td><td class="num">x<sub>3</sub> = ${M.B}</td><td id="st5-1">?</td></tr>
          <tr id="r5-2"><td><b>3</b></td><td class="num">λ<sub>1</sub> &gt; 0, λ<sub>2</sub> = 0</td><td class="num">x<sub>1</sub> + x<sub>2</sub> = x<sub>3</sub></td><td id="st5-2">?</td></tr>
          <tr id="r5-3"><td><b>4</b></td><td class="num">λ<sub>1</sub> &gt; 0, λ<sub>2</sub> &gt; 0</td><td class="num">x<sub>1</sub> + x<sub>2</sub> = x<sub>3</sub> = ${M.B}</td><td id="st5-3">?</td></tr>
        </tbody>
      </table>
    </div>
    ${[0, 1, 2, 3].map((i) => `<div id="m5-${i}"></div>`).join('')}
    <p class="w-note" id="w5b"><b>Bölüm B</b> (KKT noktasının sayısal hesabı), 4 case doğru sınıflandırılınca açılır.</p>
    <div id="p5b" hidden>
      <div class="w-box">
        <p style="margin-top:0"><b>Bölüm B · Case ${M.winIdx + 1} çözümünü kendin hesapla:</b></p>
        ${qslots(specs.length)}
      </div>
    </div>
    <div id="done5"></div>`;

    const statusTags = [
      'Gradient çelişkisi ✗',
      'Sign ihlali (λ₂ < 0) ✗',
      M.winIdx === 2 ? 'KKT noktası ✓' : 'Primal ihlali ✗',
      M.winIdx === 3 ? 'KKT noktası ✓' : 'Sign ihlali (λ₂ < 0) ✗',
    ];

    const upd = () => {
      const allCases = st.casesOk.every(Boolean);
      $(el, '#p5b').hidden = !allCases;
      $(el, '#w5b').hidden = allCases;
      if (allCases && st.numsOk === specs.length) {
        const zP = M.notes ? 3 : 2;
        $(el, '#done5').innerHTML = `<div class="w-callout"><b>KKT noktası tamamlandı.</b> Case ${M.winIdx + 1}: <b>x* = (${dec(win.x[0], 2)}, ${dec(win.x[1], 2)}, ${dec(win.x[2], 2)})</b>, λ = (${dec(win.lam[0], 2)}, ${dec(win.lam[1], 2)}), <b>z* = ${dec(M.z, zP)}</b>. Bir sonraki adımda bu noktanın neden <i>global</i> maksimum olduğunu doğruluyoruz.</div>`;
      }
    };

    sc.s5qs.forEach((q, i) => mountMcq($(el, `#m5-${i}`), q, null, () => {
      st.casesOk[i] = true;
      $(el, `#st5-${i}`).textContent = statusTags[i];
      $(el, `#r5-${i}`).className = i === M.winIdx ? 'hl' : '';
      upd();
    }));

    const p5b = $(el, '#p5b');
    specs.forEach((sp, i) => mountQ($(p5b, `#wq${i + 1}`), sp, () => {
      st.numsOk++;
      upd();
    }));
    upd();
  }

  /* ---------------- 6 · Yeterlilik (Convex program) ve Gereklilik (LICQ) */
  function s6(el, sc) {
    const M = sc.main;
    const st = { tbl: false, q1: false, q2: false };

    el.innerHTML = `${kick('Teori · Yeterlilik ve gereklilik')}<h2>KKT noktası ne zaman global optimumdur?</h2>
    <div class="w-grid2">
      <div class="w-box" style="margin:6px 0">
        <b>Yeterlilik (Sufficiency)</b>
        <p style="margin:6px 0">Problem bir <b>convex program</b> ise, her KKT noktası <b>global optimum</b>dur:</p>
        <ul style="padding-left:18px;margin:4px 0;font-size:13.5px">
          <li>Amaç f: <b>min</b> için convex, <b>max</b> için concave</li>
          <li>Her <b>≥</b> kısıtının g<sub>i</sub>'si <b>concave</b></li>
          <li>Her <b>≤</b> kısıtının g<sub>i</sub>'si <b>convex</b></li>
          <li>Her <b>=</b> kısıtının g<sub>i</sub>'si <b>doğrusal (linear)</b></li>
        </ul>
        <p class="w-note" style="margin-bottom:0">Notlardaki baskı hatası (s. 78): son madde "≥ constraint is linear" basılmıştır; doğrusu <b>"= constraint is linear"</b>.</p>
      </div>
      <div class="w-box" style="margin:6px 0">
        <b>Gereklilik (Necessity) ve LICQ</b>
        <p style="margin:6px 0">Bir local optimumun <b>mutlaka KKT noktası</b> olması için şunlardan biri yeter:</p>
        <ul style="padding-left:18px;margin:4px 0;font-size:13.5px">
          <li>Tüm kısıtlar <b>doğrusal</b>, <i>veya</i></li>
          <li>O noktada aktif kısıtların gradyanları <b>lineer bağımsız (LICQ)</b>: Σ λ<sub>i</sub>v<sub>i</sub> = 0 ⇒ tüm λ<sub>i</sub> = 0.</li>
        </ul>
        <p class="w-note" style="margin-bottom:0">Kısıtlar doğrusalsa LICQ kontrolüne gerek kalmadan KKT koşulları her zaman gereklidir.</p>
      </div>
    </div>

    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:6px">
        <b>${M.notes ? 'Örnek 4.24' : 'Ana problem'} için Hessian ve principal minor kontrolü</b>
        <span class="w-note">f = ${M.objSimp}</span>
      </div>
      <p class="w-note" style="margin-top:0">H köşegen matris: çapraz türevlerin hepsi 0. Aşağıdaki 5 hücreyi doldur:</p>
      <div id="t6"></div>
    </div>
    <div id="m6-0"></div>
    <div id="m6-1"></div>
    <div id="done6"></div>`;

    const upd = () => {
      if (st.tbl && st.q1 && st.q2) {
        $(el, '#done6').innerHTML = `<div class="w-callout"><b>Doğrulandı.</b> H = diag(−${2 * M.a1}, −${2 * M.a2}, 0) negative semidefinite ⇒ f concave; iki kısıt da doğrusal (convex). Problem bir <b>convex program</b> olduğu için Case ${M.winIdx + 1} KKT noktası kesinlikle <b>global maximum</b>dur.</div>`;
      }
    };

    mountTable($(el, '#t6'), step6HessTable(M), () => { st.tbl = true; upd(); });
    mountMcq($(el, '#m6-0'), sc.s6qs[0], null, () => { st.q1 = true; upd(); });
    mountMcq($(el, '#m6-1'), sc.s6qs[1], null, () => { st.q2 = true; upd(); });
  }

  /* ---------------- 7 · Çarpan yorumu (λ1, λ2 ve b2 kapasite duyarlılığı) */
  function s7(el, sc) {
    const M = sc.main;
    const win = M.cases[M.winIdx];
    const kink = M.x3C3;
    const bLo = Math.max(4, Math.floor(Math.min(kink, M.B) - 6));
    const bHi = Math.ceil(Math.max(kink, M.B) + 6);
    let bCur = M.B;
    const { qNum, qMcq } = step7SpecsAndMcq(OR.rng(sc.seed || 1), M);
    const st = { num: false, mcq: false };

    el.innerHTML = `${kick('Yorum · Gölge fiyatlar')}<h2>λ<sub>1</sub> = ${dec(win.lam[0], 2)} ve λ<sub>2</sub> = ${dec(win.lam[1], 2)} ne söyler?</h2>
    <p>KKT çarpanı da Lagrange'daki gibi <b>λ<sub>i</sub>* = ∂z*/∂b<sub>i</sub></b> (küçük değişimlerde Δz* ≈ λ<sub>i</sub>*·Δb<sub>i</sub>) anlamını taşır. Aşağıda kimyasal kapasite sınırı <b>b<sub>2</sub></b> değerini kaydır: eşiğin (x<sub>3</sub> = ${dec(kink, 2)}) üstünde eğri düzleşir ve <b>λ<sub>2</sub> = 0</b> olur; altına inince kısıt bağlayıcı olur ve <b>λ<sub>2</sub> &gt; 0</b> çıkar.</p>
    <div class="w-box">
      <div class="kk-svgbox"><svg class="w-chart" id="c7" role="img" aria-label="Kapasite sınırı b2 değiştikçe optimal kâr z* eğrisi"></svg></div>
      <div class="w-row" style="margin-top:8px">
        <label style="flex:1;min-width:190px;font-size:13.5px">Kimyasal kapasitesi <b>b<sub>2</sub> = <span id="vb7">${dec(bCur, 2)}</span></b> oz
          <input type="range" id="rb7" min="${bLo}" max="${bHi}" step="0.25" value="${bCur}" aria-label="kimyasal kapasite sınırı b2">
        </label>
        <button class="btn ghost sm" id="b7tight" type="button">Kısıtlı (${dec(Math.max(bLo, Math.floor(kink - 3)), 0)})</button>
        <button class="btn ghost sm" id="b7kink" type="button">Eşik (${dec(kink, 2)})</button>
        <button class="btn ghost sm" id="b7orig" type="button">Model (${M.B})</button>
      </div>
      <div class="w-kpi" id="k7"></div>
      <p class="w-note" id="n7" style="margin-bottom:0"></p>
    </div>
    <div id="wq7"></div>
    <div id="m7"></div>
    <div id="done7"></div>`;

    const svg = $(el, '#c7');

    function draw() {
      const S = mainSensitivity(M, bCur);
      $(el, '#vb7').textContent = dec(bCur, 2);
      $(el, '#rb7').value = String(bCur);

      const H = 225, L = 48, Rt = 18, Tp = 24, B = 36;
      const W = fitW(svg, H, 640, 330);
      const zLo = mainSensitivity(M, bLo).z;
      const zHi = mainSensitivity(M, bHi).z;
      const span = Math.max(8, zHi - zLo);
      const yMin = zLo - span * 0.14;
      const yMax = zHi + span * 0.16;
      const X = (v) => L + ((v - bLo) / (bHi - bLo)) * (W - L - Rt);
      const Y = (v) => H - B - ((v - yMin) / (yMax - yMin)) * (H - Tp - B);

      let g = `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      g += `<line x1="${L}" y1="${Tp}" x2="${L}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;

      // x ekseni işaretleri
      const stepX = bHi - bLo > 16 ? 4 : 2;
      for (let v = Math.ceil(bLo / stepX) * stepX; v <= bHi + 1e-9; v += stepX) {
        g += `<line x1="${X(v).toFixed(1)}" y1="${H - B}" x2="${X(v).toFixed(1)}" y2="${H - B + 4}" stroke="var(--ink)"/>`;
        g += `<text x="${X(v).toFixed(1)}" y="${H - B + 17}" text-anchor="middle" style="font-family:var(--mono);font-size:11px">${dec(v, 0)}</text>`;
      }
      g += `<text x="${W - Rt}" y="${H - 4}" text-anchor="end" style="font-size:11.5px;font-weight:700">b₂ (oz)</text>`;

      // y ekseni işaretleri
      [yMin + (yMax - yMin) * 0.12, (yMin + yMax) / 2, yMax - (yMax - yMin) * 0.12].forEach((yv) => {
        g += `<text x="${L - 6}" y="${(Y(yv) + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${dec(yv, 0)}</text>`;
      });
      g += `<text x="6" y="14" style="font-size:11.5px;font-weight:700">z*(b₂)</text>`;

      // Eşik çizgisi (kink)
      g += `<line x1="${X(kink).toFixed(1)}" y1="${Tp}" x2="${X(kink).toFixed(1)}" y2="${H - B}" stroke="var(--muted)" stroke-width="1.3" stroke-dasharray="4 3"/>`;

      // z*(b2) eğrisi
      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const bv = bLo + ((bHi - bLo) * i) / 80;
        pts.push(`${X(bv).toFixed(1)},${Y(mainSensitivity(M, bv).z).toFixed(1)}`);
      }
      g += `<polyline points="${pts.join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2.5"/>`;

      // Teğet çizgisi (eğim = λ2)
      const dt = (bHi - bLo) * 0.14;
      const ba = clamp(bCur - dt, bLo, bHi), bb = clamp(bCur + dt, bLo, bHi);
      const za = clamp(S.z + S.lam2 * (ba - bCur), yMin, yMax);
      const zb = clamp(S.z + S.lam2 * (bb - bCur), yMin, yMax);
      g += `<line x1="${X(ba).toFixed(1)}" y1="${Y(za).toFixed(1)}" x2="${X(bb).toFixed(1)}" y2="${Y(zb).toFixed(1)}" stroke="var(--c-acc)" stroke-width="1.9" stroke-dasharray="5 3"/>`;

      // Güncel nokta
      g += `<circle cx="${X(bCur).toFixed(1)}" cy="${Y(S.z).toFixed(1)}" r="5.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.7"/>`;

      const labels = [
        { x: X(kink), y: H - B - 14, text: `eşik ${dec(kink, 2)}`, w: 72, pref: [0, 0], style: 'font-size:11px;font-weight:700;fill:var(--muted)' },
        { x: X(bCur), y: Y(S.z), text: `eğim λ₂=${dec(S.lam2, 2)}`, w: 84, pref: [0, -16], style: 'font-size:11px;font-weight:700;fill:var(--good)' },
      ];
      g += placeLabels(labels, L + 6, W - Rt - 6, Tp + 6, H - B - 8);
      svg.innerHTML = g;

      $(el, '#k7').innerHTML = `
        <div><div class="k">Aktif case</div><div class="v">Case ${S.activeCase}</div></div>
        <div><div class="k">Kullanılan x<sub>3</sub>*</div><div class="v">${dec(S.x3, 2)} oz</div></div>
        <div><div class="k">λ<sub>1</sub></div><div class="v">${dec(S.lam1, 2)}</div></div>
        <div><div class="k">λ<sub>2</sub> = ∂z*/∂b<sub>2</sub></div><div class="v ${S.binding2 ? 'ac' : 'hi'}">${dec(S.lam2, 2)}</div></div>
        <div><div class="k">Optimal kâr z*</div><div class="v hi">${dec(S.z, 2)}</div></div>`;
      $(el, '#n7').innerHTML = S.binding2
        ? `<b>2. kısıt bağlayıcı (Case 4):</b> tüm ${dec(bCur, 2)} oz kimyasal kullanılıyor. Kapasiteyi 1 oz artırmak kârı yaklaşık <b>$${dec(S.lam2, 2)}</b> artırır.`
        : `<b>2. kısıt inaktif (Case 3):</b> yalnız ${dec(S.x3, 2)} oz kimyasal kullanılıyor (${dec(bCur - S.x3, 2)} oz kullanılmadan kalıyor). Ek kapasite kârı değiştirmez ⇒ <b>λ<sub>2</sub> = 0</b>.`;
    }

    const updDone = () => {
      if (st.num && st.mcq) {
        $(el, '#done7').innerHTML = `<div class="w-callout"><b>Yorum tamam.</b> KKT çarpanı hem hangi kısıtın bağlayıcı olduğunu hem de sağ tarafın marjinal değerini tek sayıda verir.</div>`;
      }
    };

    $(el, '#rb7').addEventListener('input', (e) => { bCur = Number(e.target.value); draw(); });
    $(el, '#b7tight').onclick = () => { bCur = Math.max(bLo, Math.floor(kink - 3)); draw(); };
    $(el, '#b7kink').onclick = () => { bCur = r2(kink); draw(); };
    $(el, '#b7orig').onclick = () => { bCur = M.B; draw(); };
    mountQ($(el, '#wq7'), qNum, () => { st.num = true; updDone(); });
    mountMcq($(el, '#m7'), sc.s7q, null, () => { st.mcq = true; updDone(); });
    onResize(el, draw);
    draw();
  }

  /* ---------------- 8 · Sıra sende: 2 değişkenli yeni KKT problemi (kktCases) */
  function s8(el, sc) {
    const T = sc.turn;
    const win = T.cases[T.winIdx];
    const specs = step8NumSpecs(T);
    const st = { signOk: false, caseOk: false, numsOk: 0 };

    el.innerHTML = `${kick(T.notInNotes ? 'Sıra sende · Yeni problem (notlarda yok)' : 'Sıra sende · Rastgele problem')}<h2>İki kısıtlı KKT problemini çöz</h2>
    <div class="w-quote">
      <b>${T.sense}</b> z = ${T.fTxt}<br>
      s.t. ${T.gTxt[0]} ${T.types[0]} ${dec(T.b[0], 2)} &nbsp;&nbsp;(kısıt 1)<br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${T.gTxt[1]} ${T.types[1]} ${dec(T.b[1], 2)} &nbsp;&nbsp;(kısıt 2)
      <div class="w-note" style="margin-top:4px">Gradient denklemleri: <code>${T.gradTxt[0]}</code> &nbsp;ve&nbsp; <code>${T.gradTxt[1]}</code>. Tüm cevaplar en fazla 2 ondalıklıdır.</div>
    </div>
    <div class="w-box">
      <div class="kk-svgbox"><svg class="w-chart" id="c8" role="img" aria-label="Sıra sende probleminin uygun bölgesi ve eş-değer eğrileri"></svg></div>
      <div class="w-note" id="cn8" style="margin-top:6px">Uygun bölge açık, uygunsuz bölge taralı çizildi. Case'i bulunca KKT noktası grafikte işaretlenir.</div>
    </div>
    <div id="m8sign"></div>
    <div id="m8case"></div>
    <p class="w-note" id="w8num">Sayısal çözüm kutuları, ① işaret kısıtları ve ② doğru case seçilince açılır.</p>
    <div id="p8num" hidden>
      <div class="w-box">
        <p style="margin-top:0"><b>Case ${T.winIdx + 1} çözümünü hesapla:</b></p>
        ${qslots(specs.length)}
      </div>
    </div>
    <div id="done8"></div>`;

    const svg = $(el, '#c8');
    const xsAll = [T.xs[0], win.x[0]];
    const ysAll = [T.xs[1], win.x[1]];
    const x0 = Math.floor(Math.min(...xsAll, 0) - 1.5);
    const x1 = Math.ceil(Math.max(...xsAll, 5) + 1.5);
    const y0 = Math.floor(Math.min(...ysAll, 0) - 1.5);
    const y1 = Math.ceil(Math.max(...ysAll, 4) + 1.5);
    const xt = x1 - x0 > 8 ? 2 : 1;
    const yt = y1 - y0 > 8 ? 2 : 1;
    const fEval = (x, y) => evalQuad(T.H, T.c, 0, [x, y]);

    function draw() {
      const pl = plane(svg, { x: [x0, x1], y: [y0, y1], xt, yt, xl: 'x₁', yl: 'x₂', W: 450, narrow: 330 });
      const box = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
      let feas = box;
      const infeasPolys = [];
      for (let i = 0; i < 2; i++) {
        const mul = T.types[i] === '≤' ? 1 : -1;
        feas = clipHalf(feas, mul * T.A[i][0], mul * T.A[i][1], mul * T.b[i]);
        infeasPolys.push(clipHalf(box, -mul * T.A[i][0], -mul * T.A[i][1], -mul * T.b[i]));
      }

      let g = hatchDef('kk-h8');
      infeasPolys.forEach((p) => {
        if (p.length > 2) {
          g += pl.poly(p, 'fill="url(#kk-h8)"');
          g += pl.poly(p, 'fill="var(--bad)" fill-opacity="0.05"');
        }
      });
      if (feas.length > 2) g += pl.poly(feas, 'fill="var(--acc)" fill-opacity="0.10"');
      g += pl.axes();

      // Eş-değer eğrileri
      const fUnc = fEval(T.xs[0], T.xs[1]);
      const span = Math.max(4, Math.abs(T.z - fUnc));
      const dir = T.sense === 'max' ? -1 : 1;
      [0.25, 0.7, 1.4, 2.5, 4].forEach((k) => {
        g += pl.segs(contour(fEval, fUnc + dir * k * span * 0.65, x0, x1, y0, y1, 48), 'stroke="var(--muted)" stroke-width="1.1" opacity="0.45"');
      });

      // Kısıt doğruları
      g += pl.line(T.A[0][0], T.A[0][1], T.b[0], 'stroke="var(--c-acc)" stroke-width="2"');
      g += pl.line(T.A[1][0], T.A[1][1], T.b[1], 'stroke="var(--c-var)" stroke-width="2" stroke-dasharray="5 3"');

      const labels = [];
      const ux = pl.X(T.xs[0]), uy = pl.Y(T.xs[1]);
      g += `<circle cx="${ux.toFixed(1)}" cy="${uy.toFixed(1)}" r="4.5" fill="var(--muted)" stroke="var(--card)" stroke-width="1.5"/>`;
      labels.push({ x: ux, y: uy, text: 'serbest', w: 54, pref: [0, -14], style: 'font-size:11px;font-weight:700;fill:var(--muted)' });

      if (st.caseOk) {
        const kx = pl.X(win.x[0]), ky = pl.Y(win.x[1]);
        g += pl.segs(contour(fEval, T.z, x0, x1, y0, y1, 52), 'stroke="var(--good)" stroke-width="1.8" opacity="0.85"');
        g += `<circle cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="6" fill="var(--good)" stroke="var(--card)" stroke-width="1.8"/>`;
        labels.push({ x: kx, y: ky, text: 'x*', w: 26, pref: [16, 16], style: 'font-size:12px;font-weight:700;fill:var(--good)' });
      }
      g += placeLabels(labels, 40, pl.W - 20, 20, pl.H - 36);
      svg.innerHTML = g;
    }

    const upd = () => {
      const unlock = st.signOk && st.caseOk;
      $(el, '#p8num').hidden = !unlock;
      $(el, '#w8num').hidden = unlock;
      if (st.caseOk) $(el, '#cn8').textContent = `Case ${T.winIdx + 1} seçildi; KKT noktası grafikte yeşil ile işaretlendi.`;
      draw();
      if (unlock && st.numsOk === specs.length) {
        $(el, '#done8').innerHTML = `<div class="w-callout"><b>Tamamlandı.</b> x* = <b>(${dec(win.x[0], 2)}, ${dec(win.x[1], 2)})</b>, λ* = (${dec(win.lam[0], 2)}, ${dec(win.lam[1], 2)}), <b>z* = ${dec(T.z, 2)}</b>. Problem convex program (${T.sense === 'max' ? 'concave f' : 'convex f'} + doğrusal kısıtlar) olduğundan bu nokta global optimumdur.</div>`;
      }
    };

    mountMcq($(el, '#m8sign'), sc.s8SignQ, null, () => { st.signOk = true; upd(); });
    mountMcq($(el, '#m8case'), sc.s8CaseQ, null, () => { st.caseOk = true; upd(); });
    const wrap = $(el, '#p8num');
    specs.forEach((sp, i) => mountQ($(wrap, `#wq${i + 1}`), sp, () => { st.numsOk++; upd(); }));
    onResize(el, draw);
    upd();
  }

  /* ---------------- 9 · Özet ve tuzak testi */
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 6 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Modeli standartlaştır:</b> Amaç <i>max</i> mı <i>min</i> mi belirle; tüm kısıtları g<sub>i</sub>(x) (≤, ≥, =) b<sub>i</sub> biçiminde yaz.</li>
      <li><b>İşaret kısıtlarını yaz:</b> <b>Max</b>: ≤ ⇒ λ ≥ 0, ≥ ⇒ λ ≤ 0; <b>Min</b>: ≤ ⇒ λ ≤ 0, ≥ ⇒ λ ≥ 0; <b>=</b> ⇒ urs.</li>
      <li><b>Gradient ve complementary slackness kur:</b> Σ<sub>i</sub> λ<sub>i</sub>∇g<sub>i</sub>(x) = ∇f(x) (yani ∂f/∂x<sub>j</sub> − Σ<sub>i</sub> λ<sub>i</sub>∂g<sub>i</sub>/∂x<sub>j</sub> = 0) ve eşitsizlikler için λ<sub>i</sub>[b<sub>i</sub> − g<sub>i</sub>(x)] = 0.</li>
      <li><b>2<sup>k</sup> case analizi yap:</b> Her eşitsizlik için ya λ<sub>i</sub> = 0 ya da g<sub>i</sub>(x) = b<sub>i</sub> al. Gradient çelişkisi, işaret ihlali veya primal ihlal veren case'leri gerekçesini yazarak ele.</li>
      <li><b>Global optimalliği doğrula:</b> Problem <b>convex program</b> ise (min: convex f / max: concave f; ≤ için g convex, ≥ için g concave, = için g linear) KKT noktası <b>global optimum</b>dur. (Doğrusal kısıt veya LICQ ⇒ necessity.)</li>
      <li><b>Çarpanı yorumla:</b> λ<sub>i</sub>* = ∂z*/∂b<sub>i</sub> (küçük Δb<sub>i</sub> için Δz* ≈ λ<sub>i</sub>*Δb<sub>i</sub>); inaktif kısıtta λ<sub>i</sub>* = 0.</li>
    </ol></div>
    <div id="quiz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/kkt">🧮 KKT alıştırması</a>
      <a class="btn ghost" href="#/t/4.7.2/kavram">✅ 4.7.2 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 77–79 (Winston 11.9).</p>`;

    mountQuiz($(el, '#quiz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    injectStyle('kk-walk-style', CSS);
    mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '4.7.2',
    title: 'Adım adım: KKT Optimality Conditions',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      signReq, evalQuad, fmtLin, fmtQuad, fmtGradEq,
      step1Solve, step1Mcq, CS_ROWS,
      step3Demo, step3SignMcq,
      mainNotes424, genMainWalk, mainSensitivity,
      step4Mcqs, step5CaseMcqs, step5NumSpecs,
      step6HessTable, step6Mcqs, step7SpecsAndMcq,
      turnSeed0, genTurnWalk, step8Mcqs, step8NumSpecs,
      genQuiz,
    },
  });
})();
