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
    if (state.energy < 20) add('energy', 'warning', 'You are burning out', 'You see fewer patients and make more mistakes, and complaints are more likely. If your energy reaches 5 you will collapse: the clinic closes for half a month, you pay for your care, and patients leave. Under your pay, in your choices, you can see what takes the most.');
    else if (state.energy < 40) add('energy', 'note', 'You are tired', 'Below 40 energy you work more slowly and patients notice. Under your pay, in your choices, you can see what takes the most.');
    if (state.reputation < 22) add('rep', 'note', 'People are talking', 'Your reputation is low, so fewer new patients come.');
    for (const e of state.equipment) {
      const name = CT.data.equipment[e.type].name;
      if (e.broken) add('broken' + e.id, e.type === 'exam' ? 'warning' : 'note', name + ' is out of order', e.type === 'exam' ? 'Without a working set, a doctor sees far fewer patients. Repair or replace it in Equipment.' : 'It earns nothing until you repair or replace it in Equipment.');
      else if (e.condition < 35) add('worn' + e.id, 'note', name + ' is worn out', 'A breakdown is getting likely. Better maintenance slows the wear.');
    }
    if (h.length) {
      const C = CT.rules.crew, crew = C.now(state), level = C.level(crew.pressure), names = C.roles.filter(r => C.round(crew.roles[r].short)).sort((a, b) => crew.roles[b].short - crew.roles[a].short).map(r => CT.data.staff.roles[r][C.round(crew.roles[r].short) > 1 ? 'plural' : 'name'].toLowerCase());
      if (names.length && level !== 'none' && level !== 'some') add('crew', level === 'severe' ? 'warning' : 'note', state.staff.length ? 'Too few people for this much work' : 'This is getting too big for one person',
        `${state.staff.length ? 'Your team burns out faster and is likelier to leave, and you' : 'You'} see fewer patients and tire sooner. Missing most: ${names.slice(0, 2).join(' and ')}. See who you need in Team.`);
    }
    const unhappy = state.staff.filter(p => p.unhappy);
    if (unhappy.length > 2) add('unhappyall', 'warning', `${unhappy.length} people are thinking of leaving`, `${unhappy.map(p => p.name).join(', ')}. When this many want to go at once, the cause is usually the workload, the pay or you being too tired to lead.`);
    for (const p of state.staff) {
      if (p.unhappy && unhappy.length < 3) add('unhappy' + p.id, 'warning', p.name + ' is thinking of leaving', (p.burnout > 85 ? 'They are exhausted. ' : 'Morale is very low. ') + 'Talk, look at the pay and the workload, or accept that they may resign.');
      else if (p.burnout > 60) add('burnout' + p.id, 'note', p.name + ' is burning out', 'Mistakes are more likely. Shorter hours or another pair of hands would help.');
    }
    if (last && last.result.payroll > 0 && last.result.income > 0 && last.result.payroll / last.result.income > 0.5) add('payroll', 'warning', 'Payroll is taking over half your income', `Staff cost ${CT.pct(last.result.payroll / last.result.income)} of what you earned last month. Rent, supplies, loans and your own pay come out of the rest.`);
    this.law(state, add);
    if (state.project) { const due = CT.rules.growth.installment(state); if (state.cash < due * 1.5) add('project', 'warning', 'The new building needs money soon', `The next payment is ${CT.money(due)}, and you have ${CT.money(state.cash)}. You can borrow in Finances, or stop the project in Growth and lose what you have paid.`); }
    for (const u of state.units) if (u.q < 38) { const h = CT.rules.units.head(state, u.id); add('unit' + u.id, 'warning', `${CT.data.units[u.id].name} is not working well`, `Its quality is ${Math.round(u.q)} of 100, so mistakes are more likely. ${h ? 'A better leader' : 'A leader from your team'} or a bigger budget would help. See Growth.`); }
    const risk = state.cases.risk, R = CT.data.consult.risk;
    if (risk >= R.final) add('legal', 'final', 'A malpractice case is building against you', 'Several patients were harmed, and lawyers are comparing their stories. One more serious mistake could close the clinic for good. Take the time each patient needs, refer when you are not sure, and let the months pass without harm.');
    else if (risk >= R.warning) add('legal', 'warning', 'Your legal risk is high', `It stands at ${Math.round(risk)} of ${R.end}. Avoidable harm to patients raises it, and at ${R.end} a malpractice case ends the run. Careful consults and a complete record bring it down.`);
    else if (risk >= R.note) add('legal', 'note', 'Your legal risk is rising', `It stands at ${Math.round(risk)} of ${R.end}. It falls a little every month without harm.`);
    if (h.length >= 2 && state.insurance === 'none') add('insurance', 'note', 'You have no liability insurance', 'One claim could cost several months of income, and you would pay all of it.');
    return out;
  },

  // Papers, orders, suspensions and your license.
  law(state, add) {
    const W = CT.rules.law, L = state.law, d = W.data(state), C = W.CONDUCT, names = list => list.map(i => i.name.toLowerCase()).join(', ');
    if (L.closed) { const b = W.blocking(state), late = b.length && state.month - L.since >= 2; if (late) L.finalShut = true; add('closed', late ? 'final' : 'warning', 'Your clinic is suspended', b.length ? `You cannot open until you correct this in Permits: ${names(b)}.${late ? ' If you keep ignoring the order this month, the closure becomes permanent.' : ''}` : 'Everything is corrected. You can open for the second half of this month.'); }
    for (const [k, a] of Object.entries(d.agencies)) {
      const open = L.orders.filter(o => o.agency === k), todo = open.map(o => W.item(state, o.id)).filter(i => i && !W.good(state, i));
      if (L.strikes[k] >= 2 && k !== 'data') { L.finalShut = true; add('shut' + k, 'final', 'One more sanction can close the clinic for good', `${a.name} have sanctioned you ${L.strikes[k] === 2 ? 'twice' : 'three times'}. If they find another serious problem, the closure is permanent. ${W.missing(state, k).length ? `Correct this now in Permits: ${names(W.missing(state, k))}.` : 'Your papers are in order today. Keep them that way.'}`); }
      else if (todo.length && k !== L.closed) add('order' + k, 'warning', 'You have an order to comply with', `${a.name} will be back after ${CT.MONTHS[open[0].due % 12]}. Still to correct in Permits: ${names(todo)}.`);
    }
    const grave = W.missing(state).filter(i => i.grave && !L.orders.some(o => o.id === i.id));
    if (state.month >= 1 && grave.length) add('papers', grave.length > 1 && state.month >= 2 ? 'warning' : 'note', 'You are working without papers you need', `Missing: ${names(grave)}. An inspector can come any month, and could fine or suspend you. File them in Permits.`);
    if (L.conduct >= C.final) { L.finalConduct = true; add('license', 'final', 'You could lose your license', 'Too much of what you have signed, paid or hidden is now on record. One more serious act could end your right to practice.'); }
    else if (L.conduct >= C.warning) add('license', 'warning', 'Your license is at risk', `The risk stands at ${Math.round(L.conduct)} of ${C.end}. False documents, bribes and working behind the seals raise it. It falls slowly while you stay out of trouble.`);
    else if (L.conduct >= C.note) add('license', 'note', 'Someone is asking about you', `The risk to your license stands at ${Math.round(L.conduct)} of ${C.end}.`);
  }
};
