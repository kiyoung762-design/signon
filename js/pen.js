/* 이니셜랩 · pen.js — 진짜 볼펜 획 엔진
   글꼴 <text>가 아니라, 손으로 그은 획(경로)을 굵기가 흐르는 리본으로 그린다.
   - pathData → 촘촘한 점 → 폭 프로파일(누르기·빠르게 빼기) → 채워진 리본
   - 모든 결과물이 path 연산이라 SVG로 저장하면 폰트 없이도 그대로 재현된다. */
window.Pen = (function () {
  'use strict';
  const N = (v) => Math.round(v * 10) / 10;

  /* ---------- 경로 문자열 → 점 배열 ---------- */
  function flatten(d) {
    const tok = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:[eE][-+]?\d+)?/g) || [];
    const subs = [];
    let i = 0, cmd = '', cx = 0, cy = 0, sx = 0, sy = 0, sub = null;
    const num = () => parseFloat(tok[i++]);
    const isCmd = (t) => /^[a-zA-Z]$/.test(t);
    const ensure = () => { if (!sub) { sub = { pts: [[cx, cy]], closed: false }; subs.push(sub); } };

    while (i < tok.length) {
      if (isCmd(tok[i])) cmd = tok[i++];
      if (!cmd) break;
      const rel = cmd === cmd.toLowerCase();
      const C = cmd.toUpperCase();
      const ox = rel ? cx : 0, oy = rel ? cy : 0;

      if (C === 'M') {
        cx = num() + ox; cy = num() + oy; sx = cx; sy = cy;
        sub = { pts: [[cx, cy]], closed: false }; subs.push(sub);
        cmd = rel ? 'l' : 'L';
        continue;
      }
      if (C === 'L' || C === 'H' || C === 'V') {
        ensure();
        if (C === 'L') { cx = num() + ox; cy = num() + oy; }
        else if (C === 'H') { cx = num() + (rel ? cx : 0); }
        else { cy = num() + (rel ? cy : 0); }
        sub.pts.push([cx, cy]);
        continue;
      }
      if (C === 'C') {
        ensure();
        const x1 = num() + ox, y1 = num() + oy;
        const x2 = num() + ox, y2 = num() + oy;
        const x3 = num() + ox, y3 = num() + oy;
        const x0 = cx, y0 = cy;
        const steps = 22;
        for (let k = 1; k <= steps; k++) {
          const t = k / steps, mt = 1 - t;
          const bx = mt * mt * mt * x0 + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3;
          const by = mt * mt * mt * y0 + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3;
          sub.pts.push([bx, by]);
        }
        cx = x3; cy = y3;
        continue;
      }
      if (C === 'Q') {
        ensure();
        const x1 = num() + ox, y1 = num() + oy;
        const x2 = num() + ox, y2 = num() + oy;
        const x0 = cx, y0 = cy;
        const steps = 16;
        for (let k = 1; k <= steps; k++) {
          const t = k / steps, mt = 1 - t;
          const bx = mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
          const by = mt * mt * y0 + 2 * mt * t * y1 + t * t * y2;
          sub.pts.push([bx, by]);
        }
        cx = x2; cy = y2;
        continue;
      }
      if (C === 'Z') {
        if (sub) { sub.pts.push([sx, sy]); sub.closed = true; }
        cx = sx; cy = sy;
        continue;
      }
      // 모르는 명령은 건너뛴다
      continue;
    }
    return subs.filter((s) => s.pts.length > 1);
  }

  /* ---------- 균등 재표집 ---------- */
  function resample(pts, step) {
    const L = [0];
    for (let i = 1; i < pts.length; i++) {
      L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    const total = L[L.length - 1];
    if (!total) return [pts[0], pts[pts.length - 1]];
    const n = Math.max(3, Math.min(320, Math.round(total / step) + 2));
    const out = [];
    let j = 0;
    for (let k = 0; k < n; k++) {
      const s = (total * k) / (n - 1);
      while (j < L.length - 2 && L[j + 1] < s) j++;
      const seg = L[j + 1] - L[j] || 1;
      const t = Math.max(0, Math.min(1, (s - L[j]) / seg));
      out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t]);
    }
    return out;
  }

  /* 뾰족한 모서리를 살짝 둥글려 리본이 꼬이지 않게 */
  function fillet(pts, rad) {
    if (pts.length < 3 || rad <= 0) return pts;
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
      const v1x = p1[0] - p0[0], v1y = p1[1] - p0[1];
      const v2x = p2[0] - p1[0], v2y = p2[1] - p1[1];
      const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
      if (!l1 || !l2) { out.push(p1); continue; }
      const cos = (v1x * v2x + v1y * v2y) / (l1 * l2);
      if (cos > 0.93) { out.push(p1); continue; }
      const r = Math.min(rad, l1 * 0.45, l2 * 0.45);
      const ax = p1[0] - (v1x / l1) * r, ay = p1[1] - (v1y / l1) * r;
      const bx = p1[0] + (v2x / l2) * r, by = p1[1] + (v2y / l2) * r;
      out.push([ax, ay]);
      for (let k = 1; k <= 7; k++) {
        const t = k / 7, mt = 1 - t;
        out.push([mt * mt * ax + 2 * mt * t * p1[0] + t * t * bx, mt * mt * ay + 2 * mt * t * p1[1] + t * t * by]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  const smooth = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };

  /* ---------- 점 배열 → 굵기가 흐르는 리본 path ---------- */
  function ribbonOf(pts, o) {
    o = o || {};
    const base = o.w == null ? 4 : o.w;
    const tin = o.tin == null ? 0.34 : o.tin;
    const tout = o.tout == null ? 0.22 : o.tout;
    const inSpan = o.inSpan == null ? 0.16 : o.inSpan;
    const outSpan = o.outSpan == null ? 0.3 : o.outSpan;
    const press = o.press == null ? 0.22 : o.press;
    const step = o.step || (base > 7 ? 0.9 : 0.7);

    const P = resample(o.sharp ? pts : fillet(pts, base * (o.filletK == null ? 0.85 : o.filletK)), step);
    if (P.length < 2) return null;
    const L = [], R = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      const nx = -ty, ny = tx;
      const t = P.length === 1 ? 0 : i / (P.length - 1);
      let w = base * (tin + (1 - tin) * smooth(t / inSpan)) * (tout + (1 - tout) * smooth((1 - t) / outSpan));
      // 위로 빠르게 지나가는 획은 살짝 얇게(볼펜 눌림 변화)
      if (press) w *= 1 - press * Math.max(0, -ty) * 1.5;
      w = Math.max(0.12, w);
      L.push([p[0] + nx * w * 0.5, p[1] + ny * w * 0.5]);
      R.push([p[0] - nx * w * 0.5, p[1] - ny * w * 0.5]);
    }
    let d = `M${N(L[0][0])},${N(L[0][1])}`;
    for (let i = 1; i < L.length; i++) d += `L${N(L[i][0])},${N(L[i][1])}`;
    for (let i = R.length - 1; i >= 0; i--) d += `L${N(R[i][0])},${N(R[i][1])}`;
    return d + 'Z';
  }

  /* ---------- 하나의 획(펜을 뗀 단위) ---------- */
  function stroke(d, o) {
    const subs = flatten(d);
    const out = [];
    for (const s of subs) {
      const rb = ribbonOf(s.pts, o);
      if (rb) out.push(rb);
    }
    return out;
  }

  /* ---------- 둥근 고리(ㅇ·루프) ---------- */
  function ringPts(cx, cy, rx, ry, rot, from, sweep) {
    const a0 = from == null ? -4.75 : from;
    const sw = sweep == null ? 5.5 : sweep;
    const n = 48;
    const out = [];
    const cr = Math.cos((rot || 0) * Math.PI / 180), sr = Math.sin((rot || 0) * Math.PI / 180);
    for (let i = 0; i <= n; i++) {
      const a = a0 + (sw * i) / n;
      const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
      out.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
    }
    return out;
  }
  function ring(cx, cy, rx, ry, w, o) {
    o = o || {};
    return ribbonOf(ringPts(cx, cy, rx, ry, o.rot, o.from, o.sweep), Object.assign({ w, tin: 0.55, tout: 0.3 }, o));
  }

  /* ---------- 점·작은 장식 ---------- */
  function dotOp(cx, cy, r, fill, alpha) {
    return { t: 'circle', cx: N(cx), cy: N(cy), r: N(r), fill, stroke: null, lw: 0, alpha: alpha == null ? 1 : alpha };
  }

  /* ---------- 기하 유틸 ---------- */
  function bbox(strokes) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, any = false;
    for (const s of strokes) {
      for (const p of s) {
        any = true;
        if (p[0] < x0) x0 = p[0];
        if (p[0] > x1) x1 = p[0];
        if (p[1] < y0) y0 = p[1];
        if (p[1] > y1) y1 = p[1];
      }
    }
    return any ? { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 } : null;
  }
  function map(strokes, fx) {
    return strokes.map((s) => s.map(fx));
  }
  function place(strokes, box, o) {
    // box = [x0,y0,x1,y1] 목표 영역, 원본은 그 획 묶음의 bbox
    const b = bbox(strokes);
    if (!b) return [];
    const sx = (box[2] - box[0]) / (b.w || 1);
    const sy = (box[3] - box[1]) / (b.h || 1);
    return map(strokes, (p) => [
      box[0] + (p[0] - b.x0) * sx + (o && o.dx ? o.dx : 0),
      box[1] + (p[1] - b.y0) * sy + (o && o.dy ? o.dy : 0)
    ]);
  }
  function rotate(strokes, cx, cy, deg) {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    return map(strokes, (p) => [cx + (p[0] - cx) * c - (p[1] - cy) * s, cy + (p[0] - cx) * s + (p[1] - cy) * c]);
  }
  function slant(strokes, deg) {
    const k = Math.tan((deg * Math.PI) / 180);
    return map(strokes, (p) => [p[0] - p[1] * k, p[1]]);
  }
  function shift(strokes, dx, dy) { return map(strokes, (p) => [p[0] + dx, p[1] + dy]); }
  function scaleS(strokes, k, cx, cy) {
    cx = cx || 0; cy = cy || 0;
    return map(strokes, (p) => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]);
  }
  /* Catmull-Rom 점 → 곡선 경로 (장식·연결선용) */
  function smoothPts(pts, tension) {
    if (pts.length < 3) return pts;
    const t = tension == null ? 0.5 : tension;
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const steps = 8;
      for (let k = 1; k <= steps; k++) {
        const u = k / steps, u2 = u * u, u3 = u2 * u;
        const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * u * t * 2 +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3);
        const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * u * t * 2 +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3);
        out.push([x, y]);
      }
    }
    return out;
  }

  return {
    flatten, resample, ribbonOf, fillet, stroke, ringPts, ring, dotOp,
    bbox, map, place, rotate, slant, shift, scaleS, smoothPts, smooth, N
  };
})();
