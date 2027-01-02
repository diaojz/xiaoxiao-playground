/* 海底大别墅 · 画面、声音和手势。规则都在 logic.js（window.UMRules）。 */
(() => {
  'use strict';
  const R = window.UMRules;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const QA = /[?&]qa\b/.test(location.search);
  const saveKey = QA ? 'underwaterMansionQASave' : 'underwaterMansionSave';
  const now = () => Date.now();
  let save;
  try { save = R.loadSave(JSON.parse(localStorage.getItem(saveKey))); } catch (_) { save = R.newSave(); }
  const persist = () => { try { localStorage.setItem(saveKey, JSON.stringify(save)); } catch (_) {} };

  let scene = 'out', running = false, lastMade = 'gift', chestOpenedAt = 0, fever = null, drag = null, justDragged = 0;
  let homeGreeted = false, lastChest = null, lastDino = null, lastFever = null;
  const BG = { out: 'bg_outside.webp', make: 'bg_workshop.webp', shop: 'bg_shop.webp', home: 'bg_room.webp' };
  const guestWidth = { octopus: 17, turtle: 16, seal: 18, crab: 19, penguin: 14, puffer: 19 };
  const lvNum = () => R.levelOf(save.sold).n;
  const kidSrc = () => (window.KidAvatar ? KidAvatar.url('../assets/kid/kid_front.webp') : '../assets/kid/kid_front.webp');
  const pic = (id, cls = '') => `<img src="assets/items/${id}.webp" alt="" class="${cls}">`;
  const rng = Math.random;
  const world = $('#world'), stage = $('#stage'), objs = $('#objs'), panelInner = $('#panelInner');

  // ===== 声音：配音一条声道（英文→中文），音效小池子，背景音乐一条循环 =====
  const voice = new Audio();
  let voiceRun = 0, voiceTimer = 0;
  const sfxPool = {};
  function sfx(name, vol = .55, rate = 1) {
    if (save.muted) return;
    try {
      const pool = sfxPool[name] || (sfxPool[name] = []);
      let a = pool.find(x => x.paused || x.ended);
      if (!a && pool.length < 3) { a = new Audio(`assets/sfx/${name}.wav`); pool.push(a); }
      if (!a) a = pool[0];
      a.currentTime = 0; a.volume = vol; a.playbackRate = rate;
      a.play().catch(() => {});
    } catch (_) {}
  }
  const bgm = new Audio('assets/sfx/bgm.wav');
  bgm.loop = true; bgm.volume = .26; bgm.preload = 'auto';
  let bgmStarted = false;
  function startBgm() { if (bgmStarted) return; bgmStarted = true; if (!save.muted) bgm.play().catch(() => {}); }
  function duck(on) { bgm.volume = save.muted ? 0 : (on ? .09 : .26); }
  function applyMute() { if (save.muted) { bgm.pause(); voice.pause(); } else if (bgmStarted) bgm.play().catch(() => {}); }

  function voiceUrls(id) {
    const en = `assets/voice/en-ava/en_${id}.mp3`, zh = `assets/voice/zh-xiaoxiao/zh_${id}.mp3`;
    if (!save.english) return [zh];
    return save.enFirst ? [en, zh] : [zh, en];
  }
  function showWord(pair) {
    const w = $('#word');
    w.querySelector('.en').textContent = pair[0];
    w.querySelector('.zh').textContent = pair[1];
    w.classList.remove('on'); void w.offsetWidth; w.classList.add('on');
  }
  // 说一个词或一句话：先显示中英文，再按设置念（英文 → 停顿 → 中文）。
  function say(id, opts = {}) {
    const pair = R.WORDS[id] || R.PHRASES[id];
    if (!pair) return;
    showWord(pair);
    if (R.WORDS[id] && !save.book[id]) { save.book[id] = 1; persist(); }
    const run = ++voiceRun; voice.pause(); clearTimeout(voiceTimer);
    if (save.muted || opts.silent) return;
    const urls = voiceUrls(id); let i = 0;
    const next = () => {
      if (run !== voiceRun || save.muted) { duck(false); return; }
      if (i >= urls.length) { duck(false); return; }
      duck(true);
      voice.src = urls[i++];
      voice.onended = () => { voiceTimer = setTimeout(next, 430); };
      voice.onerror = () => { voiceTimer = setTimeout(next, 80); };
      voice.play().catch(() => { duck(false); });
    };
    next();
  }

  let toastT = 0;
  function toast(msg, ms = 2200) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms);
  }
  function noteAt(el, text) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    const n = document.createElement('div'); n.className = 'note'; n.textContent = text;
    n.style.left = (r.left + r.width / 2) + 'px'; n.style.top = (r.top + r.height * .25) + 'px';
    n.style.transform = 'translate(-50%,0)';
    document.body.append(n); setTimeout(() => n.remove(), 950);
  }
  // 一小把彩带从某个位置炸开：手作成功、卖出、完成主线任务时用。
  function burstAt(rect) {
    if (!rect) return;
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const cols = ['#ffc54a', '#ff7f8a', '#7fe3e0', '#a8e38f', '#c9a7ff', '#fff3a0'];
    for (let i = 0; i < 14; i++) {
      const sp = document.createElement('i');
      sp.style.cssText = `position:fixed;z-index:36;top:${cy}px;left:${cx}px;width:10px;height:14px;border-radius:3px;background:${cols[i % cols.length]};pointer-events:none`;
      document.body.append(sp);
      const ang = (Math.PI * 2 * i) / 14, d = 70 + Math.random() * 90;
      sp.animate([
        { transform: 'translate(-50%,-50%) scale(.4) rotate(0)', opacity: 1 },
        { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d - 10}px) scale(1) rotate(${Math.random() * 360 - 180}deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${Math.cos(ang) * d * 1.1}px,${Math.sin(ang) * d * 1.1 + 70}px) scale(.6) rotate(${Math.random() * 540 - 270}deg)`, opacity: 0 }
      ], { duration: 800 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => sp.remove();
    }
  }
  // 做完一件事就报给主线任务；完成了发金币、弹提示、撒彩带。
  function taskEvent(ev, opt) {
    const r = R.taskCheck(save, ev, opt || {});
    if (!r) return false;
    sfx('levelup', .4, 1.2); sfx('coin', .45);
    toast(`✅ 任务完成：${r.done.text}  +${r.reward} 金币`, 1700);
    const qb = $('#quest').getBoundingClientRect();
    if (qb.width) burstAt(qb);
    if (r.allDone) setTimeout(() => toast('🎉 主线全部完成！接下来想做什么就做什么', 3200), 2600);
    return true;
  }
  // 让图片从 fromRect 飞到 toRect；cls=coinFly 时落袋叮一声。
  function flyTo(fromRect, toRect, src, cls = 'flyItem', count = 1) {
    for (let k = 0; k < count; k++) setTimeout(() => {
      const im = document.createElement('img'); im.src = src; im.alt = ''; im.className = cls;
      const size = cls === 'coinFly' ? 52 : 72;
      im.style.left = (fromRect.left + fromRect.width / 2 - size / 2) + 'px';
      im.style.top = (fromRect.top + fromRect.height / 2 - size / 2) + 'px';
      document.body.append(im);
      const dx = toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2);
      const dy = toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2);
      im.animate([
        { transform: 'translate(0,0) scale(.5)', opacity: 0 },
        { transform: `translate(${dx * .45}px,${Math.min(dy, -40) - 50}px) scale(1.15)`, opacity: 1, offset: .5 },
        { transform: `translate(${dx}px,${dy}px) scale(.35)`, opacity: .7 }
      ], { duration: 680 + k * 80, easing: 'cubic-bezier(.3,.7,.4,1)' }).onfinish = () => {
        im.remove();
        if (cls === 'coinFly') { sfx('coin', .32, 1 + k * .04); }
      };
    }, k * 75);
  }

  // ===== 世界舞台自适应：背景图 16:10，按舞台大小等比缩放居中，四周用模糊的同款背景补满 =====
  function layout() {
    const sr = stage.getBoundingClientRect(); if (!sr.width || !sr.height) return;
    // 世界永远和舞台一样宽：横屏时高度超出舞台，上下裁掉一点，画面铺满没有相框；
    // 竖屏时高度不够，上下用模糊的同款背景补满。物件坐标跟着同一张背景缩放，不会错位。
    // 横屏最多放大到舞台高的 1.16 倍（上下各裁掉约 7%），再宽就居中留一点模糊侧边；竖屏按宽度铺满。
    let h = Math.min(Math.round(sr.width / 1.6), Math.round(sr.height * 1.16));
    h = Math.max(200, h); const w = Math.round(h * 1.6);
    world.style.width = w + 'px'; world.style.height = h + 'px';
    world.style.setProperty('--u', (w / 100) + 'px');
    world.classList.toggle('bleed', w >= sr.width - 2);
  }
  new ResizeObserver(layout).observe(stage);
  window.addEventListener('resize', () => {
    if (drag) { drag = null; }
    if (fever) { endFeverGame(); }
    layout(); if (running) renderWorld();
  });

  function buildAmbient() {
    let h = '';
    for (let i = 0; i < 11; i++) h += `<i class="bub" style="left:${(4 + Math.random() * 92).toFixed(1)}%;--sz:${(8 + Math.random() * 26).toFixed(0)}px;--d:${(7 + Math.random() * 9).toFixed(1)}s;--delay:-${(Math.random() * 12).toFixed(1)}s"></i>`;
    $('#ambient').innerHTML = h;
  }

  // ===== 顶栏 & 场景条 =====
  function renderHud() {
    $('#coinNum').textContent = save.coins;
    const info = R.levelInfo(save.sold);
    $('#lvName').textContent = `Lv.${info.level} ${info.cur.name}`;
    $('#lvPerk').textContent = info.next ? `再卖 ${info.remain} 件升级` : '最高级！';
    $('#lvBar').style.width = Math.round(info.progress * 100) + '%';
    const m = $('#muteBtn'); m.classList.toggle('off', save.muted); m.textContent = save.muted ? '🔇' : '🔊'; m.style.fontSize = '26px';
    $$('#tabs .tab').forEach(b => b.classList.toggle('on', b.dataset.scene === scene));
    renderTabsBadges();
  }
  function bumpCoins() {
    $('#coinNum').textContent = save.coins;
    const c = $('#coins'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  }
  function renderTabsBadges() {
    const t = now();
    const ready = {
      out: save.plots.some(p => p.s === 3) || R.chestReady(save, t) || R.dinoReady(save, t),
      make: R.RECIPE_ORDER.some(id => R.canCraft(save, id).ok),
      shop: save.guests.some(g => R.count(save, g.want) > 0),
      home: !R.goal(save).done && save.coins >= R.goal(save).price
    };
    $$('#tabs .tab').forEach(b => {
      const s = b.dataset.scene, on = !!ready[s] && s !== scene;
      b.classList.toggle('call', on);
      let dot = b.querySelector('.dot');
      if (on && !dot) { dot = document.createElement('span'); dot.className = 'dot'; dot.textContent = '!'; b.append(dot); }
      else if (!on && dot) dot.remove();
    });
  }

  // ===== 世界里的东西 =====
  const PLOT_X = [7.4, 18.2, 28.9];
  function gardenHtml(t) {
    let h = '';
    save.plots.forEach((p, i) => {
      let inner, hint, cls = '';
      if (p.s === 0) { inner = pic('seed', 'plant'); hint = '种'; }
      else if (p.s === 1) { inner = pic('seed', 'plant s1'); hint = '浇水'; }
      else if (p.s === 2) {
        const rem = Math.max(0, p.readyAt - t);
        inner = pic(p.k, 'plant s2') + `<i class="ring" style="--p:${Math.max(0, Math.min(1, 1 - rem / R.PLANT_MS)).toFixed(3)}"></i>`;
        hint = Math.ceil(rem / 1000) + '秒';
      } else { inner = pic(p.k, 'plant s3'); hint = '收'; cls = 'ready'; }
      h += `<button class="o plot ${cls}" data-act="plot" data-i="${i}" style="left:${PLOT_X[i]}%;top:63%;--w:12" aria-label="${R.WORDS[p.k][1]} ${hint}"><span class="hint">${hint}</span>${inner}</button>`;
    });
    // 宝箱：6 秒出现一次，点开掉 3 件宝贝，然后藏起来等下一次。
    const opened = chestOpenedAt && t - chestOpenedAt < 1400;
    if (opened) h += `<div class="o chest" style="left:61%;top:76%;--w:13">${pic('chest_open')}</div>`;
    else if (R.chestReady(save, t)) h += `<button class="o chest ready" data-act="chest" style="left:61%;top:76%;--w:13" aria-label="宝箱"><span class="hint">打开</span>${pic('chest')}</button>`;
    // 恐龙蛋窝
    if (lvNum() >= 2) {
      const e = save.egg;
      const img = e < 3 ? 'egg' : e < 5 ? 'egg_crack' : e === 5 ? 'dino' : 'dino_big';
      const ready = R.dinoReady(save, t);
      const hint = e < 5 ? `摸一摸 ${e}/5` : e === 5 ? '点一下' : ready ? '找宝贝！' : Math.ceil((save.dinoAt - t) / 1000) + '秒';
      h += `<button class="o egg ${ready ? 'ready' : ''}" data-act="egg" style="left:11.5%;top:38%;--w:10.5" aria-label="恐龙蛋 ${hint}"><span class="hint">${hint}</span>${pic(img)}</button>`;
    } else {
      h += `<button class="o egg locked" data-act="egg" style="left:11.5%;top:38%;--w:10.5" aria-label="恐龙蛋，2 级解锁"><span class="hint">2级</span>${pic('egg')}</button>`;
    }
    // 糖果狂欢帐篷
    if (lvNum() >= 3) {
      const ready = R.feverReady(save, t);
      const hint = ready ? '来玩！' : Math.ceil((save.feverAt - t) / 1000) + '秒';
      h += `<button class="o fever ${ready ? 'ready' : ''}" data-act="fever" style="left:84%;top:38%;--w:18" aria-label="糖果狂欢"><span class="hint">${hint}</span><span class="tentBadge">Candy Fever</span>${pic('cottoncandy')}</button>`;
    } else {
      h += `<button class="o fever locked" data-act="fever" style="left:84%;top:37%;--w:18" aria-label="糖果狂欢，3 级解锁"><span class="hint">3级</span><span class="tentBadge">Candy Fever</span>${pic('cottoncandy')}</button>`;
    }
    // 大别墅随等级变漂亮：2 级门口亮灯，3 级二楼闪光，4 级戴皇冠，5 级屋顶滑梯。
    const lv = lvNum();
    if (lv >= 2) h += `<div class="deco" style="left:60%;top:50%;width:calc(var(--u)*5.5);filter:drop-shadow(0 0 14px #ffe27a)"><img src="assets/items/lamp.webp" alt=""></div>`;
    if (lv >= 3) h += `<span class="spark" style="left:36%;top:26%">✨</span><span class="spark" style="left:63%;top:23%;animation-delay:.6s">✨</span>`;
    if (lv >= 4) h += `<div class="deco" style="left:48%;top:14.5%;width:calc(var(--u)*7)"><img src="assets/items/crown.webp" alt=""></div>`;
    if (lv >= 5) h += `<div class="deco" style="left:67%;top:29%;width:calc(var(--u)*11)"><img src="assets/items/slide.webp" alt=""></div>`;
    if (lv >= 4) h += `<span class="spark" style="left:22%;top:30%;animation-delay:.3s">🌟</span><span class="spark" style="left:78%;top:22%;animation-delay:1s">🌟</span>`;
    // 小主人
    h += `<div class="o kidSpot" style="left:48%;top:79%;--w:9.5"><img src="${kidSrc()}" alt="小主人"></div>`;
    // 点房子进屋、点摊子去小店
    h += `<button class="o tag" data-act="go" data-scene="home" style="left:48%;top:52%;--w:12" aria-label="进我的家"><span>🏠 进屋</span></button>`;
    h += `<button class="o tag" data-act="go" data-scene="shop" style="left:87%;top:70%;--w:12" aria-label="去小店"><span>🛒 小店</span></button>`;
    return h;
  }

  function makeHtml() {
    const kid = `<div class="o kidSpot" style="left:22%;top:76%;--w:10"><img src="${kidSrc()}" alt="小主人"></div>`;
    return kid + `<div class="o bubble2" style="left:51%;top:36%;--w:42">点下面一张卡片，马上做好一件宝贝！</div>`
      + `<div class="o deco" style="left:51%;top:60%;width:calc(var(--u)*16)"><img src="assets/items/${lastMade}.webp" alt=""></div>`;
  }

  function shopHtml() {
    const gs = save.guests; let h = '';
    gs.forEach((g, i) => {
      const two = gs.length > 1, x = two ? (i === 0 ? 33 : 67) : 50;
      const gw = guestWidth[g.who] || 16;
      h += `<div class="o guest" data-g="${i}" style="left:${x}%;top:54%;--w:${gw};animation-delay:-${i * 1.1}s"><img src="assets/items/${g.who}.webp" alt=""></div>`;
      const bub = g.trade
        ? `<span class="bubTxt">用</span>${pic(g.want, 'bi')}<span class="bubTxt">换</span>${pic(g.give, 'bi')}<span class="speaker">🔊</span>`
        : `<span class="bubTxt">买</span>${pic(g.want, 'bi')}<span class="price"><img src="assets/items/coin.webp" alt="">${g.price}</span><span class="speaker">🔊</span>`;
      // 气泡在客人头顶上方，尖角正对动物。
      h += `<button class="o bubble ${g.trade ? 'trade' : ''}" data-act="hearGuest" data-g="${i}" style="left:${x}%;top:${two ? 28.5 : 30}%;--w:${two ? 29 : 34}" aria-label="再听一次订单：${R.WORDS[g.want][1]}">${bub}</button>`;
    });
    h += `<div class="o kidSpot" style="left:8%;top:56%;--w:8.5"><img src="${kidSrc()}" alt="小主人"></div>`;
    return h;
  }

  function homeHtml() {
    const g = R.goal(save); let h = '';
    save.placed.forEach(f => {
      const w = R.FURN_SPOT[f.id].w;
      h += `<button class="o furn ${f.id === 'rug' ? 'rug' : ''}" data-act="furn" data-id="${f.id}" style="left:${f.x}%;top:${f.y}%;--w:${w}" aria-label="${R.WORDS[f.id][1]}，拖动摆放">${pic(f.id)}</button>`;
    });
    const goalInner = g.done ? `<b>🎉 全部家具都有啦！</b>` : `<span class="gi">${pic('piggy')}</span><div class="bar"><i style="width:${Math.round(g.progress * 100)}%"></i></div><span class="gi">${pic(g.id)}</span><b>${save.coins} / ${g.price}</b>`;
    h += `<div class="o goalChip" style="left:27%;top:17%;--w:46">${goalInner}</div>`;
    h += `<div class="o basket" style="left:91%;top:79%;--w:13"><span class="bi2">${pic('piggy')}</span><span>原价卖回</span></div>`;
    h += `<div class="o kidSpot" style="left:8%;top:80%;--w:8"><img src="${kidSrc()}" alt="小主人"></div>`;
    return h;
  }

  function applyBg() {
    const url = `url(assets/${BG[scene]})`;
    $('#bgBlur').style.backgroundImage = url;
    world.style.backgroundImage = url;
  }
  function renderWorld() {
    applyBg();
    const t = now();
    objs.innerHTML = scene === 'out' ? gardenHtml(t) : scene === 'make' ? makeHtml() : scene === 'shop' ? shopHtml() : homeHtml();
    lastChest = R.chestReady(save, t); lastDino = R.dinoReady(save, t); lastFever = R.feverReady(save, t);
  }

  // ===== 底部面板：篮子 / 手作卡片 / 家具卡片 =====
  function renderPanel() {
    const inv = Object.keys(save.inv).filter(k => save.inv[k] > 0);
    // 小店里客人要的排最前面，篮子再满也不会滑到屏幕外。
    if (scene === 'shop') { const w = id => save.guests.some(g => g.want === id) ? 0 : 1; inv.sort((a, b) => w(a) - w(b)); }
    const tray = inv.length
      ? inv.map(id => {
          const want = scene === 'shop' && save.guests.some(g => g.want === id);
          return `<button class="trayChip ${want ? 'want' : ''}" data-act="${scene === 'shop' ? 'give' : 'hear'}" data-id="${id}" aria-label="${R.WORDS[id][1]} ${save.inv[id]} 个">${pic(id)}<em>${save.inv[id]}</em></button>`;
        }).join('')
      : (scene === 'shop' ? '' : `<span class="emptyTip">篮子空空的，去花园种点东西吧</span>`);
    let h = '';
    if (scene === 'make') {
      h = R.RECIPE_ORDER.map(id => {
        const r = R.RECIPES[id], un = R.recipeUnlocked(save, id), c = R.canCraft(save, id);
        return `<button class="cardBtn recipe ${un ? (c.ok ? 'can' : 'lack') : 'locked'}" data-act="recipe" data-id="${id}" aria-label="做${R.WORDS[id][1]}">
          ${un ? '' : `<span class="lockBadge">Lv.${R.RECIPE_LEVEL[id]}</span>`}
          <span class="parts">${pic(r[0])}${pic(r[1])}</span><span class="arrow">→</span>${pic(id, 'out')}
          ${un && c.ok ? '<span class="readyTag">可以做！</span>' : ''}
          <span class="price"><img src="assets/items/coin.webp" alt="">${R.SELL[id]}</span></button>`;
      }).join('') + tray;
    } else if (scene === 'home') {
      h = R.FURN_ORDER.map(id => {
        const owned = R.ownsFurn(save, id), price = R.FURN[id];
        return `<button class="cardBtn furn ${owned ? 'owned' : ''}" data-act="furnBtn" data-id="${id}" aria-label="${R.WORDS[id][1]}，${owned ? '已拥有，可原价卖回' : '卖 ' + price + ' 金币'}">
          <span class="price"><img src="assets/items/coin.webp" alt="">${price}</span>${pic(id, 'pic')}<span class="nm">${R.WORDS[id][1]}</span>
          ${owned ? `<span class="sell">卖回 +${price}</span>` : `<span class="buyTag">${save.coins >= price ? '可以买' : '攒钱中'}</span>`}</button>`;
      }).join('');
    } else if (scene === 'shop') {
      h = inv.length ? tray + '<span class="tip">客人要什么，就点篮子里的那个</span>' : '<span class="emptyTip">篮子里还没有客人要的东西，去花园、手作台找找吧！</span>';
    } else {
      h = tray + (inv.length ? '<span class="tip">点一下听名字，再去手作台或小店</span>' : '');
    }
    panelInner.innerHTML = h;
  }

  // ===== 顶部「现在做这个」：永远只给一个下一步，点按钮直接去对的地方并高亮 =====
  const SCENE_NAME = { out: '花园', make: '手作台', shop: '小店', home: '我的家' };
  const GUEST_ZH = { octopus: '小章鱼', turtle: '小海龟', seal: '小海豹', crab: '小螃蟹', penguin: '小企鹅', puffer: '小河豚' };
  const zhOf = id => R.WORDS[id][1];
  const step = (icon, text, sc, target = '', extra = {}) => ({ icon, text, scene: sc, target, ...extra });
  // 某个花盆现在该做什么
  function plotStep(i, why = '') {
    const p = save.plots[i], zh = zhOf(p.k);
    const text = [`点空花盆，种下${zh}`, `点一下花盆，给${zh}浇水`, `再浇一次水，${zh}长得更快`, `${zh}长好了！点它收下来`][p.s];
    return step(p.s === 0 ? 'seed' : p.k, why + text, 'out', 'plot', { i });
  }
  // 按状态优先级挑一个花盆（0 空 1 待浇水 2 在长 3 长好）
  function plotBy(...states) {
    for (const st of states) { const i = save.plots.findIndex(p => p.s === st); if (i >= 0) return i; }
    return 0;
  }
  // 想要某样东西，下一步该做什么：能做就去做，缺料就一路找到花园里能点的那个东西。
  function needStep(id, why = '') {
    if (R.RECIPES[id]) {
      const c = R.canCraft(save, id);
      if (c.reason === 'lack') return needStep(c.lack, `${why}做${zhOf(id)}还缺${zhOf(c.lack)}，`);
      return step(id, `${why}点卡片做${zhOf(id)}`, 'make', 'recipe', { id });
    }
    const pi = save.plots.findIndex(p => p.k === id);
    if (pi >= 0) return plotStep(pi, why);
    const t = now(), sweet = ['candy', 'lollipop', 'cottoncandy'].includes(id);
    if (sweet && R.feverReady(save, t)) return step(id, why + '去糖果狂欢接糖果', 'out', 'fever');
    if (!sweet && id !== 'starfish' && R.dinoReady(save, t)) return step('dino_big', why + '恐龙宝宝找到宝贝啦，点它！', 'out', 'egg');
    if (R.chestReady(save, t)) return step('chest', why + '点开宝箱找一找', 'out', 'chest');
    return step('chest', why + '等一等，宝箱马上又来', 'out');
  }
  // 赚金币的下一步：客人要的有了就卖，没有就去准备（优先马上能做好的那位）。
  function earnStep() {
    const g = save.guests.find(x => R.count(save, x.want) > 0);
    if (g) return step(g.want, g.trade ? `用${zhOf(g.want)}和${GUEST_ZH[g.who]}换${zhOf(g.give)}` : `把${zhOf(g.want)}卖给${GUEST_ZH[g.who]}，赚 ${g.price} 金币`, 'shop', 'trayChip', { id: g.want });
    const w = save.guests.find(x => R.canCraft(save, x.want).ok) || save.guests[0];
    return w ? needStep(w.want, `客人要${zhOf(w.want)}：`) : step('coin', '去小店看看客人要买什么', 'shop');
  }
  // 主线任务该去哪、点哪里
  function taskStep(task) {
    if (task.ev === 'plant') return plotStep(plotBy(0, 3, 2, 1));
    if (task.ev === 'water') return plotStep(plotBy(1, 2, 0, 3));
    if (task.ev === 'harvest') return plotStep(plotBy(3, 2, 1, 0));
    if (task.ev === 'craft') return needStep(task.item);
    if (task.ev === 'chest') return R.chestReady(save, now()) ? step('chest', task.text, 'out', 'chest') : step('chest', '等一等，宝箱马上又来', 'out');
    if (task.ev === 'buy') { const g = R.goal(save); if (g.id && save.coins >= g.price) return step(g.id, `买一件家具：${zhOf(g.id)}`, 'home', 'furnCard', { id: g.id }); }
    return earnStep();
  }
  function quest() {
    const task = R.taskCurrent(save);
    if (!task) return freeQuest();
    const q = taskStep(task), left = (task.minLevel ? R.LEVELS[task.minLevel - 1].at : task.minSold || 0) - save.sold;
    return { ...q, text: `主线 ${save.taskI + 1}/${R.TASKS.length}：${left > 0 ? `再卖 ${left} 件！` : ''}${q.text}` };
  }
  function freeQuest() {
    const lv = lvNum(), g = R.goal(save);
    if (save.guests.some(x => R.count(save, x.want) > 0)) return earnStep();
    if (!g.done && save.coins >= g.price) return step(g.id, `金币够啦！去我的家买${zhOf(g.id)}`, 'home', 'furnCard', { id: g.id });
    if (lv >= 2 && save.egg < 5) return step('egg', `去摸摸恐龙蛋（${save.egg}/5）`, 'out', 'egg');
    if (lv >= 2 && save.egg === 5) return step('dino', '点一下恐龙宝宝，它要帮你找宝贝啦', 'out', 'egg');
    return earnStep();
  }
  function targetEl(q) {
    if (q.target === 'plot') return objs.querySelector(`.plot[data-i="${q.i}"]`);
    if (q.target === 'chest') return objs.querySelector('.chest');
    if (q.target === 'egg') return objs.querySelector('.egg');
    if (q.target === 'fever') return objs.querySelector('.fever');
    if (q.target === 'trayChip') return panelInner.querySelector(`.trayChip[data-id="${q.id}"]`);
    if (q.target === 'recipe') return panelInner.querySelector(`.cardBtn.recipe[data-id="${q.id}"]`);
    if (q.target === 'furnCard') return panelInner.querySelector(`.cardBtn.furn[data-id="${q.id}"]`);
    return null;
  }
  function pulse(q) {
    const el = targetEl(q); if (!el) return;
    if (panelInner.contains(el)) el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    el.classList.remove('glow'); void el.offsetWidth; el.classList.add('glow');
    setTimeout(() => el.classList.remove('glow'), 2500);
  }
  let questKey = '';
  function renderQuest() {
    const box = $('#quest'); if (!running) { box.hidden = true; return; }
    const q = quest();
    const same = q.scene === scene;
    const key = [q.icon, q.text, q.scene, q.target, q.id, q.i, same].join('|');
    box.hidden = false;
    if (key === questKey) return;
    questKey = key;
    $('#qIcon').src = `assets/items/${q.icon}.webp`;
    $('#qText').textContent = q.text;
    const b = $('#qBtn');
    b.textContent = same ? '点这里' : `去${SCENE_NAME[q.scene]} →`;
    b.hidden = same && !q.target; // 只能等一等的时候不放按钮，免得点了没反应
    b.dataset.scene = q.scene;
    b.onclick = () => {
      sfx('click', .45);
      if (q.scene !== scene) { setScene(q.scene); setTimeout(() => pulse(quest()), 60); }
      else pulse(q);
    };
  }
  function renderAll() { renderHud(); renderWorld(); renderPanel(); questKey = ''; renderQuest(); }

  function setScene(s) {
    if (fever || !BG[s] || s === scene) return;
    scene = s;
    sfx('whoosh', .32);
    renderAll();
    if (s === 'home' && !homeGreeted) { homeGreeted = true; say('home'); }
  }

  // ===== 花园 =====
  function actPlot(i, btn) {
    const t = now(), p = save.plots[i];
    if (p.s === 0) { R.plant(save, i, t); sfx('plant'); say(p.k); taskEvent('plant'); }
    else if (p.s === 1) { R.water(save, i, t); sfx('water'); say(p.k); taskEvent('water'); }
    else if (p.s === 2) { const r = R.water(save, i, t); if (r.ok) { sfx('water', .5, 1.15); noteAt(btn, r.done ? '长好啦' : `-${R.WATER_SPEED / 1000} 秒`); taskEvent('water'); } }
    else if (p.s === 3) {
      const r = R.harvest(save, i);
      if (r.ok) {
        sfx('harvest'); sfx('star', .35, 1.2); say(r.kind); noteAt(btn, '+' + r.n); burstAt(btn.getBoundingClientRect());
        flyTo(btn.getBoundingClientRect(), $('#panel').getBoundingClientRect(), `assets/items/${r.kind}.webp`, 'flyItem', 3);
        taskEvent('harvest');
      }
    }
    persist(); renderAll();
  }
  function actChest(btn) {
    const t = now(); const r = R.openChest(save, t);
    if (!r.ok) { sfx('no', .35); return; }
    chestOpenedAt = t; sfx('chest'); sfx('star', .4, 1.1); say('box'); burstAt(btn.getBoundingClientRect());
    r.items.forEach((id, k) => setTimeout(() => flyTo(btn.getBoundingClientRect(), $('#panel').getBoundingClientRect(), `assets/items/${id}.webp`, 'flyItem', 1), k * 130));
    taskEvent('chest');
    persist(); renderAll();
  }
  function actEgg(btn) {
    const t = now(); const r = R.tapEgg(save, t);
    if (r.locked) { toast(`升到「小店长」（卖出 ${R.LEVELS[1].at} 件）就能孵恐龙蛋啦`); sfx('no', .4); return; }
    if (r.ok && r.hatched) {
      sfx('hatch'); say('hatch'); noteAt(btn, '5/5');
      const rect = btn.getBoundingClientRect(); flyTo(rect, { left: rect.left, top: rect.top - 120, width: 60, height: 60 }, 'assets/items/starfish.webp', 'flyItem', 0);
    } else if (r.ok && r.dino) { sfx('hatch', .6, 1.2); say('dino'); noteAt(btn, '宝宝出来啦！'); }
    else if (r.ok && r.found) {
      sfx('chest', .4, 1.25); say(r.found); noteAt(btn, '+1');
      flyTo(btn.getBoundingClientRect(), $('#panel').getBoundingClientRect(), `assets/items/${r.found}.webp`, 'flyItem', 1);
    } else if (r.ok && r.wobble) {
      sfx('click', .5, 1 + r.egg * .07); if (r.egg === 1 || r.egg === 3) say('egg'); noteAt(btn, r.egg + '/5');
    } else sfx('no', .32);
    persist(); renderAll();
  }

  // ===== 糖果狂欢 =====
  function actFever() {
    const t = now(); const r = R.startFever(save, t);
    if (r.locked) { toast(`升到「手作师」（卖出 ${R.LEVELS[2].at} 件）就能玩糖果狂欢啦`); sfx('no', .4); return; }
    if (!r.ok) { toast(`${Math.ceil(r.wait / 1000)} 秒后再来玩`); sfx('no', .4); return; }
    startFeverGame(r.duration);
  }
  function startFeverGame(duration) {
    const el = $('#fever'); el.hidden = false;
    el.innerHTML = `<div class="feverTop"><b>糖果狂欢</b><div class="feverBar"><i></i></div><div class="feverCount"><img src="assets/items/candy.webp" alt=""><span>0</span></div></div><div class="feverField"><div class="feverTip">点糖果！</div></div>`;
    sfx('star', .5); say('fever');
    const field = el.querySelector('.feverField'), bar = el.querySelector('.feverBar i'), cnt = el.querySelector('.feverCount span');
    const types = ['candy', 'lollipop', 'cottoncandy'];
    fever = { end: now() + duration, total: duration, caught: [], timer: 0, spawn: 0 };
    const spawn = () => {
      if (!fever) return;
      const id = types[Math.floor(rng() * types.length)];
      const b = document.createElement('button'); b.className = 'sweet'; b.setAttribute('aria-label', R.WORDS[id][1]);
      const dur = 2.5 + rng() * 1.0;
      const fw = field.clientWidth || innerWidth, size = Math.min(104, Math.max(70, innerWidth * .105));
      b.style.left = Math.round(12 + rng() * Math.max(1, fw - size - 24)) + 'px';
      b.style.animationDuration = dur + 's';
      b.style.setProperty('--r', (rng() * 80 - 40).toFixed(0) + 'deg');
      b.innerHTML = `<img src="assets/items/${id}.webp" alt="">`;
      const take = () => {
        if (!b.isConnected || b.classList.contains('caught')) return;
        b.classList.add('caught');
        if (!fever.caught.length) { const tip = field.querySelector('.feverTip'); if (tip) tip.remove(); }
        fever.caught.push(id); cnt.textContent = fever.caught.length;
        sfx('catch', .45, .92 + rng() * .22);
        setTimeout(() => b.remove(), 300);
      };
      b.addEventListener('pointerdown', e => { e.preventDefault(); take(); });
      b.addEventListener('animationend', e => { if (e.animationName === 'fallSweet') b.remove(); });
      field.append(b);
    };
    fever.spawn = setInterval(spawn, 360);
    fever.timer = setInterval(() => {
      if (!fever) return;
      const left = Math.max(0, fever.end - now());
      bar.style.width = (left / fever.total * 100) + '%';
      if (left <= 0) endFeverGame();
    }, 100);
  }
  function endFeverGame() {
    if (!fever) return;
    clearInterval(fever.spawn); clearInterval(fever.timer);
    const caught = fever.caught.slice(); fever = null;
    sfx('levelup', .45);
    const counts = {};
    caught.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
    const got = Object.keys(counts).map(id => `<span>${pic(id)}${R.WORDS[id][1]} ×${counts[id]}</span>`).join('') || '<span>没关系，下次再试试！</span>';
    const el = $('#fever');
    el.innerHTML = `<div class="feverSum"><div class="panel"><h2>Candy Fever!</h2><p>你接住了 <b>${caught.length}</b> 颗糖果！</p><div class="got">${got}</div><div class="btns"><button id="feverOk" class="green big">收下糖果！</button></div></div></div>`;
    $('#feverOk').onclick = () => {
      const r = R.finishFever(save, caught, now());
      el.hidden = true; el.innerHTML = '';
      sfx('craft', .5, 1.1); if (Object.keys(r.added).length) say(Object.keys(r.added)[0]);
      persist(); renderAll();
    };
  }

  // ===== 手作台 =====
  // 点卡片一下就做好：有材料立刻合成，不用再点托盘。
  function actRecipe(id) {
    const c = R.canCraft(save, id);
    if (c.reason === 'locked') { toast(`升到 ${c.need} 级就能做 ${R.WORDS[id][0]} ${R.WORDS[id][1]} 啦`); sfx('no', .4); say(id); return; }
    if (!c.ok) { const w = R.WORDS[c.lack]; toast(`缺 ${w[0]} ${w[1]}，去「${R.FROM[c.lack]}」找找吧`); sfx('no', .45); say(c.lack); return; }
    const r = R.craft(save, id);
    if (!r.ok) return;
    lastMade = id;
    const card = panelInner.querySelector(`.cardBtn.recipe[data-id="${id}"]`);
    sfx('craft'); sfx('star', .4, 1.15); say(id);
    if (card) { noteAt(card, `+1 ${R.WORDS[id][1]}`); burstAt(card.getBoundingClientRect()); flyTo(card.getBoundingClientRect(), $('#panel').getBoundingClientRect(), `assets/items/${id}.webp`, 'flyItem', 1); }
    taskEvent('craft', { item: id });
    persist(); renderAll();
  }

  // ===== 小店 =====
  function actHearGuest(i) { const g = save.guests[i]; if (g) say(g.want); }
  let selling = false;
  function actGive(id, btn) {
    if (selling) return;
    const idx = save.guests.findIndex(g => g.want === id);
    if (idx < 0) {
      btn.classList.remove('bad'); void btn.offsetWidth; btn.classList.add('bad');
      sfx('no', .45); toast(`没有客人要 ${R.WORDS[id][1]} 哦`);
      return;
    }
    const gEl = objs.querySelector(`.guest[data-g="${idx}"]`);
    const r = R.sell(save, idx, id);
    if (!r.ok) return;
    selling = true;
    sfx('coin', .6); sfx('star', .42, 1.1);
    if (gEl) { gEl.classList.add('happy'); gEl.style.animation = 'none'; }
    const from = gEl ? gEl.getBoundingClientRect() : btn.getBoundingClientRect();
    if (!r.trade) { noteAt(gEl || btn, `+${r.coins} 金币`); burstAt(from); }
    if (!r.trade) {
      flyTo(from, $('#coins').getBoundingClientRect(), 'assets/items/coin.webp', 'coinFly', Math.min(6, Math.max(2, Math.round(r.coins / 1.5))));
      say('thanks');
      if (r.tip) toast(`派对小费 +${r.tip} 金币 🎉`);
    } else {
      say('trade'); toast(`换到了 ${R.WORDS[r.give][0]} ${R.WORDS[r.give][1]}！`);
      flyTo(from, $('#panel').getBoundingClientRect(), `assets/items/${r.give}.webp`, 'flyItem', 1);
      setTimeout(() => { if (scene === 'shop') say(r.give); }, 1500);
    }
    if (r.levelUp) setTimeout(() => showLevelUp(r.levelUp), 800);
    taskEvent('sell');
    persist();
    bumpCoins(); renderHud(); renderPanel();
    setTimeout(() => { selling = false; if (scene === 'shop') { renderWorld(); renderTabsBadges(); } }, 650);
  }

  function showLevelUp(lv) {
    const el = $('#levelPop'); el.hidden = false;
    const cols = ['#ffc54a', '#ff7f8a', '#7fe3e0', '#a8e38f', '#c9a7ff', '#fff3a0'];
    let conf = '';
    for (let i = 0; i < 46; i++) conf += `<i class="confetti" style="left:${(Math.random() * 100).toFixed(1)}%;background:${cols[i % cols.length]};animation-duration:${(1.6 + Math.random() * 1.6).toFixed(2)}s;animation-delay:${(Math.random() * .6).toFixed(2)}s"></i>`;
    el.innerHTML = `${conf}<div class="lp"><div class="lpEmo">${['', '🎉', '🏪', '🎨', '👑', '🏰'][lv.n] || '🎉'}</div><div class="lpT">升级啦！</div><div class="lpName">Lv.${lv.n} ${lv.name}</div><div class="lpEn">${lv.en}</div><div class="lpPerk">新玩法：${lv.perk}</div></div>`;
    sfx('levelup', .7);
    const due = R.flowersDue(save);
    if (due > 0) {
      try { window.KidRewards && KidRewards.addFlowers(due, 'underwater-mansion'); } catch (_) {}
      save.flowersGiven = Math.max(0, lvNum() - 1); persist();
      setTimeout(() => toast(`升级礼物：${due} 朵小红花 🌺`), 1800);
    }
    clearTimeout(showLevelUp.t);
    showLevelUp.t = setTimeout(() => { el.hidden = true; }, 3200);
  }

  // ===== 我的家 =====
  function actBuyFurn(id, btn) {
    const r = R.buyFurn(save, id);
    if (!r.ok) {
      if (r.reason === 'poor') { sfx('no', .45); say('save'); toast(`还差 ${r.lack} 金币，去小店卖点东西吧`); }
      return;
    }
    sfx('craft', .5, 1.15); sfx('star', .4, 1.15); say(id); bumpCoins(); burstAt(btn.getBoundingClientRect()); noteAt(btn, `+1 ${R.WORDS[id][1]}`);
    taskEvent('buy');
    persist(); renderAll();
    setTimeout(() => { const el = objs.querySelector(`.furn[data-id="${id}"]`); if (el) { el.classList.add('tap'); setTimeout(() => el.classList.remove('tap'), 500); } }, 60);
  }
  function sellFurnTo(id, fromRect) {
    const r = R.sellFurn(save, id); if (!r.ok) return;
    sfx('coin', .55); say(id); toast(`卖回 ${R.WORDS[id][1]}，拿回 ${r.refund} 金币`);
    flyTo(fromRect || $('#panel').getBoundingClientRect(), $('#coins').getBoundingClientRect(), 'assets/items/coin.webp', 'coinFly', Math.min(6, Math.max(2, Math.round(r.refund / 6))));
    persist(); bumpCoins(); renderAll();
  }
  function overBasket(x, y) {
    const b = objs.querySelector('.basket'); if (!b) return false;
    const r = b.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }
  objs.addEventListener('pointerdown', e => {
    if (scene !== 'home') return;
    const f = e.target.closest('.furn'); if (!f) return;
    const rect = world.getBoundingClientRect();
    const fb = f.getBoundingClientRect();
    drag = { id: f.dataset.id, el: f, sx: e.clientX, sy: e.clientY, rect, moved: false, x: 0, y: 0,
      // 手指按在物件哪里，拖动时就一直在哪里，物件不会跳到手指下面。
      ox: e.clientX - (fb.left + fb.width / 2), oy: e.clientY - (fb.top + fb.height / 2) };
    try { f.setPointerCapture(e.pointerId); } catch (_) {}
  });
  objs.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 8) return;
    if (!drag.moved) { drag.moved = true; drag.el.classList.add('dragging'); sfx('click', .3); }
    const x = Math.max(0, Math.min(100, (e.clientX - drag.ox - drag.rect.left) / drag.rect.width * 100));
    const y = Math.max(0, Math.min(100, (e.clientY - drag.oy - drag.rect.top) / drag.rect.height * 100));
    drag.x = x; drag.y = y; drag.el.style.left = x + '%'; drag.el.style.top = y + '%';
    const basket = objs.querySelector('.basket'); if (basket) basket.classList.toggle('over', overBasket(e.clientX, e.clientY));
  });
  function endDrag(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.moved) return; // 没拖动就是普通点按，让 click 去念单词
    justDragged = now(); d.el.classList.remove('dragging');
    if (e.type !== 'pointercancel' && overBasket(e.clientX, e.clientY)) {
      sellFurnTo(d.id, d.el.getBoundingClientRect()); return;
    }
    if (e.type === 'pointercancel') { renderWorld(); return; }
    R.moveFurn(save, d.id, d.x, d.y); persist(); sfx('click', .4, .8); renderWorld();
  }
  objs.addEventListener('pointerup', endDrag);
  objs.addEventListener('pointercancel', endDrag);

  // ===== 点按统一走事件委托 =====
  objs.addEventListener('click', e => {
    if (now() - justDragged < 180) return;
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'plot') actPlot(+b.dataset.i, b);
    else if (a === 'chest') actChest(b);
    else if (a === 'egg') actEgg(b);
    else if (a === 'fever') actFever(b);
    else if (a === 'hearGuest') actHearGuest(+b.dataset.g);
    else if (a === 'go') setScene(b.dataset.scene);
    else if (a === 'furn') { b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap'); say(b.dataset.id); }
  });
  panelInner.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, id = b.dataset.id;
    if (a === 'hear') say(id);
    else if (a === 'give') actGive(id, b);
    else if (a === 'recipe') actRecipe(id);
    else if (a === 'furnBtn') { if (R.ownsFurn(save, id)) sellFurnTo(id, b.getBoundingClientRect()); else actBuyFurn(id, b); }
  });
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) setScene(b.dataset.scene); });

  // ===== 每 250ms 推进时间：植物长好、宝箱出现、恐龙找回宝贝、糖果狂欢冷却 =====
  setInterval(() => {
    if (!running || fever) return;
    const t = now();
    const grown = R.tick(save, t);
    let need = false;
    if (grown.length) {
      sfx('grow', .5); if (scene === 'out') say(save.plots[grown[0]].k);
      need = true; persist();
    }
    const chestNow = R.chestReady(save, t), dinoNow = R.dinoReady(save, t), feverNow = R.feverReady(save, t);
    if (chestNow !== lastChest) { need = true; if (chestNow && scene === 'out') sfx('star', .3, 1.2); }
    if (dinoNow !== lastDino) { need = true; if (dinoNow && scene === 'out') sfx('star', .3, 1.3); }
    if (feverNow !== lastFever) need = true;
    if (chestOpenedAt && t - chestOpenedAt >= 1400) { chestOpenedAt = 0; need = true; }
    if (need) {
      // 只有花园里的东西跟时间有关；别的场景不重建，免得正在拖的家具从手里掉了。
      if (scene === 'out') renderWorld(); else { lastChest = chestNow; lastDino = dinoNow; lastFever = feverNow; }
      renderTabsBadges(); questKey = '';
    }
    else if (scene === 'out') {
      // 只改倒计时文字和进度圈，不重建按钮（避免打断正在点的手）。
      save.plots.forEach((p, i) => {
        if (p.s !== 2) return;
        const el = objs.querySelector(`.plot[data-i="${i}"]`); if (!el) return;
        const rem = Math.max(0, p.readyAt - t);
        const h = el.querySelector('.hint'); if (h) h.textContent = Math.ceil(rem / 1000) + '秒';
        const ring = el.querySelector('.ring'); if (ring) ring.style.setProperty('--p', Math.max(0, Math.min(1, 1 - rem / R.PLANT_MS)).toFixed(3));
      });
      if (save.egg === 6 && !dinoNow) { const h = objs.querySelector('.egg .hint'); if (h) h.textContent = Math.ceil((save.dinoAt - t) / 1000) + '秒'; }
      if (lvNum() >= 3 && !feverNow) { const h = objs.querySelector('.fever .hint'); if (h) h.textContent = Math.ceil((save.feverAt - t) / 1000) + '秒'; }
    }
    // 卖够件数 / 升级 / 早就买过家具这类主线，到点自动完成。
    if (!drag && !selling && taskEvent('auto')) { persist(); renderAll(); }
    renderQuest();
  }, 250);

  // ===== 浮层：开始 / 图鉴 / 菜单 =====
  const startBg = $('#startBg'); startBg.style.backgroundImage = 'url(assets/bg_outside.webp)';
  $('#startBtn').onclick = () => {
    $('#start').hidden = true; running = true;
    startBgm(); sfx('star', .45);
    R.ensureGuests(save, rng); persist();
    layout(); renderAll();
    if (!save.seenIntro) { save.seenIntro = true; persist(); $('#tutOk').textContent = '开始玩！'; $('#howto').hidden = false; }
    else setTimeout(() => { if (!save.muted) say('home'); }, 350);
  };
  $('#tutOk').onclick = () => {
    $('#howto').hidden = true; sfx('click', .4);
    setTimeout(() => { if (!save.muted) say('home'); }, 200);
  };
  $('#howtoBtn').onclick = () => { $('#menu').hidden = true; $('#tutOk').textContent = '知道了'; $('#howto').hidden = false; };

  function renderBook() {
    $('#bookGrid').innerHTML = Object.keys(R.WORDS).map(id =>
      `<button class="bcard ${save.book[id] ? 'lit' : ''}" data-id="${id}" aria-label="${R.WORDS[id][0]} ${R.WORDS[id][1]}">${pic(id)}<span class="en">${R.WORDS[id][0]}</span><span class="zh">${R.WORDS[id][1]}</span></button>`).join('');
  }
  $('#bookBtn').onclick = () => { renderBook(); $('#book').hidden = false; sfx('click', .4); };
  $('#bookBack').onclick = () => { $('#book').hidden = true; sfx('click', .35); };
  $('#bookGrid').addEventListener('click', e => {
    const b = e.target.closest('.bcard'); if (!b) return;
    say(b.dataset.id); b.classList.add('lit');
  });

  function syncMenu() {
    const f = $('#enFirstT'), e = $('#enT'), m = $('#muteT');
    f.classList.toggle('on', save.enFirst); f.querySelector('b').textContent = save.enFirst ? '英文 → 中文' : '中文 → 英文';
    e.classList.toggle('on', save.english); e.querySelector('b').textContent = save.english ? '开' : '关';
    m.classList.toggle('on', !save.muted); m.querySelector('b').textContent = save.muted ? '关' : '开';
  }
  $('#menuBtn').onclick = () => { syncMenu(); $('#menu').hidden = false; sfx('click', .4); };
  $('#resumeBtn').onclick = () => { $('#menu').hidden = true; sfx('click', .35); };
  $('#enFirstT').onclick = () => { save.enFirst = !save.enFirst; persist(); syncMenu(); sfx('click', .4); say('thanks'); };
  $('#enT').onclick = () => { save.english = !save.english; persist(); syncMenu(); sfx('click', .4); say('thanks'); };
  $('#muteT').onclick = () => toggleMute();
  $('#muteBtn').onclick = () => toggleMute();
  $('#voiceT').onclick = () => { if (window.KidVoice) KidVoice.openPanel(); };
  function toggleMute() {
    save.muted = !save.muted; persist(); applyMute(); syncMenu(); renderHud();
    if (!save.muted) { startBgm(); sfx('click', .4); }
  }
  window.addEventListener('kidavatarchange', () => { if (running) renderWorld(); });

  // 切后台自动停声音，回来再响。
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { bgm.pause(); voice.pause(); }
    else if (running && !save.muted && bgmStarted) bgm.play().catch(() => {});
  });

  // ===== QA 接口（?qa 用独立存档） =====
  if (QA) {
    window.__umQA = {
      rules: R, state: () => JSON.parse(JSON.stringify(save)),
      scene: s => { scene = s; renderAll(); },
      add: (id, n = 1) => { R.add(save, id, n); persist(); renderAll(); },
      coins: n => { save.coins = n; persist(); renderAll(); },
      sold: n => { save.sold = n; R.ensureGuests(save, rng); persist(); renderAll(); },
      give: () => { const g = save.guests[0]; if (g) { R.add(save, g.want); persist(); renderAll(); } return g; },
      start: () => { $('#start').hidden = true; running = true; R.ensureGuests(save, rng); persist(); layout(); renderAll(); },
      quest: () => quest(),
      task: () => R.taskCurrent(save),
      skipPlant: i => { R.plant(save, i, now()); R.water(save, i, now() - R.PLANT_MS + 500); persist(); renderAll(); },
      chestIn: ms => { save.chestAt = now() + ms; lastChest = false; },
      levelUp: () => { showLevelUp(R.LEVELS[1]); },
      says: () => { say('candy'); },
      feverEnd: () => endFeverGame(),
      openBook: () => { renderBook(); $('#book').hidden = false; },
      refresh: () => { layout(); renderAll(); }
    };
  }

  // ===== 开局 =====
  buildAmbient(); layout(); applyBg(); renderHud(); renderPanel();
  // 还没点「开始玩」之前先把花园摆出来当背景。
  renderWorld();
})();
