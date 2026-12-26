// The month screen: this month's situation, your choices, your plan.
CT.screens.play = {
  render(s) {
    const u = CT.ui, notices = s.notices.map(n => `<div class="warn note"><p>${u.esc(n)}</p></div>`).join('');
    return `<div class="wrap">${u.warnings(s.warnings)}${notices}${this.event(s)}</div>${s.phase === 'plan' ? this.planner(s) : ''}`;
  },

  event(s) {
    if (!s.event) return s.month === 0 ? `<section class="intro"><h2>Opening month</h2><p>The paint is dry and the sign is up. Set your fee, hours and pay, write down what you expect, then run the month. New clinics start slowly, so plan for that.</p></section>` : '';
    const u = CT.ui, ev = CT.rules.events.byId(s.event.id), t = str => u.terms(CT.rules.events.text(s, str));
    if (s.event.done) return `<section class="event done"><h2>${u.esc(ev.title)}</h2><p>You chose: <b>${u.esc(s.event.choice)}</b></p><p>${u.esc(s.event.result)}</p>${s.event.notes.length ? `<p class="notes">${s.event.notes.map(n => `<span>${u.esc(n)}</span>`).join('')}</p>` : ''}</section>`;
    return `<section class="event"><h2>${u.esc(ev.title)}</h2><p>${t(ev.text)}</p><div class="options">${ev.choices.map((c, i) => `<button type="button" data-act="event" data-i="${i}">${t(c.label)}</button>`).join('')}</div>
      <p class="hint">You have ${CT.money(s.cash)}. Decide this first, then plan the month.</p></section>`;
  },

  planner(s) {
    const u = CT.ui, c = CT.data.countries.MX, ch = s.choices, town = CT.rules.state.town(s), market = CT.rules.demand.marketFee(s);
    const k = s.priceIndex * CT.rules.state.difficulty(s).costs, living = Math.round(town.living * s.priceIndex);
    const last = s.history[s.history.length - 1];
    return `<form id="plan-form" class="wrap two" novalidate><div>
      <section><h2>Your choices for ${CT.monthName(s.month)}</h2>
        ${u.range('fee', 'Fee per consult', ch.fee, 50, Math.max(Math.round(market * 2 / 10) * 10, ch.fee), 10, CT.money(ch.fee), `The usual private fee here is about ${CT.money(market)}.`)}
        <div class="pair">${u.segmented('days', 'Days a week', [4, 5, 6, 7].map(v => ({ value: v, label: v })), ch.days)}
        ${u.range('hours', 'Hours a day', ch.hours, 3, 12, 1, ch.hours, this.hoursHint(s))}</div>
        ${u.range('pay', 'Your own pay', ch.pay, 0, Math.max(60000, ch.pay), 500, CT.money(ch.pay), `Living modestly here costs about ${CT.money(living)}. Paying yourself less wears you down.`)}
        ${u.range('marketing', 'Marketing', ch.marketing, 0, Math.max(10000, ch.marketing), 500, CT.money(ch.marketing), 'Posters, social media and radio spots. The first pesos do the most.')}
        ${u.segmented('insurance', `Liability insurance (<span lang="es">responsabilidad civil</span>)`, Object.entries(c.insurance).map(([id, i]) => ({ value: id, label: `${i.name} ${i.monthly ? CT.money(i.monthly * k) : ''}` })), ch.insurance, c.insurance[ch.insurance].blurb)}
        ${u.segmented('charity', 'Free consults for people who cannot pay', [0, 0.05, 0.1, 0.2].map(v => ({ value: v, label: v ? CT.pct(v) : 'None' })), ch.charity, 'Free care builds trust. It also uses your time and supplies.')}
        ${u.cards('premises', 'Premises', Object.entries(c.premises).map(([id, p]) => ({ value: id, label: p.name, text: `${p.blurb} Rent ${CT.money(town.rent * p.rent * k)}.${id !== s.premises ? ` Moving costs ${CT.money(CT.rules.finance.movingCost(s, id))}.` : ''}` })), ch.premises)}
      </section>
      <section><h2>Your plan</h2><p>Write it before you run the month. The debrief compares it with what happens.</p>
        ${last && last.reflection ? `<blockquote><p>${u.esc(last.reflection)}</p><footer>You, last month</footer></blockquote>` : ''}
        ${u.cards('priority', 'Main priority', Object.entries(CT.rules.debrief.priorities).filter(([id]) => id !== 'debt' || s.loans.length).map(([id, p]) => ({ value: id, label: p.name, text: p.test + '.' })), s.plan.priority)}
        <div class="pair"><div class="field"><label for="visits">Patients you expect to see</label><input id="visits" name="visits" type="number" inputmode="numeric" min="0" step="1" value="${u.esc(s.plan.visits)}"></div>
        <div class="field"><label for="cash">Cash you expect at month end</label><input id="cash" name="cash" type="number" step="1" value="${u.esc(s.plan.cash)}"></div></div>
        <div class="field"><label for="intention">What you are trying to do, and why (optional)</label><textarea id="intention" name="intention" rows="2" maxlength="600">${u.esc(s.plan.intention)}</textarea></div>
        <div class="field"><label for="risk">What could go wrong (optional)</label><textarea id="risk" name="risk" rows="2" maxlength="600">${u.esc(s.plan.risk)}</textarea></div>
        <p id="plan-error" class="error" role="alert"></p>
        <button class="go" type="submit">Run ${CT.MONTHS[s.month % 12]}</button>
      </section></div>
      <aside><section class="panel" id="known">${this.known(s)}</section></aside></form>`;
  },

  hoursHint(s) { const ch = s.choices; return `${ch.days * ch.hours} hours a week: time for up to ${CT.ui.num(CT.rules.demand.capacity(s, ch))} visits this month.`; },

  // What a careful owner could work out before the month starts.
  known(s) {
    const u = CT.ui, f = CT.rules.finance, c = CT.data.countries.MX, ch = s.choices, items = f.knownCosts(s, ch);
    const loans = f.debtService(s), late = s.opening.cash < 0 ? -s.opening.cash * c.lateRate : 0;
    const rows = [...items.map(i => [i.label, i.amount]), ['Your own pay', ch.pay], ['Loan payments', loans], ['Income tax for last month', s.taxDue], ['Late charges', late]].filter(r => Math.round(r[1]));
    const total = rows.reduce((t, r) => t + r[1], 0), fee = CT.rules.demand.charged(s, ch), supplies = c.monthly.suppliesPerVisit * s.priceIndex;
    const each = fee * (1 - ch.charity) - supplies, recent = s.history.slice(-3);
    const row = (a, b, k) => `<div class="${k || ''}"><dt>${a}</dt><dd>${b}</dd></div>`;
    let hint = '';
    if (!s.history.length) {
      const mid = CT.rules.demand.wanted(s, { ...ch, fee: CT.rules.demand.marketFee(s), days: 5, hours: 8, marketing: 0, premises: 'standard' }).total, w = 0.5 - s.skills.business * 0.035;
      hint = `New clinics here that charge the usual fee and do not advertise see about ${u.num(mid * (1 - w) / 5) * 5} to ${u.num(mid * (1 + w) / 5) * 5} patients in their first month.`;
    }
    return `<h2>What you know</h2><dl class="sums">${rows.map(r => row(r[0], CT.money(r[1]))).join('')}${row('Bills this month', CT.money(total), 'total')}</dl>
      <p>${each > 0 ? `Each visit leaves you about ${CT.money(each)} after supplies${fee !== ch.fee ? ' at the promotional fee' : ''}. You need <b>${u.num(Math.ceil(total / each))} visits</b> to cover the month.` : 'At this fee you lose money on every visit.'}</p>
      <dl class="sums">${row('Cash today', CT.money(s.cash))}${row('Regular patients', u.num(s.panel))}${recent.map(r => row('Visits in ' + CT.MONTHS[r.month % 12], u.num(r.result.seen))).join('')}</dl>
      <p>${hint} ${c.seasonNote[s.month % 12]}</p>
      ${s.month === 0 ? `<p class="hint">Income is taxed under ${u.term('RESICO')}: 1% to 2.5% of everything you invoice, paid the month after. Consults are exempt from ${u.term('IVA')}.</p>` : ''}
      <button type="button" class="link" data-act="view" data-view="finances">Borrow or repay in Finances</button>`;
  },

  input(s, el) {
    const k = el.name, ch = s.choices, out = document.getElementById(k + '-out'), hint = document.getElementById(k + '-hint');
    if (k in s.plan) { s.plan[k] = el.value; document.getElementById('plan-error').textContent = ''; return; }
    if (!(k in ch)) return;
    ch[k] = k === 'premises' || k === 'insurance' ? el.value : +el.value;
    if (out) out.textContent = k === 'hours' ? ch.hours : CT.money(ch[k]);
    if (k === 'insurance') hint.textContent = CT.data.countries.MX.insurance[ch.insurance].blurb;
    if (k === 'days' || k === 'hours') document.getElementById('hours-hint').textContent = this.hoursHint(s);
    document.getElementById('known').innerHTML = this.known(s);
  },
  submit(s) {
    const p = s.plan, bad = (id, text) => { document.getElementById('plan-error').textContent = text; (document.getElementById(id) || document.querySelector(`[name=${id}]`)).focus(); };
    if (!p.priority) return bad('priority', 'Choose a main priority first.');
    if (p.visits === '' || !(+p.visits >= 0)) return bad('visits', 'Write how many patients you expect. A guess is fine.');
    if (p.cash === '' || !isFinite(+p.cash)) return bad('cash', 'Write how much cash you expect at the end of the month. A guess is fine.');
    CT.rules.month.run(s);
    CT.app.changed(true);
  }
};
