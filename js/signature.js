/* 이니셜랩 · signature.js (v3) — '싸인미남' 공식의 볼펜 싸인 엔진
   글꼴을 찍지 않고, 손으로 그은 획을 그대로 만든다. v3의 세 가지 규칙:
   ① 성(姓)·이니셜 하나를 2~3배 크게, 26~30° 오른쪽으로 기울여 긴 리본 고리로 한 번에 긋는다.
   ② 빠져나온 꼬리 위·옆에 나머지 이름을 1/3 크기의 날렵한 필기로 얹는다.
   ③ 모든 자모·철자를 밑선에서 이어 붙여, 뚝뚝 끊기지 않는 한 붓 획으로 만든다. */
window.Signa = (function () {
  'use strict';
  const C = window.Core;
  const P = window.Pen;
  const G = window.Glyphs;

  const VB = [1000, 340];
  const isKo = (s) => /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/.test(s || '');

  /* ---------- 8가지 싸인 ----------
     script: 어느 이름 칸을 쓰는지(ko/en) · bigH: 성姓 높이 · smallRatio: 이름 크기 비
     tilt: 이름이 올라가는 각 · smallX/smallY: 이름이 붙는 자리(성 기준 비율)
     flourish: loop | swoosh | halo | none · rule: 밑줄 · entry: 시작 고리 */
  const STYLES = [
    {
      id: 'loop', name: '이니셜 루프', tag: '성은 크게 · 이름은 꼬리에', pref: 'ko', script: 'ko',
      pen: 6.2, slant: 27, bigH: 200, smallRatio: 0.205, tilt: -8,
      smallX: 0.98, smallY: 0.44, flourish: 'loop', entry: false, exit: 1.0
    },
    {
      id: 'swoosh', name: '대각 스우시', tag: '한 줄로 관통하는 사인', pref: 'ko', script: 'ko',
      pen: 6.0, slant: 30, bigH: 204, smallRatio: 0.200, tilt: -10,
      smallX: 0.96, smallY: 0.46, flourish: 'swoosh', entry: false, exit: 1.2
    },
    {
      id: 'halo', name: '원형 루프', tag: '한 붓 동그라미와 꼬리', pref: 'ko', script: 'ko',
      pen: 6.4, slant: 26, bigH: 192, smallRatio: 0.208, tilt: -8,
      smallX: 1.00, smallY: 0.44, flourish: 'halo', entry: false, exit: 1.1
    },
    {
      id: 'pen', name: '볼펜 정자', tag: '날렵한 볼펜 서명', pref: 'ko', script: 'ko',
      pen: 5.4, slant: 25, bigH: 180, smallRatio: 0.215, tilt: -6,
      smallX: 0.98, smallY: 0.42, flourish: 'none', entry: false, exit: 0.6, rule: true
    },
    {
      id: 'star', name: '스타 루프', tag: '영문 대형 이니셜', pref: 'en', script: 'en',
      pen: 6.2, slant: 28, bigH: 212, smallRatio: 0.160, tilt: -16,
      smallX: 0.50, smallY: 0.32, flourish: 'loop', entry: false, exit: 1.0
    },
    {
      id: 'flash', name: '플래시 스우시', tag: '영문 관통 스우시', pref: 'en', script: 'en',
      pen: 5.8, slant: 31, bigH: 216, smallRatio: 0.155, tilt: -18,
      smallX: 0.48, smallY: 0.36, flourish: 'swoosh', entry: false, exit: 1.2
    },
    {
      id: 'ring', name: '링 루프', tag: '영문 원형 루프', pref: 'en', script: 'en',
      pen: 6.4, slant: 26, bigH: 202, smallRatio: 0.165, tilt: -14,
      smallX: 0.56, smallY: 0.30, flourish: 'halo', entry: false, exit: 1.1
    },
    {
      id: 'inkpen', name: '펜 시그니처', tag: '영문 볼펜 사인', pref: 'en', script: 'en',
      pen: 5.2, slant: 24, bigH: 188, smallRatio: 0.180, tilt: -11,
      smallX: 0.54, smallY: 0.28, flourish: 'none', entry: false, exit: 0.6, rule: true
    }
  ];

  const INKS = [
    { id: 'ink', name: '볼펜 검정', hex: '#1b1d22' },
    { id: 'navy', name: '네이비', hex: '#1d2c47' },
    { id: 'blue', name: '볼펜 청색', hex: '#254a8c' },
    { id: 'wine', name: '와인', hex: '#6a1f2b' }
  ];

  /* v2에서 저장해 둔 싸인도 그대로 열리도록 옛 이름을 새 이름으로 잇는다 */
  const ALIAS = {
    clean: 'pen', flow: 'loop', quick: 'swoosh', one: 'halo',
    script: 'star', casual: 'inkpen', board: 'pen', line: 'inkpen'
  };
  function resolve(id) {
    const key = ALIAS[id] || id;
    return STYLES.find((s) => s.id === key) || STYLES[0];
  }

  /* 두 글자 성씨 */
  const TWO_SYL = ['남궁', '황보', '제갈', '선우', '독고', '사공', '서문', '동방', '어금', '망절'];

  /* ---------- 이름 나누기: 성(姓) 하나 + 나머지 ---------- */
  function splitName(str, ko) {
    const s = String(str || '').replace(/\s+/g, ' ').trim();
    if (!ko) {
      const chars = [...s];
      return { big: chars.slice(0, 1), small: chars.slice(1) };
    }
    const chars = [...s.replace(/\s+/g, '')];
    const two = chars.length > 2 && TWO_SYL.indexOf(chars.slice(0, 2).join('')) >= 0;
    const n = two ? 2 : 1;
    return { big: chars.slice(0, n), small: chars.slice(n) };
  }

  /* ---------- 펜이 되돌아갈 때 그리는 작은 고리 ---------- */
  function bulge(a, b, amp) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const nx = -dy / d, ny = dx / d;
    const k = Math.min(amp == null ? 8 : amp, d * 0.5);
    return [
      [mx - dx * 0.12 + nx * k, my - dy * 0.12 + ny * k],
      [mx + dx * 0.10 + nx * k * 1.15, my + dy * 0.10 + ny * k * 1.15]
    ];
  }

  /* ---------- 획 여러 개 → 이어 붙인 긴 획 ---------- */
  function chainStrokes(list, maxGap, amp) {
    const out = [];
    let cur = null;
    list.forEach((st) => {
      if (!st || !st.length) return;
      if (!cur) { cur = st.slice(); return; }
      const a = cur[cur.length - 1], b = st[0];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d <= maxGap) {
        cur.push(...bulge(a, b, amp));
        cur.push(...st.slice(1));
      } else {
        out.push(cur);
        cur = st.slice();
      }
    });
    if (cur) out.push(cur);
    return out;
  }

  /* ---------- 한글 한 글자 (기준선 0, 위로 -H) ---------- */
  function koUnit(ch, H, wf) {
    const s = G.koSyllable(ch);
    if (!s) return null;
    const k = H / 100;
    const kw = k * (wf == null ? 0.94 : wf);
    const strokes = s.strokes.map((st) => st.map(([x, y]) => [x * kw, y * k - H]));
    return { strokes, w: 100 * kw };
  }

  /* ---------- 성(姓) — 크게, 한 붓으로 ---------- */
  function buildBig(chars, ko, H) {
    const strokes = [];
    let x = 0;
    if (ko) {
      const unitH = chars.length > 1 ? H * 0.74 : H;
      chars.forEach((ch, i) => {
        const u = koUnit(ch, unitH, chars.length > 1 ? 0.66 : 0.72);
        if (!u) return;
        const drop = chars.length > 1 && i === 1 ? H * 0.2 : 0;
        u.strokes.forEach((s) => strokes.push(s.map((p) => [p[0] + x, p[1] + drop])));
        x += u.w * (chars.length > 1 ? 0.98 : 1);
      });
    } else {
      const g = G.EN_SCAP[(chars[0] || 'a').toLowerCase()];
      if (g) {
        const k = H / 100;
        G.strokesOf(g).forEach((st) => strokes.push(st.map(([px, py]) => [px * k, py * k])));
        x = g.w * k;
      }
    }
    if (!strokes.length) return null;
    // 영문 대문자는 한 붓으로 이어지고, 한글은 형태가 살아야 해서 획을 그대로 둔다
    const paths = ko ? strokes : chainStrokes(strokes, H * 0.62, H * 0.045);
    return { paths, w: x, box: P.bbox(paths) };
  }

  /* ---------- 나머지 이름 — 작게, 이어서 ---------- */
  function buildSmall(chars, ko, xh) {
    const paths = [];
    const dots = [];
    let x = 0;
    let cur = null;
    if (ko) {
      const H = xh * 2.05;      // 한글은 x-높이의 두 배 남짓이 한 글자
      chars.forEach((ch) => {
        const u = koUnit(ch, H, 0.92);
        if (!u) return;
        const local = u.strokes.map((s) => s.map((p) => [p[0] + x, p[1]]));
        // 글자 안의 획은 그대로 두고(형태 유지), 글자끼리만 이어 붙인다
        if (local.length) {
          if (!cur) cur = local[0].slice();
          else {
            cur.push(...bulge(cur[cur.length - 1], local[0][0], H * 0.035));
            cur.push(...local[0].slice(1));
          }
          for (let i = 1; i < local.length; i++) paths.push(local[i]);
        }
        x += u.w + H * 0.14;
      });
    } else {
      const k = xh / 46;
      for (const ch of chars) {
        if (ch === ' ') { x += 22 * k; continue; }
        const g = G.EN_LOWER[ch.toLowerCase()];
        if (!g) continue;
        const local = G.strokesOf(g).map((s) => s.map(([px, py]) => [px * k + x, py * k]));
        G.dotsOf(g).forEach((d) => dots.push(d.map(([px, py]) => [px * k + x, py * k])));
        const merged = chainStrokes(local, 200 * k, 5 * k);
        const body = merged[0] || [];
        if (!cur) cur = body.slice();
        else if (body.length) {
          cur.push(...bulge(cur[cur.length - 1], body[0], 4 * k));
          cur.push(...body.slice(1));
        }
        x += g.w * k + 1.1 * k;
      }
    }
    if (cur && cur.length) paths.unshift(cur);
    return { paths, dots, w: x };
  }

  /* ---------- 여러 획 중 어느 점이 목표에 가장 가까운가 ---------- */
  function nearestPoint(paths, target) {
    let best = null, bestD = Infinity;
    paths.forEach((pts) => pts.forEach((p) => {
      const d = (p[0] - target[0]) * (p[0] - target[0]) + (p[1] - target[1]) * (p[1] - target[1]);
      if (d < bestD) { bestD = d; best = p; }
    }));
    return best;
  }

  /* ---------- 조립 ---------- */
  function build(text, styleId, inkHex, accentHex) {
    const st = resolve(styleId);
    const str = String(text || '').trim();
    if (!str) return { ops: [], vb: VB, style: st };
    const ink = inkHex || '#1b1d22';
    const ko = isKo(str);
    const { big, small } = splitName(str, ko);
    if (!big.length) return { ops: [], vb: VB, style: st };

    /* 1) 성姓 — 크게 */
    const bigPart = buildBig(big, ko, st.bigH);
    if (!bigPart) return { ops: [], vb: VB, style: st };

    /* 2) 나머지 이름 — 1/3 크기, 오른쪽 위로 기울여 얹기 */
    const xh = st.bigH * st.smallRatio;
    /* 3) 성을 먼저 기울인 뒤, 그 기울어진 몸통 옆에 이름을 얹는다 */
    const bigPaths = P.slant(bigPart.paths, st.slant);
    const bb = P.bbox(bigPaths) || bigPart.box;

    const smallPart = buildSmall(small, ko, xh);
    const tilt = ((ko ? st.tilt * 0.35 : st.tilt) * Math.PI) / 180;
    const cs = Math.cos(tilt), sn = Math.sin(tilt);
    // 한글은 성의 오른쪽 바깥에서 시작해야 글자가 서로 먹히지 않는다
    const anchorX = ko ? bb.x1 - bb.w * 0.05 : bb.x0 + bb.w * st.smallX;
    const anchorY = bb.y1 - bb.h * st.smallY;
    // 이름은 성보다 덜 기울인다 — 한글은 특히, 기울기를 줄여야 읽힌다
    const smallSlant = st.slant * (ko ? 0.28 : 0.72);
    const placeSmall = (pts) => P.slant([pts], smallSlant)[0]
      .map(([x, y]) => [x * cs - y * sn + anchorX, x * sn + y * cs + anchorY]);
    const smallPaths = smallPart.paths.map(placeSmall);
    const smallDots = smallPart.dots.map(placeSmall);

    /* 4) 꼬리·스우시·고리 */
    const flour = [];
    const body = bigPaths.concat(smallPaths);

    // 성에서 이름으로 빠져나오는 자리 — 이름에 가장 가까운 성의 획 끝
    const bigExit = nearestPoint(bigPaths, [anchorX, anchorY]) || [bb.x1, bb.y1];

    // 이름 끝자리 → 위로 뻗는 꼬리
    const lastSmall = smallPaths[smallPaths.length - 1];
    if (lastSmall && st.exit) {
      const e = lastSmall[lastSmall.length - 1];
      const len = st.bigH * 0.28 * st.exit;
      flour.push(P.smoothPts([
        e,
        [e[0] + len * 0.35, e[1] - len * 0.42],
        [e[0] + len * 0.72, e[1] - len * 0.86],
        [e[0] + len, e[1] - len * 1.16]
      ], 0.6));
    } else if (st.exit) {
      const len = st.bigH * 0.26 * st.exit;
      flour.push(P.smoothPts([
        bigExit,
        [bigExit[0] + len * 0.4, bigExit[1] - len * 0.55],
        [bigExit[0] + len * 0.8, bigExit[1] - len * 0.9],
        [bigExit[0] + len * 1.15, bigExit[1] - len * 0.6]
      ], 0.6));
    }

    // 성에서 이름으로 넘어가는 잇는 획
    if (smallPaths.length) {
      const s0 = smallPaths[0][0];
      flour.push(P.smoothPts([
        bigExit,
        [bigExit[0] + (s0[0] - bigExit[0]) * 0.5, bigExit[1] + (s0[1] - bigExit[1]) * 0.55 + st.bigH * 0.04],
        s0
      ], 0.5));
    }

    if (st.entry && ko) {
      // 한글은 닫힌 고리 대신, 왼쪽 아래에서 크게 휘감아 들어오는 도입 획
      const first = bigPaths[0];
      const p1 = first ? first[0] : [bb.x0, bb.y0];
      flour.push(P.smoothPts([
        [bb.x0 - bb.w * 0.52, bb.y1 + bb.h * 0.20],
        [bb.x0 - bb.w * 0.34, bb.y1 - bb.h * 0.22],
        [bb.x0 - bb.w * 0.16, bb.y1 - bb.h * 0.72],
        p1
      ], 0.6));
    }

    if (st.flourish === 'swoosh') {
      // 아래에서 오른쪽 위로 관통하는 긴 스우시
      const x0 = bb.x0 - bb.w * 0.1, y0 = bb.y1 + bb.h * 0.16;
      const x1 = anchorX + smallPart.w + bb.w * 0.22;
      const y1 = anchorY - bb.h * 0.30;
      flour.push(P.smoothPts([
        [x0, y0],
        [x0 + (x1 - x0) * 0.3, y0 - bb.h * 0.02],
        [x0 + (x1 - x0) * 0.64, y1 + bb.h * 0.22],
        [x1, y1]
      ], 0.55));
    } else if (st.flourish === 'halo') {
      // 성을 감싸는 한 붓 원형 고리
      const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
      flour.push(G.ring(cx, cy, bb.w * 0.95, bb.h * 0.72, -14, -0.55, 6.0));
    } else if (st.flourish === 'loop') {
      // 성의 끝에서 이름 아래를 받치며 흐르는 긴 루프
      const y = bb.y1 + bb.h * 0.06;
      flour.push(P.smoothPts([
        bigExit,
        [bigExit[0] + bb.w * 0.18, y + bb.h * 0.10],
        [anchorX + smallPart.w * 0.15, y + bb.h * 0.04],
        [anchorX + smallPart.w * 0.62, y - bb.h * 0.02],
        [anchorX + smallPart.w * 1.05, y - bb.h * 0.14]
      ], 0.55));
    }

    if (st.rule) {
      const y = bb.y1 + bb.h * 0.14;
      flour.push(P.smoothPts([
        [bb.x0 - bb.w * 0.06, y - bb.h * 0.012],
        [bb.x0 + bb.w * 0.45, y + bb.h * 0.012],
        [bb.x0 + bb.w * 0.95, y - bb.h * 0.006],
        [anchorX + smallPart.w * (ko ? 1.1 : 1.6), y - bb.h * 0.02]
      ], 0.4));
    }

    /* 5) 화면에 맞춘다 */
    const all = body.concat(flour, smallDots);
    const fb = P.bbox(all);
    if (!fb) return { ops: [], vb: VB, style: st };

    const maxW = 900, maxH = 250;
    let k = Math.min(maxW / (fb.w || 1), maxH / (fb.h || 1));
    k = Math.min(k, 3.2);
    const ox = (VB[0] - fb.w * k) / 2 - fb.x0 * k;
    const oy = (VB[1] - fb.h * k) / 2 - fb.y0 * k + 6;
    const fit = (p) => [p[0] * k + ox, p[1] * k + oy];

    const ops = [];
    const wPen = st.pen * k * (ko ? 0.92 : 1);
    const nBody = body.length;
    all.forEach((s, i) => {
      const pts = s.map(fit);
      if (pts.length < 2) return;
      const isBody = i < nBody;
      const d = P.ribbonOf(pts, {
        w: wPen * (isBody ? 1 : 0.66),
        tin: isBody ? 0.5 : 0.62,
        tout: isBody ? 0.16 : 0.34,
        inSpan: 0.12,
        outSpan: isBody ? 0.34 : 0.32,
        press: 0.18
      });
      if (d) ops.push(C.pathOp(d, { fill: ink }));
    });
    return { ops, vb: VB, style: st, width: fb.w * k, size: st.bigH * k };
  }

  return { STYLES, INKS, VB, build, isKo, splitName, resolve };
})();
