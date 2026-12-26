// Plays many runs with simple strategies. Usage: node tests/balance.js
const CT = require('./load.js');
const T = CT.rules.team, K = CT.rules.stock, Q = CT.rules.equipment, D = CT.rules.demand;
// Orders enough for the expected visits plus a margin.
function order(s, margin) {
  const visits = Math.min(D.wanted(s, s.choices).total, D.capacity(s, s.choices)), need = K.need(s, s.choices, visits);
  for (const i of K.items(s)) s.choices.order[i] = Math.max(0, Math.ceil((need[i] || 0) * margin - K.onHand(s, i)));
}
const best = (s, role) => s.candidates.filter(c => c.role === role).sort((a, b) => (b.skill + b.reliability * 0.7) - (a.skill + a.reliability * 0.7))[0];
// Files the serious papers first, and the rest when there is money.
const W = CT.rules.law;
function papers(s) {
  s.choices.waste = Object.keys(W.data(s).waste.options)[1]; s.choices.records = s.energy > 50 ? 'complete' : s.choices.records;
  for (const i of W.items(s)) if (i.grave || s.cash > 20000 || s.law.orders.length) W.file(s, i.id);
}
const bots = {
  // Alone, watches cash, market price, moderate everything.
  solo(s) {
    const m = D.marketFee(s), t = CT.rules.state.town(s);
    Object.assign(s.choices, { fee: m, days: 5, hours: s.energy < 45 ? 7 : 8, marketing: 2500, pay: Math.round(t.living * s.priceIndex), insurance: 'basic', premises: 'standard', maintenance: 'basic' });
    if (s.cash < 15000 && s.history.length >= 3) { const o = CT.rules.finance.offer(s, 'bank'); if (o.max >= 30000) CT.rules.finance.borrow(s, 'bank', 30000); }
    if (s.cash < 0) { s.choices.pay = Math.round(t.living * 0.6); CT.rules.finance.restructure(s); }
    for (const e of s.equipment) if (e.broken && s.cash > Q.repairCost(s, e)) Q.repair(s, e.id);
    papers(s);
    order(s, 1.2);
  },
  // Like solo, and grows the team and equipment when busy and able to pay.
  builder(s) {
    bots.solo(s);
    const last = s.history[s.history.length - 1], use = last ? last.result.use : 0, has = r => T.of(s, r).length, spare = s.cash - 45000 * s.priceIndex;
    const hire = role => { const c = best(s, role); if (c && !T.room(s, role)) T.hire(s, c.id, 0); };
    if (!has('receptionist') && use > 0.72 && spare > 0) hire('receptionist');
    else if (has('receptionist') && !has('nurse') && use > 0.62 && spare > 15000) hire('nurse');
    else if (has('nurse') && !has('doctor') && use > 0.85 && spare > 80000) { if (s.equipment.filter(e => e.type === 'exam').length < 2) Q.buy(s, 'exam'); hire('doctor'); }
    for (const [type, keep] of [['lab', 20000], ['nebulizer', 25000], ['computer', 40000], ['procedures', 50000], ['ecg', 60000], ['fridge', 60000], ['ultrasound', 60000]])
      if (last && last.result.seen > 95 && Q.canBuy(s, type) && s.cash > Q.price(s, type) + 25000 + keep) { Q.buy(s, type); break; }
    for (const p of s.staff) { if (p.morale < 55) T.talk(s, p.id); if (p.salary < T.market(s, p.role, p.skill) * 0.97) T.raise(s, p.id, T.market(s, p.role, p.skill)); }
    order(s, 1.2);
  },
  // Plays for the big city hospital: grows, moves, delegates and invests.
  founder(s) {
    const G = CT.rules.growth, U = CT.rules.units, C = s.choices, last = s.history[s.history.length - 1], use = last ? last.result.use : 0, out = last ? last.result.operating + last.result.pay : 40000, k = s.priceIndex;
    bots.builder(s);
    const hire = role => { const c = best(s, role); if (c && !T.room(s, role)) T.hire(s, c.id, 0); }, has = r => T.of(s, r).length;
    if (s.tier >= 2) {
      C.week = use > 0.9 || has('doctor') < 2 || s.units.length < 3 ? 'doctor' : has('doctor') > 3 && s.units.length > 5 ? 'director' : 'both'; C.insurance = 'broad'; C.delegate = has('administrator') > 0;
      if (s.cash > out * 0.8) {
        if (!has('administrator')) hire('administrator'); else if (!has('receptionist')) hire('receptionist'); else if (has('nurse') < 1 + (s.tier > 2)) hire('nurse');
        else if (use > 0.8 && has('doctor') < G.place(s, C.premises).rooms - 1) { if (s.equipment.filter(e => e.type === 'exam' && !e.broken).length < has('doctor') + 2) Q.buy(s, 'exam'); hire('doctor'); }
        else if (s.staff.length < (G.data(s.tier + 1)?.need.staff || 10)) hire('nurse');
      }
      const free = U.leaders(s).filter(p => !p.leads).sort((a, b) => b.skill - a.skill); U.yours(s).slice(s.units.length > 3 ? 1 : 2).forEach((u, i) => { if (free[i]) U.setHead(s, u.id, free[i].id); });
      for (const i of W.items(s)) if (s.cash > 60000 * k) W.file(s, i.id);
      if (!s.project) for (const id of Object.keys(CT.data.units).filter(id => U.canOpen(s, id)).sort((a, b) => U.forecast(s, b).net - U.forecast(s, a).net)) if (U.forecast(s, id).net > 0 && s.cash - U.openCost(s, id) > out * 0.8) { U.open(s, id); break; }
      if (s.units.length === G.tier(s).slots && s.tier < 5) { const w = s.units.slice().sort((a, b) => U.forecast(s, a.id).net - U.forecast(s, b.id).net)[0], n = Object.keys(CT.data.units).filter(id => !U.get(s, id) && U.blocked(s, id).startsWith('All ')).map(id => ({ id, f: U.forecast(s, id).net })).sort((a, b) => b.f - a.f)[0]; if (n && n.f > U.forecast(s, w.id).net + 40000 * k && s.cash > U.openCost(s, n.id) * 1.3 + out) U.shut(s, w.id); }
      for (const u of s.units) U.setBudget(s, u.id, u.q < 60 ? 'generous' : 'standard');
    }
    if (G.ready(s)) { const list = G.towns(s.tier + 1), here = CT.rules.state.town(s).id, town = s.tier === 1 && CT.rules.state.town(s).people < 30000 ? 'monclova' : s.tier === 1 || CT.rules.state.town(s).people > 200000 && list.some(t => t.id === here) ? here : 'torreon', q = G.quote(s, town, true); if (s.cash > q.own * 1.1 + out * 0.7) G.start(s, town, true); }
    order(s, 1.2);
  },
  // Hires two people on opening day.
  overhire(s) {
    bots.solo(s);
    if (s.month === 0) for (const role of ['receptionist', 'nurse', 'receptionist', 'nurse']) { const c = best(s, role); if (c && s.staff.length < 2) T.hire(s, c.id, 0); }
    order(s, 1.2);
  },
  passive(s) { },   // never changes the opening defaults or orders supplies
  careless(s) {     // nice premises, high fee, high pay, no insurance, first option in every event
    const m = D.marketFee(s), t = CT.rules.state.town(s);
    Object.assign(s.choices, { fee: Math.round(m * 1.4), days: 5, hours: 6, marketing: 6000, pay: Math.round(t.living * 1.8), insurance: 'none', premises: 'plaza' });
  }
};
// These bots simulate every visit. Add 'manual' to give them the experience of doing it themselves: node tests/balance.js normal manual
const V = CT.rules.consult, L = CT.rules.skills, WISH = { solo: ['listening', 'word', 'stamina', 'time', 'boundaries', 'practice'], builder: ['leader', 'talent', 'numbers', 'purchasing', 'roles', 'lease'], founder: ['practice', 'listening', 'leader', 'numbers', 'delegate', 'planning', 'contracts', 'stamina', 'boundaries', 'vision', 'roles'] };
const MANUAL = process.argv.includes('manual');
function learn(s, bot) { for (const id of [...(WISH[bot] || []), ...(WISH[bot] ? L.all().map(k => k.id) : [])]) while (L.learn(s, id)); }
// A good student: the visit goes as well as a simulated one, and earns a visit's experience.
function see(s) { const p = s.consult; V.simulate(s); p.review.xp += L.earn(s, CT.data.xp.visit + CT.data.xp.visitScore * p.review.score - p.review.xp); }
function play(bot, cfg, seed, months) {
  const s = CT.rules.state.create({ player: 'Bot', clinic: 'Bot', country: 'MX', state: 'COA', background: 'pharmacy', difficulty: 'normal', savings: 100000, bank: 60000, family: 0, ...cfg }, seed);
  while (s.month < months && s.phase !== 'over') {
    if (s.phase === 'event') CT.rules.events.choose(s, bot === 'careless' ? 0 : s.month % 2 ? 1 : 0);
    else if (s.phase === 'plan') { if (MANUAL && V.waiting(s)) see(s); learn(s, bot); bots[bot](s); s.plan.visits = 50; s.plan.cash = 0; s.plan.priority = 'cash'; CT.rules.month.run(s); }
    else CT.rules.month.next(s);
  }
  return s;
}
module.exports = { play, bots, order, best };
if (require.main === module) {
  const N = 40, only = process.argv[2];
  for (const difficulty of only ? [only] : ['relaxed', 'normal', 'hard']) for (const bot of Object.keys(bots).filter(b => b !== 'founder')) for (const town of ['viesca', 'cepeda', 'parras', 'monclova', 'saltillo']) {
    const runs = Array.from({ length: N }, (_, i) => play(bot, { town, difficulty }, i * 7919 + 1, 48));
    const dead = runs.filter(r => r.ended && r.ended.type === 'bankruptcy'), shut = runs.filter(r => r.ended && ['shutdown', 'license'].includes(r.ended.type)), sued = runs.filter(r => r.ended && r.ended.type === 'malpractice'), med = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
    const at = (k, fn) => { const a = runs.filter(r => r.history[k]).map(r => fn(r.history[k])); return a.length ? Math.round(med(a)) : '-'; };
    console.log(difficulty.padEnd(8), bot.padEnd(9), town.padEnd(9), 'bankrupt', String(Math.round(dead.length / N * 100)).padStart(3) + '%', 'month', String(dead.length ? med(dead.map(r => r.ended.month + 1)) : '-').padStart(3),
      'sued', String(Math.round(sued.length / N * 100)).padStart(3) + '%', 'shut', String(Math.round(shut.length / N * 100)).padStart(3) + '%', '| visits m1/12/24/48', [0, 11, 23, 47].map(k => at(k, h => h.result.seen)).join('/'), '| use%', [11, 23, 47].map(k => at(k, h => h.result.use * 100)).join('/'),
      '| cash k', [5, 11, 23, 47].map(k => { const v = at(k, h => h.closing.cash); return v === '-' ? v : Math.round(v / 1000); }).join('/'), '| team', [11, 23, 47].map(k => at(k, h => h.result.team)).join('/'),
      '| rep', at(23, h => h.closing.reputation), 'energy', at(23, h => h.closing.energy),
      '| points m12/48', [11, 47].map(k => med(runs.map(r => { const x = { tree: { xp: r.history.slice(0, k + 1).reduce((t, h) => t + h.xp.reduce((a, b) => a + b.n, 0), 0), learned: {} } }; return L.level(x).points; }))).join('/'), 'harmed', med(runs.map(r => r.cases.harmed)), 'risk', Math.round(med(runs.map(r => r.cases.risk))));
  }
}
