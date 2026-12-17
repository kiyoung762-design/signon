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
      id: 'owl', name: '부엉이', tag: '동물 · 부엉이', icon: '🦉',
      body: [
        'M500,168 C596,168 668,244 690,344 C714,452 694,566 644,640 C602,702 552,726 500,726 C448,726 398,702 356,640 C306,566 286,452 310,344 C332,244 404,168 500,168 Z',
        'M322,252 C290,206 296,158 330,150 C364,142 392,178 402,222 Z',
        'M678,252 C710,206 704,158 670,150 C636,142 608,178 598,222 Z'
      ],
      cuts: [
        { d: 'M376,336 a52,48 0 1 0 0.1,0' },
        { d: 'M624,336 a52,48 0 1 0 0.1,0' },
        { d: 'M500,388 L524,424 L476,424 Z' },
        { d: 'M330,470 C312,516 312,560 328,596', lw: 11 },
        { d: 'M670,470 C688,516 688,560 672,596', lw: 11 }
      ],
      dots: [{ c: [376, 336, 15] }, { c: [624, 336, 15] }],
      text: { box: [340, 470, 660, 700], rows: 2 },
      seal: [0, 0, 0]
    },
    {
      id: 'cat', name: '고양이', tag: '동물 · 고양이', icon: '🐱',
      body: [
        'M500,250 C604,250 674,332 680,428 C686,520 656,604 602,652 C564,684 530,700 500,700 C470,700 436,684 398,652 C344,604 314,520 320,428 C326,332 396,250 500,250 Z',
        'M330,346 L284,198 L420,262 Z',
        'M670,346 L716,198 L580,262 Z'
      ],
      cuts: [
        { d: 'M420,382 C442,364 480,364 498,382 C480,398 442,398 420,382 Z' },
        { d: 'M502,382 C520,364 558,364 580,382 C558,398 520,398 502,382 Z' },
        { d: 'M500,436 L520,460 L480,460 Z' },
        { d: 'M500,460 C500,474 486,482 470,480' },
        { d: 'M500,460 C500,474 514,482 530,480' },
        { d: 'M384,470 L300,452', lw: 10 },
        { d: 'M384,492 L296,492', lw: 10 },
        { d: 'M616,470 L700,452', lw: 10 },
        { d: 'M616,492 L704,492', lw: 10 }
      ],
      dots: [{ c: [446, 382, 8] }, { c: [554, 382, 8] }],
      text: { box: [344, 498, 656, 700], rows: 2 },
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
      id: 'leaf', name: '나뭇잎', tag: '상징 · 잎 · 매화 가지', icon: '🍃',
      body: [
        'M500,104 C612,196 692,318 692,470 C692,634 600,784 500,876 C400,784 308,634 308,470 C308,318 388,196 500,104 Z'
      ],
      cuts: [
        { d: 'M500,146 L500,286', lw: 11 },
        { d: 'M500,742 L500,858', lw: 11 },
        { d: 'M500,318 C472,336 444,344 414,348', lw: 8 },
        { d: 'M500,318 C528,336 556,344 586,348', lw: 8 },
        { d: 'M500,712 C474,728 448,734 420,738', lw: 8 },
        { d: 'M500,712 C526,728 552,734 580,738', lw: 8 }
      ],
      dots: [],
      text: { box: [352, 344, 648, 700], rows: 2 },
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
      id: 'hanok', name: '한옥 지붕', tag: '상징 · 한옥 · 처마', icon: '🏯',
      body: [
        'M44,436 C172,380 322,340 500,330 C678,340 828,380 956,436 C904,480 798,508 686,518 C614,524 556,528 500,528 C444,528 386,524 314,518 C202,508 96,480 44,436 Z',
        'M240,528 L760,528 L760,872 L240,872 Z'
      ],
      cuts: [
        { d: 'M240,566 L760,566', lw: 13 },
        { d: 'M124,420 C242,374 352,348 500,342 C648,348 758,374 876,420', lw: 9 },
        { d: 'M456,792 L544,792 L544,872 L456,872 Z' }
      ],
      dots: [],
      text: { box: [306, 548, 694, 748], rows: 2 },
      seal: [0, 0, 0]
    }
  ];

  const MODES = [
    { id: 'knock', name: '음각 실루엣', tag: '실루엣을 채우고 글자를 파냄' },
    { id: 'line', name: '양각 라인', tag: '윤곽선 + 글자 채움' }
  ];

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
