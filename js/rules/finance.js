// Money rules: every peso goes through post(), so the ledger always explains the cash.
CT.rules.finance = {
  post(state, cat, label, amount) {
    amount = Math.round(amount);
    if (!amount) return 0;
    state.cash += amount;
    state.ledger.push({ cat, label, amount });
    return amount;
  },

  payment(balance, annualRate, months) {
    if (months <= 0) return balance;
    const r = annualRate / 12;
    return r === 0 ? balance / months : balance * r / (1 - Math.pow(1 + r, -months));
  },
  principalFor(payment, annualRate, months) {
    const r = annualRate / 12;
    return r === 0 ? payment * months : payment * (1 - Math.pow(1 + r, -months)) / r;
  },
  bankRate(country, business) {
    const b = CT.data.countries[country].loans.bank;
    return b.baseRate - b.perBusinessPoint * business;
  },
  makeLoan(state, lender, amount, months, rate) {
    const info = CT.rules.state.country(state).loans[lender];
    state.loans.push({ id: ++state.loanCount, lender, name: info.name, balance: Math.round(amount), rate, monthsLeft: months, interestOnly: 0 });
  },
  loanDue(loan) {
    const interest = Math.round(loan.balance * loan.rate / 12);
    if (loan.interestOnly > 0) return { interest, principal: 0 };
    const pay = Math.round(this.payment(loan.balance, loan.rate, loan.monthsLeft));
    return { interest, principal: loan.monthsLeft <= 1 ? loan.balance : Math.min(loan.balance, Math.max(0, pay - interest)) };
  },
  debtService(state) {
    return state.loans.reduce((t, l) => { const d = this.loanDue(l); return t + d.interest + d.principal; }, 0);
  },
  totalDebt(state) { return state.loans.reduce((t, l) => t + l.balance, 0); },

  payLoans(state) {
    for (const l of state.loans) {
      const d = this.loanDue(l);
      this.post(state, 'interest', l.name + ': interest', -d.interest);
      this.post(state, 'principal', l.name + ': repayment', -d.principal);
      l.balance -= d.principal;
      if (l.interestOnly > 0) l.interestOnly--; else l.monthsLeft--;
    }
    state.loans = state.loans.filter(l => l.balance > 0);
  },

  // What a lender would offer today, and why.
  offer(state, lender) {
    const info = CT.rules.state.country(state).loans[lender];
    if (lender === 'financiera') {
      const open = state.loans.filter(l => l.lender === lender).reduce((t, l) => t + l.balance, 0);
      if (state.negativeMonths >= state.graceMonths - 1) return { max: 0, rate: info.rate, months: info.months, why: 'You are on final notice, and they will not lend.' };
      const max = Math.floor(Math.max(0, info.max - open) / 5000) * 5000;
      return { max, rate: info.rate, months: info.months, why: max ? 'No questions asked. That is the warning sign.' : 'You have reached their limit.' };
    }
    const rate = this.bankRate(state.config.country, state.skills.business);
    const out = { max: 0, rate, months: info.months, why: '' };
    if (state.history.length < 3) { out.why = 'The bank wants to see at least three months of accounts.'; return out; }
    if (state.cash < 0 || state.negativeMonths > 0) { out.why = 'The bank will not lend while you have unpaid bills.'; return out; }
    const last = state.history.slice(-3);
    const avg = last.reduce((t, h) => t + h.result.income - h.result.operating, 0) / 3;
    const spare = avg * 0.45 - this.debtService(state);
    const bankDebt = state.loans.filter(l => l.lender === 'bank').reduce((t, l) => t + l.balance, 0);
    out.max = Math.floor(CT.clamp(this.principalFor(Math.max(0, spare), rate, info.months), 0, Math.max(0, info.max * CT.rules.growth.tier(state).bank - bankDebt)) / 5000) * 5000;
    out.why = out.max ? 'Based on what your clinic earned in the last three months.' : 'Your recent earnings do not cover another loan payment.';
    return out;
  },
  borrow(state, lender, amount) {
    const o = this.offer(state, lender);
    amount = Math.floor(amount);
    if (!(amount >= 5000) || amount > o.max) return false;
    this.makeLoan(state, lender, amount, o.months, o.rate);
    this.post(state, 'borrowed', CT.rules.state.country(state).loans[lender].name + ': received', amount);
    return true;
  },
  repay(state, loanId, amount) {
    const l = state.loans.find(x => x.id === loanId);
    if (!l) return 0;
    amount = Math.floor(Math.min(amount, l.balance, Math.max(0, state.cash)));
    if (!(amount > 0)) return 0;
    this.post(state, 'extraRepayment', l.name + ': extra repayment', -amount);
    l.balance -= amount;
    state.loans = state.loans.filter(x => x.balance > 0);
    return amount;
  },
  // Once per run: interest only on bank and quick loans for four months.
  restructure(state) {
    const loans = state.loans.filter(l => l.lender !== 'family');
    if (state.flags.restructured || !loans.length) return false;
    loans.forEach(l => { l.interestOnly = 4; });
    state.flags.restructured = true;
    return true;
  },

  incomeTax(state, income, profit) {
    const tax = CT.rules.state.country(state).tax;
    if (state.regime === 'general') return Math.max(0, profit) * tax.generalRegimeRate;
    const row = tax.resicoMonthly.find(b => income <= b.upTo) || tax.resicoMonthly[tax.resicoMonthly.length - 1];
    return income * row.rate;
  },

  // Ledger categories that count as running the clinic. Equipment purchases are kept apart.
  RUNNING: ['rent', 'utilities', 'accountant', 'insurance', 'marketing', 'moving', 'supplies', 'staff', 'social', 'overtime', 'sharing', 'maintenance', 'repair', 'severance', 'training', 'permits', 'waste', 'units', 'local', 'works'],

  rent(state, premises) {
    return CT.rules.state.town(state).rent * CT.rules.state.country(state).premises[premises].rent * state.priceIndex * CT.rules.state.difficulty(state).costs * (1 - CT.rules.skills.sum(state, 'rent')) * CT.rules.growth.tier(state).rent * CT.rules.politics.factor(state, 'rent');
  },
  // Bills you can predict before the month starts, given your choices.
  knownCosts(state, ch) {
    const c = CT.rules.state.country(state), k = state.priceIndex * CT.rules.state.difficulty(state).costs;
    const g = CT.rules.growth.tier(state), m = state.month % 12, summer = m >= 4 && m <= 8;
    const items = [
      { cat: 'rent', label: 'Rent', amount: this.rent(state, ch.premises) },
      { cat: 'utilities', label: 'Power, water, phone', amount: (c.monthly.utilities * (0.6 + 0.4 * ch.days * ch.hours / 40) + (summer ? c.monthly.summerPower : 0) + c.monthly.phone) * k * g.bills * (1 - CT.rules.works.sum(state, 'bills')) },
      { cat: 'accountant', label: 'Accountant', amount: c.monthly.accountant * k * Math.sqrt(g.bills) * (CT.rules.equipment.has(state, 'computer') ? 0.8 : 1) * (1 - 0.4 * Math.min(1, CT.rules.team.support(state, ch, 'administrator'))) },
      { cat: 'insurance', label: 'Liability insurance', amount: c.insurance[ch.insurance].monthly * k * Math.pow(g.size, 1.5) },
      { cat: 'marketing', label: 'Marketing', amount: ch.marketing },
      { cat: 'waste', label: 'Biohazard waste pickup', amount: CT.rules.law.wasteCost(state, ch) },
      ...CT.rules.team.costs(state, ch),
      { cat: 'maintenance', label: 'Equipment maintenance', amount: CT.rules.equipment.maintenanceCost(state, ch.maintenance) }
    ];
    const keep = CT.rules.works.keep(state); if (keep) items.push({ cat: 'works', label: 'Upkeep of what you built for the town', amount: keep });
    items.push(...CT.rules.local.costs(state, ch), ...CT.rules.identity.costs(state, ch));
    if (state.project) items.push({ cat: 'project', label: 'New building: monthly payment', amount: CT.rules.growth.installment(state) });
    if (ch.premises !== state.premises) items.push({ cat: 'moving', label: 'Moving premises', amount: this.movingCost(state, ch.premises) });
    return items.map(i => ({ ...i, amount: Math.round(i.amount) })).filter(i => i.amount);
  },
  movingCost(state, premises) {
    const town = CT.rules.state.town(state);
    return Math.round((town.rent * CT.rules.state.country(state).premises[premises].rent * CT.rules.growth.tier(state).rent + 9000 * CT.rules.growth.tier(state).size) * state.priceIndex);
  }
};
