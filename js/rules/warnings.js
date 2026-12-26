// Early warnings. Levels: note, warning, final. Each one says what the player can do about it.
CT.rules.warnings = {
  check(state) {
    const out = [], h = state.history, last = h[h.length - 1];
    const add = (id, level, title, text) => out.push({ id, level, title, text });
    const left = state.graceMonths - state.negativeMonths;

    if (state.negativeMonths > 0 && left <= 1) {
      add('cash', 'final', 'Your creditors are about to act',
        `Your cash has been below zero for ${state.negativeMonths} month-ends in a row. If it is below zero at the end of this month, the clinic closes. You are ${CT.money(-state.cash)} short.`);
    } else if (state.negativeMonths > 0) {
      add('cash', 'warning', 'You cannot pay all your bills',
        `You are ${CT.money(-state.cash)} short, and unpaid bills grow 4% a month. After ${left} more month-ends below zero, the clinic goes bankrupt. Cut costs, borrow, or ask for interest-only payments.`);
    } else if (h.length) {
      const recent = h.slice(-3), burn = -recent.reduce((t, r) => t + r.result.cashChange - r.result.borrowed, 0) / recent.length;
      const runway = burn > 0 ? state.cash / burn : Infinity;
      if (runway < 2) add('runway', 'warning', 'Your cash is running out', `You have been losing about ${CT.money(burn)} a month. At that pace your money lasts ${runway < 1 ? 'less than one month' : 'less than two months'}.`);
      else if (runway < 4) add('runway', 'note', 'Watch your cash', `You have been losing about ${CT.money(burn)} a month. At that pace you have around ${Math.floor(runway)} months left.`);
    }
    if (last && last.result.income > 0) {
      const share = CT.rules.finance.debtService(state) / last.result.income;
      if (share > 0.4) add('debt', 'warning', 'Debt is eating your income', `Loan payments are ${CT.pct(share)} of what you earned last month. Above 40% there is little left when something goes wrong.`);
    }
    if (state.energy < 20) add('energy', 'warning', 'You are burning out', 'You see fewer patients and make more mistakes, and complaints are more likely. If your energy reaches 5 you will collapse and the clinic will close for two weeks. Cut your hours, or pay yourself enough to live on.');
    else if (state.energy < 40) add('energy', 'note', 'You are tired', 'Below 40 energy you work more slowly and patients notice. Fewer hours or proper pay for yourself would help.');
    if (state.reputation < 22) add('rep', 'note', 'People are talking', 'Your reputation is low, so fewer new patients come.');
    for (const e of state.equipment) {
      const name = CT.data.equipment[e.type].name;
      if (e.broken) add('broken' + e.id, e.type === 'exam' ? 'warning' : 'note', name + ' is out of order', e.type === 'exam' ? 'Without a working set, a doctor sees far fewer patients. Repair or replace it in Equipment.' : 'It earns nothing until you repair or replace it in Equipment.');
      else if (e.condition < 35) add('worn' + e.id, 'note', name + ' is worn out', 'A breakdown is getting likely. Better maintenance slows the wear.');
    }
    for (const p of state.staff) {
      if (p.unhappy) add('unhappy' + p.id, 'warning', p.name + ' is thinking of leaving', 'Morale is very low. Talk, look at the pay and the workload, or accept that they may resign.');
      else if (p.burnout > 60) add('burnout' + p.id, 'note', p.name + ' is burning out', 'Mistakes are more likely. Shorter hours or another pair of hands would help.');
    }
    if (last && last.result.payroll > 0 && last.result.income > 0 && last.result.payroll / last.result.income > 0.5) add('payroll', 'warning', 'Payroll is taking over half your income', `Staff cost ${CT.pct(last.result.payroll / last.result.income)} of what you earned last month. Rent, supplies, loans and your own pay come out of the rest.`);
    const risk = state.cases.risk, R = CT.data.consult.risk;
    if (risk >= R.final) add('legal', 'final', 'A malpractice case is building against you', 'Several patients were harmed, and lawyers are comparing their stories. One more serious mistake could close the clinic for good. Take the time each patient needs, refer when you are not sure, and let the months pass without harm.');
    else if (risk >= R.warning) add('legal', 'warning', 'Your legal risk is high', `It stands at ${Math.round(risk)} of ${R.end}. Avoidable harm to patients raises it, and at ${R.end} a malpractice case ends the run. Careful consults and a complete record bring it down.`);
    else if (risk >= R.note) add('legal', 'note', 'Your legal risk is rising', `It stands at ${Math.round(risk)} of ${R.end}. It falls a little every month without harm.`);
    if (h.length >= 2 && state.insurance === 'none') add('insurance', 'note', 'You have no liability insurance', 'One claim could cost several months of income, and you would pay all of it.');
    return out;
  }
};
