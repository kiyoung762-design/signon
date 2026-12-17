/* 이니셜랩 · stamp.js (v2) — 실루엣 퓨전 도장
   도장의 '테두리'가 아니라, 동물·상징의 몸통 자체가 도장이 된다.
   그 실루엣을 인주로 꽉 채우고, 이름 글자와 눈·이빨·무늬를 파내어(음각) 새긴다.
   → 레이저 각인·투명 PNG에서도 외곽 실루엣과 글자가 또렷하게 분리된다. */
window.Stamp = (function () {
  'use strict';
  const C = window.Core;

  const COLORS = [
    { id: 'red', name: '전통 인주', ink: '#b3271f', light: '#d1402f', dark: '#8f1c16' },
    { id: 'vermilion', name: '버밀리온', ink: '#d94e2b', light: '#ef7048', dark: '#b53a1c' },
    { id: 'navy', name: '딥 네이비', ink: '#16283f', light: '#28425f', dark: '#0c1725' },
    { id: 'gold', name: '로열 골드', ink: '#a9832f', light: '#d9b768', dark: '#7d5f1c' },
    { id: 'black', name: '먹', ink: '#1a1b1d', light: '#33363a', dark: '#0a0b0c' }
  ];

  const isKo = (s) => /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/.test(s || '');
  const N = (v) => Math.round(v * 10) / 10;

  /* =========================================================
     8가지 실루엣 — body(면), cuts(파낼 선·면), text(글자 자리)
     ========================================================= */
  const DESIGNS = [
    {
      id: 'gator', name: '악어', tag: '동물 · 악어 머리', icon: '🐊',
      body: [
        'M46,470 C120,444 214,436 322,434 C392,432 446,410 486,390 C518,374 556,380 574,404 C610,392 652,398 682,424 C742,472 766,548 754,618 C744,676 704,712 660,706 C628,702 606,682 584,656 C526,590 440,540 336,518 C232,496 132,486 46,470 Z',
        'M150,676 C242,626 344,592 436,584 C508,578 566,592 600,620 C634,648 630,692 592,706 C548,722 470,708 392,690 C306,670 210,694 150,676 Z'
      ],
      cuts: [
        { d: 'M232,536 C322,556 420,580 512,620', lw: 14 },
        { d: 'M262,558 C278,582 306,590 324,572 Z' },
        { d: 'M342,578 C358,600 386,606 404,588 Z' },
        { d: 'M424,600 C440,620 468,624 486,606 Z' },
        { d: 'M290,442 C304,424 334,418 356,428 C370,436 368,456 352,464 C332,476 302,464 290,452 Z' }
      ],
      dots: [{ c: [326, 446, 11] }, { c: [92, 470, 9] }],
      text: { box: [300, 424, 690, 512], rows: 1 },
      seal: [548, 606, 84]
    },
    {
      id: 'tiger', name: '호랑이', tag: '동물 · 호랑이 얼굴', icon: '🐯',
      body: [
        'M500,190 C642,190 722,292 728,402 C734,514 700,604 640,664 C596,708 548,728 500,728 C452,728 404,708 360,664 C300,604 266,514 272,402 C278,292 358,190 500,190 Z',
        'M282,306 C238,232 250,168 302,162 C352,156 390,198 402,250 Z',
        'M718,306 C762,232 750,168 698,162 C648,156 610,198 598,250 Z'
      ],
      cuts: [
        { d: 'M420,372 C442,356 478,356 496,372 C478,388 442,388 420,372 Z' },
        { d: 'M504,372 C522,356 558,356 580,372 C558,388 522,388 504,372 Z' },
        { d: 'M500,430 L520,458 L480,458 Z' },
        { d: 'M500,458 L500,478' },
        { d: 'M296,452 C326,464 350,458 374,474', lw: 14 },
        { d: 'M704,452 C674,464 650,458 626,474', lw: 14 },
        { d: 'M320,536 C348,548 370,542 390,554', lw: 12 },
        { d: 'M680,536 C652,548 630,542 610,554', lw: 12 },
        { d: 'M414,296 C434,282 456,286 464,296', lw: 11 },
        { d: 'M536,296 C544,286 566,282 586,296', lw: 11 }
      ],
      dots: [{ c: [446, 372, 8] }, { c: [554, 372, 8] }],
      text: { box: [344, 486, 656, 700], rows: 2 },
      seal: [0, 0, 0]
    },
    {
      id: 'mountain', name: '산과 구름', tag: '상징 · 산 · 구름', icon: '⛰️',
      body: [
        'M30,822 L244,442 C258,416 276,414 290,438 L362,566 L470,286 C484,256 504,254 518,284 L626,506 L686,424 C700,400 718,400 732,422 L970,822 Z'
      ],
      cuts: [
        { d: 'M52,604 C146,566 246,600 344,580 C452,558 546,594 644,574 C744,554 850,584 952,566 L952,626 C850,644 744,614 644,634 C546,654 452,618 344,640 C246,660 146,626 52,664 Z' }
      ],
      dots: [],
      text: { box: [306, 646, 694, 812], rows: 2 },
      seal: [0, 0, 0]
    },
    {
      id: 'shield', name: '방패와 왕관', tag: '상징 · 방패 · 왕관', icon: '🛡️',
      body: [
        'M206,318 L794,318 L794,566 C794,700 662,804 500,864 C338,804 206,700 206,566 Z',
        'M256,318 L256,176 L352,254 L500,142 L648,254 L744,176 L744,318 Z'
      ],
      cuts: [
        { d: 'M232,338 L768,338', lw: 15 },
        { d: 'M500,214 L500,300', lw: 11 },
        { d: 'M292,396 L292,506', lw: 9 },
        { d: 'M708,396 L708,506', lw: 9 }
      ],
      dots: [],
      text: { box: [308, 366, 692, 694], rows: 2 },
      seal: [0, 0, 0]
    },
    {
      id: 'cali', name: '2단 캘리', tag: '캘리그라피 · 정사각', icon: '✍️', kind: 'cali',
      frame: 'square', frameBox: [150, 150, 850, 850], frameW: 10,
      box: [196, 186, 804, 812], rows: 2, font: 'East Sea Dokdo', sizeBoost: 1.12,
      point: 'heart', pointAt: [792, 796, 40]
    },
    {
      id: 'heart', name: '손그림 하트', tag: '캘리 · 하트 프레임', icon: '💗', kind: 'cali',
      frame: 'heart', frameBox: [120, 190, 880, 880], frameW: 9,
      box: [316, 424, 684, 716], rows: 2, font: 'East Sea Dokdo', sizeBoost: 1.22,
      point: 'sparkle', pointAt: [874, 286, 38]
    },
    {
      id: 'cloud', name: '구름 낙관', tag: '캘리 · 구름 테두리', icon: '☁️', kind: 'cali',
      frame: 'cloud', frameBox: [130, 160, 870, 836], frameW: 9,
      box: [306, 326, 694, 648], rows: 2, font: 'East Sea Dokdo', sizeBoost: 1.14,
      point: 'clover', pointAt: [500, 726, 40]
    },
    {
      id: 'diamond', name: '마름모 캘리', tag: '캘리 · 마름모 테두리', icon: '🔶', kind: 'cali',
      frame: 'diamond', frameBox: [110, 110, 890, 890], frameW: 9,
      box: [340, 372, 660, 636], rows: 2, font: 'East Sea Dokdo', sizeBoost: 1.06,
      point: 'sparkle', pointAt: [500, 838, 34]
    }
  ];

  const MODES = [
    { id: 'knock', name: '음각 실루엣', tag: '실루엣을 채우고 글자를 파냄' },
    { id: 'line', name: '양각 라인', tag: '윤곽선 + 글자 채움' }
  ];


  /* ---------- 캘리 스탬프 도구: 손그림 선, 테두리, 포인트 ---------- */
  const Pen = window.Pen;

  function wobble(pts, amp, seed) {
    const out = Pen.resample(pts, 8);
    return out.map((p, i) => [
      p[0] + Math.sin(i * 0.61 + seed) * amp,
      p[1] + Math.cos(i * 0.83 + seed * 1.7) * amp
    ]);
  }

  function penLine(pts, w, color, o) {
    o = o || {};
    const d = Pen.ribbonOf(wobble(pts, o.amp == null ? 0.9 : o.amp, o.seed || 0), {
      w, tin: 0.5, tout: 0.3, inSpan: 0.06, outSpan: 0.1, press: 0.08
    });
    return d ? C.pathOp(d, { fill: color, alpha: o.alpha == null ? 1 : o.alpha }) : null;
  }

  function squarePath(b) {
    const [x0, y0, x1, y1] = b;
    return [
      [x0 + 26, y0 - 2], [x1 - 54, y0 - 7], [x1 + 1, y0 + 30],
      [x1 + 5, y1 - 54], [x1 - 30, y1 + 2], [x0 + 58, y1 + 6],
      [x0 - 3, y1 - 26], [x0 - 6, y0 + 52], [x0 + 30, y0 + 3]
    ];
  }

  function heartPath(b) {
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    const s = (b[2] - b[0]) / 32;
    const pts = [];
    for (let i = 0; i <= 140; i++) {
      const t = (i / 140) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([cx + x * s, cy - (y - 1.2) * s * 1.06]);
    }
    return pts;
  }

  function cloudPath(b) {
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    const R = Math.min(b[2] - b[0], b[3] - b[1]) / 2;
    const pts = [];
    for (let i = 0; i <= 200; i++) {
      const a = (i / 200) * Math.PI * 2;
      const r = R * (1 + 0.062 * Math.cos(8 * a));
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.94]);
    }
    return pts;
  }

  function diamondPath(b) {
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    const R = Math.min(b[2] - b[0], b[3] - b[1]) / 2;
    const c = [[cx, cy - R], [cx + R, cy], [cx, cy + R], [cx - R, cy]];
    const pts = [];
    for (let i = 0; i < 4; i++) {
      const a = c[i], d = c[(i + 1) % 4];
      pts.push(a);
      const mx = (a[0] + d[0]) / 2, my = (a[1] + d[1]) / 2;
      const ox = (mx - cx) * 0.05, oy = (my - cy) * 0.05;
      pts.push([mx + ox, my + oy]);
    }
    pts.push(c[0]);
    return pts;
  }

  function frameOf(kind, box) {
    if (kind === 'heart') return heartPath(box);
    if (kind === 'cloud') return cloudPath(box);
    if (kind === 'diamond') return diamondPath(box);
    return squarePath(box);
  }

  /* 작은 포인트 — 하트 · 네잎클로버 · 반짝이 */
  function pointOps(kind, at, ink) {
    const cx = at[0], cy = at[1], s = at[2];
    const ops = [];
    if (kind === 'heart') {
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * Math.PI * 2;
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        pts.push([cx + (x * s) / 34, cy - (y * s) / 34]);
      }
      ops.push(C.pathOp(pts.map((p, i) => `${i ? 'L' : 'M'}${N(p[0])},${N(p[1])}`).join('') + 'Z', { fill: ink }));
    } else if (kind === 'sparkle') {
      const k = s * 0.17;
      const d = `M${N(cx)},${N(cy - s)} L${N(cx + k)},${N(cy - k)} L${N(cx + s)},${N(cy)} `
        + `L${N(cx + k)},${N(cy + k)} L${N(cx)},${N(cy + s)} L${N(cx - k)},${N(cy + k)} `
        + `L${N(cx - s)},${N(cy)} L${N(cx - k)},${N(cy - k)} Z`;
      ops.push(C.pathOp(d, { fill: ink }));
    } else if (kind === 'clover') {
      const r = s * 0.30;
      [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]].forEach(([dx, dy]) => {
        ops.push(C.circleOp(cx + dx * s, cy + dy * s, r, { fill: ink }));
      });
      ops.push(C.pathOp(`M${N(cx)},${N(cy + s * 0.3)} L${N(cx + s * 0.28)},${N(cy + s * 0.85)}`, { stroke: ink, lw: s * 0.14 }));
    }
    return ops;
  }

  /* ---------- 캘리 스탬프 빌드 ---------- */
  function buildCali(d, o, color) {
    const ink = color.ink;
    const name = (o.name || '').trim();
    const ops = [];
    if (d.frame) {
      const p = penLine(frameOf(d.frame, d.frameBox), d.frameW || 9, ink, { amp: 1.0, seed: 3.4 });
      if (p) ops.push(p);
    }
    if (name) {
      const texts = layoutText(name, d.box, d.rows || 2, d.font || 'East Sea Dokdo', 400);
      texts.forEach((t, i) => {
        t.size *= d.sizeBoost || 1;
        const tilt = [-2.2, 1.6, -1.1][i % 3];
        ops.push(C.textOp(t.str, {
          x: t.x, y: t.y, size: t.size, family: t.family, weight: t.weight,
          fill: ink, anchor: 'c', spacing: -t.size * 0.02,
          rot: [t.x, t.y - t.size * 0.32, tilt]
        }));
      });
    }
    if (d.point) pointOps(d.point, d.pointAt, ink).forEach((op) => ops.push(op));
    return { ops, vb: [1000, 1000], design: d, color, mode: 'cali' };
  }

  /* ---------- 글자 배치 ---------- */
  function rowsOf(chars, rows) {
    const n = chars.length;
    if (rows <= 1 || n <= 1) return [chars];
    if (n === 2) return [[chars[0]], [chars[1]]];
    if (n === 3 && rows >= 2) return [[chars[0], chars[1]], [chars[2]]];
    if (n === 4 && rows >= 2) return [[chars[0], chars[1]], [chars[2], chars[3]]];
    const per = Math.ceil(n / rows);
    const out = [];
    for (let i = 0; i < n; i += per) out.push(chars.slice(i, i + per));
    return out;
  }

  function layoutText(str, box, rows, family, weight) {
    const chars = [...str];
    if (!chars.length) return [];
    const groups = rowsOf(chars, rows);
    const bw = box[2] - box[0], bh = box[3] - box[1];
    const rowH = bh / groups.length;
    const out = [];
    groups.forEach((g, i) => {
      const n = g.length;
      const sizeW = (bw * 0.95) / (n * 1.03);
      const sizeH = rowH * 0.94;
      const size = Math.min(sizeW, sizeH);
      const cy = box[1] + rowH * (i + 0.5);
      out.push({ str: g.join(''), size, x: (box[0] + box[2]) / 2, y: cy + size * 0.34, n, family, weight });
    });
    return out;
  }

  /* ---------- 빌드 ---------- */
  function build(o) {
    o = o || {};
    const d = DESIGNS.find((x) => x.id === o.design) || DESIGNS[0];
    const color = o.color || COLORS[0];
    if (d.kind === 'cali') return buildCali(d, o, color);
    const vb = [1000, 1000];
    const name = (o.name || '').trim();
    const mono = (o.mono || '').trim();
    const str = mono || name;
    const ko = isKo(str);
    const mode = o.mode || 'knock';
    const ink = color.ink;
    const ops = [];

    if (!str) {
      // 이름이 없으면 실루엣만 보여 준다
      d.body.forEach((p) => ops.push(C.pathOp(p, mode === 'knock' ? { fill: ink } : { stroke: ink, lw: 22 })));
      return { ops, vb, design: d, color, mode };
    }

    const fam = ko ? 'Gowun Batang' : 'Cinzel';
    const wt = ko ? 800 : 700;
    const texts = layoutText(str, d.text.box, d.text.rows || 2, fam, wt);
    const sealSize = d.seal && d.seal[2] ? d.seal[2] : Math.min(120, (d.text.box[3] - d.text.box[1]) * 0.26);

    if (mode === 'knock') {
      d.body.forEach((p) => ops.push(C.pathOp(p, { fill: ink })));
      // 파낼 무늬
      (d.cuts || []).forEach((cut) => {
        if (cut.lw === 0) return;
        if (cut.lw) ops.push(C.pathOp(cut.d, { stroke: '#000', lw: cut.lw, erase: true }));
        else ops.push(C.pathOp(cut.d, { fill: '#000', erase: true }));
      });
      // 글자 파내기 — 살짝 도톰하게 파서 각인에서도 분리되게
      texts.forEach((t) => {
        ops.push(C.textOp(t.str, {
          x: t.x, y: t.y, size: t.size, family: t.family, weight: t.weight,
          fill: '#000', anchor: 'c', spacing: t.size * 0.06, erase: true
        }));
        ops.push(C.textOp(t.str, {
          x: t.x, y: t.y, size: t.size, family: t.family, weight: t.weight,
          fill: '#000', anchor: 'c', spacing: t.size * 0.06, erase: true,
          strokeW: t.size * 0.055
        }));
      });
      // 파낸 뒤 다시 찍는 점(눈동자 등)
      (d.dots || []).forEach((dot) => ops.push(C.circleOp(dot.c[0], dot.c[1], dot.c[2], { fill: ink })));
      // 印
      if (sealSize > 30) {
        const sx = d.seal[0], sy = d.seal[1];
        ops.push(C.pathOp(
          `M${N(sx)},${N(sy)}h${N(sealSize)}v${N(sealSize)}h${N(-sealSize)}Z`,
          { stroke: '#000', lw: 7, erase: true }
        ));
        ops.push(C.textOp('印', {
          x: sx + sealSize / 2, y: sy + sealSize * 0.78, size: sealSize * 0.78,
          family: 'Song Myung', weight: 400, fill: '#000', anchor: 'c', erase: true
        }));
      }
    } else {
      // 양각: 윤곽선만 두르고 글자를 채운다
      d.body.forEach((p) => ops.push(C.pathOp(p, { stroke: ink, lw: 26 })));
      (d.cuts || []).forEach((cut) => {
        if (cut.lw === 0) return;
        if (cut.lw) ops.push(C.pathOp(cut.d, { stroke: ink, lw: cut.lw * 0.75, alpha: 0.9 }));
        else ops.push(C.pathOp(cut.d, { stroke: ink, lw: 8, alpha: 0.7 }));
      });
      (d.dots || []).forEach((dot) => ops.push(C.circleOp(dot.c[0], dot.c[1], dot.c[2], { fill: ink })));
      texts.forEach((t) => {
        ops.push(C.textOp(t.str, {
          x: t.x, y: t.y, size: t.size, family: t.family, weight: t.weight,
          fill: ink, anchor: 'c', spacing: t.size * 0.06
        }));
      });
      if (sealSize > 30) {
        const sx = d.seal[0], sy = d.seal[1];
        ops.push(C.pathOp(
          `M${N(sx)},${N(sy)}h${N(sealSize)}v${N(sealSize)}h${N(-sealSize)}Z`,
          { stroke: ink, lw: 5 }
        ));
        ops.push(C.textOp('印', {
          x: sx + sealSize / 2, y: sy + sealSize * 0.78, size: sealSize * 0.78,
          family: 'Song Myung', weight: 400, fill: ink, anchor: 'c'
        }));
      }
    }
    return { ops, vb, design: d, color, mode };
  }

  /* ---------- 인주 질감 ---------- */
  let _fine = null, _blobs = null;
  function noise(size, count, rmin, rmax, amin, amax) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    for (let i = 0; i < count; i++) {
      const rr = rmin + Math.random() * (rmax - rmin);
      const a = amin + Math.random() * (amax - amin);
      x.fillStyle = `rgba(0,0,0,${a.toFixed(3)})`;
      x.beginPath();
      x.arc(Math.random() * size, Math.random() * size, rr, 0, Math.PI * 2);
      x.fill();
    }
    return c;
  }
  function textureLayer() {
    if (!_fine) {
      _fine = noise(1024, 4200, 0.5, 2.1, 0.16, 0.7);
      _blobs = noise(1024, 620, 5, 18, 0.1, 0.42);
    }
  }
  function applyTexture(c, W, H, strength) {
    textureLayer();
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'destination-out';
    c.globalAlpha = (strength || 1) * 0.42;
    c.drawImage(_fine, 0, 0, W, H);
    c.globalAlpha = (strength || 1) * 0.26;
    c.drawImage(_blobs, 0, 0, W, H);
    c.restore();
  }

  /* ---------- 렌더 ---------- */
  function render(ctx, W, H, o) {
    o = o || {};
    const r = build(o);
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const c = off.getContext('2d');
    C.paintOps(c, r.ops, r.vb, W, H);
    if (o.texture !== false) applyTexture(c, W, H, o.textureStrength || 1);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(off, 0, 0);
  }

  return { COLORS, DESIGNS, MODES, build, render, layoutText, rowsOf };
})();
