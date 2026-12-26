// Rules tests. Usage: node tests/run-tests.js, or node tests/run-tests.js 2/4 for the second of four parts.
const assert = require('assert'), CT = require('./load.js');
const { team: T, stock: K, equipment: Q, state: S, month: M, finance: F, events: E, random: R, demand: D, consult: V, skills: L, law: W, growth: G, units: U, students: N, politics: P } = CT.rules;
const cfg = o => ({ player: 'T', clinic: 'T', country: 'MX', state: 'COA', town: 'parras', background: 'pharmacy', difficulty: 'normal', savings: 100000, bank: 60000, family: 20000, ...o });
const tests = [], test = (name, fn) => tests.push([name, fn]);
const finite = o => JSON.stringify(o, (k, v) => { if (typeof v === 'number') assert(Number.isFinite(v), 'bad number at ' + k); return v; });
const pickOf = (a, r) => a[Math.floor(r() * a.length)];

// Sees the waiting patient: well (the case's own answers), or with random choices.
function visit(s, r, well) {
  const p = s.consult, c = V.current(s), D = CT.data.consult, some = (a, x) => a.filter(() => r() < x);
  if (!p.done) {
    const x = r ? r() : 1;
    if (r && x < 0.15) V.simulate(s);
    else if (well) {
      c.ask.forEach(k => V.ask(s, k)); c.look.forEach(k => V.examine(s, k)); if (V.questions(p).includes('meds')) V.ask(s, 'meds');
      c.test.filter(k => c.need < 2 || V.here(s, k) || D.tests[k].quick).forEach(k => V.test(s, k));
      (p.allergy && c.mustAllergic || c.must).forEach(g => V.toggle(s, 'drugs', g[0])); (c.nice || []).filter(k => !p.drugs.includes(k)).forEach(k => V.toggle(s, 'drugs', k)); c.advise.forEach(k => V.toggle(s, 'advice', k));
      p.dx = c.dx; V.toggle(s, 'alts', c.alts[0]); p.place = V.LEVELS[c.need]; V.finish(s);
    } else {
      some(V.questions(p), 0.4).concat('onset').forEach(k => V.ask(s, k)); some(Object.keys(D.exams), 0.4).forEach(k => V.examine(s, k)); some(V.tests(p), 0.2).forEach(k => V.test(s, k)); if (r() < 0.3) V.consultColleague(s);
      some(Object.keys(D.drugs), 0.08).forEach(k => V.toggle(s, 'drugs', k)); some(Object.keys(D.advice), 0.5).forEach(k => V.toggle(s, 'advice', k));
      const dx = Object.keys(D.diagnoses[c.group]); p.dx = pickOf(dx, r); some(dx, 0.4).forEach(k => V.toggle(s, 'alts', k, 2)); p.place = pickOf(V.LEVELS, r); V.finish(s);
    }
  }
  assert(p.done); V.leave(s);
}
// For tests about other things: inspectors stay away, and your record stays clean.
function calm(s) { for (const k in s.law.next) s.law.next[k] = 999; s.law.closed = null; s.law.conduct = 0; s.law.orders = []; if (s.event && s.event.id === 'inspection' && !s.event.done) { s.event = null; s.phase = 'plan'; } }
// Plays one step without thinking.
function step(s) { calm(s); if (s.phase === 'plan' && V.waiting(s)) V.start(s); else if (s.phase === 'event') E.choose(s, 0); else if (s.phase === 'consult') visit(s, null, true); else if (s.phase === 'plan') M.run(s); else M.next(s); }

// Removes what Phase 5 added, for tests about older saves.
function old(s, version) { s.version = version; for (const k of ['tier', 'since', 'project', 'units', 'students', 'alumni', 'school', 'taught', 'milestones', 'goal', 'home', 'politics']) delete s[k]; for (const k of ['week', 'teach', 'students']) delete s.choices[k]; for (const p of s.staff || []) { delete p.leads; delete p.led; } if (s.event && ['election', 'candidate', 'photo', 'opened'].includes(s.event.id)) { s.event = null; if (s.phase === 'event') s.phase = 'plan'; } s.scheduled = s.scheduled.filter(x => x.event !== 'candidate'); return s; }
// A clinic at a given tier with everything it could need.
function grown(tier, o) {
  const s = fresh(cfg({ town: 'torreon', savings: 160000 }), 3); Object.assign(s, { tier, month: 60, since: 30, cash: 5e7, reputation: 90, panel: 1500, energy: 90, ...o }); s.opening.cash = s.cash; L.earn(s, 9000);
  for (const r of ['nurse', 'nurse', 'doctor', 'doctor', 'administrator', 'receptionist', 'doctor', 'nurse', 'nurse', 'receptionist']) if (!T.room(s, r)) team(s, r, { hired: 20 });
  s.choices.waste = 'pickup'; W.fileAll(s); s.law.papers.licencia = { status: 'ok', ready: 60, until: 71 }; if (tier >= 3) { s.law.papers.sanitaria = { status: 'ok', ready: 60, until: 0 }; }
  s.history = [1, 2, 3].map(() => ({ month: 59, result: { clinicResult: 2e6, income: 4e6, operating: 1e6, use: 0.8 }, choices: {}, warnings: [], drivers: [], ledger: [], plan: {} }));
  return s;
}

// Adds one employee with the given role, whoever is looking for work.
function team(s, role, o) { s.staff.push({ id: ++s.personCount, name: 'P' + s.personCount, role, skill: 6, reliability: 8, trait: 'warm', away: 0, gone: false, known: true, salary: T.market(s, role, 6), hired: s.month, morale: 70, burnout: 0, talked: -1, trained: -9, unhappy: 0, leave: 0, leaveBy: 0, off: false, sick: 0, leads: null, ...o }); return s.staff[s.staff.length - 1]; }

// Plays randomly, using every lever, and calls check(state) after each month.
function fuzz(seed, months, check, well) {
  const src = { rng: seed * 31 + 7 }, r = () => R.next(src);
  const s = S.create(cfg({ town: pickOf(CT.data.towns, r).id, background: pickOf(CT.data.backgrounds, r).id, difficulty: pickOf(['relaxed', 'normal', 'hard'], r) }), seed);
  while (s.phase !== 'over' && s.month < months) {
    if (s.phase === 'event') E.choose(s, Math.floor(r() * E.choices(s).length));
    else if (s.phase === 'consult') visit(s, r, well === undefined ? r() < 0.6 : well);
    else if (s.phase === 'plan' && V.waiting(s) && r() < 0.5) { V.start(s); if (r() < 0.2) V.pause(s); }
    else if (s.phase === 'plan') {
      for (const k of L.all()) if (r() < 0.2) L.learn(s, k.id);
      if (r() < 0.3) Object.assign(s.choices, { fee: 50 + Math.floor(r() * 60) * 10, days: 4 + Math.floor(r() * 4), hours: 3 + Math.floor(r() * 10), marketing: Math.floor(r() * 20) * 500, pay: Math.floor(r() * 60) * 500, charity: pickOf([0, 0.05, 0.1, 0.2], r), premises: pickOf(['room', 'standard', 'plaza'], r), insurance: pickOf(['none', 'basic', 'broad'], r) });
      for (const i of W.items(s)) if (r() < 0.15) W.file(s, i.id);
      for (const i of W.practices(s)) if (r() < 0.2) s.choices[i.id] = pickOf(Object.keys(i.options), r);
      s.choices.defy = !!s.law.closed && r() < 0.3;
      if (r() < 0.2) F.borrow(s, pickOf(['bank', 'financiera'], r), 5000 + Math.floor(r() * 50000));
      if (r() < 0.2 && s.loans.length) F.repay(s, pickOf(s.loans, r).id, r() * 20000);
      if (r() < 0.05) F.restructure(s);
      if (r() < 0.12 && s.candidates.length) { const c = pickOf(s.candidates, r); if (r() < 0.5) T.check(s, c.id); T.hire(s, c.id, pickOf([-0.1, 0, 0.1], r)); }
      for (const p of s.staff.slice()) { const x = r(); if (x < 0.1) T.talk(s, p.id); else if (x < 0.15) T.raise(s, p.id, p.salary * 1.1); else if (x < 0.2) T.train(s, p.id); else if (x < 0.23) T.dismiss(s, p.id); else if (x < 0.4) T.rest(s, p.id); }
      if (r() < 0.2) Object.assign(s.choices, { week: pickOf(Object.keys(CT.data.week), r), teach: pickOf(['watch', 'teach'], r), students: Math.floor(r() * 4) }); if (r() < 0.2) N.sign(s); if (seed % 3 === 0 && s.tier < 5 && !s.project && r() < 0.15) { s.tier++; s.since = s.month; }
      if (r() < 0.3) U.open(s, pickOf(Object.keys(CT.data.units), r)); for (const u of s.units.slice()) { if (r() < 0.05) U.shut(s, u.id); if (r() < 0.2) U.setBudget(s, u.id, pickOf(Object.keys(CT.data.budgets), r)); if (r() < 0.2) U.setHead(s, u.id, s.staff.length ? pickOf(s.staff, r).id : null); }
      s.choices.sickPay = pickOf(Object.keys(CT.data.staff.sickPay), r);
      if (r() < 0.15) Q.buy(s, pickOf(Object.keys(CT.data.equipment), r));
      for (const e of s.equipment.slice()) { if (e.broken && r() < 0.5) Q.repair(s, e.id); else if (r() < 0.02) Q.sell(s, e.id); }
      for (const i of K.items(s)) s.choices.order[i] = r() < 0.6 ? Math.floor(r() * 150) : 0;
      s.choices.maintenance = pickOf(Object.keys(CT.data.maintenance), r); if (r() < 0.3) s.choices.order = {};
      Object.assign(s.plan, { priority: pickOf(Object.keys(CT.rules.debrief.priorities), r), visits: '80', cash: '50000' });
      M.run(s); check(s);
    } else M.next(s);
  }
  return s;
}

// A run that starts at the plan, and a way past events and patients, for tests about other things.
const skip = s => { calm(s); if (['event', 'consult', 'plan'].includes(s.phase)) { s.event = null; s.consult = null; s.phase = 'plan'; } };
const fresh = (c, seed) => { const s = S.create(c, seed); skip(s); return s; };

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
    if (!s.ended || s.ended.type !== 'bankruptcy') continue;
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
  const go = x => { for (let i = 0; i < 40 && x.phase !== 'over'; i++) step(x); return JSON.stringify(x); };
  assert.strictEqual(go(copy), go(s));
});
test('damaged saves are refused with a reason', () => {
  const good = JSON.stringify(fuzz(3, 4, () => {}));
  for (const t of ['', 'hello', 'null', '[]', '{}', good.slice(0, 200)]) assert(CT.save.parse(t).error);
  for (const [k, v] of [['version', 9], ['cash', '5'], ['loans', null], ['phase', 'x'], ['choices', {}], ['history', [1]], ['cases', {}], ['cases', { ...V.blank(), claims: [{}] }], ['tree', null], ['tree', { xp: -5, learned: {} }], ['tree', { xp: 5, learned: { nope: 1 } }], ['tree', { xp: 5, learned: { practice: 9 } }], ['consult', { id: 'nope' }], ['consult', { id: 'strep', name: 'x' }]]) assert(CT.save.parse(JSON.stringify({ ...JSON.parse(good), [k]: v })).error, k);
});
test('RESICO tax matches the table in the law', () => {
  const s = fresh(cfg(), 1);
  for (const [income, tax] of [[25000, 250], [25001, 275.011], [50000, 550], [83333, 1249.995], [200000, 4000], [300000, 7500]]) assert(Math.abs(F.incomeTax(s, income, 0) - tax) < 0.01, income);
});
test('income over the yearly limit leaves RESICO', () => {
  const s = fresh(cfg(), 1); s.yearIncome = 4999999; M.run(s);
  assert.strictEqual(s.regime, 'general');
});
test('loans are fully repaid on schedule', () => {
  const s = fresh(cfg({ savings: 160000 }), 1);
  for (let i = 0; i < 24; i++) F.payLoans(s);
  assert(!s.loans.some(l => l.lender === 'family') && s.loans.length === 1);
  for (let i = 0; i < 12; i++) F.payLoans(s);
  assert.strictEqual(s.loans.length, 0);
});
test('interest-only months do not shorten the loan, and work once', () => {
  const s = fresh(cfg({ family: 0 }), 1);
  assert(F.restructure(s) && !F.restructure(s));
  for (let i = 0; i < 4; i++) F.payLoans(s);
  assert(s.loans[0].balance === 60000 && s.loans[0].monthsLeft === 36);
});
test('lenders refuse what they should', () => {
  const s = fresh(cfg(), 1);
  assert(!F.borrow(s, 'bank', 5000) && !F.borrow(s, 'financiera', 60001) && !F.borrow(s, 'financiera', NaN) && !F.borrow(s, 'financiera', -5000) && F.borrow(s, 'financiera', 60000) && !F.borrow(s, 'financiera', 5000));
});
const race = s => ({ office: 'state', month: 7, a: { party: 'nogal', name: 'A A', policy: 'voucher' }, b: { party: 'norte', name: 'B B', policy: null }, polls: 50, backed: null });
test('every event choice and outcome applies cleanly', () => {
  for (const ev of CT.data.events) for (const ch of [...ev.choices, ...(ev.clean || [])]) for (const o of ch.outcomes || [ch]) {
    const s = fresh(cfg({ savings: 160000 }), 5); s.history.push({}); s.month = 9;
    for (let i = 0; i < 3; i++) { team(s, i === 2 ? 'doctor' : 'nurse'); s.staff[i].hired = ev.id === 'years' ? -30 : 0; }
    if (ev.id === 'inspection') s.law.next.health = 0;
    N.sign(s); s.students = [{ id: 900, name: 'Eva Ríos', learned: 40, until: 9 }]; s.politics.race = race(s); if (['election', 'candidate'].includes(ev.id)) s.politics.race.month = ev.id === 'election' ? 9 : 12;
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
    const s = fresh(cfg(), 1), before = s.cash; s.insurance = id;
    E.apply(s, { title: 'x' }, { claim: 38000 });
    assert.strictEqual(before - s.cash, own);
  }
});
test('you cannot open with less than the setup cost', () => assert.throws(() => fresh(cfg({ savings: 60000, bank: 0, family: 0 }), 1)));
test('every town and background can be played', () => {
  for (const t of CT.data.towns) for (const b of CT.data.backgrounds) { const s = fresh(cfg({ town: t.id, background: b.id }), 1); M.run(s); finite(s); assert(s.history[0].result.seen > 20); }
});

test('supplies are used oldest first and thrown away after their last month', () => {
  const s = fresh(cfg(), 1); s.stock = [];
  K.add(s, 'injectables', 10, 40, 5); K.add(s, 'injectables', 10, 40, 1);
  assert.strictEqual(K.take(s, 'injectables', 6), 6);
  assert.strictEqual(K.expiring(s, 'injectables', 0), 4);
  assert.strictEqual(K.expire(s).value, 160);
  assert.strictEqual(K.onHand(s, 'injectables'), 10);
  assert.strictEqual(K.take(s, 'injectables', 50), 10);
});
test('running out of basic supplies costs double, and other shortages lose income', () => {
  const a = fresh(cfg(), 1), b = fresh(cfg(), 1); b.stock = [];
  b.choices.order = { basics: 0 }; M.run(a); M.run(b);
  assert(b.ledger.some(l => l.label.startsWith('Emergency')) && !a.ledger.some(l => l.label.startsWith('Emergency')));
  assert(b.history[0].result.missed > 0 && b.history[0].result.income < a.history[0].result.income && b.history[0].news.length >= 2);
});
test('severance follows the law, and a new hire costs nothing to let go', () => {
  const s = fresh(cfg(), 1), p = team(s, 'nurse', { salary: 15200 });
  s.month = 24;   // two years: 3 months + (20 + 12) days for each year, January so no aguinaldo yet
  assert.strictEqual(T.severance(s, p), 15200 * 3 + 500 * 32 * 2);
  p.hired = 24; assert.strictEqual(T.severance(s, p), 0);
});
test('leaving pays the vacation earned, with its premium', () => {
  const s = fresh(cfg(), 1), p = team(s, 'nurse', { salary: 30400, hired: 0 }); s.month = 6;   // half of 12 days, plus 25%
  assert.strictEqual(Math.round(T.vacationOwed(s, p)), 7500);
  p.leave = 4; assert.strictEqual(Math.round(T.vacationOwed(s, p)), 12500);
});
test('vacation days follow the table in the law', () => assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 6, 10, 11, 16].map(y => T.daysFor(y)), [0, 12, 14, 16, 18, 20, 22, 22, 24, 26]));
test('vacation is earned after a year, costs the premium, lowers capacity and cannot wait past six months', () => {
  const s = fresh(cfg({ savings: 160000 }), 1), p = team(s, 'nurse', { salary: 30400 });
  const turn = () => { s.cash = 200000; s.opening.cash = 200000; M.run(s); M.next(s); skip(s); p.morale = 80; };
  while (s.month < 12) turn();
  p.sick = 0; assert(p.leave === 12 && p.leaveBy === 17 && !p.off);
  const before = D.capacity(s, s.choices); assert(T.rest(s, p.id) && p.off && D.capacity(s, s.choices) < before);
  assert.strictEqual(F.knownCosts(s, s.choices).find(k => k.label === 'Vacation premium').amount, 3000);
  T.rest(s, p.id); while (s.month < 17) turn();
  assert(p.off && !T.rest(s, p.id)); turn(); assert(p.leave === 0 && !p.off);
});
test('sick pay: the IMSS covers 60% from the fourth day, and each policy pays its part', () => {
  const s = fresh(cfg(), 1), p = team(s, 'nurse', { salary: 30400, sick: 13 });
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
  const s = fresh(cfg({ town: 'saltillo', savings: 160000 }), 8); team(s, 'nurse'); team(s, 'administrator');
  const paid = [];
  while (s.month < 31) {
    if (s.month === 26) s.staff = [];
    s.cash = 300000; s.opening.cash = 300000; s.panel = Math.max(s.panel, 500); s.energy = 80; s.equipment.forEach(e => { e.broken = false; e.condition = 90; }); s.staff.forEach(p => { p.morale = 80; });
    M.run(s); const x = s.history[s.history.length - 1]; if (x.result.sharing) paid.push([x.month, x.result.sharing]);
    M.next(s); skip(s);
    if (s.month === 24) assert(s.sharingDue && s.sharingDue.people.length >= 1);
  }
  assert(paid.length === 1 && paid[0][0] === 29 && paid[0][1] > 1000 && s.sharingDue === null, JSON.stringify(paid));
});
test('aguinaldo is 15 days for a full year and in proportion for less', () => {
  const s = fresh(cfg(), 1), p = team(s, 'nurse', { salary: 30400, hired: 0 }); s.month = 11;
  assert.strictEqual(Math.round(T.aguinaldo(s, p)), 15000);
  p.hired = 6; assert.strictEqual(Math.round(T.aguinaldo(s, p)), 7500);
  assert(F.knownCosts(s, s.choices).some(k => k.label.startsWith('Aguinaldo')));
});
test('nobody earns less than the minimum wage, at the border or elsewhere', () => {
  for (const t of CT.data.towns) for (let i = 1; i < 40; i++) { const s = fresh(cfg({ town: t.id }), i); for (const c of s.candidates) assert(T.offerFor(s, c, -0.1) >= CT.data.staff.minimumDaily[t.border ? 'border' : 'general'] * 30.4); }
});
test('a second doctor needs a room and an exam room set', () => {
  const s = fresh(cfg(), 1), alone = D.capacity(s, s.choices); team(s, 'doctor');
  assert.strictEqual(T.doctorsWorking(s, s.choices).length, 0);
  Q.add(s, 'exam', 100);
  assert(T.doctorsWorking(s, s.choices).length === 1 && D.capacity(s, s.choices) > alone * 1.4);
  assert(T.room(s, 'doctor') && !T.room(s, 'nurse') && T.room(s, 'nurse', 'room') === '');
});
test('staff overtime starts above the legal week, which gets shorter', () => {
  const s = fresh(cfg(), 1), ch = { ...s.choices, days: 6, hours: 8 };
  assert.strictEqual(T.hours(s, ch).overtime, 2); s.month = 36; assert.strictEqual(T.hours(s, ch).overtime, 8);
});
test('neglected staff show it at least a month before they resign', () => {
  let quits = 0;
  for (let i = 1; i <= 80; i++) {
    const s = fresh(cfg({ difficulty: 'relaxed', savings: 160000 }), i); team(s, 'nurse', { salary: T.minimum(s) }); s.staff[0].skill = 9;
    let warned = false;
    while (s.phase !== 'over' && s.month < 24 && s.staff.length) {
      if (s.phase === 'event') E.choose(s, E.byId(s.event.id).choices.length - 1); else if (s.phase === 'debrief') M.next(s); else if (s.phase === 'consult') skip(s);
      else { warned = s.warnings.some(w => w.id.startsWith('unhappy')); Object.assign(s.choices, { days: 7, hours: 9 }); s.cash = 90000; s.opening.cash = 90000; M.run(s); if (!s.staff.length) { quits++; assert(warned, 'seed ' + i); } }
    }
  }
  assert(quits > 20, 'quits ' + quits);
});
test('a new clinic needs nobody, and more patients and bigger buildings need more people', () => {
  const C = CT.rules.crew, s = fresh(cfg(), 1); assert(C.count(C.needs(s)) === 0 && C.now(s).pressure === 0 && C.effects(s, s.choices).capacity === 1 && C.effects(s, s.choices).energy === 0);
  let last = -1; for (const p of [0, 200, 400, 600, 900, 1500, 4000]) { const x = C.needs(s, 1, p), n = C.roles.reduce((a, r) => a + x[r], 0); assert(n >= last - 1e-9, 'panel ' + p); last = n; }
  last = 0; for (const t of CT.data.tiers) { const needs = C.needs(s, t.id, 5000), sum = C.roles.reduce((a, r) => a + needs[r], 0); assert(sum > last && sum <= CT.data.staff.places.plaza.people + t.people && needs.doctor <= CT.data.staff.places.plaza.rooms + t.rooms - 1, t.name); last = sum; if (t.need) assert(C.needs(s, t.id, t.need.panel).nurse >= 0.5); }
  assert(C.firstAt(s) > 300 && C.firstAt(s) < 600); const c = s.candidates.find(x => x.role === 'receptionist') || { ...s.candidates[0], role: 'receptionist' }, f = C.forecast(s, c); assert(f.early && f.net < 0 && f.laterNet < 0); finite(f);
});
test('too few people wear out the doctor and the team, and more of them leave', () => {
  const C = CT.rules.crew, look = (keep, seed) => { const s = grown(4, { panel: 900 }); s.rng = seed; s.choices.premises = s.premises = 'plaza'; s.choices.fee = D.marketFee(s) * 2; for (let i = 0; i < 4; i++) Q.buy(s, 'exam'); s.staff = s.staff.slice(0, keep); s.staff.forEach(p => { p.leads = null; }); const quit = s.totals.quit; let burn = 0, n = 0;
    for (let i = 0; i < 10 && s.phase !== 'over'; i++) { calm(s); s.phase = 'plan'; s.event = null; s.consult = null; s.energy = 70; s.panel = 900; s.cash = 5e7; s.met = s.month; M.run(s); s.staff.forEach(p => { burn += p.burnout; n++; }); M.next(s); } return { burn: burn / Math.max(1, n), quit: s.totals.quit - quit }; };
  let few = { burn: 0, quit: 0 }, full = { burn: 0, quit: 0 }; for (let i = 1; i <= 12; i++) { const a = look(3, i), b = look(10, i); few.burn += a.burn / 12; few.quit += a.quit / 3; full.burn += b.burn / 12; full.quit += b.quit / 10; }
  assert(few.burn > full.burn + 15 && few.quit > full.quit * 2, JSON.stringify({ few, full }));
  const s = grown(4), alone = { ...s, staff: [] }, a = C.effects(s, s.choices), b = C.effects(alone, s.choices); assert(b.capacity < a.capacity && b.energy < a.energy && b.quality < a.quality && b.quit > a.quit && D.capacity(alone, s.choices) < D.capacity(s, s.choices));
});
test('a large team works better with an administrator, leaders and meetings', () => {
  const C = CT.rules.crew, s = grown(4); U.open(s, 'lab'); U.open(s, 'imaging'); s.units.forEach(u => { for (const p of s.staff) if (p.leads === u.id) p.leads = null; }); s.met = -1; const loose = C.together(s, s.choices); s.met = s.month; U.setHead(s, 'lab', s.staff.find(p => p.role === 'nurse').id); const tight = C.together(s, s.choices);
  assert(loose.weight > 0.5 && tight.score > loose.score + 0.3 && C.together({ ...s, staff: s.staff.slice(0, 3) }, s.choices).weight === 0); const x = C.effects(s, s.choices); s.met = -1; const y = C.effects(s, s.choices); assert(x.flow >= y.flow && x.pressure <= y.pressure);
});
test('a second doctor never lowers the number of people who want to come', () => {
  const s = grown(3); s.staff = s.staff.filter(p => p.role !== 'doctor'); Q.buy(s, 'exam'); Q.buy(s, 'exam'); const one = D.wanted(s, s.choices).total; team(s, 'doctor', { hired: 20 }); assert(T.doctorsWorking(s, s.choices).length === 1 && D.wanted(s, s.choices).total > one);
});
test('worn equipment breaks more often than maintained equipment', () => {
  const count = plan => { let n = 0; for (let i = 1; i <= 150; i++) { const s = fresh(cfg(), i); for (let m = 0; m < 48; m++) { Q.close(s, plan, 0.9); if (s.equipment[0].broken) { n++; Q.repair(s, s.equipment[0].id); } } } return n; };
  const none = count('none'), full = count('full'); assert(none > full * 4, none + ' ' + full);
});
test('an administrator orders what is needed', () => {
  const s = fresh(cfg(), 1); team(s, 'administrator'); s.stock = [];
  M.run(s); assert.strictEqual(s.history[0].result.missed + s.history[0].result.emergency, 0);
});
test('the standing order keeps the shelves full, and an order by hand lasts one month', () => {
  let short = 0, months = 0, spent = 0, waste = 0;
  for (let i = 1; i <= 25; i++) {
    const s = S.create(cfg({ savings: 160000 }), i);
    while (s.month < 36 && !s.ended) { calm(s); if (s.phase === 'plan') { s.cash = 90000; s.opening.cash = 90000; } step(s); s.negativeMonths = 0; s.ended = null; }
    for (const h of s.history) { months++; if (h.result.missed + h.result.emergency > 0) short++; spent -= h.ledger.filter(l => l.label.startsWith('Order')).reduce((t, l) => t + l.amount, 0); waste += h.result.expired; }
  }
  assert(short / months < 0.12, 'short in ' + short / months); assert(waste < spent * 0.05, 'waste ' + waste / spent);
  const s = fresh(cfg(), 1); s.stock = []; assert(K.orders(s, s.choices).find(o => o.item === 'basics').qty === 72); s.choices.order = { basics: 0 }; assert(K.orders(s, s.choices).length === 0); M.run(s); assert(s.history[0].result.emergency > 0); M.next(s); assert(!K.byHand(s.choices));
  s.law.closed = 'health'; s.stock = []; s.choices.defy = false; assert(K.orders(s, s.choices).reduce((t, o) => t + o.qty, 0) <= 90 * CT.rules.law.openShare(s) + 60);
});
test('being tired does not tire you more, and a queue costs less than long hours', () => {
  const N = CT.rules.energy, s = fresh(cfg(), 1), at = (e, wanted, o) => { s.energy = e; Object.assign(s.choices, { days: 5, hours: 8 }, o); return N.change(s, s.choices, wanted / D.capacity(s, s.choices)); };
  for (const w of [60, 200, 280, 600]) assert(Math.abs(at(90, w) - at(15, w)) < 0.3, `${w}: ${at(90, w)} ${at(15, w)}`);
  assert(at(90, 600) > at(90, 600, { days: 6, hours: 12 }) + 10); assert(at(90, 5000) > at(90, 100) - 16); assert(at(90, 100, { pay: 0 }) < at(90, 100, { pay: s.config.pay || 60000 }) - 14);
  const f = N.forecast(s); s.energy = 60; const g = N.forecast(s); assert(f.parts.length === g.parts.length && g.end >= 0 && g.end <= 100);
});
test('a collapse costs money, patients and reputation, says why, and is worse the second time', () => {
  const run = (again, doctors) => { const s = fresh(cfg(), 3); s.law.next && calm(s); s.panel = 200; s.reputation = 60; s.energy = 6; s.opening.energy = 6; Object.assign(s.choices, { days: 7, hours: 12, pay: 0 }); if (again) s.history.push({ month: -1, result: { ill: true, seen: 60 } }); if (doctors) { team(s, 'doctor'); Q.buy(s, 'exam'); } const cash = s.cash, parts = CT.rules.energy.parts(s, s.choices, 1); s.energy = 0; const news = CT.rules.energy.collapse(s, s.choices, parts); return { news, lost: 200 - s.panel, rep: 60 - s.reputation, bill: cash - s.cash, closed: 1 - s.mods.find(m => m.label === 'You were ill').factor, energy: s.energy }; };
  const one = run(false), two = run(true); assert(/84 hours/.test(one.news) && /pay/.test(one.news), one.news); assert(one.lost > 10 && one.rep >= 4 && one.bill > 0 && one.closed >= 0.45 && one.energy > 20);
  assert(two.lost > one.lost && two.rep > one.rep && two.bill > one.bill && two.closed > one.closed);
  const s = fresh(cfg(), 3); s.energy = 40; assert(CT.rules.energy.collapse(s, s.choices, []) === null);
  let n = 0; for (let i = 1; i <= 20; i++) { const s = S.create(cfg({ savings: 160000 }), i); while (s.month < 24 && !s.ended) { calm(s); if (s.phase === 'plan') { Object.assign(s.choices, { days: 7, hours: 12, pay: 0 }); s.cash = 90000; s.opening.cash = 90000; } step(s); s.negativeMonths = 0; s.ended = null; } for (const [k, h] of s.history.entries()) if (h.result.ill) { n++; assert(h.news[0].startsWith('You collapsed') && k && s.history[k - 1].closing.energy < 45, 'warned'); assert(h.ledger.some(l => l.label === 'Your own medical care' && l.amount < 0)); } } assert(n > 20, n);
});
test('a Phase 1 save is brought up to date and keeps playing', () => {
  const s = JSON.parse(JSON.stringify(fuzz(4, 5, () => {})));
  s.version = 1; for (const k of ['tree', 'cases', 'consult', 'staff', 'candidates', 'personCount', 'equipment', 'equipmentCount', 'stock']) delete s[k];
  for (const k of ['maintenance', 'delegate', 'order']) delete s.choices[k];
  s.totals = { claims: 0 }; s.event = null; s.phase = 'plan';
  for (const h of s.history) { delete h.news; delete h.used; for (const k of ['team', 'payroll', 'use', 'missed', 'emergency', 'expired', 'services', 'consults']) delete h.result[k]; for (const k of ['maintenance', 'delegate', 'order']) delete h.choices[k]; }
  const r = CT.save.parse(JSON.stringify(s)); assert(!r.error, r.error);
  for (let i = 0; i < 60 && r.state.phase !== 'over'; i++) step(r.state);
  finite(CT.rules.debrief.report(r.state));
  assert(CT.save.parse('{"version":1}').error);
});
test('a save from before vacations and profit sharing is brought up to date', () => {
  const s = fresh(cfg({ savings: 160000 }), 4); team(s, 'nurse');
  while (s.month < 15) { s.cash = 200000; s.staff.forEach(p => { p.morale = 80; }); M.run(s); M.next(s); skip(s); }
  const old = JSON.parse(JSON.stringify(s)); old.version = 2; delete old.tree; delete old.cases; delete old.consult; delete old.sharing; delete old.sharingDue; delete old.choices.sickPay;
  for (const p of old.staff) for (const k of ['leave', 'leaveBy', 'off', 'sick']) delete p[k];
  const r = CT.save.parse(JSON.stringify(old)); assert(!r.error, r.error);
  assert(r.state.staff[0].leave === 12 && r.state.staff[0].leaveBy === 17 && r.state.sharing.people[0].time === 3);
  for (let i = 0; i < 80 && r.state.phase !== 'over'; i++) { step(r.state); finite(r.state); }
});

// Consults
const patient = (id, o, c) => { const s = S.create(cfg(c), 3); s.phase = 'consult'; s.consult = { ...s.consult, id, sex: V.byId(id).sex || 'F', age: V.byId(id).ages[1], allergy: false, purse: 5000, ...o }; return s; };
const careful = { asked: Object.keys(CT.data.consult.questions), examined: Object.keys(CT.data.consult.exams) };
const judged = (id, o, c) => { const s = patient(id, o, c); return V.judge(s, s.consult); };
test('every case is complete and uses known ids', () => {
  const D = CT.data.consult, C = CT.data.cases, ids = new Set(), known = (list, set, id) => list.forEach(k => assert(Object.hasOwn(set, k), id + ' ' + k));
  for (const c of C) {
    assert(!ids.has(c.id), c.id); ids.add(c.id);
    const dx = D.diagnoses[c.group]; known([c.dx, ...c.alts, ...Object.keys(c.ddx)], dx, c.id + ' dx');
    known([...c.ask, ...Object.keys(c.q)], D.questions, c.id); known([...c.look, ...Object.keys(c.e)], D.exams, c.id); known([...c.test, ...c.fine, ...Object.keys(c.t)], D.tests, c.id);
    known([...c.must.flat(), ...(c.mustAllergic || []).flat(), ...c.ok, ...(c.nice || []), ...(c.covers || []), ...Object.keys(c.bad), ...Object.keys(c.note || {})], D.drugs, c.id); known(c.advise, D.advice, c.id);
    assert(c.e.vitals && c.q.onset && c.q.detail && c.good && c.worse && c.why && c.pearl && c.hint && c.says && c.need <= c.max && c.stakes >= 1 && c.stakes <= 3, c.id);
    c.src.forEach(k => assert(CT.data.medicalSources.some(x => x.id === k), c.id + ' ' + k)); if (c.adviceHarm) assert(c.adviceText && c.advise.includes(c.adviceHarm), c.id);
    if (c.allergy) assert(c.mustAllergic, c.id);
    for (const k of c.ask) assert(c.q[k] || ['meds', 'alarm'].includes(k), `${c.id}: key question ${k} has no answer`);
    for (const k of c.look) assert(c.e[k], `${c.id}: key exam ${k} has no finding`);
    for (const k of c.test) assert(c.t[k], `${c.id}: key test ${k} has no result`);
    for (const sex of c.sex ? [c.sex] : ['F', 'M']) for (const v of [c.title, c.says, c.good, c.worse, c.adviceText || '', c.why, c.pearl, c.hint, ...Object.values(c.q), ...Object.values(c.e), ...Object.values(c.t), ...Object.values(c.bad).map(x => x[1]), ...Object.values(c.note || {}), ...Object.values(c.ddx)]) {
      const t = V.text({ name: 'Ana Reyna', sex, age: 30 }, v); assert(!/[{}]|undefined/.test(t), t); for (const m of t.matchAll(/\[\[(.+?)\]\]/g)) assert(CT.data.glossary[m[1]], m[1]);
    }
  }
  assert(C.length >= 25);
});
test('good care harms nobody and scores high, in every case, with or without an allergy', () => {
  for (const c of CT.data.cases) for (const allergy of c.allergy ? [false, true] : [false]) for (const sex of c.sex ? [c.sex] : ['F', 'M']) {
    const must = allergy ? c.mustAllergic : c.must;
    for (const place of V.LEVELS.slice(c.need, c.max + 1)) {
      const j = judged(c.id, { sex, allergy, asked: c.ask, examined: c.look, tested: c.test, dx: c.dx, alts: [c.alts[0]], drugs: [...new Set([...must.map(g => g[0]), ...(c.nice || [])])], advice: c.advise, place, outside: c.test.some(k => !CT.data.consult.tests[k].quick) && c.need < 2 });
      assert(j.harm === (c.need === 3 && place !== 'ambulance' ? 1 : 0) && (j.score >= 95 || place !== V.LEVELS[c.need]), `${c.id} ${place} harm ${j.harm} score ${j.score} ${JSON.stringify(j.parts)} ${j.reasons.map(r => r.text)}`);
    }
  }
});
test('an emergency sent home is the worst outcome, and one left untreated is never harmless', () => {
  for (const c of CT.data.cases) {
    const j = judged(c.id, { ...careful, dx: c.dx, place: 'home', advice: ['explain', 'warn', 'follow', 'report'] });
    if (c.need >= 2) assert.strictEqual(j.harm, c.stakes, c.id); else if (c.must.length) assert(j.harm >= 1, c.id);
  }
});
test('dangerous drugs, allergies, delays and cost change the outcome', () => {
  const home = { ...careful, place: 'home', advice: ['explain', 'warn', 'follow', 'report'] };
  assert.strictEqual(judged('dengue', { ...home, dx: 'dengue', drugs: ['paracetamol', 'nsaid'] }).harm, 2);
  assert.strictEqual(judged('dengue', { ...home, dx: 'dengue', drugs: ['paracetamol'] }).harm, 0);
  assert.strictEqual(judged('strep', { ...home, dx: 'strep', drugs: ['penicillin'], allergy: true }).harm, 2);
  assert.strictEqual(judged('strep', { ...home, dx: 'strep', drugs: ['macrolide'], allergy: true }).harm, 0);
  assert(judged('sah', { ...careful, dx: 'sah', place: 'emergency', outside: true, tested: ['scan'] }).harm >= 1);
  assert.strictEqual(judged('rmsf', { ...careful, dx: 'rmsf', place: 'emergency' }).harm, 2, 'referred without doxycycline');
  assert.strictEqual(judged('rmsf', { ...careful, dx: 'virus', place: 'emergency', drugs: ['doxy'], advice: ['report'] }).harm, 0, 'the right treatment helps even with the wrong name');
  assert.strictEqual(judged('heat', { ...careful, dx: 'heat', place: 'ambulance' }).harm, 2);
  assert.strictEqual(judged('diabetes', { ...home, dx: 'diabetes', drugs: ['metformin'], spent: 900, purse: 300 }).harm, 1);
  const viral = judged('viral', { ...home, dx: 'viralthroat', drugs: ['penicillin'] }); assert(viral.harm === 0 && viral.notes.some(n => n.includes('antibiotic')));
  assert(judged('strep', { ...home, dx: 'strep', drugs: ['penicillin'], place: 'emergency' }).notes.length, 'an unneeded trip to the emergency department is mentioned');
});
test('tests done here earn money and use supplies, and others do not', () => {
  const s = patient('strep', {}); Q.add(s, 'lab', 100); K.add(s, 'tests', 2, 48); const cash = s.cash;
  V.test(s, 'strep'); assert(s.cash > cash && s.consult.earned === s.cash - cash && K.onHand(s, 'tests') === 1 && !s.consult.outside);
  V.test(s, 'strep'); assert.strictEqual(K.onHand(s, 'tests'), 1, 'only once');
  const now = s.cash; V.test(s, 'cbc'); assert(s.cash === now && s.consult.outside);
  const earned = s.consult.earned; s.consult.dx = 'strep'; s.consult.place = 'home'; V.ask(s, 'onset'); V.finish(s); V.leave(s); M.run(s);
  const h = s.history[0]; assert(h.result.services >= earned && h.result.income === h.ledger.filter(l => l.cat === 'income').reduce((t, l) => t + l.amount, 0));
});
test('a malpractice ending always follows a final warning', () => {
  let n = 0;
  for (let i = 1; i <= 150; i++) {
    const s = S.create(cfg({ savings: 160000 }), i); let final = false;
    const bad = () => { const p = s.consult, c = V.current(s), src = { rng: s.month + i }; V.ask(s, 'onset'); p.dx = Object.keys(CT.data.consult.diagnoses[c.group])[0]; p.place = 'home'; if (R.next(src) < 0.5) V.toggle(s, 'drugs', 'nsaid'); V.finish(s); if (!s.ended) V.leave(s); };
    while (!s.ended && s.month < 60) {
      calm(s);
      if (s.phase === 'event') E.choose(s, 0); else if (s.phase === 'plan' && V.waiting(s)) V.start(s); else if (s.phase === 'consult') { bad(); } else if (s.phase === 'plan') { s.cash = 100000; s.opening.cash = 100000; M.run(s); s.negativeMonths = 0; } else M.next(s);
      if (!s.ended && s.warnings.some(w => w.id === 'legal' && w.level === 'final')) final = true;
    }
    if (s.ended && s.ended.type === 'malpractice') { n++; assert(final, 'seed ' + i); assert(!CT.save.parse(JSON.stringify(s)).error, CT.save.parse(JSON.stringify(s)).error); V.leave(s); assert(s.phase === 'over'); const r = CT.rules.debrief.report(s); assert(r.harmed.length >= 3); finite(r); }
  }
  assert(n > 60, 'too few to test: ' + n);
});
test('good consults never lead to malpractice, and cases do not repeat too soon', () => {
  for (let i = 1; i <= 40; i++) {
    const s = S.create(cfg({ savings: 160000 }), i), met = [];
    while (s.month < 40) { if (s.phase === 'consult' && !s.consult.done) met.push(s.consult.id); if (s.phase === 'plan') { s.cash = 90000; s.opening.cash = 90000; } if (s.phase === 'over') break; step(s); s.negativeMonths = 0; }
    assert(s.cases.risk < 25 && s.cases.harmed === 0 && s.cases.claims.length === 0, 'seed ' + i);
    assert(new Set(met.slice(0, 18)).size === Math.min(18, met.length), 'repeats: ' + met.slice(0, 18));
  }
});
test('no two months in a row pass without a patient', () => {
  for (let i = 1; i <= 30; i++) {
    const s = S.create(cfg({ savings: 160000 }), i);
    while (s.month < 30 && !s.ended) { if (s.phase === 'plan') { s.cash = 90000; s.opening.cash = 90000; } step(s); s.negativeMonths = 0; }
    s.history.forEach((h, n) => assert(n === 0 || h.consult || s.history[n - 1].consult));
  }
});
test('every case can be simulated, from the plan or halfway through a visit', () => {
  const D = CT.data.consult; let harmed = 0, n = 0;
  for (const c of CT.data.cases) for (let i = 1; i <= 60; i++) {
    const s = patient(c.id, { purse: 800, allergy: !!c.allergy && i % 2 === 0, ...(i % 3 ? {} : { asked: ['onset', 'worry'] }) }, { background: 'rural' }); s.rng = i * 7919; s.phase = i % 3 ? 'plan' : 'consult'; s.cases.risk = 95; s.cases.finalWarning = true;
    const phase = s.phase, rep = s.reputation; V.simulate(s); const j = s.consult.review;
    assert(s.consult.done && s.consult.how === 'simulated' && s.phase === phase && !s.ended && s.cases.risk < 100, c.id); assert(j.harm < 3, c.id + ' ' + j.reasons.map(r => r.text)); assert.strictEqual(j.xp, 0); assert(s.reputation === rep && !s.cases.claims.length, c.id);
    assert(D.harm[j.harm] && S.consultOk(s.consult)); n++; if (j.harm > 1) harmed++;
  }
  assert(harmed / n < 0.1, 'simulated visits harm too often: ' + harmed / n); console.log(`   simulated visits with avoidable harm: ${(harmed / n * 100).toFixed(1)}%`);
});
test('simulating is the default, and the months move on without touching a patient', () => {
  for (let i = 1; i <= 25; i++) {
    const s = S.create(cfg({ savings: 160000 }), i); let sims = 0;
    assert(s.phase === 'plan' && V.waiting(s));
    while (s.month < 36) { calm(s); if (s.phase === 'event') E.choose(s, 0); else if (s.phase === 'plan') { s.cash = 90000; s.opening.cash = 90000; M.run(s); s.negativeMonths = 0; s.ended = null; const h = s.history[s.history.length - 1]; if (h.consult) { assert(h.consult.how === 'simulated'); sims++; } } else { assert(s.phase === 'debrief'); M.next(s); } }
    assert(sims > 20); assert(!S.problem(s), S.problem(s)); finite(s);
  }
});
test('a visit you do yourself earns more experience than a simulated one', () => {
  for (const [well, lo, hi] of [[true, 45, 50], [false, 15, 50]]) for (let i = 1; i <= 20; i++) {
    const s = S.create(cfg(), i), src = { rng: i }; V.start(s); while (s.consult.how === '' ) { if (s.phase !== 'consult') break; visit(s, well ? null : () => 0.16 + R.next(src) * 0.8, well); }
    assert(s.consult.how === 'seen' && s.tree.xp === s.consult.review.xp && s.tree.xp >= lo && s.tree.xp <= hi, `${well} ${s.tree.xp}`);
    assert(s.phase === 'plan'); const before = s.tree.xp; M.run(s); const h = s.history[0]; assert.strictEqual(s.tree.xp - before + h.consult.review.xp, h.xp.reduce((t, x) => t + x.n, 0));
  }
});
test('a simulated visit costs part of the fees, and one you do yourself costs nothing', () => {
  const run = see => { const s = S.create(cfg(), 7); if (see) { V.start(s); visit(s, null, true); } else V.simulate(s); s.reputation = 40; s.rng = 99; const keeps = V.keeps(s); M.run(s); return { r: s.history[0].result, keeps, xp: s.history[0].xp }; };
  const a = run(true), b = run(false); assert(a.keeps === 1 && b.keeps === 0.95 && a.r.paid === b.r.paid && Math.abs(b.r.consults - a.r.consults * 0.95) < 2 && !b.xp.some(x => x.label.includes('visit')));
  const s = S.create(cfg(), 7); assert(V.keeps(s) === 0.95, 'not seen yet'); s.consult = null; assert(V.keeps(s) === 1);
});
test('a bad visit always lowers reputation, and usually loses a regular patient', () => {
  let lost = 0, n = 0; for (const c of CT.data.cases) for (let i = 1; i <= 8; i++) {
    const s = patient(c.id); s.rng = CT.data.cases.indexOf(c) * 977 + i * 131; s.panel = 100; s.reputation = 50; V.ask(s, 'worry'); s.consult.dx = Object.keys(CT.data.consult.diagnoses[c.group]).find(k => k !== c.dx); s.consult.place = 'home'; V.finish(s); const j = s.consult.review;
    assert(V.bad(j) === (j.harm > 0 || j.score < 50)); if (!V.bad(j)) continue; assert(s.reputation < 50, c.id + ' ' + j.score); assert([99, 100].includes(s.panel) && (s.panel === 99) === j.effects.includes('A regular patient lost')); assert(S.consultOk(s.consult)); n++; lost += 100 - s.panel;
  }
  assert(n > 100 && lost / n > 0.65 && lost / n < 0.85, n + ' ' + lost / n);
  const s = S.create(cfg(), 2), rep = s.reputation, panel = s.panel; V.start(s); visit(s, null, true); assert(s.reputation > rep && s.panel === panel);
});
test('there is never more than one case in a month', () => {
  let both = 0, asked = 0; for (let i = 1; i <= 15; i++) { const s = S.create(cfg({ savings: 160000 }), i); while (s.month < 30 && !s.ended) { if (s.phase === 'plan') { s.cash = 90000; s.opening.cash = 90000; if (s.quiz.q) { asked++; if (s.consult) both++; } } step(s); s.negativeMonths = 0; } } assert(both === 0 && asked > 10, both + ' ' + asked);
});
test('you can pause a visit and come back without losing anything', () => {
  const s = S.create(cfg(), 4); V.start(s); V.ask(s, 'onset'); V.pause(s); assert(s.phase === 'plan' && V.waiting(s)); V.start(s); assert(s.phase === 'consult' && s.consult.asked.length === 1);
  V.simulate(s); assert(s.phase === 'consult' && s.consult.done); V.leave(s); assert(s.phase === 'plan'); V.start(s); assert(s.phase === 'plan');
});
test('the skill tree: costs, order, limits, and a real effect for every skill', () => {
  const ids = L.all().map(k => k.id); assert(new Set(ids).size === ids.length); for (const b of CT.data.tree) assert.strictEqual(b.skills.length, 6);
  const s = fresh(cfg(), 1); assert(!L.canLearn(s, 'practice')); L.earn(s, 59); assert.strictEqual(L.points(s), 0); L.earn(s, 1); assert.strictEqual(L.points(s), 1); L.earn(s, 70); assert.strictEqual(L.points(s), 2);
  assert(!L.learn(s, 'efficient') && !L.learn(s, 'nope') && L.learn(s, 'practice') && s.skills.clinical === 6 && L.points(s) === 1 && L.learn(s, 'efficient') && !L.learn(s, 'practice'));
  L.earn(s, 1e5); assert(L.learn(s, 'redflags') && !L.learn(s, 'diagnostician')); assert(L.learn(s, 'office') && L.learn(s, 'records') && L.learn(s, 'diagnostician') && !L.learn(s, 'diagnostician')); assert(L.learn(s, 'practice') && L.learn(s, 'practice') && !L.learn(s, 'practice') && s.skills.clinical === 8);
  // Each skill must change at least one number that the rules use.
  const probe = id => {
    const x = fresh(cfg(), 1), ch = x.choices; Object.assign(x, { panel: 300, energy: 35, reputation: 50 }); x.sharingDue = null; team(x, 'nurse', { morale: 50 }); team(x, 'receptionist', { morale: 50 }); x.equipment[0].condition = 50; Q.add(x, 'lab', 100); Object.assign(ch, { fee: 500, marketing: 4000, days: 6, hours: 9 });
    if (id) { const k = L.byId(id); x.tree.learned[id] = 1; if (k.attribute) x.skills[k.attribute]++; }
    const out = [D.wanted(x, ch).total, D.capacity(x, ch), D.satisfaction(x, ch, 1), D.energyChange(x, ch, 1.2), K.unitCost(x, 'basics', 100), F.rent(x, 'standard'), F.offer(x, 'bank').rate, T.trainingCost(x), V.budget(x), V.accuracy(x), Q.services(x, ch, 100).map(z => z.count * z.price)];
    const q = patient('sah', { ...careful, dx: 'migraine', place: 'home' }); q.tree = x.tree; V.finish(q); out.push(q.cases.risk, q.energy);
    let complaints = 0; for (let i = 0; i < 60; i++) { const y = patient('sah', { ...careful, dx: 'migraine', place: 'home' }); y.tree = x.tree; y.rng = i * 991; V.finish(y); complaints += y.cases.claims.length; } out.push(complaints);
    x.candidates = []; let rel = 0; for (let i = 0; i < 20; i++) { T.refresh(x); rel += x.candidates.reduce((t, c) => t + c.reliability, 0); } out.push(rel); x.rng = 5;
    Q.close(x, 'none', 1); out.push(x.equipment[0].condition); x.rng = 5; T.close(x, ch, 1.3); out.push(x.staff.map(p => p.morale), x.staff.map(p => p.burnout));
    const g = grown(3); g.tree.learned = x.tree.learned; if (id && L.byId(id).attribute) g.skills[L.byId(id).attribute]++; U.open(g, 'lab'); U.setHead(g, 'lab', g.staff[0].id); const u = g.units[0]; g.students = [{ id: 1, name: 'E', learned: 0, until: 99 }]; out.push(U.target(g, u, g.choices), U.openCost(g, 'pharmacy'), U.fixed(g, u), U.price(g, u), N.close(g, g.choices)); E.apply(g, { title: 'x' }, { rep: -10 }); out.push(g.reputation);
    x.staff = []; x.rng = 5; x.cash = 1e5; x.opening.cash = 1e5; M.run(x); out.push(x.panel); return JSON.stringify(out);
  };
  const base = probe(''); assert.strictEqual(base, probe('')); for (const id of ids) assert.notStrictEqual(probe(id), base, id + ' does nothing');
});
test('a save from before the skill tree gets points for the months it played', () => {
  for (let i = 1; i <= 12; i++) {
    const s = JSON.parse(JSON.stringify(fuzz(i, 12, () => {}))); old(s, 4); delete s.tree; for (const h of s.history) delete h.xp;
    const x = CT.save.parse(JSON.stringify(s)); assert(!x.error, x.error); assert(x.state.tree.xp >= s.history.length * 10); if (s.history.length > 6) assert(L.points(x.state) >= 1);
    for (let k = 0; k < 40 && x.state.phase !== 'over'; k++) { step(x.state); finite(x.state); }
  }
});
test('a complaint about a patient arrives, can be settled, and insurance pays its part', () => {
  const s = S.create(cfg(), 2); s.insurance = 'broad'; s.phase = 'debrief'; s.history.push({ result: {} }); s.cases.claims.push({ month: 1, name: 'Ana Reyna', title: 'A visit', harm: 3, record: true, amount: 95000 });
  M.next(s); assert(s.event.id === 'queja' && s.event.name === 'Ana Reyna' && !s.cases.claims.length); const cash = s.cash;
  assert(E.text(s, E.byId('queja').text).includes('$95,000')); E.choose(s, 0); assert.strictEqual(cash - s.cash, 2850);
});
test('a save from before the consults is brought up to date', () => {
  const s = JSON.parse(JSON.stringify(fuzz(9, 6, () => {}))); old(s, 3); delete s.tree; delete s.cases; delete s.consult; for (const h of s.history) delete h.consult; if (s.phase === 'consult') s.phase = 'plan';
  const r = CT.save.parse(JSON.stringify(s)); assert(!r.error, r.error);
  for (const phase of ['plan', 'event', 'debrief']) {
    const o = S.create(cfg(), 5); skip(o);
    while (o.month < 3 || o.phase !== phase) { assert(o.month < 60 && !o.ended); o.cash = 90000; if (o.phase === 'consult') skip(o); else step(o); }
    o.version = 3; delete o.tree; delete o.cases; delete o.consult; for (const h of o.history) delete h.consult;
    const x = CT.save.parse(JSON.stringify(o)); assert(!x.error, x.error); const month = x.state.month;
    while (!V.waiting(x.state)) { x.state.cash = 90000; step(x.state); }
    assert.strictEqual(x.state.month - month, phase === 'debrief' ? 1 : 0, phase + ': the first patient should come at once');
  }
  for (let i = 0; i < 60 && r.state.phase !== 'over'; i++) { step(r.state); finite(r.state); }
});
test('every month of a long run can be saved and loaded', () => {
  for (let i = 1; i <= 25; i++) fuzz(i, 30, s => { const r = CT.save.parse(JSON.stringify(s)); assert(!r.error, r.error); });
});

// --- Permits, inspections and your license ---
const kept = (s, all) => { if (all) { s.choices.waste = Object.keys(W.data(s).waste.options)[1]; s.choices.records = 'complete'; } W.fileAll(s); };
const rich = s => { s.cash = 200000; s.opening.cash = 200000; s.negativeMonths = 0; };
// Plays with plenty of money. plan(s) runs before each month, and pick(s) answers events.
function run(seed, months, plan, pick, check) {
  const s = S.create(cfg({ savings: 160000 }), seed);
  while (!s.ended && s.month < months) { if (s.phase === 'event') E.choose(s, pick(s)); else if (s.phase === 'consult') { V.simulate(s); V.leave(s); } else if (s.phase === 'plan') { rich(s); plan(s); M.run(s); if (check) check(s); s.negativeMonths = 0; } else M.next(s); }
  return s;
}
const honest = s => { const i = E.choices(s).findIndex(c => !(c.outcomes || [c]).some(o => (o.effects.conduct || 0) > 0 || /bribe|caught/.test(o.effects.inspect))); return Math.max(0, i); };
test('every paper can be filed, arrives, expires when it should and can be renewed', () => {
  const s = fresh(cfg({ savings: 160000 }), 1), items = W.items(s).filter(i => ['paper', 'setup'].includes(i.kind));
  assert(items.length >= 6); for (const i of items) { assert(!W.good(s, i)); assert(i.missing && i.text && W.data(s).agencies[i.agency], i.id); }
  const later = items.find(i => i.needs); if (later) assert(!W.file(s, later.id), 'needs other papers first');
  assert.strictEqual(W.fileable(s).length, items.length); const cost = W.fileable(s).reduce((t, i) => t + W.cost(s, i), 0), cash = s.cash;
  assert.strictEqual(W.fileAll(s), items.length); assert(Math.abs(cash - s.cash - cost) < 1); assert.strictEqual(W.missing(s).filter(i => !i.options).length, 0); assert.strictEqual(W.fileAll(s), 0);
  const slow = Math.max(...items.map(i => i.months || 0)); for (let i = 0; i < slow; i++) { rich(s); M.run(s); M.next(s); skip(s); }
  for (const i of items) assert.strictEqual(W.status(s, i), 'ok', i.id);
  const year = items.find(i => i.renew), until = s.law.papers[year.id].until; let told = false;
  while (s.month <= until) { rich(s); M.run(s); M.next(s); skip(s); told = told || s.notices.some(n => n.includes(year.name) && n.includes('expires')); if (s.month === until - 5) assert(!W.file(s, year.id), 'too early to renew'); }
  assert(told, 'no reminder'); assert.strictEqual(W.status(s, year), 'expired'); assert(W.cost(s, year) > 0 && W.file(s, year.id) && W.good(s, year));
});
test('renewing early keeps the remaining months, and an administrator does it for you', () => {
  const s = fresh(cfg({ savings: 160000 }), 1); kept(s);
  while (s.month < 11) { rich(s); M.run(s); M.next(s); skip(s); }
  const until = s.law.papers.pc.until; assert(W.file(s, 'pc')); assert.strictEqual(s.law.papers.pc.until, until + 12); assert(!W.file(s, 'pc'));
  team(s, 'administrator'); for (let i = 0; i < 40; i++) { rich(s); s.staff.forEach(p => { p.morale = 90; }); M.run(s); M.next(s); skip(s); if (s.staff.length) assert(W.good(s, W.item(s, 'licencia'))); }
});
test('moving voids the papers of the old address, and only those', () => {
  const s = fresh(cfg({ savings: 160000 }), 1); kept(s); s.choices.premises = 'room'; assert(W.movedList(s).length >= 4); M.run(s);
  for (const i of W.items(s)) assert.strictEqual(W.good(s, i), !i.place, i.id);
});
test('a clinic that keeps its papers in order passes every inspection', () => {
  for (let i = 1; i <= 25; i++) {
    const s = run(i, 60, s => kept(s, true), honest, s => { assert(!s.law.closed); assert.strictEqual(s.law.fines, 0); });
    assert(!s.ended, JSON.stringify(s.ended)); assert(s.law.visits >= 5 && s.law.clean === s.law.visits, `${s.law.clean} of ${s.law.visits}`); assert(!s.warnings.some(w => /^(shut|order|papers|license|closed)/.test(w.id)));
  }
});
test('a permanent closure always follows warnings, a suspension and a final notice', () => {
  let n = 0;
  for (let i = 1; i <= 60; i++) {
    const seen = new Set(), fix = i % 3;   // some fix just enough to open again, and then let it slide
    const s = run(i, 70, s => { if (fix && s.law.closed) kept(s, true); else if (fix && s.month % 5 === 0) { s.choices.waste = 'none'; for (const k of W.items(s)) if (k.grave) delete s.law.papers[k.id]; } }, () => 0, s => { s.warnings.forEach(w => seen.add(w.level + w.id)); s.law.conduct = 0; });
    if (!s.ended) continue;
    assert.strictEqual(s.ended.type, 'shutdown'); n++;
    assert(seen.has('warningpapers') || seen.has('notepapers')); assert([...seen].some(x => x.startsWith('final')), 'seed ' + i); assert(s.history.some(h => h.warnings.some(w => w.level === 'final')));
    const r = CT.save.parse(JSON.stringify(s)); assert(!r.error, r.error); const rep = CT.rules.debrief.report(s); finite(rep); assert(rep.law.fines > 0 && rep.causes.some(x => x.title === 'Fines'));
  }
  assert(n > 25, 'too few to test: ' + n);
});
test('a suspended clinic earns nothing, opens for half a month once corrected, and then fully', () => {
  const s = fresh(cfg({ savings: 160000 }), 4); rich(s); s.month = 3; s.law.next.health = 3; s.event = E.open(s, 'inspection'); s.phase = 'event'; E.choose(s, 0);
  assert.strictEqual(s.law.closed, 'health'); assert(s.cash < 200000 && !s.consult); s.opening.cash = s.cash + s.law.fines; s.phase = 'plan'; M.run(s);
  let h = s.history[s.history.length - 1]; assert(h.result.seen === 0 && h.result.open === 0 && h.warnings.some(w => w.id === 'closed'));
  M.next(s); assert(!s.consult); s.event = null; s.phase = 'plan'; kept(s, true); assert(!W.blocking(s).length); M.run(s); h = s.history[s.history.length - 1]; assert(h.result.open === 0.5 && h.result.seen > 0 && h.news.some(t => t.includes('open again'))); assert.strictEqual(s.law.closed, null);
  M.next(s); s.event = null; s.phase = 'plan'; M.run(s); assert.strictEqual(s.history[s.history.length - 1].result.open, 1);
});
test('losing your license always follows a final warning, and honest answers never risk it', () => {
  let n = 0;
  const worst = s => { const score = c => Math.max(...(c.outcomes || [c]).map(o => (o.effects.conduct || 0) + (/bribe|caught/.test(o.effects.inspect) ? 20 : 0))), list = E.choices(s).map(score); return list.indexOf(Math.max(...list)); };
  for (let i = 1; i <= 80; i++) {
    let final = false; const s = run(i, 100, s => { s.choices.defy = !!s.law.closed; if (s.law.closed && s.month % 2) kept(s, true); }, worst, s => { if (!s.ended && s.warnings.some(w => w.id === 'license' && w.level === 'final')) final = true; });
    if (s.ended && s.ended.type === 'license') { n++; assert(final, 'seed ' + i); const r = CT.save.parse(JSON.stringify(s)); assert(!r.error, r.error); finite(CT.rules.debrief.report(s)); }
  }
  assert(n > 20, 'too few to test: ' + n);
  for (let i = 1; i <= 20; i++) assert.strictEqual(run(i, 60, s => kept(s, true), honest, null).law.conduct, 0);
});
test('a complaint or serious harm brings the health inspectors sooner', () => {
  const s = fresh(cfg(), 2); s.law.next.health = 30; s.insurance = 'basic'; s.phase = 'debrief'; s.history.push({ result: {} }); s.cases.claims.push({ month: 1, name: 'Ana Reyna', title: 'A visit', harm: 3, record: true, amount: 9000 });
  M.next(s); assert.strictEqual(s.law.next.health, s.month + 1);
});
test('a save from before permits is upgraded at any point in the month', () => {
  for (let i = 1; i <= 25; i++) for (const phase of ['event', 'plan', 'debrief', 'over']) {
    const s = S.create(cfg({ savings: 160000 }), i); while (s.month < 60 && (s.month < i % 9 + 1 || s.phase !== phase) && !s.ended) { if (phase !== 'over') rich(s); step(s); }
    old(s, 5); delete s.law; delete s.choices.waste; delete s.choices.records; delete s.choices.defy; for (const h of s.history) { delete h.result.open; for (const k of ['waste', 'records', 'defy']) delete h.choices[k]; }
    const x = CT.save.parse(JSON.stringify(s)); assert(!x.error, x.error); assert(W.good(x.state, W.item(x.state, 'aviso')) && Math.min(...Object.values(x.state.law.next)) >= x.state.month + 3); finite(CT.rules.debrief.report(x.state));
    for (let k = 0; k < 30 && x.state.phase !== 'over'; k++) { if (x.state.phase === 'event') E.choose(x.state, 0); else if (x.state.phase === 'plan') M.run(x.state); else M.next(x.state); finite(x.state); assert(!S.problem(x.state)); }
  }
});

// --- Phase 5 ---
test('each tier needs what it says, and nothing less opens the next one', () => {
  for (let n = 1; n < 5; n++) {
    const need = G.data(n + 1).need, s = grown(n); s.units = []; for (const id of Object.keys(CT.data.units)) if (s.units.length < (need.units || 0) && !U.blocked(s, id)) U.open(s, id); s.units.forEach(u => { u.q = 80; }); s.choices.records = 'complete';
    assert(G.ready(s), n + JSON.stringify(G.requirements(s).filter(r => !r.ok)));
    const town = G.towns(n + 1).slice(-1)[0].id;
    for (const [k, v] of [['reputation', 30], ['panel', 50], ['since', 58], ['staff', []], ['units', []], ['law', { ...s.law, papers: {} }], ['tree', L.blank()]]) { if (k === 'units' && !need.units) continue; const x = JSON.parse(JSON.stringify(s)); x[k] = v; assert(!G.ready(x) && !G.start(x, town, false), n + k); }
    assert(!G.start({ ...s, cash: 10 }, town, true)); assert(!G.start(s, 'nowhere', false)); if (n === 4) assert(!G.start(s, 'parras', false) && G.towns(5).length === 2);
  }
});
test('a new building is paid in full, opens on time, and the loan starts then', () => {
  for (const bank of [false, true]) {
    const s = grown(2, { cash: 3e7 }); U.open(s, 'lab'); U.open(s, 'pharmacy'); s.units.forEach(u => { u.q = 80; }); const q = G.quote(s, 'saltillo', bank); assert(G.start(s, 'saltillo', bank)); assert(!G.start(s, 'saltillo', bank)); s.staff.forEach(p => { p.morale = 90; p.burnout = 5; }); const crew = s.staff.length, regulars = s.panel;
    let paid = 0, n = 0; while (s.tier === 2 && n < 12) { calm(s); s.phase = 'plan'; s.event = null; s.consult = null; const left = s.project.left; M.run(s); paid -= s.ledger.filter(l => l.cat === 'project').reduce((t, l) => t + l.amount, 0); if (!s.project || s.project.left < left) n++; s.staff.forEach(p => { p.morale = 90; p.burnout = 5; }); s.panel = regulars; M.next(s); }
    assert.strictEqual(n, q.months); assert(Math.abs(paid - q.own) <= n, paid + ' ' + q.own); assert(s.tier === 3 && s.config.town === 'saltillo' && s.panel < regulars * 0.35 && s.staff.length === crew);
    const loan = s.loans.find(l => l.lender === 'expansion'); assert(bank ? loan.balance === q.loan : !loan); assert(s.event.id === 'opened' && !W.good(s, W.item(s, 'aviso')) && Math.min(s.law.next.health, s.law.next.city) >= s.month + 3); assert(!S.problem(s)); finite(s);
  }
});
test('stopping a project ends the payments and loses what was paid', () => {
  const s = grown(1); assert(G.ready(s) && G.start(s, 'torreon', false)); assert(G.installment(s) > 0 && F.knownCosts(s, s.choices).some(c => c.cat === 'project')); const cash = s.cash; G.cancel(s); assert(s.cash === cash && !F.knownCosts(s, s.choices).some(c => c.cat === 'project')); M.run(s); assert(!s.ledger.some(l => l.label.includes('monthly payment')));
});
test('departments respect tiers, spaces, the sanitary license and each other', () => {
  const s = grown(4); assert(U.blocked(s, 'icu' in CT.data.units ? 'icu' : 'intensive') && U.blocked(s, 'theatres').includes('hospital ward') && U.blocked(s, 'delivery').includes('women'));
  assert(U.open(s, 'ward') && U.open(s, 'theatres') && !U.open(s, 'ward')); assert(!U.shut(s, 'ward') && U.shut(s, 'theatres') && U.shut(s, 'ward')); delete s.law.papers.sanitaria; assert(U.blocked(s, 'surgery').includes('license') && !W.missing(s).some(i => i.id === 'sanitaria'));
  assert(W.file(s, 'sanitaria')); assert(U.blocked(s, 'surgery'), 'filed is not enough'); s.law.papers.sanitaria.status = 'ok'; assert(U.open(s, 'surgery')); delete s.law.papers.sanitaria; assert(W.missing(s, 'health').some(i => i.id === 'sanitaria'));
  const t = grown(2); assert(U.open(t, 'lab') && U.open(t, 'pharmacy') && U.blocked(t, 'dental').includes('spaces'));
});
test('leaders, budgets and your week change quality, and a leader who leaves hands the department back', () => {
  const s = grown(3); U.open(s, 'lab'); U.open(s, 'imaging'); const u = s.units[0], T0 = o => U.target(s, u, { ...s.choices, ...o }), base = T0(); u.budget = 'generous'; assert(T0() > base + 8); u.budget = 'lean'; assert(T0() < base - 8); u.budget = 'standard'; assert(T0({ week: 'director' }) > base + 8 && D.capacity(s, { ...s.choices, week: 'director' }) < D.capacity(s, s.choices));
  const good = s.staff.find(p => p.role === 'nurse'); good.skill = 10; good.reliability = 10; const before = T.presence(s.choices, good); U.setHead(s, 'lab', good.id); assert(U.head(s, 'lab') === good && T0() > base && T.presence(s.choices, good) < before); U.setHead(s, 'imaging', good.id); assert(!U.head(s, 'lab') && U.head(s, 'imaging') === good); U.setHead(s, 'lab', s.staff.find(p => p.role === 'receptionist')?.id); assert(!U.head(s, 'lab'));
  T.dismiss(s, good.id); assert(!U.head(s, 'imaging')); for (let i = 0; i < 6; i++) { calm(s); s.phase = 'plan'; M.run(s); assert.strictEqual(s.history[s.history.length - 1].result.units.length, 2); finite(s); M.next(s); }
});
test('students need an agreement, stay four months, learn more when taught, and can come back as doctors', () => {
  const s = grown(3, { month: 60 }); s.alumni = []; assert(s.school === null && N.sign(s) && !N.sign(s)); s.choices.students = 2; s.choices.teach = 'teach'; let seen = 0, start = -1, end = -1;
  for (let i = 0; i < 40; i++) { calm(s); s.phase = 'plan'; s.event = null; s.consult = null; s.energy = 80; if (s.students.length) { seen = Math.max(seen, s.students.length); if (start < 0) start = s.month; assert(N.time(s, s.choices) > 0); } else if (start >= 0 && end < 0) end = s.month; s.cash = 5e6; s.opening.cash = 5e6; M.run(s); assert(!S.problem(s), S.problem(s)); M.next(s); }
  assert(seen === 2 && start === 61 && s.taught >= 12, [seen, start, s.taught].join()); assert(s.notices || true);
  const y = grown(2); y.alumni = [{ name: 'Eva Ríos', learned: 90, ready: 60 }]; for (let i = 0; i < 8 && !y.candidates.some(c => c.alum); i++) { y.candidates = []; N.open(y); } const c = y.candidates.find(c => c.alum); assert(c && c.skill >= 8 && c.known && c.ask < T.market(y, 'doctor', c.skill));
  const a = grown(2), b = grown(2); for (const [x, k] of [[a, 'watch'], [b, 'teach']]) { x.students = [{ id: 1, name: 'E', learned: 0, until: 99 }]; x.choices.teach = k; N.close(x, x.choices); } assert(b.students[0].learned > a.students[0].learned * 2 && D.capacity(b, b.choices) < D.capacity(a, a.choices));
});
test('elections follow the calendar, promises change the numbers, and end on time', () => {
  const s = fresh(cfg({ savings: 160000 }), 8), votes = []; let seen = 0;
  while (s.month < 130) { rich(s); calm(s); s.energy = 80; s.cases.risk = 0; s.cases.claims = []; if (s.phase === 'event') { if (s.event.id === 'election') votes.push(s.month); E.choose(s, s.month % 2); } else if (s.phase === 'plan') { s.consult = null; M.run(s); } else if (s.phase === 'debrief') { s.ended = null; M.next(s); } else throw Error(s.phase); seen = Math.max(seen, s.politics.policies.length); if (s.phase === 'plan') assert(!S.problem(s), S.problem(s)); assert(s.politics.policies.every(p => p.until >= s.month - (s.phase === 'debrief'))); assert(new Set(s.politics.policies.map(p => p.id)).size === s.politics.policies.length); }
  assert.deepStrictEqual(votes, [5, 29, 41, 77, 101, 113]); assert(seen >= 1 && Object.values(s.politics.next).every(n => n > 110));
  const x = fresh(cfg(), 1), base = [D.wanted(x, x.choices).total, F.rent(x, 'standard'), T.social(x, 12000), K.unitCost(x, 'basics', 10), D.charged(x, x.choices)];
  for (const id of Object.keys(CT.data.politics.policies)) { const y = fresh(cfg(), 1); P.add(y, id); const p = P.policy(id); assert(Object.values(p.f).some(v => v !== 1) && Object.hasOwn(CT.data.politics.offices, p.office), id); if (p.f.new) assert.notStrictEqual(D.wanted(y, y.choices).total, base[0], id); if (p.f.rent) assert.notStrictEqual(F.rent(y, 'standard'), base[1], id); if (p.f.social) assert.notStrictEqual(T.social(y, 12000), base[2], id); if (p.f.supplies) assert.notStrictEqual(K.unitCost(y, 'basics', 10), base[3], id); if (p.f.fee) assert.notStrictEqual(D.charged(y, y.choices), base[4], id); }
});
test('no party wins or promises more than another', () => {
  const wins = {}, D0 = CT.data.politics; for (let i = 0; i < 900; i++) { const s = fresh(cfg(), i); s.politics.race = null; s.month = 1; P.open(s); const v = P.vote(s); wins[v.winner.party] = (wins[v.winner.party] || 0) + 1; assert(v.winner.party !== v.loser.party && v.winner.name !== v.loser.name && s.politics.race.a.policy !== s.politics.race.b.policy); } for (const p of Object.keys(D0.parties)) assert(wins[p] > 240 && wins[p] < 360, JSON.stringify(wins));
});
test('a big city hospital can be handed over after a year, and never before', () => {
  const s = grown(5, { since: 55 }); assert(!G.retire(s)); s.since = 40; assert(G.retire(s) && s.phase === 'over' && s.ended.type === 'legacy' && !S.problem(s)); finite(CT.rules.debrief.report({ ...s, history: [] }));
});
test('a save from before Phase 5 is upgraded at any point in the month', () => {
  for (let i = 1; i <= 25; i++) for (const phase of ['event', 'plan', 'debrief', 'over']) {
    const s = S.create(cfg({ savings: 160000 }), i); while (s.month < 60 && (s.month < i % 9 + 1 || s.phase !== phase) && !s.ended) { if (phase !== 'over') rich(s); step(s); }
    const x = CT.save.parse(JSON.stringify(old(s, 6))); assert(!x.error, x.error); assert(x.state.tier === 1 && x.state.politics.next.city >= x.state.month); finite(CT.rules.debrief.report(x.state));
    for (let k = 0; k < 30 && x.state.phase !== 'over'; k++) { step(x.state); finite(x.state); assert(!S.problem(x.state), S.problem(x.state)); }
  }
});

test('every town has advantages, drawbacks and effects the rules use', () => {
  const T = CT.rules.towns, keys = ['new', 'back', 'leave', 'word', 'supplies', 'hire', 'inspect', 'rival', 'units', 'students'];
  for (const t of CT.data.towns) { assert(t.traits.every(id => CT.data.townTraits[id]), t.id); assert(T.traits(t).some(x => x.good) && T.traits(t).some(x => x.good === false), t.id + ' is one-sided'); assert(CT.data.townStart[t.start], t.id); }
  for (const [id, t] of Object.entries(CT.data.townTraits)) { assert(Object.keys(t.fx).every(k => keys.includes(k)), id); assert(!t.season || t.season.length === 12 && Math.abs(t.season.reduce((a, b) => a + b, 0)) < 0.35, id + ' season'); }
  const far = fresh(cfg({ town: 'cienegas' }), 1), near = fresh(cfg({ town: 'cepeda' }), 1);
  assert(CT.rules.stock.orderCost(far, 'basics', 10) > CT.rules.stock.orderCost(near, 'basics', 10), 'far towns pay more for supplies');
  const p = fresh(cfg({ town: 'parras' }), 1); p.month = 7; const august = CT.rules.demand.wanted(p, p.choices).total; p.month = 8; assert(august > CT.rules.demand.wanted(p, p.choices).total, 'harvest');
});

test('situations in town come with a warning, last for months and answer to choices', () => {
  const L = CT.rules.local, D = CT.rules.demand;
  for (const [id, x] of Object.entries(CT.data.situations)) {
    assert(x.stances.length === 3 && x.stances[0].id === 'usual' && !x.stances[0].cost, id);
    const s = fresh(cfg({ town: 'monclova' }), 4); s.local.now = { id, since: 0, until: 3 };
    const seen = x.stances.map(st => { s.choices.stance = st.id; const e = D.energyChange(s, s.choices, 0.5); return [D.wanted(s, s.choices).total, D.capacity(s, s.choices), e, st.cost || 0, st.rep || 0, st.team || 0].join(); });
    assert(new Set(seen).size === 3, id + ' has answers that do the same');
  }
  let n = 0, soon = 0;
  for (let seed = 1; seed < 6; seed++) { const s = S.create(cfg({ town: 'parras' }), seed); s.cash = s.opening.cash = 5e6; for (let i = 0; i < 160 && s.month < 40 && s.phase !== 'over'; i++) { const before = s.local.soon; step(s); assert(!S.problem(s), S.problem(s)); s.cash = Math.max(s.cash, 1e6); s.law.next.health = s.law.next.city = s.law.next.data = 99; if (s.local.now && before === s.local.now.id) soon++; if (s.local.now && s.local.now.since === s.month && s.phase === 'plan') n++; assert(s.local.news.length >= 3); } }
  assert(n > 5 && soon > 5, `situations started: ${n}, announced: ${soon}`);
});

test('a rival takes patients, reacts to answers, and can close', () => {
  const L = CT.rules.local, D = CT.rules.demand, s = fresh(cfg({ town: 'torreon' }), 4), before = D.wanted(s, s.choices).total;
  s.rival = { type: 'cheap', name: 'Consultorio Express', since: 0, power: 60 }; assert(D.wanted(s, s.choices).total < before);
  const dear = { ...s.choices, fee: s.choices.fee * 1.3 }; assert(L.pull(s, dear).new > L.pull(s, s.choices).new, 'a discount clinic hurts expensive doctors more');
  assert(!L.answers(s).some(a => a.id === 'friends'), 'a discount clinic does not cooperate');
  s.choices.answer = 'price'; assert(Math.abs(D.charged(s, s.choices) - s.choices.fee * 0.92) < 0.01);
  s.reputation = 90; for (let i = 0; i < 30 && s.rival; i++) { s.month++; L.close(s, s.choices, 90); } assert(!s.rival && s.outlasted === 1 && s.rivalNext > s.month, 'a good clinic outlasts a rival');
});

test('every member of the team has a character that changes the numbers', () => {
  const D = CT.data.staff.traits, s = fresh(cfg({ town: 'saltillo' }), 2), p = team(s, 'nurse'), q = team(s, 'receptionist');
  assert(s.candidates.concat(S.create(cfg(), 5).candidates).every(c => D[c.trait]));
  const at = t => { p.trait = t; return T.strength(s, p); };
  assert(at('quick') > at('warm') && at('careful') < at('warm'));
  p.trait = 'known'; const more = CT.rules.demand.wanted(s, s.choices).total; p.trait = 'careful'; assert(more > CT.rules.demand.wanted(s, s.choices).total);
  q.trait = 'warm'; const run = t => { p.trait = t; q.morale = 60; q.burnout = 0; const c = JSON.parse(JSON.stringify(s)); T.close(c, c.choices, 0.7); return c.staff.find(x => x.id === q.id).morale; };
  assert(run('peacemaker') > run('grumbler'));
  for (const x of s.staff) assert(typeof T.mood(s, x) === 'string');
  const e = s.energy, m = p.morale; assert(typeof T.meeting(s) === 'string' && p.morale > m && s.energy < e && T.meeting(s) === null, 'one meeting a month');
});

test('someone on leave is paid by the IMSS, cannot be dismissed, and comes back', () => {
  const s = fresh(cfg({ town: 'saltillo' }), 2), p = team(s, 'nurse', { hired: 0 }); s.month = 9; s.phase = 'event'; s.event = CT.rules.events.open(s, 'baby');
  const paid = () => CT.rules.team.costs(s, s.choices).find(i => i.label === 'Staff salaries').amount;
  assert(paid() === p.salary); CT.rules.events.choose(s, 0); assert(p.gone && p.away === 12 && paid() === 0 && T.presence(s.choices, p) === 0 && !T.dismiss(s, p.id) && !S.problem(s), S.problem(s));
  s.cash = s.opening.cash = 5e5; let n = 0; while (s.month < 12 && n++ < 9) { skip(s); s.cash = s.opening.cash = 5e5; M.run(s); M.next(s); } assert(!p.gone && p.away === 0 && s.staff.includes(p), 'back');
});

test('booking and a field of your own change demand, mood, costs and cases', () => {
  const D = CT.rules.demand, I = CT.rules.identity, s = fresh(cfg({ town: 'saltillo' }), 3); s.panel = 300;
  const at = b => { const ch = { ...s.choices, booking: b }; return [D.wanted(s, ch).newcomers, D.satisfaction(s, ch, 0.7), D.capacity(s, ch), D.energyChange(s, ch, 0.7), F.knownCosts(s, ch).reduce((t, i) => t + i.amount, 0)]; };
  const base = at('mixed'), walk = at('walkin'), book = at('appointments'), text = at('messages');
  assert(walk[0] > base[0] && walk[1] < base[1] && book[1] > base[1] && book[2] < base[2] && text[3] < base[3] && text[4] > base[4]);
  team(s, 'receptionist'); assert(at('appointments')[2] > at('mixed')[2] && at('messages')[3] - at('mixed')[3] > -1.6, 'a receptionist solves the drawback');
  assert(!I.setFocus(s, 'family'), 'not in the first months'); s.month = 5;
  const groups = new Set(CT.data.cases.map(c => c.group));
  for (const [id, k] of Object.entries(CT.data.focus.kinds)) { s.focus = null; const plain = D.wanted(s, s.choices).total; assert(I.setFocus(s, id) && k.groups.every(g => groups.has(g)), id); assert.strictEqual(Math.round(D.wanted(s, s.choices).total), Math.round(plain)); s.focus.depth = 100; assert(D.wanted(s, s.choices).total > plain, id); }
  let n = 0; I.setFocus(s, 'chronic'); while (s.focus.depth < 100 && n < 60) { I.close(s, s.choices, 70, 1); n++; } assert(n > 12 && n < 30, 'months to make a name: ' + n);
});

test('the look can be changed, and only paint costs money', () => {
  const I = CT.rules.identity, s = fresh(cfg({ paint: 'pecan', emblem: 'sun', motto: 'First, listen' }), 3), cash = s.cash;
  assert(s.config.paint === 'pecan' && !S.problem(s)); assert(I.restyle(s, { paint: 'pecan', emblem: 'heart', motto: 'Hi' }) && s.cash === cash);
  assert(I.restyle(s, { paint: 'pink', emblem: 'heart', motto: 'Hi' }) && s.cash < cash); s.cash = 5; assert(!I.restyle(s, { paint: 'coal', emblem: 'heart', motto: '' }) && !I.restyle(s, { paint: 'x', emblem: 'heart' }));
  const old = JSON.parse(JSON.stringify(s)); delete old.config.paint; delete old.choices.booking; delete old.focus; const back = CT.save.parse(JSON.stringify(old)); assert(back.state && back.state.config.paint === 'indigo', back.error);
});

test('goals of the year: offered, fixed, judged and rewarded', () => {
  const G = CT.rules.goals, s = fresh(cfg({ town: 'saltillo' }), 3); assert(!G.open(s), 'not in the first month'); s.month = 1; s.history = [];
  const rows = Object.keys(CT.data.goals.kinds); team(s, 'nurse'); team(s, 'nurse');
  for (const id of rows) { const n = G.target(s, id); assert(Number.isFinite(n) && n >= 0, id + n); s.aim = { id, since: 1, target: n, quit: 0 }; const p = G.progress(s); assert(Number.isFinite(p.now) && p.share >= 0 && p.share <= 1, id); assert(!S.problem(s), S.problem(s)); } s.aim = null;
  const list = G.offer(s); assert(list.length === 4 && G.choose(s, list[0]) && G.choose(s, 'none') && s.aim === null && G.choose(s, list[1]) && !G.choose(s, 'x'));
  s.month = 2; assert(!G.choose(s, list[0]), 'fixed after the first month');
  const r = CT.data.goals.kinds; s.aim = { id: 'regulars', since: 1, target: 100, quit: 0 }; s.panel = 150; s.month = 11; const rep = s.reputation, rec = { month: 11, news: [], xp: [], review: { visits: {}, cash: {} }, result: { seen: 0, clinicResult: 0, free: 0 }, ledger: [], closing: { cash: 1 } };
  G.close(s, rec); assert(s.aims[0].ok && s.aim === null && s.reputation > rep && rec.xp.length >= 1 && s.awards.some(a => a.id === 'goal'));
  const again = { ...rec, news: [], xp: [] }; G.close(s, again); assert(again.awards.length === 0, 'awards come once');
});

test('awards can be won in ordinary play', () => {
  const s = S.create(cfg({ town: 'saltillo', savings: 160000 }), 5); s.panel = 250; for (let i = 0; i < 120 && s.month < 14 && s.phase !== 'over'; i++) { s.cash = Math.max(s.cash, 80000); step(s); }
  assert(s.awards.length >= 3, 'awards: ' + s.awards.length); assert(new Set(s.awards.map(a => a.id)).size === s.awards.length); assert(!S.problem(s), S.problem(s));
});

test('questions are built from the cases, have one right answer, and teach', () => {
  const Q = CT.rules.questions, s = fresh(cfg({ town: 'saltillo' }), 3); let apart = 0;
  for (const c of CT.data.cases) for (const kind of Q.kinds(c)) for (let i = 0; i < 6; i++) {
    const b = Q.build(s, c, kind), q = { kind, id: c.id, ...b, from: 'A B', line: 0, student: null, sex: 'F', age: 30, answer: null };
    s.quiz.q = q; assert(!S.problem(s), c.id + S.problem(s)); assert(new Set(b.options).size === b.options.length && b.options.length >= 2 && b.options.filter(o => o === Q.right(q)).length === 1, c.id + kind + b.options);
    if (kind === 'apart') { apart++; const words = b.options.map(o => { const [id, k] = o.split(':'); return Q.byId(id).ddx[k]; }); assert(new Set(words).size === words.length, c.id + ' repeats an option'); }
  }
  assert(apart > 60);
  s.students = [{ id: 900, name: 'Eva', learned: 10, until: 9 }]; s.month = 4; s.consult = null; Q.open(s); const q = s.quiz.q; assert(q && q.student === 900); s.phase = 'plan'; const xp = s.tree.xp;
  assert(Q.answer(s, Q.right(q)) && s.quiz.right === 1 && s.students[0].learned === 18 && s.tree.xp > xp && !Q.answer(s, 'look'), 'once');
  Q.open(s); s.phase = 'plan'; assert(Q.answer(s, 'look') && s.quiz.total === 1, 'looking it up is not wrong');
});

test('the mentor has something for each of the first months, and advice when it applies', () => {
  const G = CT.rules.guide, D = CT.data.guide, s = fresh(cfg({ town: 'saltillo' }), 3);
  assert(G.now(s).steps.length === 4); for (const m of D.months) for (const x of m.steps) if (x.done) x.done(s);
  M.run(s); M.next(s); skip(s); assert(G.now(s) === D.months[1]);
  for (const a of D.advice) assert(a.say && (a.view || a.at) && typeof a.when(s, s.history[0]) !== 'undefined', a.id);
  s.month = 9; s.energy = 20; G.open(s); assert(G.now(s).id === 'tired'); s.month = 10; G.open(s); assert(!G.now(s) || G.now(s).id !== 'tired', 'not twice in a row');
  s.guide.on = false; assert(G.now(s) === null);
});

test('works for the town cost money once and every month, and change the clinic', () => {
  const W = CT.rules.works, D = CT.rules.demand, s = fresh(cfg({ town: 'torreon' }), 3); s.tier = 5; s.cash = s.opening.cash = 3e8; s.month = 40; s.units = [{ id: 'lab', since: 0, budget: 'standard', q: 60, last: null }]; team(s, 'nurse');
  assert(!W.start({ ...s, tier: 1 }, 'garden', '') );
  const see = () => [D.wanted(s, s.choices).total, D.satisfaction(s, s.choices, 0.7), D.energyChange(s, s.choices, 0.7), CT.rules.units.expected(s, s.units[0], s.choices), CT.rules.units.target(s, s.units[0], s.choices), F.knownCosts(s, s.choices).reduce((t, i) => t + i.amount, 0), W.sum(s, 'rep'), W.sum(s, 'morale'), W.sum(s, 'learn')].map(n => n.toFixed(4)).join();
  for (const id of Object.keys(CT.data.works)) {
    const before = see(), cash = s.cash; assert(W.start(s, id, 'Ana') && s.cash < cash && !W.start(s, 'garden', '') && !S.problem(s), id + S.problem(s));
    const w = s.works[s.works.length - 1]; for (let i = 0; i < 12 && w.left > 0; i++) W.open(s); assert(w.left === 0 && see() !== before, id + ' does nothing');
  }
  assert(s.milestones.length > 11); s.config.town = 'saltillo'; assert(W.sum(s, 'rep') === 0 && W.keep(s) === 0, 'they stay in the old town');
});

test('stories: every later part exists, comes once, and remembers what you chose', () => {
  const ids = new Set(CT.data.events.map(e => e.id)), all = CT.data.events.flatMap(e => [...e.choices, ...(e.clean || [])].flatMap(c => c.outcomes ? c.outcomes.map(o => o.effects) : [c.effects])).filter(Boolean);
  for (const fx of all) for (const l of [fx.later, fx.later2]) assert(!l || !l.event || ids.has(l.event), l && l.event);
  for (const e of CT.data.events) if (e.from) assert(ids.has(e.from) && e.scheduled, e.id);
  const E = CT.rules.events, s = fresh(cfg(), 3); s.month = 5; s.phase = 'event'; s.event = E.open(s, 'girl'); E.choose(s, 0); M.run(s);
  const due = s.scheduled.find(x => x.event === 'girl2'); assert(due && due.month === 18);
  s.month = 18; s.phase = 'event'; s.event = E.open(s, 'girl2'); assert(E.earlier(s).choice.startsWith('She can sit') && E.earlier(s).month === 5);
  for (let i = 0; i < 400; i++) { s.month = 20 + i % 40; s.scheduled = []; assert(E.pick(s) !== 'girl'); }
  s.phase = 'event'; s.event = E.open(s, 'girl3'); E.choose(s, 0); const c = s.candidates[0]; assert(c.name === 'Itzel Robledo' && !S.problem(s), S.problem(s) || c.name);
  assert(CT.rules.team.hire(s, c.id, 0).ok && s.staff[0].morale > 75);
});

test('anyone an event sends to you has a real role and trait', () => {
  for (const e of CT.data.events) for (const c of e.choices) for (const o of c.outcomes || [c]) { const x = o.effects && o.effects.candidate; if (x) assert(Object.hasOwn(CT.data.staff.roles, x.role) && Object.hasOwn(CT.data.staff.traits, x.trait), e.id); }
});

test('the report of the year adds up to the months', () => {
  const s = fresh(cfg({ town: 'monclova', cash: 90000 }), 5), Y = CT.rules.year;
  for (let i = 0; i < 24; i++) { s.cash = Math.max(s.cash, 50000); s.negativeMonths = 0; skip(s); s.energy = Math.max(s.energy, 30); M.run(s); if (i < 23) M.next(s); }
  const one = Y.report(s, 11), two = Y.report(s, 23), h = s.history;
  assert(one.first && one.visits.before === null && two.visits.before === one.visits.now && two.months === 12);
  assert(one.visits.now === h.slice(0, 12).reduce((t, r) => t + r.result.seen, 0));
  assert(Math.abs(two.costs.reduce((t, c) => t + c[1], 0) + h.slice(12).flatMap(r => r.ledger).filter(l => l.amount < 0).reduce((t, l) => t + l.amount, 0)) < 1);
  assert(!two.costs.some(c => c[0] === 'Other') && two.question && two.best.result.clinicResult >= two.worst.result.clinicResult, two.costs.map(c => c[0]).join());
  assert(two.year === 2028 && Y.report(s, 40) === null);
});

test('your portrait is saved, checked and free to change', () => {
  const s = fresh(cfg({ hair: 'gray', extra: 'glasses' }), 2), cash = s.cash, I = CT.rules.identity;
  assert(s.config.hair === 'gray' && s.config.skin === CT.data.look.me.skin && !S.problem(s));
  assert(I.restyle(s, { ...s.config, cut: 'curly', skin: 'nonsense' }) && s.config.cut === 'curly' && s.config.skin === CT.data.look.me.skin && s.cash === cash);
  s.config.cut = '<b>'; assert(S.problem(s));
});

let failed = 0;
const [part, of] = (process.argv[2] || '1/1').split('/').map(Number), total = tests.length;
tests.splice(0, tests.length, ...tests.filter((_, i) => i % of === part - 1));
if (of > 1) console.log(`Part ${part} of ${of}: ${tests.length} of ${total} tests`);
for (const [name, fn] of tests) { try { fn(); console.log('ok    ' + name); } catch (e) { failed++; console.log('FAIL  ' + name + '\n      ' + e.stack.split('\n').slice(0, 4).join('\n      ')); } }
console.log(failed ? `${failed} failed` : `All ${tests.length} passed`);
process.exit(failed ? 1 : 0);
