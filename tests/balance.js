// Plays many runs with simple strategies. Usage: node tests/balance.js
const CT = require('./load.js');
const bots = {
  careful(s) {   // watches cash, prices at market, moderate everything
    const m = CT.rules.demand.marketFee(s), t = CT.rules.state.town(s);
    Object.assign(s.choices, { fee: m, days: 5, hours: s.energy < 45 ? 7 : 8, marketing: 2500, pay: Math.round(t.living * s.priceIndex), insurance: 'basic', premises: 'standard' });
    if (s.month === 0) s.choices.hours = 8;
    if (s.cash < 15000 && s.history.length >= 3) { const o = CT.rules.finance.offer(s, 'bank'); if (o.max >= 30000) CT.rules.finance.borrow(s, 'bank', 30000); }
    if (s.cash < 0) { s.choices.pay = Math.round(t.living * 0.6); CT.rules.finance.restructure(s); }
  },
  passive(s) { },  // never changes the opening defaults
  careless(s) {  // nice premises, high fee, high pay, no insurance, first option in every event
    const m = CT.rules.demand.marketFee(s), t = CT.rules.state.town(s);
    Object.assign(s.choices, { fee: Math.round(m * 1.4), days: 5, hours: 6, marketing: 6000, pay: Math.round(t.living * 1.8), insurance: 'none', premises: 'plaza' });
  }
};
function play(bot, cfg, seed, months) {
  const s = CT.rules.state.create({ player: 'Bot', clinic: 'Bot', country: 'MX', state: 'COA', background: 'pharmacy', difficulty: 'normal', savings: 100000, bank: 60000, family: 0, ...cfg }, seed);
  while (s.month < months && s.phase !== 'over') {
    if (s.phase === 'event') CT.rules.events.choose(s, bot === 'careless' ? 0 : s.month % 2 ? 1 : 0);
    else if (s.phase === 'plan') { bots[bot](s); s.plan.visits = 50; s.plan.cash = 0; s.plan.priority = 'cash'; CT.rules.month.run(s); }
    else CT.rules.month.next(s);
  }
  return s;
}
module.exports = { play, bots };
if (require.main === module) {
  const N = 60;
  for (const difficulty of ['relaxed', 'normal', 'hard']) for (const bot of Object.keys(bots)) {
    for (const town of ['viesca', 'cepeda', 'cienegas', 'parras', 'monclova', 'torreon', 'saltillo']) {
      const runs = Array.from({ length: N }, (_, i) => play(bot, { town, difficulty }, i * 7919 + 1, 36));
      const dead = runs.filter(r => r.ended), med = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
      const at = (k, fn) => { const a = runs.filter(r => r.history[k]).map(r => fn(r.history[k])); return a.length ? Math.round(med(a)) : '-'; };
      console.log(difficulty.padEnd(8), bot.padEnd(9), town.padEnd(9), 'bankrupt', String(Math.round(dead.length / N * 100)).padStart(3) + '%',
        'median month', String(dead.length ? med(dead.map(r => r.ended.month + 1)) : '-').padStart(3),
        '| visits m1/6/12/24', [0, 5, 11, 23].map(k => at(k, h => h.result.seen)).join('/'), '| cash m3/6/12/24', [2, 5, 11, 23].map(k => at(k, h => h.closing.cash)).join('/'),
        '| rep12', at(11, h => h.closing.reputation), 'en12', at(11, h => h.closing.energy));
    }
  }
}
