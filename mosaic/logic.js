// 马赛克画画：纯规则，页面和 Node 测试共用。
(function (root) {
  'use strict';
  // 画布长边固定 1024，宽高取 64 的倍数，保证三种格子都铺得整整齐齐
  const LONG = 1024, GRID = 64;
  // 小、中、大三档：r 是手指半径，cell 是格子边长（2 的幂，方便逐级缩小取平均色）
  const SIZES = [{ r: 24, cell: 16 }, { r: 46, cell: 32 }, { r: 88, cell: 64 }];
  const MAX_ALBUM = 12;

  function fitSize(w, h) {
    const k = LONG / Math.max(w, h), snap = v => Math.max(GRID * 6, Math.min(LONG, Math.round(v * k / GRID) * GRID));
    return { w: snap(w), h: snap(h) };
  }

  // 居中裁切铺满，返回 drawImage 的源矩形
  function coverRect(iw, ih, w, h) {
    const k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k;
    return [(iw - sw) / 2, (ih - sh) / 2, sw, sh];
  }

  // 手指从 (x0,y0) 划到 (x1,y1)，半径 r 内碰到哪些格子；done 里的不重复返回
  function cellsOnSegment(x0, y0, x1, y1, r, cell, w, h, done) {
    const list = [], dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy, cols = w / cell, rows = h / cell;
    const c0 = Math.max(0, Math.floor((Math.min(x0, x1) - r) / cell)), c1 = Math.min(cols - 1, Math.floor((Math.max(x0, x1) + r) / cell));
    const r0 = Math.max(0, Math.floor((Math.min(y0, y1) - r) / cell)), r1 = Math.min(rows - 1, Math.floor((Math.max(y0, y1) + r) / cell));
    for (let row = r0; row <= r1; row++) for (let col = c0; col <= c1; col++) {
      const id = row * cols + col;
      if (done && done.has(id)) continue;
      const cx = (col + .5) * cell, cy = (row + .5) * cell;
      const t = len2 ? Math.max(0, Math.min(1, ((cx - x0) * dx + (cy - y0) * dy) / len2)) : 0;
      if (Math.hypot(cx - x0 - dx * t, cy - y0 - dy * t) > r) continue;
      if (done) done.add(id);
      list.push([col * cell, row * cell]);
    }
    return list;
  }

  // 画廊只留最近 12 幅，新的排前面
  function addWork(album, work) {
    return [work, ...album.filter(w => w.id !== work.id)].slice(0, MAX_ALBUM);
  }

  function readSave(text) {
    let raw;
    try { raw = JSON.parse(text); } catch (_) {}
    const ok = w => w && typeof w === 'object' && w.pic && Array.isArray(w.strokes) && w.strokes.every(s => s && Array.isArray(s.p) && s.p.length >= 2);
    return {
      album: Array.isArray(raw?.album) ? raw.album.filter(ok).slice(0, MAX_ALBUM) : [],
      draft: ok(raw?.draft) ? raw.draft : null,
      mute: raw?.mute === true
    };
  }

  const api = { LONG, GRID, SIZES, MAX_ALBUM, fitSize, coverRect, cellsOnSegment, addWork, readSave };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MosaicRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
