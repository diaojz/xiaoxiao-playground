// 海底大别墅 2 · 画面、手势和声音（规则都在 logic.js 的 window.UM2Rules 里）
(function () {
  'use strict';
  const R = window.UM2Rules, $ = s => document.querySelector(s);
  const QA = new URLSearchParams(location.search).has('qa');
  const SAVE_KEY = QA ? 'underwaterMansion2QASave' : 'underwaterMansion2Save';
  let save = load();
  function load() { try { return R.loadSave(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null')); } catch (e) { return R.newSave(); } }
  let saveTimer = 0;
  function persist() { clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }, 80); }
  function say(text, ms) { const t = $('#toast'); t.textContent = text; t.classList.add('show'); clearTimeout(say._t); say._t = setTimeout(() => t.classList.remove('show'), ms || 1800); }

  // ===== 声音 =====
  const sfxCache = {};
  function sfx(name, vol) {
    if (save.muted) return;
    try { const a = sfxCache[name] || (sfxCache[name] = new Audio('assets/sfx/' + name + '.m4a')); a.volume = vol == null ? .8 : vol; a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  }
  const voiceCache = {};
  function clip(key) {
    const dir = key.startsWith('zh_') ? 'zh-xiaoxiao' : 'en-ava';
    return voiceCache[key] || (voiceCache[key] = new Audio('assets/voice/' + dir + '/' + key + '.mp3'));
  }
  let speakQueue = [], speaking = false;
  function speak(key) {
    if (save.muted) return;
    const keys = ['en_' + key]; if (save.chinese) { const zh = 'zh_' + key; if (zhExists(zh)) keys.push(zh); }
    speakQueue = speakQueue.slice(0, 0).concat(keys);
    if (!speaking) nextSpeak();
  }
  // 中文配音不是每个词都有：试播失败就跳过这一条
  function zhExists(k) { return clip(k).play !== undefined; }
  function nextSpeak() {
    const k = speakQueue.shift();
    if (!k) { speaking = false; return; }
    speaking = true;
    const a = clip(k);
    const done = () => { speaking = false; nextSpeak(); };
    a.onended = done; a.onerror = done;
    try { a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { done(); }
    setTimeout(() => { if (speaking && a.paused) done(); }, 2200);
  }
  let bgm = null;
  function playBgm(which) {
    try {
      const src = 'assets/sfx/bgm_' + which + '.m4a';
      if (bgm && bgm._src === src) return;
      if (bgm) bgm.pause();
      bgm = new Audio(src); bgm._src = src; bgm.loop = true; bgm.volume = .35;
      if (!save.muted) { const p = bgm.play(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) {}
  }

  // ===== 画面切换 =====
  let screen = 'home';
  function show(name) {
    screen = name;
    $('#home').hidden = name !== 'home';
    $('#room').hidden = name !== 'room';
    $('#sea').hidden = name !== 'sea';
    $('#back').hidden = name === 'home'; $('#hub').hidden = name !== 'home';
    document.body.dataset.screen = name;
    if (name === 'home') renderHome();
    if (name === 'room') renderRoom();
  }
  function updateHud() {
    $('#pearls').innerHTML = '<img src="assets/ui/coin.webp" alt="">' + save.pearls;
    $('#goal').textContent = R.goal(save).text;
    $('#mute').style.opacity = save.muted ? .45 : 1;
  }
  function bumpPearls() { const p = $('#pearls'); p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }

  // ===== 首页 =====
  $('#home').style.backgroundImage = 'url(' + __bg('assets/bg_start.webp') + ')';
  // __bg 只是把相对路径包一层，方便统一改（保持直接 URL）
  function __bg(u) { return u; }
  function renderHome() {
    updateHud();
    playBgm('home');
    const box = $('#rooms'); box.innerHTML = '';
    for (const r of R.ROOMS) {
      const unlocked = save.unlocked.includes(r.id);
      const el = document.createElement('button');
      el.className = 'rc' + (unlocked ? '' : ' locked') + (!unlocked && R.canBuild(save, r.id).ok ? ' can' : '');
      el.style.backgroundImage = 'url(assets/room_' + r.id + '.webp)';
      el.dataset.room = r.id;
      if (unlocked) {
        const allPlaced = R.roomNeat(save, r.id);
        el.innerHTML = '<b>' + r.zh + '</b>' + (allPlaced ? '<span class="dot"></span>' : '');
      } else {
        const c = R.canBuild(save, r.id);
        el.innerHTML = '<span class="lock"><img src="assets/ui/' + (c.ok ? 'bubble' : 'key') + '.webp" alt="">' + (c.ok ? '点我造' + r.zh + '！' : r.zh + ' · 还要 ' + c.need + ' 颗珍珠') + '</span>';
      }
      el.addEventListener('click', () => openRoomCard(r.id));
      box.appendChild(el);
    }
  }
  function openRoomCard(id) {
    if (save.unlocked.includes(id)) { sfx('tap'); speak('room_' + id); currentRoom = R.roomIndex(id); show('room'); return; }
    const res = R.buildRoom(save, id);
    if (!res.ok) { sfx('wrong'); say('还差 ' + res.need + ' 颗珍珠，先出海捡吧', 1800); const d = $('#dive'); d.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 500 }); return; }
    sfx('fanfare'); speak('newroom'); bumpPearls(); persist();
    renderHome();
    const card = document.querySelector('.rc[data-room="' + id + '"]'); if (card) card.classList.add('pulse');
    say('造好' + R.roomOf(id).zh + '啦！新朋友搬进来了', 2400);
  }

  // ===== 房间 =====
  let currentRoom = 0;
  function furnImg(room, id, style) { return 'assets/furn/' + room + '_' + id + '_' + style + '.webp'; }
  function renderRoom() {
    updateHud();
    playBgm('home');
    const r = R.ROOMS[currentRoom];
    $('#roomBg').style.backgroundImage = 'url(assets/room_' + r.id + '.webp)';
    $('#roomBox').style.backgroundImage = 'url(assets/room_' + r.id + '.webp)';
    $('#roomName b').textContent = r.zh;
    const unlocked = save.unlocked;
    $('#prev').disabled = currentRoom <= 0; $('#next').disabled = currentRoom >= R.ROOMS.length - 1 || !unlocked.includes(R.ROOMS[currentRoom + 1].id);
    renderFurn(); renderShelf(); renderCreatures();
  }
  function renderFurn() {
    const r = R.ROOMS[currentRoom], box = $('#furn'); box.innerHTML = '';
    for (const f of r.items) {
      const k = R.keyOf(r.id, f.id); if (!save.placed[k]) continue;
      const p = save.placed[k], style = save.styles[k] || 1;
      const el = document.createElement('div');
      el.className = 'f' + (f.wall ? ' wall' : ''); el.dataset.id = f.id;
      const x = p.x == null ? f.x : p.x, y = p.y == null ? f.y : p.y;
      el.style.left = x + '%'; el.style.top = y + '%'; el.style.width = f.w + '%';
      el.innerHTML = '<img src="' + furnImg(r.id, f.id, style) + '" alt="' + f.zh + '">';
      bindFurnDrag(el, r, f);
      box.appendChild(el);
    }
  }
  function renderShelf() {
    const r = R.ROOMS[currentRoom], sh = $('#shelf'); sh.innerHTML = '';
    for (const f of r.items) {
      const k = R.keyOf(r.id, f.id), found = save.found[k], placed = !!save.placed[k];
      const style = save.styles[k] || 1;
      const el = document.createElement('button');
      el.className = 'it ' + (placed ? 'placed' : found ? 'can' : 'miss'); el.dataset.id = f.id;
      const src = found ? furnImg(r.id, f.id, style) : furnImg(r.id, f.id, 1);
      el.innerHTML = '<div class="pic"><img src="' + src + '" alt=""></div><div class="tag">' + (found ? f.zh : '?') + '</div>';
      el.addEventListener('click', () => {
        if (!save.found[k]) { sfx('wrong'); say(f.zh + ' 还在海里，开潜艇去找吧', 1600); return; }
        if (!save.placed[k]) {
          R.place(save, r.id, f.id); persist(); sfx('place'); speak('f_' + f.id);
          renderFurn(); renderShelf(); updateHud();
          const node = document.querySelector('.f[data-id="' + f.id + '"]'); if (node) node.classList.add('drop');
          say(f.zh + ' 摆好啦！', 1400);
          if (R.roomNeat(save, r.id)) { setTimeout(() => { sfx('fanfare'); speak('great'); say(r.zh + ' 全部布置满啦！', 2200); }, 500); }
        } else {
          // 再点一次货架卡片：把家具收回、可以重新摆（方便孩子重来）
          delete save.placed[k]; persist(); sfx('swish'); renderFurn(); renderShelf(); updateHud();
        }
      });
      sh.appendChild(el);
    }
  }
  function bindFurnDrag(el, r, f) {
    let dragging = false, moved = false, sx = 0, sy = 0;
    el.addEventListener('pointerdown', e => {
      dragging = true; moved = false; sx = e.clientX; sy = e.clientY;
      el.setPointerCapture(e.pointerId); el.classList.add('drag');
    });
    el.addEventListener('pointermove', e => {
      if (!dragging) return;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 8) moved = true;
      if (!moved) return;
      const box = $('#roomBox').getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width * 100, y = (e.clientY - box.top) / box.height * 100;
      el.style.left = Math.max(6, Math.min(94, x)) + '%'; el.style.top = Math.max(28, Math.min(97, y)) + '%';
    });
    const up = e => {
      if (!dragging) return; dragging = false; el.classList.remove('drag');
      if (moved) {
        const box = $('#roomBox').getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width * 100, y = (e.clientY - box.top) / box.height * 100;
        R.move(save, r.id, f.id, x, y); persist(); sfx('place');
        el.classList.remove('drop'); void el.offsetWidth; el.classList.add('drop');
      } else {
        // 点一下：换款式
        const s = R.restyle(save, r.id, f.id); persist(); sfx('pop'); speak('f_' + f.id);
        el.querySelector('img').src = furnImg(r.id, f.id, s);
        renderShelf(); say(f.zh + ' · ' + R.STYLES[s - 1].zh, 1200);
      }
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  // 海洋朋友：在房间里飘来飘去，点它会开心地去找家具玩 + 冒泡泡
  let creatures = [];
  function renderCreatures() {
    const box = $('#roomBox');
    box.querySelectorAll('.crt').forEach(n => n.remove());
    creatures = [];
    const list = R.creaturesIn(save, R.ROOMS[currentRoom].id);
    list.forEach((g, i) => {
      const el = document.createElement('button');
      el.className = 'crt'; el.dataset.guest = g;
      el.innerHTML = '<img src="assets/guests/' + g + '.webp" alt="">';
      const x = 16 + (i * 23) % 68, y = 34 + (i * 17) % 38;
      el.style.left = x + '%'; el.style.top = y + '%';
      el.style.animationDelay = (-i * 0.7) + 's';
      el._x = x; el._y = y; el._tx = x; el._ty = y; el._g = g;
      el.addEventListener('click', () => pokeCreature(el));
      box.appendChild(el); creatures.push(el);
      // 慢悠悠换成新的目标点
      el._timer = setInterval(() => {
        if (el._busy || screen !== 'room') return;
        el._tx = 10 + Math.random() * 74; el._ty = 34 + Math.random() * 44;
        el.style.transition = 'left 3.4s ease-in-out, top 3.4s ease-in-out';
        el.style.left = el._tx + '%'; el.style.top = el._ty + '%';
      }, 3200 + i * 400);
    });
  }
  function pokeCreature(el) {
    el._busy = true; el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
    sfx('pop'); speak('hello');
    bubbleAt(el);
    say(R.GUEST_ZH[el._g] + ' 好开心！', 1200);
    setTimeout(() => { el._busy = false; }, 1000);
  }
  function bubbleAt(el) {
    const box = $('#roomBox');
    for (let i = 0; i < 4; i++) {
      const b = document.createElement('i'); b.className = 'bub';
      const size = 16 + Math.random() * 20;
      b.style.width = b.style.height = size + 'px';
      b.style.left = 'calc(' + el.style.left + ' + ' + (20 + Math.random() * 60) + '%)';
      b.style.top = 'calc(' + el.style.top + ' + 30%)';
      b.style.setProperty('--dx', ((Math.random() - .5) * 60) + 'px');
      b.style.animationDelay = (i * 0.08) + 's';
      box.appendChild(b); setTimeout(() => b.remove(), 1600);
    }
  }
  $('#prev').addEventListener('click', () => { if (currentRoom > 0) { currentRoom--; sfx('tap'); speak('room_' + R.ROOMS[currentRoom].id); renderRoom(); } });
  $('#next').addEventListener('click', () => { const n = currentRoom + 1; if (n < R.ROOMS.length && save.unlocked.includes(R.ROOMS[n].id)) { currentRoom = n; sfx('tap'); speak('room_' + R.ROOMS[n].id); renderRoom(); } });
  $('#back').addEventListener('click', () => { sfx('tap'); show('home'); });
  $('#mute').addEventListener('click', () => { save.muted = !save.muted; if (bgm) save.muted ? bgm.pause() : bgm.play().catch(() => {}); persist(); updateHud(); });
  $('#dive').addEventListener('click', () => startSea());

  // ===== 出海：潜艇小游戏 =====
  const cv = $('#seaCv'), ctx = cv.getContext('2d');
  const bgImg = new Image(); bgImg.src = 'assets/bg_bubble.webp';
  const guestImgs = {}; R.GUESTS.forEach(g => { const im = new Image(); im.src = 'assets/guests/' + g + '.webp'; guestImgs[g] = im; });
  const boxImg = new Image(); boxImg.src = 'assets/ui/gift.webp';
  let sea = null;
  function startSea() {
    show('sea'); playBgm('work');
    sfx('swish');
    resizeSea();
    sea = {
      t: 0, dur: R.RUN_SECONDS, sub: { x: cv.clientWidth / 2, y: cv.clientHeight * .68, r: 54, vx: 0, vy: 0, tilt: 0 },
      target: null, items: [], guests: [], pearls: 0, boxes: 0, boxesLeft: R.BOXES_PER_RUN,
      spawnP: 0, spawnB: 0.8, bubbles: [], bubblesHit: {}, done: false, flash: 0, shake: 0
    };
    // 背景装饰：海洋朋友游过去
    for (let i = 0; i < 5; i++) {
      const g = R.GUESTS[Math.floor(Math.random() * R.GUESTS.length)];
      sea.guests.push({ g, x: Math.random() * cv.clientWidth, y: .2 + Math.random() * .45, v: 30 + Math.random() * 40, s: 70 + Math.random() * 60, ph: Math.random() * 6 });
    }
    // 慢泡泡障碍
    for (let i = 0; i < 6; i++) sea.bubbles.push({ x: Math.random(), y: 1 + Math.random() * 1.4, r: 26 + Math.random() * 28, vy: .08 + Math.random() * .08, dx: Math.random() * 6 });
    $('#seaBack').hidden = true; $('#result').hidden = true;
    $('#seaTip').textContent = '拖动潜艇，捡珍珠和礼物盒！';
    lastSea = performance.now();
    requestAnimationFrame(seaLoop);
  }
  let lastSea = 0;
  function resizeSea() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', () => { if (screen === 'sea') resizeSea(); });
  function ptr(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  cv.addEventListener('pointerdown', e => { if (!sea || sea.done) return; sea.target = ptr(e); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!sea || sea.done || !sea.target) return; sea.target = ptr(e); });
  cv.addEventListener('pointerup', () => { if (sea) sea.target = null; });
  cv.addEventListener('pointercancel', () => { if (sea) sea.target = null; });
  function spawnItem() {
    const W = cv.clientWidth;
    const isBox = sea.boxesLeft > 0 && sea.t > 1.5 && (Math.random() < .35 || sea.t > sea.dur - 7);
    if (isBox) sea.boxesLeft--;
    const x = 60 + Math.random() * Math.max(40, W - 120);
    sea.items.push({ kind: isBox ? 'box' : 'pearl', x, y: -50, r: isBox ? 40 : 26, vy: isBox ? 70 : 95, ph: Math.random() * 6, t: 0 });
  }
  function seaLoop(now) {
    if (!sea || screen !== 'sea') return;
    const dt = Math.min(.05, (now - lastSea) / 1000); lastSea = now;
    if (!sea.done) sea.t += dt;
    const W = cv.clientWidth, H = cv.clientHeight, S = sea.sub;
    // 计时结束
    if (sea.t >= sea.dur && !sea.done) endSea();
    // 潜艇移动（跟手，带一点缓动）
    if (sea.target) {
      const dx = sea.target.x - S.x, dy = sea.target.y - S.y;
      S.vx += (dx * 6 - S.vx) * Math.min(1, dt * 10); S.vy += (dy * 6 - S.vy) * Math.min(1, dt * 10);
    } else { S.vx *= 0.9; S.vy *= 0.9; }
    S.x = Math.max(S.r, Math.min(W - S.r, S.x + S.vx * dt)); S.y = Math.max(110, Math.min(H - S.r - 10, S.y + S.vy * dt));
    S.tilt += ((S.vx / 300) * .35 - S.tilt) * Math.min(1, dt * 8);
    // 刷新物品
    sea.spawnP -= dt;
    if (sea.spawnP <= 0 && !sea.done) { spawnItem(); sea.spawnP = .55 + Math.random() * .25; }
    // 物品下落
    for (const it of sea.items) { it.t += dt; it.y += it.vy * dt; it.x += Math.sin(it.t * 2 + it.ph) * 24 * dt; if (it.y > H + 60) it.dead = true; }
    // 碰撞：甜甜圈一样，吃到就收
    if (!sea.done) for (const it of sea.items) {
      if (it.dead) continue;
      const d = Math.hypot(it.x - S.x, it.y - S.y);
      if (d < S.r + it.r * .8) {
        it.dead = true; sfx(it.kind === 'box' ? 'star' : 'coin');
        if (it.kind === 'box') { sea.boxes++; sea.flash = .3; burst(it.x, it.y, 12); }
        else { sea.pearls++; burst(it.x, it.y, 6); }
      }
    }
    sea.items = sea.items.filter(i => !i.dead);
    // 泡泡障碍：碰到晃一下、慢一下，不扣分
    for (const b of sea.bubbles) {
      b.y -= b.vy * dt; b.x = b.x + Math.sin(now / 1000 * 1.3 + b.dx) * .0008;
      if (b.y < -.1 || b.x < 0 || b.x > 1) { b.y = 1.1 + Math.random() * .2; b.x = .05 + Math.random() * .9; }
      const bx = b.x * W, by = b.y * H;
      if (!sea.done && !sea.bubblesHit[b] && Math.hypot(bx - S.x, by - S.y) < b.r + S.r * .8) {
        sea.bubblesHit[b] = 1; sea.shake = .35; sea.flash = -.2; sfx('pop', .6);
        S.vx = (S.x - bx) * 6; S.vy = (S.y - by) * 6;
        setTimeout(() => { delete sea.bubblesHit[b]; }, 900);
      }
    }
    for (const g of sea.guests) { g.x -= g.v * dt; if (g.x < -120) { g.x = W + 120; g.g = R.GUESTS[Math.floor(Math.random() * R.GUESTS.length)]; } }
    sea.flash = Math.max(0, sea.flash - dt); sea.shake = Math.max(0, sea.shake - dt);
    drawSea(now);
    $('#seaBar i').style.width = Math.max(0, 100 - sea.t / sea.dur * 100).toFixed(1) + '%';
    requestAnimationFrame(seaLoop);
  }
  function burst(x, y, n) {
    if (!sea) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 140;
      sea.items.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 6, t: 0, life: .5, dead: false });
    }
  }
  // 字体与画图
  function drawSea(now) {
    const W = cv.clientWidth, H = cv.clientHeight, S = sea.sub;
    ctx.save();
    if (sea.shake > 0) ctx.translate((Math.random() - .5) * 14 * sea.shake * 3, (Math.random() - .5) * 14 * sea.shake * 3);
    if (bgImg.complete && bgImg.naturalWidth) {
      const s = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
      const dw = bgImg.naturalWidth * s, dh = bgImg.naturalHeight * s;
      ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) * .6, dw, dh);
    } else { ctx.fillStyle = '#17b5c8'; ctx.fillRect(0, 0, W, H); }
    // 朋友游过去
    for (const g of sea.guests) {
      const im = guestImgs[g.g]; if (!im.complete || !im.naturalWidth) continue;
      ctx.save(); ctx.globalAlpha = .85; ctx.translate(g.x, g.y * H + Math.sin(now / 700 + g.ph) * 10);
      ctx.drawImage(im, -g.s / 2, -g.s / 2, g.s, g.s); ctx.restore();
    }
    // 泡泡障碍
    for (const b of sea.bubbles) {
      const bx = b.x * W, by = b.y * H;
      ctx.save(); ctx.strokeStyle = '#ffffffcc'; ctx.fillStyle = '#ffffff2e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(bx, by, b.r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffffaa'; ctx.beginPath(); ctx.arc(bx - b.r * .35, by - b.r * .35, b.r * .18, 0, 7); ctx.fill();
      ctx.restore();
    }
    // 物品
    for (const it of sea.items) {
      if (it.kind === 'spark') {
        it.x += it.vx * .016; it.y += it.vy * .016; it.vy += 200 * .016; it.life -= .016;
        ctx.save(); ctx.globalAlpha = Math.max(0, it.life * 2); ctx.fillStyle = '#fff3a6';
        ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, 7); ctx.fill(); ctx.restore(); continue;
      }
      if (it.kind === 'box') {
        const bob = Math.sin(it.t * 4 + it.ph) * 4;
        ctx.save(); ctx.translate(it.x, it.y + bob);
        ctx.shadowColor = '#ffd35caa'; ctx.shadowBlur = 24;
        if (boxImg.complete && boxImg.naturalWidth) ctx.drawImage(boxImg, -46, -46, 92, 92);
        else { ctx.fillStyle = '#ffd35c'; ctx.beginPath(); ctx.roundRect(-40, -40, 80, 80, 18); ctx.fill(); }
        ctx.restore(); continue;
      }
      // 珍珠
      const bob = Math.sin(it.t * 4 + it.ph) * 3;
      ctx.save(); ctx.translate(it.x, it.y + bob);
      const grd = ctx.createRadialGradient(-8, -8, 4, 0, 0, 30);
      grd.addColorStop(0, '#ffffff'); grd.addColorStop(.5, '#d9f4ff'); grd.addColorStop(1, '#8fd4ee');
      ctx.fillStyle = grd; ctx.shadowColor = '#ffffff99'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill();
      ctx.restore();
    }
    // 潜艇
    drawSub(S.x, S.y, S.r, S.tilt, now);
    ctx.restore();
    if (sea.flash > 0) { ctx.fillStyle = 'rgba(255,244,170,' + (sea.flash * 1.2) + ')'; ctx.fillRect(0, 0, W, H); }
    if (sea.flash < 0) { ctx.fillStyle = 'rgba(10,90,120,' + (-sea.flash) + ')'; ctx.fillRect(0, 0, W, H); }
  }
  function drawSub(x, y, r, tilt, now) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
    const sc = r / 54; ctx.scale(sc, sc);
    // 螺旋桨尾
    ctx.save(); ctx.translate(-78, 0); const a = now / 40; ctx.rotate(a);
    ctx.fillStyle = '#ff9b3d'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 26, 0, 0, 7); ctx.fill(); ctx.restore();
    // 尾翼
    ctx.fillStyle = '#f08a2e'; ctx.beginPath(); ctx.moveTo(-50, -6); ctx.lineTo(-78, -26); ctx.lineTo(-78, 26); ctx.lineTo(-50, 6); ctx.closePath(); ctx.fill();
    // 船身
    const grd = ctx.createLinearGradient(0, -40, 0, 44);
    grd.addColorStop(0, '#ffe27a'); grd.addColorStop(1, '#ffb23d');
    ctx.fillStyle = grd; ctx.strokeStyle = '#d97a1c'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, 2, 62, 40, 0, 0, 7); ctx.fill(); ctx.stroke();
    // 玻璃罩
    ctx.fillStyle = '#b9f1ff'; ctx.strokeStyle = '#2f9fc0'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -14, 30, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8fe3ff'; ctx.beginPath(); ctx.arc(0, -40, 26, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 小螃蟹司机
    const im = guestImgs.crab;
    if (im && im.complete && im.naturalWidth) ctx.drawImage(im, -17, -38, 34, 34);
    // 铆钉和灯
    ctx.fillStyle = '#fff6c9'; for (const [dx, dy] of [[-38, 12], [38, 12], [0, 26]]) { ctx.beginPath(); ctx.arc(dx, dy, 5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#e8fbff'; ctx.beginPath(); ctx.arc(44, -6, 11, 0, 7); ctx.fill(); ctx.strokeStyle = '#2f9fc0'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
  }
  function endSea() {
    sea.done = true;
    const got = { pearls: sea.pearls, boxes: sea.boxes };
    const res = R.finishRun(save, got); persist();
    sfx('fanfare');
    const itemBox = $('#resultItems'); itemBox.innerHTML = '';
    if (got.pearls) itemBox.insertAdjacentHTML('beforeend', '<div class="rit"><img src="assets/ui/coin.webp" alt=""><span>+' + got.pearls + ' 珍珠</span></div>');
    for (const b of res) {
      if (b.kind === 'furn') {
        const f = R.roomOf(b.room).items.find(x => x.id === b.id);
        itemBox.insertAdjacentHTML('beforeend', '<div class="rit"><img src="' + furnImg(b.room, b.id, 1) + '" alt=""><span>' + f.zh + '</span></div>');
      } else itemBox.insertAdjacentHTML('beforeend', '<div class="rit"><img src="assets/ui/coin.webp" alt=""><span>+' + b.n + ' 珍珠</span></div>');
    }
    if (!itemBox.children.length) itemBox.innerHTML = '<div class="rit"><img src="assets/ui/bubble.webp" alt=""><span>下次加油</span></div>';
    $('#resultTitle').textContent = got.boxes || got.pearls ? '满载而归！' : '海洋之旅结束';
    $('#seaBack').hidden = false;
    $('#result').hidden = false;
    if (got.boxes) setTimeout(() => speak('wow'), 400); else setTimeout(() => speak('great'), 400);
  }
  $('#resultGo').addEventListener('click', () => { sfx('tap'); $('#result').hidden = true; show('home'); });
  $('#seaBack').addEventListener('click', () => { if (sea && !sea.done) endSea(); else show('home'); });

  // ===== 启动 =====
  window.__um2QA = { get save() { return save; }, state: () => save, rules: R, show, startSea, endSea, get sea() { return sea; } };
  if (QA) { /* QA 用独立存档，方便重复跑 */ }
  show('home');
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); else if (screen === 'home') renderHome(); });
})();
