/* Adım adım interaktif anlatım — 6.5 Resource Allocation (ders notu s. 94–99, Winston 18.4).
   OR.registerWalk({ topic: '6.5', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Example 6.5, Finco: D = 6, r1 = 7d+2, r2 = 3d+7, r3 = 4d+5, r(0) = 0)
            ve adım 8 için D = 4 ayrı bir örnek (notlarda yok);
   başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar.
   Çözücü ve üreteç yeniden yazılmaz: OR.drills['dp-resource'].{solve, gen, FINCO} çağrı anında kullanılır.
   Saf kısım Node'da test edilir: tests/walk-dp-resource.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    dec, clamp, trap, mcq, $, kick,
    mountQ, mountMcq, mountTable, mountQuiz, fitW, onResize, hatchDef,
  } = K;

  // ------------------------------------------------------------------ çözücü / üreteç köprüsü
  const drill = () => OR.drills['dp-resource'];
  const solve = (P) => drill().solve(P);

  // Örnek 6.5 (Finco)
  function fincoProblem() {
    const F = drill().FINCO;
    return {
      D: F.D,
      r: F.r.map((row) => row.slice()),
      affine: F.affine.map((p) => p.slice()),
      notes: true,
    };
  }

  // Adım 8 varsayılanı (seed 0, notlarda yok): D = 4, her state'te tek optimum, x2 sabit değil
  function turnSeed0() {
    const P = {
      D: 4,
      r: [
        [0, 9, 15, 21, 26],
        [0, 7, 14, 17, 20],
        [0, 8, 12, 16, 19],
      ],
      affine: null,
      notes: false,
      notInNotes: true,
    };
    return { P, sol: solve(P) };
  }

  // Ana senaryo (seed > 0): affine getirili, D ∈ {5, 6}, her state'te tek optimum, en az 2 yatırım aktif
  function genMain(rng) {
    const D = rng.pick([5, 6]);
    for (let tries = 0; tries < 4000; tries++) {
      const Q = drill().gen(rng, D);
      if (!Q.affine) continue;
      if (Q.r[0][2] === 2 * Q.r[0][1]) continue;
      const sol = solve(Q);
      if (!sol.unique) continue;
      if (sol.alloc.filter((a) => a > 0).length < 2) continue;
      if (sol.alloc[0] === 0 || sol.alloc[0] === D) continue;
      if (sol.z <= Math.max(Q.r[0][D], Q.r[1][D], Q.r[2][D])) continue;
      return { P: Object.assign({ notes: false }, Q), sol };
    }
    throw new Error('dp-resource main scenario generation failed');
  }

  // Sıra sende (seed > 0): D = 4, affine veya tablosal, her state'te tek optimum, en az 2 yatırım aktif
  function genTurn(rng) {
    for (let tries = 0; tries < 4000; tries++) {
      const Q = drill().gen(rng, 4);
      const sol = solve(Q);
      if (!sol.unique) continue;
      if (sol.alloc.filter((a) => a > 0).length < 2) continue;
      if (sol.z <= Math.max(Q.r[0][4], Q.r[1][4], Q.r[2][4])) continue;
      return { P: Object.assign({ notes: false, notInNotes: false }, Q), sol };
    }
    throw new Error('dp-resource turn scenario generation failed');
  }

  // ------------------------------------------------------------------ saf yardımcılar
  function evalAlloc(P, d1, d2, d3) {
    const D = P.D;
    const sum = d1 + d2 + d3;
    const valid = Number.isInteger(d1) && Number.isInteger(d2) && Number.isInteger(d3) && d1 >= 0 && d2 >= 0 && d3 >= 0 && sum === D;
    const r1 = d1 >= 0 && d1 <= D ? P.r[0][d1] : 0;
    const r2 = d2 >= 0 && d2 <= D ? P.r[1][d2] : 0;
    const r3 = d3 >= 0 && d3 <= D ? P.r[2][d3] : 0;
    return { d1, d2, d3, sum, valid, r1, r2, r3, total: r1 + r2 + r3 };
  }

  function propCheck(P, j, d) {
    const actual = P.r[j][d];
    const prop = d * P.r[j][1];
    return { j, d, actual, prop, diff: actual - prop, proportional: actual === prop };
  }

  const combCount = (D) => ((D + 2) * (D + 1)) / 2;

  function affineText(P) {
    if (!P.affine) return '';
    return P.affine
      .map(([a, b], j) => `r<sub>${j + 1}</sub>(d<sub>${j + 1}</sub>) = ${a}d<sub>${j + 1}</sub> + ${b}`)
      .join(', &nbsp; ') + ' &nbsp;(d<sub>j</sub> &gt; 0), &nbsp; r<sub>1</sub>(0) = r<sub>2</sub>(0) = r<sub>3</sub>(0) = 0';
  }

  function returnTableHtml(P, hiCols) {
    const D = P.D;
    const ds = Array.from({ length: D + 1 }, (_, i) => i);
    const hl = (j, d) => (hiCols && hiCols[j] === d ? ' class="num hl"' : ' class="num"');
    return `<div class="w-tblwrap"><table class="w-tbl">
      <thead><tr><th>d</th>${ds.map((d) => `<th>${d}</th>`).join('')}</tr></thead>
      <tbody>${[0, 1, 2].map((j) => `<tr><td><b>r<sub>${j + 1}</sub>(d)</b></td>${ds.map((d) => `<td${hl(j, d)}>${P.r[j][d]}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }

  // ------------------------------------------------------------------ adım 2, 3, 4, 5, 6, 7, 8, 9 saf soru/tablo üreteçleri
  function step2Mcq(P, rs) {
    const r11 = P.r[0][1], r12 = P.r[0][2], p12 = 2 * r11;
    return mcq(
      rs,
      `Bu problemde r<sub>1</sub>(1) = ${r11} ve r<sub>1</sub>(2) = ${r12} (2·r<sub>1</sub>(1) = ${p12} değil); yatırımlar da tam sayı olmalı. LP yerine neden <b>DP</b> kullanabiliyoruz?`,
      [
        `Orantılılık ve bölünebilirlik bozulsa da <b>toplanabilirlik (additivity)</b> geçerli ve karar kümesi sonlu`,
        `Çünkü tüm getiriler birbirine eşit ve doğrusal`,
        `Çünkü toplam bütçe kısıtı eşitlik yerine eşitsizlik`,
        `Çünkü DP her zaman LP ile aynı varsayımlara ihtiyaç duyar`,
      ],
      0,
      `LP için üç varsayım gerekir: (1) negatif olmayan herhangi reel miktar, (2) orantılılık (proportionality), (3) toplanabilirlik (additivity). İlk ikisi bozulsa bile additivity geçerliyse ve miktarlar sonlu bir kümedeyse DP verimli çalışır.`,
      {
        1: `Getiriler orantılı değil (r<sub>1</sub>(2) = ${r12} ≠ ${p12}); zaten LP bu yüzden çalışmıyor.`,
        2: `Kısıtın eşitlik ya da eşitsizlik olması LP'ye engel değildir; sorun orantısızlık ve tam sayı şartıdır.`,
        3: `DP'nin gücü tam olarak LP'nin 1. ve 2. varsayımlarına ihtiyaç duymamasıdır.`,
      }
    );
  }

  function step3Mcqs(P, rs) {
    const D = P.D;
    const q1 = mcq(
      rs,
      `Stage 2'ye geldiğimizde elimizde <b>d<sub>2</sub></b> birim para var. Yatırım 2 ve 3 için en iyi kararı vermek adına, 1. yatırıma daha önce ne kadar koyduğumuzu bilmemiz gerekir mi?`,
      [
        `Hayır; yalnızca kalan para <b>d<sub>2</sub></b> yeterlidir (principle of optimality)`,
        `Evet; 1. yatırımdan elde edilen NPV bilinmeden devam edilemez`,
        `Evet; önceki tüm kararların listesi state içine eklenmelidir`,
        `Yalnızca d<sub>2</sub> = ${D} olduğunda gerekmez, diğer değerlerde gerekir`,
      ],
      0,
      `<b>State</b>, o stage'de optimal kararı verebilmek için gereken en az bilgidir. Kalan para d<sub>2</sub> bilindiğinde yatırım 2 ve 3 için en iyi dağıtım, paranın önceki aşamada nasıl harcandığından bağımsızdır.`,
      {
        1: `1. yatırımdan alınan getiri artık sabitlenmiştir; kalan d<sub>2</sub> birimin 2 ve 3'e en iyi dağıtımını değiştirmez.`,
        2: `Geçmiş kararları state'e eklemek gereksizdir; kalan para d<sub>2</sub> tüm gerekli bilgiyi taşır.`,
        3: `Principle of optimality yalnızca tek bir bütçe değerinde değil, her mümkün state d<sub>2</sub> ∈ {0, …, ${D}} için geçerlidir.`,
      }
    );

    const q2 = mcq(
      rs,
      `Stage 2'de elde d<sub>2</sub> birim para varken yatırım 2'ye <b>x<sub>2</sub></b> birim koyarsak (0 ≤ x<sub>2</sub> ≤ d<sub>2</sub>), yatırım 2 ve 3'ten toplam getiri hangisidir?`,
      [
        `r<sub>2</sub>(x<sub>2</sub>) + f<sub>3</sub>(d<sub>2</sub> − x<sub>2</sub>)`,
        `r<sub>2</sub>(x<sub>2</sub>) + f<sub>3</sub>(x<sub>2</sub>)`,
        `r<sub>2</sub>(d<sub>2</sub>) + f<sub>3</sub>(d<sub>2</sub> − x<sub>2</sub>)`,
        `r<sub>2</sub>(x<sub>2</sub>) + f<sub>2</sub>(d<sub>2</sub> − x<sub>2</sub>)`,
      ],
      0,
      `Yatırım 2'ye x<sub>2</sub> birim konunca anlık getiri r<sub>2</sub>(x<sub>2</sub>) olur. Geriye d<sub>2</sub> − x<sub>2</sub> birim kalır ve bu miktar Stage 3'te en iyi biçimde f<sub>3</sub>(d<sub>2</sub> − x<sub>2</sub>) ile değerlendirilir.`,
      {
        1: `Stage 3'e x<sub>2</sub> değil, harcandıktan sonra <b>kalan</b> d<sub>2</sub> − x<sub>2</sub> birim aktarılır.`,
        2: `Yatırım 2'ye tüm d<sub>2</sub> değil, seçilen karar x<sub>2</sub> kadar para yatırılıyor.`,
        3: `Kalan para aynı stage'e değil, bir sonraki aşamaya (Stage 3, yani f<sub>3</sub>) geçer.`,
      },
      { optw: 220 }
    );

    return [q1, q2];
  }

  function stage3Specs(P, sol) {
    const D = P.D;
    const a3 = P.affine ? P.affine[2][0] : null;
    const b3 = P.affine ? P.affine[2][1] : null;
    return [
      {
        label: `① f<sub>3</sub>(0) =`,
        aria: 'Stage 3 d=0 için f3(0) değeri',
        ans: 0, tol: 1e-6, show: '0',
        sol: `r<sub>3</sub>(0) = 0 ⇒ f<sub>3</sub>(0) = 0`,
        ok: `f₃(0) = 0. Hiç para yatırılmazsa getiri 0 olur${b3 ? `; sabit terim ${b3} yalnız d > 0 için eklenir` : ''}.`,
        hint: 'Hiç para yokken (d = 0) yatırım 3 getirisi nedir? Tablodaki d = 0 sütununa bak.',
        traps: [
          b3 ? trap(0, b3, 1e-6, `Sabit terim ${b3} yalnız d &gt; 0 iken eklenir; problem tanımında r<sub>3</sub>(0) = 0 verilir.`) : null,
          a3 && b3 ? trap(0, a3 + b3, 1e-6, `Bu d = 1 değeridir; burada d = 0 soruluyor.`) : null,
        ].filter(Boolean),
      },
      {
        label: `② f<sub>3</sub>(${D}) =`,
        aria: `Stage 3 d=${D} için f3(${D}) değeri`,
        ans: sol.f[3][D], tol: 1e-6, show: String(sol.f[3][D]),
        sol: `f<sub>3</sub>(${D}) = r<sub>3</sub>(${D}) = ${sol.f[3][D]}`,
        ok: `f₃(${D}) = ${sol.f[3][D]} (x₃(${D}) = ${D}).`,
        hint: `Stage 3'te tüm kalan para (${D} birim) yatırım 3'e gider: r₃(${D}) değerini oku.`,
        traps: [
          trap(sol.f[3][D], D, 1e-6, `Bu yatırılan miktar x<sub>3</sub>(${D}), getiri f<sub>3</sub>(${D}) değil. Tablodan r<sub>3</sub>(${D}) değerini oku.`),
          trap(sol.f[3][D], P.r[0][D], 1e-6, `Bu r<sub>1</sub>(${D}); Stage 3 yalnız 3. yatırımı içerir.`),
          trap(sol.f[3][D], P.r[1][D], 1e-6, `Bu r<sub>2</sub>(${D}); Stage 3 yalnız 3. yatırımı içerir.`),
        ].filter(Boolean),
      },
    ];
  }

  function stage2TableSpec(P, sol, dTarget) {
    const rows = [];
    for (let k = 0; k <= dTarget; k++) {
      const rem = dTarget - k;
      const r2k = P.r[1][k];
      const f3rem = sol.f[3][rem];
      const tot = r2k + f3rem;
      const wrongSame = r2k + sol.f[3][k];
      const wrongAll = r2k + sol.f[3][dTarget];
      rows.push([
        String(dTarget),
        String(k),
        String(r2k),
        String(f3rem),
        {
          ans: tot,
          tol: 1e-6,
          show: String(tot),
          aria: `Stage 2 d=${dTarget} x2=${k} toplam NPV`,
          hint: `r₂(${k}) + f₃(${dTarget} − ${k}) = ${r2k} + ${f3rem} toplamını yaz.`,
          traps: [
            trap(tot, wrongSame, 1e-6, `f<sub>3</sub> içine x<sub>2</sub> değil, kalan para d<sub>2</sub> − x<sub>2</sub> = ${rem} yazılır.`),
            trap(tot, wrongAll, 1e-6, `f<sub>3</sub> için tüm d<sub>2</sub> değil, yatırım 2'den arta kalan ${rem} birim kullanılır.`),
            trap(tot, r2k, 1e-6, `Sadece r<sub>2</sub>(${k}) yazdın; kalan paranın yatırım 3'teki getirisi f<sub>3</sub>(${rem}) eklenmeli.`),
          ].filter(Boolean),
        },
      ]);
    }
    return {
      head: ['d<sub>2</sub>', 'x<sub>2</sub>', 'r<sub>2</sub>(x<sub>2</sub>)', `f<sub>3</sub>(${dTarget} − x<sub>2</sub>)`, 'r<sub>2</sub> + f<sub>3</sub>'],
      rows,
      hint: 'Her satırda 3. ve 4. sütunu topla: r₂(x₂) + f₃(d₂ − x₂).',
    };
  }

  function stage2Specs(P, sol, dTarget) {
    const D = P.D;
    const c3 = sol.cand[2][dTarget];
    const cD = sol.cand[2][D];
    const f2t = sol.f[2][dTarget], x2t = sol.x[2][dTarget];
    const f2D = sol.f[2][D], x2D = sol.x[2][D];
    return [
      {
        label: `① Tablodan f<sub>2</sub>(${dTarget}) =`,
        aria: `Stage 2 d=${dTarget} için f2 değeri`,
        ans: f2t, tol: 1e-6, show: String(f2t),
        sol: `max{ ${c3.map((c) => c.v).join(', ')} } = ${f2t}`,
        ok: `f₂(${dTarget}) = ${f2t}.`,
        hint: `Yukarıdaki d₂ = ${dTarget} tablosunun son sütunundaki en büyük sayıyı seç.`,
        traps: [
          trap(f2t, x2t, 1e-6, `Bu karar x<sub>2</sub>(${dTarget}), maksimum NPV değeri f<sub>2</sub>(${dTarget}) değil.`),
          trap(f2t, Math.min(...c3.map((c) => c.v)), 1e-6, `Bu bir maksimizasyon problemi; en küçüğü değil en büyüğü seç.`),
        ].filter(Boolean),
      },
      {
        label: `② Bu maksimumu veren karar x<sub>2</sub>(${dTarget}) =`,
        aria: `Stage 2 d=${dTarget} için optimal karar x2`,
        ans: x2t, tol: 1e-6, show: String(x2t),
        sol: `x<sub>2</sub>(${dTarget}) = ${x2t} (r<sub>2</sub>(${x2t}) + f<sub>3</sub>(${dTarget - x2t}) = ${P.r[1][x2t]} + ${sol.f[3][dTarget - x2t]} = ${f2t})`,
        ok: `x₂(${dTarget}) = ${x2t}.`,
        hint: `En büyük toplamı veren satırdaki x₂ sütununa bak.`,
        traps: [
          trap(x2t, f2t, 1e-6, `Bu toplam NPV değeri f<sub>2</sub>(${dTarget}); burada yatırım 2'ye konan miktar x<sub>2</sub> soruluyor.`),
          trap(x2t, dTarget - x2t, 1e-6, `Bu yatırım 3'e kalan miktar (d<sub>2</sub> − x<sub>2</sub>); burada yatırım 2'ye ayrılan x<sub>2</sub> soruluyor.`),
        ].filter(Boolean),
      },
      {
        label: `③ Benzer biçimde d<sub>2</sub> = ${D} için f<sub>2</sub>(${D}) = max<sub>x</sub> { r<sub>2</sub>(x) + f<sub>3</sub>(${D} − x) } =`,
        aria: `Stage 2 d=${D} için f2(${D}) değeri`,
        ans: f2D, tol: 1e-6, show: String(f2D),
        sol: `max{ ${cD.map((c) => `${P.r[1][c.x]}+${sol.f[3][D - c.x]}=${c.v}`).join(', ')} } = ${f2D} (x<sub>2</sub>(${D}) = ${x2D})`,
        ok: `f₂(${D}) = ${f2D} (x₂(${D}) = ${x2D}).`,
        hint: `x = 0, 1, …, ${D} için r₂(x) + f₃(${D} − x) değerlerini hesapla ve en büyüğünü seç.`,
        traps: [
          trap(f2D, P.r[1][D], 1e-6, `Tüm parayı yatırım 2'ye vermek (${P.r[1][D]}) en iyi değil; x<sub>2</sub> ile yatırım 3'ü birlikte dene.`),
          trap(f2D, sol.f[3][D], 1e-6, `Tüm parayı yatırım 3'e vermek (x<sub>2</sub> = 0 ⇒ ${sol.f[3][D]}) daha yüksek bir seçeneği kaçırıyor.`),
        ].filter(Boolean),
      },
    ];
  }

  function stage1Mcq(P, rs) {
    const D = P.D;
    return mcq(
      rs,
      `Stage 2'de d<sub>2</sub> = 0, 1, …, ${D} değerlerinin hepsini hesapladık. Stage 1'de neden <b>yalnızca f<sub>1</sub>(${D})</b> hesaplanır?`,
      [
        `Başlangıçtaki toplam para kesin olarak ${D} birimdir; Stage 1'den önce başka aşama olmadığı için diğer d<sub>1</sub> değerlerine ihtiyaç yoktur`,
        `d<sub>1</sub> &lt; ${D} için f<sub>1</sub>(d<sub>1</sub>) tanımlı değildir`,
        `Stage 1'de tüm bütçe yatırım 1'e konmak zorundadır`,
        `Diğer d<sub>1</sub> değerleri Stage 3 tablosuna eşittir`,
      ],
      0,
      `Stage 2'de d<sub>2</sub>'nin kaç olacağını henüz bilmediğimiz için 0…${D} aralığının tamamını hesapladık (1. yatırımdan ne kadar artacağı belli değildi). Stage 1 başlangıç noktasıdır; eldeki para kesin olarak ${D} birimdir, bu yüzden yalnız f<sub>1</sub>(${D}) yeterlidir.`,
      {
        1: `f<sub>1</sub>(d<sub>1</sub>) her d<sub>1</sub> için tanımlıdır, ancak başlangıç bütçesi ${D} olduğundan diğerlerini hesaplamak zaman kaybı olur.`,
        2: `Yatırım 1'e x<sub>1</sub> ∈ {0, …, ${D}} arasında herhangi bir miktar konabilir; tamamını koymak zorunlu değildir.`,
        3: `Stage 1, üç yatırımın tamamını kapsar; Stage 3 ise yalnız 3. yatırımı içerir.`,
      }
    );
  }

  function stage1TableSpec(P, sol) {
    const D = P.D;
    const rows = [];
    for (let k = 0; k <= D; k++) {
      const rem = D - k;
      const r1k = P.r[0][k];
      const f2rem = sol.f[2][rem];
      const tot = r1k + f2rem;
      if (k <= 1) {
        rows.push([String(D), String(k), String(r1k), String(f2rem), String(tot)]);
      } else {
        rows.push([
          String(D),
          String(k),
          String(r1k),
          String(f2rem),
          {
            ans: tot,
            tol: 1e-6,
            show: String(tot),
            aria: `Stage 1 x1=${k} toplam NPV`,
            hint: `r₁(${k}) + f₂(${D} − ${k}) = ${r1k} + ${f2rem} toplamını yaz.`,
            traps: [
              trap(tot, r1k + sol.f[2][k], 1e-6, `f<sub>2</sub> içine x<sub>1</sub> değil, kalan bütçe ${D} − ${k} = ${rem} yazılır.`),
              trap(tot, r1k + sol.f[3][rem], 1e-6, `Stage 1'de f<sub>3</sub> değil, yatırım 2 ve 3'ü birlikte içeren f<sub>2</sub>(${rem}) kullanılır.`),
              trap(tot, r1k, 1e-6, `Yalnızca r<sub>1</sub>(${k}) yazdın; kalan paranın f<sub>2</sub>(${rem}) getirisini de ekle.`),
            ].filter(Boolean),
          },
        ]);
      }
    }
    return {
      head: ['d<sub>1</sub>', 'x<sub>1</sub>', 'r<sub>1</sub>(x<sub>1</sub>)', `f<sub>2</sub>(${D} − x<sub>1</sub>)`, 'NPV (yat. 1–3)'],
      rows,
      hint: `Her satırda r₁(x₁) ile f₂(${D} − x₁) değerini topla.`,
    };
  }

  function stage1Specs(P, sol) {
    const D = P.D;
    const z = sol.f[1][D], x1 = sol.x[1][D];
    const c1 = sol.cand[1][D];
    return [
      {
        label: `① Maksimum toplam NPV: f<sub>1</sub>(${D}) =`,
        aria: `Stage 1 maksimum NPV f1(${D})`,
        ans: z, tol: 1e-6, show: String(z),
        sol: `max{ ${c1.map((c) => c.v).join(', ')} } = ${z}`,
        ok: `f₁(${D}) = ${z}.`,
        hint: 'Tablonun son sütunundaki en büyük NPV değerini yaz.',
        traps: [
          trap(z, x1, 1e-6, `Bu yatırım 1'e konan miktar x<sub>1</sub>(${D}); burada toplam NPV değeri f<sub>1</sub>(${D}) soruluyor.`),
          trap(z, P.r[0][D], 1e-6, `Bu tüm parayı 1. yatırıma koymanın getirisi; tabloda daha yüksek bir toplam var.`),
          trap(z, sol.f[2][D], 1e-6, `Bu yalnız 2 ve 3. yatırımları kullanmanın getirisi (x<sub>1</sub> = 0); tabloda daha yüksek bir toplam var.`),
        ].filter(Boolean),
      },
      {
        label: `② Yatırım 1'e ayrılacak optimal miktar: x<sub>1</sub>(${D}) =`,
        aria: `Stage 1 optimal karar x1(${D})`,
        ans: x1, tol: 1e-6, show: String(x1),
        sol: `x<sub>1</sub>(${D}) = ${x1} (r<sub>1</sub>(${x1}) + f<sub>2</sub>(${D - x1}) = ${P.r[0][x1]} + ${sol.f[2][D - x1]} = ${z})`,
        ok: `x₁(${D}) = ${x1}.`,
        hint: 'Maksimum NPV değerini veren satırdaki x₁ sütununu oku.',
        traps: [
          trap(x1, z, 1e-6, `Bu maksimum NPV; burada yatırım 1'e ayrılan miktar x<sub>1</sub> soruluyor.`),
          trap(x1, D - x1, 1e-6, `Bu yatırım 2 ve 3'e kalan miktar (${D} − x<sub>1</sub>); burada yatırım 1'in payı x<sub>1</sub> soruluyor.`),
        ].filter(Boolean),
      },
    ];
  }

  function retraceSpecs(P, sol) {
    const D = P.D;
    const [a1, a2, a3] = sol.alloc;
    const rem1 = D - a1;
    return [
      {
        label: `① Stage 1 sonucundan: yatırım 1'e konan miktar x<sub>1</sub>(${D}) =`,
        aria: 'Retrace yatırım 1 miktarı',
        ans: a1, tol: 1e-6, show: String(a1),
        sol: `x<sub>1</sub>(${D}) = ${a1}`,
        ok: `Yatırım 1'e ${a1} birim konur (getiri r₁(${a1}) = ${P.r[0][a1]}).`,
        hint: `Yukarıdaki özet tablodan x₁(${D}) değerini oku.`,
        traps: [
          trap(a1, sol.z, 1e-6, `Bu toplam NPV f<sub>1</sub>(${D}), yatırılan miktar x<sub>1</sub>(${D}) değil.`),
        ].filter(Boolean),
      },
      {
        label: `② Yatırım 2 ve 3 için kalan bütçe: d<sub>2</sub> = ${D} − ${a1} =`,
        aria: 'Retrace kalan bütçe d2',
        ans: rem1, tol: 1e-6, show: String(rem1),
        sol: `d<sub>2</sub> = ${D} − ${a1} = ${rem1}`,
        ok: `Kalan bütçe d₂ = ${rem1}.`,
        hint: `Başlangıç bütçesinden (${D}) yatırım 1'e konan miktarı (${a1}) çıkar.`,
        traps: [
          trap(rem1, a1, 1e-6, `Bu 1. yatırıma konan miktar; geriye kalan miktarı bulmak için ${D} − ${a1} hesapla.`),
        ].filter(Boolean),
      },
      {
        label: `③ Özet tablodan yatırım 2'ye ayrılan miktar: x<sub>2</sub>(${rem1}) =`,
        aria: 'Retrace yatırım 2 miktarı',
        ans: a2, tol: 1e-6, show: String(a2),
        sol: `x<sub>2</sub>(${rem1}) = ${a2}`,
        ok: `Yatırım 2'ye ${a2} birim konur (getiri r₂(${a2}) = ${P.r[1][a2]}).`,
        hint: `Tabloda d = ${rem1} satırındaki x₂(d) değerine bak.`,
        traps: [
          trap(a2, sol.f[2][rem1], 1e-6, `Bu optimal getiri f<sub>2</sub>(${rem1}); burada karar sütunu x<sub>2</sub>(${rem1}) okunmalı.`),
          trap(a2, sol.x[2][D], 1e-6, `x<sub>2</sub>(${D}) değil, kalan bütçe d<sub>2</sub> = ${rem1} için x<sub>2</sub>(${rem1}) okunmalı.`),
          trap(a2, sol.x[2][a1], 1e-6, `x<sub>2</sub>(${a1}) değil, kalan bütçe d<sub>2</sub> = ${rem1} için x<sub>2</sub>(${rem1}) okunmalı.`),
        ].filter(Boolean),
      },
      {
        label: `④ Yatırım 3'e kalan miktar: x<sub>3</sub>(${rem1} − ${a2}) =`,
        aria: 'Retrace yatırım 3 miktarı',
        ans: a3, tol: 1e-6, show: String(a3),
        sol: `d<sub>3</sub> = ${rem1} − ${a2} = ${a3} ⇒ x<sub>3</sub>(${a3}) = ${a3}`,
        ok: `Yatırım 3'e ${a3} birim konur (getiri r₃(${a3}) = ${P.r[2][a3]}).`,
        hint: `Kalan bütçeden (${rem1}) yatırım 2'ye ayrılanı (${a2}) çıkar; son stage'de tamamı yatırım 3'e gider.`,
        traps: [
          trap(a3, sol.f[3][a3], 1e-6, `Bu getiri f<sub>3</sub>(${a3}); burada yatırım 3'e ayrılan miktar x<sub>3</sub> soruluyor.`),
          trap(a3, rem1, 1e-6, `Yatırım 2'ye ayrılan ${a2} birimi düşmeyi unuttun.`),
        ].filter(Boolean),
      },
    ];
  }

  // Adım 7: 6.5.1 notlardaki 4 yorumun eşleştirme soruları
  const GEN651_ROWS = [
    {
      name: 'Sırt çantası (Knapsack)',
      r: 'Çantaya x<sub>t</sub> adet tip t eşya koymanın faydası',
      g: 'x<sub>t</sub> adet tip t eşyanın toplam ağırlığı',
      w: 'Çantanın taşıyabileceği maksimum ağırlık',
    },
    {
      name: 'Ders çalışma planı',
      r: 't dersine haftada x<sub>t</sub> saat çalışınca alınan not',
      g: 't dersi için haftada harcanan çalışma saati x<sub>t</sub>',
      w: 'Haftalık toplam çalışma saati',
    },
    {
      name: 'Satış bölgeleri',
      r: 'Bölge t\'ye x<sub>t</sub> satış elemanı atanınca oluşan satış',
      g: 'x<sub>t</sub> satış elemanını bölge t\'ye atamanın maliyeti',
      w: 'Toplam satış gücü bütçesi',
    },
    {
      name: 'İtfaiye araçları',
      r: 't bölgesine x<sub>t</sub> araç verilirse 1 dakikada yanıtlanan haftalık alarm sayısı',
      g: 'x<sub>t</sub> itfaiye aracını t bölgesinde tutmanın haftalık bakım maliyeti',
      w: 'Haftalık toplam bakım bütçesi',
    },
  ];

  function gen651Mcqs(rs) {
    return [
      mcq(
        rs,
        `<b>1) Sırt çantası (Knapsack):</b> Genel modelde <b>g<sub>t</sub>(x<sub>t</sub>)</b> neye karşılık gelir?`,
        [
          `x<sub>t</sub> adet tip t eşyanın toplam ağırlığı`,
          `x<sub>t</sub> adet tip t eşyanın toplam faydası`,
          `Çantanın maksimum ağırlık kapasitesi`,
          `Çantadaki farklı eşya türü sayısı`,
        ],
        0,
        `Knapsack'te harcanan kaynak ağırlıktır: g<sub>t</sub>(x<sub>t</sub>) = x<sub>t</sub> adet tip t eşyanın ağırlığı, r<sub>t</sub>(x<sub>t</sub>) = faydası, w = çanta kapasitesi.`,
        {
          1: `Fayda amaç fonksiyonundaki getiri terimi r<sub>t</sub>(x<sub>t</sub>)'dir, kaynak tüketimi g<sub>t</sub> değil.`,
          2: `Maksimum ağırlık toplam kaynak sınırı olan w parametresidir.`,
          3: `Eşya türü sayısı faaliyet (stage) sayısı T'dir.`,
        }
      ),
      mcq(
        rs,
        `<b>2) Ders çalışma planı:</b> Haftalık toplam çalışma saati <b>w</b> ise, amaçtaki <b>r<sub>t</sub>(x<sub>t</sub>)</b> nedir?`,
        [
          `t dersine haftada x<sub>t</sub> saat çalışınca alınan not`,
          `t dersine ayrılan haftalık saat sayısı x<sub>t</sub>`,
          `Dönem boyunca alınan toplam ders sayısı`,
          `Kalan boş saat sayısı w − x<sub>t</sub>`,
        ],
        0,
        `r<sub>t</sub>(x<sub>t</sub>) her zaman maksimize edilen getiridir: burada t dersinden alınan not. Harcanan kaynak g<sub>t</sub>(x<sub>t</sub>) = x<sub>t</sub> saattir.`,
        {
          1: `Ayrılan saat harcanan kaynaktır, yani g<sub>t</sub>(x<sub>t</sub>) = x<sub>t</sub>.`,
          2: `Ders sayısı toplam faaliyet (stage) sayısı T'dir.`,
          3: `Kalan saat bir sonraki stage'in state'idir, anlık getiri r<sub>t</sub> değil.`,
        }
      ),
      mcq(
        rs,
        `<b>3) Satış bölgeleri:</b> Bölge t'ye x<sub>t</sub> satış elemanı atanıyor. Toplam kısıttaki <b>w</b> ve <b>g<sub>t</sub>(x<sub>t</sub>)</b> çifti hangisidir?`,
        [
          `w = toplam satış gücü bütçesi, g<sub>t</sub>(x<sub>t</sub>) = x<sub>t</sub> elemanı bölge t'ye atamanın maliyeti`,
          `w = toplam satış geliri, g<sub>t</sub>(x<sub>t</sub>) = bölge t'deki satışlar`,
          `w = bölge sayısı, g<sub>t</sub>(x<sub>t</sub>) = eleman başına kâr`,
          `w = toplam maliyet, g<sub>t</sub>(x<sub>t</sub>) = bölge t'den elde edilen net kâr`,
        ],
        0,
        `Kısıt Σ g<sub>t</sub>(x<sub>t</sub>) ≤ w kaynak/bütçe sınırını yazar: atama maliyeti g<sub>t</sub>(x<sub>t</sub>), toplam satış gücü bütçesi w; bölge satışları ise r<sub>t</sub>(x<sub>t</sub>)'dir.`,
        {
          1: `Satışlar maksimize edilen getiri r<sub>t</sub>(x<sub>t</sub>)'dir; kısıtın sağ tarafı bütçe w'dir.`,
          2: `Bölge sayısı stage sayısı T'dir, bütçe w değil.`,
          3: `Net kâr getiri (r<sub>t</sub>) tarafındadır; g<sub>t</sub> harcanan bütçeyi ölçer.`,
        }
      ),
      mcq(
        rs,
        `<b>4) İtfaiye araçları:</b> t bölgesine x<sub>t</sub> araç verilirse 1 dakikada yanıtlanan haftalık alarm sayısı <b>r<sub>t</sub>(x<sub>t</sub>)</b>'dir. Kalan kaynak geçişi <b>d − g<sub>t</sub>(x<sub>t</sub>)</b> neyi ifade eder?`,
        [
          `x<sub>t</sub> aracın haftalık bakım maliyeti ödendikten sonra kalan haftalık bakım bütçesi`,
          `t bölgesinde yanıtlanamayan alarm sayısı`,
          `Diğer bölgelerdeki toplam itfaiye aracı sayısı`,
          `Bir önceki haftadan devreden alarm sayısı`,
        ],
        0,
        `İtfaiye örneğinde kaynak = haftalık bakım bütçesi (w), harcama = x<sub>t</sub> aracı t bölgesinde tutmanın haftalık maliyeti g<sub>t</sub>(x<sub>t</sub>). Dolayısıyla d − g<sub>t</sub>(x<sub>t</sub>) kalan bütçedir.`,
        {
          1: `Alarm sayısı getiri r<sub>t</sub>(x<sub>t</sub>) ile ölçülür; d ise harcanabilir bakım bütçesidir.`,
          2: `Kaynak burada araç adedi değil, haftalık bakım bütçesi olarak tanımlanmıştır.`,
          3: `Stage burada zaman (hafta) değil, bölge numarasıdır.`,
        }
      ),
    ];
  }

  // Adım 8 (Sıra sende, D = 4) saf tablo ve soru üreteçleri
  function turnTableSpec(T) {
    const P = T.P, sol = T.sol, D = P.D;
    const rows = [];
    for (let d = 0; d <= D; d++) {
      if (d === 0) {
        rows.push(['0', String(sol.f[3][0]), '0', '0']);
      } else {
        const f2d = sol.f[2][d], x2d = sol.x[2][d];
        rows.push([
          String(d),
          String(sol.f[3][d]),
          {
            ans: f2d, tol: 1e-6, show: String(f2d),
            aria: `Sıra sende f2(${d})`,
            hint: `x = 0, …, ${d} için r₂(x) + f₃(${d} − x) değerlerinden en büyüğünü yaz.`,
            traps: [
              trap(f2d, P.r[1][d], 1e-6, `Bu sadece tüm ${d} birimi yatırım 2'ye koymanın getirisi; yatırım 3 ile paylaştırmayı dene.`),
              trap(f2d, sol.f[3][d], 1e-6, `Bu x<sub>2</sub> = 0 durumu (tamamı yatırım 3'e); yatırım 2'ye de pay verince daha yüksek değer çıkıyor.`),
              trap(f2d, x2d, 1e-6, `Bu karar x<sub>2</sub>(${d}), değer f<sub>2</sub>(${d}) sütununa maksimum NPV yazılmalı.`),
            ].filter(Boolean),
          },
          {
            ans: x2d, tol: 1e-6, show: String(x2d),
            aria: `Sıra sende x2(${d})`,
            hint: `f₂(${d}) değerini sağlayan yatırım 2 miktarı x₂ değerini yaz.`,
            traps: [
              trap(x2d, f2d, 1e-6, `Bu maksimum getiri f<sub>2</sub>(${d}); bu sütuna yatırım 2'ye konan miktar x<sub>2</sub>(${d}) yazılır.`),
              trap(x2d, d - x2d, 1e-6, `Bu yatırım 3'e kalan miktar (${d} − x<sub>2</sub>); burada yatırım 2'ye ayrılan x<sub>2</sub> yazılır.`),
            ].filter(Boolean),
          },
        ]);
      }
    }
    return {
      head: ['d', 'f<sub>3</sub>(d) = r<sub>3</sub>(d)', 'f<sub>2</sub>(d)', 'x<sub>2</sub>(d)'],
      rows,
      hint: 'Kırmızı hücreler için max{ r₂(x) + f₃(d − x) } değerini ve bu maksimumu veren x₂ kararını yeniden kontrol et.',
    };
  }

  function turnStage1Specs(T) {
    const P = T.P, sol = T.sol, D = P.D;
    const z = sol.f[1][D], x1 = sol.x[1][D];
    return [
      {
        label: `① Stage 1: f<sub>1</sub>(${D}) = max<sub>x</sub> { r<sub>1</sub>(x) + f<sub>2</sub>(${D} − x) } =`,
        aria: `Sıra sende f1(${D})`,
        ans: z, tol: 1e-6, show: String(z),
        sol: `max{ ${sol.cand[1][D].map((c) => `${P.r[0][c.x]}+${sol.f[2][D - c.x]}=${c.v}`).join(', ')} } = ${z}`,
        ok: `f₁(${D}) = ${z}.`,
        hint: `x = 0, …, ${D} için r₁(x) + f₂(${D} − x) toplamlarını hesapla ve en büyüğünü seç.`,
        traps: [
          trap(z, P.r[0][D], 1e-6, `Bu tüm bütçeyi yatırım 1'e koymanın getirisi; diğer yatırımlarla birlikte daha yüksek değer elde ediliyor.`),
          trap(z, sol.f[2][D], 1e-6, `Bu x<sub>1</sub> = 0 durumu (yatırım 1'e 0); yatırım 1'e pay verince toplam artıyor.`),
          trap(z, x1, 1e-6, `Bu karar x<sub>1</sub>(${D}); burada maksimum toplam getiri f<sub>1</sub>(${D}) soruluyor.`),
        ].filter(Boolean),
      },
      {
        label: `② Bu maksimumu veren karar: x<sub>1</sub>(${D}) =`,
        aria: `Sıra sende x1(${D})`,
        ans: x1, tol: 1e-6, show: String(x1),
        sol: `x<sub>1</sub>(${D}) = ${x1}`,
        ok: `x₁(${D}) = ${x1}.`,
        hint: `f₁(${D}) maksimumunu veren x₁ değerini yaz.`,
        traps: [
          trap(x1, z, 1e-6, `Bu maksimum getiri; burada yatırım 1'e ayrılan miktar x<sub>1</sub> soruluyor.`),
          trap(x1, D - x1, 1e-6, `Bu yatırım 2 ve 3'e kalan bütçe (${D} − x<sub>1</sub>); burada yatırım 1'in payı x<sub>1</sub> soruluyor.`),
        ].filter(Boolean),
      },
    ];
  }

  function turnRetraceSpecs(T) {
    const P = T.P, sol = T.sol, D = P.D;
    const [a1, a2, a3] = sol.alloc;
    const rem1 = D - a1;
    return [
      {
        label: `③ Yatırım 1 miktarı d<sub>1</sub> =`,
        aria: 'Sıra sende d1',
        ans: a1, tol: 1e-6, show: String(a1),
        sol: `d<sub>1</sub> = x<sub>1</sub>(${D}) = ${a1}`,
        ok: `d₁ = ${a1}.`,
        hint: `d₁ doğrudan Stage 1'de bulduğun x₁(${D}) değeridir.`,
        traps: [trap(a1, sol.z, 1e-6, 'Bu toplam getiri; burada 1. yatırıma ayrılan miktar soruluyor.')].filter(Boolean),
      },
      {
        label: `④ Yatırım 2 miktarı d<sub>2</sub> = x<sub>2</sub>(${D} − d<sub>1</sub>) =`,
        aria: 'Sıra sende d2',
        ans: a2, tol: 1e-6, show: String(a2),
        sol: `Kalan ${rem1} ⇒ d<sub>2</sub> = x<sub>2</sub>(${rem1}) = ${a2}`,
        ok: `d₂ = ${a2}.`,
        hint: `Kalan bütçe ${D} − ${a1} = ${rem1} için yukarıdaki tablodan x₂(${rem1}) değerini oku.`,
        traps: [
          trap(a2, sol.x[2][D], 1e-6, `x<sub>2</sub>(${D}) değil, 1. yatırımdan sonra kalan ${rem1} birim için x<sub>2</sub>(${rem1}) okunur.`),
          trap(a2, sol.f[2][rem1], 1e-6, `Bu getiri f<sub>2</sub>(${rem1}); burada karar x<sub>2</sub>(${rem1}) soruluyor.`),
        ].filter(Boolean),
      },
      {
        label: `⑤ Yatırım 3 miktarı d<sub>3</sub> =`,
        aria: 'Sıra sende d3',
        ans: a3, tol: 1e-6, show: String(a3),
        sol: `d<sub>3</sub> = ${D} − ${a1} − ${a2} = ${a3}`,
        ok: `d₃ = ${a3}.`,
        hint: `Toplam ${D} birimden d₁ ve d₂ değerlerini çıkar.`,
        traps: [
          trap(a3, sol.f[3][a3], 1e-6, `Bu 3. yatırımın getirisi r<sub>3</sub>(${a3}); burada ayrılan kaynak miktarı d<sub>3</sub> soruluyor.`),
        ].filter(Boolean),
      },
    ];
  }

  // Adım 9: 5 soruluk tuzak testi
  function genQuiz(P, sol, r, rs, def) {
    const D = P.D;
    const [a1, a2] = sol.alloc;
    const rem1 = D - a1;
    const jPick = def ? 2 : r.pick([0, 1, 2]);
    const aVal = P.affine ? P.affine[jPick][0] : 4;
    const bVal = P.affine ? P.affine[jPick][1] : 5;

    const q1 = mcq(
      rs,
      `Finco tarzı bir kaynak dağıtım probleminde r<sub>1</sub>(d) = ${P.affine ? `${P.affine[0][0]}d + ${P.affine[0][1]}` : 'doğrusal olmayan'} (d &gt; 0) ve r<sub>1</sub>(0) = 0 veriliyor. LP kullanılamadığı hâlde DP'nin çalışmasını sağlayan koşul çifti hangisidir?`,
      [
        `Getirilerin toplanabilir olması (additivity) ve her faaliyete ayrılan miktarın sonlu bir kümeden gelmesi`,
        `Getirilerin orantılı olması (proportionality) ve miktarların sürekli olması`,
        `Her faaliyetin getirisinin aynı sabit katsayıya sahip olması`,
        `Stage sayısının zaman dönemine eşit olması`,
      ],
      0,
      `Notlardaki 3 LP varsayımından 1. (herhangi negatif olmayan reel sayı) ve 2. (orantılılık) bozulsa bile, 3. varsayım (additivity) geçerliyse ve miktarlar sonlu kümedeyse DP etkilidir.`,
      {
        1: `Bunlar LP'nin gerektirdiği ve bu problemde bozulan varsayımlardır.`,
        2: `Farklı faaliyetlerin getiri fonksiyonları tamamen farklı olabilir (r<sub>1</sub>, r<sub>2</sub>, r<sub>3</sub>).`,
        3: `Kaynak dağıtımında stage zaman olmak zorunda değildir; burada stage yatırım numarasıdır.`,
      }
    );

    const q2 = mcq(
      rs,
      `3 yatırımlı kaynak dağıtımında Stage 2 recursion'ı hangisidir?`,
      [
        `f<sub>2</sub>(d<sub>2</sub>) = max<sub>0 ≤ x<sub>2</sub> ≤ d<sub>2</sub></sub> { r<sub>2</sub>(x<sub>2</sub>) + f<sub>3</sub>(d<sub>2</sub> − x<sub>2</sub>) }`,
        `f<sub>2</sub>(d<sub>2</sub>) = max<sub>0 ≤ x<sub>2</sub> ≤ d<sub>2</sub></sub> { r<sub>2</sub>(x<sub>2</sub>) + f<sub>3</sub>(x<sub>2</sub>) }`,
        `f<sub>2</sub>(d<sub>2</sub>) = max<sub>0 ≤ x<sub>2</sub> ≤ d<sub>2</sub></sub> { r<sub>2</sub>(x<sub>2</sub>) + f<sub>1</sub>(d<sub>2</sub> − x<sub>2</sub>) }`,
        `f<sub>2</sub>(d<sub>2</sub>) = min<sub>0 ≤ x<sub>2</sub> ≤ d<sub>2</sub></sub> { r<sub>2</sub>(x<sub>2</sub>) + f<sub>3</sub>(d<sub>2</sub> + x<sub>2</sub>) }`,
      ],
      0,
      `Yatırım 2'ye x<sub>2</sub> ayrılınca getirisi r<sub>2</sub>(x<sub>2</sub>), yatırım 3'e kalan para d<sub>2</sub> − x<sub>2</sub> olur. Geriye çalışıldığı için f<sub>2</sub>, f<sub>3</sub>(d<sub>2</sub> − x<sub>2</sub>) üzerine kurulur.`,
      {
        1: `Kalan para x<sub>2</sub> değil d<sub>2</sub> − x<sub>2</sub> kadardır.`,
        2: `Geriye (backward) çalışıyoruz: Stage 2, Stage 3'ün (f<sub>3</sub>) sonuçlarını kullanır, f<sub>1</sub>'i değil.`,
        3: `Hem yön ters (NPV maksimize edilir) hem de para harcanınca kalan miktar artmaz, azalır (d<sub>2</sub> − x<sub>2</sub>).`,
      }
    );

    const q3 = mcq(
      rs,
      `Bir yatırımın getirisi d &gt; 0 için r(d) = ${aVal}d + ${bVal} ve r(0) = 0 olarak veriliyor. Bu yatırıma hiç para konmazsa (x = 0) getiri kaçtır?`,
      [
        `0`,
        `${bVal}`,
        `${aVal + bVal}`,
        `${2 * aVal + bVal}`,
      ],
      0,
      `Klasik sınav tuzağı: ${aVal}d + ${bVal} formülü yalnızca d &gt; 0 için geçerlidir. x = 0 olduğunda doğrudan r(0) = 0 kullanılır.`,
      {
        1: `d = 0 değerini ${aVal}d + ${bVal} içine koydun. O formül yalnızca d &gt; 0 için tanımlıdır.`,
        2: `Bu d = 1 değeridir (r(1) = ${aVal + bVal}); soruda hiç para konmuyor.`,
        3: `Bu d = 2 değeridir (r(2) = ${2 * aVal + bVal}); soruda hiç para konmuyor.`,
      },
      { optw: 120 }
    );

    const q4 = mcq(
      rs,
      `Toplam bütçe D = ${D} iken Stage 1 sonunda x<sub>1</sub>(${D}) = ${a1} bulundu. İleri izlemede (retrace) yatırım 2'ye ayrılacak miktar hangi değerden okunur?`,
      [
        `x<sub>2</sub>(${rem1}) — kalan bütçe ${D} − ${a1} = ${rem1} satırındaki karar`,
        `x<sub>2</sub>(${D}) — başlangıç bütçesi satırındaki karar`,
        `f<sub>2</sub>(${rem1}) — kalan bütçenin optimal NPV değeri`,
        `x<sub>2</sub>(${a1}) — yatırım 1'e konan miktarın satırı`,
      ],
      0,
      `Retrace her aşamada kalan bütçeyi bir sonraki tablonun karar sütunu x<sub>t</sub>(·) içine yazar: ${D} − ${a1} = ${rem1} ⇒ x<sub>2</sub>(${rem1}) = ${a2}.`,
      {
        1: `Yatırım 1'e ${a1} birim harcandı; yatırım 2 ve 3 için elde artık ${D} değil ${rem1} birim kaldı.`,
        2: `f<sub>2</sub>(${rem1}) bir <b>getiri (NPV)</b> değeridir, ayrılan bütçe miktarı değil; karar için x<sub>2</sub>(${rem1}) okunur.`,
        3: `x<sub>2</sub> içine yatırım 1'e harcanan değil, ondan <b>arta kalan</b> miktar yazılır.`,
      }
    );

    const q5 = mcq(
      rs,
      `Genel kaynak dağıtımı (6.5.1) recursion'ı f<sub>t</sub>(d) = max{ r<sub>t</sub>(x<sub>t</sub>) + f<sub>t+1</sub>(d − g<sub>t</sub>(x<sub>t</sub>)) } için hangisi <b>doğrudur</b>?`,
      [
        `x<sub>t</sub> negatif olmayan tam sayı ve g<sub>t</sub>(x<sub>t</sub>) ≤ d olmalı; r<sub>t</sub> ve g<sub>t</sub> doğrusal olursa problem knapsack'e dönüşür`,
        `x<sub>t</sub> yalnızca 0 veya 1 olabilir ve g<sub>t</sub>(x<sub>t</sub>) = x<sub>t</sub> olmak zorundadır`,
        `Stage 1'de d = 0, 1, …, w değerlerinin tamamı hesaplanmalıdır`,
        `f<sub>T+1</sub>(d) = w olarak başlatılır`,
      ],
      0,
      `6.5.1'de (7) denklemi g<sub>t</sub>(x<sub>t</sub>) ≤ d sağlayan tüm negatif olmayan tam sayılar üzerinden maksimize edilir; f<sub>T+1</sub>(d) = 0'dır ve r<sub>t</sub>, g<sub>t</sub> doğrusal olduğunda unbounded knapsack (6.5.2) elde edilir.`,
      {
        1: `Genel modelde x<sub>t</sub> ∈ {0, 1, 2, …} sınırsız tam sayıdır ve g<sub>t</sub>(x<sub>t</sub>) kaynak tüketimi keyfi olabilir.`,
        2: `Başlangıç kaynağı w bilindiği için Stage 1'de yalnız f<sub>1</sub>(w) ve x<sub>1</sub>(w) hesaplanır.`,
        3: `Son faaliyetten sonra elde edilecek ek getiri yoktur; sınır koşulu f<sub>T+1</sub>(d) = 0'dır.`,
      }
    );

    return [q1, q2, q3, q4, q5];
  }

  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const main = def ? (() => { const P = fincoProblem(); return { P, sol: solve(P) }; })() : genMain(r);
    const turn = def ? turnSeed0() : genTurn(r);
    return {
      seed,
      def,
      main,
      turn,
      step2Q: step2Mcq(main.P, rs),
      step3Q: step3Mcqs(main.P, rs),
      step5Q: stage1Mcq(main.P, rs),
      genQ: gen651Mcqs(rs),
      quiz: genQuiz(main.P, main.sol, r, rs, def),
    };
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'Parayı dağıt', sc: true, nt: true },
    { t: 'Neden LP olmaz?', sc: true, nt: true },
    { t: 'Stage ve state', sc: true, nt: true },
    { t: 'Stage 3 ve 2', sc: true, nt: true },
    { t: 'Stage 1', sc: true, nt: true },
    { t: 'İleri izle', sc: true, nt: true },
    { t: 'Genel model 6.5.1' },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .ra-sliders { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px 18px; margin: 10px 0; }
    .ra-sliders label { display: block; font-size: 13.5px; }
    .ra-auto { background: var(--bg); border: 1px dashed var(--line); border-radius: 9px; padding: 8px 12px; font-size: 13.5px; display: flex; flex-direction: column; justify-content: center; }
    .ra-fbox { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; margin: 10px 0; font-size: 13.5px; }
    .ra-tag { display: inline-block; padding: 1px 8px; border-radius: 999px; font: 600 11.5px var(--mono); background: var(--acc-soft); color: var(--acc); }
    .ra-tag.ok { background: var(--good-soft); color: var(--good); }
    .ra-formula { display: flex; flex-wrap: wrap; justify-content: center; align-items: baseline; gap: 4px 6px; white-space: normal; font-size: 19px; }
    .ra-model { font-family: var(--mono); font-size: 13.5px; line-height: 1.6; background: var(--bg); border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px; margin: 10px 0; overflow-x: auto; }
    .ra-ref { font-size: 13px; margin: 8px 0; }
    .ra-badge { display: inline-block; padding: 2px 8px; border-radius: 6px; font: 600 12px var(--mono); background: var(--code); margin-right: 4px; }
  `;

  /* ---------------- 1 · Parayı dağıt (sezgi) */
  function s1(el, sc) {
    const P = sc.main.P, sol = sc.main.sol, D = P.D;
    const unit = P.notes ? 'bin $' : 'birim';
    let d1 = Math.floor(D / 3);
    let d2 = Math.floor(D / 3);
    let tries = 0;

    el.innerHTML = `${kick('Sezgi · Kaynak dağıtımı')}<h2>${P.notes ? 'Finco\'nun 6 bin dolarını üç yatırıma paylaştır' : `Toplam ${D} birimi üç yatırıma paylaştır`}</h2>
    <p>${P.notes ? 'Finco\'nun <b>$6000</b> (6 bin $) bütçesi ve 3 yatırım seçeneği var. Her yatırıma 1000\'in tam katı (tam sayı) konabilir.' : `Toplam <b>${D} birim</b> kaynak 3 yatırıma tam sayı olarak paylaştırılacak.`} Tablodan getirileri incele ve kaydırıcılarla toplam NPV değerini en yükseğe (<b>${sol.z}</b>) çıkarmaya çalış.</p>
    ${P.affine ? `<div class="w-quote">${affineText(P)}</div>` : ''}
    <div id="ra-rt1"></div>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="ra-c1" viewBox="0 0 680 235" role="img" aria-label="Üç yatırım ve toplam NPV çubuk grafiği"></svg></div>
      <div class="ra-sliders">
        <label>Yatırım 1: <b>d<sub>1</sub> = <span id="ra-v1">${d1}</span></b>
          <input type="range" id="ra-s1" min="0" max="${D}" step="1" value="${d1}" aria-label="Yatırım 1 miktarı d1">
        </label>
        <label>Yatırım 2: <b>d<sub>2</sub> = <span id="ra-v2">${d2}</span></b>
          <input type="range" id="ra-s2" min="0" max="${D}" step="1" value="${d2}" aria-label="Yatırım 2 miktarı d2">
        </label>
        <div class="ra-auto"><span>Yatırım 3 (kalan bütçe):</span><b>d<sub>3</sub> = ${D} − d<sub>1</sub> − d<sub>2</sub> = <span id="ra-v3">${D - d1 - d2}</span></b></div>
      </div>
      <div class="w-row">
        <button class="btn ghost sm" id="ra-b1all" type="button">Hepsi Yatırım 1'e</button>
        <button class="btn ghost sm" id="ra-b1eq" type="button">Dengeli dağıt</button>
      </div>
      <div class="w-kpi" id="ra-k1"></div>
      <div id="ra-fb1" class="w-fb"></div>
    </div>
    <div id="ra-out1"></div>`;

    const svg = $(el, '#ra-c1');

    function draw() {
      const d3 = D - d1 - d2;
      const ev = evalAlloc(P, d1, d2, d3);
      $(el, '#ra-v1').textContent = String(d1);
      $(el, '#ra-v2').textContent = String(d2);
      $(el, '#ra-v3').textContent = String(d3);
      $(el, '#ra-s1').value = String(d1);
      $(el, '#ra-s2').value = String(d2);
      $(el, '#ra-rt1').innerHTML = returnTableHtml(P, [d1, d2, d3]);

      const H = 235, W = fitW(svg, H, 680, 340);
      const narrow = W < 460;
      const L = 36, Rt = 16, T = 30, B = 38;
      const ymax = Math.max(sol.z, ev.total) * 1.16;
      const Y = (v) => H - B - (v / ymax) * (H - T - B);
      const cols = [
        { lbl: narrow ? 'Yat. 1' : 'Yatırım 1', val: ev.r1, sub: `d₁=${d1}`, col: 'var(--c-conf)' },
        { lbl: narrow ? 'Yat. 2' : 'Yatırım 2', val: ev.r2, sub: `d₂=${d2}`, col: 'var(--c-var)' },
        { lbl: narrow ? 'Yat. 3' : 'Yatırım 3', val: ev.r3, sub: `d₃=${d3}`, col: 'var(--c-acc)' },
        { lbl: narrow ? 'Toplam' : 'Toplam NPV', val: ev.total, sub: `top=${D}`, col: ev.total === sol.z ? 'var(--good)' : 'var(--acc)' },
      ];
      const cw = (W - L - Rt) / 4;
      const bw = Math.min(54, cw * 0.56);

      let g = '';
      // Yatay ızgara
      const step = ymax > 50 ? 20 : ymax > 25 ? 10 : 5;
      for (let yv = 0; yv <= ymax; yv += step) {
        const py = Y(yv);
        if (py < T + 8) continue;
        g += `<line x1="${L}" y1="${py.toFixed(1)}" x2="${W - Rt}" y2="${py.toFixed(1)}" stroke="var(--line)" stroke-width="0.8"/>`;
        g += `<text x="${L - 7}" y="${(py + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11.5px">${yv}</text>`;
      }
      // Optimum hedef çizgisi
      const yOpt = Y(sol.z);
      g += `<line x1="${L}" y1="${yOpt.toFixed(1)}" x2="${W - Rt}" y2="${yOpt.toFixed(1)}" stroke="var(--good)" stroke-width="1.6" stroke-dasharray="5 4"/>`;
      g += `<text x="${W - Rt}" y="${T - 12}" text-anchor="end" style="fill:var(--good);font-weight:700;font-size:12px">Hedef optimum: ${sol.z}</text>`;
      // Alt eksen
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;

      cols.forEach((c, i) => {
        const cx = L + cw * (i + 0.5);
        const top = Y(c.val);
        const h = Math.max(0, H - B - top);
        g += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${c.col}" opacity="0.85"/>`;
        const valY = Math.max(T + 4, top - 7);
        g += `<text x="${cx.toFixed(1)}" y="${valY.toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--ink);font-family:var(--mono);font-weight:700;font-size:12px">${c.val}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${H - B + 17}" text-anchor="middle" style="fill:var(--ink);font-weight:600;font-size:12px">${c.lbl}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${H - B + 32}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${c.sub}</text>`;
      });
      svg.innerHTML = g;

      const isOpt = ev.total === sol.z;
      $(el, '#ra-k1').innerHTML = `
        <div><div class="k">Dağıtım (d₁, d₂, d₃)</div><div class="v">(${d1}, ${d2}, ${d3})</div></div>
        <div><div class="k">Toplam NPV (${unit})</div><div class="v ${isOpt ? 'hi' : 'ac'}">${ev.total}</div></div>
        <div><div class="k">Hedef optimum</div><div class="v">${sol.z}</div></div>
        <div><div class="k">Fark</div><div class="v ${isOpt ? 'hi' : ''}">${isOpt ? '0 ✓' : dec(ev.total - sol.z, 0)}</div></div>`;

      const fb = $(el, '#ra-fb1');
      if (isOpt) {
        fb.className = 'w-fb ok';
        fb.innerHTML = `✓ Optimuma ulaştın! (${d1}, ${d2}, ${d3}) dağılımı ${ev.r1} + ${ev.r2} + ${ev.r3} = <b>${sol.z}</b> veriyor.${P.notes ? ' İlk 1 birimlerin yüksek sabit sıçramaları (+7 ve +5) yüzünden 2. ve 3. yatırıma 1\'er birim ayırmak tüm parayı 1. yatırıma koymaktan (44) daha kârlı.' : ''}`;
      } else {
        fb.className = 'w-fb';
        fb.innerHTML = `${ev.r1} + ${ev.r2} + ${ev.r3} = <b>${ev.total}</b>. Hedef ${sol.z} için farklı bir dağılım dene.`;
      }

      if (isOpt || tries >= 2) {
        $(el, '#ra-out1').innerHTML = `<div class="w-callout"><b>Neden deneme-yanılma yetmez?</b> 3 yatırım ve D = ${D} için toplam <b>${combCount(D)}</b> farklı tam sayı dağılımı var. Yatırım sayısı 10'a ve bütçe 20'ye çıktığında olası dağılım sayısı <b>on milyonu</b> aşar. DP, bütün kombinasyonları denemeden optimumu sistematik biçimde bulur.</div>`;
      }
    }

    $(el, '#ra-s1').addEventListener('input', (e) => {
      d1 = clamp(+e.target.value, 0, D);
      if (d1 + d2 > D) d2 = D - d1;
      tries++;
      draw();
    });
    $(el, '#ra-s2').addEventListener('input', (e) => {
      d2 = clamp(+e.target.value, 0, D);
      if (d1 + d2 > D) d1 = D - d2;
      tries++;
      draw();
    });
    $(el, '#ra-b1all').onclick = () => { d1 = D; d2 = 0; tries++; draw(); };
    $(el, '#ra-b1eq').onclick = () => { d1 = Math.floor(D / 3); d2 = Math.floor(D / 3); tries++; draw(); };
    onResize(el, draw);
    draw();
  }

  /* ---------------- 2 · Neden LP olmaz? */
  function s2(el, sc) {
    const P = sc.main.P, D = P.D;
    let jSel = 0;
    let dSel = 2;

    el.innerHTML = `${kick('Doğrusallık varsayımı')}<h2>Bu problem neden LP ile çözülemez?</h2>
    <p>Kaynak dağıtımını LP ile çözmek için <b>üç varsayım</b> gerekir: (1) kaynak negatif olmayan <b>herhangi reel</b> bir sayı olabilmeli, (2) getiri kaynakla <b>orantılı (proportional)</b> olmalı, (3) toplam getiri tekil getirilerin <b>toplamı (additive)</b> olmalı.</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
        <div class="w-seg" id="ra-seg2" role="group" aria-label="Yatırım seçimi">
          <button type="button" data-j="0" class="on">Yatırım 1</button>
          <button type="button" data-j="1">Yatırım 2</button>
          <button type="button" data-j="2">Yatırım 3</button>
        </div>
        <span class="w-note" id="ra-fn2"></span>
      </div>
      <div class="w-svgwrap"><svg class="w-chart" id="ra-c2" viewBox="0 0 680 245" role="img" aria-label="Gerçek getiri ile orantılı doğru karşılaştırması"></svg></div>
      <label style="display:block;font-size:13.5px;margin-top:6px">Karşılaştırılan yatırım miktarı: <b>d = <span id="ra-vd2">${dSel}</span></b>
        <input type="range" id="ra-sd2" min="1" max="${D}" step="1" value="${dSel}" aria-label="Karşılaştırılan d değeri">
      </label>
      <div class="w-kpi" id="ra-k2"></div>
    </div>
    <div class="ra-model">
      max { r<sub>1</sub>(d<sub>1</sub>) + r<sub>2</sub>(d<sub>2</sub>) + r<sub>3</sub>(d<sub>3</sub>) }<br>
      s.t. &nbsp; d<sub>1</sub> + d<sub>2</sub> + d<sub>3</sub> = ${D}, &nbsp; d<sub>j</sub> ≥ 0 ve tam sayı (j = 1, 2, 3)
    </div>
    <p class="w-note">Not: Ders notunda kısıt "d<sub>j</sub> &gt; 0" yazıyor; r<sub>j</sub>(0) = 0 tanımlandığı ve 0 yatırıma izin verildiği için doğrusu <b>d<sub>j</sub> ≥ 0</b>. Ayrıca notlar belirtir: r<sub>j</sub>(d<sub>j</sub>) doğrusal (lineer) olsaydı bu bir <b>knapsack</b> problemi olurdu.</p>
    <div id="ra-q2"></div>`;

    const svg = $(el, '#ra-c2');

    function draw() {
      const pc = propCheck(P, jSel, dSel);
      $(el, '#ra-vd2').textContent = String(dSel);
      $(el, '#ra-fn2').innerHTML = P.affine
        ? `r<sub>${jSel + 1}</sub>(d) = ${P.affine[jSel][0]}d + ${P.affine[jSel][1]} (d &gt; 0), r(0) = 0`
        : `r<sub>${jSel + 1}</sub>(0..${D}) = ${P.r[jSel].join(', ')}`;

      const H = 245, W = fitW(svg, H, 680, 340);
      const narrow = W < 460;
      const L = 40, Rt = 20, T = 34, B = 36;
      const maxProp = D * P.r[jSel][1];
      const ymax = Math.max(maxProp, P.r[jSel][D]) * 1.12;
      const X = (v) => L + (v / D) * (W - L - Rt);
      const Y = (v) => H - B - (v / ymax) * (H - T - B);

      let g = '';
      // Lejant (üstte çakışmasız)
      g += `<line x1="${L}" y1="14" x2="${L + 18}" y2="14" stroke="var(--bad)" stroke-width="2" stroke-dasharray="4 3"/>`;
      g += `<text x="${L + 23}" y="18" style="fill:var(--bad);font-weight:600;font-size:11.5px">${narrow ? 'Orantılı' : 'Orantılı olsaydı: d·r(1)'}</text>`;
      g += `<line x1="${W - Rt - (narrow ? 120 : 148)}" y1="14" x2="${W - Rt - (narrow ? 102 : 130)}" y2="14" stroke="var(--acc)" stroke-width="2.5"/>`;
      g += `<text x="${W - Rt - (narrow ? 97 : 125)}" y="18" style="fill:var(--acc);font-weight:600;font-size:11.5px">Gerçek r${jSel + 1}(d)</text>`;

      // Izgara
      const step = ymax > 50 ? 20 : ymax > 25 ? 10 : 5;
      for (let yv = 0; yv <= ymax; yv += step) {
        const py = Y(yv);
        if (py < T) continue;
        g += `<line x1="${L}" y1="${py.toFixed(1)}" x2="${W - Rt}" y2="${py.toFixed(1)}" stroke="var(--line)" stroke-width="0.8"/>`;
        g += `<text x="${L - 7}" y="${(py + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11.5px">${yv}</text>`;
      }
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      for (let dv = 0; dv <= D; dv++) {
        g += `<line x1="${X(dv).toFixed(1)}" y1="${H - B}" x2="${X(dv).toFixed(1)}" y2="${H - B + 5}" stroke="var(--ink)"/>`;
        g += `<text x="${X(dv).toFixed(1)}" y="${H - B + 19}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${dv}</text>`;
      }

      // Orantılı kesikli doğru
      g += `<line x1="${X(0).toFixed(1)}" y1="${Y(0).toFixed(1)}" x2="${X(D).toFixed(1)}" y2="${Y(maxProp).toFixed(1)}" stroke="var(--bad)" stroke-width="2" stroke-dasharray="5 4"/>`;
      // Gerçek getiri: d=0 noktası ve d=1..D kırık çizgisi (sıçramayı göstermek için 0→1 kesikli)
      g += `<line x1="${X(0).toFixed(1)}" y1="${Y(0).toFixed(1)}" x2="${X(1).toFixed(1)}" y2="${Y(P.r[jSel][1]).toFixed(1)}" stroke="var(--acc)" stroke-width="1.6" stroke-dasharray="2 3" opacity="0.7"/>`;
      const pts = [];
      for (let dv = 1; dv <= D; dv++) pts.push(`${X(dv).toFixed(1)},${Y(P.r[jSel][dv]).toFixed(1)}`);
      g += `<polyline points="${pts.join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2.5"/>`;
      for (let dv = 0; dv <= D; dv++) {
        g += `<circle cx="${X(dv).toFixed(1)}" cy="${Y(P.r[jSel][dv]).toFixed(1)}" r="${dv === dSel ? 5.5 : 3.5}" fill="${dv === dSel ? 'var(--acc)' : 'var(--card)'}" stroke="var(--acc)" stroke-width="2"/>`;
      }

      // Seçili d için fark vurgusu
      const px = X(dSel), yAct = Y(pc.actual), yPrp = Y(pc.prop);
      if (!pc.proportional) {
        g += `<line x1="${px.toFixed(1)}" y1="${yAct.toFixed(1)}" x2="${px.toFixed(1)}" y2="${yPrp.toFixed(1)}" stroke="var(--warn)" stroke-width="3"/>`;
        g += `<circle cx="${px.toFixed(1)}" cy="${yPrp.toFixed(1)}" r="4.5" fill="var(--bad)" stroke="var(--card)" stroke-width="1.5"/>`;
      }
      svg.innerHTML = g;

      $(el, '#ra-k2').innerHTML = `
        <div><div class="k">Gerçek r<sub>${jSel + 1}</sub>(${dSel})</div><div class="v ac">${pc.actual}</div></div>
        <div><div class="k">Orantılı olsaydı: ${dSel} · r<sub>${jSel + 1}</sub>(1)</div><div class="v ${pc.proportional ? '' : 'bad'}">${pc.prop}</div></div>
        <div><div class="k">Sonuç</div><div class="v ${pc.proportional ? 'hi' : 'bad'}">${pc.proportional ? 'd = 1\'de çakışır' : `${pc.actual} ≠ ${pc.prop}`}</div></div>`;
    }

    $(el, '#ra-seg2').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      jSel = +b.dataset.j;
      $(el, '#ra-seg2').querySelectorAll('button').forEach((x) => x.classList.toggle('on', +x.dataset.j === jSel));
      draw();
    }));
    $(el, '#ra-sd2').addEventListener('input', (e) => { dSel = clamp(+e.target.value, 1, D); draw(); });
    mountMcq($(el, '#ra-q2'), sc.step2Q);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 3 · Stage, state ve recursion */
  function s3(el, sc) {
    const P = sc.main.P, D = P.D;
    const PARTS = {
      ft: {
        cls: 'w-conf',
        txt: `<b>f<sub>t</sub>(d<sub>t</sub>):</b> Elde d<sub>t</sub> birim para varken bunu <b>t, t+1, …, 3</b> numaralı yatırımlara dağıtarak elde edilebilecek <b>maksimum NPV</b>.`,
      },
      rt: {
        cls: 'w-acc',
        txt: `<b>r<sub>t</sub>(x<sub>t</sub>):</b> t numaralı yatırıma x<sub>t</sub> birim koymanın anlık getirisi. Örneğin yatırım 2'ye 1 birim konunca r<sub>2</sub>(1) = ${P.r[1][1]}.`,
      },
      nxt: {
        cls: 'w-var',
        txt: `<b>f<sub>t+1</sub>(d<sub>t</sub> − x<sub>t</sub>):</b> t'ye x<sub>t</sub> ayrıldıktan sonra <b>kalan</b> d<sub>t</sub> − x<sub>t</sub> birimin t+1, …, 3 yatırımlarında getireceği en iyi toplam NPV (principle of optimality).`,
      },
      dom: {
        cls: 'w-ok',
        txt: `<b>0 ≤ x<sub>t</sub> ≤ d<sub>t</sub>:</b> Eldeki paradan fazlası yatırılamaz ve x<sub>t</sub> tam sayı olmalıdır. Son aşamadan sonra ek getiri yok: <b>f<sub>4</sub>(d) = 0</b>.`,
      },
    };
    let active = 'ft';

    el.innerHTML = `${kick('Modelin parçaları')}<h2>Zaman yok: stage burada yatırım numarası</h2>
    <p>Network (6.2) ve inventory (6.4) problemlerinde stage zamandı. Kaynak dağıtımında <b>zaman yoktur</b>. Notlardaki genel kural yine aynıdır: <i>stage, geriye 1 stage kaldığında problem kolay çözülecek şekilde seçilir.</i></p>
    <div class="w-cards" style="margin:10px 0">
      <div class="w-card"><b>Stage t</b><p class="w-note">Paranın t, t+1, …, 3 numaralı yatırımlara dağıtıldığı durum. Tek yatırım (t = 3) kalınca problem kolaydır.</p></div>
      <div class="w-card"><b>State d<sub>t</sub></b><p class="w-note">Bu yatırımlara ayrılabilecek mevcut para: <b>0, 1, …, ${D}</b>.</p></div>
      <div class="w-card"><b>Decision x<sub>t</sub></b><p class="w-note">t numaralı yatırıma ayrılan tam sayı miktar; optimali <b>x<sub>t</sub>(d<sub>t</sub>)</b>.</p></div>
    </div>
    <div class="w-box">
      <p class="w-note" style="margin-top:0">Recursion formülündeki parçalara tıkla:</p>
      <div class="w-formula ra-formula" id="ra-f3">
        <span class="w-part w-conf on" data-p="ft" role="button" tabindex="0">f<sub>t</sub>(d<sub>t</sub>)</span>
        <span>=</span>
        <span class="w-part w-ok" data-p="dom" role="button" tabindex="0">max<sub>0 ≤ x<sub>t</sub> ≤ d<sub>t</sub></sub></span>
        <span>{</span>
        <span class="w-part w-acc" data-p="rt" role="button" tabindex="0">r<sub>t</sub>(x<sub>t</sub>)</span>
        <span>+</span>
        <span class="w-part w-var" data-p="nxt" role="button" tabindex="0">f<sub>t+1</sub>(d<sub>t</sub> − x<sub>t</sub>)</span>
        <span>}</span>
      </div>
      <div class="ra-fbox" id="ra-f3info">${PARTS[active].txt}</div>
    </div>
    <div id="ra-m3a"></div>
    <div id="ra-m3b"></div>`;

    const sel = (p) => {
      active = p;
      $(el, '#ra-f3').querySelectorAll('.w-part').forEach((s) => s.classList.toggle('on', s.dataset.p === p));
      $(el, '#ra-f3info').innerHTML = PARTS[p].txt;
    };
    $(el, '#ra-f3').querySelectorAll('.w-part').forEach((s) => {
      s.onclick = () => sel(s.dataset.p);
      s.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel(s.dataset.p); } };
    });
    mountMcq($(el, '#ra-m3a'), sc.step3Q[0]);
    mountMcq($(el, '#ra-m3b'), sc.step3Q[1]);
  }

  /* ---------------- 4 · Stage 3 ve Stage 2 */
  function s4(el, sc) {
    const P = sc.main.P, sol = sc.main.sol, D = P.D;
    const dTarget = 3;
    let dPrev = 2;
    let st = { s3: 0, tbl: false, s2: 0 };

    el.innerHTML = `${kick('Geriye doğru hesap · İlk iki aşama')}<h2>Stage 3 trivial, Stage 2 tabloyla kurulur</h2>
    <p>Sondan başa çalışıyoruz. <b>Stage 3</b>'te yalnızca 3. yatırım var; getiri d ile arttığı için eldeki tüm parayı 3. yatırıma koymak optimaldir: <b>f<sub>3</sub>(d) = r<sub>3</sub>(d)</b> ve <b>x<sub>3</sub>(d) = d</b>.</p>
    ${returnTableHtml(P)}
    <div id="ra-s3q1"></div>
    <div id="ra-s3q2"></div>

    <div class="w-box" style="margin-top:14px">
      <p style="margin-top:0"><b>Stage 2 mantığı (önizleme: d<sub>2</sub> = 0, 1, 2):</b> Elde d<sub>2</sub> birim varken x<sub>2</sub> birimi yatırım 2'ye koyarsak toplam <b>r<sub>2</sub>(x<sub>2</sub>) + f<sub>3</sub>(d<sub>2</sub> − x<sub>2</sub>)</b> olur.</p>
      <div class="w-svgwrap"><svg class="w-chart" id="ra-c4" viewBox="0 0 680 215" role="img" aria-label="Stage 2 aday toplamları çubuk grafiği"></svg></div>
      <label style="display:block;font-size:13.5px;margin-top:4px">Önizleme bütçesi: <b>d<sub>2</sub> = <span id="ra-vd4">${dPrev}</span></b>
        <input type="range" id="ra-sd4" min="0" max="2" step="1" value="${dPrev}" aria-label="Stage 2 önizleme bütçesi d2">
      </label>
      <div class="w-note" id="ra-p4info"></div>
    </div>

    <h3 style="margin:14px 0 6px">Şimdi d<sub>2</sub> = ${dTarget} satırlarını doldur</h3>
    <p class="w-note" style="margin-top:0">f<sub>3</sub>(0..${D}) = ${sol.f[3].join(', ')}. Her x<sub>2</sub> için r<sub>2</sub>(x<sub>2</sub>) + f<sub>3</sub>(${dTarget} − x<sub>2</sub>) toplamını hesapla:</p>
    <div id="ra-t4"></div>
    <div id="ra-s2q1"></div>
    <div id="ra-s2q2"></div>
    <div id="ra-s2q3"></div>
    <p class="w-note" id="ra-wait4">Yukarıdaki tablo ve sorular tamamlanınca tüm Stage 2 özet tablosu açılır.</p>
    <div id="ra-sum4" hidden></div>`;

    const svg = $(el, '#ra-c4');

    function drawPrev() {
      $(el, '#ra-vd4').textContent = String(dPrev);
      const cands = sol.cand[2][dPrev];
      const bestV = sol.f[2][dPrev], bestX = sol.x[2][dPrev];
      const H = 215, W = fitW(svg, H, 680, 340);
      const L = 36, Rt = 16, T = 32, B = 34;
      const ymax = Math.max(12, sol.f[2][2] * 1.25);
      const Y = (v) => H - B - (v / ymax) * (H - T - B);
      const n = cands.length;
      const cw = (W - L - Rt) / Math.max(n, 3);
      const bw = Math.min(64, cw * 0.52);
      const xOff = L + ((W - L - Rt) - n * cw) / 2;

      let g = '';
      // Lejant
      g += `<rect x="${L}" y="7" width="11" height="11" rx="2" fill="var(--c-acc)"/>`;
      g += `<text x="${L + 16}" y="17" style="fill:var(--ink);font-size:11.5px;font-weight:600">r₂(x₂)</text>`;
      g += `<rect x="${L + 72}" y="7" width="11" height="11" rx="2" fill="var(--c-var)"/>`;
      g += `<text x="${L + 88}" y="17" style="fill:var(--ink);font-size:11.5px;font-weight:600">f₃(d₂ − x₂)</text>`;

      const step = ymax > 25 ? 10 : 5;
      for (let yv = 0; yv <= ymax; yv += step) {
        const py = Y(yv);
        if (py < T) continue;
        g += `<line x1="${L}" y1="${py.toFixed(1)}" x2="${W - Rt}" y2="${py.toFixed(1)}" stroke="var(--line)" stroke-width="0.8"/>`;
        g += `<text x="${L - 7}" y="${(py + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11.5px">${yv}</text>`;
      }
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;

      cands.forEach((c, i) => {
        const cx = xOff + cw * (i + 0.5);
        const r2v = P.r[1][c.x], f3v = sol.f[3][dPrev - c.x];
        const yBot = Y(0), yMid = Y(r2v), yTop = Y(c.v);
        const isBest = c.x === bestX;
        if (r2v > 0) g += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${yMid.toFixed(1)}" width="${bw.toFixed(1)}" height="${(yBot - yMid).toFixed(1)}" fill="var(--c-acc)" opacity="0.85"/>`;
        if (f3v > 0) g += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${yTop.toFixed(1)}" width="${bw.toFixed(1)}" height="${(yMid - yTop).toFixed(1)}" fill="var(--c-var)" opacity="0.85"/>`;
        if (isBest) g += `<rect x="${(cx - bw / 2 - 2).toFixed(1)}" y="${(yTop - 2).toFixed(1)}" width="${(bw + 4).toFixed(1)}" height="${Math.max(4, yBot - yTop + 4).toFixed(1)}" fill="none" stroke="var(--good)" stroke-width="2.2" rx="4"/>`;
        g += `<text x="${cx.toFixed(1)}" y="${Math.max(T + 4, yTop - 7).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:${isBest ? 'var(--good)' : 'var(--ink)'};font-family:var(--mono);font-weight:700;font-size:12px">${c.v}${isBest ? '*' : ''}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${H - B + 19}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-size:12px">x₂=${c.x}</text>`;
      });
      svg.innerHTML = g;

      $(el, '#ra-p4info').innerHTML = `d<sub>2</sub> = ${dPrev}: ` +
        cands.map((c) => `x<sub>2</sub> = ${c.x} ⇒ ${P.r[1][c.x]} + ${sol.f[3][dPrev - c.x]} = <b>${c.v}${c.x === bestX ? '*' : ''}</b>`).join(' · ') +
        ` ⇒ <b>f<sub>2</sub>(${dPrev}) = ${bestV}</b>, x<sub>2</sub>(${dPrev}) = ${bestX}.`;
    }

    const checkAll = () => {
      if (st.s3 === 2 && st.tbl && st.s2 === 3) {
        const ds = Array.from({ length: D + 1 }, (_, i) => i);
        $(el, '#ra-wait4').hidden = true;
        const box = $(el, '#ra-sum4');
        box.hidden = false;
        box.innerHTML = `<div class="w-callout"><b>Stage 2 tamamlandı.</b> Tüm state değerleri için özet tablo:</div>
        <div class="w-tblwrap"><table class="w-tbl">
          <thead><tr><th>d<sub>2</sub></th>${ds.map((d) => `<th>${d}</th>`).join('')}</tr></thead>
          <tbody>
            <tr><td><b>f<sub>3</sub>(d)</b></td>${ds.map((d) => `<td class="num">${sol.f[3][d]}</td>`).join('')}</tr>
            <tr><td><b>f<sub>2</sub>(d)</b></td>${ds.map((d) => `<td class="num hl">${sol.f[2][d]}</td>`).join('')}</tr>
            <tr><td><b>x<sub>2</sub>(d)</b></td>${ds.map((d) => `<td class="num">${sol.x[2][d]}</td>`).join('')}</tr>
          </tbody>
        </table></div>
        ${P.notes ? '<p class="w-note">Dikkat: Finco\'da d<sub>2</sub> ≥ 1 için hep x<sub>2</sub>(d<sub>2</sub>) = 1 çıkıyor; çünkü yatırım 2\'nin ilk birimi +10 getirirken ek birimleri sadece +3 getiriyor (yatırım 3\'ün +4\'ünden az).</p>' : ''}`;
      }
    };

    const s3sp = stage3Specs(P, sol);
    mountQ($(el, '#ra-s3q1'), s3sp[0], () => { st.s3++; checkAll(); });
    mountQ($(el, '#ra-s3q2'), s3sp[1], () => { st.s3++; checkAll(); });
    mountTable($(el, '#ra-t4'), stage2TableSpec(P, sol, dTarget), () => { st.tbl = true; checkAll(); });
    const s2sp = stage2Specs(P, sol, dTarget);
    s2sp.forEach((sp, i) => mountQ($(el, `#ra-s2q${i + 1}`), sp, () => { st.s2++; checkAll(); }));

    $(el, '#ra-sd4').addEventListener('input', (e) => { dPrev = clamp(+e.target.value, 0, 2); drawPrev(); });
    onResize(el, drawPrev);
    drawPrev();
  }

  /* ---------------- 5 · Stage 1 */
  function s5(el, sc) {
    const P = sc.main.P, sol = sc.main.sol, D = P.D;
    const ds = Array.from({ length: D + 1 }, (_, i) => i);
    const st = { mcq: false, tbl: false, q: 0 };

    el.innerHTML = `${kick('Geriye doğru hesap · Son aşama')}<h2>Stage 1: Yalnızca d<sub>1</sub> = ${D} gerekir</h2>
    <div id="ra-m5"></div>
    <p>Stage 2 özetini ve r<sub>1</sub>(x<sub>1</sub>) getirilerini kullanarak <b>f<sub>1</sub>(${D}) = max { r<sub>1</sub>(x<sub>1</sub>) + f<sub>2</sub>(${D} − x<sub>1</sub>) }</b> tablosunu tamamla (ilk iki satır örnek olarak verildi):</p>
    <div class="w-tblwrap" style="margin-bottom:10px"><table class="w-tbl">
      <thead><tr><th>d</th>${ds.map((d) => `<th>${d}</th>`).join('')}</tr></thead>
      <tbody>
        <tr><td><b>r<sub>1</sub>(d)</b></td>${ds.map((d) => `<td class="num">${P.r[0][d]}</td>`).join('')}</tr>
        <tr><td><b>f<sub>2</sub>(d)</b></td>${ds.map((d) => `<td class="num">${sol.f[2][d]}</td>`).join('')}</tr>
      </tbody>
    </table></div>
    <div id="ra-t5"></div>
    <div id="ra-q5a"></div>
    <div id="ra-q5b"></div>
    <p class="w-note" id="ra-wait5">Tablo ve iki soru doğru cevaplanınca Stage 1 karşılaştırma grafiği açılır.</p>
    <div id="ra-done5" hidden>
      <div class="w-box">
        <div class="w-svgwrap"><svg class="w-chart" id="ra-c5" viewBox="0 0 680 215" role="img" aria-label="Stage 1 tüm x1 adayları için toplam NPV grafiği"></svg></div>
      </div>
      <div class="w-callout"><b>Stage 1 tamamlandı.</b> Maksimum toplam NPV <b>f<sub>1</sub>(${D}) = ${sol.z}</b> ve yatırım 1'e ayrılacak optimal miktar <b>x<sub>1</sub>(${D}) = ${sol.x[1][D]}</b>.</div>
    </div>`;

    function drawChart() {
      const svg = $(el, '#ra-c5');
      if (!svg || $(el, '#ra-done5').hidden) return;
      const cands = sol.cand[1][D];
      const bestX = sol.x[1][D];
      const H = 215, W = fitW(svg, H, 680, 340);
      const L = 36, Rt = 14, T = 32, B = 34;
      const ymax = sol.z * 1.22;
      const Y = (v) => H - B - (v / ymax) * (H - T - B);
      const cw = (W - L - Rt) / cands.length;
      const bw = Math.min(44, cw * 0.62);

      let g = '';
      g += `<rect x="${L}" y="7" width="11" height="11" rx="2" fill="var(--c-conf)"/>`;
      g += `<text x="${L + 16}" y="17" style="fill:var(--ink);font-size:11.5px;font-weight:600">r₁(x₁)</text>`;
      g += `<rect x="${L + 72}" y="7" width="11" height="11" rx="2" fill="var(--c-var)"/>`;
      g += `<text x="${L + 88}" y="17" style="fill:var(--ink);font-size:11.5px;font-weight:600">f₂(${D} − x₁)</text>`;

      const step = ymax > 50 ? 20 : 10;
      for (let yv = 0; yv <= ymax; yv += step) {
        const py = Y(yv);
        if (py < T) continue;
        g += `<line x1="${L}" y1="${py.toFixed(1)}" x2="${W - Rt}" y2="${py.toFixed(1)}" stroke="var(--line)" stroke-width="0.8"/>`;
        g += `<text x="${L - 7}" y="${(py + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11.5px">${yv}</text>`;
      }
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;

      cands.forEach((c, i) => {
        const cx = L + cw * (i + 0.5);
        const r1v = P.r[0][c.x], f2v = sol.f[2][D - c.x];
        const yBot = Y(0), yMid = Y(r1v), yTop = Y(c.v);
        const isBest = c.x === bestX;
        if (r1v > 0) g += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${yMid.toFixed(1)}" width="${bw.toFixed(1)}" height="${(yBot - yMid).toFixed(1)}" fill="var(--c-conf)" opacity="0.85"/>`;
        if (f2v > 0) g += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${yTop.toFixed(1)}" width="${bw.toFixed(1)}" height="${(yMid - yTop).toFixed(1)}" fill="var(--c-var)" opacity="0.85"/>`;
        if (isBest) g += `<rect x="${(cx - bw / 2 - 2).toFixed(1)}" y="${(yTop - 2).toFixed(1)}" width="${(bw + 4).toFixed(1)}" height="${Math.max(4, yBot - yTop + 4).toFixed(1)}" fill="none" stroke="var(--good)" stroke-width="2.2" rx="4"/>`;
        g += `<text x="${cx.toFixed(1)}" y="${Math.max(T + 4, yTop - 7).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:${isBest ? 'var(--good)' : 'var(--ink)'};font-family:var(--mono);font-weight:700;font-size:12px">${c.v}${isBest ? '*' : ''}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${H - B + 19}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-size:12px">${c.x}</text>`;
      });
      svg.innerHTML = g;
    }

    const upd = () => {
      if (st.tbl && st.q === 2) {
        $(el, '#ra-wait5').hidden = true;
        $(el, '#ra-done5').hidden = false;
        drawChart();
      }
    };

    mountMcq($(el, '#ra-m5'), sc.step5Q, null, () => { st.mcq = true; upd(); });
    mountTable($(el, '#ra-t5'), stage1TableSpec(P, sol), () => { st.tbl = true; upd(); });
    const s1sp = stage1Specs(P, sol);
    mountQ($(el, '#ra-q5a'), s1sp[0], () => { st.q++; upd(); });
    mountQ($(el, '#ra-q5b'), s1sp[1], () => { st.q++; upd(); });
    onResize(el, drawChart);
  }

  /* ---------------- 6 · İleri izle (Retrace) */
  function s6(el, sc) {
    const P = sc.main.P, sol = sc.main.sol, D = P.D;
    const [a1, a2, a3] = sol.alloc;
    const rem1 = D - a1;
    const ds = Array.from({ length: D + 1 }, (_, i) => i);
    const done = [false, false, false, false];

    el.innerHTML = `${kick('Optimal politikayı okuma')}<h2>Geriye çözdük, şimdi ileriye doğru izle</h2>
    <p>f<sub>1</sub>(${D}) = <b>${sol.z}</b> maksimum toplam NPV değerini verir. Her yatırıma ne kadar koyacağımızı bulmak için <b>x<sub>t</sub>(d)</b> karar tablosunu Stage 1'den Stage 3'e doğru (<b>retrace</b>) okuruz.</p>
    <div class="w-tblwrap"><table class="w-tbl">
      <thead><tr><th>d</th>${ds.map((d) => `<th>${d}</th>`).join('')}</tr></thead>
      <tbody>
        <tr><td><b>x<sub>1</sub>(d)</b></td>${ds.map((d) => `<td class="num">${d === D ? sol.x[1][D] : '—'}</td>`).join('')}</tr>
        <tr><td><b>x<sub>2</sub>(d)</b></td>${ds.map((d) => `<td class="num">${sol.x[2][d]}</td>`).join('')}</tr>
        <tr><td><b>x<sub>3</sub>(d)</b></td>${ds.map((d) => `<td class="num">${sol.x[3][d]}</td>`).join('')}</tr>
      </tbody>
    </table></div>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="ra-c6" viewBox="0 0 680 150" role="img" aria-label="İleri izleme bütçe akış şeması"></svg></div>
    </div>
    <div id="ra-r6a"></div>
    <p class="w-note" id="ra-w6b">Kalan bütçe ve yatırım 2 soruları, 1. adım doğru cevaplanınca açılır.</p>
    <div id="ra-p6b" hidden>
      <div id="ra-r6b"></div>
      <div id="ra-r6c"></div>
    </div>
    <p class="w-note" id="ra-w6d" hidden>Yatırım 3 sorusu, yatırım 2 adımı tamamlanınca açılır.</p>
    <div id="ra-p6d" hidden>
      <div id="ra-r6d"></div>
    </div>
    <div id="ra-done6"></div>`;

    const svg = $(el, '#ra-c6');

    function drawFlow() {
      const H = 150, W = fitW(svg, H, 680, 340);
      const narrow = W < 460;
      const pad = narrow ? 8 : 18;
      const gap = narrow ? 22 : 46;
      const bw = (W - 2 * pad - 2 * gap) / 3;
      const bh = 86, y0 = 32;
      const stages = [
        {
          title: narrow ? 'Yatırım 1' : 'Stage 1 · Yatırım 1',
          inTxt: `d₁ = ${D}`,
          decTxt: done[0] ? `x₁ = ${a1}` : 'x₁ = ?',
          retTxt: done[0] ? `r₁ = ${P.r[0][a1]}` : 'r₁ = ?',
          ok: done[0],
        },
        {
          title: narrow ? 'Yatırım 2' : 'Stage 2 · Yatırım 2',
          inTxt: done[1] ? `d₂ = ${rem1}` : 'd₂ = ?',
          decTxt: done[2] ? `x₂ = ${a2}` : 'x₂ = ?',
          retTxt: done[2] ? `r₂ = ${P.r[1][a2]}` : 'r₂ = ?',
          ok: done[2],
        },
        {
          title: narrow ? 'Yatırım 3' : 'Stage 3 · Yatırım 3',
          inTxt: done[3] ? `d₃ = ${a3}` : 'd₃ = ?',
          decTxt: done[3] ? `x₃ = ${a3}` : 'x₃ = ?',
          retTxt: done[3] ? `r₃ = ${P.r[2][a3]}` : 'r₃ = ?',
          ok: done[3],
        },
      ];

      let g = `<defs><marker id="ra-arr6" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L9 5L0 9z" fill="var(--acc)"/></marker></defs>`;
      stages.forEach((s, i) => {
        const x = pad + i * (bw + gap);
        const cx = x + bw / 2;
        g += `<rect x="${x.toFixed(1)}" y="${y0}" width="${bw.toFixed(1)}" height="${bh}" rx="10" fill="${s.ok ? 'var(--good-soft)' : 'var(--bg)'}" stroke="${s.ok ? 'var(--good)' : 'var(--line)'}" stroke-width="${s.ok ? 2 : 1.4}"/>`;
        g += `<text x="${cx.toFixed(1)}" y="${y0 - 9}" text-anchor="middle" style="fill:var(--ink);font-weight:700;font-size:12px">${s.title}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${y0 + 24}" text-anchor="middle" style="fill:var(--muted);font-family:var(--mono);font-size:11.5px">${s.inTxt}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${y0 + 49}" text-anchor="middle" style="fill:${s.ok ? 'var(--good)' : 'var(--acc)'};font-family:var(--mono);font-weight:700;font-size:13px">${s.decTxt}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${y0 + 72}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-size:11.5px">${s.retTxt}</text>`;
        if (i < 2) {
          const ax1 = x + bw + 3, ax2 = x + bw + gap - 4, ay = y0 + bh / 2;
          g += `<line x1="${ax1.toFixed(1)}" y1="${ay}" x2="${ax2.toFixed(1)}" y2="${ay}" stroke="var(--acc)" stroke-width="2" marker-end="url(#ra-arr6)"/>`;
          const kTxt = i === 0 ? (done[1] ? String(rem1) : '?') : (done[3] ? String(a3) : '?');
          g += `<text x="${((ax1 + ax2) / 2).toFixed(1)}" y="${ay - 10}" text-anchor="middle" style="fill:var(--acc);font-family:var(--mono);font-weight:700;font-size:11.5px">${kTxt}</text>`;
        }
      });
      svg.innerHTML = g;
    }

    const upd = () => {
      $(el, '#ra-p6b').hidden = !done[0];
      $(el, '#ra-w6b').hidden = done[0];
      const stage2Done = done[1] && done[2];
      $(el, '#ra-w6d').hidden = !done[0] || stage2Done;
      $(el, '#ra-p6d').hidden = !stage2Done;
      drawFlow();
      if (done.every(Boolean)) {
        const u = P.notes ? ' bin $' : ' birim';
        $(el, '#ra-done6').innerHTML = `<div class="w-callout"><b>Optimal dağıtım tamam: (${a1}, ${a2}, ${a3}).</b> Doğrulama: r<sub>1</sub>(${a1}) + r<sub>2</sub>(${a2}) + r<sub>3</sub>(${a3}) = ${P.r[0][a1]} + ${P.r[1][a2]} + ${P.r[2][a3]} = <b>${sol.z}${u}</b> = f<sub>1</sub>(${D}) ✓.</div>`;
      }
    };

    const specs = retraceSpecs(P, sol);
    mountQ($(el, '#ra-r6a'), specs[0], () => { done[0] = true; upd(); });
    mountQ($(el, '#ra-r6b'), specs[1], () => { done[1] = true; upd(); });
    mountQ($(el, '#ra-r6c'), specs[2], () => { done[2] = true; upd(); });
    mountQ($(el, '#ra-r6d'), specs[3], () => { done[3] = true; upd(); });
    onResize(el, drawFlow);
    upd();
  }

  /* ---------------- 7 · Genelleme 6.5.1 */
  function s7(el, sc) {
    const PARTS = {
      rt: `<b>r<sub>t</sub>(x<sub>t</sub>):</b> Faaliyet t, x<sub>t</sub> düzeyinde yürütülürse elde edilen <b>getiri (benefit)</b>.`,
      gt: `<b>g<sub>t</sub>(x<sub>t</sub>):</b> Faaliyet t'nin x<sub>t</sub> düzeyinde <b>harcadığı kaynak</b>. Finco'da g<sub>t</sub>(x<sub>t</sub>) = x<sub>t</sub> idi; genel modelde her birim farklı kaynak (ağırlık, maliyet, saat) tüketebilir.`,
      rem: `<b>d − g<sub>t</sub>(x<sub>t</sub>):</b> Faaliyet t'den sonra kalan kaynak. Sonraki faaliyetler (t+1, …, T) bu kalan kaynakla en iyi biçimde değerlendirilir.`,
      con: `<b>g<sub>t</sub>(x<sub>t</sub>) ≤ d, x<sub>t</sub> ∈ {0, 1, 2, …}:</b> Harcanan kaynak mevcut kaynağı aşamaz; son aşamadan sonra f<sub>T+1</sub>(d) = 0.`,
    };
    let solved = [false, false, false, false];

    el.innerHTML = `${kick('Genel kaynak dağıtımı')}<h2>Her birim aynı kaynağı harcamıyorsa: g<sub>t</sub>(x<sub>t</sub>)</h2>
    <p>Bölüm <b>6.5.1</b>'de toplam <b>w</b> birim kaynak <b>T</b> faaliyete dağıtılır. Faaliyet t, negatif olmayan tam sayı <b>x<sub>t</sub></b> düzeyinde seçilirse <b>g<sub>t</sub>(x<sub>t</sub>)</b> kaynak harcar ve <b>r<sub>t</sub>(x<sub>t</sub>)</b> getiri sağlar:</p>
    <div class="ra-model">
      (6) &nbsp; max Σ<sub>t=1..T</sub> r<sub>t</sub>(x<sub>t</sub>) &nbsp;&nbsp; s.t. &nbsp; Σ<sub>t=1..T</sub> g<sub>t</sub>(x<sub>t</sub>) ≤ w, &nbsp; x<sub>t</sub> ∈ {0, 1, 2, …}<br>
      (7) &nbsp; f<sub>T+1</sub>(d) = 0, &nbsp;&nbsp; f<sub>t</sub>(d) = max<sub>g<sub>t</sub>(x<sub>t</sub>) ≤ d</sub> { r<sub>t</sub>(x<sub>t</sub>) + f<sub>t+1</sub>(d − g<sub>t</sub>(x<sub>t</sub>)) }
    </div>
    <div class="w-box">
      <p class="w-note" style="margin-top:0">Genel recursion'daki parçalara tıkla:</p>
      <div class="w-formula ra-formula" id="ra-f7">
        <span>f<sub>t</sub>(d) =</span>
        <span class="w-part w-ok" data-p="con" role="button" tabindex="0">max<sub>g<sub>t</sub>(x<sub>t</sub>) ≤ d</sub></span>
        <span>{</span>
        <span class="w-part w-acc on" data-p="rt" role="button" tabindex="0">r<sub>t</sub>(x<sub>t</sub>)</span>
        <span>+ f<sub>t+1</sub>(</span>
        <span class="w-part w-var" data-p="rem" role="button" tabindex="0">d − <span class="w-part w-conf" data-p="gt" role="button" tabindex="0">g<sub>t</sub>(x<sub>t</sub>)</span></span>
        <span>) }</span>
      </div>
      <div class="ra-fbox" id="ra-f7info">${PARTS.rt}</div>
    </div>
    <h3 style="margin:14px 0 6px">Notlardaki 4 uygulamayı eşleştir</h3>
    <p class="w-note" style="margin-top:0">Ders notundaki (s. 98) dört yorum için r<sub>t</sub>(x<sub>t</sub>), g<sub>t</sub>(x<sub>t</sub>) ve w bileşenlerini eşle:</p>
    <div id="ra-g7a"></div>
    <div id="ra-g7b"></div>
    <div id="ra-g7c"></div>
    <div id="ra-g7d"></div>
    <p class="w-note" id="ra-w7">Dört eşleştirme de doğru yapılınca ders notunun tam özet tablosu açılır.</p>
    <div id="ra-done7" hidden></div>`;

    const sel = (p) => {
      $(el, '#ra-f7').querySelectorAll('.w-part').forEach((s) => s.classList.toggle('on', s.dataset.p === p));
      $(el, '#ra-f7info').innerHTML = PARTS[p];
    };
    $(el, '#ra-f7').querySelectorAll('.w-part').forEach((s) => {
      s.onclick = (e) => { e.stopPropagation(); sel(s.dataset.p); };
      s.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); sel(s.dataset.p); } };
    });

    const check = () => {
      if (solved.every(Boolean)) {
        $(el, '#ra-w7').hidden = true;
        const box = $(el, '#ra-done7');
        box.hidden = false;
        box.innerHTML = `<div class="w-callout"><b>6.5.1 özet tablosu tamamlandı.</b> Sonraki konu olan <b>6.5.2 Knapsack</b>, tam olarak bu modelin doğrusal özel hâlidir (r<sub>t</sub> = b<sub>t</sub>x<sub>t</sub>, g<sub>t</sub> = w<sub>t</sub>x<sub>t</sub>).</div>
        <div class="w-tblwrap"><table class="w-tbl">
          <thead><tr><th>Uygulama</th><th>r<sub>t</sub>(x<sub>t</sub>) (getiri)</th><th>g<sub>t</sub>(x<sub>t</sub>) (harcanan kaynak)</th><th>w (toplam kaynak)</th></tr></thead>
          <tbody>${GEN651_ROWS.map((row) => `<tr><td><b>${row.name}</b></td><td>${row.r}</td><td>${row.g}</td><td>${row.w}</td></tr>`).join('')}</tbody>
        </table></div>`;
      }
    };

    ['#ra-g7a', '#ra-g7b', '#ra-g7c', '#ra-g7d'].forEach((id, i) => {
      mountMcq($(el, id), sc.genQ[i], null, () => { solved[i] = true; check(); });
    });
  }

  /* ---------------- 8 · Sıra sende */
  function s8(el, sc) {
    const T = sc.turn, P = T.P, sol = T.sol, D = P.D;
    const [a1, a2, a3] = sol.alloc;
    const st = { tbl: false, s1: 0, ret: 0 };

    el.innerHTML = `${kick(P.notInNotes ? 'Sıra sende · Yeni tablo (notlarda yok)' : 'Sıra sende · Yeni sayılar')}<h2>Baştan sona kendin çöz</h2>
    <div class="w-quote">Toplam <b>D = ${D} birim</b> kaynak 3 yatırıma tam sayı olarak dağıtılacak. Maksimum toplam getiriyi ve optimal dağıtımı bul.${P.notInNotes ? ' <span class="w-note">(notlarda yok)</span>' : ''}</div>
    ${P.affine ? `<p class="w-note">${affineText(P)}</p>` : ''}
    ${returnTableHtml(P)}

    <h3 style="margin:14px 0 6px">1) Stage 3 ve Stage 2 tablosunu doldur</h3>
    <p class="w-note" style="margin-top:0">f<sub>3</sub>(d) = r<sub>3</sub>(d) sütunu hazır. Her d = 1, …, ${D} için f<sub>2</sub>(d) = max{ r<sub>2</sub>(x) + f<sub>3</sub>(d − x) } ve x<sub>2</sub>(d) değerlerini yaz:</p>
    <div id="ra-t8"></div>

    <p class="w-note" id="ra-w8a">Stage 1 soruları, Stage 2 tablosu doğru tamamlanınca açılır.</p>
    <div id="ra-p8a" hidden>
      <h3 style="margin:14px 0 6px">2) Stage 1</h3>
      <div id="ra-q8a"></div>
      <div id="ra-q8b"></div>
    </div>

    <p class="w-note" id="ra-w8b" hidden>İleri izleme (retrace) soruları, Stage 1 doğru cevaplanınca açılır.</p>
    <div id="ra-p8b" hidden>
      <h3 style="margin:14px 0 6px">3) İleri izle: optimal dağıtım</h3>
      <div id="ra-q8c"></div>
      <div id="ra-q8d"></div>
      <div id="ra-q8e"></div>
    </div>
    <div id="ra-done8"></div>`;

    const upd = () => {
      $(el, '#ra-p8a').hidden = !st.tbl;
      $(el, '#ra-w8a').hidden = st.tbl;
      const s1Done = st.s1 === 2;
      $(el, '#ra-w8b').hidden = !st.tbl || s1Done;
      $(el, '#ra-p8b').hidden = !(st.tbl && s1Done);
      if (st.tbl && s1Done && st.ret === 3) {
        $(el, '#ra-done8').innerHTML = `<div class="w-callout"><b>Çözüm tamam.</b> Optimal dağıtım <b>(${a1}, ${a2}, ${a3})</b>; kontrol: r<sub>1</sub>(${a1}) + r<sub>2</sub>(${a2}) + r<sub>3</sub>(${a3}) = ${P.r[0][a1]} + ${P.r[1][a2]} + ${P.r[2][a3]} = <b>${sol.z}</b> = f<sub>1</sub>(${D}) ✓.</div>`;
      }
    };

    mountTable($(el, '#ra-t8'), turnTableSpec(T), () => { st.tbl = true; upd(); });
    const s1sp = turnStage1Specs(T);
    mountQ($(el, '#ra-q8a'), s1sp[0], () => { st.s1++; upd(); });
    mountQ($(el, '#ra-q8b'), s1sp[1], () => { st.s1++; upd(); });
    const rsp = turnRetraceSpecs(T);
    mountQ($(el, '#ra-q8c'), rsp[0], () => { st.ret++; upd(); });
    mountQ($(el, '#ra-q8d'), rsp[1], () => { st.ret++; upd(); });
    mountQ($(el, '#ra-q8e'), rsp[2], () => { st.ret++; upd(); });
    upd();
  }

  /* ---------------- 9 · Özet ve tuzak testi */
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 5 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Varsayımları ve sınır değerlerini kontrol et:</b> Getiriler orantısız veya kararlar tam sayıysa LP olmaz; toplanabilirlik (additivity) ve sonlu karar kümesi varsa DP uygundur. <b>r<sub>j</sub>(0) = 0</b> kuralına dikkat et (sabit terim yalnız d &gt; 0 için eklenir).</li>
      <li><b>Stage, state ve recursion'ı yaz:</b> Stage t = t, …, T faaliyetleri (zaman yok); state d = kalan kaynak; <b>f<sub>t</sub>(d) = max { r<sub>t</sub>(x<sub>t</sub>) + f<sub>t+1</sub>(d − x<sub>t</sub>) }</b> (genel hâlde d − g<sub>t</sub>(x<sub>t</sub>), f<sub>T+1</sub> = 0).</li>
      <li><b>Sondan başa hesapla:</b> Son stage'de artan getiride tüm kaynak verilir: f<sub>T</sub>(d) = r<sub>T</sub>(d), x<sub>T</sub>(d) = d. Ardından f<sub>T−1</sub>, …, f<sub>2</sub> tablolarını tüm d = 0, …, D için doldur.</li>
      <li><b>Stage 1'de yalnız başlangıç kaynağını hesapla:</b> Toplam bütçe D belli olduğundan yalnızca <b>f<sub>1</sub>(D)</b> ve <b>x<sub>1</sub>(D)</b> gerekir.</li>
      <li><b>İleriye doğru izle (retrace) ve doğrula:</b> x<sub>1</sub>(D) → kalan D − x<sub>1</sub> → x<sub>2</sub>(kalan) → … sırasıyla dağıtımı oku ve Σ r<sub>j</sub>(d<sub>j</sub>) = f<sub>1</sub>(D) kontrolünü yap.</li>
    </ol></div>
    <div id="ra-quiz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/dp-resource">🧮 Resource Allocation alıştırması</a>
      <a class="btn ghost" href="#/t/6.5/kavram">✅ 6.5 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 94–99 (Winston 18.4).</p>`;

    mountQuiz($(el, '#ra-quiz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    K.injectStyle('ra-walk-style', CSS);
    K.mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '6.5',
    title: 'Adım adım: DP – Resource Allocation',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      solve,
      fincoProblem,
      turnSeed0,
      genMain,
      genTurn,
      evalAlloc,
      propCheck,
      combCount,
      GEN651_ROWS,
      step2Mcq,
      step3Mcqs,
      stage3Specs,
      stage2TableSpec,
      stage2Specs,
      stage1Mcq,
      stage1TableSpec,
      stage1Specs,
      retraceSpecs,
      gen651Mcqs,
      turnTableSpec,
      turnStage1Specs,
      turnRetraceSpecs,
      genQuiz,
    },
  });
})();
