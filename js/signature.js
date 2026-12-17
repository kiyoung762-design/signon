/* 이니셜랩 · signature.js — 볼펜으로 쓸 수 있는 8가지 싸인 (한글 4 · 영문 4) */
window.Signa = (function () {
  'use strict';
  const C = window.Core;

  const STYLES = [
    {
      id: 'clean', name: '정갈 볼펜', tag: '또박또박 결재용', pref: 'ko',
      ko: { family: 'Nanum Myeongjo', weight: 700, size: 120, spacing: 6 },
      en: { family: 'Cormorant Garamond', weight: 600, size: 112, spacing: 12 },
      lean: 0
    },
    {
      id: 'flow', name: '흐름 볼펜', tag: '자연스러운 필기', pref: 'ko',
      ko: { family: 'Nanum Pen Script', weight: 400, size: 150, spacing: 4 },
      en: { family: 'Caveat', weight: 500, size: 152, spacing: 2 },
      lean: 6
    },
    {
      id: 'quick', name: '빠른 사인', tag: '한 획에 긋기', pref: 'ko',
      ko: { family: 'Single Day', weight: 400, size: 128, spacing: 5 },
      en: { family: 'Allura', weight: 400, size: 152, spacing: 2 },
      lean: 12
    },
    {
      id: 'one', name: '한 글자 사인', tag: '이름 한 글자', pref: 'ko',
      ko: { family: 'Nanum Myeongjo', weight: 700, size: 116, spacing: 10 },
      en: { family: 'Playfair Display', weight: 600, size: 112, spacing: 8 },
      lean: 0
    },
    {
      id: 'script', name: '시그니처 스크립트', tag: '클래식 사인', pref: 'en',
      en: { family: 'Great Vibes', weight: 400, size: 152, spacing: 2 },
      ko: { family: 'Nanum Pen Script', weight: 400, size: 152, spacing: 2 },
      lean: 6
    },
    {
      id: 'casual', name: '캐주얼 펜', tag: '손글씨 느낌', pref: 'en',
      en: { family: 'Caveat', weight: 600, size: 148, spacing: 2 },
      ko: { family: 'Gaegu', weight: 400, size: 138, spacing: 2 },
      lean: 4
    },
    {
      id: 'serif', name: '클래식 세리프', tag: '보드룸 서명', pref: 'en',
      en: { family: 'Cinzel', weight: 600, size: 104, spacing: 16 },
      ko: { family: 'Gowun Batang', weight: 700, size: 112, spacing: 12 },
      lean: 0
    },
    {
      id: 'line', name: '모던 라인', tag: '얇고 넓게', pref: 'en',
      en: { family: 'Montserrat', weight: 300, size: 104, spacing: 26 },
      ko: { family: 'Do Hyeon', weight: 400, size: 110, spacing: 20 },
      lean: 0
    }
  ];

  const INKS = [
    { id: 'ink', name: '볼펜 검정', hex: '#1b1d22' },
    { id: 'navy', name: '네이비', hex: '#1d2c47' },
    { id: 'blue', name: '볼펜 청색', hex: '#254a8c' },
    { id: 'wine', name: '와인', hex: '#6a1f2b' }
  ];

  const VB = [1000, 340];
  const isKo = (s) => /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/.test(s || '');

  /* ---------- 기하 도우미 ---------- */
  const r = (n) => Math.round(n * 10) / 10;
  function line(x1, y1, x2, y2, stroke, lw, alpha) {
    return C.pathOp(`M${r(x1)},${r(y1)}L${r(x2)},${r(y2)}`, { stroke, lw, alpha: alpha == null ? 1 : alpha });
  }
  function bezPoint(p, t) {
    const mt = 1 - t;
    return [
      mt * mt * mt * p[0][0] + 3 * mt * mt * t * p[1][0] + 3 * mt * t * t * p[2][0] + t * t * t * p[3][0],
      mt * mt * mt * p[0][1] + 3 * mt * mt * t * p[1][1] + 3 * mt * t * t * p[2][1] + t * t * t * p[3][1]
    ];
  }
  function bezTangent(p, t) {
    const mt = 1 - t;
    return [
      3 * mt * mt * (p[1][0] - p[0][0]) + 6 * mt * t * (p[2][0] - p[1][0]) + 3 * t * t * (p[3][0] - p[2][0]),
      3 * mt * mt * (p[1][1] - p[0][1]) + 6 * mt * t * (p[2][1] - p[1][1]) + 3 * t * t * (p[3][1] - p[2][1])
    ];
  }
  /* 가는 펜 획 — 굵기가 서서히 줄어드는 리본 */
  function penStroke(p, h0, h1, o) {
    o = o || {};
    const steps = o.steps || 34;
    const ease = o.ease == null ? 1.25 : o.ease;
    const L = [], R = [];
    for (let i = 0; i <= steps; i++) {
      const t = Math.pow(i / steps, ease);
      const pt = bezPoint(p, t);
      const tg = bezTangent(p, Math.max(0.0001, t));
      const len = Math.hypot(tg[0], tg[1]) || 1;
      const nx = -tg[1] / len, ny = tg[0] / len;
      const w = (h0 + (h1 - h0) * t) / 2;
      L.push([pt[0] + nx * w, pt[1] + ny * w]);
      R.push([pt[0] - nx * w, pt[1] - ny * w]);
    }
    let d = `M${r(L[0][0])},${r(L[0][1])}`;
    for (let i = 1; i < L.length; i++) d += `L${r(L[i][0])},${r(L[i][1])}`;
    for (let i = R.length - 1; i >= 0; i--) d += `L${r(R[i][0])},${r(R[i][1])}`;
    return d + 'Z';
  }
  function sparkle(cx, cy, rad, fill, alpha) {
    const q = rad * 0.26;
    const d = `M${r(cx)},${r(cy - rad)}Q${r(cx + q)},${r(cy - q)} ${r(cx + rad)},${r(cy)}Q${r(cx + q)},${r(cy + q)} ${r(cx)},${r(cy + rad)}Q${r(cx - q)},${r(cy + q)} ${r(cx - rad)},${r(cy)}Q${r(cx - q)},${r(cy - q)} ${r(cx)},${r(cy - rad)}Z`;
    return C.pathOp(d, { fill, alpha: alpha == null ? 1 : alpha });
  }
  const dot = (cx, cy, rad, fill, alpha) => C.circleOp(cx, cy, rad, { fill, alpha: alpha == null ? 1 : alpha });

  /* ---------- 빌드 ---------- */
  function build(text, styleId, inkHex, accentHex) {
    const st = STYLES.find((s) => s.id === styleId) || STYLES[0];
    const str = String(text || '').trim();
    if (!str) return { ops: [], vb: VB, style: st };
    const ko = isKo(str);
    const f = ko ? st.ko : st.en;
    const ink = inkHex || '#1b1d22';
    const accent = accentHex || '#b8912f';
    const ops = [];
    const baseY = 214;

    /* 한 글자 사인 — 첫 글자 크게 + 나머지 작게 */
    if (st.id === 'one') {
      const chars = [...str];
      const big = chars[0];
      const rest = chars.slice(1).join('');
      const bigSize = 176, restSize = 74;
      const bigW = C.measureRun(big, { size: bigSize, family: f.family, weight: f.weight, spacing: 0 });
      const restW = rest ? C.measureRun(rest, { size: restSize, family: f.family, weight: f.weight, spacing: 8 }) : 0;
      const gap = rest ? 58 : 0;
      const rawTotal = bigW + gap + restW;
      const k = rawTotal > 800 ? 800 / rawTotal : Math.min(740 / rawTotal, 1.45);
      const bs = bigSize * k, rs = restSize * k;
      const total = rawTotal * k;
      const startX = 500 - total / 2;
      const bigCx = startX + (bigW * k) / 2;
      ops.push(C.circleOp(bigCx, 182, bs * 0.6, { stroke: ink, lw: 2.6, alpha: 0.9 }));
      ops.push(C.textOp(big, {
        x: bigCx, y: 182 + bs * 0.34, size: bs, family: f.family, weight: f.weight,
        spacing: 0, fill: ink, anchor: 'c', lean: st.lean
      }));
      if (rest) {
        const restX = startX + bigW * k + gap;
        ops.push(C.textOp(rest, {
          x: restX, y: baseY + 22, size: rs, family: f.family, weight: f.weight,
          spacing: 8, fill: ink, anchor: 'l', lean: st.lean
        }));
        ops.push(line(restX - 4, baseY + 58, restX + restW * k + 6, baseY + 58, ink, 1.8, 0.75));
      } else {
        ops.push(dot(bigCx + bs * 0.72, 186 + bs * 0.6, 3.4, accent));
      }
      return { ops, vb: VB, style: st, width: total, size: bs };
    }

    let size = f.size, spacing = f.spacing;
    const maxW = 790;
    let width = C.measureRun(str, { size, family: f.family, weight: f.weight, italic: f.italic, spacing });
    if (width > maxW) {
      const k = maxW / width;
      size *= k; spacing *= k; width = maxW;
    }
    /* 실제 서명처럼 종이를 넓게 쓰도록 키운다 */
    const targetW = 730;
    if (width > 0 && width < targetW) {
      const k = Math.min(targetW / width, 214 / size);
      if (k > 1) { size *= k; spacing *= k; width *= k; }
    }
    const cx = 500;
    const x0 = cx - width / 2, x1 = cx + width / 2;
    const textO = () => C.textOp(str, {
      x: cx, y: baseY, size, family: f.family, weight: f.weight, italic: !!f.italic,
      spacing, lean: st.lean, fill: ink, anchor: 'c'
    });

    const b = (k) => baseY + size * k;
    switch (st.id) {
      case 'clean': {
        ops.push(line(x0 - 10, b(0.24), x1 + 10, b(0.24), ink, 2));
        ops.push(line(x1 - size * 0.42, b(0.32), x1 + 10, b(0.32), accent, 2.4));
        ops.push(dot(x1 + 20, b(0.24), 2.8, accent));
        ops.push(textO());
        break;
      }
      case 'flow': {
        ops.push(C.pathOp(penStroke([[x0 - 26, b(0.22)], [cx - size * 0.5, b(0.46)], [cx + size * 0.6, b(0.24)], [x1 + size * 0.28, b(-0.04)]], 2.6, 0.35), { fill: ink, alpha: 0.88 }));
        ops.push(dot(x0 - 32, b(0.18), 2.2, ink, 0.8));
        ops.push(textO());
        break;
      }
      case 'quick': {
        for (let i = 0; i < 2; i++) {
          const y = baseY - size * 0.74 + i * size * 0.12;
          ops.push(C.pathOp(penStroke([[x0 - 6, y + 4], [cx - size * 0.2, y], [cx + size * 0.2, y - 2], [x1 - 30, y - 5]], 1.3, 0.3), { fill: ink, alpha: 0.2 }));
        }
        ops.push(C.pathOp(penStroke([[x1 + 4, b(-0.12)], [x1 + size * 0.16, b(-0.3)], [x1 + size * 0.3, b(-0.24)], [x1 + size * 0.4, b(-0.44)]], 2.4, 0.3), { fill: accent, alpha: 0.55 }));
        ops.push(textO());
        break;
      }
      case 'script': {
        ops.push(line(x1 - size * 0.08, b(0.16), x1 + size * 0.42, b(-0.08), ink, 2.2, 0.85));
        ops.push(dot(x1 + size * 0.52, b(0.02), 2.4, accent, 0.9));
        ops.push(textO());
        break;
      }
      case 'casual': {
        ops.push(C.pathOp(`M${r(x0 - 14)},${r(b(0.26))}Q${r(cx)},${r(b(0.4))} ${r(x1 + 18)},${r(b(0.26))}`, { stroke: ink, lw: 2.1, alpha: 0.75 }));
        ops.push(dot(x0 - 22, b(0.24), 2.2, ink, 0.7));
        ops.push(dot(x1 + 26, b(0.26), 2.2, ink, 0.7));
        ops.push(textO());
        break;
      }
      case 'serif': {
        ops.push(line(x0 - 12, b(0.2), x1 + 12, b(0.2), ink, 1.6));
        ops.push(line(x0 - 12, b(0.27), x0 + width * 0.42, b(0.27), ink, 1, 0.7));
        ops.push(textO());
        break;
      }
      case 'line': {
        ops.push(line(x0 - 8, b(0.2), x1 + 8, b(0.2), ink, 1.2, 0.9));
        ops.push(C.pathOp(`M${r(x0 - 22)},${r(b(0.2) - 4.5)}h9v9h-9Z`, { fill: accent }));
        ops.push(textO());
        break;
      }
      default:
        ops.push(textO());
    }
    return { ops, vb: VB, style: st, width, size };
  }

  return { STYLES, INKS, VB, build, isKo };
})();
