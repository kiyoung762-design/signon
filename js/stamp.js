/* 싸인ON · stamp.js — 8가지 퓨전 전자도장 (동물·상징 벡터 + 인주 질감) */
window.Stamp = (function () {
  'use strict';
  const C = window.Core;

  const COLORS = [
    { id: 'red', name: '전통 인주', ink: '#b3271f', light: '#c93a2c', dark: '#8f1c16' },
    { id: 'vermilion', name: '버밀리온', ink: '#dd4f2c', light: '#ec6b43', dark: '#bd3a1d' },
    { id: 'navy', name: '딥 네이비', ink: '#152740', light: '#22real', dark: '#0d1b2e' },
    { id: 'gold', name: '로열 골드', ink: '#a9832f', light: '#d6b25a', dark: '#8a6820', grad: true },
    { id: 'black', name: '블랙', ink: '#191a1c', light: '#2c2f33', dark: '#0c0d0e' }
  ];
  COLORS[2].light = '#22374f';

  const ANIMALS = [
    { id: 'gator', name: '악어', icon: '🐊' },
    { id: 'tiger', name: '호랑이', icon: '🐯' },
    { id: 'eagle', name: '독수리', icon: '🦅' },
    { id: 'dragon', name: '용', icon: '🐉' },
    { id: 'owl', name: '부엉이', icon: '🦉' },
    { id: 'cat', name: '고양이', icon: '🐱' },
    { id: 'fox', name: '여우', icon: '🦊' },
    { id: 'crown', name: '왕관', icon: '👑' }
  ];

  const DESIGNS = [
    { id: 'classic', name: '클래식 원형 인감', tag: '정통 인감', vb: [1000, 1000] },
    { id: 'double', name: '모던 이중 원형', tag: '한글+이니셜', vb: [1000, 1000] },
    { id: 'oval', name: '캘리 타원 낙관', tag: '수제도장', vb: [1000, 1000] },
    { id: 'reverse', name: '음각 전각 낙관', tag: '음각', vb: [1000, 1000] },
    { id: 'square', name: '사각 직인', tag: '법인·상호', vb: [1000, 1000] },
    { id: 'minimal', name: '골드 라인 스탬프', tag: '미니멀', vb: [1000, 1000] },
    { id: 'hex', name: '육각 크래프트', tag: '크래프트', vb: [1000, 1000] },
    { id: 'sign', name: '서명 + 낙관', tag: '사인 결합', vb: [1400, 620] }
  ];

  const isKo = (s) => /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/.test(s || '');
  const N = (v) => Math.round(v * 10) / 10;

  /* ---------- 인주 질감 ---------- */
  let _fine = null, _blobs = null;
  function noise(size, count, rmin, rmax, amin, amax) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    for (let i = 0; i < count; i++) {
      const r = rmin + Math.random() * (rmax - rmin);
      const a = amin + Math.random() * (amax - amin);
      x.fillStyle = `rgba(0,0,0,${a.toFixed(3)})`;
      x.beginPath();
      x.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
      x.fill();
    }
    return c;
  }
  function textureLayer() {
    if (!_fine) {
      _fine = noise(1024, 5200, 0.5, 2.3, 0.18, 0.8);
      _blobs = noise(1024, 780, 4, 17, 0.12, 0.55);
    }
  }
  function applyTexture(c, W, H, strength) {
    textureLayer();
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'destination-out';
    c.globalAlpha = (strength || 1) * 0.55;
    c.drawImage(_fine, 0, 0, W, H);
    c.globalAlpha = (strength || 1) * 0.34;
    c.drawImage(_blobs, 0, 0, W, H);
    c.restore();
  }

  /* ---------- 텍스트 ---------- */
  function fitSize(c, str, family, weight, size, maxW, spacing) {
    if (!str) return size;
    c.font = `${weight} ${size}px "${family}", "Noto Serif KR", serif`;
    let w = c.measureText(str).width + (spacing || 0) * Math.max(0, [...str].length - 1);
    if (w > maxW && w > 0) size *= maxW / w;
    return size;
  }
  function text(c, str, x, y, size, family, weight, color, align, spacing) {
    if (!str) return;
    c.font = `${weight} ${size}px "${family}", "Noto Serif KR", "Malgun Gothic", serif`;
    c.fillStyle = color;
    c.textAlign = align || 'center';
    c.textBaseline = 'alphabetic';
    if (spacing) {
      const chars = [...str];
      const widths = chars.map((ch) => c.measureText(ch).width);
      const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
      let cx = align === 'left' ? x : x - total / 2;
      chars.forEach((ch, i) => { c.fillText(ch, cx, y); cx += widths[i] + spacing; });
    } else {
      c.fillText(str, x, y);
    }
  }
  function sealChar(c, x, y, size, color) {
    text(c, '印', x, y, size, 'Song Myung', 400, color, 'center', 0);
  }

  /* ---------- 동물·상징 (0~100 좌표, 라인 아트) ---------- */
  function animal(c, id, cx, cy, size, color, lineMode) {
    if (!id) return;
    c.save();
    c.translate(cx - size / 2, cy - size / 2);
    c.scale(size / 100, size / 100);
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = lineMode === false ? 0 : 4.4;
    c.lineCap = 'round';
    c.lineJoin = 'round';

    const P = (d) => { c.beginPath(); c.stroke(new Path2D(d)); };
    const F = (d) => { c.fill(new Path2D(d)); };

    if (id === 'gator') {
      P('M7,62C17,47 33,41 52,43L77,45C86,45 91,50 88,57L84,65C89,68 89,73 85,77C78,84 64,87 49,85C31,82 15,74 7,62Z');
      P('M13,66C29,73 49,75 73,70');
      c.lineWidth = 3.2;
      for (let i = 0; i < 6; i++) {
        const x = 22 + i * 8.2;
        F(`M${N(x)},${N(68.5 + Math.sin(i) * 1.2)}l2.6,5.4l2.6,-5.4Z`);
      }
      F(`M${N(71)},${N(53)}m-3,0a3,2.6 0 1 0 6,0a3,2.6 0 1 0 -6,0`);
      c.lineWidth = 4.4;
      P('M22,45l3.6,-6.4l3.6,6.4M34,42l3.6,-6.4l3.6,6.4M46,41l3.6,-6.4l3.6,6.4');
    } else if (id === 'tiger') {
      P('M50,21C33,21 23,33 23,50C23,70 35,83 50,83C65,83 77,70 77,50C77,33 67,21 50,21Z');
      P('M29,26L21,10L39,17M71,26L79,10L61,17');
      P('M38,48c2.5,-3 7,-3 9.5,0M52.5,48c2.5,-3 7,-3 9.5,0');
      F('M50,58l-5,4l5,3.6l5,-3.6Z');
      P('M50,66v4M50,70c-3,3 -7,3 -9,1M50,70c3,3 7,3 9,1');
      c.lineWidth = 3.4;
      P('M31,58l-7,-3M31,63l-8,1M69,58l7,-3M69,63l8,1');
      c.lineWidth = 3.6;
      P('M40,29l-2,8M50,26v9M60,29l2,8M33,40l-6,-2M67,40l6,-2');
      c.lineWidth = 4.4;
    } else if (id === 'eagle') {
      // 날개를 편 독수리
      F('M50,22a7.5,7.5 0 1 0 0.1,0');
      F('M43,19L33,25L43,30Z');
      // 몸통
      F('M50,28C43,38 42,52 45,62L55,62C58,52 57,38 50,28Z');
      // 꼬리깃
      F('M50,58L64,80L57,80L50,71L43,80L36,80Z');
      // 좌우 날개
      F('M46,36C32,27 17,24 4,29C11,41 26,50 44,52Z');
      F('M54,36C68,27 83,24 96,29C89,41 74,50 56,52Z');
      // 깃 결
      c.lineWidth = 2.2;
      P('M20,32l-2,8M30,36l-1,9M40,43l0,6M80,32l2,8M70,36l1,9M60,43l0,6');
    } else if (id === 'dragon') {
      // 윗턱 · 머리
      P('M14,46C15,34 25,25 38,25C44,25 49,27 53,30L47,17L57,24L62,11L64,26C72,29 77,36 78,45L92,44L82,53C83,65 76,75 64,79C50,84 32,80 22,70C17,64 14,55 14,46Z');
      // 아랫턱
      P('M18,58C28,66 42,69 54,66L62,73L52,78C40,80 26,72 18,58Z');
      // 이빨
      F('M34,62l3,7l3,-6ZM45,64l3,7l3,-6Z');
      // 눈 · 뿔 · 수염
      F('M64,40m-3.2,0a3.4,3 0 1 0 6.8,0a3.4,3 0 1 0 -6.8,0');
      c.lineWidth = 3.2;
      P('M30,28C26,21 27,15 31,10');
      P('M80,46C89,48 94,56 92,66M82,40C90,37 96,40 98,46');
      P('M22,44l-9,-4M22,52l-9,2');
      c.lineWidth = 4.4;
    } else if (id === 'owl') {
      P('M50,17C40,17 32,23 29,32L19,20L21,41C17,49 17,60 21,68C27,80 38,87 50,87C62,87 73,80 79,68C83,60 83,49 79,41L81,20L71,32C68,23 60,17 50,17Z');
      P('M40,50a9,9 0 1 0 0.1,0M60,50a9,9 0 1 0 0.1,0');
      F('M40,50m-3.2,0a3.2,3.2 0 1 0 6.4,0a3.2,3.2 0 1 0 -6.4,0');
      F('M60,50m-3.2,0a3.2,3.2 0 1 0 6.4,0a3.2,3.2 0 1 0 -6.4,0');
      F('M50,55l-4,7l4,5l4,-5Z');
      c.lineWidth = 3.2;
      P('M34,72c4,5 10,8 16,8M66,72c-4,5 -10,8 -16,8');
      c.lineWidth = 4.4;
    } else if (id === 'cat') {
      P('M50,25C42,25 36,29 33,35L25,13L23,38C19,46 19,57 24,67C30,78 39,84 50,84C61,84 70,78 76,67C81,57 81,46 77,38L75,13L67,35C64,29 58,25 50,25Z');
      F('M38,50m-2.6,0a2.6,2.6 0 1 0 5.2,0a2.6,2.6 0 1 0 -5.2,0');
      F('M62,50m-2.6,0a2.6,2.6 0 1 0 5.2,0a2.6,2.6 0 1 0 -5.2,0');
      F('M50,58l-3.4,3.4l3.4,2.6l3.4,-2.6Z');
      c.lineWidth = 3.2;
      P('M50,64v3M50,67c-2.4,3 -6,3 -8,1M50,67c2.4,3 6,3 8,1M32,58l-10,-2M32,63l-10,2M68,58l10,-2M68,63l10,2');
      c.lineWidth = 4.4;
    } else if (id === 'fox') {
      P('M50,19L29,9L32,36C24,46 24,61 33,71L50,87L67,71C76,61 76,46 68,36L71,9Z');
      F('M41,47m-2.8,0a2.8,2.8 0 1 0 5.6,0a2.8,2.8 0 1 0 -5.6,0');
      F('M59,47m-2.8,0a2.8,2.8 0 1 0 5.6,0a2.8,2.8 0 1 0 -5.6,0');
      F('M50,55l-3.6,3.6l3.6,3l3.6,-3Z');
      c.lineWidth = 3.2;
      P('M50,62v4M50,66c-4,4 -10,5 -14,3M50,66c4,4 10,5 14,3');
      c.lineWidth = 4.4;
    } else if (id === 'crown') {
      P('M11,74L16,27L34,44L50,16L66,44L84,27L89,74Z');
      c.lineWidth = 4;
      P('M15,82h70');
      F('M50,10m-4,0a4,4 0 1 0 8,0a4,4 0 1 0 -8,0M15,22m-3.4,0a3.4,3.4 0 1 0 6.8,0a3.4,3.4 0 1 0 -6.8,0M85,22m-3.4,0a3.4,3.4 0 1 0 6.8,0a3.4,3.4 0 1 0 -6.8,0');
    }
    c.restore();
  }

  /* ---------- 이니셜 ---------- */
  function initials(name, mono) {
    const s = (mono || '').trim();
    if (s && s.length <= 3) return s.toUpperCase();
    const n = (name || '').trim();
    if (!n) return '';
    if (isKo(n)) return [...n][0];
    const words = n.split(/\s+/).filter(Boolean);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return n.slice(0, 2).toUpperCase();
  }

  /* ---------- 디자인 ---------- */
  function inkPaint(c, color, vw, vh) {
    if (!color.grad) return color.ink;
    const g = c.createLinearGradient(0, 0, vw, vh);
    g.addColorStop(0, color.light);
    g.addColorStop(0.45, color.ink);
    g.addColorStop(1, color.dark);
    return g;
  }

  function drawDesign(c, id, o, vw, vh, frame) {
    const color = o.color || COLORS[0];
    const paint = inkPaint(c, color, vw, vh);
    const name = (o.name || '').trim();
    const sub = (o.sub || '').trim();
    const mono = initials(name, o.mono);
    const ko = isKo(name || mono);
    const serif = ko ? 'Nanum Myeongjo' : 'Cormorant Garamond';
    const serifW = ko ? 700 : 600;

    if (id === 'sign') {
      // 서명 + 낙관
      const sig = window.Signa.build(name || '싸인', 'flow', '#1e2836', '#8a6a2a');
      const tmp = document.createElement('canvas');
      tmp.width = 1000; tmp.height = 340;
      C.paintOps(tmp.getContext('2d'), sig.ops, sig.vb, 1000, 340);
      c.drawImage(tmp, 70, 120, 1010, 343);
      const sx = 1150, sy = 300, rr = 132;
      c.strokeStyle = paint; c.lineWidth = 15;
      c.beginPath(); c.arc(sx, sy, rr, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 2.4; c.globalAlpha = 0.85;
      c.beginPath(); c.arc(sx, sy, rr - 15, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 1;
      animal(c, o.animal, sx, sy - 42, 86, paint);
      sealChar(c, sx, sy + 62, 62, paint);
      c.strokeStyle = paint; c.lineWidth = 3; c.globalAlpha = 0.5;
      c.beginPath(); c.moveTo(1010, 300); c.lineTo(1030, 300); c.stroke();
      c.globalAlpha = 1;
      return;
    }

    // 손으로 찍은 듯한 미세 기울기
    if (id !== 'minimal') {
      c.save();
      c.translate(vw / 2, vh / 2);
      c.rotate((-1.6 * Math.PI) / 180);
      c.translate(-vw / 2, -vh / 2);
    }

    if (id === 'classic') {
      c.strokeStyle = paint; c.lineWidth = 30;
      c.beginPath(); c.arc(500, 500, 428, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 3; c.globalAlpha = 0.75;
      c.beginPath(); c.arc(500, 500, 386, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 1;
      animal(c, o.animal, 500, 292, 205, paint);
      const s1 = fitSize(c, name, serif, serifW, 178, 590, 6);
      text(c, name, 500, 566, s1, serif, serifW, paint, 'center', 6);
      sealChar(c, 500, 772, 96, paint);
    } else if (id === 'double') {
      c.strokeStyle = paint; c.lineWidth = 12;
      c.beginPath(); c.arc(500, 500, 442, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 3;
      c.beginPath(); c.arc(500, 500, 404, 0, Math.PI * 2); c.stroke();
      animal(c, o.animal, 500, 226, 128, paint);
      const isMonoKo = isKo(mono);
      const mSize = [...mono].length >= 2 ? 168 : 236;
      text(c, mono, 500, 500, mSize, isMonoKo ? 'Nanum Myeongjo' : 'Cinzel', isMonoKo ? 800 : 600, paint, 'center', 2);
      const s2 = fitSize(c, name, serif, serifW, 92, 560, 8);
      if (name && name !== mono) text(c, name, 500, 640, s2, serif, serifW, paint, 'center', 8);
      c.lineWidth = 3; c.globalAlpha = 0.75;
      c.beginPath(); c.moveTo(392, 664); c.lineTo(608, 664); c.stroke();
      c.globalAlpha = 1;
      sealChar(c, 500, 774, 74, paint);
    } else if (id === 'oval') {
      c.strokeStyle = paint; c.lineWidth = 26;
      c.beginPath(); c.ellipse(500, 500, 452, 374, 0, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 2.6; c.globalAlpha = 0.7;
      c.beginPath(); c.ellipse(500, 500, 414, 338, 0, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 1;
      animal(c, o.animal, 500, 288, 150, paint);
      const bo = ko ? 'Nanum Pen Script' : 'Parisienne';
      const s3 = fitSize(c, name, bo, 400, 196, 600, 0);
      text(c, name, 500, 552, s3, bo, 400, paint, 'center', 0);
      sealChar(c, 500, 710, 88, paint);
    } else if (id === 'reverse') {
      // 붉은 바탕에 글씨를 음각
      c.fillStyle = paint;
      c.beginPath(); c.arc(500, 500, 430, 0, Math.PI * 2); c.fill();
      const cw = frame.W, ch = frame.H;
      const tmp = document.createElement('canvas');
      tmp.width = cw; tmp.height = ch;
      const t = tmp.getContext('2d');
      t.setTransform(frame.s, 0, 0, frame.s, frame.ox, frame.oy);
      t.translate(vw / 2, vh / 2); t.rotate((-1.6 * Math.PI) / 180); t.translate(-vw / 2, -vh / 2);
      t.strokeStyle = '#000'; t.fillStyle = '#000'; t.lineWidth = 3;
      t.beginPath(); t.arc(500, 500, 388, 0, Math.PI * 2); t.stroke();
      animal(t, o.animal, 500, 300, 200, '#000');
      const s4 = fitSize(t, name, serif, serifW, 168, 560, 6);
      text(t, name, 500, 566, s4, serif, serifW, '#000', 'center', 6);
      sealChar(t, 500, 772, 92, '#000');
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'destination-out';
      c.drawImage(tmp, 0, 0);
      c.restore();
    } else if (id === 'square') {
      c.strokeStyle = paint; c.lineWidth = 30;
      roundRectPath(c, 148, 128, 704, 704, 26); c.stroke();
      c.lineWidth = 3; c.globalAlpha = 0.7;
      roundRectPath(c, 190, 170, 620, 620, 16); c.stroke();
      c.globalAlpha = 1;
      animal(c, o.animal, 500, 312, 186, paint);
      const s5 = fitSize(c, name, serif, serifW, 152, 560, 5);
      text(c, name, 500, 556, s5, serif, serifW, paint, 'center', 5);
      if (sub) {
        const s6 = fitSize(c, sub.toUpperCase(), 'Montserrat', 500, 34, 540, 10);
        text(c, sub.toUpperCase(), 500, 626, s6, 'Montserrat', 500, paint, 'center', 10);
      }
      c.lineWidth = 2.6; c.globalAlpha = 0.6;
      c.beginPath(); c.moveTo(376, 668); c.lineTo(624, 668); c.stroke();
      c.globalAlpha = 1;
      sealChar(c, 500, 776, 74, paint);
    } else if (id === 'minimal') {
      c.strokeStyle = paint; c.lineWidth = 7;
      roundRectPath(c, 132, 132, 736, 736, 120); c.stroke();
      c.lineWidth = 2; c.globalAlpha = 0.55;
      roundRectPath(c, 186, 186, 628, 628, 86); c.stroke();
      c.globalAlpha = 1;
      animal(c, o.animal, 500, 330, 208, paint);
      const fam = ko ? 'Gowun Batang' : 'Montserrat';
      const wt = ko ? 700 : 500;
      const s7 = fitSize(c, name, fam, wt, ko ? 132 : 106, 600, 12);
      text(c, name, 500, 592, s7, fam, wt, paint, 'center', 12);
      c.globalAlpha = 0.8;
      sealChar(c, 500, 726, 62, paint);
      c.globalAlpha = 1;
    } else if (id === 'hex') {
      c.strokeStyle = paint; c.lineWidth = 24;
      hexPath(c, 500, 500, 446); c.stroke();
      c.lineWidth = 3; c.globalAlpha = 0.7;
      hexPath(c, 500, 500, 404); c.stroke();
      c.globalAlpha = 1;
      animal(c, o.animal, 500, 300, 190, paint);
      const s8 = fitSize(c, name, serif, serifW, 148, 540, 5);
      text(c, name, 500, 566, s8, serif, serifW, paint, 'center', 5);
      sealChar(c, 500, 748, 78, paint);
    }

    if (id !== 'minimal') c.restore();
  }

  function roundRectPath(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }
  function hexPath(c, cx, cy, r) {
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  }

  /* ---------- 렌더 ---------- */
  function render(ctx, W, H, o) {
    const d = DESIGNS.find((x) => x.id === o.design) || DESIGNS[0];
    const vw = d.vb[0], vh = d.vb[1];
    const s = Math.min(W / vw, H / vh);
    const ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;

    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const c = off.getContext('2d');
    c.setTransform(s, 0, 0, s, ox, oy);

    if (o.bleed !== false) {
      c.save();
      try { c.filter = `blur(${Math.max(1, 3 * s)}px)`; } catch (e) {}
      c.globalAlpha = 0.22;
      drawDesign(c, d.id, o, vw, vh, { s, ox, oy, W, H });
      c.restore();
      c.setTransform(s, 0, 0, s, ox, oy);
      c.globalAlpha = 1;
    }
    drawDesign(c, d.id, o, vw, vh, { s, ox, oy, W, H });

    if (o.texture !== false) applyTexture(off.getContext('2d'), W, H, o.textureStrength || 1);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(off, 0, 0);
  }

  return { COLORS, ANIMALS, DESIGNS, initials, render, animal };
})();
