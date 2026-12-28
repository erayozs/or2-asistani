/* Adım adım interaktif anlatım — 6.5.2 Knapsack by DP (ders notu s. 99–101, Winston 18.4).
   OR.registerWalk({ topic: '6.5.2', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Example 6.6: W = 10, w = [4, 3, 5], b = [11, 7, 12])
            ve adım 8 için W = 8 ayrı bir örnek (notlarda yok);
   başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar.
   Çözücüler ve üreteç yeniden yazılmaz: OR.drills['dp-knapsack'].{solve, solveG, gen, KNAP_NOTES} çağrı anında kullanılır.
   Saf kısım Node'da test edilir: tests/walk-dp-knapsack.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    dec, clamp, trap, mcq, $, kick,
    mountQ, mountMcq, mountTable, mountQuiz, fitW, onResize, hatchDef,
  } = K;

  // ------------------------------------------------------------------ çözücü / üreteç köprüsü
  const drill = () => OR.drills['dp-knapsack'];
  const solve = (P) => drill().solve(P);
  const solveG = (P) => drill().solveG(P);

  // Ders notu örneği (Example 6.6)
  function notesProblem() {
    const N = drill().KNAP_NOTES;
    return { W: N.W, w: N.w.slice(), b: N.b.slice(), notes: true };
  }

  // Adım 8 varsayılanı (seed 0, notlarda yok): W = 8, her state'te tek optimum, açgözlü yanılır
  function turnSeed0() {
    const P = { W: 8, w: [3, 2, 5], b: [7, 5, 14], notes: false, notInNotes: true };
    return { P, sol: solve(P), solG: solveG(P) };
  }

  // ------------------------------------------------------------------ saf yardımcılar
  function evalPack(P, x1, x2, x3) {
    const counts = [x1, x2, x3];
    const used = counts[0] * P.w[0] + counts[1] * P.w[1] + counts[2] * P.w[2];
    const benefit = counts[0] * P.b[0] + counts[1] * P.b[1] + counts[2] * P.b[2];
    const feasible = counts.every((c) => Number.isInteger(c) && c >= 0) && used <= P.W;
    return { counts, used, rem: P.W - used, benefit, feasible };
  }

  // Fayda/ağırlık oranına göre açgözlü (greedy) doldurma
  function solveGreedy(P) {
    const ratios = [0, 1, 2].map((j) => P.b[j] / P.w[j]);
    const order = [0, 1, 2].sort((a, b) => ratios[b] - ratios[a] || a - b);
    const strictTop = Math.abs(ratios[order[0]] - ratios[order[1]]) > 1e-9;
    let cap = P.W;
    const counts = [0, 0, 0];
    order.forEach((j) => {
      const k = Math.floor(cap / P.w[j]);
      counts[j] = k;
      cap -= k * P.w[j];
    });
    const ev = evalPack(P, counts[0], counts[1], counts[2]);
    return {
      order,
      ratios,
      strictTop,
      counts,
      used: ev.used,
      rem: ev.rem,
      z: ev.benefit,
    };
  }

  // 0-1 knapsack optimumu (Adım 7 karşılaştırması için; 3 eşya = 8 altküme, notlarda yok)
  function solve01(P) {
    let best = -1;
    let counts = [0, 0, 0];
    let used = 0;
    for (let x1 = 0; x1 <= 1; x1++) {
      for (let x2 = 0; x2 <= 1; x2++) {
        for (let x3 = 0; x3 <= 1; x3++) {
          const u = x1 * P.w[0] + x2 * P.w[1] + x3 * P.w[2];
          if (u > P.W) continue;
          const v = x1 * P.b[0] + x2 * P.b[1] + x3 * P.b[2];
          if (v > best) {
            best = v;
            counts = [x1, x2, x3];
            used = u;
          }
        }
      }
    }
    return { counts, used, rem: P.W - used, z: best };
  }

  // Adım 4'te çözülecek zengin Stage 2 state'i dA (< W): varsa tip 2 + tip 3 karışık olan en büyük d
  function pickStage2Target(P, sol) {
    const W = P.W, w2 = P.w[1], w3 = P.w[2];
    for (let d = W - 1; d > w2; d--) {
      const x2 = sol.x[2][d];
      if (x2 >= 1 && d - w2 * x2 >= w3) return d;
    }
    return W - 1;
  }

  // g(w) tablosundan bir ileri/geri izleme yolu (en küçük indeksli optimal j)
  function traceG(P, solG) {
    const steps = [];
    let w = P.W;
    while (solG.arg[w] && solG.arg[w].length) {
      const j = solG.arg[w][0];
      const next = w - P.w[j];
      steps.push({ w, j, wj: P.w[j], bj: P.b[j], next, ties: solG.arg[w].slice() });
      w = next;
    }
    return { steps, rem: w };
  }

  // Ana senaryo (seed > 0): tek optimum, en az 2 eşya tipi aktif, açgözlü kesinlikle kaçırır,
  // x1 >= 1, bir tipten en az 2 adet (0-1 kesinlikle daha düşük), her stage'de en az 2 kopya sığar
  function genMain(rng) {
    for (let tries = 0; tries < 6000; tries++) {
      const Q = drill().gen(rng);
      if (Math.floor(Q.W / Q.w[0]) < 2 || Math.floor(Q.W / Q.w[1]) < 2 || Math.floor(Q.W / Q.w[2]) < 2) continue;
      const sol = solve(Q);
      if (!sol.unique) continue;
      if (sol.counts.filter((c) => c > 0).length < 2) continue;
      if (sol.counts[0] < 1) continue;
      if (!sol.counts.some((c) => c >= 2)) continue;
      const greedy = solveGreedy(Q);
      if (!greedy.strictTop || greedy.z >= sol.z) continue;
      const solG = solveG(Q);
      if (solG.z !== sol.z) continue;
      const opt01 = solve01(Q);
      if (opt01.z >= sol.z) continue;
      const P = Object.assign({ notes: false }, Q);
      return { P, sol, solG, greedy, opt01, dA: pickStage2Target(P, sol) };
    }
    throw new Error('dp-knapsack main scenario generation failed');
  }

  // Sıra sende (seed > 0): kompakt kapasite W ∈ {8, 9}, tek optimum, en az 2 tip aktif
  function genTurn(rng) {
    for (let tries = 0; tries < 6000; tries++) {
      const Q = drill().gen(rng);
      if (Q.W > 9) continue;
      if (Math.floor(Q.W / Q.w[0]) < 2 || Math.floor(Q.W / Q.w[1]) < 2) continue;
      const sol = solve(Q);
      if (!sol.unique) continue;
      if (sol.counts.filter((c) => c > 0).length < 2) continue;
      const solG = solveG(Q);
      if (solG.z !== sol.z) continue;
      return { P: Object.assign({ notes: false, notInNotes: false }, Q), sol, solG };
    }
    throw new Error('dp-knapsack turn scenario generation failed');
  }

  function ratioStr(b, w) {
    const val = b / w;
    const exact = Math.abs(val * 100 - Math.round(val * 100)) < 1e-9;
    return exact ? dec(val, 2) : `≈ ${dec(val, 2)}`;
  }

  function itemsTableHtml(P, counts) {
    const showCnt = Array.isArray(counts);
    return `<div class="w-tblwrap"><table class="w-tbl">
      <thead><tr><th>Eşya tipi (j)</th><th>Ağırlık (w<sub>j</sub>)</th><th>Fayda (b<sub>j</sub>)</th><th>Oran (b<sub>j</sub> ÷ w<sub>j</sub>)</th>${showCnt ? '<th>Seçilen x<sub>j</sub></th>' : ''}</tr></thead>
      <tbody>${[0, 1, 2].map((j) => `<tr>
        <td><b>Tip ${j + 1}</b></td>
        <td class="num">${P.w[j]}</td>
        <td class="num">${P.b[j]}</td>
        <td class="num">${ratioStr(P.b[j], P.w[j])}</td>
        ${showCnt ? `<td class="num${counts[j] > 0 ? ' hl' : ''}">${counts[j]}</td>` : ''}
      </tr>`).join('')}</tbody>
    </table></div>`;
  }

  function packSummaryText(counts) {
    const parts = [0, 1, 2].filter((j) => counts[j] > 0).map((j) => `${counts[j]} adet Tip ${j + 1}`);
    return parts.length ? parts.join(' + ') : 'Boş çanta';
  }

  // ------------------------------------------------------------------ saf soru ve tablo üreteçleri
  function step2Mcqs(P, rs) {
    const [w1, w2] = P.w;
    const [b1, b2] = P.b;
    const q1 = mcq(
      rs,
      `Stage 2'de çantada <b>d</b> birim boş kapasite varken Tip 2 (ağırlık ${w2}, fayda ${b2}) eşyadan <b>x<sub>2</sub></b> adet koyarsak, Stage 3'e kaç birim kapasite kalır?`,
      [
        `d − ${w2}x<sub>2</sub>`,
        `d − x<sub>2</sub>`,
        `d − ${b2}x<sub>2</sub>`,
        `${w2}x<sub>2</sub>`,
      ],
      0,
      `Her Tip 2 eşya ${w2} birim ağırlık kaplar; x<sub>2</sub> adet konunca toplam ${w2}x<sub>2</sub> ağırlık harcanır ve Tip 3 için <b>d − ${w2}x<sub>2</sub></b> kapasite kalır.`,
      {
        1: `x<sub>2</sub> eşya sayısıdır; kalan ağırlığı bulmak için birim ağırlık w<sub>2</sub> = ${w2} ile çarpmalısın.`,
        2: `${b2} eşyanın faydasıdır, ağırlığı değil; kapasiteden toplam ağırlık düşülür.`,
        3: `Bu kullanılan ağırlıktır; bir sonraki stage'e çantada <b>kalan</b> boş ağırlık aktarılır.`,
      },
      { optw: 150 }
    );

    const q2 = mcq(
      rs,
      `Stage 1'de (Tip 1: ağırlık ${w1}, fayda ${b1}) eldeki kapasite d iken, <i>unbounded knapsack</i> probleminde x<sub>1</sub> kararının alabileceği değerler hangisidir?`,
      [
        `x<sub>1</sub> ∈ {0, 1, 2, …} ve ${w1}x<sub>1</sub> ≤ d`,
        `Yalnızca x<sub>1</sub> ∈ {0, 1}`,
        `0 ≤ x<sub>1</sub> ≤ d olan tüm tam sayılar`,
        `x<sub>1</sub> ≥ 0 olan herhangi reel sayı`,
      ],
      0,
      `Unbounded knapsack'te aynı eşyadan birden fazla alınabilir; tek sınır toplam ağırlığın kapasiteyi aşmaması (${w1}x<sub>1</sub> ≤ d) ve adedin negatif olmayan tam sayı olmasıdır.`,
      {
        1: `Bu 0-1 knapsack kısıtıdır (notlarda bu bölümde yok); unbounded knapsack'te aynı tipten birden fazla eşya konabilir.`,
        2: `Her Tip 1 eşya ${w1} ağırlık kaplar; kapasite sınırı eşya adedine değil toplam ağırlığa uygulanır.`,
        3: `Eşyalar bölünemez; x<sub>1</sub> tam sayı olmalıdır (aksi hâlde problem basit bir LP olurdu).`,
      }
    );

    return [q1, q2];
  }

  function stage3Specs(P, sol) {
    const W = P.W, w3 = P.w[2], b3 = P.b[2];
    const dLow = w3 - 1;
    const dMid = w3 + Math.floor(w3 / 2);
    const fW = sol.f[3][W], xW = sol.x[3][W];
    return [
      {
        label: `① d = ${dLow} için f<sub>3</sub>(${dLow}) =`,
        aria: `Stage 3 d=${dLow} için f3 değeri`,
        ans: 0, tol: 1e-6, show: '0',
        sol: `${dLow} &lt; ${w3} olduğu için hiç Tip 3 sığmaz ⇒ x<sub>3</sub>(${dLow}) = 0, f<sub>3</sub>(${dLow}) = 0`,
        ok: `f₃(${dLow}) = 0 (hiç Tip 3 sığmaz).`,
        hint: `Tip 3 ağırlığı ${w3} birim; kapasite ${dLow} iken kaç tane sığar?`,
        traps: [
          trap(0, b3, 1e-6, `Kapasite ${dLow}, tek bir Tip 3 ağırlığından (${w3}) küçük; 1 tane bile sığmaz.`),
          trap(0, dLow, 1e-6, `Bu kapasite d değeri, elde edilen fayda değil.`),
        ].filter(Boolean),
      },
      {
        label: `② d = ${dMid} için f<sub>3</sub>(${dMid}) =`,
        aria: `Stage 3 d=${dMid} için f3 değeri`,
        ans: b3, tol: 1e-6, show: String(b3),
        sol: `⌊${dMid} ÷ ${w3}⌋ = 1 ⇒ f<sub>3</sub>(${dMid}) = ${b3}·1 = ${b3}`,
        ok: `f₃(${dMid}) = ${b3} (1 adet Tip 3 sığar, kalan ${dMid - w3} birim boş kalır).`,
        hint: `Kapasite ${dMid} içine ağırlığı ${w3} olan Tip 3 eşyadan en fazla kaç tam adet sığar?`,
        traps: [
          trap(b3, 1, 1e-6, `Bu eşya adedi x<sub>3</sub>(${dMid}); burada toplam fayda f<sub>3</sub>(${dMid}) soruluyor.`),
          trap(b3, 2 * b3, 1e-6, `2 adet Tip 3 toplam ${2 * w3} ağırlık ister; kapasite ${dMid} yetmez.`),
          trap(b3, (dMid * b3) / w3, 0.05, `Eşya bölünemez; oranla orantılı fayda değil, tam adet ⌊d ÷ w<sub>3</sub>⌋ kullanılır.`),
        ].filter(Boolean),
      },
      {
        label: `③ Tam kapasite d = ${W} için f<sub>3</sub>(${W}) =`,
        aria: `Stage 3 d=${W} için f3 değeri`,
        ans: fW, tol: 1e-6, show: String(fW),
        sol: `⌊${W} ÷ ${w3}⌋ = ${xW} ⇒ f<sub>3</sub>(${W}) = ${b3}·${xW} = ${fW}`,
        ok: `f₃(${W}) = ${fW} (x₃(${W}) = ${xW}).`,
        hint: `d = ${W} içine ağırlığı ${w3} olan Tip 3 eşyadan ⌊${W} ÷ ${w3}⌋ tane sığar; adedi fayda ${b3} ile çarp.`,
        traps: [
          trap(fW, xW, 1e-6, `Bu eşya adedi x<sub>3</sub>(${W}); burada fayda f<sub>3</sub>(${W}) soruluyor.`),
          trap(fW, b3, 1e-6, `d = ${W} kapasiteye 1 taneden fazla Tip 3 sığabiliyor; ⌊${W} ÷ ${w3}⌋ kontrol et.`),
          trap(fW, sol.z, 1e-6, `Stage 3 yalnız Tip 3 eşyaları kullanır; Tip 1 ve Tip 2 henüz devreye girmedi.`),
        ].filter(Boolean),
      },
    ];
  }

  function stage2TableSpec(P, sol, dA) {
    const w2 = P.w[1], b2 = P.b[1];
    const maxK = Math.floor(dA / w2);
    const rows = [];
    for (let k = 0; k <= maxK; k++) {
      const rem = dA - w2 * k;
      const b2k = b2 * k;
      const f3rem = sol.f[3][rem];
      const tot = b2k + f3rem;
      const wrongUnitRem = dA - k >= 0 ? b2k + sol.f[3][dA - k] : -1;
      rows.push([
        String(dA),
        String(k),
        String(b2k),
        String(rem),
        String(f3rem),
        {
          ans: tot,
          tol: 1e-6,
          show: String(tot),
          aria: `Stage 2 d=${dA} x2=${k} toplam fayda`,
          hint: `${b2}·${k} + f₃(${rem}) = ${b2k} + ${f3rem} toplamını yaz.`,
          traps: [
            wrongUnitRem >= 0 ? trap(tot, wrongUnitRem, 1e-6, `Kalan kapasite d − x<sub>2</sub> değil, d − ${w2}x<sub>2</sub> = ${rem} olarak hesaplanır.`) : null,
            trap(tot, b2k, 1e-6, `Sadece Tip 2 faydasını yazdın; kalan ${rem} kapasitenin f<sub>3</sub>(${rem}) faydasını da ekle.`),
            trap(tot, b2k + sol.f[3][dA], 1e-6, `f<sub>3</sub> için tüm d = ${dA} değil, Tip 2 konduktan sonra kalan ${rem} kapasite kullanılır.`),
          ].filter(Boolean),
        },
      ]);
    }
    return {
      head: ['d', 'x<sub>2</sub>', `${b2}x<sub>2</sub>`, `d − ${w2}x<sub>2</sub>`, `f<sub>3</sub>(kalan)`, 'Toplam'],
      rows,
      hint: `Her satırda ${b2}x₂ ile f₃(d − ${w2}x₂) sütununu topla.`,
    };
  }

  function stage2Specs(P, sol, dA) {
    const W = P.W, w2 = P.w[1], b2 = P.b[1];
    const cA = sol.cand[2][dA];
    const cW = sol.cand[2][W];
    const f2A = sol.f[2][dA], x2A = sol.x[2][dA];
    const f2W = sol.f[2][W], x2W = sol.x[2][W];
    return [
      {
        label: `① Tablodan f<sub>2</sub>(${dA}) =`,
        aria: `Stage 2 d=${dA} için f2 değeri`,
        ans: f2A, tol: 1e-6, show: String(f2A),
        sol: `max{ ${cA.map((c) => c.v).join(', ')} } = ${f2A}`,
        ok: `f₂(${dA}) = ${f2A}.`,
        hint: `Yukarıdaki d = ${dA} tablosunun son sütunundaki en büyük değeri yaz.`,
        traps: [
          trap(f2A, x2A, 1e-6, `Bu adet x<sub>2</sub>(${dA}); burada maksimum fayda f<sub>2</sub>(${dA}) soruluyor.`),
          trap(f2A, Math.min(...cA.map((c) => c.v)), 1e-6, `Faydayı maksimize ediyoruz; en küçüğü değil en büyüğü seç.`),
        ].filter(Boolean),
      },
      {
        label: `② Bu maksimumu veren karar x<sub>2</sub>(${dA}) =`,
        aria: `Stage 2 d=${dA} için optimal x2`,
        ans: x2A, tol: 1e-6, show: String(x2A),
        sol: `x<sub>2</sub>(${dA}) = ${x2A} (${b2}·${x2A} + f<sub>3</sub>(${dA - w2 * x2A}) = ${b2 * x2A} + ${sol.f[3][dA - w2 * x2A]} = ${f2A})`,
        ok: `x₂(${dA}) = ${x2A}.`,
        hint: `En büyük toplamı veren satırdaki x₂ sütununu oku.`,
        traps: [
          trap(x2A, f2A, 1e-6, `Bu toplam fayda f<sub>2</sub>(${dA}); burada Tip 2 eşya adedi x<sub>2</sub> soruluyor.`),
          trap(x2A, dA - w2 * x2A, 1e-6, `Bu kalan kapasite (d − ${w2}x<sub>2</sub>); burada Tip 2 adedi x<sub>2</sub> soruluyor.`),
        ].filter(Boolean),
      },
      {
        label: `③ Tam kapasite d = ${W} için f<sub>2</sub>(${W}) = max { ${b2}x<sub>2</sub> + f<sub>3</sub>(${W} − ${w2}x<sub>2</sub>) } =`,
        aria: `Stage 2 d=${W} için f2 değeri`,
        ans: f2W, tol: 1e-6, show: String(f2W),
        sol: `max{ ${cW.map((c) => `${b2 * c.x}+${sol.f[3][W - w2 * c.x]}=${c.v}`).join(', ')} } = ${f2W} (x<sub>2</sub>(${W}) = ${x2W})`,
        ok: `f₂(${W}) = ${f2W} (x₂(${W}) = ${x2W}).`,
        hint: `x₂ = 0, …, ${Math.floor(W / w2)} için ${b2}x₂ + f₃(${W} − ${w2}x₂) adaylarını hesaplayıp en büyüğünü seç.`,
        traps: [
          trap(f2W, x2W, 1e-6, `Bu adet x<sub>2</sub>(${W}); burada maksimum fayda f<sub>2</sub>(${W}) soruluyor.`),
          trap(f2W, b2 * Math.floor(W / w2), 1e-6, `Yalnızca Tip 2 koymak en iyisi değil; Tip 3 ile olan adayları da kontrol et.`),
          trap(f2W, sol.f[3][W], 1e-6, `x<sub>2</sub> = 0 adayı (yalnız Tip 3) daha yüksek bir kombinasyonu kaçırıyor.`),
        ].filter(Boolean),
      },
    ];
  }

  function stage1TableSpec(P, sol) {
    const W = P.W, w1 = P.w[0], b1 = P.b[0];
    const maxK = Math.floor(W / w1);
    const rows = [];
    for (let k = 0; k <= maxK; k++) {
      const rem = W - w1 * k;
      const b1k = b1 * k;
      const f2rem = sol.f[2][rem];
      const tot = b1k + f2rem;
      rows.push([
        String(k),
        String(b1k),
        String(rem),
        String(f2rem),
        {
          ans: tot,
          tol: 1e-6,
          show: String(tot),
          aria: `Stage 1 x1=${k} toplam fayda`,
          hint: `${b1}·${k} + f₂(${rem}) = ${b1k} + ${f2rem} toplamını yaz.`,
          traps: [
            trap(tot, b1k + sol.f[3][rem], 1e-6, `Stage 1'de f<sub>3</sub> değil, Tip 2 ve Tip 3'ü birlikte içeren f<sub>2</sub>(${rem}) kullanılır.`),
            trap(tot, b1k + sol.f[2][W - k], 1e-6, `Kalan kapasite ${W} − x<sub>1</sub> değil, ${W} − ${w1}x<sub>1</sub> = ${rem}.`),
            trap(tot, b1k, 1e-6, `Yalnızca Tip 1 faydasını yazdın; kalan ${rem} kapasite için f<sub>2</sub>(${rem}) değerini ekle.`),
          ].filter(Boolean),
        },
      ]);
    }
    return {
      head: ['x<sub>1</sub>', `${b1}x<sub>1</sub>`, `kalan (${W} − ${w1}x<sub>1</sub>)`, 'f<sub>2</sub>(kalan)', 'Toplam fayda'],
      rows,
      hint: `Her satırda ${b1}x₁ ile f₂(${W} − ${w1}x₁) sütununu topla.`,
    };
  }

  function stage1Specs(P, sol) {
    const W = P.W, w1 = P.w[0], b1 = P.b[0];
    const z = sol.f[1][W], x1 = sol.x[1][W];
    const c1 = sol.cand[1][W];
    return [
      {
        label: `① Maksimum toplam fayda: f<sub>1</sub>(${W}) =`,
        aria: `Stage 1 maksimum fayda f1(${W})`,
        ans: z, tol: 1e-6, show: String(z),
        sol: `max{ ${c1.map((c) => c.v).join(', ')} } = ${z}`,
        ok: `f₁(${W}) = ${z}.`,
        hint: 'Stage 1 tablosunun son sütunundaki en büyük sayıyı yaz.',
        traps: [
          trap(z, x1, 1e-6, `Bu Tip 1 adedi x<sub>1</sub>(${W}); burada toplam fayda f<sub>1</sub>(${W}) soruluyor.`),
          trap(z, sol.f[2][W], 1e-6, `Bu x<sub>1</sub> = 0 adayı (Tip 1 hiç alınmadan); tabloda daha yüksek bir değer var.`),
          trap(z, b1 * Math.floor(W / w1), 1e-6, `Sadece Tip 1 doldurmak en iyi sonucu vermiyor; son sütunu tekrar incele.`),
        ].filter(Boolean),
      },
      {
        label: `② Tip 1 eşyadan alınacak optimal adet: x<sub>1</sub>(${W}) =`,
        aria: `Stage 1 optimal karar x1(${W})`,
        ans: x1, tol: 1e-6, show: String(x1),
        sol: `x<sub>1</sub>(${W}) = ${x1} (${b1}·${x1} + f<sub>2</sub>(${W - w1 * x1}) = ${b1 * x1} + ${sol.f[2][W - w1 * x1]} = ${z})`,
        ok: `x₁(${W}) = ${x1}.`,
        hint: 'Maksimum faydayı veren satırdaki x₁ sütununu oku.',
        traps: [
          trap(x1, z, 1e-6, `Bu maksimum fayda f<sub>1</sub>(${W}); burada Tip 1 adedi x<sub>1</sub> soruluyor.`),
          trap(x1, w1 * x1, 1e-6, `Bu Tip 1 eşyaların toplam ağırlığı (${w1}x<sub>1</sub>); burada adet x<sub>1</sub> soruluyor.`),
          trap(x1, W - w1 * x1, 1e-6, `Bu kalan kapasite; burada Tip 1 eşya adedi x<sub>1</sub> soruluyor.`),
        ].filter(Boolean),
      },
    ];
  }

  function retraceSpecs(P, sol) {
    const W = P.W, [w1, w2] = P.w;
    const [n1, n2, n3] = sol.counts;
    const d2 = W - w1 * n1;
    const d3 = d2 - w2 * n2;
    return [
      {
        label: `① Tip 1 sonrası kalan kapasite: d<sub>2</sub> = ${W} − ${w1}·${n1} =`,
        aria: 'Retrace kalan kapasite d2',
        ans: d2, tol: 1e-6, show: String(d2),
        sol: `d<sub>2</sub> = ${W} − ${w1}·${n1} = ${d2}`,
        ok: `Kalan kapasite d₂ = ${d2}.`,
        hint: `Toplam kapasiteden (${W}), ${n1} adet Tip 1 eşyanın toplam ağırlığını (${w1}·${n1}) çıkar.`,
        traps: [
          trap(d2, W - n1, 1e-6, `Adedi değil toplam ağırlığı düşmelisin: ${n1} adet Tip 1 toplam ${w1}·${n1} ağırlık kaplar.`),
          trap(d2, w1 * n1, 1e-6, `Bu kullanılan ağırlık; çantada <b>kalan</b> kapasiteyi bulmak için ${W} değerinden çıkar.`),
        ].filter(Boolean),
      },
      {
        label: `② Stage 2 tablosundan Tip 2 adedi: x<sub>2</sub>(d<sub>2</sub>) =`,
        aria: 'Retrace Tip 2 adedi',
        ans: n2, tol: 1e-6, show: String(n2),
        sol: `x<sub>2</sub>(${d2}) = ${n2}`,
        ok: `Tip 2 adedi x₂(${d2}) = ${n2}.`,
        hint: `① adımında bulduğun kalan kapasite d₂ için Stage 2 özet tablosundaki x₂(d) satırını oku.`,
        traps: [
          trap(n2, sol.f[2][d2], 1e-6, `Bu fayda f<sub>2</sub>(d<sub>2</sub>); burada karar satırı x<sub>2</sub>(d<sub>2</sub>) okunmalı.`),
          trap(n2, sol.x[2][W], 1e-6, `x<sub>2</sub>(${W}) değil, Tip 1 sonrası kalan kapasite d<sub>2</sub> sütunundaki x<sub>2</sub>(d<sub>2</sub>) okunmalı.`),
          trap(n2, w2 * n2, 1e-6, `Bu Tip 2 ağırlığı; burada eşya adedi x<sub>2</sub> soruluyor.`),
        ].filter(Boolean),
      },
      {
        label: `③ Kalan kapasite d<sub>3</sub> = d<sub>2</sub> − ${w2}·x<sub>2</sub> için Tip 3 adedi: x<sub>3</sub>(d<sub>3</sub>) =`,
        aria: 'Retrace Tip 3 adedi',
        ans: n3, tol: 1e-6, show: String(n3),
        sol: `d<sub>3</sub> = ${d2} − ${w2}·${n2} = ${d3} ⇒ x<sub>3</sub>(${d3}) = ⌊${d3} ÷ ${P.w[2]}⌋ = ${n3}`,
        ok: `Tip 3 adedi x₃(${d3}) = ${n3}.`,
        hint: `d₃ = d₂ − ${w2}·x₂ kalan kapasitesini hesaplayıp ağırlığı ${P.w[2]} olan Tip 3 eşyadan kaç tam adet sığdığını bul.`,
        traps: [
          trap(n3, sol.f[3][d3], 1e-6, `Bu fayda f<sub>3</sub>(d<sub>3</sub>); burada adet x<sub>3</sub>(d<sub>3</sub>) soruluyor.`),
          trap(n3, d3, 1e-6, `Bu kalan kapasite d<sub>3</sub>; adet için Tip 3 ağırlığına (${P.w[2]}) bölüp aşağı yuvarla.`),
        ].filter(Boolean),
      },
    ];
  }

  // Adım 6: g(w) tablosu (0..W, w < w_min hazır = 0, w >= w_min öğrenci doldurur)
  function altGTableSpec(P, solG) {
    const W = P.W;
    const wMin = Math.min(...P.w);
    const rows = [];
    for (let w = 0; w <= W; w++) {
      if (w < wMin) {
        rows.push([String(w), 'hiçbir eşya sığmaz', '0']);
      } else {
        const expr = [0, 1, 2]
          .filter((j) => P.w[j] <= w)
          .map((j) => `${P.b[j]} + g(${w - P.w[j]})`)
          .join(', ');
        const ans = solG.g[w];
        const traps = [];
        // Tuzak: önceki g(w - w_j) eklemeyi unutmak (sadece max b_j yazmak)
        const maxSingleB = Math.max(...[0, 1, 2].filter((j) => P.w[j] <= w).map((j) => P.b[j]));
        traps.push(trap(ans, maxSingleB, 1e-6, `Sadece tek eşyanın faydası b<sub>j</sub> alındı; kalan kapasitenin g(w − w<sub>j</sub>) değerini de eklemelisin.`));
        if (w > wMin) {
          traps.push(trap(ans, solG.g[w - 1], 1e-6, `Bu bir önceki g(${w - 1}) değeri; w = ${w} için tüm sığan j adaylarını kontrol et.`));
        }
        rows.push([
          String(w),
          expr,
          {
            ans,
            tol: 1e-6,
            show: String(ans),
            aria: `w=${w} için g(${w}) değeri`,
            hint: `w = ${w} için sığan her j eşyasında b_j + g(${w} − w_j) hesapla ve en büyüğünü yaz.`,
            traps: traps.filter(Boolean),
          },
        ]);
      }
    }
    return {
      head: ['w', 'Sığan adaylar: b<sub>j</sub> + g(w − w<sub>j</sub>)', 'g(w)'],
      rows,
      hint: 'Yukarıdan aşağıya doğru ilerle: her satırda daha önce bulduğun g(w − w_j) değerlerini kullanıp maksimumu seç.',
    };
  }

  // Adım 7: iki yöntem ve unbounded/0-1 ayrımı MCQ'ları
  function step7Mcqs(P, sol, opt01, rs) {
    const W = P.W;
    const q1 = mcq(
      rs,
      `(0-1 kısmı bu bölümde yok) Her eşyadan en fazla <b>1 adet</b> alınabilen <b>0-1 knapsack</b> probleminde neden doğrudan <b>g(w) = max<sub>j</sub>{ b<sub>j</sub> + g(w − w<sub>j</sub>) }</b> formülasyonu kullanılamaz?`,
      [
        `g(w) yalnızca kalan ağırlığı saklar; daha önce hangi eşyanın seçildiğini bilmediği için aynı eşyayı tekrar seçebilir`,
        `g(w) yalnız tek eşya tipi olduğunda çalışır`,
        `g(w) negatif faydalı eşyalar gerektirir`,
        `g(w) tam sayı ağırlıklarda çalışmaz`,
      ],
      0,
      `g(w) fonksiyonunda state yalnızca kapasite w'dir; alt problem g(w − w<sub>j</sub>) içinde j eşyasının yeniden seçilmesini engelleyecek bir bilgi yoktur. Oysa <b>f<sub>t</sub>(d)</b> stage ile eşya tipini ayırdığı için x<sub>t</sub> ∈ {0, 1} kısıtıyla 0-1 knapsack'e kolayca uyarlanır (notların bu bölümünde yok).`,
      {
        1: `g(w) herhangi sayıda eşya tipi için çalışır; sınırlaması eşya adedinin sınırsız (unbounded) olmasıdır.`,
        2: `Knapsack problemlerinde ağırlıklar ve faydalar pozitiftir.`,
        3: `Tersine, g(w) tablosu w = 0, 1, …, ${W} tam sayı ağırlıkları üzerinden kurulur.`,
      }
    );

    const q2 = mcq(
      rs,
      `Unbounded knapsack'te g(w) tablosu doldurulurken bir w satırında iki farklı eşya j aynı maksimumu veriyorsa (örneğin b<sub>1</sub> + g(w − w<sub>1</sub>) = b<sub>2</sub> + g(w − w<sub>2</sub>)), bu genellikle ne anlama gelir?`,
      [
        `Aynı eşya kümesine farklı ekleme sırasıyla (veya aynı faydalı başka bir bileşimle) ulaşılabilir; herhangi biri izlenebilir`,
        `Tabloda işlem hatası yapılmıştır; g(w) içinde eşitlik olamaz`,
        `Problem çözümsüzdür (infeasible)`,
        `Kapasite w değerini 1 azaltmak gerekir`,
      ],
      0,
      `g(w) eşyaları sırayla eklediği için örneğin "önce Tip 1 sonra Tip 2" ile "önce Tip 2 sonra Tip 1" aynı w değerinde eşit maksimum verir. Eşitlikte herhangi bir optimal j seçilerek geriye gidilebilir.`,
      {
        1: `Unbounded knapsack'te g(w) tablosunda eşitlikler son derece doğaldır (aynı kombinasyonun farklı sıralamaları).`,
        2: `Eşitlik çözümsüzlük değil, birden fazla optimal ekleme sırası veya alternatif optimum olduğunu gösterir.`,
        3: `Kapasite değiştirilmez; eşitliği veren herhangi bir j dalından w − w<sub>j</sub> satırına geçilir.`,
      }
    );

    return [q1, q2];
  }

  // Adım 8 (Sıra sende) saf tablo ve soru üreteçleri
  function turnTableSpec(T) {
    const P = T.P, sol = T.sol, W = P.W, w2 = P.w[1], b2 = P.b[1];
    const rows = [];
    for (let d = 0; d <= W; d++) {
      if (d <= w2) {
        rows.push([String(d), String(sol.f[3][d]), String(sol.f[2][d]), String(sol.x[2][d])]);
      } else {
        const f2d = sol.f[2][d], x2d = sol.x[2][d];
        rows.push([
          String(d),
          String(sol.f[3][d]),
          {
            ans: f2d, tol: 1e-6, show: String(f2d),
            aria: `Sıra sende f2(${d})`,
            hint: `x₂ = 0, …, ${Math.floor(d / w2)} için ${b2}x₂ + f₃(${d} − ${w2}x₂) değerlerinden en büyüğünü yaz.`,
            traps: [
              trap(f2d, x2d, 1e-6, `Bu adet x<sub>2</sub>(${d}); bu sütuna maksimum fayda f<sub>2</sub>(${d}) yazılır.`),
              trap(f2d, sol.f[3][d], 1e-6, `Bu x<sub>2</sub> = 0 durumu (yalnız Tip 3); Tip 2 ekleyince daha yüksek fayda çıkıyor.`),
              trap(f2d, b2 * Math.floor(d / w2), 1e-6, `Yalnızca Tip 2 almak en iyisi değil; Tip 3 ile birlikte dene.`),
            ].filter(Boolean),
          },
          {
            ans: x2d, tol: 1e-6, show: String(x2d),
            aria: `Sıra sende x2(${d})`,
            hint: `f₂(${d}) değerini veren Tip 2 adedi x₂ değerini yaz.`,
            traps: [
              trap(x2d, f2d, 1e-6, `Bu fayda f<sub>2</sub>(${d}); bu sütuna Tip 2 adedi x<sub>2</sub>(${d}) yazılır.`),
              trap(x2d, d - w2 * x2d, 1e-6, `Bu kalan kapasite; burada Tip 2 adedi x<sub>2</sub> soruluyor.`),
            ].filter(Boolean),
          },
        ]);
      }
    }
    return {
      head: ['d', 'f<sub>3</sub>(d)', 'f<sub>2</sub>(d)', 'x<sub>2</sub>(d)'],
      rows,
      hint: `Kırmızı hücreler için max{ ${b2}x₂ + f₃(d − ${w2}x₂) } değerini ve bu maksimumu veren x₂ adedini kontrol et.`,
    };
  }

  function turnStage1Specs(T) {
    const P = T.P, sol = T.sol, W = P.W, w1 = P.w[0], b1 = P.b[0];
    const z = sol.f[1][W], x1 = sol.x[1][W];
    return [
      {
        label: `① Stage 1: f<sub>1</sub>(${W}) = max { ${b1}x<sub>1</sub> + f<sub>2</sub>(${W} − ${w1}x<sub>1</sub>) } =`,
        aria: `Sıra sende f1(${W})`,
        ans: z, tol: 1e-6, show: String(z),
        sol: `max{ ${sol.cand[1][W].map((c) => `${b1 * c.x}+${sol.f[2][W - w1 * c.x]}=${c.v}`).join(', ')} } = ${z}`,
        ok: `f₁(${W}) = ${z}.`,
        hint: `x₁ = 0, …, ${Math.floor(W / w1)} için ${b1}x₁ + f₂(${W} − ${w1}x₁) adaylarını hesapla ve en büyüğünü seç.`,
        traps: [
          trap(z, sol.f[2][W], 1e-6, `Bu x<sub>1</sub> = 0 durumu (Tip 1 alınmadan); Tip 1 ekleyince toplam artıyor.`),
          trap(z, b1 * Math.floor(W / w1), 1e-6, `Yalnızca Tip 1 almak daha yüksek bir bileşimi kaçırıyor.`),
          trap(z, x1, 1e-6, `Bu karar x<sub>1</sub>(${W}); burada maksimum fayda f<sub>1</sub>(${W}) soruluyor.`),
        ].filter(Boolean),
      },
      {
        label: `② Bu maksimumu veren Tip 1 adedi: x<sub>1</sub>(${W}) =`,
        aria: `Sıra sende x1(${W})`,
        ans: x1, tol: 1e-6, show: String(x1),
        sol: `x<sub>1</sub>(${W}) = ${x1}`,
        ok: `x₁(${W}) = ${x1}.`,
        hint: `f₁(${W}) değerini sağlayan x₁ sayısını yaz.`,
        traps: [
          trap(x1, z, 1e-6, `Bu maksimum fayda; burada Tip 1 eşya adedi x<sub>1</sub> soruluyor.`),
          trap(x1, w1 * x1, 1e-6, `Bu Tip 1 toplam ağırlığı; burada adet x<sub>1</sub> soruluyor.`),
        ].filter(Boolean),
      },
    ];
  }

  function turnRetraceSpecs(T) {
    const P = T.P, sol = T.sol, W = P.W, [w1, w2, w3] = P.w;
    const [n1, n2, n3] = sol.counts;
    const d2 = W - w1 * n1;
    const d3 = d2 - w2 * n2;
    return [
      {
        label: `③ Tip 1 adedi x<sub>1</sub> =`,
        aria: 'Sıra sende Tip 1 adedi',
        ans: n1, tol: 1e-6, show: String(n1),
        sol: `x<sub>1</sub> = x<sub>1</sub>(${W}) = ${n1}`,
        ok: `Tip 1 adedi = ${n1}.`,
        hint: `Doğrudan Stage 1'de bulduğun x₁(${W}) değerini yaz.`,
        traps: [trap(n1, sol.z, 1e-6, 'Bu toplam fayda; burada Tip 1 eşya adedi soruluyor.')].filter(Boolean),
      },
      {
        label: `④ Tip 2 adedi x<sub>2</sub>(${W} − ${w1}·x<sub>1</sub>) =`,
        aria: 'Sıra sende Tip 2 adedi',
        ans: n2, tol: 1e-6, show: String(n2),
        sol: `Kalan ${d2} ⇒ x<sub>2</sub>(${d2}) = ${n2}`,
        ok: `Tip 2 adedi = ${n2}.`,
        hint: `Önce ③ adımındaki x₁ değerinden kalan kapasite d₂ = ${W} − ${w1}·x₁ değerini bul, sonra tablodan x₂(d₂) oku.`,
        traps: [
          trap(n2, sol.f[2][d2], 1e-6, `Bu fayda f<sub>2</sub>(d<sub>2</sub>); burada karar sütunu x<sub>2</sub>(d<sub>2</sub>) soruluyor.`),
          trap(n2, sol.x[2][W], 1e-6, `x<sub>2</sub>(${W}) değil, Tip 1 sonrası kalan kapasite d<sub>2</sub> için x<sub>2</sub>(d<sub>2</sub>) okunur.`),
        ].filter(Boolean),
      },
      {
        label: `⑤ Kalan kapasite için Tip 3 adedi x<sub>3</sub> =`,
        aria: 'Sıra sende Tip 3 adedi',
        ans: n3, tol: 1e-6, show: String(n3),
        sol: `Kalan ${d3} ⇒ x<sub>3</sub>(${d3}) = ⌊${d3} ÷ ${w3}⌋ = ${n3}`,
        ok: `Tip 3 adedi = ${n3}.`,
        hint: `Tip 1 ve Tip 2 sonrası kalan kapasiteyi (${W} − ${w1}·x₁ − ${w2}·x₂) hesaplayıp Tip 3 ağırlığı ${w3} ile bölerek aşağı yuvarla.`,
        traps: [
          trap(n3, sol.f[3][d3], 1e-6, `Bu Tip 3 faydası f<sub>3</sub>(d<sub>3</sub>); burada eşya adedi x<sub>3</sub> soruluyor.`),
          trap(n3, d3, 1e-6, `Bu kalan ağırlık; adet için Tip 3 ağırlığı ${w3} ile bölüp aşağı yuvarla.`),
        ].filter(Boolean),
      },
    ];
  }

  // Adım 9: 5 soruluk tuzak testi
  function genQuiz(M, rs) {
    const P = M.P, sol = M.sol, gr = M.greedy;
    const W = P.W, [w1, w2, w3] = P.w, [b1, b2, b3] = P.b;
    const [n1] = sol.counts;
    const topJ = gr.order[0];
    const d2 = W - w1 * n1;
    const dQ3 = w3 + Math.floor(w3 / 2);
    const fracQ3 = dec((dQ3 * b3) / w3, 2);

    const q1 = mcq(
      rs,
      `Bu örnekte en yüksek fayda/ağırlık oranı Tip ${topJ + 1} (${ratioStr(P.b[topJ], P.w[topJ])}) için elde ediliyor. Orana göre açgözlü (greedy) doldurma neden toplam <b>${sol.z}</b> optimumunu kaçırıp <b>${gr.z}</b> değerinde kalır?`,
      [
        `Eşyalar bölünemediği için açgözlü seçim çantada ${gr.rem} birim kullanılmayan boşluk bırakabilir; daha küçük oranlı başka bir tam sayı kombinasyonu kapasiteyi daha verimli doldurur`,
        `Açgözlü yöntem her zaman toplam ağırlık kısıtını ihlal eder`,
        `Unbounded knapsack'te en yüksek oranlı eşyadan yalnızca 1 adet alınabilir`,
        `DP faydayı değil toplam ağırlığı maksimize eder`,
      ],
      0,
      `Tam sayı kısıtı yüzünden en yüksek oranlı eşyayı olabildiğince doldurmak boş kapasite (${gr.rem}) bırakır. LP relaxation'da kesirli parça konabildiği için açgözlü optimaldir; tam sayılı knapsack'te bu garanti yoktur, DP optimumu bulur.`,
      {
        1: `Açgözlü seçim uygun (feasible) bir doldurma üretir (${gr.used} ≤ ${W}), ancak optimal olmayabilir.`,
        2: `Unbounded knapsack'te aynı eşyadan sığdığı kadar alınabilir; sorun kalan boşluğun değerlendirilememesidir.`,
        3: `Knapsack'te amaç her zaman toplam faydayı maksimize etmektir; ağırlık yalnızca kapasite kısıtıdır.`,
      }
    );

    const q2 = mcq(
      rs,
      `3 eşya tipli unbounded knapsack'te Stage 2 (Tip 2: ağırlık ${w2}, fayda ${b2}) için doğru DP recursion denklemi hangisidir?`,
      [
        `f<sub>2</sub>(d) = max<sub>${w2}x<sub>2</sub> ≤ d</sub> { ${b2}x<sub>2</sub> + f<sub>3</sub>(d − ${w2}x<sub>2</sub>) }`,
        `f<sub>2</sub>(d) = max<sub>x<sub>2</sub> ≤ d</sub> { ${b2}x<sub>2</sub> + f<sub>3</sub>(d − x<sub>2</sub>) }`,
        `f<sub>2</sub>(d) = max<sub>${w2}x<sub>2</sub> ≤ d</sub> { ${b2}x<sub>2</sub> + f<sub>3</sub>(d − ${b2}x<sub>2</sub>) }`,
        `f<sub>2</sub>(d) = max<sub>${w2}x<sub>2</sub> ≤ d</sub> { ${b2}x<sub>2</sub> + f<sub>1</sub>(d − ${w2}x<sub>2</sub>) }`,
      ],
      0,
      `Tip 2'den x<sub>2</sub> adet konunca fayda ${b2}x<sub>2</sub>, harcanan ağırlık ${w2}x<sub>2</sub> olur. Stage 3'e kalan kapasite d − ${w2}x<sub>2</sub> aktarılır.`,
      {
        1: `Kalan kapasiteden eşya adedi değil, o adetlerin toplam ağırlığı çıkarılmalıdır.`,
        2: `${b2}x<sub>2</sub> faydadır, ağırlık değil; kapasiteden eşyanın toplam ağırlığı düşülür.`,
        3: `Geriye (backward) çalışıyoruz: Stage 2, bir sonraki aşama olan f<sub>3</sub> değerini kullanır, f<sub>1</sub> değerini değil.`,
      }
    );

    const q3 = mcq(
      rs,
      `Stage 3'te yalnız Tip 3 (ağırlık ${w3}, fayda ${b3}) varken, kapasite <b>d = ${dQ3}</b> için <b>f<sub>3</sub>(${dQ3})</b> değeri kaçtır?`,
      [
        `${b3}`,
        `${2 * b3}`,
        `${fracQ3}`,
        `0`,
      ],
      0,
      `Stage 3 basamak fonksiyonudur: ⌊${dQ3} ÷ ${w3}⌋ = 1 adet Tip 3 sığar ⇒ f<sub>3</sub>(${dQ3}) = ${b3}·1 = ${b3}.`,
      {
        1: `2 adet Tip 3 için ${2 * w3} ağırlık gerekir; d = ${dQ3} bu ağırlığı karşılamaz.`,
        2: `Eşya kesirli parçalanamaz; ${dQ3} ÷ ${w3} oranı aşağı tam sayıya yuvarlanır.`,
        3: `d = ${dQ3} ≥ ${w3} olduğundan çantaya 1 adet Tip 3 sığar, fayda 0 değildir.`,
      },
      { optw: 120 }
    );

    const q4 = mcq(
      rs,
      `Kapasite W = ${W}, Tip 1 ağırlığı w<sub>1</sub> = ${w1} iken Stage 1 sonunda <b>x<sub>1</sub>(${W}) = ${n1}</b> bulundu. İleri izlemede (retrace) Tip 2 eşya adedi hangi değerden okunur?`,
      [
        `x<sub>2</sub>(${d2}) — kalan kapasite ${W} − ${w1}·${n1} = ${d2} satırındaki karar`,
        `x<sub>2</sub>(${W - n1}) — kapasiteden yalnız adet düşülerek`,
        `x<sub>2</sub>(${W}) — başlangıç kapasitesi satırındaki karar`,
        `f<sub>2</sub>(${d2}) — kalan kapasitenin optimal faydası`,
      ],
      0,
      `Retrace'te kalan ağırlık ${W} − ${w1}·${n1} = ${d2} hesaplanır ve Stage 2'nin karar sütunundan x<sub>2</sub>(${d2}) okunur.`,
      {
        1: `Tip 1 eşyadan ${n1} adet alındığında ${n1} değil toplam ağırlık kadar kapasite harcanır.`,
        2: `Tip 1 çantada yer kapladığı için Tip 2 ve Tip 3'e artık ${W} birim kalmadı.`,
        3: `f<sub>2</sub>(${d2}) toplam faydayı verir, eşya adedini değil; karar satırından x<sub>2</sub> okunmalıdır.`,
      }
    );

    const q5 = mcq(
      rs,
      `Alternatif formülasyon <b>g(w) = max<sub>j: w<sub>j</sub> ≤ w</sub> { b<sub>j</sub> + g(w − w<sub>j</sub>) }</b> için hangisi <b>doğrudur</b>?`,
      [
        `Tek boyutlu tabloyu w = 0 değerinden W değerine ileri doldurur ve unbounded knapsack'te f<sub>1</sub>(W) ile aynı optimumu verir`,
        `Aynı formül hiçbir değişiklik olmadan 0-1 knapsack (bu bölümde yok) için de geçerlidir`,
        `Stage indeksi olmadan çözülemediği için her eşya tipine ayrı tablo gerekir`,
        `Tablo w = W değerinden geriye doğru w = 0 değerine hesaplanır`,
      ],
      0,
      `Notlardaki (8) denklemi stage indeksini kaldırır; g(0) = 0 ile başlayıp w = 1, …, W için ileri hesaplanır ve unbounded knapsack'te f<sub>1</sub>(W) ile aynı optimumu verir.`,
      {
        1: `g(w) hangi eşyanın daha önce alındığını saklamaz; 0-1 kısıtında aynı eşyayı ikinci kez seçebilir.`,
        2: `g(w) formülasyonunun temel avantajı zaten stage indeksine ihtiyaç duymadan tek bir dizi tutmasıdır.`,
        3: `g(w) daha küçük w − w<sub>j</sub> değerlerini kullandığı için küçükten büyüğe (0 → W) hesaplanır.`,
      }
    );

    return [q1, q2, q3, q4, q5];
  }

  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const main = def
      ? (() => {
          const P = notesProblem();
          const sol = solve(P);
          return { P, sol, solG: solveG(P), greedy: solveGreedy(P), opt01: solve01(P), dA: pickStage2Target(P, sol) };
        })()
      : genMain(r);
    const turn = def ? turnSeed0() : genTurn(r);
    return {
      seed,
      def,
      main,
      turn,
      step2Q: step2Mcqs(main.P, rs),
      step7Q: step7Mcqs(main.P, main.sol, main.opt01, rs),
      quiz: genQuiz(main, rs),
    };
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'Çantayı doldur', sc: true, nt: true },
    { t: 'Stage ve state', sc: true, nt: true },
    { t: 'Stage 3 basamak', sc: true, nt: true },
    { t: 'Stage 2', sc: true, nt: true },
    { t: 'Stage 1 ve izle', sc: true, nt: true },
    { t: 'Alternatif g(w)', sc: true, nt: true },
    { t: 'İki yöntem ve 0-1', sc: true, nt: true },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .ks-sliders { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 10px 18px; margin: 10px 0; }
    .ks-sliders label { display: block; font-size: 13.5px; }
    .ks-fbox { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; margin: 10px 0; font-size: 13.5px; }
    .ks-formula { display: flex; flex-wrap: wrap; justify-content: center; align-items: baseline; gap: 4px 6px; white-space: normal; font-size: 19px; }
    .ks-model { font-family: var(--mono); font-size: 13.5px; line-height: 1.65; background: var(--bg); border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px; margin: 10px 0; overflow-x: auto; }
    .ks-dot1 { color: var(--c-conf); font-weight: 700; }
    .ks-dot2 { color: var(--c-var); font-weight: 700; }
    .ks-dot3 { color: var(--c-acc); font-weight: 700; }
    .ks-warn { border-left: 4px solid var(--warn); background: var(--warn-soft); padding: 8px 12px; border-radius: 0 8px 8px 0; margin: 10px 0; font-size: 13.5px; }
    .ks-trace { font-family: var(--mono); font-size: 13px; background: var(--bg); border: 1px solid var(--line); border-radius: 8px; padding: 8px 11px; margin: 8px 0; line-height: 1.6; }
  `;

  /* ---------------- 1 · Çantayı doldur (sezgi) */
  function s1(el, sc) {
    const M = sc.main, P = M.P, sol = M.sol, gr = M.greedy, W = P.W;
    const unit = P.notes ? 'lb' : 'birim';
    const maxK = P.w.map((wj) => Math.floor(W / wj));
    let cnt = [0, 0, 0];
    let tries = 0;

    el.innerHTML = `${kick('Sezgi · Sırt çantası')}<h2>${P.notes ? '10 lb kapasiteli çantayı doldur' : `${W} birim kapasiteli çantayı doldur`}</h2>
    <p>Çantanın kapasitesi <b>W = ${W} ${unit}</b>. Aynı eşya tipinden <b>birden fazla</b> koyabilirsin (<i>unbounded knapsack</i>). Önce fayda/ağırlık oranı en yüksek eşyayı dolduran <b>açgözlü</b> yaklaşımı dene, sonra toplam faydayı optimuma (<b>${sol.z}</b>) çıkarmaya çalış.</p>
    <div id="ks-it1"></div>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="ks-c1" viewBox="0 0 680 148" role="img" aria-label="Sırt çantası kapasite ve yerleşim çubuğu"></svg></div>
      <div class="ks-sliders">
        <label><span class="ks-dot1">■ Tip 1</span> (w=${P.w[0]}, b=${P.b[0]}): <b>x<sub>1</sub> = <span id="ks-v1">0</span></b>
          <input type="range" id="ks-s1" min="0" max="${maxK[0]}" step="1" value="0" aria-label="Tip 1 eşya adedi x1">
        </label>
        <label><span class="ks-dot2">■ Tip 2</span> (w=${P.w[1]}, b=${P.b[1]}): <b>x<sub>2</sub> = <span id="ks-v2">0</span></b>
          <input type="range" id="ks-s2" min="0" max="${maxK[1]}" step="1" value="0" aria-label="Tip 2 eşya adedi x2">
        </label>
        <label><span class="ks-dot3">■ Tip 3</span> (w=${P.w[2]}, b=${P.b[2]}): <b>x<sub>3</sub> = <span id="ks-v3">0</span></b>
          <input type="range" id="ks-s3" min="0" max="${maxK[2]}" step="1" value="0" aria-label="Tip 3 eşya adedi x3">
        </label>
      </div>
      <div class="w-row">
        <button class="btn ghost sm" id="ks-bgreedy" type="button">Açgözlü (oran) dene</button>
        <button class="btn ghost sm" id="ks-breset" type="button">Sıfırla</button>
      </div>
      <div class="w-kpi" id="ks-k1"></div>
      <div id="ks-fb1" class="w-fb"></div>
    </div>
    <div id="ks-out1"></div>`;

    const svg = $(el, '#ks-c1');

    function draw() {
      const ev = evalPack(P, cnt[0], cnt[1], cnt[2]);
      [0, 1, 2].forEach((j) => {
        $(el, `#ks-v${j + 1}`).textContent = String(cnt[j]);
        $(el, `#ks-s${j + 1}`).value = String(cnt[j]);
      });
      $(el, '#ks-it1').innerHTML = itemsTableHtml(P, cnt);

      const H = 148, Ws = fitW(svg, H, 680, 340);
      const narrow = Ws < 460;
      const L = 18, Rt = 18, barY = 44, barH = 44;
      const span = Ws - L - Rt;
      const capMax = Math.max(W, ev.used);
      const X = (u) => L + (u / capMax) * span;
      const cols = ['var(--c-conf)', 'var(--c-var)', 'var(--c-acc)'];

      let g = hatchDef('ks-hatch-1');
      // Çanta çerçevesi (0..W)
      const capW = X(W) - L;
      g += `<rect x="${L}" y="${barY}" width="${capW.toFixed(1)}" height="${barH}" rx="6" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5"/>`;

      // Yerleştirilen eşya blokları
      let cur = 0;
      [0, 1, 2].forEach((j) => {
        for (let k = 0; k < cnt[j]; k++) {
          const x0 = X(cur), x1 = X(cur + P.w[j]);
          const bw = Math.max(2, x1 - x0 - 2);
          g += `<rect x="${(x0 + 1).toFixed(1)}" y="${barY + 3}" width="${bw.toFixed(1)}" height="${barH - 6}" rx="4" fill="${cols[j]}" opacity="0.86"/>`;
          if (bw > (narrow ? 30 : 44)) {
            g += `<text x="${(x0 + 1 + bw / 2).toFixed(1)}" y="${barY + 22}" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:11.5px">T${j + 1}</text>`;
            g += `<text x="${(x0 + 1 + bw / 2).toFixed(1)}" y="${barY + 36}" text-anchor="middle" style="fill:#fff;font-family:var(--mono);font-size:11px">+${P.b[j]}</text>`;
          } else if (bw > 20) {
            g += `<text x="${(x0 + 1 + bw / 2).toFixed(1)}" y="${barY + 27}" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:11px">T${j + 1}</text>`;
          }
          cur += P.w[j];
        }
      });

      // Boş alan ya da kapasite taşması (renk + tarama + yazı)
      if (!ev.feasible) {
        const xW = X(W), ovW = X(ev.used) - xW;
        g += `<rect x="${xW.toFixed(1)}" y="${barY}" width="${ovW.toFixed(1)}" height="${barH}" rx="4" fill="url(#ks-hatch-1)"/>`;
        g += `<rect x="${xW.toFixed(1)}" y="${barY}" width="${ovW.toFixed(1)}" height="${barH}" rx="4" fill="var(--bad)" opacity="0.16" stroke="var(--bad)" stroke-width="1.5"/>`;
        g += `<line x1="${xW.toFixed(1)}" y1="${barY - 8}" x2="${xW.toFixed(1)}" y2="${barY + barH + 8}" stroke="var(--bad)" stroke-width="2" stroke-dasharray="4 3"/>`;
        g += `<text x="${L}" y="22" style="fill:var(--ink);font-weight:700;font-size:12px">${narrow ? `Sınır: ${W}` : `Kapasite sınırı: ${W} ${unit}`}</text>`;
        g += `<text x="${Ws - Rt}" y="22" text-anchor="end" style="fill:var(--bad);font-weight:700;font-size:12px">${narrow ? `Taştı (+${ev.used - W})` : `Kapasite aşıldı: +${ev.used - W} ${unit}`}</text>`;
      } else {
        g += `<text x="${L}" y="24" style="fill:var(--ink);font-weight:700;font-size:12px">Kullanılan: ${ev.used} ${unit}</text>`;
        g += `<text x="${Ws - Rt}" y="24" text-anchor="end" style="fill:var(--muted);font-weight:600;font-size:12px">Kapasite: ${W} ${unit}</text>`;
        if (ev.rem > 0) {
          const remW = X(W) - X(ev.used);
          if (remW > 56) {
            g += `<text x="${(X(ev.used) + remW / 2).toFixed(1)}" y="${barY + 27}" text-anchor="middle" style="fill:var(--muted);font-size:11.5px">boş: ${ev.rem}</text>`;
          }
        }
      }

      // Alt ölçek işaretleri
      const tickStep = capMax > 14 ? (narrow ? 4 : 2) : (narrow && capMax > 10 ? 2 : 1);
      for (let u = 0; u <= capMax; u += tickStep) {
        const px = X(u);
        g += `<line x1="${px.toFixed(1)}" y1="${barY + barH}" x2="${px.toFixed(1)}" y2="${barY + barH + 5}" stroke="var(--ink)"/>`;
        g += `<text x="${px.toFixed(1)}" y="${barY + barH + 20}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${u}</text>`;
      }
      if (capMax % tickStep !== 0 && X(capMax) - X(capMax - (capMax % tickStep)) > 22) {
        g += `<line x1="${X(capMax).toFixed(1)}" y1="${barY + barH}" x2="${X(capMax).toFixed(1)}" y2="${barY + barH + 5}" stroke="var(--ink)"/>`;
        g += `<text x="${X(capMax).toFixed(1)}" y="${barY + barH + 20}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${capMax}</text>`;
      }
      svg.innerHTML = g;

      const isOpt = ev.feasible && ev.benefit === sol.z;
      const isGr = cnt[0] === gr.counts[0] && cnt[1] === gr.counts[1] && cnt[2] === gr.counts[2];
      $(el, '#ks-k1').innerHTML = `
        <div><div class="k">Kullanılan ağırlık</div><div class="v ${ev.feasible ? '' : 'bad'}">${ev.used} (sınır ${W})</div></div>
        <div><div class="k">Boş yer</div><div class="v ${ev.feasible ? '' : 'bad'}">${ev.feasible ? ev.rem : `−${ev.used - W}`}</div></div>
        <div><div class="k">Toplam fayda</div><div class="v ${isOpt ? 'hi' : ev.feasible ? 'ac' : 'bad'}">${ev.feasible ? ev.benefit : 'uygunsuz'}</div></div>
        <div><div class="k">Hedef optimum</div><div class="v">${sol.z}</div></div>`;

      const fb = $(el, '#ks-fb1');
      if (!ev.feasible) {
        fb.className = 'w-fb bad';
        fb.innerHTML = `✗ Kapasite ${ev.used - W} ${unit} aşıldı (${ev.used} &gt; ${W}). En az bir eşyayı azalt.`;
      } else if (isOpt) {
        fb.className = 'w-fb ok';
        fb.innerHTML = `✓ Optimuma ulaştın! <b>${packSummaryText(cnt)}</b> → ağırlık ${ev.used}, toplam fayda <b>${sol.z}</b>.`;
      } else if (isGr) {
        fb.className = 'w-fb';
        fb.innerHTML = `Açgözlü seçim: <b>${packSummaryText(gr.counts)}</b> → ağırlık ${gr.used}, fayda <b>${gr.z}</b>. Çantada ${gr.rem} ${unit} boş kaldı ve hiçbir eşya sığmıyor; optimum fayda <b>${sol.z}</b> kaçtı.`;
      } else {
        fb.className = 'w-fb';
        fb.innerHTML = `${packSummaryText(cnt)}: ağırlık ${ev.used}, fayda <b>${ev.benefit}</b>. Hedef ${sol.z} için başka bir birleşim dene.`;
      }

      if (isOpt || isGr || tries >= 2) {
        $(el, '#ks-out1').innerHTML = `<div class="w-callout"><b>Açgözlü oran kuralı neden yetmez?</b> En yüksek fayda/ağırlık oranına sahip Tip ${gr.order[0] + 1} (${ratioStr(P.b[gr.order[0]], P.w[gr.order[0]])}) ile doldurmak <b>${gr.z}</b> fayda ve ${gr.rem} ${unit} ölü boşluk bırakır. Eşyalar tam sayı olduğu için açgözlü yaklaşım <b>${sol.z}</b> optimumunu kaçırır. Dinamik programlama (DP) kalan kapasiteyi sistemli biçimde değerlendirir.</div>`;
      }
    }

    [0, 1, 2].forEach((j) => {
      $(el, `#ks-s${j + 1}`).addEventListener('input', (e) => {
        cnt[j] = clamp(+e.target.value, 0, maxK[j]);
        tries++;
        draw();
      });
    });
    $(el, '#ks-bgreedy').onclick = () => { cnt = gr.counts.slice(); tries++; draw(); };
    $(el, '#ks-breset').onclick = () => { cnt = [0, 0, 0]; tries++; draw(); };
    onResize(el, draw);
    draw();
  }

  /* ---------------- 2 · Stage, state ve recursion */
  function s2(el, sc) {
    const P = sc.main.P, W = P.W, [w1, w2, w3] = P.w, [b1, b2, b3] = P.b;
    const PARTS = {
      ft: `<b>f<sub>t</sub>(d):</b> Elde d birim kapasite varken çantayı yalnızca <b>Tip t, t+1, …, 3</b> eşyalarıyla doldurarak kazanılabilecek <b>maksimum fayda</b>.`,
      dom: `<b>w<sub>t</sub>x<sub>t</sub> ≤ d, x<sub>t</sub> ∈ {0, 1, 2, …}:</b> Tip t eşyadan çantaya sığdığı kadar tam sayı adet konabilir. Son aşamadan sonra ek fayda yok: <b>f<sub>4</sub>(d) = 0</b>.`,
      bt: `<b>b<sub>t</sub>x<sub>t</sub>:</b> Tip t eşyadan x<sub>t</sub> adet koymanın anlık faydası (genel modeldeki r<sub>t</sub>(x<sub>t</sub>)).`,
      nxt: `<b>f<sub>t+1</sub>(d − w<sub>t</sub>x<sub>t</sub>):</b> Tip t eşyalar w<sub>t</sub>x<sub>t</sub> ağırlık kapladıktan sonra <b>kalan</b> d − w<sub>t</sub>x<sub>t</sub> kapasitenin Tip t+1, …, 3 ile en iyi değerlendirilmesi.`,
    };
    let active = 'ft';

    el.innerHTML = `${kick('Modelin parçaları')}<h2>Stage = eşya tipi, state = kalan kapasite</h2>
    <p>Knapsack problemi, 6.5.1'deki genel kaynak dağıtımı modelinin <b>doğrusal</b> özel hâlidir: her eşya tipi için getiri <b>r<sub>t</sub>(x<sub>t</sub>) = b<sub>t</sub>x<sub>t</sub></b>, harcanan kaynak (ağırlık) <b>g<sub>t</sub>(x<sub>t</sub>) = w<sub>t</sub>x<sub>t</sub></b> ve toplam kaynak çanta kapasitesi <b>W = ${W}</b> olur.</p>
    <div class="ks-model">
      max { ${b1}x<sub>1</sub> + ${b2}x<sub>2</sub> + ${b3}x<sub>3</sub> }<br>
      s.t. &nbsp; ${w1}x<sub>1</sub> + ${w2}x<sub>2</sub> + ${w3}x<sub>3</sub> ≤ ${W}, &nbsp; x<sub>1</sub>, x<sub>2</sub>, x<sub>3</sub> ∈ {0, 1, 2, …}
    </div>
    <div class="w-cards" style="margin:10px 0">
      <div class="w-card"><b>Stage t</b><p class="w-note">Eşya tipi sırası (Tip t, …, 3). Geriye tek tip (t = 3) kalınca karar doğrudan bulunur.</p></div>
      <div class="w-card"><b>State d</b><p class="w-note">Çantada kalan kullanılabilir kapasite: <b>0, 1, …, ${W}</b>.</p></div>
      <div class="w-card"><b>Decision x<sub>t</sub></b><p class="w-note">Tip t eşyadan çantaya konan adet; optimali <b>x<sub>t</sub>(d)</b>.</p></div>
    </div>
    <div class="w-box">
      <p class="w-note" style="margin-top:0">Recursion formülündeki parçalara tıkla:</p>
      <div class="w-formula ks-formula" id="ks-f2">
        <span class="w-part w-conf on" data-p="ft" role="button" tabindex="0">f<sub>t</sub>(d)</span>
        <span>=</span>
        <span class="w-part w-ok" data-p="dom" role="button" tabindex="0">max<sub>w<sub>t</sub>x<sub>t</sub> ≤ d</sub></span>
        <span>{</span>
        <span class="w-part w-acc" data-p="bt" role="button" tabindex="0">b<sub>t</sub>x<sub>t</sub></span>
        <span>+</span>
        <span class="w-part w-var" data-p="nxt" role="button" tabindex="0">f<sub>t+1</sub>(d − w<sub>t</sub>x<sub>t</sub>)</span>
        <span>}</span>
      </div>
      <div class="ks-fbox" id="ks-f2info">${PARTS[active]}</div>
    </div>
    <div id="ks-m2a"></div>
    <div id="ks-m2b"></div>`;

    const sel = (p) => {
      active = p;
      $(el, '#ks-f2').querySelectorAll('.w-part').forEach((s) => s.classList.toggle('on', s.dataset.p === p));
      $(el, '#ks-f2info').innerHTML = PARTS[p];
    };
    $(el, '#ks-f2').querySelectorAll('.w-part').forEach((s) => {
      s.onclick = () => sel(s.dataset.p);
      s.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel(s.dataset.p); } };
    });
    mountMcq($(el, '#ks-m2a'), sc.step2Q[0]);
    mountMcq($(el, '#ks-m2b'), sc.step2Q[1]);
  }

  /* ---------------- 3 · Stage 3 (basamak fonksiyonu) */
  function s3(el, sc) {
    const P = sc.main.P, sol = sc.main.sol, W = P.W, w3 = P.w[2], b3 = P.b[2];
    let dSel = Math.min(w3, W);
    let solved = 0;

    el.innerHTML = `${kick('Geriye hesap · Üçüncü aşama')}<h2>Stage 3: f<sub>3</sub>(d) bir basamak fonksiyonudur</h2>
    <p>Sondan başa başlıyoruz. <b>Stage 3</b>'te çantaya yalnız <b>Tip 3</b> (ağırlık <b>w<sub>3</sub> = ${w3}</b>, fayda <b>b<sub>3</sub> = ${b3}</b>) konabilir:</p>
    <div class="ks-model">f<sub>3</sub>(d) = max { ${b3}x<sub>3</sub> }, &nbsp; ${w3}x<sub>3</sub> ≤ d, &nbsp; x<sub>3</sub> ∈ {0, 1, 2, …} &nbsp; ⇒ &nbsp; x<sub>3</sub>(d) = ⌊d ÷ ${w3}⌋, &nbsp; f<sub>3</sub>(d) = ${b3}·x<sub>3</sub>(d)</div>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="ks-c3" viewBox="0 0 680 230" role="img" aria-label="Stage 3 f3(d) basamak fonksiyonu grafiği"></svg></div>
      <label style="display:block;font-size:13.5px;margin-top:6px">Kalan kapasite: <b>d = <span id="ks-vd3">${dSel}</span></b>
        <input type="range" id="ks-sd3" min="0" max="${W}" step="1" value="${dSel}" aria-label="Stage 3 kalan kapasite d">
      </label>
      <div class="w-kpi" id="ks-k3"></div>
    </div>
    <div id="ks-q3a"></div>
    <div id="ks-q3b"></div>
    <div id="ks-q3c"></div>
    <p class="w-note" id="ks-w3">Üç soru doğru cevaplanınca tüm Stage 3 özet tablosu açılır.</p>
    <div id="ks-done3" hidden></div>`;

    const svg = $(el, '#ks-c3');

    function draw() {
      $(el, '#ks-vd3').textContent = String(dSel);
      const x3 = sol.x[3][dSel], f3 = sol.f[3][dSel], rem = dSel - w3 * x3;
      const H = 230, Ws = fitW(svg, H, 680, 340);
      const narrow = Ws < 460;
      const L = 40, Rt = 18, T = 26, B = 38;
      const fMax = Math.max(b3, sol.f[3][W]);
      const ymax = fMax * 1.18;
      const X = (d) => L + (d / W) * (Ws - L - Rt);
      const Y = (v) => H - B - (v / ymax) * (H - T - B);

      let g = '';
      // Yatay ızgara: basamak seviyeleri (0, b3, 2*b3, ...)
      const maxSteps = Math.floor(W / w3);
      for (let k = 0; k <= maxSteps; k++) {
        const yv = k * b3;
        const py = Y(yv);
        g += `<line x1="${L}" y1="${py.toFixed(1)}" x2="${Ws - Rt}" y2="${py.toFixed(1)}" stroke="var(--line)" stroke-width="0.9" stroke-dasharray="${k === 0 ? '' : '3 3'}"/>`;
        g += `<text x="${L - 7}" y="${(py + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11.5px">${yv}</text>`;
      }
      // Eksenler
      g += `<line x1="${L}" y1="${H - B}" x2="${Ws - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      const xStep = narrow && W > 10 ? 2 : 1;
      for (let d = 0; d <= W; d += xStep) {
        g += `<line x1="${X(d).toFixed(1)}" y1="${H - B}" x2="${X(d).toFixed(1)}" y2="${H - B + 5}" stroke="var(--ink)"/>`;
        g += `<text x="${X(d).toFixed(1)}" y="${H - B + 19}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${d}</text>`;
      }
      if (W % xStep !== 0) {
        g += `<line x1="${X(W).toFixed(1)}" y1="${H - B}" x2="${X(W).toFixed(1)}" y2="${H - B + 5}" stroke="var(--ink)"/>`;
        g += `<text x="${X(W).toFixed(1)}" y="${H - B + 19}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${W}</text>`;
      }
      g += `<text x="${Ws - Rt}" y="${H - 4}" text-anchor="end" style="font-size:11.5px;font-weight:700">kapasite d</text>`;
      g += `<text x="${L}" y="15" style="font-size:11.5px;font-weight:700">f₃(d)</text>`;

      // Basamak eğrisi
      let path = `M${X(0).toFixed(1)} ${Y(sol.f[3][0]).toFixed(1)}`;
      for (let d = 1; d <= W; d++) {
        if (sol.f[3][d] !== sol.f[3][d - 1]) {
          path += `L${X(d).toFixed(1)} ${Y(sol.f[3][d - 1]).toFixed(1)}L${X(d).toFixed(1)} ${Y(sol.f[3][d]).toFixed(1)}`;
        } else {
          path += `L${X(d).toFixed(1)} ${Y(sol.f[3][d]).toFixed(1)}`;
        }
      }
      g += `<path d="${path}" fill="none" stroke="var(--c-acc)" stroke-width="2.4"/>`;

      // Seçili d kılavuzu
      const px = X(dSel), py = Y(f3);
      g += `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${H - B}" stroke="var(--acc)" stroke-width="1.6" stroke-dasharray="4 3"/>`;

      // Tam sayı noktaları
      for (let d = 0; d <= W; d++) {
        const isCur = d === dSel;
        g += `<circle cx="${X(d).toFixed(1)}" cy="${Y(sol.f[3][d]).toFixed(1)}" r="${isCur ? 5.5 : 3.4}" fill="${isCur ? 'var(--acc)' : 'var(--card)'}" stroke="${isCur ? 'var(--acc)' : 'var(--c-acc)'}" stroke-width="2"/>`;
      }

      // Seçili nokta etiketi (çerçeve içinde)
      const lbl = `f₃(${dSel}) = ${f3}`;
      const lx = clamp(px, L + 44, Ws - Rt - 44);
      const ly = Math.max(T + 6, py - 10);
      g += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--acc);font-family:var(--mono);font-weight:700;font-size:12px">${lbl}</text>`;
      svg.innerHTML = g;

      $(el, '#ks-k3').innerHTML = `
        <div><div class="k">Kapasite d</div><div class="v">${dSel}</div></div>
        <div><div class="k">Sığan Tip 3: x<sub>3</sub>(d)</div><div class="v ac">${x3}</div></div>
        <div><div class="k">Fayda: f<sub>3</sub>(d)</div><div class="v hi">${f3}</div></div>
        <div><div class="k">Artan boşluk</div><div class="v">${rem}</div></div>`;
    }

    const doneOne = () => {
      solved++;
      if (solved === 3) {
        const ds = Array.from({ length: W + 1 }, (_, i) => i);
        $(el, '#ks-w3').hidden = true;
        const box = $(el, '#ks-done3');
        box.hidden = false;
        box.innerHTML = `<div class="w-callout"><b>Stage 3 tamamlandı.</b> Her ${w3} birimlik eşikte fayda +${b3} sıçrar; aradaki kapasitelerde sabit kalır.</div>
        <div class="w-tblwrap"><table class="w-tbl">
          <thead><tr><th>d</th>${ds.map((d) => `<th>${d}</th>`).join('')}</tr></thead>
          <tbody>
            <tr><td><b>f<sub>3</sub>(d)</b></td>${ds.map((d) => `<td class="num hl">${sol.f[3][d]}</td>`).join('')}</tr>
            <tr><td><b>x<sub>3</sub>(d)</b></td>${ds.map((d) => `<td class="num">${sol.x[3][d]}</td>`).join('')}</tr>
          </tbody>
        </table></div>`;
      }
    };

    const specs = stage3Specs(P, sol);
    mountQ($(el, '#ks-q3a'), specs[0], doneOne);
    mountQ($(el, '#ks-q3b'), specs[1], doneOne);
    mountQ($(el, '#ks-q3c'), specs[2], doneOne);
    $(el, '#ks-sd3').addEventListener('input', (e) => { dSel = clamp(+e.target.value, 0, W); draw(); });
    onResize(el, draw);
    draw();
  }

  /* ---------------- 4 · Stage 2 */
  function s4(el, sc) {
    const M = sc.main, P = M.P, sol = M.sol, W = P.W, dA = M.dA;
    const w2 = P.w[1], b2 = P.b[1];
    const maxPrev = Math.min(w2, dA - 1);
    let dPrev = maxPrev;
    const st = { tbl: false, q: 0 };
    const ds = Array.from({ length: W + 1 }, (_, i) => i);

    el.innerHTML = `${kick('Geriye hesap · İkinci aşama')}<h2>Stage 2: Tip 2 ile Tip 3'ü birlikte eniyile</h2>
    <p>Stage 2 recursion'ı: <b>f<sub>2</sub>(d) = max { ${b2}x<sub>2</sub> + f<sub>3</sub>(d − ${w2}x<sub>2</sub>) }</b> (${w2}x<sub>2</sub> ≤ d). Dikkat: d &lt; ${w2} için hiç Tip 2 sığmadığından doğrudan <b>f<sub>2</sub>(d) = f<sub>3</sub>(d)</b> ve <b>x<sub>2</sub>(d) = 0</b> olur.</p>
    <div class="w-tblwrap" style="margin-bottom:10px"><table class="w-tbl">
      <thead><tr><th>d</th>${ds.map((d) => `<th>${d}</th>`).join('')}</tr></thead>
      <tbody><tr><td><b>f<sub>3</sub>(d)</b></td>${ds.map((d) => `<td class="num">${sol.f[3][d]}</td>`).join('')}</tr></tbody>
    </table></div>

    <div class="w-box">
      <p style="margin-top:0"><b>Küçük kapasite önizlemesi (d = 0..${maxPrev}):</b> Tip 2 (w<sub>2</sub> = ${w2}, b<sub>2</sub> = ${b2}) adaylarının toplam faydaya katkısı:</p>
      <div class="w-svgwrap"><svg class="w-chart" id="ks-c4" viewBox="0 0 680 205" role="img" aria-label="Stage 2 aday toplamları çubuk grafiği"></svg></div>
      <label style="display:block;font-size:13.5px;margin-top:4px">Önizleme kapasitesi: <b>d = <span id="ks-vd4">${dPrev}</span></b>
        <input type="range" id="ks-sd4" min="0" max="${maxPrev}" step="1" value="${dPrev}" aria-label="Stage 2 önizleme kapasitesi d">
      </label>
      <div class="w-note" id="ks-p4info"></div>
    </div>

    <h3 style="margin:14px 0 6px">Şimdi d = ${dA} satırlarını doldur</h3>
    <p class="w-note" style="margin-top:0">Her uygun x<sub>2</sub> için ${b2}x<sub>2</sub> + f<sub>3</sub>(${dA} − ${w2}x<sub>2</sub>) toplamını hesapla:</p>
    <div id="ks-t4"></div>
    <div id="ks-q4a"></div>
    <div id="ks-q4b"></div>
    <div id="ks-q4c"></div>
    <p class="w-note" id="ks-w4">Tablo ve üç soru doğru tamamlanınca tüm Stage 2 özet tablosu açılır.</p>
    <div id="ks-sum4" hidden></div>`;

    const svg = $(el, '#ks-c4');

    function drawPrev() {
      $(el, '#ks-vd4').textContent = String(dPrev);
      const cands = sol.cand[2][dPrev];
      const bestV = sol.f[2][dPrev], bestX = sol.x[2][dPrev];
      const H = 205, Ws = fitW(svg, H, 680, 340);
      const L = 38, Rt = 16, T = 32, B = 34;
      const ymax = Math.max(10, sol.f[2][maxPrev] * 1.32, b2 * 1.32);
      const Y = (v) => H - B - (v / ymax) * (H - T - B);
      const n = cands.length;
      const cw = (Ws - L - Rt) / Math.max(n, 3);
      const bw = Math.min(62, cw * 0.5);
      const xOff = L + ((Ws - L - Rt) - n * cw) / 2;

      let g = '';
      g += `<rect x="${L}" y="7" width="11" height="11" rx="2" fill="var(--c-var)"/>`;
      g += `<text x="${L + 16}" y="17" style="fill:var(--ink);font-size:11.5px;font-weight:600">${b2}x₂</text>`;
      g += `<rect x="${L + 74}" y="7" width="11" height="11" rx="2" fill="var(--c-acc)"/>`;
      g += `<text x="${L + 90}" y="17" style="fill:var(--ink);font-size:11.5px;font-weight:600">f₃(d − ${w2}x₂)</text>`;

      const step = ymax > 25 ? 10 : 5;
      for (let yv = 0; yv <= ymax; yv += step) {
        const py = Y(yv);
        if (py < T) continue;
        g += `<line x1="${L}" y1="${py.toFixed(1)}" x2="${Ws - Rt}" y2="${py.toFixed(1)}" stroke="var(--line)" stroke-width="0.8"/>`;
        g += `<text x="${L - 7}" y="${(py + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11.5px">${yv}</text>`;
      }
      g += `<line x1="${L}" y1="${H - B}" x2="${Ws - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;

      cands.forEach((c, i) => {
        const cx = xOff + cw * (i + 0.5);
        const b2v = b2 * c.x, f3v = sol.f[3][dPrev - w2 * c.x];
        const yBot = Y(0), yMid = Y(b2v), yTop = Y(c.v);
        const isBest = c.x === bestX;
        if (b2v > 0) g += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${yMid.toFixed(1)}" width="${bw.toFixed(1)}" height="${(yBot - yMid).toFixed(1)}" fill="var(--c-var)" opacity="0.85"/>`;
        if (f3v > 0) g += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${yTop.toFixed(1)}" width="${bw.toFixed(1)}" height="${(yMid - yTop).toFixed(1)}" fill="var(--c-acc)" opacity="0.85"/>`;
        if (isBest) g += `<rect x="${(cx - bw / 2 - 2).toFixed(1)}" y="${(yTop - 2).toFixed(1)}" width="${(bw + 4).toFixed(1)}" height="${Math.max(4, yBot - yTop + 4).toFixed(1)}" fill="none" stroke="var(--good)" stroke-width="2.2" rx="4"/>`;
        g += `<text x="${cx.toFixed(1)}" y="${Math.max(T + 4, yTop - 7).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:${isBest ? 'var(--good)' : 'var(--ink)'};font-family:var(--mono);font-weight:700;font-size:12px">${c.v}${isBest ? '*' : ''}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${H - B + 19}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-size:12px">x₂=${c.x}</text>`;
      });
      svg.innerHTML = g;

      $(el, '#ks-p4info').innerHTML = `d = ${dPrev}: ` +
        cands.map((c) => `x<sub>2</sub> = ${c.x} ⇒ ${b2 * c.x} + f<sub>3</sub>(${dPrev - w2 * c.x}) = <b>${c.v}${c.x === bestX ? '*' : ''}</b>`).join(' · ') +
        ` ⇒ <b>f<sub>2</sub>(${dPrev}) = ${bestV}</b>, x<sub>2</sub>(${dPrev}) = ${bestX}.`;
    }

    const checkAll = () => {
      if (st.tbl && st.q === 3) {
        $(el, '#ks-w4').hidden = true;
        const box = $(el, '#ks-sum4');
        box.hidden = false;
        box.innerHTML = `<div class="w-callout"><b>Stage 2 tamamlandı.</b> Tüm kapasiteler için f<sub>2</sub>(d) ve x<sub>2</sub>(d) özet tablosu:</div>
        <div class="w-tblwrap"><table class="w-tbl">
          <thead><tr><th>d</th>${ds.map((d) => `<th>${d}</th>`).join('')}</tr></thead>
          <tbody>
            <tr><td><b>f<sub>3</sub>(d)</b></td>${ds.map((d) => `<td class="num">${sol.f[3][d]}</td>`).join('')}</tr>
            <tr><td><b>f<sub>2</sub>(d)</b></td>${ds.map((d) => `<td class="num hl">${sol.f[2][d]}</td>`).join('')}</tr>
            <tr><td><b>x<sub>2</sub>(d)</b></td>${ds.map((d) => `<td class="num">${sol.x[2][d]}</td>`).join('')}</tr>
          </tbody>
        </table></div>`;
      }
    };

    mountTable($(el, '#ks-t4'), stage2TableSpec(P, sol, dA), () => { st.tbl = true; checkAll(); });
    const s2sp = stage2Specs(P, sol, dA);
    ['#ks-q4a', '#ks-q4b', '#ks-q4c'].forEach((id, i) => mountQ($(el, id), s2sp[i], () => { st.q++; checkAll(); }));
    $(el, '#ks-sd4').addEventListener('input', (e) => { dPrev = clamp(+e.target.value, 0, maxPrev); drawPrev(); });
    onResize(el, drawPrev);
    drawPrev();
  }

  /* ---------------- 5 · Stage 1 ve ileri izleme */
  function s5(el, sc) {
    const P = sc.main.P, sol = sc.main.sol, W = P.W;
    const [w1, w2, w3] = P.w, [b1, b2, b3] = P.b;
    const [n1, n2, n3] = sol.counts;
    const d2 = W - w1 * n1, d3 = d2 - w2 * n2;
    const ds = Array.from({ length: W + 1 }, (_, i) => i);
    const st = { tbl: false, s1: 0, ret: [false, false, false] };

    el.innerHTML = `${kick('Son aşama ve ileri izleme')}<h2>Stage 1: yalnız f<sub>1</sub>(${W}) gerekir, sonra ileri izle</h2>
    <p>Başlangıç kapasitesi kesin olarak <b>W = ${W}</b> olduğu için Stage 1'de yalnız <b>f<sub>1</sub>(${W}) = max { ${b1}x<sub>1</sub> + f<sub>2</sub>(${W} − ${w1}x<sub>1</sub>) }</b> hesaplanır (${w1}x<sub>1</sub> ≤ ${W}).</p>
    <div class="w-tblwrap" style="margin-bottom:10px"><table class="w-tbl">
      <thead><tr><th>d</th>${ds.map((d) => `<th>${d}</th>`).join('')}</tr></thead>
      <tbody>
        <tr><td><b>f<sub>2</sub>(d)</b></td>${ds.map((d) => `<td class="num">${sol.f[2][d]}</td>`).join('')}</tr>
        <tr><td><b>x<sub>2</sub>(d)</b></td>${ds.map((d) => `<td class="num">${sol.x[2][d]}</td>`).join('')}</tr>
        <tr><td><b>x<sub>3</sub>(d)</b></td>${ds.map((d) => `<td class="num">${sol.x[3][d]}</td>`).join('')}</tr>
      </tbody>
    </table></div>

    <div id="ks-t5"></div>
    <div id="ks-q5a"></div>
    <div id="ks-q5b"></div>

    <p class="w-note" id="ks-w5ret">İleri izleme (retrace) bölümü, Stage 1 tablosu ve iki soru doğru cevaplanınca açılır.</p>
    <div id="ks-ret5" hidden>
      <h3 style="margin:16px 0 6px">İleri izle (retrace): her eşyadan kaç adet?</h3>
      <p class="w-note" style="margin-top:0">Stage 1'de <b>x<sub>1</sub>(${W}) = ${n1}</b> bulundu. Şimdi kalan ağırlığı hesaplayıp Stage 2 ve Stage 3 kararlarını oku:</p>
      <div class="w-box">
        <div class="w-svgwrap"><svg class="w-chart" id="ks-c5" viewBox="0 0 680 150" role="img" aria-label="İleri izleme kapasite akış şeması"></svg></div>
      </div>
      <div id="ks-r5a"></div>
      <p class="w-note" id="ks-w5bc">Tip 2 ve Tip 3 soruları, kalan kapasite d<sub>2</sub> doğru bulununca açılır.</p>
      <div id="ks-r5bc" hidden>
        <div id="ks-r5b"></div>
        <div id="ks-r5c"></div>
      </div>
      <div id="ks-done5"></div>
    </div>`;

    const svg = $(el, '#ks-c5');

    function drawFlow() {
      if (!svg || $(el, '#ks-ret5').hidden) return;
      const H = 150, Ws = fitW(svg, H, 680, 340);
      const narrow = Ws < 460;
      const pad = narrow ? 6 : 16;
      const gap = narrow ? 20 : 44;
      const bw = (Ws - 2 * pad - 2 * gap) / 3;
      const bh = 86, y0 = 32;
      const stages = [
        {
          title: narrow ? 'Tip 1' : 'Stage 1 · Tip 1',
          inTxt: `d₁ = ${W}`,
          decTxt: `x₁ = ${n1}`,
          retTxt: `b = ${b1 * n1}`,
          ok: true,
        },
        {
          title: narrow ? 'Tip 2' : 'Stage 2 · Tip 2',
          inTxt: st.ret[0] ? `d₂ = ${d2}` : 'd₂ = ?',
          decTxt: st.ret[1] ? `x₂ = ${n2}` : 'x₂ = ?',
          retTxt: st.ret[1] ? `b = ${b2 * n2}` : 'b = ?',
          ok: st.ret[1],
        },
        {
          title: narrow ? 'Tip 3' : 'Stage 3 · Tip 3',
          inTxt: st.ret[1] ? `d₃ = ${d3}` : 'd₃ = ?',
          decTxt: st.ret[2] ? `x₃ = ${n3}` : 'x₃ = ?',
          retTxt: st.ret[2] ? `b = ${b3 * n3}` : 'b = ?',
          ok: st.ret[2],
        },
      ];

      let g = `<defs><marker id="ks-arr5" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L9 5L0 9z" fill="var(--acc)"/></marker></defs>`;
      stages.forEach((s, i) => {
        const x = pad + i * (bw + gap), cx = x + bw / 2;
        g += `<rect x="${x.toFixed(1)}" y="${y0}" width="${bw.toFixed(1)}" height="${bh}" rx="10" fill="${s.ok ? 'var(--good-soft)' : 'var(--bg)'}" stroke="${s.ok ? 'var(--good)' : 'var(--line)'}" stroke-width="${s.ok ? 2 : 1.4}"/>`;
        g += `<text x="${cx.toFixed(1)}" y="${y0 - 9}" text-anchor="middle" style="fill:var(--ink);font-weight:700;font-size:12px">${s.title}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${y0 + 24}" text-anchor="middle" style="fill:var(--muted);font-family:var(--mono);font-size:11.5px">${s.inTxt}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${y0 + 49}" text-anchor="middle" style="fill:${s.ok ? 'var(--good)' : 'var(--acc)'};font-family:var(--mono);font-weight:700;font-size:13px">${s.decTxt}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${y0 + 72}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-size:11.5px">${s.retTxt}</text>`;
        if (i < 2) {
          const ax1 = x + bw + 3, ax2 = x + bw + gap - 4, ay = y0 + bh / 2;
          g += `<line x1="${ax1.toFixed(1)}" y1="${ay}" x2="${ax2.toFixed(1)}" y2="${ay}" stroke="var(--acc)" stroke-width="2" marker-end="url(#ks-arr5)"/>`;
          const kTxt = i === 0 ? (st.ret[0] ? String(d2) : '?') : (st.ret[1] ? String(d3) : '?');
          g += `<text x="${((ax1 + ax2) / 2).toFixed(1)}" y="${ay - 10}" text-anchor="middle" style="fill:var(--acc);font-family:var(--mono);font-weight:700;font-size:11.5px">${kTxt}</text>`;
        }
      });
      svg.innerHTML = g;
    }

    const upd = () => {
      const s1Done = st.tbl && st.s1 === 2;
      $(el, '#ks-w5ret').hidden = s1Done;
      $(el, '#ks-ret5').hidden = !s1Done;
      $(el, '#ks-w5bc').hidden = !s1Done || st.ret[0];
      $(el, '#ks-r5bc').hidden = !(s1Done && st.ret[0]);
      if (s1Done) drawFlow();
      if (s1Done && st.ret.every(Boolean)) {
        const used = w1 * n1 + w2 * n2 + w3 * n3;
        $(el, '#ks-done5').innerHTML = `<div class="w-callout"><b>Optimal çözüm tamam: (${n1}, ${n2}, ${n3})</b> (${packSummaryText(sol.counts)}). Ağırlık: ${w1}·${n1} + ${w2}·${n2} + ${w3}·${n3} = <b>${used}</b> ≤ ${W}. Fayda: ${b1}·${n1} + ${b2}·${n2} + ${b3}·${n3} = <b>${sol.z}</b> = f<sub>1</sub>(${W}) ✓.</div>` +
          (P.notes ? `<div class="ks-warn"><b>Ders notundaki yazım hatası (s. 101):</b> Notlardaki sonuç cümlesinde "maximum benefit … <b>f<sub>3</sub>(10) = 25</b>" yazıyor. Oysa f<sub>3</sub>(10) = 24 değeridir (2 adet Tip 3); doğrusu <b>f<sub>1</sub>(10) = 25</b> olmalıdır.</div>` : '');
      }
    };

    mountTable($(el, '#ks-t5'), stage1TableSpec(P, sol), () => { st.tbl = true; upd(); });
    const s1sp = stage1Specs(P, sol);
    mountQ($(el, '#ks-q5a'), s1sp[0], () => { st.s1++; upd(); });
    mountQ($(el, '#ks-q5b'), s1sp[1], () => { st.s1++; upd(); });
    const rsp = retraceSpecs(P, sol);
    ['#ks-r5a', '#ks-r5b', '#ks-r5c'].forEach((id, i) => mountQ($(el, id), rsp[i], () => { st.ret[i] = true; upd(); }));
    onResize(el, drawFlow);
    upd();
  }

  /* ---------------- 6 · Alternatif g(w) */
  function s6(el, sc) {
    const P = sc.main.P, sol = sc.main.sol, solG = sc.main.solG, W = P.W;
    const wMin = Math.min(...P.w);
    const tr = traceG(P, solG);
    let done = false;

    el.innerHTML = `${kick('Alternatif formülasyon')}<h2>Tek indeksle ileri doldur: g(w)</h2>
    <p>Ders notu (8) denklemi stage indeksini tamamen kaldırır. <b>g(w)</b>, kapasitesi w olan bir çantanın (tüm eşya tipleri serbestçe kullanılarak) elde edebileceği maksimum fayda olsun:</p>
    <div class="ks-model">g(w) = max<sub>j: w<sub>j</sub> ≤ w</sub> { b<sub>j</sub> + g(w − w<sub>j</sub>) }, &nbsp;&nbsp; w &lt; ${wMin} için g(w) = 0</div>
    ${itemsTableHtml(P)}
    <p class="w-note">Tabloyu <b>w = 0</b> değerinden <b>w = ${W}</b> değerine doğru doldur. Her satırda daha önce hesapladığın g(w − w<sub>j</sub>) değerlerini topla ve en büyüğünü yaz:</p>
    <div id="ks-t6"></div>
    <p class="w-note" id="ks-w6">Tablo doğru tamamlanınca g(w) grafiği ve geri izleme yolu açılır.</p>
    <div id="ks-done6" hidden>
      <div class="w-box">
        <div class="w-svgwrap"><svg class="w-chart" id="ks-c6" viewBox="0 0 680 210" role="img" aria-label="g(w) değerleri ve geri izleme sıçramaları"></svg></div>
      </div>
      <div class="ks-trace" id="ks-tr6"></div>
      <div class="w-callout"><b>Aynı sonuç: g(${W}) = ${solG.z} = f<sub>1</sub>(${W}) ✓.</b> İki farklı recursion aynı maksimum faydaya ulaşır.</div>
    </div>`;

    function drawG() {
      const svg = $(el, '#ks-c6');
      if (!svg || !done) return;
      const H = 210, Ws = fitW(svg, H, 680, 340);
      const narrow = Ws < 460;
      const L = 38, Rt = 18, T = 26, B = 36;
      const ymax = Math.max(10, solG.z * 1.2);
      const Y = (v) => H - B - (v / ymax) * (H - T - B);
      const cw = (Ws - L - Rt) / (W + 1);
      const bw = Math.min(34, cw * 0.68);
      const pathWs = new Set(tr.steps.map((s) => s.w));

      let g = '';
      const step = ymax > 40 ? 20 : ymax > 20 ? 10 : 5;
      for (let yv = 0; yv <= ymax; yv += step) {
        const py = Y(yv);
        if (py < T) continue;
        g += `<line x1="${L}" y1="${py.toFixed(1)}" x2="${Ws - Rt}" y2="${py.toFixed(1)}" stroke="var(--line)" stroke-width="0.8"/>`;
        g += `<text x="${L - 7}" y="${(py + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11.5px">${yv}</text>`;
      }
      g += `<line x1="${L}" y1="${H - B}" x2="${Ws - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;

      for (let w = 0; w <= W; w++) {
        const cx = L + cw * (w + 0.5);
        const top = Y(solG.g[w]);
        const h = Math.max(0, H - B - top);
        const onPath = pathWs.has(w);
        if (h > 0) {
          g += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${onPath ? 'var(--good)' : 'var(--acc)'}" opacity="${onPath ? '0.88' : '0.45'}"/>`;
        }
        if (!narrow || w % 2 === 0 || w === W) {
          if (solG.g[w] > 0 && (!narrow || onPath || w === W)) {
            g += `<text x="${cx.toFixed(1)}" y="${Math.max(T + 4, top - 6).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:${onPath ? 'var(--good)' : 'var(--ink)'};font-family:var(--mono);font-weight:700;font-size:11.5px">${solG.g[w]}</text>`;
          }
          g += `<text x="${cx.toFixed(1)}" y="${H - B + 19}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${w}</text>`;
        }
      }
      g += `<text x="${Ws - Rt}" y="16" text-anchor="end" style="fill:var(--good);font-weight:700;font-size:11.5px">Yeşil: g(${W}) izleme adımları</text>`;
      svg.innerHTML = g;
    }

    mountTable($(el, '#ks-t6'), altGTableSpec(P, solG), () => {
      done = true;
      $(el, '#ks-w6').hidden = true;
      $(el, '#ks-done6').hidden = false;
      const lines = tr.steps.map((s) => {
        const tieTxt = s.ties.length > 1 ? ` <span class="w-note">(eşitlik: Tip ${s.ties.map((t) => t + 1).join(' veya ')})</span>` : '';
        return `g(${s.w}) = b<sub>${s.j + 1}</sub> + g(${s.next}) = ${s.bj} + ${solG.g[s.next]} = ${solG.g[s.w]} ⇒ <b>Tip ${s.j + 1}</b> al${tieTxt}`;
      });
      if (tr.rem > 0) lines.push(`g(${tr.rem}) = 0 ⇒ dur (${tr.rem} birim boş kalır).`);
      else lines.push(`g(0) = 0 ⇒ dur.`);
      $(el, '#ks-tr6').innerHTML = `<b>g(${W}) geri izlemesi:</b><br>${lines.join('<br>')}<br>Sonuç: <b>${packSummaryText(solG.counts)}</b>, toplam fayda <b>${solG.z}</b>.`;
      drawG();
    });
    onResize(el, drawG);
  }

  /* ---------------- 7 · İki yöntemin farkı ve unbounded / 0-1 ayrımı */
  function s7(el, sc) {
    const M = sc.main, P = M.P, sol = M.sol, opt01 = M.opt01, W = P.W;
    let mode = 'unb';

    el.innerHTML = `${kick('Karşılaştırma ve sınırlar')}<h2>f<sub>t</sub>(d) ile g(w) farkı ve 0-1 ayrımı</h2>
    <p>İki formülasyon unbounded knapsack için aynı optimumu verir, ama <b>neyi sakladıkları</b> ve hangi problem türlerine genişletilebildikleri farklıdır:</p>
    <div class="w-tblwrap"><table class="w-tbl">
      <thead><tr><th>Özellik</th><th>Stage modeli: f<sub>t</sub>(d)</th><th>Alternatif: g(w)</th></tr></thead>
      <tbody>
        <tr><td><b>Ne saklar?</b></td><td>Eşya tipi sırası t ve kalan kapasite d (2 boyutlu)</td><td>Yalnız kapasite w (1 boyutlu dizi)</td></tr>
        <tr><td><b>Hesap yönü</b></td><td>Stage'lerde geriye: t = 3 → 2 → 1</td><td>Kapasitede ileriye: w = 0 → ${W}</td></tr>
        <tr><td><b>Adım kararı</b></td><td>Tip t eşyadan kaç adet x<sub>t</sub> alınacağı</td><td>Sıradaki tek eşya j hangisi</td></tr>
        <tr><td><b>0-1 knapsack (bu bölümde yok)</b></td><td><b>Evet:</b> x<sub>t</sub> ∈ {0, 1} kısıtıyla doğrudan uyar</td><td><b>Hayır:</b> alınan eşyayı hatırlamaz, tekrar seçebilir</td></tr>
      </tbody>
    </table></div>

    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
        <div class="w-seg" id="ks-seg7" role="group" aria-label="Knapsack türü seçimi">
          <button type="button" data-m="unb" class="on">Unbounded (x<sub>t</sub> ≥ 0)</button>
          <button type="button" data-m="z1">0-1 (x<sub>t</sub> ∈ {0, 1})</button>
        </div>
        <span class="w-note">0-1 knapsack ders notunun bu bölümünde yok</span>
      </div>
      <div class="w-kpi" id="ks-k7"></div>
      <div id="ks-info7" class="ks-fbox" style="margin-bottom:0"></div>
    </div>

    <div id="ks-m7a"></div>
    <div id="ks-m7b"></div>`;

    function drawMode() {
      const isUnb = mode === 'unb';
      const cnt = isUnb ? sol.counts : opt01.counts;
      const ev = evalPack(P, cnt[0], cnt[1], cnt[2]);
      $(el, '#ks-k7').innerHTML = `
        <div><div class="k">Kısıt</div><div class="v">${isUnb ? 'xₜ ∈ {0, 1, 2, …}' : 'xₜ ∈ {0, 1}'}</div></div>
        <div><div class="k">Optimal bileşim</div><div class="v">(${cnt.join(', ')})</div></div>
        <div><div class="k">Ağırlık</div><div class="v">${ev.used} (sınır ${W})</div></div>
        <div><div class="k">Maksimum fayda</div><div class="v ${isUnb ? 'hi' : 'ac'}">${ev.benefit}</div></div>`;
      $(el, '#ks-info7').innerHTML = isUnb
        ? `<b>Unbounded knapsack (notlardaki model):</b> Aynı eşyadan birden fazla alınabildiği için <b>${packSummaryText(cnt)}</b> seçilir ve fayda <b>${ev.benefit}</b> olur. Hem f<sub>t</sub>(d) hem g(w) bu sonucu verir.`
        : `<b>0-1 knapsack (bu bölümde yok):</b> Her eşya tipinden en fazla 1 adet alınabildiğinde en iyi seçim <b>${packSummaryText(cnt)}</b> olur ve fayda <b>${ev.benefit}</b> değerine düşer (unbounded: ${sol.z}). Burada f<sub>t</sub>(d) modelinde x<sub>t</sub> ∈ {0, 1} yazmak yeterlidir; ancak g(w) aynı eşyayı tekrar seçeceği için çalışmaz.`;
    }

    $(el, '#ks-seg7').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      mode = b.dataset.m;
      $(el, '#ks-seg7').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.m === mode));
      drawMode();
    }));
    mountMcq($(el, '#ks-m7a'), sc.step7Q[0]);
    mountMcq($(el, '#ks-m7b'), sc.step7Q[1]);
    drawMode();
  }

  /* ---------------- 8 · Sıra sende */
  function s8(el, sc) {
    const T = sc.turn, P = T.P, sol = T.sol, solG = T.solG, W = P.W;
    const [w1, w2, w3] = P.w, [b1, b2, b3] = P.b;
    const [n1, n2, n3] = sol.counts;
    const st = { tbl: false, s1: 0, ret: 0 };

    el.innerHTML = `${kick(P.notInNotes ? 'Sıra sende · Yeni örnek (notlarda yok)' : 'Sıra sende · Yeni sayılar')}<h2>Baştan sona kendin çöz</h2>
    <div class="w-quote">Kapasitesi <b>W = ${W} birim</b> olan çantayı aşağıdaki üç eşya tipiyle (her tipten sınırsız adet) doldurup maksimum faydayı ve optimal adetleri bul.${P.notInNotes ? ' <span class="w-note">(notlarda yok)</span>' : ''}</div>
    ${itemsTableHtml(P)}

    <h3 style="margin:14px 0 6px">1) Stage 3 ve Stage 2 tablosunu doldur</h3>
    <p class="w-note" style="margin-top:0">f<sub>3</sub>(d) = ${b3}·⌊d ÷ ${w3}⌋ sütunu ve d ≤ ${w2} örnek satırları hazır. d = ${w2 + 1}, …, ${W} için f<sub>2</sub>(d) = max{ ${b2}x<sub>2</sub> + f<sub>3</sub>(d − ${w2}x<sub>2</sub>) } ve x<sub>2</sub>(d) değerlerini yaz:</p>
    <div id="ks-t8"></div>

    <p class="w-note" id="ks-w8a">Stage 1 soruları, Stage 2 tablosu doğru tamamlanınca açılır.</p>
    <div id="ks-p8a" hidden>
      <h3 style="margin:14px 0 6px">2) Stage 1</h3>
      <div id="ks-q8a"></div>
      <div id="ks-q8b"></div>
    </div>

    <p class="w-note" id="ks-w8b" hidden>İleri izleme (retrace) soruları, Stage 1 doğru cevaplanınca açılır.</p>
    <div id="ks-p8b" hidden>
      <h3 style="margin:14px 0 6px">3) İleri izle: optimal eşya adetleri</h3>
      <div id="ks-q8c"></div>
      <div id="ks-q8d"></div>
      <div id="ks-q8e"></div>
    </div>
    <div id="ks-done8"></div>`;

    const upd = () => {
      $(el, '#ks-p8a').hidden = !st.tbl;
      $(el, '#ks-w8a').hidden = st.tbl;
      const s1Done = st.s1 === 2;
      $(el, '#ks-w8b').hidden = !st.tbl || s1Done;
      $(el, '#ks-p8b').hidden = !(st.tbl && s1Done);
      if (st.tbl && s1Done && st.ret === 3) {
        const used = w1 * n1 + w2 * n2 + w3 * n3;
        $(el, '#ks-done8').innerHTML = `<div class="w-callout"><b>Çözüm tamam.</b> Optimal adetler <b>(${n1}, ${n2}, ${n3})</b> (${packSummaryText(sol.counts)}). Ağırlık: ${w1}·${n1} + ${w2}·${n2} + ${w3}·${n3} = <b>${used}</b> ≤ ${W}. Fayda: ${b1}·${n1} + ${b2}·${n2} + ${b3}·${n3} = <b>${sol.z}</b> = f<sub>1</sub>(${W}) = g(${W}) ✓.</div>`;
      }
    };

    mountTable($(el, '#ks-t8'), turnTableSpec(T), () => { st.tbl = true; upd(); });
    const s1sp = turnStage1Specs(T);
    mountQ($(el, '#ks-q8a'), s1sp[0], () => { st.s1++; upd(); });
    mountQ($(el, '#ks-q8b'), s1sp[1], () => { st.s1++; upd(); });
    const rsp = turnRetraceSpecs(T);
    mountQ($(el, '#ks-q8c'), rsp[0], () => { st.ret++; upd(); });
    mountQ($(el, '#ks-q8d'), rsp[1], () => { st.ret++; upd(); });
    mountQ($(el, '#ks-q8e'), rsp[2], () => { st.ret++; upd(); });
    upd();
  }

  /* ---------------- 9 · Özet ve tuzak testi */
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 5 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Problem türünü doğrula:</b> Unbounded knapsack'te aynı eşyadan istenen sayıda konabilir (x<sub>t</sub> ∈ {0, 1, 2, …}). Fayda/ağırlık oranına göre açgözlü doldurma tam sayı kısıtı yüzünden optimumu kaçırabilir.</li>
      <li><b>Stage, state ve recursion'ı yaz:</b> Stage t = Tip t, …, T; state d = kalan kapasite. <b>f<sub>t</sub>(d) = max<sub>w<sub>t</sub>x<sub>t</sub> ≤ d</sub> { b<sub>t</sub>x<sub>t</sub> + f<sub>t+1</sub>(d − w<sub>t</sub>x<sub>t</sub>) }</b>, sınır koşulu <b>f<sub>T+1</sub>(d) = 0</b>.</li>
      <li><b>Sondan başa doldur:</b> Son stage bir basamak fonksiyonudur: x<sub>T</sub>(d) = ⌊d ÷ w<sub>T</sub>⌋, f<sub>T</sub>(d) = b<sub>T</sub>x<sub>T</sub>(d). Ara stage'lerde d &lt; w<sub>t</sub> için doğrudan f<sub>t</sub>(d) = f<sub>t+1</sub>(d), x<sub>t</sub>(d) = 0 yaz.</li>
      <li><b>Stage 1 ve ileri izleme (retrace):</b> Yalnız başlangıç kapasitesi için <b>f<sub>1</sub>(W)</b> ve <b>x<sub>1</sub>(W)</b> hesapla. Sonra W → W − w<sub>1</sub>x<sub>1</sub> → … sırasıyla kalan ağırlıktan x<sub>2</sub>, x<sub>3</sub> kararlarını oku; Σ w<sub>j</sub>x<sub>j</sub> ≤ W ve Σ b<sub>j</sub>x<sub>j</sub> = f<sub>1</sub>(W) kontrolünü yap.</li>
      <li><b>Alternatif g(w) yolunu tanı:</b> <b>g(w) = max<sub>j: w<sub>j</sub> ≤ w</sub> { b<sub>j</sub> + g(w − w<sub>j</sub>) }</b> tek indeksle w = 0 değerinden W değerine ileri doldurulur ve unbounded knapsack'te aynı optimumu verir (0-1 knapsack bu bölümde yok; onda g(w) tek başına çalışmaz).</li>
    </ol></div>
    <div id="ks-quiz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/dp-knapsack">🧮 Knapsack alıştırması</a>
      <a class="btn ghost" href="#/t/6.5.2/kavram">✅ 6.5.2 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 99–101 (Winston 18.4).</p>`;

    mountQuiz($(el, '#ks-quiz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    K.injectStyle('ks-walk-style', CSS);
    K.mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '6.5.2',
    title: 'Adım adım: DP – Knapsack Problem',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      solve,
      solveG,
      notesProblem,
      turnSeed0,
      genMain,
      genTurn,
      evalPack,
      solveGreedy,
      solve01,
      pickStage2Target,
      traceG,
      step2Mcqs,
      stage3Specs,
      stage2TableSpec,
      stage2Specs,
      stage1TableSpec,
      stage1Specs,
      retraceSpecs,
      altGTableSpec,
      step7Mcqs,
      turnTableSpec,
      turnStage1Specs,
      turnRetraceSpecs,
      genQuiz,
    },
  });
})();
