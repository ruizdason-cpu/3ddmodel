// The report of a year, at the end of December: this year against the one before.
CT.rules.year = {
  // Costs in groups a person would use. The rest is "Other".
  groups: { 'Salaries and social security': ['staff', 'social', 'overtime', 'sharing', 'severance', 'training'], 'Rent and moving': ['rent', 'moving'], 'Your own pay': ['pay'], 'Departments': ['units'], 'Supplies': ['supplies'],
    'Power, water and phone': ['utilities'], 'Marketing': ['marketing'], 'Equipment and repairs': ['equipment', 'maintenance', 'repair'], 'Growing and works for the town': ['expansion', 'project', 'works'], 'Loans and interest': ['interest', 'late', 'principal', 'extraRepayment'],
    'Tax and accountant': ['tax', 'accountant'], 'Claims, fines and surprises': ['claim', 'fine', 'event', 'local', 'scheduled'], 'Permits, waste and insurance': ['permits', 'waste', 'insurance'] },
  due(r) { return r.month % 12 === 11; },
  // month: the December it ends in.
  report(state, month) {
    const y = Math.floor(month / 12), of = n => state.history.filter(r => r.result && Math.floor(r.month / 12) === n), now = of(y), before = of(y - 1);
    if (!now.length) return null;
    const sum = (list, f) => list.reduce((t, r) => t + (+f(r) || 0), 0), last = now[now.length - 1], first = now[0].opening;
    const pair = (f, end) => ({ now: end ? f(last) : sum(now, f), before: before.length ? end ? f(before[before.length - 1]) : sum(before, f) : null });
    const by = {};
    for (const r of now) for (const l of r.ledger) if (l.amount < 0) { const g = Object.keys(this.groups).find(k => this.groups[k].includes(l.cat)) || 'Other'; by[g] = (by[g] || 0) - l.amount; }
    const sorted = now.slice().sort((a, b) => b.result.clinicResult - a.result.clinicResult);
    const events = now.filter(r => r.event && r.event.done && r.event.title).map(r => ({ month: r.month, title: r.event.title, choice: r.event.choice, weight: r.event.notes.length }));
    const out = {
      year: CT.data.START_YEAR + y, months: now.length, first: !before.length,
      visits: pair(r => r.result.seen), result: pair(r => r.result.clinicResult), pay: pair(r => r.result.pay),
      reputation: { now: last.closing.reputation, before: before.length ? before[before.length - 1].closing.reputation : first.reputation }, energy: { now: last.closing.energy, before: first.energy }, panel: { now: last.closing.panel, before: before.length ? before[before.length - 1].closing.panel : first.panel },
      best: sorted[0], worst: sorted.length > 1 ? sorted[sorted.length - 1] : null, tired: Math.min(...now.map(r => r.closing.energy)),
      costs: Object.entries(by).sort((a, b) => b[1] - a[1]), decisions: events.sort((a, b) => b.weight - a.weight).slice(0, 4).sort((a, b) => a.month - b.month)
    };
    out.question = this.question(out);
    return out;
  },
  question(o) {
    const total = o.costs.reduce((t, c) => t + c[1], 0), top = o.costs[0];
    return o.result.now < 0 ? 'The clinic lost money this year. Which single change would have moved that number the most, and what stopped you from making it?'
      : o.tired < 25 ? 'The clinic had a year that you barely survived. Which part of your week would nobody miss, except you?'
      : o.reputation.now < o.reputation.before - 5 ? 'People think less of the clinic than a year ago. What did they see that you did not?'
      : top && top[0] === 'Salaries and social security' && top[1] > total * 0.5 ? 'More than half of the money went to people. Is each of them doing the work only they can do?'
      : o.visits.before && o.visits.now < o.visits.before ? 'You saw fewer patients than last year. Was that a decision, or did it happen to you?'
      : 'A good year hides its mistakes. Which decision went well by luck, and would you make it again?';
  }
};
