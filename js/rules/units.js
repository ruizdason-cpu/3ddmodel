// Departments: opening, who leads them, their budget, their patients and their quality.
// state.units [{ id, since, budget, q (quality 0 to 100), last { patients, income, cost } }]. A department is led by the employee
// whose `leads` is its id, and by you when nobody is.
CT.rules.units = {
  info(u) { return CT.data.units[u.id]; },
  get(state, id) { return state.units.find(u => u.id === id); },
  head(state, id) { return state.staff.find(p => p.leads === id) || null; },
  yours(state) { return state.units.filter(u => !this.head(state, u.id)); },
  quality(state) { return state.units.length ? state.units.reduce((t, u) => t + u.q, 0) / state.units.length : null; },
  sum(state, key) { return state.units.reduce((t, u) => t + (this.info(u)[key] || 0), 0); },
  openCost(state, id) { return Math.round(CT.data.units[id].open * state.priceIndex * CT.rules.state.difficulty(state).costs * (1 - CT.rules.skills.sum(state, 'project')) / 1000) * 1000; },

  // Why a department cannot open today, or ''.
  blocked(state, id) {
    const d = CT.data.units[id], G = CT.rules.growth, t = G.tier(state);
    if (state.tier < d.tier) return `Needs a ${G.data(d.tier).name.toLowerCase()}.`;
    if (d.needs && !this.get(state, d.needs)) return `First: ${CT.data.units[d.needs].name.toLowerCase()}.`;
    if (state.units.length >= t.slots) return `All ${t.slots} spaces are in use.`;
    if (d.licence && !this.licensed(state)) return 'Needs a sanitary license. Ask for it in Permits.';
    return '';
  },
  licensed(state) { const i = CT.rules.law.item(state, 'sanitaria'); return !!i && CT.rules.law.status(state, i) === 'ok'; },
  canOpen(state, id) { return state.phase === 'plan' && !this.get(state, id) && !this.blocked(state, id) && state.cash >= this.openCost(state, id); },
  open(state, id) {
    if (!this.canOpen(state, id)) return false;
    CT.rules.finance.post(state, 'expansion', 'Opened: ' + CT.data.units[id].name, -this.openCost(state, id));
    state.units.push({ id, since: state.month, budget: 'standard', q: 50, last: null });
    CT.rules.skills.earn(state, 15);
    CT.rules.growth.mark(state, `New department: ${CT.data.units[id].name.toLowerCase()}`);
    return true;
  },
  closeCost(state, id) { return Math.round(CT.data.units[id].fixed * state.priceIndex * 1.5 / 100) * 100; },   // severance and the end of leases
  shut(state, id) {
    const u = this.get(state, id);
    if (!u || state.phase !== 'plan' || state.units.some(x => this.info(x).needs === id)) return false;
    CT.rules.finance.post(state, 'severance', 'Closed: ' + this.info(u).name, -this.closeCost(state, id));
    state.units.splice(state.units.indexOf(u), 1);
    const h = this.head(state, id); if (h) h.leads = null;
    state.staff.forEach(p => { p.morale = Math.max(0, p.morale - 5); });
    return true;
  },
  setBudget(state, id, budget) { const u = this.get(state, id); if (u && Object.hasOwn(CT.data.budgets, budget)) u.budget = budget; },
  setHead(state, id, who) {
    const old = this.head(state, id), p = state.staff.find(x => x.id === who);
    if (!this.get(state, id) || p && p.role === 'receptionist') return;
    if (old) old.leads = null;
    if (p) { p.leads = id; p.morale = Math.min(100, p.morale + (p.led ? 0 : 4)); p.led = true; }
  },
  leaders(state) { return state.staff.filter(p => p.role !== 'receptionist'); },

  week(state, ch) { return CT.data.week[state.tier >= 2 ? (ch || state.choices).week : 'doctor']; },
  // Where quality is heading with this leader and budget.
  target(state, u, ch) {
    const K = CT.rules.skills, s = state.skills, p = this.head(state, u.id), n = this.yours(state).length, base = CT.data.budgets[u.budget].quality + CT.rules.works.sum(state, 'quality') + this.sum(state, 'quality') + this.week(state, ch).quality * (p ? 0.5 : 1) + CT.rules.crew.effects(state, ch).quality;
    const lead = p ? 34 + p.skill * 2.7 + (p.reliability - 5) * 1.6 + (p.morale - 60) * 0.16 - Math.max(0, p.burnout - 50) * 0.2 + K.sum(state, 'heads') : 36 + (s.clinical + s.people + s.business) * 1.05 - Math.max(0, n - 2) * 4 - Math.max(0, 40 - state.energy) * 0.3;
    return CT.clamp(base + lead, 5, 98);
  },
  // How big the local market is, against a city of 160,000.
  market(state) { return CT.clamp(Math.pow(CT.rules.state.town(state).municipality / 160000, 0.2), 0.65, 1.3); },
  prices(state) { return CT.clamp(CT.rules.state.town(state).fee / 400, 0.78, 1.06); },
  expected(state, u, ch) {
    const d = this.info(u), D = CT.rules.demand, age = Math.min(1, 0.45 + 0.11 * (state.month - u.since)), rep = 0.5 + state.reputation / 120;
    return d.base * this.market(state) * rep * age * CT.data.budgets[u.budget].patients * (0.72 + 0.5 * u.q / 100) * D.mod(state, 'units') * (1 + CT.rules.works.sum(state, 'units')) * CT.rules.towns.fx(state, 'units') * Math.sqrt(D.mod(state, 'all') * CT.rules.local.fx(state, ch, 'all')) * CT.rules.crew.effects(state, ch).flow * CT.rules.state.difficulty(state).demand;
  },
  price(state, u) { return this.info(u).price * this.prices(state) * state.priceIndex * (1 + CT.rules.skills.sum(state, 'units')); },
  fixed(state, u) {
    const town = CT.rules.state.town(state);
    return this.info(u).fixed * CT.data.budgets[u.budget].cost * state.priceIndex * CT.rules.state.difficulty(state).costs * (town.type === 'rural' ? 0.86 : town.people > 600000 ? 1.08 : 1) * (0.35 + 0.65 * this.market(state)) * (1 - CT.rules.skills.sum(state, 'unitcost'));
  },
  each(state, u) { return this.info(u).each * state.priceIndex * (0.5 + 0.5 * CT.rules.demand.mod(state, 'supplies')); },
  // Net result a month at full speed, for the shop window.
  forecast(state, id) {
    const u = { id, since: state.month - 12, budget: 'standard', q: 55 }, n = this.expected(state, u, state.choices);
    return { patients: n, net: n * (this.price(state, u) - this.each(state, u)) - this.fixed(state, u) };
  },
  staffCount(state) { return this.sum(state, 'team'); },

  // End of month: patients, money, quality, and now and then a complication.
  run(state, ch, share) {
    const F = CT.rules.finance, out = [], news = [], r = () => CT.rules.random.next(state);
    let income = 0, cost = 0;
    for (const u of state.units) {
      const d = this.info(u), n = Math.max(0, Math.round(this.expected(state, u, ch) * (1 + CT.rules.random.spread(state) * CT.rules.state.difficulty(state).noise * 1.5) * share));
      const a = Math.round(n * this.price(state, u)), b = Math.round(n * this.each(state, u) + this.fixed(state, u) * (share < 1 ? 0.9 : 1));
      u.last = { patients: n, income: a, cost: b }; income += a; cost += b;
      out.push({ id: u.id, patients: n, income: a, cost: b, q: Math.round(u.q) });
    }
    F.post(state, 'income', 'Departments: income', income);
    F.post(state, 'units', 'Departments: costs', -cost);
    for (const u of state.units) {
      const d = this.info(u), h = this.head(state, u.id);
      u.q = CT.clamp(u.q + (this.target(state, u, ch) - u.q) * 0.22 + (r() - 0.5) * 4, 0, 100);
      if (share && r() < d.risk * 0.011 * (1 + Math.max(0, 62 - u.q) / 14)) {
        const size = CT.rules.growth.tier(state).size, fx = { claim: Math.round((8000 + 16000 * d.risk) * size / 500) * 500, rep: -2, risk: Math.round(2 + d.risk * 1.5 + Math.max(0, 50 - u.q) / 8) };
        const notes = CT.rules.events.apply(state, { title: 'Claim: ' + d.name }, fx);
        news.push(`${d.name}: a patient had a complication that could have been avoided${h ? `, and ${h.name} is reviewing what went wrong` : ''}. ${notes.join('. ')}.`);
      }
    }
    return { units: out, income, cost, news };
  }
};
