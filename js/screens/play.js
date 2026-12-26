// The month screen: this month's situation, your choices, your plan.
CT.screens.play = {
  render(s) {
    const u = CT.ui, notices = s.notices.map(n => `<div class="warn note"><p>${u.esc(n)}</p></div>`).join('');
    return `<div class="wrap">${u.warnings(s.warnings)}${notices}${s.phase === 'consult' ? '' : CT.screens.local.paper(s) + this.event(s) + CT.screens.guide.render(s)}${s.phase === 'plan' ? CT.screens.permits.card(s) + (s.law.closed ? '' : CT.screens.growth.card(s)) : ''}${s.phase !== 'plan' ? '' : s.law.closed && !s.consult ? '' : !s.consult ? `<p class="quiet">Nobody needs your full attention this month, so there is no consult.${s.quiz.q ? ' There is only a question.' : ''} The next patient comes next month.</p>` : s.consult.done ? CT.screens.consult.card(s.consult) : CT.screens.consult.waiting(s)}${s.phase === 'plan' && !s.consult ? CT.screens.questions.render(s) : ''}</div>${s.phase === 'consult' ? CT.screens.consult.render(s) : s.phase === 'plan' ? this.planner(s) : ''}`;
  },

  earlier(s) { const e = CT.rules.events.earlier(s); return e ? `<p class="earlier">${CT.monthName(e.month)}, ${CT.ui.esc(e.title)}. You chose: ${CT.ui.esc(e.choice)}</p>` : ''; },
  event(s) {
    if (!s.event) return s.month === 0 && !s.guide.on ? `<section class="intro"><h2>Opening month</h2><p>The paint is dry and the sign is up. Set your fee, hours and pay, write down what you expect, then run the month.</p></section>` : '';
    const u = CT.ui, ev = CT.rules.events.byId(s.event.id), t = str => u.terms(CT.rules.events.text(s, str));
    if (s.event.done) return `<section class="event done"><h2>${u.esc(s.event.title || ev.title)}</h2><p>You chose: <b>${u.esc(s.event.choice)}</b></p><p>${u.esc(s.event.result)}</p>${s.event.notes.length ? `<p class="notes">${s.event.notes.map(n => `<span>${u.esc(n)}</span>`).join('')}</p>` : ''}${CT.screens.permits.report(s)}</section>`;
    return `<section class="event"><h2>${t(ev.title)}</h2>${this.earlier(s)}<p>${t(ev.text)}</p>${CT.screens.permits.report(s)}<div class="options">${CT.rules.events.choices(s).map((c, i) => `<button type="button" data-act="event" data-i="${i}">${t(c.label)}</button>`).join('')}</div>
      <p class="hint">You have ${CT.money(s.cash)}. Decide this first. Then plan the month.</p></section>`;
  },

  more: false,   // whether the standing arrangements are unfolded
  standing(s) {
    const c = CT.rules.state.country(s), ch = s.choices;
    return [`${c.insurance[ch.insurance].name} insurance`.replace('None insurance', 'No insurance'), ch.charity ? CT.pct(ch.charity) + ' free care' : 'no free care', CT.rules.growth.premises(s, ch.premises).name.toLowerCase(), ch.maintenance === 'none' ? 'no maintenance' : CT.data.maintenance[ch.maintenance].name.toLowerCase() + ' maintenance'].join(', ') + '.';
  },
  // What the numbers on this screen lead to if this many patients come.
  cashFor(s, visits) {
    const b = this.budget(s);
    return Math.round((s.cash - b.total + visits * b.each) / 100) * 100;
  },
  budget(s) {
    const f = CT.rules.finance, c = CT.rules.state.country(s), ch = s.choices, U = CT.rules.units;
    const orders = CT.rules.stock.orders(s, ch).reduce((t, o) => t + CT.rules.stock.orderCost(s, o.item, o.qty), 0);
    const rows = [...f.knownCosts(s, ch).map(i => [i.label, i.amount]), ['Supply orders', orders], ['Your own pay', ch.pay], ['Loan payments', f.debtService(s)], ['Income tax for last month', s.taxDue], ['Late charges', s.opening.cash < 0 ? -s.opening.cash * c.lateRate : 0]].filter(r => Math.round(r[1]));
    const net = s.units.reduce((t, x) => { const n = U.expected(s, x, ch) * CT.rules.law.openShare(s); return t + n * U.price(s, x) - n * U.each(s, x) - U.fixed(s, x); }, 0);
    const fee = CT.rules.demand.charged(s, ch), extra = CT.rules.equipment.services(s, ch, 100).reduce((t, x) => t + x.count * x.price, 0) / 100;
    return { rows, net, total: rows.reduce((t, r) => t + r[1], 0) - net, fee, each: (fee * CT.rules.consult.keeps(s) + extra) * (1 - ch.charity) };
  },

  planner(s) {
    const u = CT.ui, c = CT.rules.state.country(s), ch = s.choices, town = CT.rules.state.town(s), market = CT.rules.demand.marketFee(s);
    const k = s.priceIndex * CT.rules.state.difficulty(s).costs, living = Math.round(town.living * s.priceIndex);
    const last = s.history[s.history.length - 1];
    const more = this.more, old = last && last.plan.priority && Object.hasOwn(CT.rules.debrief.priorities, last.plan.priority);
    return `<form id="plan-form" class="wrap two" novalidate><div>
      ${CT.screens.goals.render(s)}${CT.screens.local.render(s)}
      <section id="your-choices"><h2>Your choices for ${CT.monthName(s.month)}</h2>
        ${u.range('fee', 'Fee per consult', ch.fee, 50, Math.max(Math.round(market * 2 / 10) * 10, ch.fee), 10, CT.money(ch.fee), `The usual private fee here is about ${CT.money(market)}.`)}
        <div class="pair">${u.segmented('days', 'Days a week', [4, 5, 6, 7].map(v => ({ value: v, label: v })), ch.days)}
        ${u.range('hours', 'Hours a day', ch.hours, 3, 12, 1, ch.hours, this.hoursHint(s))}</div>
        ${u.segmented('booking', 'How patients book', Object.entries(CT.data.booking).map(([k, b]) => ({ value: k, label: b.name })), ch.booking, this.bookHint(s))}
        ${s.tier >= 2 ? u.segmented('week', 'Your own week', Object.entries(CT.data.week).map(([id, w]) => ({ value: id, label: w.name })), ch.week, CT.data.week[ch.week].blurb) : ''}
        ${u.range('pay', 'Your own pay', ch.pay, 0, Math.max(60000, ch.pay), 500, CT.money(ch.pay), `Living modestly here costs about ${CT.money(living)}. Paying yourself less wears you down.`)}
        <div id="energy-now" class="energy-now">${this.energy(s)}</div>
        ${u.range('marketing', 'Marketing', ch.marketing, 0, Math.max(10000, ch.marketing), 500, CT.money(ch.marketing), 'Posters, social media and radio spots. The first pesos do the most.')}
        <details class="fold" id="standing" ${more ? 'open' : ''}><summary><b>Standing arrangements</b><small id="standing-now">${this.standing(s)}</small></summary><div>
        ${u.segmented('insurance', `Liability insurance (<span lang="es">responsabilidad civil</span>)`, Object.entries(c.insurance).map(([id, i]) => ({ value: id, label: `${i.name} ${i.monthly ? CT.money(i.monthly * k) : ''}` })), ch.insurance, c.insurance[ch.insurance].blurb)}
        ${u.segmented('charity', 'Free consults for people who cannot pay', [0, 0.05, 0.1, 0.2].map(v => ({ value: v, label: v ? CT.pct(v) : 'None' })), ch.charity, 'Free care builds trust. It also uses your time and supplies.')}
        ${u.cards('premises', 'Premises', Object.keys(c.premises).map(id => [id, CT.rules.growth.premises(s, id)]).map(([id, p]) => ({ value: id, label: p.name, text: `${p.blurb} Rent ${CT.money(CT.rules.finance.rent(s, id))}.${id !== s.premises ? ` Moving costs ${CT.money(CT.rules.finance.movingCost(s, id))}${CT.rules.law.movedList(s).length ? ', and a new address needs new permits' : ''}.` : ''}` })), ch.premises)}
        ${u.segmented('maintenance', 'Equipment maintenance', Object.entries(CT.data.maintenance).map(([id, x]) => ({ value: id, label: `${x.name} ${x.rate ? CT.money(CT.rules.equipment.maintenanceCost(s, id)) : ''}` })), ch.maintenance, CT.data.maintenance[ch.maintenance].blurb)}</div></details>
      </section>
      <section id="supplies">${this.supplies(s)}</section>
      <section id="your-plan"><h2>Your plan</h2><p>Write it before you run the month. The debrief compares it with what happens.</p>
        ${old && s.month > 1 ? `<button type="button" class="plain quick" data-act="m-same">Same priority, and expect a month like the last one</button>` : ''}
        ${last && last.reflection ? `<blockquote><p>${u.esc(last.reflection)}</p><footer>You, last month</footer></blockquote>` : ''}
        ${u.cards('priority', 'Main priority', Object.entries(CT.rules.debrief.priorities).filter(([id]) => id !== 'debt' || s.loans.length).map(([id, p]) => ({ value: id, label: p.name, text: p.test + '.' })), s.plan.priority)}
        <div class="pair"><div class="field"><label for="visits">Patients you expect to see</label><input id="visits" name="visits" type="number" inputmode="numeric" min="0" step="1" value="${u.esc(s.plan.visits)}"></div>
        <div class="field"><label for="cash">Cash you expect at month end</label><input id="cash" name="cash" type="number" step="1" value="${u.esc(s.plan.cash)}"><button type="button" class="link small" data-act="m-cash">Work it out from my patients</button></div></div>
        <div class="field"><label for="intention">What you are trying to do, and why (optional)</label><textarea id="intention" name="intention" rows="2" maxlength="600">${u.esc(s.plan.intention)}</textarea></div>
        <div class="field"><label for="risk">What could go wrong (optional)</label><textarea id="risk" name="risk" rows="2" maxlength="600">${u.esc(s.plan.risk)}</textarea></div>
        <p id="plan-error" class="error" role="alert"></p>
        <button class="go" type="submit">Run ${CT.MONTHS[s.month % 12]}</button>
      </section></div>
      <aside><section class="panel"><div id="known">${this.known(s)}</div><button class="go" type="submit">Run ${CT.MONTHS[s.month % 12]}</button></section></aside></form>`;
  },

  hoursHint(s) {
    const ch = s.choices, T = CT.rules.team, h = T.hours(s, ch), w = T.legalWeek(s);
    return `${h.open} hours a week: time for up to ${CT.ui.num(CT.rules.demand.capacity(s, ch))} visits this month.` + (s.staff.length && h.overtime ? ` Your staff work ${h.overtime} hours of overtime a week at double pay${h.cover < 1 ? `, and cannot legally cover the last ${h.open - h.worked}` : ''}.` : !s.staff.length ? ` Staff may work ${w.hours} hours a week before overtime.` : '');
  },

  bookHint(s) { const b = CT.rules.identity.booking(s.choices), c = CT.rules.identity.costs(s, s.choices)[0]; return b.blurb + (c ? ` ${CT.money(c.amount)} a month.` : ''); },

  // Your energy at the end of the month, and what takes and gives the most.
  energy(s) {
    const E = CT.rules.energy, f = E.forecast(s), end = Math.round(f.end), low = f.end <= CT.data.energy.collapse.at, say = p => `${CT.ui.esc(p.label.toLowerCase())} <b class="lots">${p.n < 0 ? '−' : '+'}${Math.max(1, Math.round(Math.abs(p.n)))}</b>`;
    const takes = E.main(f.parts.filter(p => p.n < 0), 3), gives = E.main(f.parts.filter(p => p.n > 0), 2);
    return `<p><b>Your energy: ${CT.ui.num(s.energy)} now, about ${end} at the end of the month.</b>${low ? ' <strong class="error">You will collapse.</strong> The clinic would close, and patients would leave. Work less, or pay yourself more.' : end < 40 && end <= s.energy ? ' Below 40 you work more slowly.' : ''}</p>
      ${takes.length ? `<p class="hint">Takes most: ${takes.map(say).join(', ')}.</p>` : ''}${gives.length ? `<p class="hint">Gives back: ${gives.map(say).join(', ')}.</p>` : ''}`;
  },

  supplies(s) {
    const u = CT.ui, K = CT.rules.stock, D = CT.data, ch = s.choices, admin = K.delegated(s), hand = K.byHand(ch), list = K.orders(s, ch), last = s.history[s.history.length - 1], used = k => last && last.used ? u.num(last.used[k] || 0) : null;
    const stock = k => { const soon = K.expiring(s, k, 1); return `In stock: ${u.num(K.onHand(s, k))}${soon ? `, ${u.num(soon)} of them expiring by ${CT.MONTHS[(s.month + 1) % 12]}` : ''}.${used(k) !== null ? ` Used last month: ${used(k)}.` : ''}`; };
    if (!hand) {
      const total = list.reduce((t, o) => t + K.orderCost(s, o.item, o.qty), 0), qty = k => (list.find(o => o.item === k) || { qty: 0 }).qty;
      return `<h2>Supplies</h2><p>${admin ? 'Your administrator fills the shelves every month, looking at how many patients are coming.' : 'Your standing order fills the shelves every month, with a fifth more than you have been using. You do not need to do anything.'}</p>
        <div class="orders">${K.items(s).map(k => `<div class="order auto"><b>${D.supplies[k].name}</b><span>${qty(k) ? `${u.num(qty(k))} for ${CT.money(K.orderCost(s, k, qty(k)))}` : 'Nothing needed'}</span><p class="hint">${stock(k)}</p></div>`).join('')}</div>
        <p><b>This month's order: ${total ? CT.money(total) : 'nothing'}.</b></p><button type="button" class="plain quick" id="m-byhand" data-act="m-byhand">Change this month's order</button>`;
    }
    return `<h2>Supplies</h2><p>You are writing this month's order yourself. Next month the standing order comes back. An order of ${CT.money(D.bulk[1].from)} of one item is ${CT.pct(D.bulk[1].off)} cheaper, and ${CT.money(D.bulk[0].from)} is ${CT.pct(D.bulk[0].off)} cheaper. Supplies spoil if you keep them too long.</p>
      <div class="orders">${K.items(s).map(k => { const n = ch.order[k] || 0;
        return `<div class="order"><label for="order-${k}">${D.supplies[k].name}<small>${D.supplies[k].blurb} ${CT.money(D.supplies[k].cost * s.priceIndex * CT.rules.demand.mod(s, 'supplies'))} each, lasts ${D.supplies[k].life} months.</small></label>
          <div><input type="number" id="order-${k}" name="order-${k}" min="0" max="5000" step="1" inputmode="numeric" value="${n || ''}" placeholder="0"><output id="cost-${k}">${n ? CT.money(K.orderCost(s, k, n)) : ''}</output></div>
          <p class="hint">${stock(k)}</p></div>`; }).join('')}</div>
        <p id="need" class="hint">${this.need(s)}</p><button type="button" class="plain quick" data-act="m-standing">Go back to the standing order</button>`;
  },
  need(s) {
    const n = +s.plan.visits;
    if (!(n > 0)) return 'Write how many patients you expect in your plan below, and this line will show what they would use.';
    const need = CT.rules.stock.need(s, s.choices, n);
    return `${CT.ui.num(n)} patients would use about ` + CT.rules.stock.items(s).map(k => `${CT.ui.num(need[k] || 0)} ${CT.data.supplies[k].name.toLowerCase()}`).join(', ') + '.';
  },

  // What a careful owner could work out before the month starts.
  // Yearly staff costs worth saving for.
  ahead(s) {
    const m = s.month % 12, T = CT.rules.team, list = [];
    if (s.sharingDue && m < CT.data.staff.sharing.payMonth) list.push(`${CT.money(s.sharingDue.amount)} of profit sharing (${CT.ui.term('PTU')}) in June`);
    if (s.staff.length && m >= 8 && m < 11) list.push(`about ${CT.money(s.staff.reduce((t, p) => t + T.aguinaldo(s, p, 12 - m), 0))} of ${CT.ui.term('aguinaldo')} in December`);
    return list.length ? `<p><b>Coming up:</b> ${list.join(', and ')}.</p>` : '';
  },
  known(s) {
    const u = CT.ui, c = CT.rules.state.country(s), ch = s.choices, { rows, net, total, fee, each } = this.budget(s), recent = s.history.slice(-3);
    const row = (a, b, k) => `<div class="${k || ''}"><dt>${a}</dt><dd>${b}</dd></div>`;
    let hint = '';
    if (!s.history.length) {
      const mid = CT.rules.demand.wanted(s, { ...ch, fee: CT.rules.demand.marketFee(s), days: 5, hours: 8, marketing: 0, premises: 'standard' }).total, w = 0.5 - s.skills.business * 0.035;
      hint = `New clinics here that charge the usual fee and do not advertise see about ${u.num(mid * (1 - w) / 5) * 5} to ${u.num(mid * (1 + w) / 5) * 5} patients in their first month.`;
    }
    return `<h2>What you know</h2><dl class="sums">${rows.map(r => row(r[0], CT.money(r[1]))).join('')}${s.units.length ? row('Departments, income less costs', CT.signed(net)) : ''}${row(s.units.length ? 'Still to cover' : 'Bills this month', CT.money(total), 'total')}</dl>
      <p>${each > 0 ? `Each visit brings in about ${CT.money(each)}, counting injections${s.equipment.length > 1 ? ' and tests' : ''}${fee !== ch.fee ? ', at the promotional fee' : ''}. ${total > 0 ? `You need <b>${u.num(Math.ceil(total / each))} visits</b> to cover the month.` : 'Your departments already cover this month\'s bills.'}` : 'At this fee you earn nothing.'}</p>
      <dl class="sums">${row('Cash today', CT.money(s.cash))}${row('Regular patients', u.num(s.panel))}${recent.map(r => row('Visits in ' + CT.MONTHS[r.month % 12], u.num(r.result.seen))).join('')}</dl>
      ${this.ahead(s)}<p>${hint} ${c.seasonNote[s.month % 12]}</p>
      ${s.month === 0 ? `<p class="hint">Income is taxed under ${u.term('RESICO')}: 1% to 2.5% of everything you invoice, paid the month after. Consults are exempt from ${u.term('IVA')}.</p>` : ''}
      <button type="button" class="link" data-act="view" data-view="finances" data-to="Loans">Borrow or repay in Finances</button>`;
  },

  act(s, a) {
    const last = s.history[s.history.length - 1], p = s.plan, again = id => { const y = scrollY; CT.app.changed(); scrollTo(0, y); document.getElementById(id)?.focus({ preventScroll: true }); };
    if (s.phase !== 'plan') return;
    if (a === 'm-same' && last) { p.priority = last.plan.priority === 'debt' && !s.loans.length ? 'grow' : last.plan.priority; p.visits = String(Math.round(last.result.seen)); p.cash = String(this.cashFor(s, last.result.seen)); again('visits'); }
    if (a === 'm-cash') { if (!(+p.visits > 0)) { document.getElementById('plan-error').textContent = 'Write how many patients you expect first.'; return document.getElementById('visits').focus(); } p.cash = String(this.cashFor(s, +p.visits)); again('cash'); }
    if (a === 'm-byhand') { const K = CT.rules.stock, now = K.orders(s, s.choices); s.choices.order = Object.fromEntries(K.items(s).map(k => [k, (now.find(o => o.item === k) || { qty: 0 }).qty])); again('order-basics'); }
    if (a === 'm-standing') { s.choices.order = {}; again('m-byhand'); }
  },
  input(s, el) {
    const k = el.name, ch = s.choices, out = document.getElementById(k + '-out'), hint = document.getElementById(k + '-hint');
    if (k in s.plan) {
      s.plan[k] = el.value; document.getElementById('plan-error').textContent = '';
      if (k === 'visits' && document.getElementById('need')) document.getElementById('need').textContent = this.need(s);
      return;
    }
    if (k.startsWith('order-')) {
      const item = k.slice(6), n = Math.floor(CT.clamp(+el.value || 0, 0, 5000));
      ch.order[item] = n;
      document.getElementById('cost-' + item).textContent = n ? CT.money(CT.rules.stock.orderCost(s, item, n)) : '';
      document.getElementById('known').innerHTML = this.known(s);
      return;
    }
    if (k === 'aim') { CT.rules.goals.choose(s, el.value); return; }
    if (!(k in ch)) return;
    if (k === 'stance' || k === 'answer') { ch[k] = el.value; CT.screens.local.input(s, k); document.getElementById('hours-hint').textContent = this.hoursHint(s); document.getElementById('energy-now').innerHTML = this.energy(s); document.getElementById('known').innerHTML = this.known(s); return; }
    ch[k] = ['premises', 'insurance', 'maintenance', 'week', 'booking'].includes(k) ? el.value : +el.value;
    if (out) out.textContent = k === 'hours' ? ch.hours : CT.money(ch[k]);
    if (k === 'insurance') hint.textContent = CT.rules.state.country(s).insurance[ch.insurance].blurb;
    if (k === 'week') hint.textContent = CT.data.week[ch.week].blurb;
    if (k === 'maintenance') hint.textContent = CT.data.maintenance[ch.maintenance].blurb;
    if (k === 'booking') hint.textContent = this.bookHint(s);
    if (['days', 'hours', 'premises', 'week', 'booking'].includes(k)) document.getElementById('hours-hint').textContent = this.hoursHint(s);
    document.getElementById('energy-now').innerHTML = this.energy(s);
    document.getElementById('standing-now').textContent = this.standing(s);
    document.getElementById('known').innerHTML = this.known(s);
  },
  submit(s) {
    const p = s.plan, bad = (id, text) => { const el = document.getElementById(id) || document.querySelector(`[name=${id}]`); document.getElementById('plan-error').textContent = text; if (id === 'premises') { document.getElementById('standing').open = true; CT.ui.say(text); } CT.screens.parts.reveal(el); el.focus(); };
    const place = CT.rules.growth.place(s, s.choices.premises), doctors = CT.rules.team.of(s, 'doctor').length;
    if (s.staff.length > place.people) return bad('premises', `Your team of ${s.staff.length} does not fit in those premises, which hold ${place.people}.`);
    if (doctors && s.choices.premises !== s.premises && doctors + 1 > place.rooms) return bad('premises', 'Those premises do not have enough consulting rooms for your doctors.');
    if (!p.priority) return bad('priority', 'Choose a main priority first.');
    if (p.visits === '' || !(+p.visits >= 0)) return bad('visits', 'Write how many patients you expect. A guess is fine.');
    if (p.cash === '' || !isFinite(+p.cash)) return bad('cash', 'Write how much cash you expect at the end of the month. A guess is fine.');
    CT.rules.month.run(s);
    CT.app.changed(true);
    CT.screens.motion.pass();
  }
};
