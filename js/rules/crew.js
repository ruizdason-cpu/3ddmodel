// How many people this clinic needs, how far the team falls short, and how well it works together.
// Everything here is worked out from the state, so nothing is saved. The numbers are in CT.data.staff.crew.
CT.rules.crew = {
  roles: ['receptionist', 'nurse', 'administrator', 'doctor'],
  // People needed in each role, as fractions. A new clinic needs nobody: regular patients and bigger buildings bring the work.
  needs(state, tier, panel) {
    const d = CT.data.staff.crew, n = tier || state.tier, patients = panel === undefined ? state.panel : panel, big = CT.data.staff.places.plaza, t = CT.rules.growth.data(n), out = {};
    for (const r of this.roles) out[r] = d.tiers[n - 1][r] + Math.max(0, patients - d.patients[r].from) / d.patients[r].each;
    out.doctor = Math.min(out.doctor, big.rooms + t.rooms - 1);
    // Never more than the largest premises of this size can hold.
    const total = this.roles.reduce((a, r) => a + out[r], 0), most = (big.people + t.people) * d.fill;
    if (total > most) for (const r of this.roles) out[r] *= most / total;
    return out;
  },
  // Whole people. Most of a job has to be there before a salary pays off.
  round(n) { return n < 0.7 ? 0 : Math.max(1, Math.round(n)); },
  // Regular patients at which this clinic needs its first employee.
  firstAt(state) { for (let p = Math.round(state.panel / 10) * 10; p < 2000; p += 10) if (this.count(this.needs(state, 1, p))) return p; return 2000; },
  count(needs) { return this.roles.reduce((t, r) => t + this.round(needs[r]), 0); },

  // The team as a team: someone who organizes, departments with a leader, and people who talk to each other. 0 to 1.
  // In a small clinic it hardly matters. In a hospital it decides how much of everyone's work counts.
  together(state, ch) {
    const T = CT.rules.team, d = CT.data.staff.crew.together, admin = Math.min(1, T.support(state, ch, 'administrator') / 0.8);
    const led = state.units.length ? 1 - CT.rules.units.yours(state).length / state.units.length : 1, met = state.met >= 0 && state.month - state.met <= 1 ? 1 : 0;
    const parts = { admin, led, met }, score = admin * d.admin + led * d.led + met * d.met;
    return { ...parts, score, weight: CT.clamp((state.staff.length - d.from) / d.over, 0, 1) };
  },

  // roles: need, have and missing for each. gap: people missing beyond what you can absorb. pressure: 0 to 1, the share of the work nobody does.
  now(state, ch) {
    ch = ch || state.choices;
    const T = CT.rules.team, d = CT.data.staff.crew, needs = this.needs(state), team = this.together(state, ch), loss = 1 - d.together.loss * team.weight * (1 - team.score), roles = {};
    let missing = 0, need = 0;
    for (const r of this.roles) {
      const people = r === 'doctor' ? T.doctorsWorking(state, ch) : T.of(state, r);
      const have = people.reduce((t, p) => t + Math.min(1.3, T.strength(state, p) / d.typical) * T.presence(ch, { ...p, leads: null }), 0) * loss, short = Math.max(0, needs[r] - have);
      roles[r] = { need: needs[r], have, short, people: people.length }; need += needs[r]; missing += short;
    }
    const gap = Math.max(0, missing - d.absorb - d.absorbShare * need);
    return { roles, need, gap, pressure: gap / (need + 1), team };
  },
  pressure(state, ch) { return this.now(state, ch).pressure; },

  // What missing people do to you. Fractions or points, for the rules that ask.
  effects(state, ch) {
    const { gap, pressure, team } = this.now(state, ch), e = CT.data.staff.crew.effects, b = CT.data.staff.crew.together.bonus, good = team.weight * Math.max(0, team.score * 2 - 1) * Math.max(0, 1 - pressure * 4);
    return { gap, pressure, capacity: 1 - Math.min(e.capacityMost, gap * e.capacity), energy: good * b.energy - Math.min(e.energyMost, gap * e.energy), satisfaction: -pressure * e.satisfaction, returning: 1 - pressure * e.returning, quality: good * b.quality - pressure * e.quality, flow: 1 + good * b.flow - pressure * e.flow,
      strain: pressure * e.strain, morale: good * b.morale - pressure * e.morale, quit: 1 + pressure * e.quit, mistakes: 1 + pressure * e.mistakes };
  },
  // none, some, high or severe.
  level(pressure) { return pressure < 0.04 ? 'none' : pressure < 0.2 ? 'some' : pressure < 0.45 ? 'high' : 'severe'; },

  // With and without this person, at today's choices, next month and `later` months from now.
  // { visits, net, energy, laterVisits, laterNet, early, idle }: visits, money after the salary, your energy, all against not hiring.
  forecast(state, c, salary) {
    const D = CT.rules.demand, T = CT.rules.team, U = CT.rules.units, ch = state.choices, pay = salary === undefined ? c.ask : salary, cost = pay + T.social(state, pay);
    const person = { ...c, salary: pay, hired: state.month - 3, morale: 66, burnout: 10, leads: null, talked: -1, trained: -9, unhappy: 0, leave: 0, leaveBy: 0, off: false, sick: 0, away: 0, gone: false, trait: c.known ? c.trait : '' };
    const joined = { ...state, staff: [...state.staff, person] };
    const month = s => {
      const w = D.wanted(s, ch), cap = D.capacity(s, ch), seen = Math.min(w.total, cap), use = cap ? w.total / cap : 2;
      const money = (seen * (D.charged(s, ch) - CT.data.supplies.basics.cost * s.priceIndex) + CT.rules.equipment.services(s, ch, seen).reduce((t, x) => t + x.count * x.price, 0)) * (1 - ch.charity) + s.units.reduce((t, u) => t + U.expected(s, u, ch) * (U.price(s, u) - U.each(s, u)), 0);
      return { seen, money, energy: D.energyChange(s, ch, use), panel: D.nextPanel(s, D.satisfaction(s, ch, use), use, w.total ? w.newcomers / w.total * seen : 0) };
    };
    const run = s => { const out = []; let at = s; for (let i = 0; i < CT.data.staff.crew.later; i++) { const m = month(at); out.push(m); at = { ...at, panel: m.panel }; } return [out[0], out[out.length - 1]]; };
    const [a, a2] = run(state), [b, b2] = run(joined);
    return { visits: b.seen - a.seen, net: b.money - a.money - cost, energy: b.energy - a.energy, laterVisits: b2.seen - a2.seen, laterNet: b2.money - a2.money - cost, early: this.round(this.now(state, ch).roles[c.role].short) === 0, idle: c.role === 'doctor' && !T.doctorsWorking(joined, ch).includes(person) };
  }
};
