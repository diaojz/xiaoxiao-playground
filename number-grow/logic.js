// 数字膨胀的纯规则：积木怪兽排法、找双胞胎、按倍数跳、叫醒小怪兽凑座位、拼拼拆拆。
(function (root) {
  'use strict';
  const GIANT = 1024, JUMPS = [2, 3, 4, 5, 10], SLEEPERS = [1, 2, 4, 8, 16], PARK_MAX = 100, PARK_COUNT = 12;
  const hops = k => k >= 5 ? 10 : 8;
  const isPower = n => n > 0 && Number.isInteger(Math.log2(n));

  // 几个方块就是几。排成尽量方正的一块，排不满的零头放最上面一行。
  function layout(n, wide) {
    let cols = wide;
    if (!cols) {
      if (isPower(n)) cols = 2 ** Math.floor(Math.log2(n) / 2);
      else {
        cols = Math.max(1, Math.floor(Math.sqrt(n)));
        for (let d = cols; d >= 1; d--) if (n % d === 0 && n / d / d <= 3) { cols = d; break; }
      }
    }
    return { cols, rows: Math.ceil(n / cols), top: n % cols || cols };
  }

  // 变大：四个场景，每长大几次镜头拉远一次。
  const tier = n => n < 8 ? 0 : n < 64 ? 1 : n < 512 ? 2 : 3;
  const tierStep = n => Math.log2(n) - [0, 3, 6, 9][tier(n)];

  function shuffle(list, random = Math.random) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function twinChoices(n, random) {
    const others = n === 1 ? [2, 4] : n === 2 ? [1, 4] : [n / 2, n * 2];
    return shuffle([n, ...others], random);
  }
  // 干扰项离正确答案很近，但都比脚下的数大，也不是下一个倍数。
  function jumpChoices(at, k, random = Math.random) {
    const right = at + k, near = [right - 1, right + 1, right + 2, right - 2].filter(v => v > at && v % k !== 0);
    // 2 的倍数旁边只有奇数可用，不够时再往后找。
    for (let v = right + 3; near.length < 2; v++) if (v % k) near.push(v);
    return shuffle([right, ...shuffle(near.slice(0, 3), random).slice(0, 2)], random);
  }

  // 火箭：前几轮从小到大，第四轮起加入 16。
  const ROUNDS = [[3, 5, 6], [7, 9, 10], [11, 13, 15]];
  function rocketRound(round, random = Math.random) {
    if (round < ROUNDS.length) return { sleepers: SLEEPERS.slice(0, 4), targets: ROUNDS[round] };
    const pool = shuffle(Array.from({ length: 15 }, (_, i) => i + 17), random).filter(v => v !== 24);
    return { sleepers: SLEEPERS, targets: pool.slice(0, 3).sort((a, b) => a - b) };
  }
  const sum = list => list.reduce((a, b) => a + b, 0);
  const answer = (target, sleepers) => sleepers.filter(v => target & v);

  const split = n => n < 2 ? [n] : [Math.floor(n / 2), Math.ceil(n / 2)];
  const canMerge = (a, b) => a + b <= PARK_MAX;

  function cleanSave(raw) {
    const s = raw && typeof raw === 'object' ? raw : {};
    const whole = v => Number.isSafeInteger(v) && v > 0 ? v : 0;
    return {
      v: 2, muted: s.muted === true, giants: whole(s.giants), rockets: whole(s.rockets), round: whole(s.round),
      jumps: JUMPS.filter(k => Array.isArray(s.jumps) && s.jumps.includes(k))
    };
  }

  const api = { GIANT, JUMPS, SLEEPERS, PARK_MAX, PARK_COUNT, hops, layout, tier, tierStep, twinChoices, jumpChoices, rocketRound, sum, answer, split, canMerge, cleanSave };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.NumberLogic = api;
})(typeof window === 'object' ? window : globalThis);
