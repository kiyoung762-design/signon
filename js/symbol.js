/* 싸인ON · symbol.js — 8가지 심볼·모노그램·로고 생성 엔진 */
window.Symb = (function () {
  'use strict';
  const C = window.Core;

  const PRESETS = [
    { id: 'navy', name: '네이비×골드', ink: '#101f38', accent: '#bf9740', soft: '#8b9bb4', paper: '#fbf9f3' },
    { id: 'black', name: '블랙×실버', ink: '#14171a', accent: '#96a0a9', soft: '#a9b0b7', paper: '#f7f8f9' },
    { id: 'emerald', name: '에메랄드', ink: '#0b3a2d', accent: '#c5a04b', soft: '#7fa294', paper: '#f5faf7' },
    { id: 'burgundy', name: '버건디', ink: '#4c1420', accent: '#cfa76b', soft: '#a98b8a', paper: '#fbf6f3' },
    { id: 'white', name: '화이트×골드', ink: '#ffffff', accent: '#d8b667', soft: '#8ea3bf', paper: '#0a1526' },
    { id: 'graphite', name: '그래파이트', ink: '#2c3034', accent: '#b08d57', soft: '#9aa0a6', paper: '#f6f5f2' }
  ];

  const ICONS = [
    { id: 'none', name: '없음' },
    { id: 'crown', name: '왕관' },
    { id: 'star', name: '별' },
    { id: 'laurel', name: '월계수' },
    { id: 'bolt', name: '번개' },
    { id: 'geo', name: '기하' }
  ];

  const TEMPLATES = [
    { id: 'ring', name: '원형 엠블럼' },
    { id: 'hex', name: '육각 배지' },
    { id: 'shield', name: '방패 크레스트' },
    { id: 'seal', name: '사각 인장' },
    { id: 'interlock', name: '인터락 모노그램' },
    { id: 'arch', name: '라인 아치' },
    { id: 'diamond', name: '다이아몬드' },
    { id: 'laurel', name: '월계수 엠블럼' }
  ];

  const isKo = (s) => /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/.test(s || '');
  const n = (v) => Math.round(v * 10) / 10;

  /* ---------- 기본 도형 ---------- */
  function poly(points, close) {
    return `M${points.map((p) => `${n(p[0])},${n(p[1])}`).join('L')}${close === false ? '' : 'Z'}`;
  }
  function ngon(cx, cy, r, sides, rot) {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = (Math.PI * 2 * i) / sides + (rot || 0);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return poly(pts);
  }
  function roundRect(x, y, w, h, r) {
    r = Math.min(r, Math.min(w, h) / 2);
    return `M${n(x + r)},${n(y)}h${n(w - 2 * r)}a${n(r)},${n(r)} 0 0 1 ${n(r)},${n(r)}v${n(h - 2 * r)}a${n(r)},${n(r)} 0 0 1 ${n(-r)},${n(r)}h${n(-(w - 2 * r))}a${n(r)},${n(r)} 0 0 1 ${n(-r)},${n(-r)}v${n(-(h - 2 * r))}a${n(r)},${n(r)} 0 0 1 ${n(r)},${n(-r)}Z`;
  }
  function sparkleD(cx, cy, rad, q) {
    q = q == null ? rad * 0.26 : q;
    return `M${n(cx)},${n(cy - rad)}Q${n(cx + q)},${n(cy - q)} ${n(cx + rad)},${n(cy)}Q${n(cx + q)},${n(cy + q)} ${n(cx)},${n(cy + rad)}Q${n(cx - q)},${n(cy + q)} ${n(cx - rad)},${n(cy)}Q${n(cx - q)},${n(cy - q)} ${n(cx)},${n(cy - rad)}Z`;
  }

  /* ---------- 아이콘 ---------- */
  function drawIcon(ops, cx, cy, size, id, fill, stroke) {
    if (!id || id === 'none') return;
    const s = size;
    if (id === 'crown') {
      ops.push(C.pathOp(
        `M${n(cx - s * 0.5)},${n(cy + s * 0.28)}L${n(cx - s * 0.44)},${n(cy - s * 0.22)}L${n(cx - s * 0.16)},${n(cy + s * 0.02)}L${n(cx)},${n(cy - s * 0.38)}L${n(cx + s * 0.16)},${n(cy + s * 0.02)}L${n(cx + s * 0.44)},${n(cy - s * 0.22)}L${n(cx + s * 0.5)},${n(cy + s * 0.28)}Z`,
        { fill }
      ));
      ops.push(C.pathOp(`M${n(cx - s * 0.5)},${n(cy + s * 0.38)}h${n(s)}`, { stroke: fill, lw: s * 0.09 }));
      ops.push(C.circleOp(cx - s * 0.46, cy - s * 0.32, s * 0.055, { fill }));
      ops.push(C.circleOp(cx, cy - s * 0.5, s * 0.055, { fill }));
      ops.push(C.circleOp(cx + s * 0.46, cy - s * 0.32, s * 0.055, { fill }));
    } else if (id === 'star') {
      ops.push(C.pathOp(sparkleD(cx, cy, s * 0.5), { fill }));
      ops.push(C.pathOp(sparkleD(cx + s * 0.48, cy - s * 0.36, s * 0.15), { fill, alpha: 0.85 }));
    } else if (id === 'laurel') {
      drawBranch(ops, cx - s * 0.44, cy + s * 0.34, -1, s, stroke, false);
      drawBranch(ops, cx + s * 0.44, cy + s * 0.34, 1, s, stroke, false);
    } else if (id === 'bolt') {
      ops.push(C.pathOp(
        `M${n(cx + s * 0.12)},${n(cy - s * 0.52)}L${n(cx - s * 0.3)},${n(cy + s * 0.06)}L${n(cx - s * 0.02)},${n(cy + s * 0.06)}L${n(cx - s * 0.12)},${n(cy + s * 0.52)}L${n(cx + s * 0.32)},${n(cy - s * 0.1)}L${n(cx + s * 0.04)},${n(cy - s * 0.1)}Z`,
        { fill }
      ));
    } else if (id === 'geo') {
      for (let i = -1; i <= 1; i++) {
        ops.push(C.pathOp(`M${n(cx - s * 0.44 + i * s * 0.2)},${n(cy + s * 0.4)}L${n(cx + s * 0.16 + i * s * 0.2)},${n(cy - s * 0.4)}`, { stroke, lw: s * 0.07 }));
      }
    }
  }

  /* 월계수 가지 */
  function bezPt(p, t) {
    const mt = 1 - t;
    return [
      mt * mt * mt * p[0][0] + 3 * mt * mt * t * p[1][0] + 3 * mt * t * t * p[2][0] + t * t * t * p[3][0],
      mt * mt * mt * p[0][1] + 3 * mt * mt * t * p[1][1] + 3 * mt * t * t * p[2][1] + t * t * t * p[3][1]
    ];
  }
  function drawBranch(ops, x, y, dir, size, stroke, small) {
    const h = size * (small ? 0.62 : 1);
    const p = [
      [x, y],
      [x + dir * size * 0.46, y - h * 0.34],
      [x + dir * size * 0.52, y - h * 0.74],
      [x + dir * size * 0.26, y - h * 1.02]
    ];
    ops.push(C.pathOp(
      `M${n(p[0][0])},${n(p[0][1])}C${n(p[1][0])},${n(p[1][1])} ${n(p[2][0])},${n(p[2][1])} ${n(p[3][0])},${n(p[3][1])}`,
      { stroke, lw: size * 0.03 }
    ));
    for (let i = 0; i < 4; i++) {
      const t = 0.22 + i * 0.23;
      const pt = bezPt(p, t);
      const angle = dir * (34 + i * 9);
      ops.push(C.ellipseOp(pt[0] + dir * size * 0.035, pt[1], size * 0.135, size * 0.058, angle, { fill: stroke }));
    }
  }

  /* ---------- 레이아웃 ---------- */
  function fit(str, family, weight, size, spacing, maxW, italic) {
    let w = C.measureRun(str, { size, family, weight, spacing, italic });
    if (w > maxW && w > 0) {
      const k = maxW / w;
      size *= k; spacing *= k;
    }
    return { size, spacing };
  }

  function build(o) {
    o = o || {};
    const preset = PRESETS.find((p) => p.id === o.preset) || PRESETS[0];
    const shape = o.shape === 'wide' ? 'wide' : 'square';
    const vb = shape === 'wide' ? [1600, 1000] : [1000, 1000];
    const ink = preset.ink, accent = preset.accent, soft = preset.soft;
    const name = (o.name || '').trim();
    const sub = (o.sub || '').trim();
    let mono = (o.mono || '').trim();
    if (!mono && name) mono = [...name][0] || '';
    if (!mono && !name && !sub) return { ops: [], vb, preset };

    const template = o.template || 'ring';
    const icon = o.icon || 'none';
    const scale = (o.scale == null ? 100 : o.scale) / 100;
    const lean = o.lean || 0;
    const track = o.track == null ? 6 : o.track;
    const hasWord = !!(name || sub);

    let box, nameX, nameY, subX, subY, align, ruleY;
    if (shape === 'square') {
      box = hasWord ? { cx: 500, cy: 336, r: 244 } : { cx: 500, cy: 500, r: 352 };
      nameX = 500; nameY = 752; subX = 500; subY = 826; align = 'c';
      ruleY = 676;
    } else {
      box = hasWord ? { cx: 400, cy: 500, r: 250 } : { cx: 800, cy: 500, r: 340 };
      nameX = 800; nameY = 528; subX = 804; subY = 606; align = 'l';
      ruleY = 0;
    }

    const ops = [];
    const T = TEMPLATE_FNS[template] || TEMPLATE_FNS.ring;
    T(ops, box, { ink, accent, soft, mono, scale, lean, icon });

    /* 상호 · 서브문구 */
    if (hasWord) {
      const koName = isKo(name);
      const nameFam = koName ? 'Gowun Batang' : 'Cormorant Garamond';
      const nameW = koName ? 700 : 600;
      const maxNameW = shape === 'square' ? 800 : 700;
      if (name) {
        let sz = shape === 'square' ? 92 : 98;
        const fitR = fit(name, nameFam, nameW, sz, track * 2.2, maxNameW, false);
        sz = fitR.size;
        if (shape === 'square' && sub) { /* 자리 확보 */ }
        ops.push(C.textOp(name, {
          x: nameX, y: nameY, size: sz, family: nameFam, weight: nameW,
          spacing: fitR.spacing, fill: ink, anchor: align, lean: 0
        }));
      }
      if (sub) {
        const s = sub.toUpperCase();
        const maxSubW = shape === 'square' ? 720 : 700;
        let subSize = shape === 'square' ? 31 : 32;
        const fitS = fit(s, 'Montserrat', 500, subSize, track * 2.6, maxSubW, false);
        ops.push(C.textOp(s, {
          x: subX, y: subY, size: fitS.size, family: 'Montserrat', weight: 500,
          spacing: fitS.spacing, fill: accent, anchor: align, lean: 0
        }));
      }
      if (shape === 'square') {
        const half = 96;
        ops.push(C.pathOp(`M${500 - half},${ruleY}h${half * 2 - 18}`, { stroke: accent, lw: 1.6, alpha: 0.9 }));
        ops.push(C.pathOp(`M${500 + half - 10},${ruleY}h10`, { stroke: accent, lw: 1.6, alpha: 0.9 }));
        ops.push(C.pathOp(sparkleD(500 + half - 4, ruleY, 5.5), { fill: accent }));
      } else {
        ops.push(C.pathOp(`M722,${330}V${690}`, { stroke: soft, lw: 1.4, alpha: 0.5 }));
      }
    }
    return { ops, vb, preset, template };
  }

  /* ---------- 8가지 템플릿 ---------- */
  function monoDraw(ops, box, o, opt) {
    const { cx, cy } = box;
    const str = opt && opt.str != null ? opt.str : o.mono;
    const chars = [...str];
    const sizeBase = chars.length >= 3 ? box.r * 0.62 : chars.length === 2 ? box.r * 0.8 : box.r * 0.98;
    const size = sizeBase * o.scale * (opt && opt.factor ? opt.factor : 1);
    const ko = isKo(str);
    const dy = opt && opt.dy ? opt.dy : 0;
    const fill = (opt && opt.fill) || o.ink;
    ops.push(C.textOp(str, {
      x: cx + (opt && opt.dx ? opt.dx : 0),
      y: cy + dy + size * (ko ? 0.34 : 0.35),
      size, family: ko ? 'Gowun Batang' : 'Cinzel', weight: ko ? 700 : 600,
      spacing: size * (chars.length > 1 ? 0.02 : 0), fill, anchor: 'c',
      lean: coerceLean(o.lean, ko)
    }));
  }
  function coerceLean(v, ko) { return ko ? Math.max(-8, Math.min(8, v)) : v; }

  const TEMPLATE_FNS = {
    ring(ops, box, o) {
      const { cx, cy, r } = box;
      ops.push(C.circleOp(cx, cy, r, { stroke: o.ink, lw: r * 0.032 }));
      ops.push(C.circleOp(cx, cy, r * 0.875, { stroke: o.accent, lw: r * 0.011 }));
      if (o.icon !== 'none') {
        drawIcon(ops, cx, cy - r * 0.44, r * 0.42, o.icon, o.accent, o.accent);
        monoDraw(ops, box, o, { dy: r * 0.16 });
      } else {
        monoDraw(ops, box, o);
      }
      ops.push(C.pathOp(sparkleD(cx, cy - r * 0.86, r * 0.03), { fill: o.accent }));
      ops.push(C.pathOp(sparkleD(cx, cy + r * 0.86, r * 0.03), { fill: o.accent }));
    },
    hex(ops, box, o) {
      const { cx, cy, r } = box;
      ops.push(C.pathOp(ngon(cx, cy, r, 6, -Math.PI / 2), { stroke: o.ink, lw: r * 0.03 }));
      ops.push(C.pathOp(ngon(cx, cy, r * 0.895, 6, -Math.PI / 2), { stroke: o.accent, lw: r * 0.01, alpha: 0.9 }));
      if (o.icon !== 'none') {
        drawIcon(ops, cx, cy - r * 0.42, r * 0.4, o.icon, o.accent, o.accent);
        monoDraw(ops, box, o, { dy: r * 0.15 });
      } else {
        monoDraw(ops, box, o);
      }
    },
    shield(ops, box, o) {
      const { cx, cy, r } = box;
      const d = `M${n(cx - r * 0.84)},${n(cy - r * 0.94)}L${n(cx + r * 0.84)},${n(cy - r * 0.94)}L${n(cx + r * 0.84)},${n(cy + r * 0.06)}C${n(cx + r * 0.84)},${n(cy + r * 0.58)} ${n(cx + r * 0.44)},${n(cy + r * 0.86)} ${n(cx)},${n(cy + r * 1.02)}C${n(cx - r * 0.44)},${n(cy + r * 0.86)} ${n(cx - r * 0.84)},${n(cy + r * 0.58)} ${n(cx - r * 0.84)},${n(cy + r * 0.06)}Z`;
      ops.push(C.pathOp(d, { stroke: o.ink, lw: r * 0.03 }));
      const d2 = `M${n(cx - r * 0.72)},${n(cy - r * 0.8)}L${n(cx + r * 0.72)},${n(cy - r * 0.8)}L${n(cx + r * 0.72)},${n(cy + r * 0.04)}C${n(cx + r * 0.72)},${n(cy + r * 0.46)} ${n(cx + r * 0.36)},${n(cy + r * 0.72)} ${n(cx)},${n(cy + r * 0.87)}C${n(cx - r * 0.36)},${n(cy + r * 0.72)} ${n(cx - r * 0.72)},${n(cy + r * 0.46)} ${n(cx - r * 0.72)},${n(cy + r * 0.04)}Z`;
      ops.push(C.pathOp(d2, { stroke: o.accent, lw: r * 0.009, alpha: 0.9 }));
      ops.push(C.pathOp(`M${n(cx - r * 0.84)},${n(cy - r * 0.42)}h${n(r * 1.68)}`, { stroke: o.accent, lw: r * 0.012, alpha: 0.75 }));
      if (o.icon !== 'none') {
        drawIcon(ops, cx, cy - r * 0.62, r * 0.36, o.icon, o.accent, o.accent);
        monoDraw(ops, box, o, { dy: r * 0.26 });
      } else {
        monoDraw(ops, box, o, { dy: r * 0.08 });
      }
    },
    seal(ops, box, o) {
      const { cx, cy, r } = box;
      const side = r * 1.72;
      const x = cx - side / 2, y = cy - side / 2;
      ops.push(C.pathOp(roundRect(x, y, side, side, side * 0.11), { stroke: o.ink, lw: r * 0.085 }));
      ops.push(C.pathOp(roundRect(x + side * 0.075, y + side * 0.075, side * 0.85, side * 0.85, side * 0.07), { stroke: o.accent, lw: r * 0.012, alpha: 0.95 }));
      monoDraw(ops, box, o, { factor: 0.92, dy: o.icon !== 'none' ? side * 0.06 : 0 });
      if (o.icon !== 'none') drawIcon(ops, cx, y + side * 0.2, r * 0.3, o.icon, o.accent, o.accent);
    },
    interlock(ops, box, o) {
      const { cx, cy, r } = box;
      const chars = [...o.mono];
      if (chars.length >= 2) {
        const s = r * 0.92 * o.scale;
        const ko = isKo(chars[0]);
        const fam = ko ? 'Gowun Batang' : 'Cinzel';
        const wt = ko ? 700 : 600;
        ops.push(C.textOp(chars[0], { x: cx - s * 0.28, y: cy + s * 0.34, size: s, family: fam, weight: wt, fill: o.ink, anchor: 'c', lean: o.lean }));
        ops.push(C.textOp(chars[1], { x: cx + s * 0.28, y: cy + s * 0.34, size: s, family: fam, weight: wt, fill: o.accent, anchor: 'c', lean: o.lean, alpha: 0.92 }));
      } else {
        const s = r * 1.02 * o.scale;
        const ko = isKo(o.mono);
        ops.push(C.circleOp(cx, cy + s * 0.06, s * 0.52, { stroke: o.accent, lw: r * 0.012, alpha: 0.8 }));
        ops.push(C.textOp(o.mono, { x: cx, y: cy + s * 0.4, size: s, family: ko ? 'Gowun Batang' : 'Cinzel', weight: ko ? 700 : 600, fill: o.ink, anchor: 'c', lean: o.lean }));
      }
      if (o.icon !== 'none') drawIcon(ops, cx, cy - r * 0.72, r * 0.34, o.icon, o.accent, o.accent);
    },
    arch(ops, box, o) {
      const { cx, cy, r } = box;
      const w = r * 0.82, top = cy - r * 0.1;
      ops.push(C.pathOp(`M${n(cx - w)},${n(cy + r * 0.52)}V${n(top)}A${n(w)},${n(w)} 0 0 1 ${n(cx + w)},${n(top)}V${n(cy + r * 0.52)}`, { stroke: o.ink, lw: r * 0.024 }));
      ops.push(C.pathOp(`M${n(cx - w)},${n(cy + r * 0.64)}h${n(w * 2)}`, { stroke: o.accent, lw: r * 0.012, alpha: 0.85 }));
      if (o.icon !== 'none') {
        drawIcon(ops, cx, cy - r * 0.36, r * 0.34, o.icon, o.accent, o.accent);
        monoDraw(ops, box, o, { dy: r * 0.22, factor: 0.9 });
      } else {
        monoDraw(ops, box, o, { dy: r * 0.1, factor: 0.9 });
      }
    },
    diamond(ops, box, o) {
      const { cx, cy, r } = box;
      ops.push(C.pathOp(poly([[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]]), { stroke: o.ink, lw: r * 0.028 }));
      ops.push(C.pathOp(poly([[cx, cy - r * 0.84], [cx + r * 0.84, cy], [cx, cy + r * 0.84], [cx - r * 0.84, cy]]), { stroke: o.accent, lw: r * 0.01, alpha: 0.9 }));
      if (o.icon !== 'none') {
        drawIcon(ops, cx, cy - r * 0.36, r * 0.32, o.icon, o.accent, o.accent);
        monoDraw(ops, box, o, { dy: r * 0.2, factor: 0.82 });
      } else {
        monoDraw(ops, box, o, { factor: 0.82 });
      }
    },
    laurel(ops, box, o) {
      const { cx, cy, r } = box;
      drawBranch(ops, cx - r * 0.66, cy + r * 0.78, -1, r * 0.74, o.ink);
      drawBranch(ops, cx + r * 0.66, cy + r * 0.78, 1, r * 0.74, o.ink);
      if (o.icon !== 'none') {
        drawIcon(ops, cx, cy - r * 0.46, r * 0.38, o.icon, o.accent, o.accent);
        monoDraw(ops, box, o, { dy: r * 0.16, factor: 0.8 });
      } else {
        monoDraw(ops, box, o, { factor: 0.84 });
      }
      ops.push(C.pathOp(sparkleD(cx, cy - r * 0.98, r * 0.035), { fill: o.accent }));
    }
  };

  return { PRESETS, ICONS, TEMPLATES, build };
})();
