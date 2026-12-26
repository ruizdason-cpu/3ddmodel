// Rules tests. Usage: node tests/run-tests.js
const assert = require('assert'), CT = require('./load.js');
const { team: T, stock: K, equipment: Q, state: S, month: M, finance: F, events: E, random: R, demand: D } = CT.rules;
const cfg = o => ({ player: 'T', clinic: 'T', country: 'MX', state: 'COA', town: 'parras', background: 'pharmacy', difficulty: 'normal', savings: 100000, bank: 60000, family: 20000, ...o });
const tests = [], test = (name, fn) => tests.push([name, fn]);
const finite = o => JSON.stringify(o, (k, v) => { if (typeof v === 'number') assert(Number.isFinite(v), 'bad number at ' + k); return v; });
const pickOf = (a, r) => a[Math.floor(r() * a.length)];

// Adds one employee with the given role, whoever is looking for work.
function team(s, role, o) { s.staff.push({ id: ++s.personCount, name: 'P' + s.personCount, role, skill: 6, reliability: 8, known: true, salary: T.market(s, role, 6), hired: s.month, morale: 70, burnout: 0, talked: -1, trained: -9, unhappy: 0, leave: 0, leaveBy: 0, off: false, sick: 0, ...o }); return s.staff[s.staff.length - 1]; }

// Plays randomly, using every lever, and calls check(state) after each month.
function fuzz(seed, months, check) {
  const src = { rng: seed * 31 + 7 }, r = () => R.next(src);
  const s = S.create(cfg({ town: pickOf(CT.data.towns, r).id, background: pickOf(CT.data.backgrounds, r).id, difficulty: pickOf(['relaxed', 'normal', 'hard'], r) }), seed);
  while (s.phase !== 'over' && s.month < months) {
    if (s.phase === 'event') E.choose(s, Math.floor(r() * E.byId(s.event.id).choices.length));
    else if (s.phase === 'plan') {
      if (r() < 0.3) Object.assign(s.choices, { fee: 50 + Math.floor(r() * 60) * 10, days: 4 + Math.floor(r() * 4), hours: 3 + Math.floor(r() * 10), marketing: Math.floor(r() * 20) * 500, pay: Math.floor(r() * 60) * 500, charity: pickOf([0, 0.05, 0.1, 0.2], r), premises: pickOf(['room', 'standard', 'plaza'], r), insurance: pickOf(['none', 'basic', 'broad'], r) });
      if (r() < 0.2) F.borrow(s, pickOf(['bank', 'financiera'], r), 5000 + Math.floor(r() * 50000));
      if (r() < 0.2 && s.loans.length) F.repay(s, pickOf(s.loans, r).id, r() * 20000);
      if (r() < 0.05) F.restructure(s);
      if (r() < 0.12 && s.candidates.length) { const c = pickOf(s.candidates, r); if (r() < 0.5) T.check(s, c.id); T.hire(s, c.id, pickOf([-0.1, 0, 0.1], r)); }
      for (const p of s.staff.slice()) { const x = r(); if (x < 0.1) T.talk(s, p.id); else if (x < 0.15) T.raise(s, p.id, p.salary * 1.1); else if (x < 0.2) T.train(s, p.id); else if (x < 0.23) T.dismiss(s, p.id); else if (x < 0.4) T.rest(s, p.id); }
      s.choices.sickPay = pickOf(Object.keys(CT.data.staff.sickPay), r);
      if (r() < 0.15) Q.buy(s, pickOf(Object.keys(CT.data.equipment), r));
      for (const e of s.equipment.slice()) { if (e.broken && r() < 0.5) Q.repair(s, e.id); else if (r() < 0.02) Q.sell(s, e.id); }
      for (const i of K.items(s)) s.choices.order[i] = r() < 0.6 ? Math.floor(r() * 150) : 0;
      s.choices.maintenance = pickOf(Object.keys(CT.data.maintenance), r); s.choices.delegate = r() < 0.5;
      Object.assign(s.plan, { priority: pickOf(Object.keys(CT.rules.debrief.priorities), r), visits: '80', cash: '50000' });
      M.run(s); check(s);
    } else M.next(s);
  }
  return s;
}

test('every peso in the ledger explains the change in cash', () => {
  for (let i = 1; i <= 300; i++) fuzz(i, 40, s => {
    const h = s.history[s.history.length - 1];
    assert.strictEqual(h.opening.cash + h.ledger.reduce((t, l) => t + l.amount, 0), h.closing.cash);
    if (s.history.length > 1) assert.strictEqual(s.history[s.history.length - 2].closing.cash, h.opening.cash);
    assert(s.staff.every(p => p.leave >= 0 && p.sick === 0 && !p.off && (!p.leave || p.leaveBy >= h.month)));
    assert(s.staff.every(p => p.salary >= T.minimum(s) && p.morale >= 0 && p.morale <= 100 && p.burnout >= 0 && p.burnout <= 100) && s.stock.every(l => l.qty > 0 && l.last > h.month) && s.equipment.every(e => e.condition >= 0));
    assert(s.loans.every(l => l.balance > 0) && s.energy >= 0 && s.energy <= 100 && s.reputation >= 0 && s.reputation <= 100);
    finite(s);
  });
});
test('bankruptcy always follows at least two months of serious cash warnings', () => {
  let n = 0;
  for (let i = 1; i <= 600; i++) {
    const s = fuzz(i, 40, () => {});
    if (!s.ended) continue;
    n++;
    const before = s.history.slice(-3, -1);
    assert(before.length === 2 && before.every(h => h.warnings.some(w => w.id === 'cash')), 'seed ' + i);
    assert(before[1].warnings.some(w => w.level === 'final'));
    finite(CT.rules.debrief.report(s));
  }
  assert(n > 50, 'too few bankruptcies to test: ' + n);
});
test('a loaded save continues exactly like the original', () => {
  const s = fuzz(12, 6, () => {}), copy = CT.save.parse(JSON.stringify(s)).state;
  const go = x => { for (let i = 0; i < 40 && x.phase !== 'over'; i++) x.phase === 'event' ? E.choose(x, 1) : x.phase === 'plan' ? M.run(x) : M.next(x); return JSON.stringify(x); };
  assert.strictEqual(go(copy), go(s));
});
test('damaged saves are refused with a reason', () => {
  const good = JSON.stringify(fuzz(3, 4, () => {}));
  for (const t of ['', 'hello', 'null', '[]', '{}', good.slice(0, 200)]) assert(CT.save.parse(t).error);
  for (const [k, v] of [['version', 9], ['cash', '5'], ['loans', null], ['phase', 'x'], ['choices', {}], ['history', [1]]]) assert(CT.save.parse(JSON.stringify({ ...JSON.parse(good), [k]: v })).error, k);
});
test('RESICO tax matches the table in the law', () => {
  const s = S.create(cfg(), 1);
  for (const [income, tax] of [[25000, 250], [25001, 275.011], [50000, 550], [83333, 1249.995], [200000, 4000], [300000, 7500]]) assert(Math.abs(F.incomeTax(s, income, 0) - tax) < 0.01, income);
});
test('income over the yearly limit leaves RESICO', () => {
  const s = S.create(cfg(), 1); s.yearIncome = 4999999; M.run(s);
  assert.strictEqual(s.regime, 'general');
});
test('loans are fully repaid on schedule', () => {
  const s = S.create(cfg({ savings: 160000 }), 1);
  for (let i = 0; i < 24; i++) F.payLoans(s);
  assert(!s.loans.some(l => l.lender === 'family') && s.loans.length === 1);
  for (let i = 0; i < 12; i++) F.payLoans(s);
  assert.strictEqual(s.loans.length, 0);
});
test('interest-only months do not shorten the loan, and work once', () => {
  const s = S.create(cfg({ family: 0 }), 1);
  assert(F.restructure(s) && !F.restructure(s));
  for (let i = 0; i < 4; i++) F.payLoans(s);
  assert(s.loans[0].balance === 60000 && s.loans[0].monthsLeft === 36);
});
test('lenders refuse what they should', () => {
  const s = S.create(cfg(), 1);
  assert(!F.borrow(s, 'bank', 5000) && !F.borrow(s, 'financiera', 60001) && !F.borrow(s, 'financiera', NaN) && !F.borrow(s, 'financiera', -5000) && F.borrow(s, 'financiera', 60000) && !F.borrow(s, 'financiera', 5000));
});
test('every event choice and outcome applies cleanly', () => {
  for (const ev of CT.data.events) for (const ch of ev.choices) for (const o of ch.outcomes || [ch]) {
    const s = S.create(cfg({ savings: 160000 }), 5); s.history.push({}); s.month = 5;
    for (let i = 0; i < 2; i++) { team(s, 'nurse'); s.staff[i].hired = 0; }
    s.event = E.open(s, ev.id);
    assert(o.result && o.effects, ev.id);
    E.apply(s, ev, o.effects); finite(s);
    for (const l of [o.effects.later, o.effects.later2]) if (l && l.event) assert(E.byId(l.event));
    for (const t of (ev.text + ch.label + o.result).matchAll(/\[\[(.+?)\]\]/g)) assert(CT.data.glossary[t[1]], t[1]);
    for (const t of [ev.title, ev.text, ch.label, o.result]) assert(!/[{}]|undefined/.test(E.text(s, t)), t);
  }
});
test('insurance pays its share of a claim', () => {
  for (const [id, own] of [['none', 38000], ['basic', 13300], ['broad', 1900]]) {
    const s = S.create(cfg(), 1), before = s.cash; s.insurance = id;
    E.apply(s, { title: 'x' }, { claim: 38000 });
    assert.strictEqual(before - s.cash, own);
  }
});
test('you cannot open with less than the setup cost', () => assert.throws(() => S.create(cfg({ savings: 60000, bank: 0, family: 0 }), 1)));
test('every town and background can be played', () => {
  for (const t of CT.data.towns) for (const b of CT.data.backgrounds) { const s = S.create(cfg({ town: t.id, background: b.id }), 1); M.run(s); finite(s); assert(s.history[0].result.seen > 20); }
});

test('supplies are used oldest first and thrown away after their last month', () => {
  const s = S.create(cfg(), 1); s.stock = [];
  K.add(s, 'injectables', 10, 40, 5); K.add(s, 'injectables', 10, 40, 1);
  assert.strictEqual(K.take(s, 'injectables', 6), 6);
  assert.strictEqual(K.expiring(s, 'injectables', 0), 4);
  assert.strictEqual(K.expire(s).value, 160);
  assert.strictEqual(K.onHand(s, 'injectables'), 10);
  assert.strictEqual(K.take(s, 'injectables', 50), 10);
});
test('running out of basic supplies costs double, and other shortages lose income', () => {
  const a = S.create(cfg(), 1), b = S.create(cfg(), 1); b.stock = [];
  M.run(a); M.run(b);
  assert(b.ledger.some(l => l.label.startsWith('Emergency')) && !a.ledger.some(l => l.label.startsWith('Emergency')));
  assert(b.history[0].result.missed > 0 && b.history[0].result.income < a.history[0].result.income && b.history[0].news.length >= 2);
});
test('severance follows the law, and a new hire costs nothing to let go', () => {
  const s = S.create(cfg(), 1), p = team(s, 'nurse', { salary: 15200 });
  s.month = 24;   // two years: 3 months + (20 + 12) days for each year, January so no aguinaldo yet
  assert.strictEqual(T.severance(s, p), 15200 * 3 + 500 * 32 * 2);
  p.hired = 24; assert.strictEqual(T.severance(s, p), 0);
});
test('leaving pays the vacation earned, with its premium', () => {
  const s = S.create(cfg(), 1), p = team(s, 'nurse', { salary: 30400, hired: 0 }); s.month = 6;   // half of 12 days, plus 25%
  assert.strictEqual(Math.round(T.vacationOwed(s, p)), 7500);
  p.leave = 4; assert.strictEqual(Math.round(T.vacationOwed(s, p)), 12500);
});
test('vacation days follow the table in the law', () => assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 6, 10, 11, 16].map(y => T.daysFor(y)), [0, 12, 14, 16, 18, 20, 22, 22, 24, 26]));
test('vacation is earned after a year, costs the premium, lowers capacity and cannot wait past six months', () => {
  const s = S.create(cfg({ savings: 160000 }), 1), p = team(s, 'nurse', { salary: 30400 });
  const turn = () => { s.cash = 200000; s.opening.cash = 200000; M.run(s); M.next(s); if (s.phase === 'event') { s.event = null; s.phase = 'plan'; } p.morale = 80; };
  while (s.month < 12) turn();
  p.sick = 0; assert(p.leave === 12 && p.leaveBy === 17 && !p.off);
  const before = D.capacity(s, s.choices); assert(T.rest(s, p.id) && p.off && D.capacity(s, s.choices) < before);
  assert.strictEqual(F.knownCosts(s, s.choices).find(k => k.label === 'Vacation premium').amount, 3000);
  T.rest(s, p.id); while (s.month < 17) turn();
  assert(p.off && !T.rest(s, p.id)); turn(); assert(p.leave === 0 && !p.off);
});
test('sick pay: the IMSS covers 60% from the fourth day, and each policy pays its part', () => {
  const s = S.create(cfg(), 1), p = team(s, 'nurse', { salary: 30400, sick: 13 });
  for (const [id, cut] of [['law', 13000], ['three', 10000], ['full', 6000]]) assert.strictEqual(Math.round(T.sickCut(s, { ...s.choices, sickPay: id }, p)), cut, id);
});
test('profit sharing: a tenth, half by days and half by salary, with the legal limits', () => {
  const y = (base, doctor) => ({ base, doctor, people: [{ id: 1, name: 'a', time: 12, wages: 120000, salary: 10000 }, { id: 2, name: 'b', time: 6, wages: 120000, salary: 20000 }] });
  assert.deepStrictEqual(T.shareOut(y(120000)).people.map(e => e.amount), [7000, 5000]);
  assert.deepStrictEqual(T.shareOut(y(900000)).people.map(e => e.amount), [10000, 20000]);
  assert.deepStrictEqual(T.shareOut(y(900000, true)).people.map(e => e.amount), [30000, 37500]);
  assert.strictEqual(T.shareOut(y(-5000)).amount, 0);
});
test('profit sharing skips the first year and is paid in June, also to people who left', () => {
  const s = S.create(cfg({ town: 'saltillo', savings: 160000 }), 3); team(s, 'nurse'); team(s, 'administrator');
  const paid = [];
  while (s.month < 31) {
    if (s.month === 26) s.staff = [];
    s.cash = 300000; s.opening.cash = 300000; s.panel = Math.max(s.panel, 500); s.staff.forEach(p => { p.morale = 80; });
    M.run(s); const x = s.history[s.history.length - 1]; if (x.result.sharing) paid.push([x.month, x.result.sharing]);
    M.next(s); if (s.phase === 'event') { s.event = null; s.phase = 'plan'; }
    if (s.month === 24) assert(s.sharingDue && s.sharingDue.people.length >= 1);
  }
  assert(paid.length === 1 && paid[0][0] === 29 && paid[0][1] > 1000 && s.sharingDue === null, JSON.stringify(paid));
});
test('aguinaldo is 15 days for a full year and in proportion for less', () => {
  const s = S.create(cfg(), 1), p = team(s, 'nurse', { salary: 30400, hired: 0 }); s.month = 11;
  assert.strictEqual(Math.round(T.aguinaldo(s, p)), 15000);
  p.hired = 6; assert.strictEqual(Math.round(T.aguinaldo(s, p)), 7500);
  assert(F.knownCosts(s, s.choices).some(k => k.label.startsWith('Aguinaldo')));
});
test('nobody earns less than the minimum wage, at the border or elsewhere', () => {
  for (const t of CT.data.towns) for (let i = 1; i < 40; i++) { const s = S.create(cfg({ town: t.id }), i); for (const c of s.candidates) assert(T.offerFor(s, c, -0.1) >= CT.data.staff.minimumDaily[t.border ? 'border' : 'general'] * 30.4); }
});
test('a second doctor needs a room and an exam room set', () => {
  const s = S.create(cfg(), 1), alone = D.capacity(s, s.choices); team(s, 'doctor');
  assert.strictEqual(T.doctorsWorking(s, s.choices).length, 0);
  Q.add(s, 'exam', 100);
  assert(T.doctorsWorking(s, s.choices).length === 1 && D.capacity(s, s.choices) > alone * 1.4);
  assert(T.room(s, 'doctor') && !T.room(s, 'nurse') && T.room(s, 'nurse', 'room') === '');
});
test('staff overtime starts above the legal week, which gets shorter', () => {
  const s = S.create(cfg(), 1), ch = { ...s.choices, days: 6, hours: 8 };
  assert.strictEqual(T.hours(s, ch).overtime, 2); s.month = 36; assert.strictEqual(T.hours(s, ch).overtime, 8);
});
test('neglected staff show it at least a month before they resign', () => {
  let quits = 0;
  for (let i = 1; i <= 80; i++) {
    const s = S.create(cfg({ difficulty: 'relaxed', savings: 160000 }), i); team(s, 'nurse', { salary: T.minimum(s) }); s.staff[0].skill = 9;
    let warned = false;
    while (s.phase !== 'over' && s.month < 24 && s.staff.length) {
      if (s.phase === 'event') E.choose(s, E.byId(s.event.id).choices.length - 1); else if (s.phase === 'debrief') M.next(s);
      else { warned = s.warnings.some(w => w.id.startsWith('unhappy')); Object.assign(s.choices, { days: 7, hours: 9 }); s.cash = 90000; s.opening.cash = 90000; M.run(s); if (!s.staff.length) { quits++; assert(warned, 'seed ' + i); } }
    }
  }
  assert(quits > 20, 'quits ' + quits);
});
test('worn equipment breaks more often than maintained equipment', () => {
  const count = plan => { let n = 0; for (let i = 1; i <= 150; i++) { const s = S.create(cfg(), i); for (let m = 0; m < 48; m++) { Q.close(s, plan, 0.9); if (s.equipment[0].broken) { n++; Q.repair(s, s.equipment[0].id); } } } return n; };
  const none = count('none'), full = count('full'); assert(none > full * 4, none + ' ' + full);
});
test('an administrator orders what is needed', () => {
  const s = S.create(cfg(), 1); team(s, 'administrator'); s.choices.delegate = true; s.stock = [];
  M.run(s); assert.strictEqual(s.history[0].result.missed + s.history[0].result.emergency, 0);
});
test('a Phase 1 save is brought up to date and keeps playing', () => {
  const s = JSON.parse(JSON.stringify(fuzz(4, 5, () => {})));
  s.version = 1; for (const k of ['staff', 'candidates', 'personCount', 'equipment', 'equipmentCount', 'stock']) delete s[k];
  for (const k of ['maintenance', 'delegate', 'order']) delete s.choices[k];
  s.totals = { claims: 0 }; s.event = null; s.phase = 'plan';
  for (const h of s.history) { delete h.news; delete h.used; for (const k of ['team', 'payroll', 'use', 'missed', 'emergency', 'expired', 'services', 'consults']) delete h.result[k]; for (const k of ['maintenance', 'delegate', 'order']) delete h.choices[k]; }
  const r = CT.save.parse(JSON.stringify(s)); assert(!r.error, r.error);
  for (let i = 0; i < 60 && r.state.phase !== 'over'; i++) r.state.phase === 'event' ? E.choose(r.state, 0) : r.state.phase === 'plan' ? M.run(r.state) : M.next(r.state);
  finite(CT.rules.debrief.report(r.state));
  assert(CT.save.parse('{"version":1}').error);
});
test('a save from before vacations and profit sharing is brought up to date', () => {
  const s = S.create(cfg({ savings: 160000 }), 4); team(s, 'nurse');
  while (s.month < 15) { s.cash = 200000; s.staff.forEach(p => { p.morale = 80; }); M.run(s); M.next(s); if (s.phase === 'event') { s.event = null; s.phase = 'plan'; } }
  const old = JSON.parse(JSON.stringify(s)); old.version = 2; delete old.sharing; delete old.sharingDue; delete old.choices.sickPay;
  for (const p of old.staff) for (const k of ['leave', 'leaveBy', 'off', 'sick']) delete p[k];
  const r = CT.save.parse(JSON.stringify(old)); assert(!r.error, r.error);
  assert(r.state.staff[0].leave === 12 && r.state.staff[0].leaveBy === 17 && r.state.sharing.people[0].time === 3);
  for (let i = 0; i < 80 && r.state.phase !== 'over'; i++) { r.state.phase === 'event' ? E.choose(r.state, 0) : r.state.phase === 'plan' ? M.run(r.state) : M.next(r.state); finite(r.state); }
});

let failed = 0;
for (const [name, fn] of tests) { try { fn(); console.log('ok    ' + name); } catch (e) { failed++; console.log('FAIL  ' + name + '\n      ' + e.stack.split('\n').slice(0, 4).join('\n      ')); } }
console.log(failed ? `${failed} failed` : `All ${tests.length} passed`);
process.exit(failed ? 1 : 0);
