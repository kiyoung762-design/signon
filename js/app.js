/* 이니셜랩 · app.js — 화면 조립과 상호작용 */
(function () {
  'use strict';
  const C = window.Core;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.prototype.slice.call((el || document).querySelectorAll(s));

  const state = {
    tab: 'sign',
    sig: { name: '김기영', en: 'GIYOUNG', style: 'loop', ink: 'ink' },
    sym: { mono: 'DE', name: '디딤에너지', sub: 'ENERGY & HVAC', template: 'ring', preset: 'navy', icon: 'none', scale: 100, lean: 0, track: 6, shape: 'square' },
    stamp: { name: '김기영', design: 'tiger', color: 'red', mode: 'knock', texture: true },
    entries: [],
    compare: [],
    compareOn: false,
    fontsReady: false,
    fontsPromise: null
  };

  /* ---------- 유틸 ---------- */
  let toastTimer = 0;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2200);
  }
  function debounce(fn, ms) {
    let t = 0;
    return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }
  const accentFor = (ink) => (ink === '#12233f' ? '#c2a04a' : ink === '#6a1f2b' ? '#c9a36a' : '#b8912f');
  const inkHex = () => (Signa.INKS.find((i) => i.id === state.sig.ink) || Signa.INKS[0]).hex;
  const slug = (s) => String(s || '').trim().replace(/[\\/:*?"<>|\s]+/g, '') || '내작품';

  function paint(canvas, ops, vb, bg) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round((rect.width || canvas.clientWidth || 300) * dpr));
    const H = Math.max(1, Math.round((rect.height || canvas.clientHeight || 100) * dpr));
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (ops && ops.length) C.paintOps(ctx, ops, vb, W, H, { bg });
  }

  /* ---------- 싸인 ---------- */
  function sigText(st) {
    const ko = state.sig.name.trim();
    const en = (state.sig.en || '').trim();
    return st.pref === 'ko' ? (ko || en) : (en || ko);
  }
  function buildSig(styleId) {
    const st = Signa.STYLES.find((s) => s.id === styleId) || Signa.STYLES[0];
    return Signa.build(sigText(st), st.id, inkHex(), accentFor(inkHex()));
  }

  function buildSigUI() {
    const quick = ['김기영', '이서준', '박지훈', '한지민'];
    $('#sigQuick').innerHTML = quick.map((q) => `<button type="button" class="quick-chip" data-v="${q}">${q}</button>`).join('');    $('#sigQuick').addEventListener('click', (e) => {
      const b = e.target.closest('.quick-chip');
      if (!b) return;
      state.sig.name = b.dataset.v;
      $('#sigName').value = state.sig.name;
      updateSig();
      persist();
    });

    $('#sigInkRow').innerHTML = Signa.INKS.map((i) => `
      <button type="button" class="swatch ${i.id === state.sig.ink ? 'is-on' : ''}" data-v="${i.id}" title="${i.name}" aria-label="${i.name}">
        <i style="background:${i.hex}"></i><em>${i.name}</em>
      </button>`).join('');

    const grid = $('#sigGrid');
    grid.innerHTML = '';
    Signa.STYLES.forEach((st) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'style-card sign-card' + (st.id === state.sig.style ? ' is-on' : '');
      card.innerHTML = `<span class="card-canvas sig-canvas"><canvas></canvas></span>
        <span class="card-label"><b>${st.name}</b><em>${st.tag}</em></span>`;
      card.addEventListener('click', () => {
        state.sig.style = st.id;
        updateSig();
        persist();
      });
      grid.appendChild(card);
    });
  }

  function updateSig() {
    const ink = inkHex();
    const accent = accentFor(ink);
    const cards = $$('#sigGrid .style-card');
    cards.forEach((card, i) => {
      const st = Signa.STYLES[i];
      const r = Signa.build(sigText(st), st.id, ink, accent);
      paint($('canvas', card), r.ops, r.vb);
      card.classList.toggle('is-on', st.id === state.sig.style);
    });
    $$('#sigInkRow .swatch').forEach((s) => s.classList.toggle('is-on', s.dataset.v === state.sig.ink));

    const sel = Signa.STYLES.find((s) => s.id === state.sig.style) || Signa.STYLES[0];
    const main = buildSig(sel.id);
    paint($('#sigMain'), main.ops, main.vb);
    $('#sigStyleName').textContent = sel.name;
    $('#sigEmpty').hidden = !!(sigText(sel));
    $$('#sigQuick .quick-chip').forEach((b) => b.classList.toggle('is-on', b.dataset.v === state.sig.name));
  }

  function exportSig(kind) {
    const sel = Signa.STYLES.find((s) => s.id === state.sig.style) || Signa.STYLES[0];
    if (!sigText(sel)) { toast('이름을 먼저 입력해 주세요'); return; }
    const r = buildSig(sel.id);
    const W = 2000, H = 680;
    const canvas = C.makeCanvas(W, H, (ctx) => {
      C.paintOps(ctx, r.ops, r.vb, W, H, kind === 'white' ? { bg: '#ffffff' } : {});
    });
    C.downloadCanvas(canvas, `이니셜랩-싸인-${slug(sigText(sel))}-${sel.id}${kind === 'white' ? '-흰배경' : ''}.png`);
    toast(kind === 'white' ? '흰 배경 PNG로 저장했습니다' : '투명 PNG로 저장했습니다');
  }

  /* ---------- A4 연습지 (프린트해서 볼펜으로 따라 쓰기) ---------- */
  function exportPracticeSheet() {
    const sel = Signa.STYLES.find((s) => s.id === state.sig.style) || Signa.STYLES[0];
    const text = sigText(sel);
    if (!text) { toast('이름을 먼저 입력해 주세요'); return; }
    const r = buildSig(sel.id);

    const W = 1240, H = 1754;               // A4 150dpi
    const M = 84;                            // 좌우 여백
    const cols = 2, rows = 4;
    const top = 236, bottom = 1662;
    const cellW = (W - M * 2) / cols;
    const cellH = (bottom - top) / rows;
    const pad = 18;
    const innerW = cellW - pad * 2;
    const innerH = Math.round(innerW / (Signa.VB[0] / Signa.VB[1]));
    const gray = '#8b8579';

    const canvas = C.makeCanvas(W, H, (ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      /* 머리말 */
      ctx.fillStyle = '#a9a294';
      ctx.font = Core.fontStr(19, 'Montserrat', 500);
      ctx.textAlign = 'left';
      ctx.fillText('INITIAL LAB  ·  SIGNATURE PRACTICE', M, 104);

      ctx.fillStyle = '#1b1d22';
      ctx.font = Core.fontStr(46, 'Gowun Batang', 700);
      ctx.fillText('싸인 연습지', M, 160);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#4a463d';
      ctx.font = Core.fontStr(26, 'Gowun Batang', 700);
      ctx.fillText(text, W - M, 148);
      ctx.fillStyle = gray;
      ctx.font = Core.fontStr(19, 'Montserrat', 400);
      ctx.fillText(sel.name + '  ·  A4 8컷', W - M, 176);

      ctx.strokeStyle = '#d9d2c4';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(M, 202);
      ctx.lineTo(W - M, 202);
      ctx.stroke();

      /* 8칸 — 옅은 가이드 */
      const marks = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];
      for (let i = 0; i < cols * rows; i++) {
        const col = i % cols, row = Math.floor(i / cols);
        const x = M + col * cellW + pad;
        const y = top + row * cellH + 26;

        ctx.globalAlpha = 0.14;
        C.paintOps(ctx, r.ops, r.vb, innerW, innerH, { ox: x, oy: y });
        ctx.globalAlpha = 1;

        // 따라 긋는 밑줄 (점선)
        ctx.save();
        ctx.strokeStyle = '#cfc7b6';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.moveTo(x + 6, y + innerH * 0.86);
        ctx.lineTo(x + innerW - 6, y + innerH * 0.86);
        ctx.stroke();
        ctx.restore();

        // 번호 · 이름표
        ctx.fillStyle = '#bdb5a4';
        ctx.font = Core.fontStr(19, 'Gowun Batang', 400);
        ctx.textAlign = 'left';
        ctx.fillText(marks[i], x + 2, y - 20);

        ctx.fillStyle = gray;
        ctx.font = Core.fontStr(17, 'Gowun Batang', 400);
        ctx.fillText(text + '  ·  ' + sel.name, x + 2, y + innerH + 42);

        // 칸 구분선
        if (row < rows - 1) {
          ctx.strokeStyle = '#f0ebe1';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(M + 6, top + (row + 1) * cellH - 8);
          ctx.lineTo(W - M - 6, top + (row + 1) * cellH - 8);
          ctx.stroke();
        }
      }

      /* 꼬리말 */
      ctx.strokeStyle = '#d9d2c4';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(M, 1692);
      ctx.lineTo(W - M, 1692);
      ctx.stroke();
      ctx.fillStyle = gray;
      ctx.font = Core.fontStr(19, 'Gowun Batang', 400);
      ctx.textAlign = 'left';
      ctx.fillText('옅은 가이드 위를 볼펜으로 천천히 따라 써 보세요.  한 칸에 두세 번씩, 손이 기억할 때까지.', M, 1724);
      ctx.textAlign = 'right';
      ctx.font = Core.fontStr(16, 'Montserrat', 400);
      ctx.fillStyle = '#b9b2a3';
      ctx.fillText('initiallab', W - M, 1724);
    });

    C.downloadCanvas(canvas, `이니셜랩-연습지-${slug(text)}-${sel.id}.png`);
    toast('A4 연습지를 저장했습니다 — 프린트해서 따라 써 보세요');
  }

  function saveSign() {
    const sel = Signa.STYLES.find((s) => s.id === state.sig.style) || Signa.STYLES[0];
    if (!sigText(sel)) { toast('이름을 먼저 입력해 주세요'); return; }
    const r = buildSig(sel.id);
    const canvas = C.makeCanvas(1600, 544, (ctx) => C.paintOps(ctx, r.ops, r.vb, 1600, 544));
    addEntry({
      type: 'sign',
      title: sigText(sel),
      sub: sel.name,
      thumb: C.thumb(canvas, 420),
      payload: { text: sigText(sel), style: sel.id, ink: state.sig.ink }
    }, '싸인을 저장했습니다');
  }

  /* ---------- 심볼 ---------- */
  function symOpts(templateId) {
    return Object.assign({}, state.sym, { template: templateId || state.sym.template });
  }
  function buildSym(templateId) {
    return Symb.build(symOpts(templateId));
  }

  function buildSymUI() {
    $('#symColors').innerHTML = Symb.PRESETS.map((p) => `
      <button type="button" class="swatch ${p.id === state.sym.preset ? 'is-on' : ''}" data-v="${p.id}" title="${p.name}">
        <i style="background:linear-gradient(135deg,${p.ink},${p.accent})"></i><em>${p.name}</em>
      </button>`).join('');
    $('#symIcons').innerHTML = Symb.ICONS.map((i) => `
      <button type="button" class="chip ${i.id === state.sym.icon ? 'is-on' : ''}" data-v="${i.id}">${i.name}</button>`).join('');

    const grid = $('#symGrid');
    grid.innerHTML = '';
    Symb.TEMPLATES.forEach((t) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'style-card sym-card' + (t.id === state.sym.template ? ' is-on' : '');
      card.innerHTML = `<span class="card-canvas sym-canvas"><canvas></canvas></span>
        <span class="card-label"><b>${t.name}</b></span>`;
      card.addEventListener('click', () => {
        state.sym.template = t.id;
        updateSym();
        persist();
      });
      grid.appendChild(card);
    });
  }

  function updateSym() {
    const cards = $$('#symGrid .style-card');
    cards.forEach((card, i) => {
      const t = Symb.TEMPLATES[i];
      const r = Symb.build(symOpts(t.id));
      paint($('canvas', card), r.ops, r.vb);
      card.classList.toggle('is-on', t.id === state.sym.template);
    });
    const r = Symb.build(symOpts());
    const paper = $('#symPaper');
    const wide = state.sym.shape === 'wide';
    paper.classList.toggle('wide', wide);
    paint($('#symMain'), r.ops, r.vb);
    paper.style.background = r.preset.paper;
    const tpl = Symb.TEMPLATES.find((t) => t.id === state.sym.template) || Symb.TEMPLATES[0];
    $('#symTplName').textContent = tpl.name;
    $('#symEmpty').hidden = !!(state.sym.mono.trim() || state.sym.name.trim() || state.sym.sub.trim());
    $$('#symColors .swatch').forEach((s) => s.classList.toggle('is-on', s.dataset.v === state.sym.preset));
    $$('#symIcons .chip').forEach((s) => s.classList.toggle('is-on', s.dataset.v === state.sym.icon));
    $$('#symShapeSeg button').forEach((b) => b.classList.toggle('is-on', b.dataset.v === state.sym.shape));
    $('#symScaleV').textContent = state.sym.scale;
    $('#symLeanV').textContent = state.sym.lean + '°';
    $('#symTrackV').textContent = state.sym.track;
  }

  function exportSym(kind) {
    const r = Symb.build(symOpts());
    if (!r.ops.length) { toast('이니셜이나 상호를 먼저 입력해 주세요'); return; }
    if (kind === 'svg') {
      const svg = C.opsToSVG(r.ops, r.vb, null);
      C.downloadSVG(svg, `이니셜랩-로고-${slug(state.sym.name || state.sym.mono)}-${state.sym.template}.svg`);
      toast('SVG 파일로 저장했습니다');
      return;
    }
    const square = state.sym.shape !== 'wide';
    const W = square ? 1024 : 1600;
    const H = square ? 1024 : 1000;
    const canvas = C.makeCanvas(W, H, (ctx) => C.paintOps(ctx, r.ops, r.vb, W, H));
    C.downloadCanvas(canvas, `이니셜랩-로고-${slug(state.sym.name || state.sym.mono)}-${state.sym.template}-${W}.png`);
    toast(`투명 PNG(${W}×${H})로 저장했습니다`);
  }

  function saveSym() {
    const r = Symb.build(symOpts());
    if (!r.ops.length) { toast('이니셜이나 상호를 먼저 입력해 주세요'); return; }
    const square = state.sym.shape !== 'wide';
    const W = square ? 900 : 1400, H = square ? 900 : 875;
    const canvas = C.makeCanvas(W, H, (ctx) => C.paintOps(ctx, r.ops, r.vb, W, H));
    const tpl = Symb.TEMPLATES.find((t) => t.id === state.sym.template) || Symb.TEMPLATES[0];
    addEntry({
      type: 'symbol',
      title: state.sym.name || state.sym.mono || '심볼',
      sub: tpl.name,
      thumb: C.thumb(canvas, 420),
      payload: JSON.parse(JSON.stringify(state.sym))
    }, '로고를 저장했습니다');
  }

  /* ---------- 도장 ---------- */
  const stampColor = () => Stamp.COLORS.find((c) => c.id === state.stamp.color) || Stamp.COLORS[0];
  function stampOpts(designId) {
    return {
      design: designId || state.stamp.design,
      name: state.stamp.name,
      mono: '',
      color: stampColor(),
      mode: state.stamp.mode,
      texture: state.stamp.texture,
      textureStrength: 1
    };
  }

  function buildStampUI() {
    $('#stModes').innerHTML = Stamp.MODES.map((m) =>
      `<button type="button" class="chip mode-chip ${m.id === state.stamp.mode ? 'is-on' : ''}" data-v="${m.id}">${m.name}</button>`).join('');

    $('#stColors').innerHTML = Stamp.COLORS.map((c) => `
      <button type="button" class="swatch ${c.id === state.stamp.color ? 'is-on' : ''}" data-v="${c.id}" title="${c.name}">
        <i style="background:${c.ink}"></i><em>${c.name}</em>
      </button>`).join('');

    const grid = $('#stGrid');
    grid.innerHTML = '';
    Stamp.DESIGNS.forEach((d) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'style-card stamp-card' + (d.id === state.stamp.design ? ' is-on' : '');
      card.innerHTML = `<span class="card-canvas stamp-canvas"><canvas></canvas></span>
        <span class="card-label"><b>${d.name}</b><em>${d.tag}</em></span>`;
      card.addEventListener('click', () => {
        state.stamp.design = d.id;
        updateStamp();
        persist();
      });
      grid.appendChild(card);
    });
  }

  function paintStampOps(canvas, opts) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round((rect.width || 160) * dpr));
    const H = Math.max(1, Math.round((rect.height || 160) * dpr));
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const r = Stamp.build(opts);
    C.paintOps(ctx, r.ops, r.vb, W, H);
  }

  let stampJob = 0;
  function updateStamp() {
    const job = ++stampJob;
    const cards = $$('#stGrid .style-card');
    cards.forEach((card, i) => {
      const d = Stamp.DESIGNS[i];
      card.classList.toggle('is-on', d.id === state.stamp.design);
      const cv = $('canvas', card);
      requestAnimationFrame(() => {
        if (job !== stampJob) return;
        paintStampOps(cv, stampOpts(d.id));
      });
    });
    const main = $('#stMain');
    requestAnimationFrame(() => {
      if (job !== stampJob) return;
      paintStampOps(main, stampOpts());
    });
    const d = Stamp.DESIGNS.find((x) => x.id === state.stamp.design) || Stamp.DESIGNS[0];
    $('#stDesignName').textContent = d.name + ' · ' + d.tag;
    $$('#stColors .swatch').forEach((c) => c.classList.toggle('is-on', c.dataset.v === state.stamp.color));
    $$('#stModes .chip').forEach((c) => c.classList.toggle('is-on', c.dataset.v === state.stamp.mode));
    $('#stTexture').checked = state.stamp.texture;
  }

  function stampCanvasAt() {
    const o = stampOpts();
    const r = Stamp.build(o);
    return C.makeCanvas(1024, 1024, (ctx) => C.paintOps(ctx, r.ops, r.vb, 1024, 1024));
  }

  function exportStamp() {
    if (!state.stamp.name.trim()) { toast('이름이나 상호를 먼저 입력해 주세요'); return; }
    const canvas = stampCanvasAt();
    C.downloadCanvas(canvas, `이니셜랩-도장-${slug(state.stamp.name)}-${state.stamp.design}.png`);
    toast('투명 PNG로 저장했습니다');
  }

  function saveStamp() {
    if (!state.stamp.name.trim()) { toast('이름이나 상호를 먼저 입력해 주세요'); return; }
    const canvas = C.makeCanvas(900, 900, (ctx) => {
      const r = Stamp.build(stampOpts());
      C.paintOps(ctx, r.ops, r.vb, 900, 900);
    });
    const d = Stamp.DESIGNS.find((x) => x.id === state.stamp.design) || Stamp.DESIGNS[0];
    addEntry({
      type: 'stamp',
      title: state.stamp.name,
      sub: d.name,
      thumb: C.thumb(canvas, 420),
      payload: JSON.parse(JSON.stringify(state.stamp))
    }, '도장을 저장했습니다');
  }

  /* ---------- 보관함 ---------- */
  function addEntry(item, msg) {
    item.id = C.uid();
    item.createdAt = new Date().toISOString();
    state.entries.unshift(item);
    if (state.entries.length > 32) state.entries.length = 32;
    const ok = C.saveLib(state.entries);
    if (!ok) {
      state.entries.shift();
      toast('저장 공간이 부족합니다. 보관함을 조금 비워 주세요');
      return;
    }
    renderLib();
    toast(msg || '보관함에 저장했습니다');
  }

  function renderLib() {
    const grid = $('#libGrid');
    grid.innerHTML = '';
    $('#libCount').textContent = state.entries.length + '개';
    $('#libEmpty').hidden = state.entries.length > 0;
    state.entries.forEach((it) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'lib-card' + (state.compareOn ? ' is-selectable' : '') + (state.compare.includes(it.id) ? ' is-picked' : '');
      card.innerHTML = `<span class="lib-thumb ${it.type === 'stamp' ? 'ink-paper' : ''}"><img src="${it.thumb}" alt=""></span>
        <span class="lib-meta"><b>${escapeHtml(it.title)}</b><em>${escapeHtml(it.sub || '')}</em></span>
        ${state.compareOn ? '<span class="pick-dot"></span>' : ''}`;
      card.addEventListener('click', () => {
        if (state.compareOn) toggleCompare(it.id);
        else openDetail(it);
      });
      grid.appendChild(card);
    });
    updateCompareBar();
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function toggleCompare(id) {
    const i = state.compare.indexOf(id);
    if (i >= 0) state.compare.splice(i, 1);
    else {
      if (state.compare.length >= 2) state.compare.shift();
      state.compare.push(id);
    }
    renderLib();
    if (state.compare.length === 2) setTimeout(openCompare, 120);
  }
  function updateCompareBar() {
    const bar = $('#compareBar');
    bar.hidden = !state.compareOn;
    $('#libCompare').classList.toggle('is-on', state.compareOn);
    $('#libCompare').textContent = state.compareOn ? '비교 종료' : '비교하기';
    $('#compareHint').textContent = state.compare.length === 0 ? '비교할 항목 2개를 선택하세요'
      : state.compare.length === 1 ? '1개 선택됨 · 하나 더 선택하세요' : '2개 선택됨';
  }
  function openCompare() {
    const items = state.compare.map((id) => state.entries.find((e) => e.id === id)).filter(Boolean);
    if (items.length < 2) return;
    $('#compareGrid').innerHTML = items.map((it) => `
      <figure><div class="cmp-img ${it.type === 'stamp' ? 'ink-paper' : ''}"><img src="${it.thumb}" alt=""></div>
      <figcaption><b>${escapeHtml(it.title)}</b><span>${escapeHtml(it.sub || '')}</span></figcaption></figure>`).join('');
    $('#compareModal').classList.add('is-on');
  }

  let detailItem = null;
  function openDetail(it) {
    detailItem = it;
    $('#dtTitle').textContent = it.title;
    $('#dtMeta').textContent = it.sub || '';
    $('#detail').classList.add('is-on');
    $('#detail').setAttribute('aria-hidden', 'false');
    $('#dtSvg').hidden = it.type === 'stamp' || it.type === 'draw';
    const canvas = $('#dtCanvas');
    const paper = $('#dtPaper');
    requestAnimationFrame(() => {
      const rect = paper.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.max(1, Math.round(rect.width * dpr));
      const H = Math.max(1, Math.round((rect.height || rect.width) * dpr));
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      paintPayload(ctx, W, H, it);
    });
  }

  function paintPayload(ctx, W, H, it) {
    if (it.type === 'sign') {
      const p = it.payload;
      const inkRow = Signa.INKS.find((i) => i.id === p.ink) || Signa.INKS[0];
      const r = Signa.build(p.text || p.name, p.style, inkRow.hex, accentFor(inkRow.hex));
      C.paintOps(ctx, r.ops, r.vb, W, H);
    } else if (it.type === 'symbol') {
      const r = Symb.build(it.payload);
      C.paintOps(ctx, r.ops, r.vb, W, H, { bg: r.preset.paper });
    } else if (it.type === 'stamp') {
      const p = it.payload;
      const r = Stamp.build({
        design: p.design, name: p.name, mono: p.mono || '',
        color: Stamp.COLORS.find((c) => c.id === p.color) || Stamp.COLORS[0],
        mode: p.mode || 'knock', texture: false
      });
      C.paintOps(ctx, r.ops, r.vb, W, H);
    } else if (it.type === 'draw') {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(W / img.width, H / img.height);
        ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
      };
      img.src = it.image;
    }
  }

  function exportDetail(kind) {
    if (!detailItem) return;
    const it = detailItem;
    if (it.type === 'stamp') {
      const p = it.payload;
      const r = Stamp.build({
        design: p.design, name: p.name, mono: p.mono || '',
        color: Stamp.COLORS.find((c) => c.id === p.color) || Stamp.COLORS[0],
        mode: p.mode || 'knock', texture: false
      });
      const canvas = C.makeCanvas(1024, 1024, (ctx) => C.paintOps(ctx, r.ops, r.vb, 1024, 1024));
      C.downloadCanvas(canvas, `이니셜랩-도장-${slug(it.title)}.png`);
      toast('투명 PNG로 저장했습니다');
      return;
    }
    if (it.type === 'draw') {
      C.downloadURL(it.image, `이니셜랩-연습-${slug(it.title)}.png`);
      toast('연습 서명을 저장했습니다');
      return;
    }
    if (kind === 'svg') {
      if (it.type === 'sign') {
        const p = it.payload;
        const inkRow = Signa.INKS.find((i) => i.id === p.ink) || Signa.INKS[0];
        const r = Signa.build(p.text || p.name, p.style, inkRow.hex, accentFor(inkRow.hex));
        C.downloadSVG(C.opsToSVG(r.ops, r.vb, null), `이니셜랩-싸인-${slug(it.title)}.svg`);
      } else {
        const r = Symb.build(it.payload);
        C.downloadSVG(C.opsToSVG(r.ops, r.vb, null), `이니셜랩-로고-${slug(it.title)}.svg`);
      }
      toast('SVG로 저장했습니다');
      return;
    }
    if (it.type === 'symbol') {
      const r = Symb.build(it.payload);
      const square = it.payload.shape !== 'wide';
      const W = square ? 1024 : 1600, H = square ? 1024 : 1000;
      C.downloadCanvas(C.makeCanvas(W, H, (ctx) => C.paintOps(ctx, r.ops, r.vb, W, H)), `이니셜랩-로고-${slug(it.title)}.png`);
    } else {
      const p = it.payload;
      const inkRow = Signa.INKS.find((i) => i.id === p.ink) || Signa.INKS[0];
      const r = Signa.build(p.text || p.name, p.style, inkRow.hex, accentFor(inkRow.hex));
      C.downloadCanvas(C.makeCanvas(2000, 680, (ctx) => C.paintOps(ctx, r.ops, r.vb, 2000, 680)), `이니셜랩-싸인-${slug(it.title)}.png`);
    }
    toast('PNG로 저장했습니다');
  }

  /* ---------- 따라 그리기 ---------- */
  const pad = {
    canvas: null, strokes: [], color: '#1b1d22', width: 3,
    guide: true, drawing: false, guideOps: null
  };
  const PEN_COLORS = ['#1b1d22', '#1d2c47', '#254a8c', '#a01c26', '#8a6a2a'];

  function buildPracticeUI() {
    $('#penColors').innerHTML = PEN_COLORS.map((c, i) =>
      `<button type="button" class="pen-dot ${i === 0 ? 'is-on' : ''}" data-v="${c}" style="background:${c}" aria-label="펜 색"></button>`).join('');
  }

  function openPractice() {
    const sel = Signa.STYLES.find((s) => s.id === state.sig.style) || Signa.STYLES[0];
    const text = sigText(sel);
    if (!text) { toast('이름을 먼저 입력해 주세요'); return; }
    const r = buildSig(sel.id);
    pad.guideOps = r.ops;
    pad.strokes = [];
    pad.guide = true;
    $('#prLabel').textContent = `${text} · ${sel.name}`;
    $('#prGuide').textContent = '가이드 끄기';
    $('#padNote').hidden = false;
    $('#practice').classList.add('is-on');
    $('#practice').setAttribute('aria-hidden', 'false');
    requestAnimationFrame(paintPad);
  }
  function closePractice() {
    $('#practice').classList.remove('is-on');
    $('#practice').setAttribute('aria-hidden', 'true');
  }

  function fitPad() {
    const cv = pad.canvas;
    const wrap = $('#padWrap');
    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(rect.width * dpr));
    const H = Math.max(1, Math.round(rect.height * dpr));
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    return { W, H, dpr };
  }

  function paintPad() {
    if (!pad.canvas) return;
    const { W, H } = fitPad();
    const ctx = pad.canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // 종이 느낌
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(0, 0, W, H);
    if (pad.guide && pad.guideOps) {
      ctx.save();
      ctx.globalAlpha = 0.2;
      C.paintOps(ctx, pad.guideOps, Signa.VB, W, H);
      ctx.restore();
    }
    drawStrokes(ctx, W, H, 1);
  }

  function drawStrokes(ctx, W, H, alpha) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    pad.strokes.forEach((s) => {
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = s.width * (W / 360);
      ctx.beginPath();
      const pts = s.pts;
      if (pts.length === 1) {
        ctx.arc(pts[0].x * W, pts[0].y * H, (s.width * (W / 360)) / 2, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
      } else {
        ctx.moveTo(pts[0].x * W, pts[0].y * H);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = ((pts[i].x + pts[i + 1].x) / 2) * W;
          const my = ((pts[i].y + pts[i + 1].y) / 2) * H;
          ctx.quadraticCurveTo(pts[i].x * W, pts[i].y * H, mx, my);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x * W, last.y * H);
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  function padPoint(e) {
    const rect = pad.canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return {
      x: Math.min(1, Math.max(0, (t.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (t.clientY - rect.top) / rect.height))
    };
  }

  function bindPad() {
    const cv = pad.canvas;
    const start = (e) => {
      e.preventDefault();
      pad.drawing = true;
      pad.strokes.push({ color: pad.color, width: pad.width, pts: [padPoint(e)] });
      paintPad();
    };
    const move = (e) => {
      if (!pad.drawing) return;
      e.preventDefault();
      const s = pad.strokes[pad.strokes.length - 1];
      const p = padPoint(e);
      const last = s.pts[s.pts.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < 0.002) return;
      s.pts.push(p);
      paintPad();
    };
    const end = (e) => { if (pad.drawing) { pad.drawing = false; e.preventDefault(); } };

    if (window.PointerEvent) {
      cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); start(e); });
      cv.addEventListener('pointermove', move);
      cv.addEventListener('pointerup', end);
      cv.addEventListener('pointercancel', end);
    } else {
      cv.addEventListener('mousedown', start);
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', end);
      cv.addEventListener('touchstart', start, { passive: false });
      cv.addEventListener('touchmove', move, { passive: false });
      cv.addEventListener('touchend', end);
    }
  }

  function savePractice() {
    if (!pad.strokes.length) { toast('먼저 서명을 그려 주세요'); return; }
    const W = 1600, H = 1000;
    const canvas = C.makeCanvas(W, H, (ctx) => drawStrokes(ctx, W, H, 1));
    const name = state.sig.name.trim() || '연습';
    addEntry({
      type: 'draw', title: name, sub: '연습 서명',
      thumb: C.thumb(canvas, 420),
      image: (function () {
        let u = '';
        try { u = canvas.toDataURL('image/webp', 0.85); } catch (e) { u = ''; }
        return u && u.indexOf('data:image/webp') === 0 ? u : canvas.toDataURL('image/png');
      })()
    }, '연습 서명을 저장했습니다');
    closePractice();
  }

  /* ---------- 탭 · 저장 ---------- */
  function switchTab(tab) {
    state.tab = tab;
    $$('.tab').forEach((b) => b.classList.toggle('is-on', b.dataset.tab === tab));
    $$('.panel').forEach((p) => p.classList.toggle('is-active', p.id === 'panel-' + tab));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (tab === 'sign') updateSig();
    if (tab === 'symbol') updateSym();
    if (tab === 'stamp') updateStamp();
    if (tab === 'lib') renderLib();
    persist();
  }

  function persist() {
    C.saveState({ sig: state.sig, sym: state.sym, stamp: state.stamp, tab: state.tab });
  }

  /* ---------- 초기화 ---------- */
  function restore() {
    const st = C.loadState();
    if (st.sig) Object.assign(state.sig, st.sig);
    state.sig.style = Signa.resolve(state.sig.style).id;
    if (st.sym) Object.assign(state.sym, st.sym);
    if (st.stamp) Object.assign(state.stamp, st.stamp);
    if (st.tab) state.tab = st.tab;
    state.entries = C.loadLib();
  }

  function bind() {
    $$('.tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));

    // 싸인
    const nameEl = $('#sigName');
    nameEl.value = state.sig.name;
    const enEl = $('#sigNameEn');
    enEl.value = state.sig.en || '';
    const onName = debounce(() => { state.sig.name = nameEl.value; updateSig(); persist(); }, 60);
    nameEl.addEventListener('input', () => { onName(); });
    const onEn = debounce(() => { state.sig.en = enEl.value; updateSig(); persist(); }, 60);
    enEl.addEventListener('input', () => { onEn(); });
    $('#sigClear').addEventListener('click', () => {
      nameEl.value = ''; state.sig.name = ''; updateSig(); persist(); nameEl.focus();
    });
    $('#sigInkRow').addEventListener('click', (e) => {
      const b = e.target.closest('.swatch');
      if (!b) return;
      state.sig.ink = b.dataset.v; updateSig(); persist();
    });
    $('#practiceBtn').addEventListener('click', openPractice);
    $('#sigPngTrans').addEventListener('click', () => exportSig('transparent'));
    $('#sigPngWhite').addEventListener('click', () => exportSig('white'));
    $('#sheetBtn').addEventListener('click', exportPracticeSheet);
    $('#sigSave').addEventListener('click', saveSign);

    // 심볼
    const symMono = $('#symMono'), symName = $('#symName'), symSub = $('#symSub');
    symMono.value = state.sym.mono;
    symName.value = state.sym.name;
    symSub.value = state.sym.sub;
    const onSym = debounce(() => {
      state.sym.mono = symMono.value;
      state.sym.name = symName.value;
      state.sym.sub = symSub.value;
      updateSym(); persist();
    }, 70);
    [symMono, symName, symSub].forEach((el) => el.addEventListener('input', onSym));
    $('#symColors').addEventListener('click', (e) => {
      const b = e.target.closest('.swatch'); if (!b) return;
      state.sym.preset = b.dataset.v; updateSym(); persist();
    });
    $('#symIcons').addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      state.sym.icon = b.dataset.v; updateSym(); persist();
    });
    $('#symShapeSeg').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      state.sym.shape = b.dataset.v; updateSym(); persist();
    });
    [['#symScale', 'scale', 'symScaleV', ''], ['#symLean', 'lean', 'symLeanV', '°'], ['#symTrack', 'track', 'symTrackV', '']]
      .forEach(([sel, key, out, suffix]) => {
        $(sel).value = state.sym[key];
        $(sel).addEventListener('input', (e) => {
          state.sym[key] = Number(e.target.value);
          $(out).textContent = state.sym[key] + suffix;
          updateSym(); persist();
        });
      });
    $('#symPng').addEventListener('click', () => exportSym('png'));
    $('#symSvg').addEventListener('click', () => exportSym('svg'));
    $('#symSave').addEventListener('click', saveSym);

    // 도장
    const stName = $('#stName');
    stName.value = state.stamp.name;
    const onStamp = debounce(() => {
      state.stamp.name = stName.value;
      updateStamp(); persist();
    }, 90);
    stName.addEventListener('input', onStamp);
    $('#stModes').addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      state.stamp.mode = b.dataset.v; updateStamp(); persist();
    });
    $('#stColors').addEventListener('click', (e) => {
      const b = e.target.closest('.swatch'); if (!b) return;
      state.stamp.color = b.dataset.v; updateStamp(); persist();
    });
    $('#stTexture').addEventListener('change', (e) => {
      state.stamp.texture = e.target.checked; updateStamp(); persist();
    });
    $('#stPng').addEventListener('click', exportStamp);
    $('#stSave').addEventListener('click', saveStamp);

    // 보관함
    $('#libCompare').addEventListener('click', () => {
      state.compareOn = !state.compareOn;
      state.compare = [];
      renderLib();
      if (!state.compareOn) $('#compareModal').classList.remove('is-on');
    });
    $('#compareCancel').addEventListener('click', () => {
      state.compareOn = false; state.compare = []; renderLib();
    });
    $('#cmpClose').addEventListener('click', () => $('#compareModal').classList.remove('is-on'));

    // 상세
    $('#dtClose').addEventListener('click', () => {
      $('#detail').classList.remove('is-on');
      $('#detail').setAttribute('aria-hidden', 'true');
    });
    $('#dtPng').addEventListener('click', () => exportDetail('png'));
    $('#dtSvg').addEventListener('click', () => exportDetail('svg'));
    $('#dtDelete').addEventListener('click', () => {
      if (!detailItem) return;
      state.entries = state.entries.filter((e) => e.id !== detailItem.id);
      C.saveLib(state.entries);
      detailItem = null;
      $('#detail').classList.remove('is-on');
      renderLib();
      toast('보관함에서 삭제했습니다');
    });

    // 연습
    pad.canvas = $('#pad');
    bindPad();
    $('#prClose').addEventListener('click', closePractice);
    $('#prSave').addEventListener('click', savePractice);
    $('#prUndo').addEventListener('click', () => { pad.strokes.pop(); paintPad(); });
    $('#prClear').addEventListener('click', () => { pad.strokes = []; paintPad(); });
    $('#prGuide').addEventListener('click', () => {
      pad.guide = !pad.guide;
      $('#prGuide').textContent = pad.guide ? '가이드 끄기' : '가이드 켜기';
      paintPad();
    });
    $('#prFree').addEventListener('click', () => {
      pad.guide = false;
      $('#prGuide').textContent = '가이드 켜기';
      $('#padNote').hidden = true;
      paintPad();
    });
    $('#penColors').addEventListener('click', (e) => {
      const b = e.target.closest('.pen-dot'); if (!b) return;
      pad.color = b.dataset.v;
      $$('#penColors .pen-dot').forEach((d) => d.classList.toggle('is-on', d === b));
    });
    $('#penWidth').addEventListener('input', (e) => { pad.width = Number(e.target.value); });

    // 반응형 다시 그리기
    let rt = 0;
    const repaint = () => {
      cancelAnimationFrame(rt);
      rt = requestAnimationFrame(() => {
        if (state.tab === 'sign') updateSig();
        if (state.tab === 'symbol') updateSym();
        if (state.tab === 'stamp') updateStamp();
      });
    };
    window.addEventListener('resize', repaint);
    window.addEventListener('orientationchange', () => setTimeout(repaint, 250));

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && state.tab === 'stamp') updateStamp();
    });
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:') return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  function initInstall() {
    let evt = null;
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      evt = e;
      const btn = $('#installBtn');
      btn.hidden = false;
      btn.addEventListener('click', async () => {
        btn.hidden = true;
        if (evt) { evt.prompt(); evt = null; }
      });
    });
    window.addEventListener('appinstalled', () => { $('#installBtn').hidden = true; });
  }

  async function init() {
    restore();
    buildSigUI();
    buildSymUI();
    buildStampUI();
    buildPracticeUI();
    bind();
    switchTab(state.tab);
    // 폰트 도착 전에도 먼저 그려 두고, 도착하면 다시 그린다
    updateSig(); updateSym(); updateStamp(); renderLib();
    C.ensureFonts([state.sig.name, state.sym.name, state.stamp.name, '김기영 Giyoung 0123'].join(' ')).then(() => {
      state.fontsReady = true;
      updateSig(); updateSym(); updateStamp();
      if (detailItem) openDetail(detailItem);
    });
    registerSW();
    initInstall();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
