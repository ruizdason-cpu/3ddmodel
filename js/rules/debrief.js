// Compares the plan with the month, and writes the report at the end of a run.
CT.rules.debrief = {
  priorities: {
    grow:  { name: 'Grow the clinic', test: 'Regular patients up by at least 5%', ok: r => r.closing.panel >= r.opening.panel * 1.05 && r.closing.panel > 0 },
    cash:  { name: 'Protect my cash', test: 'End with at least as much cash, without new loans', ok: r => r.result.cashChange - r.result.borrowed >= 0 },
    debt:  { name: 'Pay down debt', test: 'Total debt down by at least 4%', ok: r => r.opening.debt > 0 && r.closing.debt <= r.opening.debt * 0.96 },
    trust: { name: 'Build reputation', test: 'Reputation up by at least 2 points', ok: r => r.closing.reputation - r.opening.reputation >= 2 },
    rest:  { name: 'Look after myself', test: 'Energy up, or already at 80 or more', ok: r => r.closing.energy > r.opening.energy || r.closing.energy >= 80 }
  },

  grade(plan, actual, scale) {
    const off = Math.abs(actual - plan) / Math.max(1, scale);
    return off <= 0.1 ? 'close' : off <= 0.25 ? 'fair' : 'far';
  },

  review(r) {
    const visits = +r.plan.visits, cash = +r.plan.cash, x = r.result;
    const flow = x.income + x.operating + x.pay;   // size of the month's money, to judge the cash forecast fairly
    const p = this.priorities[r.plan.priority];
    return {
      visits: { plan: visits, actual: x.seen, grade: this.grade(visits, x.seen, x.seen) },
      cash: { plan: cash, actual: r.closing.cash, grade: this.grade(cash, r.closing.cash, flow) },
      priority: p ? { id: r.plan.priority, met: !!p.ok(r) } : null,
      question: this.question(r)
    };
  },

  // One management question, picked from what stood out most.
  question(r) {
    const x = r.result, luck = r.drivers.find(d => d.id === 'luck'), turned = r.drivers.find(d => d.id === 'turned');
    if (r.consult && r.consult.review && r.consult.review.harm >= 2) return 'A patient came to harm this month. Which question, or which decision, would have changed it?';
    if (x.open < 1) return 'The clinic was suspended. When did you first know about the problem, and what did waiting cost?';
    if (r.ledger.some(l => l.cat === 'fine')) return 'You paid a fine this month. What would it have cost to be ready?';
    if (r.closing.cash < 0) return 'If you could only pay some of your bills this month, which would you pay first, and who would you talk to?';
    if (x.team && x.use < 0.5) return 'Your team was busy less than half the time. Are you paying for today\'s patients or for the ones you hope to have?';
    if (r.news && r.news.some(n => n.includes('resigned'))) return 'Someone left. What were the signs, and when did you first see them?';
    if (x.sharing) return 'You shared last year\'s profit with your team. Had you put the money aside, or did it come as a surprise?';
    if (x.expired > 800) return 'You threw supplies away. Was the discount worth it, or was the forecast wrong?';
    if (x.missed > 1500) return 'You ran out of something patients wanted. How would you set a minimum stock level?';
    if (x.clinicResult > 0 && x.cashChange < 0) return 'The clinic made a profit and your cash still fell. Where did the difference go?';
    if (turned && turned.visits <= -8) return 'You turned people away. Would you raise your fee, open longer, or accept it? What does each one cost?';
    if (r.closing.energy < 40) return 'You are part of the clinic\'s equipment. What would you tell a colleague working your hours?';
    if (x.seen < x.capacity * 0.4) return 'Most of your open hours were empty. Is that a price problem, a visibility problem, or just an early month?';
    if (luck && Math.abs(luck.visits) > x.seen * 0.09) return 'Luck moved this month a lot. Would you make the same choices again?';
    if (x.free > 0) return 'You gave some care away. Who should decide how much a small clinic can afford to give?';
    if (r.plan.visits !== '' && this.grade(+r.plan.visits, x.seen, x.seen) === 'far') return 'Your forecast was far off. What did you assume that turned out to be wrong?';
    return 'Which single choice this month mattered most, and how do you know?';
  },

  // The end-of-run report: what cost the most, and what happened after each warning.
  report(state) {
    const h = state.history, sum = fn => h.reduce((t, r) => t + fn(r), 0), causes = [];
    const add = (amount, title, text) => { if (amount >= 2000) causes.push({ amount: Math.round(amount), title, text }); };
    const over = sum(r => Math.max(0, r.result.pay - r.result.living)), overMonths = h.filter(r => r.result.pay > r.result.living).length;
    add(over, 'You paid yourself more than you needed', `In ${overMonths} of ${h.length} months your own pay was above a modest living cost.`);
    add(sum(r => r.result.interest), 'Interest and late charges', 'Money paid to lenders that bought you time, and nothing else.');
    add(sum(r => Math.max(0, rent(r) - r.result.standardRent)), 'Expensive premises', 'Rent above the price of an ordinary local.');
    function rent(r) { return cost(r, 'rent'); }
    const visitCost = (id, r) => { const d = r.drivers.find(x => x.id === id); return d && d.visits < 0 ? -d.visits * r.result.fee : 0; };
    add(sum(r => {
      if (r.result.fee <= r.result.marketFee) return 0;
      const lost = visitCost('price', r) / r.result.fee, extra = r.result.paid * (r.result.fee - r.result.marketFee);
      return Math.max(0, lost * r.result.marketFee - extra);
    }), 'Your fee was too high', 'Income lost to patients who stayed away, after counting the extra you earned per visit.');
    add(sum(r => r.result.fee < r.result.marketFee ? Math.max(0, r.result.paid * (r.result.marketFee - r.result.fee) - Math.max(0, (r.drivers.find(x => x.id === 'price') || { visits: 0 }).visits) * r.result.fee) : 0),
      'Your fee was too low', 'What the usual local fee would have earned, after counting the extra patients a low fee brought.');
    add(sum(r => visitCost('hours', r)), 'Short opening hours', 'Patients who could not find you open.');
    add(sum(r => visitCost('turned', r)), 'Patients turned away', 'Demand you could not serve.');
    add(sum(r => r.result.free * r.result.fee), 'Free care', 'Consults you chose to give away. It built reputation, and it was still a cost.');
    add(-sum(r => Math.min(0, r.result.events + cost(r, 'fine'))), 'Surprises and claims', state.totals.claims ? `Including ${CT.money(state.totals.claims)} in patient claims that insurance did not cover.` : 'Repairs, fines and other bills from monthly events.');
    add(sum(r => cost(r, 'fine')), 'Fines', 'Paid to inspectors, for things you could have filed or fixed for less.');
    const shut = h.filter(r => r.result.open < 1);
    add(shut.reduce((t, r) => t + (1 - r.result.open) * r.result.standardRent * 4, 0), 'Months suspended', `A rough estimate of the income lost in the ${shut.length === 1 ? 'month' : shut.length + ' months'} when the clinic was suspended.`);
    const idle = h.filter(r => r.result.team && r.result.use < 0.5);
    add(idle.reduce((t, r) => t + r.result.payroll, 0), 'A team bigger than your demand', `Payroll in the ${idle.length} months when less than half of your capacity was used.`);
    const thin = h.filter(r => r.result.crew > 0.2);
    add(thin.reduce((t, r) => t + r.result.crew * r.result.income * 0.5, 0), 'A team too small for the clinic', `A rough estimate for the ${thin.length === 1 ? 'month' : thin.length + ' months'} when too few people did too much work.${state.totals.quit ? ` ${state.totals.quit === 1 ? 'One person' : state.totals.quit + ' people'} resigned.` : ''}`);
    add(sum(r => cost(r, 'severance')), 'Dismissals and final pay', 'Severance and final payments when people left.');
    add(sum(r => cost(r, 'repair')), 'Repairs', 'Breakdowns are likelier when equipment is worn and has no maintenance.');
    add(sum(r => (r.result.missed || 0) + (r.result.emergency || 0)), 'Running out of supplies', 'Income lost, and the extra you paid for emergency supplies.');
    add(state.totals.waste, 'Supplies thrown away', 'Stock that expired or was lost when it got warm.');
    function cost(r, cat) { return -r.ledger.filter(l => l.cat === cat).reduce((t, l) => t + l.amount, 0); }
    causes.sort((a, b) => b.amount - a.amount);

    // Your own patients: how the consults went, and who came to harm.
    const visits = h.filter(r => r.consult && r.consult.done).map(r => ({ month: r.month, p: r.consult }));
    if (state.consult && state.consult.done && !visits.some(v => v.month === state.month)) visits.push({ month: state.month, p: state.consult });
    const scored = visits.filter(v => v.p.how === 'seen');
    const harmed = visits.filter(v => v.p.review.harm >= 2).map(v => ({ month: v.month, name: v.p.name, title: CT.rules.consult.text(v.p, CT.rules.consult.byId(v.p.id).title), level: v.p.review.harm, text: v.p.review.reasons[0] ? v.p.review.reasons[0].text : '' }));

    const warned = [];
    h.forEach((r, i) => {
      const serious = r.warnings.filter(w => w.level !== 'note');
      if (!serious.length) return;
      const n = h[i + 1];
      warned.push({ month: r.month, titles: serious.map(w => w.title), level: serious.some(w => w.level === 'final') ? 'final' : 'warning', reply: n ? this.changes(state, r, n) : null });
    });
    const f = h.filter(r => r.review && r.plan.visits !== '');
    const L = state.law;
    return {
      law: { fines: L.fines, visits: L.visits, clean: L.clean, closed: shut.length, conduct: L.conduct, missing: state.phase === 'over' ? CT.rules.law.missing(state).map(i => i.name) : [] },
      visits: scored.length, score: scored.length ? scored.reduce((t, v) => t + v.p.review.score, 0) / scored.length : null, right: scored.filter(v => v.p.dx === CT.rules.consult.byId(v.p.id).dx).length, harmed: harmed.slice(-6),
      tier: state.tier, taught: state.taught, units: state.units.length, milestones: state.milestones, served: sum(r => r.result.seen + (r.result.units || []).reduce((t, u) => t + u.patients, 0)),
      months: h.length, seen: sum(r => r.result.seen), income: sum(r => r.result.income), pay: sum(r => r.result.pay),
      result: sum(r => r.result.clinicResult), causes: causes.slice(0, 4), warned: warned.slice(-6),
      met: h.filter(r => r.review && r.review.priority && r.review.priority.met).length,
      forecast: f.length ? f.reduce((t, r) => t + Math.abs(+r.plan.visits - r.result.seen) / Math.max(1, r.result.seen), 0) / f.length : null
    };
  },

  // What the player changed between two months, in words.
  changes(state, a, b) {
    const x = a.choices, y = b.choices, c = CT.rules.state.country(state), out = [];
    const dir = (p, q) => q > p ? 'raised' : 'cut';
    if (x.fee !== y.fee) out.push(`${dir(x.fee, y.fee)} your fee to ${CT.money(y.fee)}`);
    if (x.pay !== y.pay) out.push(`${dir(x.pay, y.pay)} your pay to ${CT.money(y.pay)}`);
    if (x.marketing !== y.marketing) out.push(`${dir(x.marketing, y.marketing)} marketing to ${CT.money(y.marketing)}`);
    if (x.days * x.hours !== y.days * y.hours) out.push(`${dir(x.days * x.hours, y.days * y.hours)} your hours to ${y.days * y.hours} a week`);
    if (x.premises !== y.premises) out.push(`moved to "${CT.rules.growth.premises(state, y.premises).name.toLowerCase()}"`);
    if (x.insurance !== y.insurance) out.push(`changed insurance to ${c.insurance[y.insurance].name.toLowerCase()}`);
    if (x.charity !== y.charity) out.push(`${dir(x.charity, y.charity)} free care to ${CT.pct(y.charity)}`);
    if (x.maintenance && x.maintenance !== y.maintenance) out.push(`changed maintenance to ${CT.data.maintenance[y.maintenance].name.toLowerCase()}`);
    if (x.sickPay && x.sickPay !== y.sickPay) out.push(`changed sick pay to ${CT.data.staff.sickPay[y.sickPay].name.toLowerCase()}`);
    for (const i of CT.rules.law.practices(state)) if (x[i.id] && x[i.id] !== y[i.id]) out.push(`changed ${i.name.toLowerCase()} to ${i.options[y[i.id]].name.toLowerCase()}`);
    const papers = -b.ledger.filter(l => l.cat === 'permits').reduce((t, l) => t + l.amount, 0);
    if (papers) out.push(`spent ${CT.money(papers)} on permits`);
    if (y.stance && y.stance !== 'usual' && x.stance !== y.stance) out.push('changed how you answered the situation in town');
    if (y.booking && y.booking !== x.booking) out.push(`changed how patients book, to ${CT.rules.identity.booking(x).name.toLowerCase()}`);
    if (y.answer && x.answer !== y.answer) out.push(y.answer === 'ignore' ? 'stopped answering your competitor' : 'answered your competitor');
    if (x.week && x.week !== y.week) out.push(`changed your week to ${CT.data.week[y.week].name.toLowerCase()}`);
    const un = a.result.units ? a.result.units.length : 0, um = b.result.units ? b.result.units.length : 0;
    if (um > un) out.push(`opened ${um - un === 1 ? 'a department' : um - un + ' departments'}`); else if (um < un) out.push('closed a department');
    const p = a.result.team || 0, q = b.result.team || 0;
    if (p !== q) out.push(q > p ? `grew your team to ${q}` : `cut your team to ${q}`);
    if (b.result.borrowed) out.push(`borrowed ${CT.money(b.result.borrowed)}`);
    return out;
  }
};
