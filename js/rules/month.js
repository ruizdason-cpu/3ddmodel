// The monthly cycle: run a month, then open the next one.
CT.rules.month = {
  run(state) {
    if (state.phase !== 'plan') return;
    if (state.tier < 2) state.choices.week = 'doctor';
    CT.rules.consult.simulate(state);   // the default for a patient you did not see yourself
    const f = CT.rules.finance, d = CT.rules.demand, c = CT.rules.state.country(state), law = CT.rules.law, share = law.openShare(state);
    const ch = { ...state.choices, order: { ...state.choices.order } }, diff = CT.rules.state.difficulty(state);
    const known = f.knownCosts(state, ch), team = CT.rules.team, stock = CT.rules.stock;
    const orders = stock.orders(state, ch);
    stock.receive(state, orders);
    if (ch.premises !== state.premises) { state.panel *= 0.94; law.moved(state); }   // some regulars do not follow you
    state.premises = ch.premises;
    state.insurance = ch.insurance;

    // Patients
    const base = d.wanted(state, ch);
    const wanted = Math.max(0, base.total * (1 + CT.rules.random.spread(state) * diff.noise * 1.6) * share);
    const capacity = d.capacity(state, ch);
    const seen = Math.round(Math.min(wanted, capacity));
    const use = capacity ? wanted / capacity : share ? 2 : 0;
    const free = Math.round(seen * ch.charity), paid = seen - free;
    const newSeen = wanted ? base.newcomers / base.total * seen : 0;

    // Services and supplies
    let services = 0, missed = 0, emergency = 0;
    const used = { basics: seen }, short = Math.max(0, seen - stock.take(state, 'basics', seen));
    if (short) emergency = -f.post(state, 'supplies', 'Emergency supplies at double price', -short * CT.data.supplies.basics.cost * CT.data.emergencyPrice * state.priceIndex);
    const missing = [];
    const sold = CT.rules.equipment.services(state, ch, seen).map(s => {
      const wantedCount = Math.round(s.count), count = s.supply ? stock.take(state, s.supply, wantedCount) : wantedCount;
      if (count < wantedCount) { missed += (wantedCount - count) * s.price; missing.push(`${wantedCount - count} ${CT.data.supplies[s.supply].name.toLowerCase()}`); }
      if (s.supply) used[s.supply] = count;
      return { label: `${count} ${s.name.toLowerCase()}`, amount: Math.round(count * s.price * (1 - ch.charity)) };
    });
    const satisfaction = CT.clamp(d.satisfaction(state, ch, use) - (missing.length ? 3 : 0) - (1 - share) * 25, 5, 98);
    const drivers = d.drivers(state, ch, wanted, seen, share), crew = Math.round(CT.rules.crew.pressure(state, ch) * 100) / 100;   // before anyone leaves

    // Money
    const late = state.opening.cash < 0 ? -state.opening.cash * c.lateRate : 0;
    const consults = f.post(state, 'income', `${paid} paid consults`, paid * d.charged(state, ch)) + f.post(state, 'income', 'Fees given up for the simulated visit', -paid * d.charged(state, ch) * (1 - CT.rules.consult.keeps(state)));
    for (const s of sold) services += f.post(state, 'income', s.label, s.amount);
    services += state.consult ? state.consult.earned : 0;   // already in the ledger since the visit
    const units = CT.rules.units.run(state, ch, share), income = consults + services + units.income;
    for (const k of known) if (k.cat !== 'project') f.post(state, k.cat, k.label, -k.amount);
    CT.rules.growth.close(state);
    f.post(state, 'late', 'Late charges on unpaid bills', -late);
    f.post(state, 'tax', 'Income tax for last month', -state.taxDue);
    f.payLoans(state);
    f.post(state, 'pay', 'Your own pay', -ch.pay);
    const sum = cat => state.ledger.filter(l => l.cat === cat).reduce((t, l) => t + l.amount, 0);

    // Staff and equipment at the end of the month
    const news = [];
    if (missing.length) news.push(`You ran out of supplies: ${missing.join(', ')} short. That was about ${CT.money(missed)} of lost income.`);
    if (short) news.push(`You ran out of basic supplies and paid double for ${short}.`);
    const expired = stock.expire(state), staffThisMonth = state.staff.map(p => ({ ...p }));
    news.push(...units.news, ...expired.news, ...CT.rules.equipment.close(state, ch.maintenance, use), ...team.close(state, ch, use), ...law.close(state));
    news.push(...CT.rules.local.close(state, ch, satisfaction), ...CT.rules.identity.close(state, ch, satisfaction, share));
    const operating = -f.RUNNING.reduce((t, cat) => t + sum(cat), 0);
    const interest = -sum('interest') - sum('late');
    team.recordSharing({ sharing: state.sharing, staff: staffThisMonth }, income - operating - sum('sharing') - (state.regime === 'general' ? interest : 0));
    if (sum('sharing')) state.sharingDue = null;
    const newTax = Math.round(f.incomeTax(state, income, income - operating - interest));
    state.taxDue = newTax;
    state.yearIncome += income;
    if (state.yearIncome > c.tax.resicoYearLimit) state.regime = 'general';

    // People
    const need = CT.rules.state.town(state).living * state.priceIndex;
    state.panel = d.nextPanel(state, satisfaction, use, newSeen);
    state.reputation = CT.clamp(state.reputation + (satisfaction - state.reputation) * 0.09 * CT.rules.towns.fx(state, 'word'), 0, 100);
    state.reputation = CT.clamp(state.reputation + CT.rules.students.close(state, ch) + CT.rules.works.sum(state, 'rep'), 0, 100);
    const drain = CT.rules.energy.parts(state, ch, use), before = state.energy - state.opening.energy;
    state.energy = CT.clamp(state.energy + drain.reduce((t, p) => t + p.n, 0), 0, 100);
    drain.push({ label: 'Events, visits and meetings', n: before });
    state.mods.forEach(m => m.months--);
    state.mods = state.mods.filter(m => m.months > 0);
    const collapsed = CT.rules.energy.collapse(state, ch, drain), ill = !!collapsed;   // the energy warnings come first, from 40 and again from 20
    if (ill) news.unshift(collapsed);
    state.negativeMonths = state.cash < 0 ? state.negativeMonths + 1 : 0;

    const record = {
      month: state.month, plan: { ...state.plan }, choices: ch, event: state.event ? { ...state.event } : null, consult: state.consult,
      ledger: state.ledger.slice(), drivers, drain: CT.rules.energy.main(drain, 5).map(p => ({ label: p.label, n: Math.round(p.n * 10) / 10 })), news, used, warnings: [], reflection: '',
      opening: { ...state.opening },
      closing: { cash: state.cash, reputation: state.reputation, energy: state.energy, panel: state.panel, debt: f.totalDebt(state) },
      result: { seen, open: share, paid, free, wanted: Math.round(wanted), capacity, newSeen: Math.round(newSeen), satisfaction, ill, income, consults, services, units: units.units, unitIncome: units.income, unitCost: units.cost, tier: state.tier, students: state.students.length, missed: Math.round(missed), emergency: Math.round(emergency / 2), expired: expired.value, team: state.staff.length, crew, sharing: -sum('sharing'), payroll: -sum('staff') - sum('social') - sum('overtime'), use, operating, interest, tax: newTax,
        marketFee: d.marketFee(state), fee: d.charged(state, ch), living: Math.round(need), standardRent: Math.round(CT.rules.state.town(state).rent * state.priceIndex * diff.costs),
        clinicResult: income - operating - interest - newTax, pay: ch.pay,
        borrowed: sum('borrowed'), extraRepaid: -sum('extraRepayment'), events: sum('event') + sum('claim') + sum('scheduled') + sum('fine'),
        cashChange: state.cash - state.opening.cash }
    };
    state.history.push(record);
    if (state.negativeMonths >= state.graceMonths && !state.ended) state.ended = { type: 'bankruptcy', month: state.month };
    if (state.ended) state.warnings = []; else CT.rules.consult.warn(state);
    record.warnings = state.warnings.slice();
    record.review = CT.rules.debrief.review(record);
    record.xp = CT.rules.skills.forMonth(record);
    record.xp.forEach(x => CT.rules.skills.earn(state, x.n));
    if (state.consult && state.consult.review.xp) record.xp.push({ label: 'A visit you did yourself', n: state.consult.review.xp });
    if (!state.ended) CT.rules.goals.close(state, record);
    state.phase = 'debrief';
  },

  next(state) {
    if (state.phase !== 'debrief') return;
    if (state.ended) { state.phase = 'over'; return; }
    state.month++;
    if (state.month % 12 === 0) { state.priceIndex *= 1 + CT.rules.state.country(state).inflation; state.yearIncome = 0; }
    CT.rules.state.open(state);
    state.choices.order = {};   // back to the standing order
    CT.rules.team.refresh(state);
    state.notices = [];
    CT.rules.team.open(state);
    CT.rules.growth.open(state);
    CT.rules.works.open(state);
    CT.rules.law.open(state);
    CT.rules.students.open(state);
    CT.rules.politics.open(state);
    CT.rules.local.open(state);
    if (state.month === CT.data.focus.from && !state.focus) state.notices.push('People are starting to talk about you. In Growth you can now choose what you want to be known for.');
    if (state.month % 12 === 0) CT.rules.team.closeYear(state);
    if (state.history[state.history.length - 1].result.ill) state.notices.push('Your own doctor has ordered you to rest, so you see far fewer patients this month. If you collapse again within a year, it will cost you much more. Look at what takes your energy, in Choices.');
    if (state.month % 12 === 0) state.notices.push('New year: rent, bills and the usual local consult fee all rose about 4%. Your own fee did not.');
    if (state.month % 12 === 0) {
      const minimum = CT.rules.team.minimum(state), low = state.staff.filter(p => p.salary < minimum), week = CT.rules.team.legalWeek(state);
      low.forEach(p => { p.salary = minimum; });
      if (low.length) state.notices.push(`The new minimum wage is ${CT.money(minimum)} a month. You now pay it to ${low.map(p => p.name).join(' and ')}.`);
      if (state.staff.length) state.notices.push(`The legal working week for your staff is now ${week.hours} hours. Longer opening hours mean overtime.`);
    }
    for (const s of state.scheduled.filter(x => x.label && x.month <= state.month)) {
      CT.rules.finance.post(state, 'scheduled', s.label, s.cash);
      state.notices.push(`${s.label}: ${CT.money(s.cash)} arrived.`);
    }
    state.scheduled = state.scheduled.filter(x => !x.label || x.month > state.month);
    const id = CT.rules.events.pick(state);
    state.event = id ? CT.rules.events.open(state, id) : null;
    state.cases.risk = Math.max(0, state.cases.risk - CT.data.consult.risk.decay);
    state.consult = state.law.closed ? null : CT.rules.consult.open(state);
    CT.rules.questions.open(state);
    CT.rules.guide.open(state);
    state.phase = id ? 'event' : 'plan';
  },

  close(state) { state.ended = { type: 'closed', month: state.month }; state.phase = 'over'; }
};
