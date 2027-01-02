// 海底大别墅 2 · 潜艇寻宝 × 海底娃娃屋 · 纯规则（不碰 DOM，Node 里可直接测试）。
// 玩法：开潜艇出海捡珍珠和家具盲盒 → 回来点一下建房间、把家具摆进玻璃海底房 → 海洋朋友来串门、坐沙发看电视。
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.UM2Rules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ===== 海洋朋友（顺序 = 入住顺序，房间越往后越多朋友）=====
  const GUESTS = ['crab', 'seahorse', 'clownfish', 'turtle', 'puffer', 'octopus', 'seal', 'penguin'];
  const GUEST_ZH = { crab: '小螃蟹', seahorse: '小海马', clownfish: '小丑鱼', turtle: '小海龟', puffer: '河豚', octopus: '小章鱼', seal: '小海豹', penguin: '小企鹅' };

  // ===== 房间 =====
  // 家具：[id, 英文, 中文, 默认 x%, 默认 y%（底边）, 宽 %, 挂墙]
  const F = (id, en, zh, x, y, w, wall) => ({ id, en, zh, x, y, w, wall: !!wall });
  const ROOMS = [
    { id: 'living', en: 'Living room', zh: '客厅', cost: 0, guests: [0, 1, 2, 3], items: [
      F('plant', 'plant', '盆栽', 8, 78, 13), F('bookshelf', 'bookshelf', '书架', 23, 75, 16), F('tv', 'TV', '电视', 88, 76, 19),
      F('sofa', 'sofa', '沙发', 50, 78, 28), F('aquarium', 'aquarium', '鱼缸', 73, 76, 15), F('piano', 'piano', '钢琴', 80, 97, 21)] },
    { id: 'bedroom', en: 'Bedroom', zh: '卧室', cost: 16, guests: [4, 5], items: [
      F('rug', 'rug', '地毯', 50, 93, 32), F('lamp', 'lamp', '台灯', 13, 76, 12), F('toybox', 'toy box', '玩具箱', 34, 84, 17),
      F('picture', 'picture', '挂画', 22, 32, 13, 1), F('wardrobe', 'wardrobe', '衣柜', 88, 76, 20), F('bed', 'bed', '床', 65, 82, 30)] },
    { id: 'garden', en: 'Garden', zh: '花园', cost: 28, guests: [6, 7], items: [
      F('flowers', 'flowers', '花丛', 76, 96, 18), F('mailbox', 'mailbox', '信箱', 7, 82, 10), F('bench', 'bench', '长椅', 28, 77, 20),
      F('tree', 'tree', '大树', 87, 77, 24), F('fountain', 'fountain', '喷泉', 52, 86, 24), F('lighthouse', 'lighthouse', '灯塔', 68, 74, 16)] }
  ];
  const STYLES = [{ id: 1, zh: '珊瑚贝壳' }, { id: 2, zh: '蓝色星空' }, { id: 3, zh: '蜂蜜糖果' }];

  // 一次出海能捡几个家具盲盒、多少珍珠
  const BOXES_PER_RUN = 3;
  const PEARLS_PER_RUN = 8;
  const RUN_SECONDS = 20;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const nat = (v, d = 0) => Number.isFinite(v) && v >= 0 ? Math.floor(v) : d;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  function newSave() {
    return { v: 2, pearls: 0, runs: 0, unlocked: ['living'], placed: {}, styles: {}, found: {}, creatures: ['crab', 'seahorse', 'clownfish', 'turtle'], muted: false, chinese: true };
  }
  const keyOf = (room, id) => room + '.' + id;
  const roomIndex = id => ROOMS.findIndex(r => r.id === id);
  const roomOf = id => ROOMS[roomIndex(id)];
  // 还没搬回来的家具（只算已经解锁的房间）
  function unownedFurn(save) {
    const list = [];
    for (const r of ROOMS) if (save.unlocked.includes(r.id)) for (const f of r.items) if (!own(save.found, keyOf(r.id, f.id))) list.push({ room: r.id, id: f.id });
    return list;
  }
  // 开一个盲盒：还有缺的家具就给家具，全齐了折算成珍珠。
  function openBox(save, rng) {
    const left = unownedFurn(save);
    if (!left.length) { save.pearls += 4; return { kind: 'pearls', n: 4 }; }
    const pick = left[Math.floor((rng ? rng() : Math.random()) * left.length) % left.length];
    save.found[keyOf(pick.room, pick.id)] = 1;
    return { kind: 'furn', room: pick.room, id: pick.id };
  }
  function finishRun(save, got) {
    save.runs++;
    save.pearls += Math.max(0, nat(got && got.pearls));
    const boxes = [];
    for (let i = 0; i < (got && got.boxes ? got.boxes : 0); i++) boxes.push(openBox(save, got.rng));
    return boxes;
  }
  function canBuild(save, roomId) {
    const r = roomOf(roomId);
    if (!r || save.unlocked.includes(roomId)) return { ok: false, reason: 'have' };
    if (save.pearls < r.cost) return { ok: false, reason: 'poor', need: r.cost - save.pearls };
    return { ok: true };
  }
  function buildRoom(save, roomId) {
    const c = canBuild(save, roomId); if (!c.ok) return c;
    const r = roomOf(roomId); save.pearls -= r.cost; save.unlocked.push(roomId);
    for (const gi of r.guests) { const g = GUESTS[gi]; if (!save.creatures.includes(g)) save.creatures.push(g); }
    return { ok: true, guests: r.guests.map(i => GUESTS[i]) };
  }
  // 把家具摆进房间（默认位置），也记住已拥有的款式
  function place(save, roomId, id) {
    if (!save.unlocked.includes(roomId)) return { ok: false, reason: 'locked' };
    const k = keyOf(roomId, id);
    if (!own(save.found, k)) return { ok: false, reason: 'notfound' };
    const s = save.styles[k] || 1; save.styles[k] = s;
    save.placed[k] = { room: roomId, id, x: null, y: null };   // null = 用默认位
    return { ok: true, style: s };
  }
  // 点已摆好的家具：换款式（1→2→3→1），并记住位置
  function restyle(save, roomId, id) {
    const k = keyOf(roomId, id); const cur = save.styles[k] || 1;
    save.styles[k] = cur % 3 + 1; return save.styles[k];
  }
  function move(save, roomId, id, x, y) {
    const k = keyOf(roomId, id); if (!save.placed[k]) return false;
    save.placed[k].x = Math.round(clamp(x, 6, 94)); save.placed[k].y = Math.round(clamp(y, 28, 97)); return true;
  }
  function placedIn(save, roomId) {
    return roomOf(roomId).items.filter(f => own(save.placed, keyOf(roomId, f.id)));
  }
  function roomNeat(save, roomId) { return placedIn(save, roomId).length === roomOf(roomId).items.length; }
  function creaturesIn(save, roomId) {
    const r = roomOf(roomId); return r.guests.map(i => GUESTS[i]).filter(g => save.creatures.includes(g));
  }
  function loadSave(raw) {
    const s = newSave();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
    s.pearls = Math.min(99999, nat(raw.pearls)); s.runs = Math.min(99999, nat(raw.runs));
    s.muted = !!raw.muted; s.chinese = raw.chinese !== false;
    if (Array.isArray(raw.unlocked)) {
      s.unlocked = ROOMS.map(r => r.id).filter(id => id === 'living' || raw.unlocked.includes(id));
      if (!s.unlocked.includes('living')) s.unlocked.unshift('living');
    }
    for (const k of Object.keys(raw.found || {})) {
      const [rid, fid] = k.split('.'); const r = roomOf(rid);
      if (r && r.items.some(f => f.id === fid) && s.unlocked.includes(rid)) s.found[k] = 1;
    }
    for (const k of Object.keys(raw.placed || {})) {
      const [rid, fid] = k.split('.'); const p = raw.placed[k];
      if (own(s.found, k) && p && typeof p === 'object') s.placed[k] = { room: rid, id: fid, x: Number.isFinite(p.x) ? p.x : null, y: Number.isFinite(p.y) ? p.y : null };
    }
    for (const k of Object.keys(raw.styles || {})) if (own(s.found, k)) s.styles[k] = clamp(nat(raw.styles[k], 1), 1, 3) || 1;
    // 海洋朋友按解锁房间补齐（老存档也能对上）
    s.creatures = [];
    for (const r of ROOMS) if (s.unlocked.includes(r.id)) for (const gi of r.guests) { const g = GUESTS[gi]; if (!s.creatures.includes(g)) s.creatures.push(g); }
    return s;
  }
  // 顶部黄色引导：现在该干嘛
  function goal(save) {
    for (const r of ROOMS) if (!save.unlocked.includes(r.id)) { const left = r.cost - save.pearls; return { kind: 'build', room: r.id, left, text: left > 0 ? `出海捡珍珠，攒够 ${r.cost} 颗造${r.zh}` : `点泡泡，造${r.zh}！` }; }
    for (const r of ROOMS) {
      const un = r.items.filter(f => !own(save.found, keyOf(r.id, f.id)));
      if (un.length) { const all = un.every(f => own(save.placed, keyOf(r.id, f.id))); if (!all) return { kind: 'find', room: r.id, text: `出海找${un[0].zh}，搬回${r.zh}` }; }
      const notPlaced = r.items.find(f => own(save.found, keyOf(r.id, f.id)) && !own(save.placed, keyOf(r.id, f.id)));
      if (notPlaced) return { kind: 'place', room: r.id, text: `点开${r.zh}，把${notPlaced.zh}摆进去` };
    }
    return { kind: 'free', text: '全部布置好啦！开潜艇随便玩，点点海洋朋友' };
  }

  return { ROOMS, GUESTS, GUEST_ZH, STYLES, BOXES_PER_RUN, PEARLS_PER_RUN, RUN_SECONDS, newSave, loadSave, openBox, finishRun, canBuild, buildRoom, place, restyle, move, placedIn, roomNeat, creaturesIn, unownedFurn, roomOf, roomIndex, keyOf, goal };
});
