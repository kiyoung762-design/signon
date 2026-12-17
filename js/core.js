/* 싸인ON · core.js — 벡터 드로잉 엔진(Canvas/SVG 공용), 폰트, 저장, 내보내기 */
window.Core = (function () {
  'use strict';

  const FONT_URL = 'https://fonts.googleapis.com/css2?family=Allura&family=Caveat:wght@400;500;600&family=Cinzel:wght@400;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=Do+Hyeon&family=East+Sea+Dokdo&family=Gaegu:wght@400;700&family=Gowun+Batang:wght@400;700&family=Great+Vibes&family=Montserrat:wght@300;400;500;600&family=Nanum+Brush+Script&family=Nanum+Myeongjo:wght@400;700;800&family=Nanum+Pen+Script&family=Parisienne&family=Pinyon+Script&family=Playfair+Display:ital,wght@0,500;0,600;1,500&family=Single+Day&family=Song+Myung&display=swap';

  const FONT_SPECS = [
    ['Allura', 400], ['Caveat', 400], ['Caveat', 500], ['Caveat', 600], ['Cinzel', 400], ['Cinzel', 600], ['Cinzel', 700],
    ['Cormorant Garamond', 500], ['Cormorant Garamond', 600], ['Cormorant Garamond', 600, 1],
    ['Do Hyeon', 400], ['East Sea Dokdo', 400], ['Gaegu', 400], ['Gaegu', 700],
    ['Gowun Batang', 400], ['Gowun Batang', 700],
    ['Great Vibes', 400], ['Montserrat', 300], ['Montserrat', 400], ['Montserrat', 500], ['Montserrat', 600],
    ['Nanum Brush Script', 400], ['Nanum Myeongjo', 400], ['Nanum Myeongjo', 700], ['Nanum Myeongjo', 800],
    ['Nanum Pen Script', 400], ['Parisienne', 400], ['Pinyon Script', 400],
    ['Playfair Display', 500], ['Playfair Display', 600], ['Playfair Display', 500, 1],
    ['Single Day', 400], ['Song Myung', 400]
  ];

  let fontsPromise = null;
  function ensureFonts(sample) {
    const text = sample && String(sample).trim() ? String(sample) : '김기영 싸인 Giyoung 0123';
    const jobs = FONT_SPECS.map(([fam, w, it]) => {
      const spec = `${it ? 'italic ' : ''}${w} 120px "${fam}"`;
      return document.fonts.load(spec, text).catch(() => null);
    });
    const run = Promise.all(jobs).then(() => document.fonts.ready).catch(() => null);
    // 폰트가 늦게 와도 화면은 먼저 뜨도록, 동시에 여러 번 불러도 한 번만 기다린다
    if (!fontsPromise) fontsPromise = run;
    return fontsPromise.then(() => run);
  }

  /* ---------- 측정 ---------- */
  const M = document.createElement('canvas').getContext('2d');
  function fontStr(size, family, weight, italic) {
    return `${italic ? 'italic ' : ''}${weight || 400} ${size}px "${family}", "Noto Serif KR", "Malgun Gothic", serif`;
  }
  function measureRun(str, o) {
    if (!str) return 0;
    M.font = fontStr(o.size, o.family, o.weight, o.italic);
    const chars = [...str];
    if (!o.spacing) return M.measureText(str).width;
    let w = 0;
    for (const ch of chars) w += M.measureText(ch).width;
    return w + (chars.length - 1) * o.spacing;
  }

  /* ---------- ops ---------- */
  function textOp(str, o) {
    return Object.assign({
      t: 'text', str, x: 500, y: 200, size: 100, family: 'Nanum Myeongjo',
      weight: 700, italic: false, spacing: 0, lean: 0, fill: '#101828', anchor: 'c', alpha: 1
    }, o);
  }
  function pathOp(d, o) { return Object.assign({ t: 'path', d, fill: null, stroke: null, lw: 2, alpha: 1, cap: 'round', join: 'round' }, o); }
  function circleOp(cx, cy, r, o) { return Object.assign({ t: 'circle', cx, cy, r, fill: null, stroke: null, lw: 2, alpha: 1 }, o); }
  function ellipseOp(cx, cy, rx, ry, rot, o) { return Object.assign({ t: 'ellipse', cx, cy, rx, ry, rot: rot || 0, fill: null, stroke: null, lw: 2, alpha: 1 }, o); }

  const pathCache = new Map();
  function getPath(d) {
    let p = pathCache.get(d);
    if (!p) { p = new Path2D(d); pathCache.set(d, p); }
    return p;
  }

  function drawOp(ctx, op) {
    if (op.rot) {
      ctx.save();
      ctx.translate(op.rot[0], op.rot[1]);
      ctx.rotate((op.rot[2] * Math.PI) / 180);
      ctx.translate(-op.rot[0], -op.rot[1]);
    }
    const erased = !!op.erase;
    if (erased) { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; }
    if (op.alpha != null && op.alpha !== 1) ctx.globalAlpha = op.alpha;

    if (op.t === 'path') {
      const p = getPath(op.d);
      if (op.fill) { ctx.fillStyle = op.fill; ctx.fill(p); }
      if (op.stroke) {
        ctx.strokeStyle = op.stroke;
        ctx.lineWidth = op.lw || 2;
        ctx.lineCap = op.cap || 'round';
        ctx.lineJoin = op.join || 'round';
        ctx.stroke(p);
      }
    } else if (op.t === 'circle') {
      ctx.beginPath();
      ctx.arc(op.cx, op.cy, op.r, 0, Math.PI * 2);
      if (op.fill) { ctx.fillStyle = op.fill; ctx.fill(); }
      if (op.stroke) { ctx.strokeStyle = op.stroke; ctx.lineWidth = op.lw || 2; ctx.stroke(); }
    } else if (op.t === 'ellipse') {
      ctx.beginPath();
      ctx.ellipse(op.cx, op.cy, op.rx, op.ry, (op.rot || 0) * Math.PI / 180, 0, Math.PI * 2);
      if (op.fill) { ctx.fillStyle = op.fill; ctx.fill(); }
      if (op.stroke) { ctx.strokeStyle = op.stroke; ctx.lineWidth = op.lw || 2; ctx.stroke(); }
    } else if (op.t === 'text') {
      ctx.save();
      ctx.font = fontStr(op.size, op.family, op.weight, op.italic);
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillStyle = op.fill;
      const w = measureRun(op.str, op);
      const x0 = op.anchor === 'c' ? op.x - w / 2 : op.x;
      ctx.translate(x0, op.y);
      if (op.lean) ctx.transform(1, 0, -Math.tan((op.lean * Math.PI) / 180), 1, 0, 0);
      if (op.strokeW) { ctx.lineWidth = op.strokeW; ctx.strokeStyle = op.fill; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }
      if (op.spacing) {
        let cx = 0;
        for (const ch of [...op.str]) {
          ctx.fillText(ch, cx, 0);
          if (op.strokeW) ctx.strokeText(ch, cx, 0);
          cx += ctx.measureText(ch).width + op.spacing;
        }
      } else {
        ctx.fillText(op.str, 0, 0);
        if (op.strokeW) ctx.strokeText(op.str, 0, 0);
      }
      ctx.restore();
    }
    if (op.alpha != null && op.alpha !== 1) ctx.globalAlpha = 1;
    if (erased) ctx.restore();
    if (op.rot) ctx.restore();
  }

  function paintOps(ctx, ops, vb, W, H, opts) {
    opts = opts || {};
    const vw = vb[0], vh = vb[1];
    const scale = Math.min(W / vw, H / vh) * (opts.zoom || 1);
    const dx = (W - vw * scale) / 2 + (opts.ox || 0);
    const dy = (H - vh * scale) / 2 + (opts.oy || 0);
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, dx, dy);
    if (opts.bg) { ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, vw, vh); }
    for (let i = 0; i < ops.length; i++) drawOp(ctx, ops[i]);
    ctx.restore();
  }

  /* ---------- SVG ---------- */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function opsToSVG(ops, vb, bg) {
    const w = vb[0], h = vb[1];
    let s = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n`;
    s += `<style>@import url("${FONT_URL.replace(/&/g, '&amp;')}");</style>\n`;
    if (bg) s += `<rect width="${w}" height="${h}" fill="${bg}"/>\n`;
    for (const op of ops) {
      const tf = [];
      if (op.rot) tf.push(`rotate(${op.rot[2]} ${op.rot[0]} ${op.rot[1]})`);
      const tfa = tf.length ? ` transform="${tf.join(' ')}"` : '';
      const alpha = op.alpha != null && op.alpha !== 1 ? ` opacity="${op.alpha}"` : '';
      if (op.t === 'path') {
        const fill = op.fill ? ` fill="${op.fill}"` : ' fill="none"';
        const stroke = op.stroke ? ` stroke="${op.stroke}" stroke-width="${op.lw || 2}" stroke-linecap="${op.cap || 'round'}" stroke-linejoin="${op.join || 'round'}"` : '';
        s += `<path d="${op.d}"${fill}${stroke}${alpha}${tfa}/>\n`;
      } else if (op.t === 'circle') {
        const fill = op.fill ? ` fill="${op.fill}"` : ' fill="none"';
        const stroke = op.stroke ? ` stroke="${op.stroke}" stroke-width="${op.lw || 2}"` : '';
        s += `<circle cx="${op.cx}" cy="${op.cy}" r="${op.r}"${fill}${stroke}${alpha}${tfa}/>\n`;
      } else if (op.t === 'ellipse') {
        const fill = op.fill ? ` fill="${op.fill}"` : ' fill="none"';
        const stroke = op.stroke ? ` stroke="${op.stroke}" stroke-width="${op.lw || 2}"` : '';
        s += `<ellipse cx="${op.cx}" cy="${op.cy}" rx="${op.rx}" ry="${op.ry}" transform="rotate(${op.rot || 0} ${op.cx} ${op.cy})"${fill}${stroke}${alpha}/>\n`;
      } else if (op.t === 'text') {
        const fam = String(op.family).replace(/"/g, '');
        let at = `font-family="'${fam}', serif" font-size="${op.size}" font-weight="${op.weight || 400}" fill="${op.fill}"`;
        if (op.italic) at += ' font-style="italic"';
        if (op.spacing) at += ` letter-spacing="${op.spacing}"`;
        if (op.anchor === 'c') at += ' text-anchor="middle"';
        const tx = op.anchor === 'c' ? op.x + (op.spacing ? op.spacing / 2 : 0) : op.x;
        let t = `translate(${tx} ${op.y})`;
        if (op.lean) t += ` skewX(${-op.lean})`;
        s += `<text x="0" y="0" ${at} transform="${t}"${alpha}>${esc(op.str)}</text>\n`;
      }
    }
    s += '</svg>';
    return s;
  }

  /* ---------- 저장 ---------- */
  const KEY = 'signon.lib.v1';
  function loadLib() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (e) { return []; }
  }
  function saveLib(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); return true; }
    catch (e) { return false; }
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* ---------- 내보내기 ---------- */
  function makeCanvas(W, H, draw) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    draw(ctx, W, H);
    return c;
  }
  function downloadURL(url, filename) {
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  function downloadCanvas(canvas, filename) {
    canvas.toBlob((b) => {
      if (!b) return;
      const url = URL.createObjectURL(b);
      downloadURL(url, filename);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, 'image/png');
  }
  function downloadSVG(svg, filename) {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    downloadURL(url, filename);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function thumb(canvas, max) {
    max = max || 360;
    const r = Math.min(1, max / Math.max(canvas.width, canvas.height));
    const c = makeCanvas(Math.round(canvas.width * r), Math.round(canvas.height * r), (ctx, W, H) => {
      ctx.drawImage(canvas, 0, 0, W, H);
    });
    let url = '';
    try { url = c.toDataURL('image/webp', 0.86); } catch (e) { url = ''; }
    if (!url || url.indexOf('data:image/webp') !== 0) url = c.toDataURL('image/png');
    return url;
  }

  /* ---------- 상태 저장(마지막 화면) ---------- */
  const SK = 'signon.state.v1';
  function loadState() {
    try { return JSON.parse(localStorage.getItem(SK) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveState(st) {
    try { localStorage.setItem(SK, JSON.stringify(st)); } catch (e) {}
  }

  return {
    FONT_URL, ensureFonts, measureRun, fontStr,
    textOp, pathOp, circleOp, ellipseOp,
    paintOps, opsToSVG,
    loadLib, saveLib, uid,
    makeCanvas, downloadCanvas, downloadSVG, downloadURL, thumb,
    loadState, saveState
  };
})();
