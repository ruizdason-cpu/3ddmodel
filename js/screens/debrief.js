// Plan against reality.
CT.screens.debrief = {
  render(s) {
    const r = s.history[s.history.length - 1], u = CT.ui, over = s.ended;
    return `<div class="wrap debrief">
      <section class="headline"><h2>${CT.monthName(r.month)}: ${this.headline(r)}</h2></section>
      ${over ? `<div class="warn final">${over.type === 'shutdown' ? '<b>The clinic is closed for good</b><p>You did not correct what the inspectors ordered, and the closure is now permanent.</p>' : over.type === 'license' ? '<b>You can no longer practice</b><p>A judge has suspended your license.</p>' : `<b>The clinic is bankrupt</b><p>Your cash was below zero for ${u.num(s.negativeMonths)} month-ends in a row, and your creditors have closed you down.</p>`}</div>` : u.warnings(r.warnings)}
      ${r.result.ill ? '<div class="warn"><b>You collapsed</b><p>Your body stopped before you did. Below, under "What moved your energy", you can see why. What it cost is under "Also this month".</p></div>' : ''}
      ${CT.rules.year.due(r) ? CT.screens.year.render(s, r.month) : ''}${CT.screens.goals.fresh(r)}${CT.screens.skills.earned(r)}${CT.rules.skills.points(s) && !over ? `<button type="button" class="link" data-act="view" data-view="skills">Spend ${CT.rules.skills.points(s) === 1 ? 'your skill point' : `your ${CT.rules.skills.points(s)} skill points`}</button>` : ''}
      ${r.consult ? CT.screens.consult.card(r.consult) : ''}
      ${this.body(r)}
      <section class="think"><h3>Think about it</h3><p class="question">${u.esc(r.review.question)}</p>
        <div class="field"><label for="reflection">What will you do differently? (optional, shown to you next month)</label><textarea id="reflection" name="reflection" rows="3" maxlength="600">${u.esc(r.reflection)}</textarea></div>
        <button type="button" class="go" data-act="next">${over ? 'See the final report' : 'Go to ' + CT.MONTHS[(s.month + 1) % 12]}</button></section></div>`;
  },
  headline(r) {
    const x = r.result, a = `you saw ${CT.ui.num(x.seen)} patients`, c = x.cashChange;
    return `${a} and your cash ${Math.abs(c) < 500 ? 'barely moved' : c > 0 ? 'grew by ' + CT.money(c) : 'fell by ' + CT.money(-c)}.`;
  },
  // Also used by the logbook.
  body(r) {
    const u = CT.ui, v = r.review, grade = { close: ['Close', 'good'], fair: ['A little off', 'mid'], far: ['Far off', 'bad'] };
    const g = k => { const x = grade[k] || grade.far; return `<span class="tag ${x[1]}">${x[0]}</span>`; };
    const p = v.priority && Object.hasOwn(CT.rules.debrief.priorities, v.priority.id) ? CT.rules.debrief.priorities[v.priority.id] : null, x = r.result;
    const compare = (label, plan, actual, k, fmt) => `<tr><th scope="row">${label}</th><td>${fmt(plan)}</td><td>${fmt(actual)}</td><td>${g(k)}</td></tr>`;
    const max = Math.max(20, ...r.drivers.map(d => Math.abs(+d.visits || 0)));
    const change = (label, a, b, fmt) => `<div><dt>${label}</dt><dd>${fmt(b)} <small>from ${fmt(a)}</small></dd></div>`;
    return `<div class="two even">
      <section><h3>Your plan and what happened</h3><table class="compare"><thead><tr><td></td><th scope="col">Plan</th><th scope="col">Actual</th><th scope="col">Forecast</th></tr></thead><tbody>
        ${compare('Patients', v.visits.plan, v.visits.actual, v.visits.grade, n => u.num(n))}${compare('Cash at month end', v.cash.plan, v.cash.actual, v.cash.grade, n => CT.money(+n))}</tbody></table>
        ${p ? `<p>Priority: <b>${p.name}</b> <span class="tag ${v.priority.met ? 'good' : 'bad'}">${v.priority.met ? 'Met' : 'Not met'}</span><br><small>${p.test}.</small></p>` : ''}
        ${r.plan.intention ? `<blockquote><p>${u.esc(r.plan.intention)}</p><footer>What you were trying to do</footer></blockquote>` : ''}${r.plan.risk ? `<blockquote><p>${u.esc(r.plan.risk)}</p><footer>What you thought could go wrong</footer></blockquote>` : ''}
        <dl class="facts">${change('Reputation', r.opening.reputation, r.closing.reputation, n => u.num(n))}${change('Energy', r.opening.energy, r.closing.energy, n => u.num(n))}${change('Regular patients', r.opening.panel, r.closing.panel, n => u.num(n))}${r.result.use === undefined ? '' : `<div><dt>Capacity used</dt><dd>${CT.pct(+r.result.use || 0)}</dd></div>`}</dl>${this.drain(r)}</section>
      <section><h3>What moved patient numbers</h3>${r.drivers.length ? `<ul class="drivers">${r.drivers.map(d => { const n = Math.round(+d.visits) || 0, w = Math.abs(n) / max * 50; return `<li><div class="d-head"><b>${u.esc(d.label)}</b><span>${n > 0 ? '+' : '−'}${Math.abs(n)} visits</span></div><div class="d-bar"><i class="${n > 0 ? 'up' : 'down'}" style="width:${w}%"></i></div><small>${u.esc(d.text)}</small></li>`; }).join('')}</ul>` : '<p>Nothing stood out. This was an ordinary month for a clinic like yours.</p>'}
        <p class="hint">Each bar is an estimate of visits gained or lost against a neutral choice.</p></section>
      ${r.news && r.news.length ? `<section class="full"><h3>Also this month</h3><ul class="news">${r.news.map(n => `<li>${u.esc(n)}</li>`).join('')}</ul></section>` : ''}
      ${x.units && x.units.length ? `<section class="full"><h3>Departments</h3>${this.units(x.units)}</section>` : ''}
      <section class="full"><h3>Where the money went</h3>${this.cash(r)}
        <p>Before your own pay and loan repayments, the clinic itself ${x.clinicResult >= 0 ? 'earned' : 'lost'} <b>${CT.money(Math.abs(x.clinicResult))}</b>. That figure counts this month's tax, which you pay next month, and leaves out equipment you bought.</p></section></div>`;
  },
  drain(r) {
    const list = Array.isArray(r.drain) ? r.drain.filter(p => p && Math.round(+p.n)) : [];
    return list.length ? `<h3 class="gap">What moved your energy</h3><dl class="sums">${list.map(p => `<div><dt>${CT.ui.esc(p.label)}</dt><dd>${p.n < 0 ? '−' : '+'}${Math.abs(Math.round(+p.n))}</dd></div>`).join('')}</dl>` : '';
  },
  units(list) {
    const u = CT.ui, sum = k => list.reduce((t, x) => t + (+x[k] || 0), 0);
    return `<div class="scroll"><table><thead><tr>${['Department', 'Patients', 'Income', 'Costs', 'Result', 'Quality'].map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${list.filter(x => CT.data.units[x.id]).map(x => `<tr><th scope="row">${CT.data.units[x.id].name}</th><td>${u.num(x.patients)}</td><td>${CT.money(+x.income)}</td><td>${CT.money(+x.cost)}</td><td class="${x.income < x.cost ? 'neg' : ''}">${CT.money(x.income - x.cost)}</td><td>${u.num(x.q)}</td></tr>`).join('')}${list.length > 1 ? `<tr><th scope="row">Together</th><td>${u.num(sum('patients'))}</td><td>${CT.money(sum('income'))}</td><td>${CT.money(sum('cost'))}</td><td class="${sum('income') < sum('cost') ? 'neg' : ''}">${CT.money(sum('income') - sum('cost'))}</td><td></td></tr>` : ''}</tbody></table></div>`;
  },
  cash(r) {
    const sums = {}, names = { principal: 'Loan repayments', interest: 'Loan interest' };
    r.ledger.forEach(l => { const k = names[l.cat] || l.label; sums[k] = (sums[k] || 0) + (+l.amount || 0); });
    const row = (a, b, k) => `<div class="${k || ''}"><dt>${a}</dt><dd>${b}</dd></div>`, all = Object.entries(sums).map(([k, v]) => [CT.ui.esc(k), v]);
    return `<dl class="sums ledger">${row('Cash at the start', CT.money(+r.opening.cash), 'total')}${all.filter(e => e[1] > 0).concat(all.filter(e => e[1] < 0).sort((a, b) => a[1] - b[1])).map(e => row(e[0], CT.signed(e[1]))).join('')}${row('Cash at the end', CT.money(+r.closing.cash), 'total ' + (r.closing.cash < 0 ? 'bad' : ''))}</dl>`;
  }
};
