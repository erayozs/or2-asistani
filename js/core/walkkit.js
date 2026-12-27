/* Adım adım interaktif anlatımların (js/walks/*.js) ortak araçları: OR.walkKit.
   Saf kısım (sayı biçimi, tuzak, mcq, geometri) Node'da da çalışır; DOM yalnız mount*, fitW, plane ve drag içinde kullanılır.
   Örnek kullanım: js/walks/golden-section.js. Test yardımcıları: tests/walk-kit.js. */
(function () {
  const OR = window.OR;

  // ------------------------------------------------------------------ sayılar (ekranda hep ondalık, eksi işareti "−")
  const mi = (s) => String(s).replace(/-/g, '−');
  const dec = (x, p = 4) => mi(Number((Number(x) + 0).toFixed(p)).toString()); // 0.5, −1.25, 3
  const f2 = (x) => mi((Number(x) + 0).toFixed(2));
  const f4 = (x) => mi((Number(x) + 0).toFixed(4));
  const num = (v) => { // "0,5", "−1.2" → sayı; geçersizse NaN
    const s = String(v).trim().replace(',', '.').replace(/−/g, '-');
    if (s === '') return NaN;
    const x = Number(s);
    return Number.isFinite(x) ? x : NaN;
  };
  const near = (x, a, tol) => Math.abs(x - a) <= tol;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const subs = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[+d]);

  /* Tuzak: girilen x, v değerine yakınsa msg gösterilir. v doğru cevaba 0.01'den yakınsa tuzak kurulmaz
     (null döner; yuvarlama hatasına yanlış teşhis koymasın). msg hatanın nedenini söyler, doğru cevabı söylemez. */
  const trap = (ans, v, tol, msg) => (Math.abs(v - ans) > 0.01 ? [(x) => near(x, v, tol), msg] : null);

  // Şıkları karıştırır. ans: doğru şıkkın sırası, why: { şık sırası: neden yanlış }
  function mcq(r, q, opts, ans, ex, why, extra) {
    const idx = r ? r.shuffle(opts.map((_, i) => i)) : opts.map((_, i) => i);
    const w = {};
    idx.forEach((o, i) => { if (why && why[o]) w[i] = why[o]; });
    return Object.assign({ q, opts: idx.map((i) => opts[i]), ans: idx.indexOf(ans), ex, why: w }, extra || {});
  }

  // ------------------------------------------------------------------ geometri (saf)
  // Yan yana iki etiketin merkezlerini çakışmayacak ve [lo, hi] dışına taşmayacak şekilde ayarlar (w: genişlik)
  function placePair(c1, w1, c2, w2, lo, hi) {
    const need = (w1 + w2) / 2 + 6;
    if (c2 - c1 < need) {
      const mid = (c1 + c2) / 2;
      c1 = mid - need / 2;
      c2 = mid + need / 2;
    }
    if (c2 + w2 / 2 > hi) { c2 = hi - w2 / 2; c1 = Math.min(c1, c2 - need); }
    if (c1 - w1 / 2 < lo) { c1 = lo + w1 / 2; c2 = Math.max(c2, c1 + need); }
    return [c1, c2];
  }

  // Çokgeni a·x + b·y ≤ c yarı-düzlemiyle keser (≥ için işaretleri ters ver). pts: [[x, y], ...]
  function clipHalf(pts, a, b, c) {
    const out = [];
    const v = (p) => a * p[0] + b * p[1] - c;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], vp = v(p), vq = v(q);
      if (vp <= 1e-9) out.push(p);
      if ((vp < -1e-9 && vq > 1e-9) || (vp > 1e-9 && vq < -1e-9)) {
        const t = vp / (vp - vq);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    });
    return out;
  }

  // a·x + b·y = c doğrusunun [x0, x1] × [y0, y1] penceresindeki parçası: [[x, y], [x, y]] ya da null
  function lineInBox(a, b, c, x0, x1, y0, y1) {
    const ps = [];
    const add = (x, y) => {
      if (x < x0 - 1e-9 || x > x1 + 1e-9 || y < y0 - 1e-9 || y > y1 + 1e-9) return;
      if (!ps.some((p) => Math.abs(p[0] - x) + Math.abs(p[1] - y) < 1e-7)) ps.push([x, y]);
    };
    if (Math.abs(b) > 1e-12) { add(x0, (c - a * x0) / b); add(x1, (c - a * x1) / b); }
    if (Math.abs(a) > 1e-12) { add((c - b * y0) / a, y0); add((c - b * y1) / a, y1); }
    return ps.length >= 2 ? [ps[0], ps[1]] : null;
  }

  // f(x, y) = level eş-değer eğrisi: marching squares ile parçalar [[x1, y1, x2, y2], ...]
  function contour(f, level, x0, x1, y0, y1, n = 60) {
    const segs = [], dx = (x1 - x0) / n, dy = (y1 - y0) / n;
    const g = [];
    for (let j = 0; j <= n; j++) { g.push([]); for (let i = 0; i <= n; i++) g[j].push(f(x0 + i * dx, y0 + j * dy) - level); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts = [];
      for (let e = 0; e < 4; e++) {
        const [ai, aj] = c[e], [bi, bj] = c[(e + 1) % 4], va = g[aj][ai], vb = g[bj][bi];
        if ((va < 0) !== (vb < 0)) { const t = va / (va - vb); pts.push([x0 + (ai + t * (bi - ai)) * dx, y0 + (aj + t * (bj - aj)) * dy]); }
      }
      for (let k = 0; k + 1 < pts.length; k += 2) segs.push([pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]]);
    }
    return segs;
  }

  // ------------------------------------------------------------------ DOM yardımcıları
  const $ = (el, s) => el.querySelector(s);
  const kick = (s) => `<div class="w-kicker">${s}</div>`; // büyük harfe çevrilir: içine formül yazma
  const frac = (a, b) => `<span class="w-frac"><span>${a}</span><span>${b}</span></span>`; // yalnız formül için, sayı için değil
  const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function injectStyle(id, css) {
    if (typeof document === 'undefined' || document.getElementById(id)) return;
    const st = document.createElement('style');
    st.id = id;
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* Sayı sorusu. sp: { label, aria, ans, tol, show, sol, ok, hint, unit, traps: [trap(...)] }
     show: "Göster"in kutuya yazdığı metin, sol: çözüm satırı, ok: doğru cevap metni */
  function mountQ(slot, sp, onOk) {
    slot.className = 'w-q';
    slot.innerHTML = `<label>${sp.label}</label><div class="w-row"><input class="w-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="?" aria-label="${sp.aria || 'sayı cevabı'}">${sp.unit ? `<span class="w-note">${sp.unit}</span>` : ''}<button class="btn primary sm" type="button">Kontrol</button><button class="btn ghost sm" type="button">Göster</button></div><div class="w-fb"></div>`;
    const inp = slot.querySelector('input'), bs = slot.querySelectorAll('button'), fb = slot.querySelector('.w-fb');
    let done = false;
    const ok = (html) => { fb.className = 'w-fb ok'; fb.innerHTML = html; slot.classList.add('solved'); if (!done) { done = true; if (onOk) onOk(); } };
    const check = () => {
      const x = num(inp.value);
      if (Number.isNaN(x)) { fb.className = 'w-fb bad'; fb.innerHTML = 'Bir sayı yaz (ondalık için nokta da virgül de olur).'; return; }
      if (near(x, sp.ans, sp.tol || 1e-6)) { ok('✓ ' + (sp.ok || 'Doğru!')); return; }
      const tr = (sp.traps || []).filter(Boolean).find((t) => t[0](x));
      fb.className = 'w-fb bad';
      fb.innerHTML = '✗ ' + (tr ? tr[1] : sp.hint || 'Henüz değil, tekrar dene.');
    };
    bs[0].onclick = check;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    bs[1].onclick = () => { inp.value = sp.show; ok('→ ' + sp.sol); };
  }

  // Çoktan seçmeli. sp: mcq(...) çıktısı. onFirst(doğruMu): yalnız ilk cevapta; onRight(): doğru cevap verilince
  function mountMcq(slot, sp, onFirst, onRight) {
    slot.className = 'w-mcq';
    slot.innerHTML = `<div class="w-mq">${sp.q}</div><div class="w-opts"${sp.optw ? ` style="--optw:${sp.optw}px"` : ''}>${sp.opts.map((o, i) => `<button class="w-opt" type="button" data-i="${i}">${o}</button>`).join('')}</div><div class="w-fb"></div>`;
    const fb = slot.querySelector('.w-fb');
    let first = true;
    slot.querySelectorAll('.w-opt').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.i, right = i === sp.ans;
      slot.querySelectorAll('.w-opt').forEach((x) => x.classList.remove('right', 'wrong'));
      b.classList.add(right ? 'right' : 'wrong');
      fb.className = 'w-fb ' + (right ? 'ok' : 'bad');
      fb.innerHTML = right ? '✓ ' + sp.ex : '✗ ' + ((sp.why && sp.why[i]) || 'Bu değil, tekrar dene.');
      if (first) { first = false; if (onFirst) onFirst(right); }
      if (right && onRight) onRight();
    }));
  }

  // qslots(n) ile açılan #wq1..#wqn yuvalarına sırayla sayı soruları; hepsi çözülünce done()
  function chain(el, specs, done) {
    let solved = 0;
    specs.forEach((sp, i) => mountQ($(el, '#wq' + (i + 1)), sp, () => { if (sp.after) sp.after(); if (++solved === specs.length && done) done(); }));
  }
  const qslots = (n) => Array.from({ length: n }, (_, i) => `<div id="wq${i + 1}"></div>`).join('');

  // Tuzak testi: MCQ listesi + ilk denemede doğru sayacı
  function mountQuiz(slot, list) {
    slot.innerHTML = `<div class="w-row" style="justify-content:space-between"><b>Tuzak testi</b><span class="w-note w-score">0 / ${list.length} cevaplandı</span></div>${list.map(() => '<div class="w-quizq"></div>').join('')}`;
    let ans = 0, right = 0;
    slot.querySelectorAll('.w-quizq').forEach((s, i) => mountMcq(s, list[i], (ok) => {
      ans++;
      if (ok) right++;
      slot.querySelector('.w-score').innerHTML = ans < list.length
        ? `${ans} / ${list.length} cevaplandı · ilk denemede doğru: ${right}`
        : `<b style="color:var(--ink)">İlk denemede ${right} / ${list.length} doğru</b>${right === list.length ? ' · hazırsın' : ' · yanlış yaptıklarına tekrar bak'}`;
    }));
  }

  /* Doldurulan tablo. t: { head: [html], rows: [[hücre]], hint }
     hücre: html metni ya da { ans, tol, show, aria, traps, hint } (öğrenci doldurur). Hepsi doğruysa onOk(). */
  function mountTable(slot, t, onOk) {
    const cells = [];
    const td = (c, i, j) => {
      if (c === null || typeof c !== 'object') return `<td class="num">${c}</td>`;
      cells.push(c);
      return `<td class="num"><input class="w-in w-cell" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="?" data-k="${cells.length - 1}" aria-label="${c.aria || `satır ${i + 1}, sütun ${j + 1}`}"></td>`;
    };
    slot.innerHTML = `<div class="w-tblwrap"><table class="w-tbl"><thead><tr>${t.head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r, i) => `<tr>${r.map((c, j) => td(c, i, j)).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="w-row" style="margin-top:8px"><button class="btn primary sm" type="button">Kontrol</button><button class="btn ghost sm" type="button">Göster</button></div><div class="w-fb"></div>`;
    const inps = [...slot.querySelectorAll('.w-cell')], bs = slot.querySelectorAll('button'), fb = slot.querySelector('.w-fb');
    let done = false;
    const finish = (html) => { fb.className = 'w-fb ok'; fb.innerHTML = html; if (!done) { done = true; if (onOk) onOk(); } };
    const check = () => {
      let bad = null, empty = 0;
      inps.forEach((inp, k) => {
        const c = cells[k], x = num(inp.value), good = near(x, c.ans, c.tol || 1e-6);
        inp.classList.toggle('right', good);
        inp.classList.toggle('wrong', !good && !Number.isNaN(x));
        if (Number.isNaN(x)) empty++;
        else if (!good && !bad) bad = { c, x };
      });
      if (!bad && !empty) return finish('✓ Tablo doğru.');
      const tr = bad && (bad.c.traps || []).filter(Boolean).find((q) => q[0](bad.x));
      fb.className = 'w-fb bad';
      fb.innerHTML = bad ? '✗ ' + (tr ? tr[1] : bad.c.hint || t.hint || 'Kırmızı hücreleri yeniden hesapla.') : `${empty} hücre boş.`;
      return undefined;
    };
    bs[0].onclick = check;
    inps.forEach((inp) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); }));
    bs[1].onclick = () => {
      inps.forEach((inp, k) => { inp.value = cells[k].show !== undefined ? cells[k].show : dec(cells[k].ans); inp.classList.remove('wrong'); inp.classList.add('right'); });
      finish('→ Tablo dolduruldu.');
    };
  }

  // ------------------------------------------------------------------ SVG
  // Tarama deseni (atılan / uygun olmayan bölge): renge ek olarak desen. Kullanım: fill="url(#id)"
  function hatchDef(id, color) {
    return `<defs><pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="${color || 'var(--bad)'}" stroke-width="1.6" stroke-opacity="0.32"/></pattern></defs>`;
  }

  /* Dar kapsayıcıda (telefon) grafiği dar viewBox ile çiz: ölçek ~1 kalır, yazılar küçülmez.
     Her çizimin başında çağır ve dönen W'yi kullan. SVG yazıları en az 11px olsun. */
  function fitW(svg, H, wide = 680, narrow = 340) {
    const box = svg.parentElement;
    const w = (box && box.clientWidth) || window.innerWidth - 64;
    const W = w < 560 ? narrow : wide;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    return W;
  }
  function onResize(el, draw) {
    const h = () => { if (el.isConnected) draw(); else window.removeEventListener('resize', h); };
    window.addEventListener('resize', h);
  }

  /* İki değişkenli düzlem. o: { x: [x0, x1], y: [y0, y1], xt, yt (eksen adımı), xl, yl (eksen adı), W, narrow, H }
     Her çizimde yeniden çağır. H verilmezse iki eksen aynı ölçekte olur (çemberler çember görünür).
     Dönen: { W, H, X, Y, inv(ev) → [x, y], axes(), line(a, b, c, attrs), poly(pts, attrs), segs(contour(...), attrs), dot(x, y, attrs) } */
  function plane(svg, o) {
    const [x0, x1] = o.x, [y0, y1] = o.y;
    const L = 34, Rt = 16, T = 20, B = 32;
    const box = svg.parentElement, bw = (box && box.clientWidth) || window.innerWidth - 64;
    const W = bw < 560 ? o.narrow || 340 : o.W || 460;
    const H = o.H || Math.round(T + B + ((W - L - Rt) * (y1 - y0)) / (x1 - x0));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.style.maxWidth = Math.round(W * 1.15) + 'px';
    svg.style.margin = '0 auto';
    const X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - Rt);
    const Y = (v) => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);
    const n = (v) => v.toFixed(1);
    const ticks = (a, b, s) => { const r = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + 1e-9; v += s) r.push(Math.abs(v) < 1e-9 ? 0 : v); return r; };
    return {
      W, H, X, Y,
      inv(ev) {
        const rc = svg.getBoundingClientRect();
        const px = ((ev.clientX - rc.left) / rc.width) * W, py = ((ev.clientY - rc.top) / rc.height) * H;
        return [clamp(x0 + ((px - L) / (W - L - Rt)) * (x1 - x0), x0, x1), clamp(y0 + ((H - B - py) / (H - T - B)) * (y1 - y0), y0, y1)];
      },
      axes() {
        const ax = clamp(0, y0, y1), ay = clamp(0, x0, x1);
        let g = `<line x1="${n(X(x0))}" y1="${n(Y(ax))}" x2="${n(X(x1))}" y2="${n(Y(ax))}" stroke="var(--ink)" stroke-width="1.3"/><line x1="${n(X(ay))}" y1="${n(Y(y0))}" x2="${n(X(ay))}" y2="${n(Y(y1))}" stroke="var(--ink)" stroke-width="1.3"/>`;
        const st = 'style="font-family:var(--mono);font-size:11px"';
        ticks(x0, x1, o.xt || 1).forEach((v) => { g += `<line x1="${n(X(v))}" y1="${n(Y(ax))}" x2="${n(X(v))}" y2="${n(Y(ax) + 4)}" stroke="var(--ink)"/><text x="${n(X(v))}" y="${n(H - B + 16)}" text-anchor="middle" ${st}>${dec(v, 2)}</text>`; });
        ticks(y0, y1, o.yt || 1).forEach((v) => { g += `<line x1="${n(X(ay) - 4)}" y1="${n(Y(v))}" x2="${n(X(ay))}" y2="${n(Y(v))}" stroke="var(--ink)"/><text x="${L - 7}" y="${n(Y(v) + 4)}" text-anchor="end" ${st}>${dec(v, 2)}</text>`; });
        if (o.xl) g += `<text x="${W - 2}" y="${H - 3}" text-anchor="end" style="font-size:12px;font-weight:700">${o.xl}</text>`;
        if (o.yl) g += `<text x="4" y="11" style="font-size:12px;font-weight:700">${o.yl}</text>`;
        return g;
      },
      line(a, b, c, attrs) {
        const s = lineInBox(a, b, c, x0, x1, y0, y1);
        return s ? `<line x1="${n(X(s[0][0]))}" y1="${n(Y(s[0][1]))}" x2="${n(X(s[1][0]))}" y2="${n(Y(s[1][1]))}" ${attrs || ''}/>` : '';
      },
      poly: (pts, attrs) => (pts.length > 2 ? `<polygon points="${pts.map((p) => `${n(X(p[0]))},${n(Y(p[1]))}`).join(' ')}" ${attrs || ''}/>` : ''),
      segs: (ss, attrs) => (ss.length ? `<path d="${ss.map((s) => `M${n(X(s[0]))} ${n(Y(s[1]))}L${n(X(s[2]))} ${n(Y(s[3]))}`).join('')}" fill="none" ${attrs || ''}/>` : ''),
      dot: (x, y, attrs) => `<circle cx="${n(X(x))}" cy="${n(Y(y))}" r="5" ${attrs || ''}/>`,
    };
  }

  /* Sürükleme. Tutamaç: <g class="w-handle" data-h="ad"> (içinde r ≥ 16 saydam daire olsun).
     onMove(ad, ev) her harekette çağrılır; konumu plane.inv(ev) ile al, durumu değiştir, yeniden çiz.
     Her sürüklemenin klavyeyle çalışan input[type=range] karşılığı da olmalı. */
  function drag(svg, onMove) {
    let h = null;
    svg.addEventListener('pointerdown', (ev) => {
      const t = ev.target.closest && ev.target.closest('.w-handle');
      if (!t) return;
      h = t.dataset.h;
      if (svg.setPointerCapture) svg.setPointerCapture(ev.pointerId);
    });
    svg.addEventListener('pointermove', (ev) => { if (h !== null) onMove(h, ev); });
    const end = () => { h = null; };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
  }

  /* Adım çerçevesi (noktalar, senaryo şeridi, İleri/Geri). d: { steps, render, scenario }
     steps[i]: { t: başlık, sc: senaryo sayılarını kullanır, nt: varsayılan (seed 0) sayıları ders notundaki örnek }
     render[i](el, sc): adımı el içine çizer. scenario(seed): seed 0 → varsayılan, { seed, def, ... } döner. */
  function mountWalk(host, o, d) {
    o = o || {};
    const S = d.steps;
    let sc = d.scenario(o.seed || 0);
    let cur = clamp(o.step || 0, 0, S.length - 1);
    const seen = new Set();
    host.classList.add('walk');

    function go(i, scroll) {
      cur = clamp(i, 0, S.length - 1);
      seen.add(cur);
      const st = S[cur];
      host.innerHTML = `
        <div class="w-bar">
          <div class="w-dots">${S.map((s, j) => `<button class="w-dot ${j === cur ? 'cur' : seen.has(j) ? 'seen' : ''}" type="button" data-j="${j}" title="${j + 1}. ${s.t}" aria-label="Adım ${j + 1}: ${s.t}"></button>`).join('')}</div>
          <span class="w-cnt">${cur + 1} / ${S.length}</span>
        </div>
        ${st.sc ? `<div class="w-scn">${sc.def ? `📘 Sayılar: ${st.nt ? 'ders notu örneği' : 'varsayılan örnek'}` : `🎲 Sayılar: yeni üretildi <span class="seed" title="Bu bağlantı aynı sayıları tekrar açar">#${sc.seed}</span>`}<button class="btn ghost sm" type="button" data-w="renew">🎲 Yeni sayılar</button>${sc.def ? '' : `<button class="btn ghost sm" type="button" data-w="def">📘 ${st.nt ? 'Ders notu örneğine' : 'Varsayılan örneğe'} dön</button>`}</div>` : ''}
        <div class="w-stage"></div>
        <div class="w-nav">
          <button class="btn ghost" type="button" data-w="prev" ${cur === 0 ? 'disabled' : ''}>← Geri</button>
          ${st.sc ? '<button class="btn ghost sm" type="button" data-w="renew">🎲 Bu adım, yeni sayılarla</button>' : ''}
          <button class="btn primary" type="button" data-w="next">${cur === S.length - 1 ? 'Yeni sayılarla baştan ↺' : 'İleri: ' + S[cur + 1].t + ' →'}</button>
        </div>`;
      host.querySelectorAll('.w-dot').forEach((b) => (b.onclick = () => go(+b.dataset.j, true)));
      host.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => {
        const w = b.dataset.w;
        if (w === 'prev') go(cur - 1, true);
        else if (w === 'next') { if (cur === S.length - 1) { sc = d.scenario(OR.newSeed()); go(0, true); } else go(cur + 1, true); }
        else if (w === 'renew') { sc = d.scenario(OR.newSeed()); go(cur, false); }
        else if (w === 'def') { sc = d.scenario(0); go(cur, false); }
      }));
      d.render[cur](host.querySelector('.w-stage'), sc);
      if (o.onState) o.onState(cur, sc.seed);
      if (scroll && typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        const y = host.getBoundingClientRect().top + window.scrollY - 70;
        if (window.scrollY > y) window.scrollTo(0, Math.max(0, y));
      }
    }
    go(cur, false);
  }

  OR.walkKit = {
    mi, dec, f2, f4, num, near, clamp, subs, trap, mcq,
    placePair, clipHalf, lineInBox, contour,
    $, kick, frac, reducedMotion, injectStyle,
    mountQ, mountMcq, chain, qslots, mountQuiz, mountTable,
    hatchDef, fitW, onResize, plane, drag, mountWalk,
  };
})();
