/* App shell: layout, hash router, topic pages, drill pages, mixed quiz, progress. Loaded LAST. */
(function () {
  const OR = window.OR;
  const esc = (s) => OR.util.esc(s);

  // ------------------------------------------------------------ progress (localStorage)
  const PKEY = 'or2.progress.v1';
  const OKEY = 'or2.drillopts.v1';
  const store = {
    read(k) {
      try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; }
    },
    write(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ }
    },
  };
  OR.progress = {
    all: () => store.read(PKEY),
    get: (key) => store.read(PKEY)[key],
    add(key, c, t) {
      const p = store.read(PKEY);
      const e = p[key] || { c: 0, t: 0, n: 0 };
      e.c += c; e.t += t; e.n += 1; e.last = Date.now();
      p[key] = e;
      store.write(PKEY, p);
      renderNav();
    },
    reset() { store.write(PKEY, {}); renderNav(); },
  };
  OR.drillOpts = {
    get(id) {
      const d = OR.drills[id];
      const saved = store.read(OKEY)[id] || {};
      const out = {};
      (d.options || []).forEach((o) => { out[o.key] = saved[o.key] !== undefined ? saved[o.key] : o.default; });
      return out;
    },
    set(id, opts) {
      const all = store.read(OKEY);
      all[id] = opts;
      store.write(OKEY, all);
    },
  };
  // Çıkmış soruların "kafama oturma" seviyesi: { [soruNo]: 1|2|3 }
  const RKEY = 'or2.examrate.v1';
  const RLEVELS = [
    { v: 1, label: 'Oturmadı', cls: 'r1' },
    { v: 2, label: 'Kısmen oturdu', cls: 'r2' },
    { v: 3, label: 'Oturdu', cls: 'r3' },
  ];
  OR.examRate = {
    all: () => store.read(RKEY),
    get: (n) => store.read(RKEY)[n] || 0,
    set(n, v) {
      const r = store.read(RKEY);
      if (v) r[n] = v; else delete r[n];
      store.write(RKEY, r);
    },
  };
  const pct = (e) => (e && e.t ? Math.round((100 * e.c) / e.t) : null);
  const topicScore = (t) => {
    const p = OR.progress.all();
    let c = 0, tt = 0;
    const keys = ['concept:' + t.id].concat(t.drills.map((d) => 'drill:' + d));
    keys.forEach((k) => { if (p[k]) { c += p[k].c; tt += p[k].t; } });
    return tt ? Math.round((100 * c) / tt) : null;
  };

  // ------------------------------------------------------------ layout
  let side, main;
  function shell() {
    document.body.innerHTML = `
      <header class="top">
        <button class="menu" aria-label="Menü">☰</button>
        <a href="#/" class="brand"><span class="logo">OR 2</span><span class="bt">Asistanı <small>Bölüm 1 – 6</small></span></a>
        <nav class="topnav">
          <a href="#/exam">📝 Çıkmış Sorular</a>
          <a href="#/quiz">🎯 Karışık Quiz</a>
          <a href="#/cheat">📇 Formül Kartı</a>
        </nav>
        <button type="button" class="theme-btn" aria-pressed="false"></button>
      </header>
      <div class="layout">
        <aside class="side"></aside>
        <main class="main" id="main"></main>
      </div>`;
    side = document.querySelector('.side');
    main = document.querySelector('#main');
    document.querySelector('.menu').addEventListener('click', () => document.body.classList.toggle('nav-open'));
    const themeButton = document.querySelector('.theme-btn');
    const isDark = () => document.documentElement.dataset.theme === 'dark'
      || (!document.documentElement.dataset.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const updateThemeButton = () => {
      const dark = isDark();
      const label = dark ? 'Açık temaya geç' : 'Koyu temaya geç';
      themeButton.innerHTML = `<span aria-hidden="true">${dark ? '☀' : '☾'}</span><span class="tl">${dark ? 'Açık' : 'Koyu'}</span>`;
      themeButton.setAttribute('aria-label', label);
      themeButton.title = label;
      themeButton.setAttribute('aria-pressed', String(dark));
    };
    updateThemeButton();
    themeButton.addEventListener('click', () => {
      const theme = isDark() ? 'light' : 'dark';
      document.documentElement.dataset.theme = theme;
      try { localStorage.setItem('or2.theme.v1', theme); } catch (e) { /* keep the selection for this page */ }
      updateThemeButton();
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (!document.documentElement.dataset.theme) updateThemeButton();
    });
  }

  function renderNav() {
    if (!side) return;
    const cur = location.hash;
    let h = `<a class="nav-home" href="#/">🏠 Ana sayfa</a>`;
    Object.keys(OR.chapters).map(Number).forEach((ch) => {
      h += `<div class="nav-ch">${OR.chapters[ch]}</div>`;
      OR.topics.filter((t) => t.ch === ch).forEach((t) => {
        const sc = topicScore(t);
        const badge = sc === null ? '' : `<span class="badge ${sc >= 80 ? 'hi' : sc >= 50 ? 'mid' : 'lo'}">%${sc}</span>`;
        const active = cur.startsWith('#/t/' + t.id + '/') || cur === '#/t/' + t.id || (cur.startsWith('#/d/') && t.drills.includes(cur.split('/')[2]));
        h += `<a class="nav-t${active ? ' active' : ''}" href="#/t/${t.id}"><span class="tid">${OR.topicLabel(t)}</span><span class="tt">${esc(t.title)}</span>${badge}</a>`;
      });
    });
    if (OR.exams) {
      h += `<div class="nav-ch">📝 Çıkmış Sorular</div>`;
      const rated = Object.keys(OR.examRate.all()).length;
      h += `<a class="nav-t${cur.startsWith('#/exam/seviye') ? ' active' : ''}" href="#/exam/seviye"><span class="tid">📊</span><span class="tt">Seviyeye göre</span><span class="badge">${rated}/${OR.exams.list.length}</span></a>`;
      OR.exams.topics.forEach((et) => {
        const n = OR.exams.list.filter((q) => q.topic === et.id).length;
        if (!n) return;
        h += `<a class="nav-t${cur === '#/exam/' + et.id || cur.startsWith('#/exam/' + et.id + '/') ? ' active' : ''}" href="#/exam/${et.id}"><span class="tid">${et.icon}</span><span class="tt">${esc(et.title)}</span><span class="badge">${n}</span></a>`;
      });
    }
    h += `<div class="nav-ch">Diğer</div>
      <a class="nav-t${cur.startsWith('#/quiz') ? ' active' : ''}" href="#/quiz"><span class="tid">🎯</span><span class="tt">Karışık Quiz</span></a>
      <a class="nav-t${cur.startsWith('#/cheat') ? ' active' : ''}" href="#/cheat"><span class="tid">📇</span><span class="tt">Formül Kartı</span></a>`;
    side.innerHTML = h;
  }

  // ------------------------------------------------------------ pages
  function home() {
    const drillCards = Object.keys(OR.chapters).map(Number).map((ch) => {
      const ids = OR.topics.filter((t) => t.ch === ch).flatMap((t) => t.drills).filter((id) => OR.drills[id]);
      return ids.length ? `<h3 class="subsec">${OR.chapters[ch]}</h3><div class="cards">${ids.map((id) => drillCard(OR.drills[id])).join('')}</div>` : '';
    }).join('');
    const chapterCards = Object.keys(OR.chapters).map(Number).map((ch) => {
      const ts = OR.topics.filter((t) => t.ch === ch);
      const nq = ts.reduce((n, t) => n + (OR.content.concepts[t.id] || []).length, 0);
      const nd = ts.flatMap((t) => t.drills).filter((id) => OR.drills[id]).length;
      const [, name] = OR.chapters[ch].split(' · ');
      return `<a class="dcard" href="#/t/${ts[0].id}">
        <div class="dtop"><span class="dtopic">Bölüm ${ch}</span></div>
        <div class="dtitle">${esc(name || OR.chapters[ch])}</div>
        <div class="ddesc">${ts.length} konu · ${nq} kavram sorusu${nd ? ` · ${nd} alıştırma` : ''}</div>
        <div class="dgo">Başla →</div></a>`;
    }).join('');
    const p = OR.progress.all();
    const rows = OR.topics
      .map((t) => {
        const c = p['concept:' + t.id];
        const ds = t.drills.map((d) => p['drill:' + d]).filter(Boolean);
        const dc = ds.reduce((s, e) => s + e.c, 0), dt = ds.reduce((s, e) => s + e.t, 0);
        const cell = (v, n) => (v === null ? '<td class="muted">—</td>' : `<td><span class="badge ${v >= 80 ? 'hi' : v >= 50 ? 'mid' : 'lo'}">%${v}</span> <small class="muted">${n}</small></td>`);
        return `<tr><td><a href="#/t/${t.id}">${OR.topicLabel(t)} ${esc(t.title)}</a></td>${cell(pct(c), c ? c.t + ' soru' : '')}${cell(dt ? Math.round((100 * dc) / dt) : null, dt ? dt + ' adım' : '')}</tr>`;
      })
      .join('');
    main.innerHTML = `
      <section class="hero">
        <h1>OR 2 Asistanı</h1>
        <p>Ders notlarının (Topcu &amp; Kabak) tamamı: <b>IP formülasyonu ve çözümü</b>, <b>Goal Programming</b>,
        <b>Nonlinear Programming</b>, <b>Interior Point</b> ve <b>Dynamic Programming</b>.</p>
        <div class="how">
          <div><b>1 · Özet</b><br>Her konunun kısa, Türkçe özeti (terimler İngilizce, sınavdaki gibi).</div>
          <div><b>🧭 Adım Adım</b><br>Tıklayarak ilerleyen, kendi sayılarınla denenen interaktif anlatım. Olan konular: ${OR.topics.filter((x) => OR.walks[x.id]).map((x) => `<a href="#/t/${x.id}/adim" title="${esc(x.title)}">${OR.topicLabel(x)}</a>`).join(', ')}.</div>
          <div><b>2 · Kavram Testi</b><br>Notlardaki tanım ve formülasyonlara dayalı çoktan seçmeli sorular.</div>
          <div><b>3 · Alıştırma</b><br>Her seferinde <b>yeni sayılarla üretilen</b> problemler, adım adım çözülür ve anında kontrol edilir.</div>
          <div><b>4 · Karışık Quiz</b><br>Seçtiğin konulardan rastgele soru + üretilmiş problemlerle deneme sınavı.</div>
        </div>
        <div class="herobtns"><a class="btn primary" href="#/t/1.0">Baştan başla →</a><a class="btn ghost" href="#/exam">📝 Çıkmış sorular</a><a class="btn ghost" href="#/quiz">🎯 Karışık quiz</a><a class="btn ghost" href="#/cheat">📇 Formül kartı</a></div>
        <p class="disclaimer">Prof. Dr. Y. İlker Topcu &amp; Prof. Dr. Özgür Kabak'ın <i>Operations Research II</i> ders notlarına dayanan, <b>gayriresmî</b> bir çalışma aracıdır; hocalar veya İTÜ ile bağlantılı değildir. Notlardaki örneklerin çoğu Winston, <i>Operations Research: Applications and Algorithms</i> kaynaklıdır. Bu sitedeki özet ve sorularda hata olabilir; bir yerde emin olamazsan ders notlarını esas al.</p>
      </section>
      <h2 class="sec">📚 Bölümler</h2>
      <div class="cards">${chapterCards}</div>
      <h2 class="sec">🧮 Problem üreticileri</h2>
      ${drillCards || '<p class="muted">Yükleniyor…</p>'}
      <h2 class="sec">📈 İlerleme</h2>
      <table class="prog"><tr><th>Konu</th><th>Kavram testi</th><th>Alıştırmalar</th></tr>${rows}</table>
      <p><button class="btn ghost sm" id="resetp">İlerlemeyi sıfırla</button></p>`;
    document.getElementById('resetp').addEventListener('click', () => {
      if (confirm('Tüm ilerleme kaydı silinsin mi?')) { OR.progress.reset(); home(); }
    });
  }

  function drillCard(d) {
    const t = OR.topicById(d.topic);
    return `<a class="dcard" href="#/d/${d.id}">
      <div class="dtop"><span class="dtopic">${t ? t.id : ''}</span>${(() => { const e = OR.progress.get('drill:' + d.id); return e ? `<span class="badge ${pct(e) >= 80 ? 'hi' : pct(e) >= 50 ? 'mid' : 'lo'}">%${pct(e)} · ${e.n}×</span>` : ''; })()}</div>
      <div class="dtitle">${esc(d.title)}</div>
      <div class="ddesc">${d.description || ''}</div>
      <div class="dgo">Başla →</div></a>`;
  }

  function topicNavLinks(t) {
    const i = OR.topics.indexOf(t);
    const prev = OR.topics[i - 1], next = OR.topics[i + 1];
    return `<div class="pn">${prev ? `<a class="btn ghost" href="#/t/${prev.id}">← ${OR.topicLabel(prev)} ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="btn ghost" href="#/t/${next.id}">${next.id} ${esc(next.title)} →</a>` : ''}</div>`;
  }

  function topicPage(id, tab, rest) {
    const t = OR.topicById(id);
    if (!t) return home();
    const concepts = OR.content.concepts[id] || [];
    const drills = t.drills.filter((d) => OR.drills[d]);
    const walk = OR.walks && OR.walks[id];
    tab = tab || 'ozet';
    if (tab === 'adim' && !walk) tab = 'ozet';
    const tabs = `
      <div class="tabs">
        <a class="tab ${tab === 'ozet' ? 'active' : ''}" href="#/t/${id}/ozet">📖 Özet</a>
        ${walk ? `<a class="tab ${tab === 'adim' ? 'active' : ''}" href="#/t/${id}/adim">🧭 Adım Adım <span class="cnt">${walk.steps.length}</span></a>` : ''}
        <a class="tab ${tab === 'kavram' ? 'active' : ''}" href="#/t/${id}/kavram">✅ Kavram Testi <span class="cnt">${concepts.length}</span></a>
        ${drills.length ? `<a class="tab ${tab === 'alistirma' ? 'active' : ''}" href="#/t/${id}/alistirma">🧮 Alıştırma <span class="cnt">${drills.length}</span></a>` : ''}
      </div>`;
    main.innerHTML = `
      <div class="crumb">${OR.chapters[t.ch]} › ${OR.topicLabel(t)}</div>
      <h1 class="ttl">${OR.topicLabel(t)} · ${esc(t.title)} <small>ders notu s. ${t.page}</small></h1>
      ${tabs}
      <div class="tabbody"></div>`;
    const body = main.querySelector('.tabbody');
    if (tab === 'ozet') {
      const s = OR.content.summaries[id];
      body.innerHTML = `<article class="summary card">${s || '<p class="muted">Bu konunun özeti henüz eklenmedi.</p>'}</article>
        <div class="after">
          ${walk ? `<a class="btn primary" href="#/t/${id}/adim">🧭 Adım adım interaktif anlatım →</a>` : ''}
          ${concepts.length ? `<a class="btn ${walk ? 'ghost' : 'primary'}" href="#/t/${id}/kavram">Kavram testine geç (${concepts.length} soru) →</a>` : ''}
          ${drills.map((d) => `<a class="btn ${walk || concepts.length ? 'ghost' : 'primary'}" href="#/d/${d}">🧮 ${esc(OR.drills[d].title)}</a>`).join('')}
        </div>
        ${topicNavLinks(t)}`;
    } else if (tab === 'adim') {
      // #/t/<id>/adim/<adım 1..N>/<seed> — seed 0/yok = ders notu örneği; replaceState hashchange tetiklemez
      const host = document.createElement('div');
      body.appendChild(host);
      walk.mount(host, {
        step: Math.max(0, (parseInt((rest || [])[0], 10) || 1) - 1),
        seed: parseInt((rest || [])[1], 10) || 0,
        onState: (step, seed) => {
          const h = `#/t/${id}/adim/${step + 1}${seed ? '/' + seed : ''}`;
          if (location.hash !== h) { try { history.replaceState(null, '', h); } catch (e) { /* ignore */ } }
        },
      });
      body.insertAdjacentHTML('beforeend', topicNavLinks(t));
    } else if (tab === 'kavram') {
      if (!concepts.length) {
        body.innerHTML = '<p class="muted">Bu konu için kavram sorusu yok.</p>';
        return;
      }
      const ex = OR.runner.mcqExercise(`Kavram Testi · ${OR.topicLabel(t)}`, `${concepts.length} soru. Her sorunun ardından açıklama gösterilir. Puan, <b>ilk denemedeki</b> doğrulara göre hesaplanır.`, concepts);
      const host = document.createElement('div');
      body.appendChild(host);
      OR.runner.mount(host, ex, {
        onDone: (r) => { if (!r.revealed) OR.progress.add('concept:' + id, r.correct, r.total); },
        onNew: () => topicPage(id, 'kavram'),
        noFocus: true,
      });
      body.insertAdjacentHTML('beforeend', topicNavLinks(t));
    } else {
      body.innerHTML = `<div class="cards">${drills.map((d) => drillCard(OR.drills[d])).join('')}</div>${topicNavLinks(t)}`;
    }
  }

  function optionsForm(d, opts) {
    if (!d.options || !d.options.length) return '';
    return `<form class="dopts">${d.options
      .map((o) => {
        if (o.type === 'checkbox')
          return `<label class="dopt"><input type="checkbox" name="${o.key}" ${opts[o.key] ? 'checked' : ''}> ${o.label}</label>`;
        return `<label class="dopt">${o.label} <select name="${o.key}">${o.choices
          .map((c) => `<option value="${esc(c.value)}" ${String(opts[o.key]) === String(c.value) ? 'selected' : ''}>${esc(c.label)}</option>`)
          .join('')}</select></label>`;
      })
      .join('')}</form>`;
  }

  function drillPage(id, seedStr) {
    const d = OR.drills[id];
    if (!d) {
      main.innerHTML = `<p>Alıştırma bulunamadı: ${esc(id)}</p>`;
      return;
    }
    const seed = seedStr ? parseInt(seedStr, 10) : OR.newSeed();
    if (!seedStr) {
      history.replaceState(null, '', `#/d/${id}/${seed}`);
    }
    const t = OR.topicById(d.topic);
    const opts = OR.drillOpts.get(id);
    main.innerHTML = `
      <div class="crumb">${t ? `<a href="#/t/${t.id}">${OR.topicLabel(t)} ${esc(t.title)}</a> › Alıştırma` : ''}</div>
      ${d.description ? `<p class="ddesc-top">${d.description}</p>` : ''}
      ${optionsForm(d, opts)}
      <div class="drillhost"></div>`;
    const form = main.querySelector('.dopts');
    if (form)
      form.addEventListener('change', () => {
        const o = {};
        d.options.forEach((op) => {
          const el = form.elements[op.key];
          o[op.key] = op.type === 'checkbox' ? el.checked : el.value;
        });
        OR.drillOpts.set(id, o);
        drillPage(id, String(seed));
      });
    const host = main.querySelector('.drillhost');
    let ex;
    try {
      ex = d.generate(OR.rng(seed), opts);
    } catch (e) {
      console.error(e);
      host.innerHTML = `<div class="card err">Problem üretilemedi (${esc(e.message)}). <a href="#/d/${id}/${OR.newSeed()}">Tekrar dene</a></div>`;
      return;
    }
    OR.runner.mount(host, ex, {
      meta: `<span class="seed" title="Bu bağlantı aynı problemi tekrar açar">#${seed}</span>`,
      onDone: (r) => { if (!r.revealed) OR.progress.add('drill:' + id, r.correct, r.total); },
      onNew: () => { location.hash = `#/d/${id}/${OR.newSeed()}`; },
    });
  }

  // ------------------------------------------------------------ mixed quiz
  let quizSession = null;
  function quizPage() {
    const tIdx = (id) => OR.topics.findIndex((t) => t.id === id);
    const allDrills = Object.values(OR.drills).sort((a, b) => tIdx(a.topic) - tIdx(b.topic));
    main.innerHTML = `
      <h1 class="ttl">🎯 Karışık Quiz</h1>
      <p class="muted">Seçtiğin konulardan rastgele kavram soruları + (istersen) üretilmiş problemler. Deneme sınavı gibi kullan.</p>
      <form class="card quizform">
        <div class="qcol">
          <div class="qh">Konular <button type="button" class="btn ghost sm" data-sel="all">Tümü</button>${Object.keys(OR.chapters).map((ch) => `<button type="button" class="btn ghost sm" data-sel="ch${ch}">Bölüm ${ch}</button>`).join('')}<button type="button" class="btn ghost sm" data-sel="none">Hiçbiri</button></div>
          ${OR.topics
            .map((t) => `<label class="qt"><input type="checkbox" name="topic" value="${t.id}" checked> ${OR.topicLabel(t)} ${esc(t.title)} <small class="muted">(${(OR.content.concepts[t.id] || []).length})</small></label>`)
            .join('')}
        </div>
        <div class="qcol">
          <div class="qh">Ayarlar</div>
          <label class="dopt">Kavram sorusu sayısı <input type="number" name="n" value="12" min="0" max="80"></label>
          <div class="qh" style="margin-top:14px">Eklenecek üretilmiş problemler</div>
          ${allDrills
            .map((d) => `<label class="qt"><input type="checkbox" name="drill" value="${d.id}" ${['logic-constraints', 'bnb-pure', 'gp-graphical', 'hessian-classify', 'dp-inventory'].includes(d.id) ? 'checked' : ''}> ${esc(d.title)} <small class="muted">(${d.topic})</small></label>`)
            .join('')}
          <button class="btn primary" type="submit" style="margin-top:16px">Quiz'i başlat →</button>
        </div>
      </form>`;
    const form = main.querySelector('form');
    form.querySelectorAll('[data-sel]').forEach((b) =>
      b.addEventListener('click', () => {
        const m = b.dataset.sel;
        form.querySelectorAll('input[name=topic]').forEach((c) => {
          const t = OR.topicById(c.value);
          c.checked = m === 'all' || m === 'ch' + t.ch;
        });
      })
    );
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const topics = [...form.querySelectorAll('input[name=topic]:checked')].map((c) => c.value);
      const drills = [...form.querySelectorAll('input[name=drill]:checked')].map((c) => c.value);
      const n = Math.max(0, parseInt(form.elements.n.value, 10) || 0);
      const rng = OR.rng(OR.newSeed());
      const pool = [];
      topics.forEach((id) => (OR.content.concepts[id] || []).forEach((q) => pool.push(Object.assign({ _t: id }, q))));
      const picked = rng.shuffle(pool).slice(0, n);
      const items = [];
      if (picked.length) items.push({ key: 'quiz:mcq', make: () => OR.runner.mcqExercise(`Kavram soruları (${picked.length})`, 'Karışık konulardan.', picked, rng) });
      rng.shuffle(drills).forEach((id) =>
        items.push({ key: 'drill:' + id, make: () => OR.drills[id].generate(OR.rng(OR.newSeed()), OR.drillOpts.get(id)) })
      );
      if (!items.length) return alert('En az bir konu/soru ya da problem seç.');
      quizSession = { items, i: 0, scores: [] };
      runQuizItem();
    });
  }
  function runQuizItem() {
    const s = quizSession;
    if (!s) return quizPage();
    if (s.i >= s.items.length) {
      const c = s.scores.reduce((a, r) => a + r.correct, 0), t = s.scores.reduce((a, r) => a + r.total, 0);
      const p = t ? Math.round((100 * c) / t) : 0;
      main.innerHTML = `<h1 class="ttl">🎯 Quiz sonucu</h1>
        <div class="card endcard"><div class="score ${p >= 80 ? 'hi' : p >= 50 ? 'mid' : 'lo'}">${c}/${t} <small>%${p}</small></div>
        <table class="prog">${s.scores.map((r) => `<tr><td>${esc(r.title)}</td><td>${r.correct}/${r.total}</td></tr>`).join('')}</table>
        <div class="endbtns"><a class="btn primary" href="#/quiz">Yeni quiz</a><a class="btn ghost" href="#/">Ana sayfa</a></div></div>`;
      quizSession = null;
      return;
    }
    const item = s.items[s.i];
    let ex;
    try { ex = item.make(); } catch (e) { console.error(e); s.i++; return runQuizItem(); }
    main.innerHTML = `<div class="crumb">🎯 Karışık Quiz › Bölüm ${s.i + 1}/${s.items.length}</div><div class="drillhost"></div>`;
    OR.runner.mount(main.querySelector('.drillhost'), ex, {
      noFocus: true,
      onDone: (r) => {
        s.scores[s.i] = { title: ex.title, correct: r.correct, total: r.total };
        if (item.key.startsWith('drill:') && !r.revealed) OR.progress.add(item.key, r.correct, r.total);
      },
      nextLabel: s.i + 1 < s.items.length ? 'Sonraki bölüm →' : 'Sonucu gör →',
      onNext: () => { s.i++; runQuizItem(); window.scrollTo(0, 0); },
    });
  }

  // ------------------------------------------------------------ çıkmış sorular
  function typeset(el) {
    if (!window.renderMathInElement) return;
    try {
      window.renderMathInElement(el, {
        delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }],
        throwOnError: false,
      });
    } catch (e) { console.error(e); }
  }
  function rateButtons(n) {
    const cur = OR.examRate.get(n);
    return `<span class="exrate" role="group" aria-label="Soru ${n}: kafana oturma seviyesi">${RLEVELS.map((l) =>
      `<button type="button" class="${l.cls}" data-rate="${l.v}" aria-pressed="${cur === l.v}" title="${l.v} — ${l.label}">${l.v}</button>`).join('')}</span>`;
  }
  function examCard(q) {
    const refs = (q.ref || []).map((id) => OR.topicById(id)).filter(Boolean)
      .map((t) => `<a class="exref" href="#/t/${t.id}" title="${esc(t.title)}">${OR.topicLabel(t)}</a>`).join('');
    const lv = OR.examRate.get(q.n);
    return `<article class="exq card${lv ? ' lv' + lv : ''}" id="soru-${q.n}" data-n="${q.n}">
      <header class="exhead"><span class="exn">Soru ${q.n}</span><span class="extitle">${esc(q.title || '')}</span><span class="exright">${refs ? `<span class="exrefs">${refs}</span>` : ''}${rateButtons(q.n)}</span></header>
      <div class="exbody">${q.q}</div>
      ${q.fig ? `<figure class="exfig"><img src="${q.fig}" alt="Soru ${q.n} şekli" loading="lazy"></figure>` : ''}
      <button type="button" class="exbtn" aria-expanded="false"><span class="exarrow">▼</span> Çözümü göster</button>
      <div class="exsol summary" hidden>${q.ans ? `<div class="exans"><b>Cevap:</b> ${q.ans}</div>` : ''}${q.sol}</div>
    </article>`;
  }
  function toggleSol(card, open) {
    const btn = card.querySelector('.exbtn'), sol = card.querySelector('.exsol');
    if (open === undefined) open = sol.hidden;
    sol.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.innerHTML = open ? '<span class="exarrow">▲</span> Çözümü gizle' : '<span class="exarrow">▼</span> Çözümü göster';
    if (open && !sol.dataset.ts) { typeset(sol); sol.dataset.ts = '1'; }
  }
  // Soru kartlarındaki çözüm aç/kapa ve 1-2-3 seviye düğmeleri (examPage ve examLevelPage ortak)
  function bindExamList(root, onRate) {
    root.querySelectorAll('.exlist').forEach((l) => typeset(l));
    // main sayfalar arasında yeniden kullanıldığı için addEventListener değil onclick (dinleyici birikmesin)
    root.onclick = (e) => {
      const b = e.target.closest('.exbtn');
      if (b) { toggleSol(b.closest('.exq')); return; }
      const r = e.target.closest('[data-rate]');
      if (r) {
        const card = r.closest('.exq'), n = Number(card.dataset.n), v = Number(r.dataset.rate);
        const nv = OR.examRate.get(n) === v ? 0 : v; // aynı düğmeye tekrar basmak işareti kaldırır
        OR.examRate.set(n, nv);
        card.querySelectorAll('[data-rate]').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.rate) === nv)));
        card.classList.remove('lv1', 'lv2', 'lv3');
        if (nv) card.classList.add('lv' + nv);
        renderNav();
        if (onRate) onRate();
        return;
      }
      const all = e.target.closest('[data-all]');
      if (all) root.querySelectorAll('.exq').forEach((c) => toggleSol(c, all.dataset.all === '1'));
    };
  }
  function rateSummary() {
    const r = OR.examRate.all(), total = OR.exams.list.length;
    const c = [0, 0, 0, 0];
    OR.exams.list.forEach((q) => { c[r[q.n] || 0] += 1; });
    return `<div class="exstat">${RLEVELS.map((l) => `<span class="exstat-i ${l.cls}"><b>${l.v}</b> ${l.label}: ${c[l.v]}</span>`).join('')}<span class="exstat-i r0">İşaretsiz: ${c[0]}</span><span class="exstat-bar" aria-hidden="true">${[1, 2, 3, 0].map((v) => `<i class="r${v}" style="width:${(100 * c[v]) / total}%"></i>`).join('')}</span></div>`;
  }
  function examLevelPage(lv) {
    const E = OR.exams;
    if (!E) { main.innerHTML = '<p class="muted">Çıkmış sorular yüklenemedi.</p>'; return; }
    const r = OR.examRate.all();
    const groups = [...RLEVELS, { v: 0, label: 'İşaretlenmemiş', cls: 'r0' }];
    const sel = lv === undefined ? null : groups.find((g) => String(g.v) === lv) || null;
    const inG = (g) => E.list.filter((q) => (r[q.n] || 0) === g.v);
    const chips = `<div class="exchips"><a class="exchip${!sel ? ' active' : ''}" href="#/exam/seviye">Hepsi (gruplu)</a>${groups
      .map((g) => `<a class="exchip lvchip ${g.cls}${sel && sel.v === g.v ? ' active' : ''}" href="#/exam/seviye/${g.v}">${g.v ? `<b>${g.v}</b> ` : ''}${g.label} <small>${inG(g).length}</small></a>`).join('')}</div>`;
    const shown = sel ? [sel] : groups;
    const body = shown.map((g) => {
      const qs = inG(g);
      const inner = qs.length ? `<div class="exlist">${qs.map(examCard).join('')}</div>` : '<p class="muted">Bu grupta soru yok.</p>';
      if (sel) return inner;
      return `<details class="exgroup ${g.cls}"${g.v === 1 ? ' open' : ''}><summary><span class="exgdot"></span>${g.v ? `${g.v} — ` : ''}${g.label} <small>${qs.length} soru</small>
        <span class="exjump">${qs.map((q) => `<a href="#/exam/all/${q.n}">${q.n}</a>`).join('')}</span></summary>${inner}</details>`;
    }).join('');
    main.innerHTML = `<div class="crumb"><a href="#/exam">📝 Çıkmış Sorular</a> › Seviyeye göre</div>
      <h1 class="ttl">📊 Kafana oturma seviyesine göre</h1>
      <p class="muted">Her sorunun sağ üstündeki <b>1</b> (oturmadı), <b>2</b> (kısmen), <b>3</b> (oturdu) düğmeleriyle işaretle; aynı düğmeye tekrar basınca işaret kalkar. İşaretler bu tarayıcıda saklanır. Bu sayfada değiştirdiğin işaret, sayfayı yenileyince ilgili gruba taşınır.</p>
      ${rateSummary()}
      ${chips}
      <div class="extools"><button type="button" class="btn ghost sm" data-all="1">▼ Görünen çözümleri aç</button><button type="button" class="btn ghost sm" data-all="0">▲ Hepsini kapat</button>
      <button type="button" class="btn ghost sm" data-refresh="1">↻ Grupları yenile</button></div>
      ${body}`;
    bindExamList(main, () => { const s = main.querySelector('.exstat'); if (s) s.outerHTML = rateSummary(); });
    main.querySelector('[data-refresh]').addEventListener('click', () => {
      const open = [...main.querySelectorAll('details.exgroup')].map((d) => d.open);
      const y = window.scrollY;
      examLevelPage(lv);
      main.querySelectorAll('details.exgroup').forEach((d, i) => { if (open[i] !== undefined) d.open = open[i]; });
      window.scrollTo(0, y);
    });
  }
  function examPage(tid, qn) {
    const E = OR.exams;
    if (!E) { main.innerHTML = '<p class="muted">Çıkmış sorular yüklenemedi.</p>'; return; }
    const count = (id) => E.list.filter((q) => q.topic === id).length;
    const topics = E.topics.filter((t) => count(t.id));
    const cur = tid === 'all' ? null : E.topics.find((t) => t.id === tid);
    if (!cur && tid !== 'all') {
      main.innerHTML = `<h1 class="ttl">📝 Çıkmış Sorular</h1>
        <p class="muted">END332E Operations Research II çıkmış sınav soruları (${E.list.length} soru), konulara göre ayrıldı. Her sorunun altındaki <b>▼ Çözümü göster</b> düğmesiyle çözümü açabilirsin. Sorular orijinal (İngilizce) metinleriyle, çözümler Türkçe.</p>
        ${rateSummary()}
        <p><a class="btn ghost sm" href="#/exam/seviye">📊 Soruları seviyeye göre grupla →</a></p>
        <div class="cards">${topics.map((t) => `<a class="dcard" href="#/exam/${t.id}">
          <div class="dtop"><span class="dtopic">${t.icon}</span><span class="badge">${count(t.id)} soru</span></div>
          <div class="dtitle">${esc(t.title)}</div>
          <div class="ddesc">${t.refs.length ? 'İlgili konular: ' + t.refs.join(', ') : 'Ders notlarında olmayan, sınavlarda çıkmış konular'}</div>
          <div class="dgo">Sorulara git →</div></a>`).join('')}
          <a class="dcard" href="#/exam/all"><div class="dtop"><span class="dtopic">📚</span><span class="badge">${E.list.length} soru</span></div>
          <div class="dtitle">Tüm sorular (sınav sırasıyla)</div><div class="ddesc">1'den ${E.list.length}'e kadar, PDF'teki sırayla.</div><div class="dgo">Hepsini aç →</div></a>
        </div>
        <p class="disclaimer">Çözümler bu site için hazırlandı, resmî cevap anahtarı değildir; hata görürsen ders notlarını esas al.</p>`;
      return;
    }
    const qs = cur ? E.list.filter((q) => q.topic === cur.id) : E.list.slice();
    const chips = `<div class="exchips"><a class="exchip${!cur ? ' active' : ''}" href="#/exam/all">Tümü <small>${E.list.length}</small></a>${topics
      .map((t) => `<a class="exchip${cur && cur.id === t.id ? ' active' : ''}" href="#/exam/${t.id}">${t.icon} ${esc(t.title)} <small>${count(t.id)}</small></a>`).join('')}</div>`;
    main.innerHTML = `<div class="crumb"><a href="#/exam">📝 Çıkmış Sorular</a> › ${cur ? esc(cur.title) : 'Tümü'}</div>
      <h1 class="ttl">${cur ? cur.icon + ' ' + esc(cur.title) : '📚 Tüm çıkmış sorular'} <small>${qs.length} soru</small></h1>
      ${chips}
      <div class="extools"><button type="button" class="btn ghost sm" data-all="1">▼ Tüm çözümleri aç</button><button type="button" class="btn ghost sm" data-all="0">▲ Hepsini kapat</button>
      <span class="exjump">${qs.map((q) => `<a href="#/exam/${cur ? cur.id : 'all'}/${q.n}">${q.n}</a>`).join('')}</span></div>
      <div class="exlist">${qs.map(examCard).join('') || '<p class="muted">Bu konuda soru yok.</p>'}</div>`;
    bindExamList(main);
    if (qn) {
      const el = document.getElementById('soru-' + qn);
      if (el) setTimeout(() => { el.scrollIntoView({ block: 'start' }); el.classList.add('flash'); }, 0);
    }
  }

  function cheatPage() {
    main.innerHTML = `<h1 class="ttl">📇 Formül Kartı</h1><article class="summary card">${OR.content.cheatsheet || '<p class="muted">Henüz eklenmedi.</p>'}</article>`;
  }

  // ------------------------------------------------------------ router
  function route() {
    const parts = (location.hash.slice(1) || '/').split('/').filter(Boolean);
    document.body.classList.remove('nav-open');
    main.onclick = null;
    if (!parts.length) home();
    else if (parts[0] === 't') topicPage(parts[1], parts[2], parts.slice(3));
    else if (parts[0] === 'd') drillPage(parts[1], parts[2]);
    else if (parts[0] === 'quiz') { if (quizSession && parts[1] === 'run') runQuizItem(); else quizPage(); }
    else if (parts[0] === 'cheat') cheatPage();
    else if (parts[0] === 'exam' && parts[1] === 'seviye') examLevelPage(parts[2]);
    else if (parts[0] === 'exam') examPage(parts[1], parts[2]);
    else home();
    renderNav();
    if (!(parts[0] === 'exam' && parts[2] && parts[1] !== 'seviye')) window.scrollTo(0, 0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    shell();
    window.addEventListener('hashchange', route);
    route();
  });
})();
