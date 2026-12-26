// Growing: levels, facility tiers, the requirements to advance, and the building project.
// state.tier 1 to 5, state.since (month this tier opened), state.project { tier, town, months, left, cost, share, own, paid } or null.
CT.rules.growth = {
  data(n) { return CT.data.tiers[n - 1]; },
  tier(state) { return this.data(state.tier || 1); },
  name(state, n) { const t = this.data(n || state.tier || 1); return t.city && CT.rules.state.town(state).type === 'urban' ? t.city : t.name; },
  level(state) { return CT.rules.skills.level(state).points + 1; },
  title(state) { const n = this.level(state); return CT.data.titles.filter(t => n >= t[0]).pop()[1]; },

  // Rooms and people that the building holds, for a kind of premises.
  place(state, premises) { const p = CT.data.staff.places[premises], t = this.tier(state); return { rooms: p.rooms + t.rooms, people: p.people + t.people }; },
  premises(state, id) {
    const p = CT.rules.state.country(state).premises[id], at = this.place(state, id);
    if ((state.tier || 1) === 1) return { name: p.name, blurb: p.blurb };
    const names = { room: ['On a side street', 'Cheaper and harder to find.'], standard: ['On an ordinary street', 'Easy enough to reach.'], plaza: ['On the main avenue', 'Everyone passes it.'] };
    return { name: names[id][0], blurb: `${names[id][1]} ${at.rooms} consulting rooms, and room for ${at.people} people on your own team.` };
  },

  // Average clinic result of the last three months, before your own pay.
  profit(state) { const h = state.history.slice(-3); return h.length ? h.reduce((t, r) => t + r.result.clinicResult, 0) / h.length : 0; },

  // Checklist for the next tier.
  requirements(state) {
    const t = this.data((state.tier || 1) + 1), n = CT.ui ? CT.ui.num : String, out = [];
    if (!t) return out;
    const need = t.need, open = state.month - state.since, add = (label, now, ok) => out.push({ label, now, ok });
    add(`${need.months} months at this size`, `${open} so far`, open >= need.months);
    add(`Level ${need.level}`, `you are level ${this.level(state)}`, this.level(state) >= need.level);
    add(`Reputation of ${need.reputation}`, `now ${Math.round(state.reputation)}`, state.reputation >= need.reputation);
    add(`${n(need.panel)} regular patients`, `now ${n(state.panel)}`, state.panel >= need.panel);
    add(need.staff === 1 ? 'Your first employee' : `A team of ${need.staff}`, `now ${state.staff.length}`, state.staff.length >= need.staff);
    if (need.units) add(`${need.units} departments open`, `now ${state.units.length}`, state.units.length >= need.units);
    if (need.quality) add(`Average department quality of ${need.quality}`, `now ${Math.round(CT.rules.units.quality(state) || 0)}`, state.units.length > 0 && CT.rules.units.quality(state) >= need.quality);
    const p = this.profit(state), goal = need.profit * state.priceIndex;
    add(need.profit ? `The clinic earns ${CT.money(goal)} a month or more` : 'The clinic does not lose money', `average ${CT.money(p)} in three months`, state.history.length >= 3 && p >= goal);
    add('Permits in order and no suspension', state.law.closed ? 'suspended' : `${CT.rules.law.missing(state).filter(i => i.grave).length} serious papers missing`, !state.law.closed && !CT.rules.law.missing(state).some(i => i.grave));
    return out;
  },
  ready(state) { const r = this.requirements(state); return r.length > 0 && r.every(x => x.ok); },
  towns(n) { return CT.data.towns.filter(t => t.people >= this.data(n).minPeople); },

  // What it costs to build in a town. Bigger cities are more expensive.
  cost(state, n, townId) {
    const town = CT.data.towns.find(t => t.id === townId), k = 0.8 + 0.2 * town.rent / 8000;
    return Math.round(this.data(n).cost * k * state.priceIndex * CT.rules.state.difficulty(state).costs * (1 - CT.rules.skills.sum(state, 'project')) / 1000) * 1000;
  },
  loanRate(state) { return CT.rules.finance.bankRate(state.config.country, state.skills.business) - CT.data.expansion.rateCut; },
  // The figures for a project, with or without the bank.
  quote(state, townId, bank) {
    const n = state.tier + 1, X = CT.data.expansion, cost = this.cost(state, n, townId), loan = bank ? Math.round(cost * X.share / 1000) * 1000 : 0, own = cost - loan, first = Math.round(own * X.first / 100) * 100, months = this.data(n).months;
    return { tier: n, cost, loan, own, first, months, monthly: Math.round((own - first) / months), payment: Math.round(loan ? CT.rules.finance.payment(loan, this.loanRate(state), X.months) : 0) };
  },
  canStart(state, townId, bank) {
    if (state.phase !== 'plan' || state.project || state.tier >= 5 || !this.ready(state)) return false;
    if (!this.towns(state.tier + 1).some(t => t.id === townId)) return false;
    return state.cash >= this.quote(state, townId, bank).first;
  },
  start(state, townId, bank) {
    if (!this.canStart(state, townId, bank)) return false;
    const q = this.quote(state, townId, bank);
    CT.rules.finance.post(state, 'project', 'New building: first payment', -q.first);
    state.project = { tier: q.tier, town: townId, months: q.months, left: q.months, cost: q.cost, loan: q.loan, rest: q.own - q.first };
    return true;
  },
  // Walking away loses what you have paid.
  cancel(state) { if (!state.project || state.phase !== 'plan') return false; state.project = null; return true; },
  installment(state) { const p = state.project; return p ? Math.round(p.rest / Math.max(1, p.left)) : 0; },
  // End of a month: pay and build.
  close(state) {
    const p = state.project;
    if (!p) return;
    const due = this.installment(state);
    CT.rules.finance.post(state, 'project', 'New building: monthly payment', -due);
    p.rest -= due; p.left--;
  },

  // Start of a month: the new building opens when the work is done.
  open(state) {
    const p = state.project;
    if (!p || p.left > 0 || state.ended) return;
    const from = CT.rules.state.town(state), t = this.data(p.tier), move = p.town !== from.id, stay = [], T = CT.rules.team;
    state.project = null;
    state.tier = p.tier; state.since = state.month;
    if (p.loan) CT.rules.finance.makeLoan(state, 'expansion', p.loan, CT.data.expansion.months, this.loanRate(state));
    if (move) {
      const fee = CT.rules.demand.marketFee(state);
      state.config.town = p.town;
      CT.rules.local.moved(state);
      state.panel *= 0.3; state.reputation = 30 + (state.reputation - 30) * 0.65;
      for (const x of state.staff.slice()) if (x.morale < 55 && CT.rules.random.next(state) < 0.6) { T.leave(state, x, 'Final pay for ' + x.name); stay.push(x.name); }
      state.choices.fee = Math.max(state.choices.fee, Math.round(state.choices.fee * CT.rules.demand.marketFee(state) / fee / 10) * 10);
      state.choices.pay = Math.max(state.choices.pay, Math.round(CT.rules.state.town(state).living * state.priceIndex / 500) * 500);
      const low = T.minimum(state); state.staff.forEach(x => { x.salary = Math.max(x.salary, low); });
      for (const u of state.units) u.since = Math.max(u.since, state.month - 3);
    } else state.panel *= 0.97;
    CT.rules.law.moved(state); CT.rules.law.orderly(state);
    const xp = CT.rules.skills.earn(state, t.xp);
    this.mark(state, `Opened the ${t.name.toLowerCase()} in ${CT.rules.state.town(state).name}`);
    state.notices.push(`Your ${t.name.toLowerCase()} in ${CT.rules.state.town(state).name} is open. Experience +${xp}. ${p.loan ? `The bank paid its ${CT.money(p.loan)} to the builder, and that loan starts now. ` : ''}The new address needs its own permits, and inspectors give you at least three months.`);
    if (move) state.notices.push(`About a third of your regular patients followed you to ${CT.rules.state.town(state).name}, and few people there know your name yet.${stay.length ? ` ${stay.join(' and ')} stayed behind in ${from.name}.` : ' Your whole team came along.'}`);
    state.scheduled = state.scheduled.filter(x => x.event !== 'opened').concat({ month: state.month, event: 'opened' });
    if (state.tier === 5 && !state.goal) { state.goal = state.month; }
  },
  mark(state, text) { state.milestones.push({ month: state.month, text }); },
  // The good ending: hand over a big city hospital you have run for a year.
  canRetire(state) { return state.tier === 5 && state.month - state.since >= 12 && !state.ended && state.phase === 'plan'; },
  retire(state) { if (!this.canRetire(state)) return false; state.ended = { type: 'legacy', month: state.month }; state.phase = 'over'; return true; }
};
