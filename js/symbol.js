/* 이니셜랩 · symbol.js (v2) — 쌈빡한 심볼·로고
   가는 선 테두리 대신 면 채움(solid)·두 톤(duotone)·네거티브 컷·리본·중첩 타이포로
   브랜드 마크처럼 보이게 만든다. */
window.Symb = (function () {
  'use strict';
  const C = window.Core;

  const PRESETS = [
    { id: 'navy', name: '네이비×골드', ink: '#101f38', accent: '#bf9740', soft: '#8b9bb4', paper: '#fbf9f3' },
    { id: 'black', name: '블랙×실버', ink: '#14171a', accent: '#9aa4ad', soft: '#a9b0b7', paper: '#f7f8f9' },
    { id: 'emerald', name: '에메랄드', ink: '#0b3a2d', accent: '#c5a04b', soft: '#7fa294', paper: '#f5faf7' },
    { id: 'burgundy', name: '버건디', ink: '#4c1420', accent: '#cfa76b', soft: '#a98b8a', paper: '#fbf6f3' },
    { id: 'cobalt', name: '코발트×크림', ink: '#12316b', accent: '#e0b352', soft: '#8ea3bf', paper: '#fcf8ee' },
    { id: 'graphite', name: '그래파이트', ink: '#2c3034', accent: '#b08d57', soft: '#9aa0a6', paper: '#f6f5f2' }
  ];

  const ICONS = [
    { id: 'none', name: '없음' },
    { id: 'star', name: '별' },
    { id: 'bolt', name: '번개' },
    { id: 'crown', name: '왕관' },
    { id: 'leaf', name: '잎' }
  ];

  const TEMPLATES = [
    { id: 'badge', name: '솔리드 배지' },
    { id: 'duo', name: '두 톤 문' },
    { id: 'cut', name: '컷아웃 모노' },
    { id: 'ribbon', name: '리본 사시' },
    { id: 'overlap', name: '중첩 타이포' },
    { id: 'shield', name: '실드 크레스트' },
    { id: 'burst', name: '선버스트' },
    { id: 'tilt', name: '기울인 사각' }
  ];

  const isKo = (s) => /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/.test(s || '');
  const n = (v) => Math.round(v * 10) / 10;

  function poly(points, close) {
    return `M${points.map((p) => `${n(p[0])},${n(p[1])}`).join('L')}${close === false ? '' : 'Z'}`;
  }
  function roundRect(x, y, w, h, r) {
    r = Math.min(r, Math.min(w, h) / 2);
    return `M${n(x + r)},${n(y)}h${n(w - 2 * r)}a${n(r)},${n(r)} 0 0 1 ${n(r)},${n(r)}v${n(h - 2 * r)}a${n(r)},${n(r)} 0 0 1 ${n(-r)},${n(r)}h${n(-(w - 2 * r))}a${n(r)},${n(r)} 0 0 1 ${n(-r)},${n(-r)}v${n(-(h - 2 * r))}a${n(r)},${n(r)} 0 0 1 ${n(r)},${n(-r)}Z`;
  }
  function sparkleD(cx, cy, rad, q) {
    q = q == null ? rad * 0.26 : q;
    return `M${n(cx)},${n(cy - rad)}Q${n(cx + q)},${n(cy - q)} ${n(cx + rad)},${n(cy)}Q${n(cx + q)},${n(cy + q)} ${n(cx)},${n(cy + rad)}Q${n(cx - q)},${n(cy + q)} ${n(cx - rad)},${n(cy)}Q${n(cx - q)},${n(cy - q)} ${n(cx)},${n(cy - rad)}Z`;
  }

  function drawIcon(ops, cx, cy, size, id, fill) {
    if (!id || id === 'none') return;
    const s = size;
    if (id === 'star') {
      ops.push(C.pathOp(sparkleD(cx, cy, s * 0.5), { fill }));
    } else if (id === 'bolt') {
      ops.push(C.pathOp(
        `M${n(cx + s * 0.12)},${n(cy - s * 0.52)}L${n(cx - s * 0.3)},${n(cy + s * 0.06)}L${n(cx - s * 0.02)},${n(cy + s * 0.06)}L${n(cx - s * 0.12)},${n(cy + s * 0.52)}L${n(cx + s * 0.32)},${n(cy - s * 0.1)}L${n(cx + s * 0.04)},${n(cy - s * 0.1)}Z`,
        { fill }
      ));
    } else if (id === 'crown') {
      ops.push(C.pathOp(
        `M${n(cx - s * 0.5)},${n(cy + s * 0.26)}L${n(cx - s * 0.44)},${n(cy - s * 0.22)}L${n(cx - s * 0.16)},${n(cy + s * 0.02)}L${n(cx)},${n(cy - s * 0.4)}L${n(cx + s * 0.16)},${n(cy + s * 0.02)}L${n(cx + s * 0.44)},${n(cy - s * 0.22)}L${n(cx + s * 0.5)},${n(cy + s * 0.26)}Z`,
        { fill }
      ));
    } else if (id === 'leaf') {
      ops.push(C.pathOp(
        `M${n(cx)},${n(cy - s * 0.5)}C${n(cx + s * 0.46)},${n(cy - s * 0.24)} ${n(cx + s * 0.42)},${n(cy + s * 0.24)} ${n(cx)},${n(cy + s * 0.5)}C${n(cx - s * 0.42)},${n(cy + s * 0.24)} ${n(cx - s * 0.46)},${n(cy - s * 0.24)} ${n(cx)},${n(cy - s * 0.5)}Z`,
        { fill }
      ));
    }
  }

  function fit(str, family, weight, size, spacing, maxW, italic) {
    let w = C.measureRun(str, { size, family, weight, spacing, italic });
    if (w > maxW && w > 0) {
      const k = maxW / w;
      size *= k; spacing *= k;
    }
    return { size, spacing };
  }

  /* ---------- 마크 ---------- */
  function monoDraw(ops, box, o, opt) {
    opt = opt || {};
    const { cx, cy } = box;
    const str = opt.str != null ? opt.str : o.mono;
    const chars = [...str];
    if (!chars.length) return;
    const ko = isKo(str);
    const base = chars.length >= 3 ? box.r * 0.6 : chars.length === 2 ? box.r * 0.78 : box.r * 0.98;
    const size = base * o.scale * (opt.factor || 1);
    const fill = opt.fill || o.paper;
    const mw = C.measureRun(str, { size, family: ko ? 'Gowun Batang' : 'Cinzel', weight: ko ? 800 : 700, spacing: 0 });
    const spacing = chars.length > 1 ? Math.min(size * 0.06, (box.r * 1.7 - mw) / Math.max(1, chars.length - 1)) : 0;
    ops.push(C.textOp(str, {
      x: cx + (opt.dx || 0),
      y: cy + (opt.dy || 0) + size * (ko ? 0.34 : 0.35),
      size, family: ko ? 'Gowun Batang' : 'Cinzel', weight: ko ? 800 : 700,
      spacing: spacing, fill, anchor: 'c', lean: o.lean || 0, alpha: opt.alpha == null ? 1 : opt.alpha
    }));
  }

  const T = {
    /* 1. 면 채움 배지 */
    badge(ops, box, o) {
      const { cx, cy, r } = box;
      const s = r * 0.96;
      ops.push(C.pathOp(roundRect(cx - s, cy - s, s * 2, s * 2, s * 0.46), { fill: o.ink }));
      ops.push(C.pathOp(roundRect(cx - s * 0.86, cy - s * 0.86, s * 1.72, s * 1.72, s * 0.38), { stroke: o.accent, lw: r * 0.014, alpha: 0.9 }));
      monoDraw(ops, box, o, { dy: -r * 0.04, factor: 1.02 });
      ops.push(C.pathOp(`M${n(cx - r * 0.2)},${n(cy + r * 0.5)}h${n(r * 0.4)}`, { stroke: o.accent, lw: r * 0.035 }));
    },
    /* 2. 두 톤 문 */
    duo(ops, box, o) {
      const { cx, cy, r } = box;
      ops.push(C.circleOp(cx, cy + r * 0.1, r, { fill: o.accent }));
      ops.push(C.circleOp(cx, cy - r * 0.06, r * 0.9, { fill: o.ink }));
      ops.push(C.circleOp(cx, cy - r * 0.06, r * 0.9, { stroke: o.paper, lw: r * 0.012, alpha: 0.35 }));
      monoDraw(ops, box, o, { dy: -r * 0.16, factor: 1.02 });
    },
    /* 3. 컷아웃 모노 */
    cut(ops, box, o) {
      const { cx, cy, r } = box;
      ops.push(C.circleOp(cx, cy, r * 0.98, { fill: o.ink }));
      ops.push(C.circleOp(cx, cy, r * 0.98, { stroke: o.ink, lw: r * 0.05 }));
      monoDraw(ops, box, o, { dy: -r * 0.06, factor: 1.18 });
      ops.push(C.pathOp(`M${n(cx - r * 0.42)},${n(cy + r * 0.52)}h${n(r * 0.84)}`, { stroke: o.accent, lw: r * 0.05 }));
      ops.push(C.pathOp(sparkleD(cx, cy - r * 0.66, r * 0.05), { fill: o.accent }));
    },
    /* 4. 리본 사시 */
    ribbon(ops, box, o) {
      const { cx, cy, r } = box;
      ops.push(C.circleOp(cx, cy, r * 0.9, { fill: o.ink }));
      ops.push(C.circleOp(cx, cy, r * 0.9, { stroke: o.accent, lw: r * 0.016, alpha: 0.7 }));
      const hh = r * 0.26;
      const band = [[cx - r * 1.16, cy + r * 0.1 - hh], [cx + r * 1.16, cy - r * 0.3 - hh],
        [cx + r * 1.16, cy - r * 0.3 + hh], [cx - r * 1.16, cy + r * 0.1 + hh]];
      ops.push(C.pathOp(poly(band), { fill: o.accent }));
      ops.push(C.pathOp(poly([[cx - r * 1.16, cy + r * 0.1 - hh], [cx - r * 1.16, cy + r * 0.1 + hh], [cx - r * 1.24, cy + r * 0.1]]), { fill: o.accent, alpha: 0.85 }));
      monoDraw(ops, box, o, { dy: -r * 0.1, factor: 0.68, fill: o.ink });
    },
    /* 5. 중첩 타이포 */
    overlap(ops, box, o) {
      const { cx, cy, r } = box;
      const chars = [...o.mono];
      const a = chars[0] || '';
      const b = chars[1] || '';
      const s = r * 1.34 * o.scale;
      const ko = isKo(o.mono);
      const fam = ko ? 'Gowun Batang' : 'Cinzel';
      ops.push(C.textOp(a, { x: cx - s * 0.26, y: cy + s * 0.32, size: s, family: fam, weight: ko ? 800 : 700, fill: o.ink, anchor: 'c', lean: o.lean }));
      if (b) ops.push(C.textOp(b, { x: cx + s * 0.3, y: cy + s * 0.32, size: s, family: fam, weight: ko ? 800 : 700, fill: o.accent, anchor: 'c', lean: o.lean, alpha: 0.92 }));
      ops.push(C.pathOp(`M${n(cx - r * 0.62)},${n(cy + r * 0.72)}h${n(r * 1.24)}`, { stroke: o.ink, lw: r * 0.03, alpha: 0.9 }));
    },
    /* 6. 실드 크레스트 */
    shield(ops, box, o) {
      const { cx, cy, r } = box;
      const d = `M${n(cx - r * 0.88)},${n(cy - r * 0.94)}L${n(cx + r * 0.88)},${n(cy - r * 0.94)}L${n(cx + r * 0.88)},${n(cy + r * 0.04)}C${n(cx + r * 0.88)},${n(cy + r * 0.56)} ${n(cx + r * 0.46)},${n(cy + r * 0.84)} ${n(cx)},${n(cy + r * 1.0)}C${n(cx - r * 0.46)},${n(cy + r * 0.84)} ${n(cx - r * 0.88)},${n(cy + r * 0.56)} ${n(cx - r * 0.88)},${n(cy + r * 0.04)}Z`;
      ops.push(C.pathOp(d, { fill: o.ink }));
      ops.push(C.pathOp(`M${n(cx - r * 0.74)},${n(cy - r * 0.78)}L${n(cx + r * 0.74)},${n(cy - r * 0.78)}`, { stroke: o.accent, lw: r * 0.02 }));
      monoDraw(ops, box, o, { dy: -r * 0.14, factor: 1.0 });
      ops.push(C.pathOp(`M${n(cx - r * 0.2)},${n(cy + r * 0.44)}L${n(cx)},${n(cy + r * 0.62)}L${n(cx + r * 0.2)},${n(cy + r * 0.44)}`, { stroke: o.accent, lw: r * 0.035 }));
    },
    /* 7. 선버스트 */
    burst(ops, box, o) {
      const { cx, cy, r } = box;
      for (let i = 0; i < 28; i++) {
        const a = (Math.PI * 2 * i) / 28;
        const r0 = r * 0.74, r1 = r * 0.99;
        ops.push(C.pathOp(
          `M${n(cx + Math.cos(a) * r0)},${n(cy + Math.sin(a) * r0)}L${n(cx + Math.cos(a) * r1)},${n(cy + Math.sin(a) * r1)}`,
          { stroke: i % 2 ? o.accent : o.ink, lw: r * 0.032, alpha: i % 2 ? 0.95 : 0.9 }
        ));
      }
      ops.push(C.circleOp(cx, cy, r * 0.66, { fill: o.ink }));
      ops.push(C.circleOp(cx, cy, r * 0.66, { stroke: o.accent, lw: r * 0.02 }));
      monoDraw(ops, box, { ...o, scale: o.scale }, { dy: -r * 0.02, factor: 0.92 });
    },
    /* 8. 기울인 사각 모노그램 */
    tilt(ops, box, o) {
      const { cx, cy, r } = box;
      const s = r * 1.5;
      ops.push(C.pathOp(roundRect(cx - s / 2, cy - s / 2, s, s, r * 0.2), { fill: o.ink, rot: [cx, cy, -12] }));
      ops.push(C.pathOp(roundRect(cx - s / 2 + r * 0.12, cy - s / 2 + r * 0.12, s - r * 0.24, s - r * 0.24, r * 0.14), { stroke: o.accent, lw: r * 0.016, alpha: 0.85, rot: [cx, cy, -12] }));
      ops.push(C.textOp(o.mono, {
        x: cx, y: cy + r * 0.24, size: r * 0.68 * o.scale,
        family: isKo(o.mono) ? 'Gowun Batang' : 'Cinzel', weight: isKo(o.mono) ? 800 : 700,
        fill: o.paper, anchor: 'c', lean: -12
      }));
      ops.push(C.pathOp(sparkleD(cx + r * 0.92, cy - r * 0.84, r * 0.06), { fill: o.accent }));
    }
  };

  function build(o) {
    o = o || {};
    const preset = PRESETS.find((p) => p.id === o.preset) || PRESETS[0];
    const shape = o.shape === 'wide' ? 'wide' : 'square';
    const vb = shape === 'wide' ? [1600, 1000] : [1000, 1000];
    const ink = preset.ink, accent = preset.accent, soft = preset.soft, paper = preset.paper;
    const name = (o.name || '').trim();
    const sub = (o.sub || '').trim();
    let mono = (o.mono || '').trim();
    if (!mono && name) mono = [...name].slice(0, 2).join('') || '';
    if (!mono && !name && !sub) return { ops: [], vb, preset, template: o.template };

    const template = o.template || 'badge';
    const icon = o.icon || 'none';
    const scale = (o.scale == null ? 100 : o.scale) / 100;
    const lean = o.lean || 0;
    const track = o.track == null ? 6 : o.track;
    const hasWord = !!(name || sub);

    let box, nameX, nameY, subX, subY, align;
    if (shape === 'square') {
      box = hasWord ? { cx: 500, cy: 348, r: 258 } : { cx: 500, cy: 500, r: 348 };
      nameX = 500; nameY = 786; subX = 500; subY = 852; align = 'c';
    } else {
      box = hasWord ? { cx: 372, cy: 500, r: 236 } : { cx: 800, cy: 500, r: 330 };
      nameX = 760; nameY = 500; subX = 762; subY = 578; align = 'l';
    }

    const ops = [];
    const fn = T[template] || T.badge;
    const ctx = { ink, accent, soft, paper, mono, name, sub, scale, lean, icon };
    fn(ops, box, ctx);

    if (icon !== 'none' && template !== 'overlap') {
      drawIcon(ops, box.cx, box.cy - box.r * 0.78, box.r * 0.26, icon, accent);
    }

    if (hasWord) {
      const koName = isKo(name);
      const nameFam = koName ? 'Gowun Batang' : 'Cormorant Garamond';
      const nameW = koName ? 700 : 600;
      const maxNameW = shape === 'square' ? 820 : 660;
      if (name) {
        const fitR = fit(name, nameFam, nameW, shape === 'square' ? 96 : 104, track * 1.2, maxNameW, false);
        ops.push(C.textOp(name, {
          x: nameX, y: nameY, size: fitR.size, family: nameFam, weight: nameW,
          spacing: fitR.spacing, fill: ink, anchor: align
        }));
      }
      if (sub) {
        const s = sub.toUpperCase();
        const fitS = fit(s, 'Montserrat', 600, shape === 'square' ? 30 : 31, Math.max(4, track * 2.2), shape === 'square' ? 720 : 660, false);
        ops.push(C.textOp(s, {
          x: subX, y: subY, size: fitS.size, family: 'Montserrat', weight: 600,
          spacing: fitS.spacing, fill: accent, anchor: align
        }));
      }
      if (shape === 'square') {
        ops.push(C.pathOp(`M${n(500 - 26)},${n(826)}h${n(52)}`, { stroke: accent, lw: 2.4 }));
      }
    }
    return { ops, vb, preset, template };
  }

  return { PRESETS, ICONS, TEMPLATES, build };
})();
