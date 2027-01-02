// 海底大别墅 · 纯规则（不碰 DOM，可在 Node 里直接测试）。
// 物品、价格、配方、等级、客人、花园、宝箱、恐龙蛋、糖果狂欢、家具买卖都在这里；
// 页面 index.html 只负责画面、声音和手势，测试 games/tests/underwater-mansion.test.cjs 直接加载本文件。
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.UMRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ===== 单词表：中英文对照（和配音文件名一一对应） =====
  const WORDS = {
    flower: ['Flower', '花'], grass: ['Grass', '草'], tree: ['Tree', '树'], seed: ['Seed', '种子'],
    candy: ['Candy', '糖果'], lollipop: ['Lollipop', '棒棒糖'], cottoncandy: ['Cotton candy', '棉花糖'],
    gift: ['Gift', '礼物'], shell: ['Shell', '贝壳'], pearl: ['Pearl', '珍珠'], starfish: ['Starfish', '海星'],
    coin: ['Coin', '金币'], necklace: ['Necklace', '项链'], bouquet: ['Bouquet', '花束'], crown: ['Crown', '皇冠'],
    cake: ['Cake', '蛋糕'], egg: ['Dinosaur egg', '恐龙蛋'], dino: ['Baby dino', '恐龙宝宝'],
    chest: ['Treasure box', '宝箱'], key: ['Key', '钥匙'], piggy: ['Piggy bank', '存钱罐'],
    bed: ['Bed', '床'], sofa: ['Sofa', '沙发'], lamp: ['Lamp', '台灯'], piano: ['Piano', '钢琴'],
    slide: ['Slide', '滑梯'], table: ['Table', '桌子'], bookshelf: ['Bookshelf', '书架'], rug: ['Rug', '地毯']
  };

  // 句子配音（日常用语 + 四种来源的口号）
  const PHRASES = {
    plant: ["Let's plant!", '我们来种花吧！'],
    fever: ['Candy Fever!', '糖果狂欢开始啦！'],
    hatch: ['Baby dino hatch!', '恐龙宝宝出壳啦！'],
    box: ['Wow! A treasure box!', '哇！发现一个宝箱！'],
    thanks: ['Thank you!', '谢谢你！'],
    trade: ["Let's trade!", '我们来交换吧！'],
    save: ['Save your coins!', '把金币存起来！'],
    home: ['Welcome home!', '欢迎回家！'],
    buy: ['How much is it?', '这个多少钱呀？'],
    make: ["Let's make it!", '我们来做吧！']
  };

  // ===== 物品：能卖的东西。kind=raw 采集来的 / crafted 手作台做的 =====
  const SELL = {
    flower: 2, grass: 2, tree: 3, candy: 2, lollipop: 2, cottoncandy: 2, shell: 2, pearl: 3, starfish: 2,
    bouquet: 6, gift: 6, necklace: 7, cake: 7, crown: 8
  };
  const RAW = ['flower', 'grass', 'tree', 'candy', 'lollipop', 'cottoncandy', 'shell', 'pearl', 'starfish'];
  // 手作配方：两样原料 → 一件成品；比直接卖原料值钱。
  const RECIPES = {
    bouquet: ['flower', 'grass'],
    gift: ['candy', 'lollipop'],
    cake: ['candy', 'flower'],
    necklace: ['shell', 'pearl'],
    crown: ['pearl', 'starfish']
  };
  const RECIPE_ORDER = ['bouquet', 'gift', 'cake', 'necklace', 'crown'];
  const RECIPE_LEVEL = { bouquet: 1, gift: 1, cake: 2, necklace: 2, crown: 3 };
  // 原料从哪来（给提示用）
  const FROM = {
    flower: '花园', grass: '花园', tree: '花园',
    candy: '糖果狂欢', lollipop: '糖果狂欢', cottoncandy: '糖果狂欢',
    shell: '宝箱', pearl: '宝箱', starfish: '宝箱'
  };

  // ===== 家具：能原价卖回，换布置不吃亏 =====
  const FURN = { rug: 5, lamp: 6, table: 8, bed: 10, sofa: 12, bookshelf: 14, piano: 30, slide: 40 };
  const FURN_ORDER = ['rug', 'lamp', 'table', 'bed', 'sofa', 'bookshelf', 'piano', 'slide'];
  // 家具放在房间里的默认位置（百分比，相对背景图），x/y 是中心点，w 是宽度占房间宽的比例。
  const FURN_SPOT = {
    rug: { x: 47, y: 80, w: 30 }, lamp: { x: 14, y: 56, w: 11 }, table: { x: 47, y: 72, w: 15 },
    bed: { x: 76, y: 69, w: 24 }, sofa: { x: 33, y: 70, w: 21 }, bookshelf: { x: 10, y: 58, w: 12 },
    piano: { x: 65, y: 65, w: 17 }, slide: { x: 88, y: 62, w: 18 }
  };
  // 卧室在二楼：等级 2 之后买床才放进房间（升级前先摆在客厅也不拦着）。

  // ===== 6 位动物客人 =====
  const GUESTS = ['octopus', 'turtle', 'seal', 'crab', 'penguin', 'puffer'];

  // ===== 等级：按累计成交件数升级，不倒扣 =====
  const LEVELS = [
    { n: 1, name: '小摊主', en: 'Little Stall Keeper', at: 0, perk: '花园 · 宝箱 · 花束和礼物' },
    { n: 2, name: '小店长', en: 'Shop Manager', at: 3, perk: '恐龙蛋 · 交换客人 · 蛋糕和项链' },
    { n: 3, name: '手作师', en: 'Craft Master', at: 8, perk: '糖果狂欢 · 皇冠 · 恐龙更快' },
    { n: 4, name: '大老板', en: 'Big Boss', at: 15, perk: '两位客人 · 恐龙帮忙捡贝壳' },
    { n: 5, name: '别墅主人', en: 'Mansion Owner', at: 25, perk: '开派对 · 每次卖出多 1 枚小费' }
  ];

  // ===== 时间参数（毫秒） =====
  const PLANT_MS = 15000;      // 浇完水 15 秒长好
  const WATER_SPEED = 5000;    // 再浇一次快 5 秒
  const CHEST_CD = 6000;       // 宝箱 6 秒后再出现
  const DINO_CD = 5000;        // 恐龙宝宝找一次贝壳的间隔
  const DINO_CD_L4 = 3000;     // 大老板以后恐龙更勤快
  const FEVER_MS = 10000;      // 糖果狂欢一场 10 秒
  const FEVER_CD = 10000;      // 两场之间歇 10 秒
  const HARVEST_N = 3;         // 收一棵得 3 个
  const CHEST_N = 3;           // 开一次宝箱得 3 件

  // ===== 主线任务：前 10 步手把手把一圈生意走完，每完成一步马上发金币 =====
  const TASKS = [
    { id: 'plant', text: '在花园种下一朵花', icon: 'seed', ev: 'plant', reward: 2 },
    { id: 'water', text: '点一下花盆，给它浇水', icon: 'seed', ev: 'water', reward: 2 },
    { id: 'harvest', text: '等几秒长好，点它收下来', icon: 'flower', ev: 'harvest', reward: 2 },
    { id: 'craftBouquet', text: '去手作台，点卡片做一束 花束 Bouquet', icon: 'bouquet', ev: 'craft', item: 'bouquet', reward: 3 },
    { id: 'sell', text: '去小店，把做好的东西卖给客人', icon: 'coin', ev: 'sell', reward: 3 },
    { id: 'buy', text: '去我的家，买一件家具', icon: 'sofa', ev: 'buy', reward: 3 },
    { id: 'chest', text: '在花园开一个 宝箱 Treasure box', icon: 'chest', ev: 'chest', reward: 2 },
    { id: 'craftGift', text: '去手作台，做一件 礼物 Gift', icon: 'gift', ev: 'craft', item: 'gift', reward: 3 },
    { id: 'lv2', text: '升到 2 级 小店长', icon: 'egg', minLevel: 2, reward: 5 },
    { id: 'sold5', text: '一共卖出 5 件宝贝', icon: 'coin', minSold: 5, reward: 5 }
  ];

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const int = (v, def = 0) => Number.isFinite(v) ? Math.floor(v) : def;
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  function newSave() {
    return {
      v: 1,
      coins: 6,
      inv: {},
      sold: 0,
      plots: [{ k: 'flower', s: 0, readyAt: 0 }, { k: 'grass', s: 0, readyAt: 0 }, { k: 'tree', s: 0, readyAt: 0 }],
      egg: 0, dinoAt: 0,
      chestAt: 0,
      feverAt: 0,
      guests: [], guestCount: 0,
      placed: [],
      english: true,      // 配音是否英中双语（关掉只听中文）
      enFirst: true,      // 先英文后中文；false 则先中文后英文
      muted: false,
      flowersGiven: 0,    // 已经奖励过的小红花数（按等级）
      seenIntro: false,   // 看过「怎么玩」没有
      taskI: 0,           // 主线任务做到第几条
      book: {}            // 图鉴：id → 听过 / 卖出过的次数（点亮图鉴）
    };
  }

  // 读档：坏数据一律回默认；认不出的物品 / 家具丢掉；数字夹在合理范围。
  function loadSave(raw) {
    const s = newSave();
    if (!raw || typeof raw !== 'object') return s;
    s.coins = clamp(int(raw.coins, 6), 0, 999999);
    if (raw.inv && typeof raw.inv === 'object') {
      for (const k of Object.keys(SELL)) {
        const n = clamp(int(raw.inv[k], 0), 0, 999);
        if (n > 0) s.inv[k] = n;
      }
    }
    s.sold = clamp(int(raw.sold, 0), 0, 999999);
    if (Array.isArray(raw.plots)) {
      const kinds = ['flower', 'grass', 'tree'];
      s.plots = kinds.map((k, i) => {
        const p = raw.plots[i];
        if (!p || typeof p !== 'object') return { k, s: 0, readyAt: 0 };
        const st = clamp(int(p.s, 0), 0, 3);
        return { k, s: st, readyAt: st === 2 ? clamp(int(p.readyAt, 0), 0, 1e15) : 0 };
      });
    }
    s.egg = clamp(int(raw.egg, 0), 0, 6);
    s.dinoAt = clamp(int(raw.dinoAt, 0), 0, 1e15);
    s.chestAt = clamp(int(raw.chestAt, 0), 0, 1e15);
    s.feverAt = clamp(int(raw.feverAt, 0), 0, 1e15);
    if (Array.isArray(raw.placed)) {
      const seen = new Set();
      for (const f of raw.placed) {
        if (!f || !has(FURN, f.id) || seen.has(f.id)) continue;
        seen.add(f.id);
        s.placed.push({ id: f.id, x: clamp(Number(f.x) || FURN_SPOT[f.id].x, 0, 100), y: clamp(Number(f.y) || FURN_SPOT[f.id].y, 0, 100) });
      }
    }
    s.guestCount = clamp(int(raw.guestCount, 0), 0, 999999);
    // 客人按当前等级重新排（旧存档里等级变了的客人也合规）。
    if (typeof raw.english === 'boolean') s.english = raw.english;
    if (typeof raw.enFirst === 'boolean') s.enFirst = raw.enFirst;
    if (typeof raw.muted === 'boolean') s.muted = raw.muted;
    s.flowersGiven = clamp(int(raw.flowersGiven, 0), 0, 99);
    if (typeof raw.seenIntro === 'boolean') s.seenIntro = raw.seenIntro;
    // 加主线之前的老存档：已经卖过几件的孩子早就会玩了，不再从「种一朵花」教起。
    s.taskI = clamp(int(raw.taskI, s.sold >= LEVELS[1].at ? TASKS.length : 0), 0, TASKS.length);
    if (raw.book && typeof raw.book === 'object') {
      for (const k of Object.keys(WORDS)) { const n = clamp(int(raw.book[k], 0), 0, 999); if (n > 0) s.book[k] = n; }
    }
    return s;
  }

  // ===== 等级 =====
  function levelOf(sold) {
    let lv = LEVELS[0];
    for (const l of LEVELS) if (sold >= l.at) lv = l;
    return lv;
  }
  function levelInfo(sold) {
    const cur = levelOf(sold);
    const next = LEVELS.find(l => l.n === cur.n + 1) || null;
    const span = next ? next.at - cur.at : 1;
    const progress = next ? clamp((sold - cur.at) / span, 0, 1) : 1;
    return { level: cur.n, cur, next, progress, remain: next ? next.at - sold : 0 };
  }

  // ===== 背包 =====
  function add(save, id, n = 1) {
    if (!has(SELL, id)) return 0;
    save.inv[id] = clamp((save.inv[id] || 0) + n, 0, 999);
    if (save.inv[id] <= 0) delete save.inv[id];
    return save.inv[id] || 0;
  }
  const count = (save, id) => save.inv[id] || 0;
  const totalItems = save => Object.values(save.inv).reduce((a, b) => a + b, 0);

  // 给图鉴点亮：卖出 / 做出来 / 收下来时调用。
  function markBook(save, id, n = 1) {
    if (!has(WORDS, id)) return;
    save.book[id] = clamp((save.book[id] || 0) + n, 0, 999);
  }

  // ===== 花园 =====
  function plant(save, i, now = 0) {
    const p = save.plots[i];
    if (!p) return { ok: false, reason: 'plot' };
    if (p.s !== 0) return { ok: false, reason: 'busy', s: p.s };
    p.s = 1; p.readyAt = 0;
    return { ok: true, kind: p.k, s: 1 };
  }
  // 浇水：刚种下（s=1）开始计时 15 秒；正在长（s=2）再浇一次快 5 秒，立刻长好的不算。
  function water(save, i, now = 0) {
    const p = save.plots[i];
    if (!p) return { ok: false, reason: 'plot' };
    if (p.s === 1) { p.s = 2; p.readyAt = now + PLANT_MS; return { ok: true, kind: p.k, s: 2, started: true, readyAt: p.readyAt }; }
    if (p.s === 2) {
      if (now < p.readyAt) { p.readyAt = Math.max(now, p.readyAt - WATER_SPEED); return { ok: true, kind: p.k, s: 2, sped: true, readyAt: p.readyAt }; }
      p.s = 3; return { ok: true, kind: p.k, s: 3, done: true };
    }
    return { ok: false, reason: p.s === 3 ? 'ready' : 'empty', s: p.s };
  }
  // 时间推进：到点的植物变成可收获（s=2 → s=3）。返回刚刚长好的下标。
  function tick(save, now = 0) {
    const ready = [];
    save.plots.forEach((p, i) => {
      if (p.s === 2 && now >= p.readyAt) { p.s = 3; p.readyAt = 0; ready.push(i); }
    });
    return ready;
  }
  // 收获：同一棵一次收 3 个，地空出来可以再种。
  function harvest(save, i) {
    const p = save.plots[i];
    if (!p) return { ok: false, reason: 'plot' };
    if (p.s !== 3) return { ok: false, reason: 'not-ready', s: p.s };
    const kind = p.k;
    const n = HARVEST_N;
    add(save, kind, n);
    markBook(save, kind);
    p.s = 0; p.readyAt = 0;
    return { ok: true, kind, n };
  }
  const plantRemain = (save, i, now = 0) => {
    const p = save.plots[i];
    return p && p.s === 2 ? Math.max(0, p.readyAt - now) : 0;
  };

  // ===== 宝箱：捡到的东西随机 3 件，不能花金币买 =====
  const chestReady = (save, now = 0) => now >= save.chestAt;
  function openChest(save, now = 0, rng = Math.random) {
    if (!chestReady(save, now)) return { ok: false, wait: save.chestAt - now };
    // 宝箱里除了贝壳、海星、珍珠，也能开出糖果、棒棒糖、棉花糖，这样 1 级就能做礼物、蛋糕。
    const pool = [['shell', 28], ['starfish', 20], ['pearl', 14], ['candy', 16], ['lollipop', 14], ['cottoncandy', 8]];
    const items = [];
    // 主线走到「开宝箱 / 做礼物」时，箱子里一定有做礼物还缺的糖，不让孩子反复开箱碰运气。
    const task = taskCurrent(save);
    let sure = task && (task.id === 'chest' || task.id === 'craftGift') ? RECIPES.gift.filter(k => count(save, k) < 1) : [];
    // 平时也保证有一件是客人正缺的料（棉花糖很少见，全靠运气会让孩子干等）。
    if (!sure.length) sure = save.guests.filter(g => count(save, g.want) < 1).flatMap(g => RECIPES[g.want] || [g.want])
      .filter(k => count(save, k) < 1 && pool.some(([id]) => id === k)).slice(0, 1);
    for (let n = 0; n < CHEST_N; n++) {
      let r = rng() * 100, pick = 'shell';
      for (const [id, w] of pool) { if (r < w) { pick = id; break; } r -= w; }
      if (sure[n]) pick = sure[n];
      items.push(pick);
      add(save, pick);
      markBook(save, pick);
    }
    save.chestAt = now + CHEST_CD;
    return { ok: true, items };
  }

  // ===== 恐龙蛋（2 级解锁）：摸 5 下出壳，点宝宝去找贝壳 / 珍珠 =====
  function eggStage(save) { return save.egg; }
  function tapEgg(save, now = 0, rng = Math.random) {
    if (levelOf(save.sold).n < 2) return { ok: false, locked: true };
    if (save.egg < 4) {
      save.egg++;
      return { ok: true, wobble: true, egg: save.egg, hatched: false };
    }
    if (save.egg === 4) {
      save.egg = 5;
      return { ok: true, egg: 5, hatched: true };
    }
    if (save.egg === 5) {
      save.egg = 6;
      save.dinoAt = now + (levelOf(save.sold).n >= 4 ? DINO_CD_L4 : DINO_CD);
      return { ok: true, egg: 6, dino: true };
    }
    // 宝宝在帮忙找东西
    if (now < save.dinoAt) return { ok: false, wait: save.dinoAt - now };
    const item = rng() < 0.25 ? 'pearl' : 'shell';
    add(save, item);
    markBook(save, item);
    save.dinoAt = now + (levelOf(save.sold).n >= 4 ? DINO_CD_L4 : DINO_CD);
    return { ok: true, egg: 6, found: item };
  }
  const dinoReady = (save, now = 0) => save.egg === 6 && now >= save.dinoAt;

  // ===== 糖果狂欢（3 级解锁）：接住掉下来的糖果，结算直接进背包 =====
  const feverReady = (save, now = 0) => levelOf(save.sold).n >= 3 && now >= save.feverAt;
  function startFever(save, now = 0) {
    if (levelOf(save.sold).n < 3) return { ok: false, locked: true };
    if (now < save.feverAt) return { ok: false, wait: save.feverAt - now };
    return { ok: true, duration: FEVER_MS };
  }
  function finishFever(save, caught, now = 0) {
    const added = {};
    for (const id of caught) {
      if (!has(SELL, id)) continue;
      add(save, id);
      markBook(save, id);
      added[id] = (added[id] || 0) + 1;
    }
    save.feverAt = now + FEVER_CD;
    return { ok: true, added, total: caught.length };
  }

  // ===== 手作台 =====
  const recipeUnlocked = (save, id) => has(RECIPES, id) && levelOf(save.sold).n >= RECIPE_LEVEL[id];
  function canCraft(save, id) {
    if (!has(RECIPES, id)) return { ok: false, reason: 'recipe' };
    if (!recipeUnlocked(save, id)) return { ok: false, reason: 'locked', need: RECIPE_LEVEL[id] };
    const lack = RECIPES[id].find(k => count(save, k) < 1);
    if (lack) return { ok: false, reason: 'lack', lack };
    return { ok: true };
  }
  // 做一件：吃两样原料，出一件成品（页面上点一下卡片就做好）。
  function craft(save, id) {
    const c = canCraft(save, id);
    if (!c.ok) return c;
    for (const k of RECIPES[id]) add(save, k, -1);
    add(save, id);
    markBook(save, id);
    return { ok: true, id };
  }

  // ===== 小店：客人想买东西 / 交换 =====
  function guestPool(save) {
    const lv = levelOf(save.sold).n;
    return RAW.concat(RECIPE_ORDER.filter(id => lv >= RECIPE_LEVEL[id]));
  }
  function makeGuest(save, rng = Math.random, avoid = null) {
    const lv = levelOf(save.sold).n;
    let pool = guestPool(save);
    if (pool.length > 1 && avoid) pool = pool.filter(k => k !== avoid);
    const want = pool[Math.floor(rng() * pool.length)];
    const g = { who: GUESTS[save.guestCount % GUESTS.length], want, price: SELL[want], trade: false, give: null };
    // 2 级起，每 4 位客人里有 1 位是来交换的（第 3、7、11… 位）。
    if (lv >= 2 && save.guestCount % 4 === 3) {
      const others = guestPool(save).filter(k => k !== want);
      g.trade = true;
      g.give = others[Math.floor(rng() * others.length)];
    }
    save.guestCount++;
    return g;
  }
  // 按等级补足客人：1 级 1 位，4 级起同时 2 位。
  function ensureGuests(save, rng = Math.random) {
    const cap = levelOf(save.sold).n >= 4 ? 2 : 1;
    if (save.guests.length > cap) save.guests.length = cap;
    while (save.guests.length < cap) {
      const last = save.guests[save.guests.length - 1];
      save.guests.push(makeGuest(save, rng, last ? last.want : null));
    }
    helpFirstSale(save);
    return save.guests;
  }
  // 主线第一次卖东西：客人一定想要篮子里已有的宝贝（优先刚做好的手作），不会做好了却没人买。
  function helpFirstSale(save) {
    const task = taskCurrent(save), g = save.guests[0];
    if (!g || !task || task.ev !== 'sell' || save.guests.some(x => count(save, x.want) > 0)) return;
    const want = RECIPE_ORDER.concat(RAW).find(id => count(save, id) > 0);
    if (want) Object.assign(g, { want, price: SELL[want], trade: false, give: null });
  }
  // 卖东西 / 交换：给对了东西才成交；给错只摇头，不扣东西。
  function sell(save, idx, itemId, rng = Math.random) {
    const g = save.guests[idx];
    if (!g) return { ok: false, reason: 'guest' };
    if (g.want !== itemId) return { ok: false, reason: 'wrong' };
    if (count(save, itemId) < 1) return { ok: false, reason: 'empty' };
    const before = levelOf(save.sold).n;
    add(save, itemId, -1);
    markBook(save, itemId, 2);
    let coins = 0, give = null, tip = 0;
    if (g.trade) { add(save, g.give, 1); give = g.give; markBook(save, g.give); }
    else {
      // 5 级「别墅主人」开派对：每次卖出多 1 枚派对小费。
      coins = g.price; tip = before >= 5 ? 1 : 0; coins += tip;
      save.coins = clamp(save.coins + coins, 0, 999999);
    }
    save.sold++;
    const after = levelOf(save.sold).n;
    const lv = after > before ? LEVELS.find(l => l.n === after) : null;
    save.guests[idx] = makeGuest(save, rng, g.want);
    // 升到 4 级时第二位客人马上来。
    ensureGuests(save, rng);
    return { ok: true, who: g.who, item: itemId, trade: g.trade, give, coins, tip, sold: save.sold, levelUp: lv, level: after };
  }
  // 再听一次 / 刷新客人（给错太久也能换一位，不扣东西）。
  function nextGuest(save, idx, rng = Math.random) {
    const g = save.guests[idx];
    if (!g) return { ok: false };
    save.guests[idx] = makeGuest(save, rng, g.want);
    return { ok: true, guest: save.guests[idx] };
  }

  // ===== 我的家：买家具、拖动、原价卖回 =====
  const ownsFurn = (save, id) => save.placed.some(f => f.id === id);
  function buyFurn(save, id) {
    if (!has(FURN, id)) return { ok: false, reason: 'unknown' };
    if (ownsFurn(save, id)) return { ok: false, reason: 'owned' };
    if (save.coins < FURN[id]) return { ok: false, reason: 'poor', price: FURN[id], lack: FURN[id] - save.coins };
    save.coins -= FURN[id];
    const spot = FURN_SPOT[id];
    save.placed.push({ id, x: spot.x, y: spot.y });
    markBook(save, id);
    return { ok: true, id, price: FURN[id], coins: save.coins };
  }
  function sellFurn(save, id) {
    const i = save.placed.findIndex(f => f.id === id);
    if (i < 0) return { ok: false, reason: 'missing' };
    save.placed.splice(i, 1);
    save.coins = clamp(save.coins + FURN[id], 0, 999999);
    return { ok: true, id, refund: FURN[id], coins: save.coins };
  }
  function moveFurn(save, id, x, y) {
    const f = save.placed.find(v => v.id === id);
    if (!f) return { ok: false };
    // 左右留一点边，上下不让家具跑出地板。
    f.x = clamp(Number(x) || 0, 6, 94);
    f.y = clamp(Number(y) || 0, 36, 86);
    return { ok: true, id, x: f.x, y: f.y };
  }
  // 存钱罐目标：下一件还没买的家具（按清单顺序）。
  function goal(save) {
    const id = FURN_ORDER.find(k => !ownsFurn(save, k));
    if (!id) return { done: true, id: null, price: 0, progress: 1, remain: 0 };
    const price = FURN[id];
    return { done: false, id, price, progress: clamp(save.coins / price, 0, 1), remain: Math.max(0, price - save.coins) };
  }

  // ===== 主线任务 =====
  function taskCurrent(save) { return TASKS[save.taskI] || null; }
  // 做了一件事后调用：完成当前主线就发奖励、自动进下一条。返回 {done, reward, task, next, allDone} 或 null。
  function taskCheck(save, ev, opt = {}) {
    const task = taskCurrent(save);
    if (!task) return null;
    let ok = false;
    if (task.minSold != null) ok = save.sold >= task.minSold;
    else if (task.minLevel != null) ok = levelOf(save.sold).n >= task.minLevel;
    else if (task.ev === 'buy' && save.placed.length) ok = true; // 提前买过家具也算
    else if (task.ev === ev) ok = !task.item || task.item === opt.item;
    if (!ok) return null;
    save.taskI++;
    save.coins = clamp(save.coins + task.reward, 0, 999999);
    const next = taskCurrent(save);
    helpFirstSale(save);
    return { done: task, reward: task.reward, next, allDone: !next };
  }

  // 小红花：每升一级送 1 朵（1 级开场不算升级）。返回这次该补几朵（页面去调 KidRewards）。
  function flowersDue(save) {
    const lv = levelOf(save.sold).n;
    return Math.max(0, lv - 1 - save.flowersGiven);
  }

  return {
    WORDS, PHRASES, SELL, RAW, RECIPES, RECIPE_ORDER, RECIPE_LEVEL, FROM,
    FURN, FURN_ORDER, FURN_SPOT, GUESTS, LEVELS,
    PLANT_MS, WATER_SPEED, CHEST_CD, DINO_CD, DINO_CD_L4, FEVER_MS, FEVER_CD, HARVEST_N, CHEST_N, TASKS,
    taskCurrent, taskCheck,
    newSave, loadSave, levelOf, levelInfo,
    add, count, totalItems, markBook,
    plant, water, tick, harvest, plantRemain,
    chestReady, openChest,
    eggStage, tapEgg, dinoReady,
    feverReady, startFever, finishFever,
    recipeUnlocked, canCraft, craft,
    guestPool, makeGuest, ensureGuests, sell, nextGuest,
    ownsFurn, buyFurn, sellFurn, moveFurn, goal, flowersDue
  };
});
