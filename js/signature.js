/* 이니셜랩 · signature.js — 볼펜 싸인 엔진 (v2)
   글꼴을 찍는 대신, 손으로 그은 획을 그대로 만든다.
   한글은 자모 조립, 영문은 낱글자 뼈대 + 이어쓰기. 마지막 획에서 이어지는 마무리(밑줄·꼬리·고리)까지
   한 동작으로 이어 붙여 '한 번에 휘갈긴' 사인이 된다. */
window.Signa = (function () {
  'use strict';
  const C = window.Core;
  const P = window.Pen;
  const G = window.Glyphs;

  const VB = [1000, 340];
  const isKo = (s) => /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/.test(s || '');

  const STYLES = [
    {
      id: 'clean', name: '정갈 결재', tag: '또박또박 결재용', pref: 'ko', script: 'ko',
      pen: 7.0, slant: 5, track: 1.02, gap: 6, jit: 0.5, merge: 0,
      flourish: ['rule'], ends: 'both'
    },
    {
      id: 'flow', name: '흐름 사인', tag: '한 붓으로 흐르게', pref: 'ko', script: 'ko',
      pen: 7.4, slant: 9, track: 1.0, gap: 0, jit: 1.1, merge: 0, koJoin: true,
      flourish: ['return', 'lead'], ends: 'taper'
    },
    {
      id: 'quick', name: '질주 사인', tag: '빠르게 긋는 사인', pref: 'ko', script: 'ko',
      pen: 7.0, slant: 13, track: 0.97, gap: 1, jit: 2.2, merge: 0, koJoin: true,
      flourish: ['tail', 'cross'], ends: 'taper', bounce: 2.2
    },
    {
      id: 'one', name: '한 글자 사인', tag: '성(姓)만 크게', pref: 'ko', script: 'ko',
      pen: 7.2, slant: 8, track: 1.04, gap: 16, jit: 0.8, merge: 0,
      firstScale: 1.62, restScale: 0.62, ring: true, flourish: ['rule'], ends: 'taper'
    },
    {
      id: 'script', name: '시그니처 스크립트', tag: '클래식 사인', pref: 'en', script: 'en',
      pen: 5.6, slant: 12, track: 0.98, gap: 0, jit: 0.9, merge: 400, join: true,
      flourish: ['return', 'lead'], ends: 'taper', caps: false
    },
    {
      id: 'casual', name: '캐주얼 펜', tag: '손글씨 느낌', pref: 'en', script: 'en',
      pen: 6.8, slant: 8, track: 0.97, gap: 1, jit: 2.6, merge: 400, join: true,
      flourish: ['garland'], ends: 'taper', caps: false, bounce: 1.8
    },
    {
      id: 'board', name: '보드룸 세리프', tag: '서명란 클래식', pref: 'en', script: 'en',
      pen: 7.0, slant: 3, track: 1.16, gap: 4, jit: 0.4, merge: 0,
      flourish: ['rule', 'dot'], ends: 'both', caps: true
    },
    {
      id: 'line', name: '모던 라인', tag: '얇고 넓게', pref: 'en', script: 'en',
      pen: 4.2, slant: 0, track: 1.28, gap: 5, jit: 0.3, merge: 0,
      flourish: ['rule'], ends: 'both', caps: true
    }
  ];

  const INKS = [
    { id: 'ink', name: '볼펜 검정', hex: '#1b1d22' },
    { id: 'navy', name: '네이비', hex: '#1d2c47' },
    { id: 'blue', name: '볼펜 청색', hex: '#254a8c' },
    { id: 'wine', name: '와인', hex: '#6a1f2b' }
  ];

  /* ---------- 결정적 난수(같은 이름이면 늘 같은 사인) ---------- */
  function rnd(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  /* ---------- 낱글자 → 뼈대 ---------- */
  function koUnit(ch) {
    const s = G.koSyllable(ch);
    if (!s) return null;
    const strokes = s.strokes.map((st) => st.map(([x, y]) => [x * 0.9, y * 0.78 - 78]));
    return { strokes, w: 90 };
  }
  function enUnit(ch, caps) {
    const isUp = caps || /[A-Z]/.test(ch);
    const key = ch.toLowerCase();
    const g = isUp ? (G.EN_UPPER[key] || G.EN_LOWER[key]) : G.EN_LOWER[key];
    if (!g) return null;
    const strokes = [];
    for (const d of g.d) {
      P.flatten(d).forEach((sp) => strokes.push(sp.pts.map((p) => [p[0], p[1]])));
    }
    return { strokes, w: g.w };
  }
  function enUnits(str, caps) {
    const out = [];
    let first = true;
    for (const raw of str) {
      if (raw === ' ') { out.push({ space: true, w: 30 }); first = false; continue; }
      const ch = caps ? raw.toUpperCase() : (first || false) ? raw.toUpperCase() : raw.toLowerCase();
      const u = enUnit(ch, caps);
      if (u) { u.ch = ch; out.push(u); }
      first = false;
    }
    return out;
  }

  /* ---------- 작은 장식·보조 도형 ---------- */
  function circleStrokes(cx, cy, rx, ry, rot, sweep) {
    return [P.ringPts(cx, cy, rx, ry, rot || 0, -2.1, sweep || Math.PI * 1.92)];
  }

  /* ---------- 조립 ---------- */
  function build(text, styleId, inkHex, accentHex) {
    const st = STYLES.find((s) => s.id === styleId) || STYLES[0];
    const str = String(text || '').trim();
    if (!str) return { ops: [], vb: VB, style: st };
    const ink = inkHex || '#1b1d22';
    const accent = accentHex || '#b8912f';

    const ko = st.script === 'ko' ? isKo(str) || !/[a-zA-Z]/.test(str) : isKo(str);
    const units = [];
    if (ko) {
      [...str].forEach((ch) => {
        if (ch === ' ') { units.push({ space: true, w: 46 }); return; }
        const u = koUnit(ch);
        if (u) { u.ch = ch; units.push(u); }
      });
    } else {
      enUnits(str.replace(/\s+/g, ' '), !!st.caps).forEach((u) => units.push(u));
    }
    if (!units.length) return { ops: [], vb: VB, style: st };

    const emH = ko ? 78 : 74;
    let cursor = 0;
    let idx = 0;
    const placed = [];
    units.forEach((u, i) => {
      if (u.space) { cursor += u.w * st.track; return; }
      const first = i === 0;
      let k = 1;
      if (st.firstScale && first) k = st.firstScale;
      else if (st.restScale && !first) k = st.restScale;

      // 손떨림: 글자마다 아주 조금씩 기울고 흔들린다
      const seed = u.ch ? u.ch.charCodeAt(0) + i * 7 : i;
      const rot = (rnd(seed) - 0.5) * 2 * (st.jit || 0);
      const dy = (rnd(seed + 3) - 0.5) * (st.jit || 0) * 0.8
        + (st.bounce ? Math.sin(i * 2.1) * st.bounce : 0);

      let strokes = u.strokes.map((s) => s.map((p) => [p[0], p[1]]));
      // 기준선 정렬 후 크기·회전
      const b = P.bbox(strokes);
      const unitW = b ? b.w : u.w;
      const cx = unitW / 2, cy = -emH * 0.42;
      strokes = P.scaleS(strokes, k, 0, 0);
      strokes = P.rotate(strokes, cx * k, cy, rot);
      strokes = P.shift(strokes, cursor, dy);
      const adv = (b ? Math.max(u.w * 0.82, unitW + 12) : u.w) * k;
      placed.push({ strokes, i, first, k, adv });
      cursor += adv * st.track + (st.gap || 0) * k;
    });

    /* 이어쓰기: 앞 글자의 끝 → 다음 글자의 시작 (영문은 전부, 한글은 가까울 때만) */
    const joined = [];
    if ((st.join && !ko) || st.koJoin) {
      for (let i = 0; i < placed.length; i++) {
        joined.push(placed[i].strokes);
        const a = placed[i], b2 = placed[i + 1];
        if (!b2) continue;
        const ea = a.strokes[a.strokes.length - 1];
        const sb = b2.strokes[0];
        if (!ea || !sb) continue;
        const p1 = ea[ea.length - 1], p2 = sb[0];
        const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
        const dist = Math.hypot(dx, dy);
        const limit = st.join ? 150 : 34;
        if (dist > limit || dist < 0.5) continue;
        if (!st.join && dx < -6) continue;
        const mid = [[p1[0] + dx * 0.34, p1[1] + dy * 0.3 + Math.min(8, dist * 0.12)],
        [p1[0] + dx * 0.7, p2[1] - Math.min(10, dist * 0.18)]];
        joined.push([P.smoothPts([p1, mid[0], mid[1], p2], 0.7)]);
      }
    }
    const body = ((st.join && !ko) || st.koJoin) ? [].concat(...joined) : [].concat(...placed.map((p) => p.strokes));

    /* 마무리 획 */
    const bb = P.bbox(body);
    const firstUnit = placed[0];
    const lastUnit = placed[placed.length - 1];
    const rawExit = (function () {
      const s = lastUnit.strokes[lastUnit.strokes.length - 1];
      return s ? s[s.length - 1] : null;
    })();
    const x0 = bb.x0, x1 = bb.x1;
    const baseY = 0;
    const nearBase = !!(rawExit && Math.abs(rawExit[1]) < emH * 0.3);
    const exitP = nearBase ? rawExit : [x1 - 4, -2];
    const flour = [];

    (st.flourish || []).forEach((f) => {
      if (f === 'rule') {
        // 마지막 획 끝에서 툭 내려와 왼쪽으로 긋는 밑줄
        const y = baseY + emH * 0.34;
        const sx = exitP[0];
        const pts = [[sx, exitP[1]], [Math.max(sx + 10, x1 + 14), y - 5], [(x0 + x1) / 2, y + 1], [x0 - 12, y - 3]];
        flour.push(P.smoothPts(pts, 0.32));
      } else if (f === 'return') {
        // 오른쪽에서 왼쪽으로 되돌아 훑는 스우시
        const y = baseY + emH * 0.24;
        const sx = exitP[0];
        const pts = [[sx, exitP[1]], [sx + 16, y + 4], [x1 - 6, y + 8], [(x0 + x1) / 2, y + 12], [x0 - 18, y + 2]];
        flour.push(P.smoothPts(pts, 0.6));
      } else if (f === 'tail') {
        const sx = exitP[0];
        const pts = [[sx, exitP[1]], [sx + 20, -8], [sx + 38, -26], [sx + 60, -48]];
        flour.push(P.smoothPts(pts, 0.75));
      } else if (f === 'cross') {
        const y = baseY + emH * 0.22;
        const pts = [[x1 + 16, -10], [x1 - 4, y - 6], [(x0 + x1) / 2, y + 2], [x0 + 4, y - 2], [x0 - 12, y - 12]];
        flour.push(P.smoothPts(pts, 0.6));
      } else if (f === 'garland') {
        const sx = exitP[0];
        const y = baseY + emH * 0.24;
        const pts = [[sx, exitP[1]], [sx + 12, y], [sx + 30, y - 7], [sx + 48, y + 1], [sx + 66, y - 9]];
        flour.push(P.smoothPts(pts, 0.85));
      } else if (f === 'lead') {
        // 첫 글자로 들어가는 도입 획
        const s0 = firstUnit.strokes[0];
        const p = s0[0];
        const pts = [[p[0] - 30, emH * 0.4], [p[0] - 18, emH * 0.2], [p[0] - 7, 6], [p[0], p[1]]];
        flour.push(P.smoothPts(pts, 0.65));
      }
    });

    /* 성(姓) 크게 — 첫 글자를 감싸는 고리 */
    if (st.ring && placed[0]) {
      const b0 = P.bbox(placed[0].strokes);
      if (b0) {
        const cx = (b0.x0 + b0.x1) / 2, cy = (b0.y0 + b0.y1) / 2 + 2;
        flour.push(...circleStrokes(cx, cy, b0.w * 0.66 + 8, b0.h * 0.70 + 8, 0, Math.PI * 1.88));
      }
    }

    /* ---------- 화면에 맞추기 ---------- */
    const all = body.concat(flour);
    const fb = P.bbox(all);
    if (!fb) return { ops: [], vb: VB, style: st };
    const maxW = 900, maxH = 250;
    let k = Math.min(maxW / (fb.w || 1), maxH / (fb.h || 1));
    k = Math.min(k, 3.4);
    const ox = (VB[0] - fb.w * k) / 2 - fb.x0 * k;
    const oy = (VB[1] - fb.h * k) / 2 - fb.y0 * k + 8;
    const fit = (p) => [p[0] * k + ox, p[1] * k + oy];

    const ops = [];
    const wPen = st.pen * k;
    const tin = st.ends === 'taper' ? 0.42 : 0.82;
    const tout = st.ends === 'taper' ? 0.16 : 0.74;

    body.forEach((s) => {
      const pts = s.map(fit);
      const d = P.ribbonOf(pts, { w: wPen, tin, tout, inSpan: 0.14, outSpan: 0.26, press: 0.2 });
      if (d) ops.push(C.pathOp(d, { fill: ink }));
    });
    // 이어쓰기·마무리는 조금 가는 펜
    flour.forEach((s, i) => {
      const pts = s.map(fit);
      const isLead = i === 0 && (st.flourish || []).indexOf('lead') >= 0;
      const d = P.ribbonOf(pts, {
        w: wPen * (isLead ? 0.85 : 0.62), tin: 0.25, tout: 0.08, inSpan: 0.1, outSpan: 0.45, press: 0.15
      });
      if (d) ops.push(C.pathOp(d, { fill: ink }));
    });

    return { ops, vb: VB, style: st, width: fb.w * k, size: emH * k };
  }

  return { STYLES, INKS, VB, build, isKo };
})();
