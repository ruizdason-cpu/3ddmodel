// Loans, cash chart and monthly accounts.
CT.screens.finances = {
  render(s) {
    const u = CT.ui, f = CT.rules.finance, open = s.phase === 'plan';
    const loans = s.loans.map(l => { const d = f.loanDue(l); return `<tr><th scope="row">${u.esc(l.name)}</th><td>${CT.money(l.balance)}</td><td>${CT.pct(l.rate, 1)}</td><td>${CT.money(d.interest + d.principal)}${l.interestOnly > 0 ? `<small> interest only, ${u.num(l.interestOnly)} left</small>` : ''}</td><td>${u.num(l.monthsLeft)}</td></tr>`; }).join('');
    const offer = id => {
      const o = f.offer(s, id), info = CT.rules.state.country(s).loans[id], start = Math.min(o.max, 20000);
      return `<div class="offer"><h4>${id === 'bank' ? 'Bank' : `Quick loan from a ${u.term('financiera')}`}</h4><p>${o.max ? `Up to ${CT.money(o.max)} at ` : ''}${CT.pct(o.rate, 1)} a year over ${o.months} months. ${o.why}</p>
        ${o.max && open ? `<form class="money-form" data-loan="${id}"><label for="amt-${id}">Amount, up to ${CT.money(o.max)}</label><div><input type="number" id="amt-${id}" min="5000" max="${o.max}" step="1000" value="${start}"><button type="submit">Borrow</button></div><p class="hint" id="cost-${id}">${this.cost(o, start)}</p></form>` : ''}</div>`;
    };
    return `<div class="wrap finances"><h2>Finances</h2>${CT.screens.cashChart.html()}${CT.screens.cashChart.trends(s)}
      <div class="two even"><section><h3>What you owe</h3>${loans ? `<div class="scroll"><table><thead><tr><th scope="col">Loan</th><th scope="col">Balance</th><th scope="col">Rate</th><th scope="col">Monthly</th><th scope="col">Months</th></tr></thead><tbody>${loans}</tbody></table></div>` : '<p>You have no loans.</p>'}
        ${open && s.loans.length && s.cash >= 1 ? `<form class="money-form" data-repay="1"><label for="repay-loan">Repay early</label><div><select id="repay-loan">${s.loans.map(l => `<option value="${+l.id}">${u.esc(l.name)}, ${CT.money(l.balance)}</option>`).join('')}</select><input type="number" id="repay-amt" aria-label="Amount to repay" min="1" step="500" value="5000"><button type="submit">Repay</button></div></form>` : ''}
        ${open && !s.flags.restructured && s.loans.some(l => l.lender !== 'family') ? `<p>You can ask your lenders for four months of interest-only payments, once per run. It frees cash now, and later payments rise.</p><button type="button" class="plain" data-act="restructure">Ask for interest-only payments</button>` : ''}
        ${s.flags.restructured ? '<p class="hint">You have already used your interest-only request.</p>' : ''}</section>
      <section><h3>Borrow</h3>${open ? '' : `<p class="warn note">${s.phase === 'over' ? 'This run is over.' : `Finish this month's ${s.phase === 'event' ? 'situation' : 'debrief'} first. Borrowing opens when you plan.`}</p>`}${offer('bank')}${offer('financiera')}</section></div>
      <section id="accounts"><h3>Every month</h3>${s.history.length ? `<div class="scroll"><table><thead><tr>${['Month', 'Visits', 'Income', 'Running costs', 'Interest', 'Your pay', 'Clinic result', 'Cash at end'].map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${s.history.slice().reverse().map(h => `<tr><th scope="row">${CT.shortMonth(h.month)}</th><td>${u.num(h.result.seen)}</td>${[h.result.income, -h.result.operating, -h.result.interest, -h.result.pay, h.result.clinicResult, h.closing.cash].map((n, i) => `<td class="${n < 0 && i > 3 ? 'neg' : ''}">${CT.money(+n)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="hint">Clinic result is income minus running costs, interest and tax. It leaves out your pay, loan repayments and equipment you bought.</p>` : '<p>Your first month will appear here.</p>'}</section></div>`;
  },
  cost(o, amount) {
    if (!(amount >= 5000)) return 'The smallest loan is $5,000.';
    const pay = CT.rules.finance.payment(amount, o.rate, o.months);
    return `${CT.money(pay)} a month. You would pay ${CT.money(pay * o.months - amount)} in interest.`;
  },
  input(s, el) {
    const id = el.id.replace('amt-', '');
    if (el.id.startsWith('amt-')) document.getElementById('cost-' + id).textContent = this.cost(CT.rules.finance.offer(s, id), +el.value);
  },
  submit(s, form) {
    const f = CT.rules.finance;
    if (form.dataset.loan) {
      const amount = +document.getElementById('amt-' + form.dataset.loan).value;
      if (!f.borrow(s, form.dataset.loan, amount)) return CT.ui.say('Choose an amount from $5,000 up to the limit.');
      CT.ui.say(CT.money(amount) + ' is in your account.');
    } else {
      const paid = f.repay(s, +document.getElementById('repay-loan').value, +document.getElementById('repay-amt').value);
      if (!paid) return CT.ui.say('Enter an amount you can afford.');
      CT.ui.say('You repaid ' + CT.money(paid) + '.');
    }
    CT.app.changed();
  }
};
