// 小小造车厂的纯规则：零件、路线、地形和试车推进。不碰页面，Node 里可以直接测。
(function (root) {
  'use strict';
  const BODIES = ['truck', 'dino', 'tub'];
  const WHEELS = { small: 34, big: 54, spiky: 45 }; // 轮子半径
  const GADGETS = ['rocket', 'float', 'hook'];
  const COLORS = { red: '#f0443e', yellow: '#ffc91f', blue: '#2f8df5', green: '#3dbb58', purple: '#9358e0', pink: '#ff78b4' };
  const FRIENDS = ['bear', 'rabbit', 'cat', 'penguin', 'dinosaur'];
  const AXLE = 95; // 半轴距
  // 每种路况需要什么零件；stop 是车身中心相对路况起点的检查位置。
  const ROADS = {
    rocks: { slot: 'wheels', need: 'big', len: 640, stop: 10 },
    ice: { slot: 'wheels', need: 'spiky', len: 960, stop: 330 },
    river: { slot: 'gadget', need: 'float', len: 640, stop: -90 },
    gap: { slot: 'gadget', need: 'rocket', len: 430, stop: -185 },
    log: { slot: 'gadget', need: 'hook', len: 130, stop: -225 }
  };
  const TRIPS = [
    { friend: 'bear', roads: ['rocks'], sky: 'day' },
    { friend: 'rabbit', roads: ['river'], sky: 'day' },
    { friend: 'cat', roads: ['rocks', 'gap'], sky: 'sunset' },
    { friend: 'penguin', roads: ['ice', 'river'], sky: 'snow' },
    { friend: 'dinosaur', roads: ['log', 'rocks'], sky: 'day' },
    { friend: 'bear', roads: ['ice', 'gap'], sky: 'snow' },
    { friend: 'rabbit', roads: ['rocks', 'log', 'ice'], sky: 'sunset' },
    { friend: 'cat', roads: ['river', 'rocks', 'gap', 'ice', 'log'], sky: 'night' }
  ];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  function buildRoute(types) {
    let x = 1000;
    const obstacles = types.map(type => {
      const o = { type, x, len: ROADS[type].len, done: false, pull: 0 };
      x += o.len + 850;
      return o;
    });
    const end = x + 100;
    // 五颗星星避开路况，沿途均匀分布，顺便数 one 到 five。
    const free = [];
    for (let p = 480; p < end - 260; p += 110)
      if (obstacles.every(o => p < o.x - 300 || p > o.x + o.len + 190)) free.push(p);
    const stars = Array.from({ length: 5 }, (_, i) => ({ x: free[Math.round(i * (free.length - 1) / 4)], got: false }));
    return { obstacles, stars, end };
  }

  // 地面高度，向上为正。路况附近的普通起伏会收平，保证检查点稳定。
  function ground(route, x) {
    let calm = smooth((x - 250) / 300) * smooth((route.end - 150 - x) / 300);
    for (const o of route.obstacles) {
      if (x >= o.x && x <= o.x + o.len) {
        const u = (x - o.x) / o.len;
        if (o.type === 'rocks') return 30 * Math.abs(Math.sin(u * Math.PI * 6));
        if (o.type === 'ice') return 210 * smooth(u / .46) * smooth((1 - u) / .42);
        if (o.type === 'river') return -170 * smooth(u / .2) * smooth((1 - u) / .2);
        if (o.type === 'gap') return -900;
        return 0;
      }
      const away = x < o.x ? o.x - x : x - o.x - o.len;
      calm = Math.min(calm, smooth((away - 240) / 200));
    }
    return calm * (30 * Math.sin(x / 150) + 16 * Math.sin(x / 67));
  }

  const fits = (type, car) => {
    const road = ROADS[type];
    return road.slot === 'wheels' ? car.wheels.every(w => w === road.need) : car.gadget === road.need;
  };

  function createRun(types, car) {
    return { route: buildRoute(types), car: { ...car, wheels: [...car.wheels] }, x: 240, v: 0, phase: 'drive',
      current: null, tries: 0, stars: 0, swaps: 0, jump: null, air: 0, spin: 0, events: [] };
  }

  function tick(run, dt, gas) {
    if (run.phase === 'jump') {
      const j = run.jump;
      j.t = Math.min(1, j.t + dt / 1.5);
      run.x = j.from + (j.to - j.from) * j.t;
      run.air = 230 * 4 * j.t * (1 - j.t);
      if (j.t >= 1) { run.air = 0; run.v = 240; run.current.done = true; run.current = null; run.phase = 'drive'; run.events.push('land'); }
    } else if (run.phase === 'slip') {
      // 冰坡抓不住：轮子还在往前空转，车子慢慢滑回坡底。
      run.v = Math.max(-230, run.v - 420 * dt); run.x += run.v * dt; run.spin += 11 * dt;
      if (run.x <= run.current.x - 150) { run.v = 0; run.phase = 'stuck'; run.events.push('stuck'); }
    } else if (run.phase === 'drive') {
      run.v = gas ? Math.min(390, run.v + 380 * dt) : Math.max(0, run.v - 460 * dt);
      run.x += run.v * dt;
      const o = run.route.obstacles.find(item => !item.done);
      if (o && run.x >= o.x + ROADS[o.type].stop) {
        if (fits(o.type, run.car)) {
          run.tries = 0;
          if (o.type === 'gap' || o.type === 'log') {
            run.x = o.x + ROADS[o.type].stop; run.v = 0; run.current = o; run.phase = 'action'; run.events.push('action');
          } else { o.done = true; run.current = null; run.events.push('enter:' + o.type); }
        } else {
          run.current = o; run.tries++;
          if (o.type === 'ice') { run.phase = 'slip'; run.v = Math.min(run.v, 60); run.events.push('slip'); }
          else { run.x = o.x + ROADS[o.type].stop; run.v = 0; run.phase = 'stuck'; run.events.push('stuck'); }
        }
      }
      if (run.x >= run.route.end) { run.x = run.route.end; run.v = 0; run.phase = 'won'; run.events.push('won'); }
    }
    for (const star of run.route.stars)
      if (!star.got && run.x >= star.x) { star.got = true; run.stars++; run.events.push('star:' + run.stars); }
    return run;
  }

  // 孩子亲手完成的动作：火箭一点就跳，钩子要摇一摇才拉得动。
  function act(run, amount) {
    if (run.phase !== 'action') return false;
    const o = run.current;
    if (o.type === 'gap') { run.phase = 'jump'; run.jump = { t: 0, from: run.x, to: o.x + o.len + 150 }; run.events.push('jump'); return true; }
    o.pull = clamp(o.pull + amount, 0, 1);
    if (o.pull >= 1) { o.done = true; run.current = null; run.phase = 'drive'; run.events.push('pulled'); }
    return true;
  }

  // 路边换零件：两只轮子一起换；装错也能再试。
  function swap(run, part) {
    if (run.phase !== 'stuck') return false;
    if (Object.hasOwn(WHEELS, part)) run.car.wheels = [part, part];
    else if (GADGETS.includes(part)) run.car.gadget = part;
    else return false;
    run.swaps++; run.phase = 'drive'; run.events.push('swap');
    return true;
  }

  // 存档逐项校验，坏数据只丢掉自己。
  function cleanCar(raw) {
    if (!raw || !BODIES.includes(raw.body)) return null;
    if (!Array.isArray(raw.wheels) || raw.wheels.length !== 2 || !raw.wheels.every(w => Object.hasOwn(WHEELS, w))) return null;
    const paint = (Array.isArray(raw.paint) ? raw.paint : []).filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Object.hasOwn(COLORS, p[2])).slice(-240).map(p => [p[0], p[1], p[2]]);
    return { body: raw.body, wheels: [...raw.wheels], gadget: GADGETS.includes(raw.gadget) ? raw.gadget : null, paint,
      friend: FRIENDS.includes(raw.friend) ? raw.friend : 'bear' };
  }
  function cleanSave(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    return { done: [...new Set(Array.isArray(raw.done) ? raw.done : [])].filter(i => Number.isInteger(i) && i >= 0 && i < TRIPS.length),
      album: (Array.isArray(raw.album) ? raw.album : []).map(cleanCar).filter(Boolean).slice(-12), muted: raw.muted === true };
  }
  const nextTrip = save => { const i = TRIPS.findIndex((_, n) => !save.done.includes(n)); return i < 0 ? 0 : i; };

  const api = { BODIES, WHEELS, GADGETS, COLORS, FRIENDS, AXLE, ROADS, TRIPS, clamp, smooth, buildRoute, ground, fits, createRun, tick, act, swap, cleanCar, cleanSave, nextTrip };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CarLogic = api;
})(typeof window === 'object' ? window : globalThis);
