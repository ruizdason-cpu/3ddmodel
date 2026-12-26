// Permits, inspections, sanctions, and your own standing as a doctor. The papers and agencies are in js/data/law-mx.js.
// state.law: papers { id: { status: filed|ok, ready, until } }, orders [{ id, agency, due }], strikes and next per agency,
//   closed (agency or null), conduct 0 to 100, and the final notices already shown.
CT.rules.law = {
  CONDUCT: { note: 20, warning: 40, final: 70, end: 100, decay: 1 },
  data(state) { return CT.rules.state.country(state).law; },
  items(state) { return this.data(state).items.filter(i => !i.when || i.when(state)); },
  practices(state) { const d = this.data(state); return [d.waste, d.records]; },
  item(state, id) { return this.items(state).find(i => i.id === id) || this.practices(state).find(i => i.id === id); },
  blank(state) {
    const next = {}, strikes = {};
    for (const [k, a] of Object.entries(this.data(state).agencies)) { next[k] = state.month + this.between(state, a.first); strikes[k] = 0; }
    return { papers: {}, orders: [], next, strikes, closed: null, since: 0, conduct: 0, finalConduct: false, finalShut: false, fines: 0, visits: 0, clean: 0 };
  },
  between(state, [a, b]) { const f = CT.rules.politics.factor(state, 'inspect') * CT.rules.towns.fx(state, 'inspect'); a = Math.round(a * f); b = Math.round(b * f); return a + Math.floor(CT.rules.random.next(state) * (b - a + 1)); },

  // ok | filed | expired | missing
  status(state, item, ch) {
    if (item.options) { const o = (ch || state.choices)[item.id]; return Object.keys(item.options).indexOf(o) > 0 ? 'ok' : 'missing'; }
    if (item.kind === 'held') return 'ok';
    const p = state.law.papers[item.id];
    if (!p) return 'missing';
    return p.status === 'filed' ? 'filed' : p.until && state.month > p.until ? 'expired' : 'ok';
  },
  good(state, item) { return ['ok', 'filed'].includes(this.status(state, item)); },
  missing(state, agency) { return [...this.items(state), ...this.practices(state)].filter(i => (!agency || i.agency === agency) && !this.good(state, i) && !this.optional(state, i)); },
  // A paper you only need for something you do not do yet.
  optional(state, item) { return !!item.optional && item.optional(state); },
  // An expired paper, or one that expires within two months, can be renewed.
  renewable(state, item) { const p = state.law.papers[item.id]; return !!item.renew && !!p && p.status === 'ok' && p.until - state.month <= 2; },
  cost(state, item) {
    const renew = state.law.papers[item.id] && item.renew;
    return Math.round((renew ? item.renewCost : item.cost) * state.priceIndex * (item.place && item.agency === 'city' ? CT.rules.growth.tier(state).papers : 1) * CT.rules.politics.factor(state, 'papers') / 10) * 10;
  },
  blockedBy(state, item) { return (item.needs || []).map(n => this.item(state, n)).filter(n => n && !this.good(state, n)); },
  canFile(state, item) { return state.phase === 'plan' && ['paper', 'setup'].includes(item.kind) && (!this.good(state, item) || this.renewable(state, item)) && !this.blockedBy(state, item).length; },
  file(state, id, helped) {
    const item = this.items(state).find(i => i.id === id);
    if (!item || !(helped || this.canFile(state, item))) return false;
    CT.rules.finance.post(state, 'permits', item.name, -this.cost(state, item));
    if (item.energy && !helped && !this.helper(state)) state.energy = Math.max(6, state.energy - item.energy);
    const old = state.law.papers[id], renewing = this.renewable(state, item) && state.month <= old.until;
    if (renewing) old.until += item.renew;
    else state.law.papers[id] = item.months ? { status: 'filed', ready: state.month + item.months, until: 0 } : { status: 'ok', ready: state.month, until: item.renew ? state.month + item.renew - 1 : 0 };
    return true;
  },
  // Everything that can be filed today, in order.
  fileAll(state) { let n = 0; for (const i of this.items(state)) if (!this.optional(state, i) && this.canFile(state, i) && this.file(state, i.id)) n++; return n; },
  fileable(state) {   // counts papers whose requirements would be filed in the same go
    const out = [];
    for (const i of this.items(state)) if (['paper', 'setup'].includes(i.kind) && (!this.good(state, i) || this.renewable(state, i)) && this.blockedBy(state, i).every(n => out.includes(n)) && !this.optional(state, i)) out.push(i);
    return out;
  },
  helper(state) { return CT.rules.team.of(state, 'administrator').length > 0; },

  // Start of a month: papers arrive and expire, and your standing recovers a little.
  open(state) {
    const L = state.law, got = [];
    for (const i of this.items(state)) {
      const p = L.papers[i.id];
      if (!p) continue;
      if (p.status === 'filed' && state.month >= p.ready) { p.status = 'ok'; p.until = i.renew ? state.month + i.renew - 1 : 0; got.push(i.name); }
      if (!i.renew || p.status !== 'ok') continue;
      const left = p.until - state.month;
      if (left <= 1 && this.helper(state)) { this.file(state, i.id, true); state.notices.push(`Your administrator renewed this for you: ${i.name.toLowerCase()}.`); }
      else if (left === 1) state.notices.push(`${i.name}: it expires at the end of ${CT.MONTHS[p.until % 12]}. You can renew it in Permits.`);
      else if (left === -1) state.notices.push(`${i.name}: it has expired. Renew it in Permits.`);
    }
    if (got.length) state.notices.push(`Approved and in your folder: ${got.map(n => n.toLowerCase()).join(', ')}.`);
    L.conduct = Math.max(0, L.conduct - this.CONDUCT.decay);
    // The inspector comes back for each open order. If all is fixed, the file is closed.
    for (const agency of new Set(L.orders.filter(o => o.due < state.month).map(o => o.agency))) {
      if (L.orders.filter(o => o.agency === agency).some(o => { const i = this.item(state, o.id); return i && !this.good(state, i); })) { L.next[agency] = Math.min(L.next[agency], state.month); continue; }
      L.orders = L.orders.filter(o => o.agency !== agency);
      L.next[agency] = state.month + this.between(state, this.data(state).agencies[agency].every);
      CT.rules.skills.earn(state, 5);
      state.notices.push(`${this.data(state).agencies[agency].name} came back, saw that everything was corrected and closed the file. Experience +5.`);
    }
  },
  // A new address needs new papers.
  moved(state) { for (const i of this.items(state)) if (i.place) delete state.law.papers[i.id]; },
  movedList(state) { return this.items(state).filter(i => i.place && state.law.papers[i.id]); },
  // After moving, inspectors give you time to file the new papers.
  orderly(state) { const L = state.law, d = this.data(state); for (const k of Object.keys(d.agencies)) { L.next[k] = Math.max(L.next[k], state.month + (k === 'city' ? 5 : 3)); L.strikes[k] = 0; } L.orders = []; },
  // A complaint or serious harm brings the health inspectors sooner.
  complaint(state, months) { const L = state.law; L.next.health = Math.min(L.next.health, state.month + months); },

  // --- Inspections ---
  due(state) { return state.law.closed ? null : Object.keys(this.data(state).agencies).find(k => state.month >= state.law.next[k] && (k !== 'data' || this.missing(state, k).length)) || null; },
  // What the inspector finds today. Saved with the event.
  visit(state, agency) {
    const L = state.law, list = this.missing(state, agency);
    return { agency, found: list.map(i => i.id), again: L.orders.some(o => o.agency === agency), strikes: L.strikes[agency] };
  },
  fineFor(state, agency, visit) {
    const d = this.data(state), grave = visit.found.map(id => this.item(state, id)).filter(i => i && i.grave).length, times = Math.pow(2, Math.min(2, visit.strikes));
    const units = grave ? d.fine[agency] * (1 + 0.5 * (grave - 1)) : visit.again || visit.strikes ? d.fine[agency] / 3 : 0;
    return Math.round(units * d.uma * times * state.priceIndex * CT.rules.state.difficulty(state).eventCost * CT.rules.growth.tier(state).size / 10) * 10;
  },
  // Would this visit suspend the clinic? Two grave findings, or grave findings after an earlier sanction.
  suspends(state, visit) {
    if (!visit.found.length) return false; const grave = visit.found.map(id => this.item(state, id)).filter(i => i && i.grave).length; return visit.agency !== 'data' && (grave >= 2 || grave > 0 && (visit.strikes > 0 || visit.again)); },
  // how: sign (accept the report), time (you were given more time), bribe (they took it), caught (they did not).
  resolve(state, how) {
    const L = state.law, v = state.event.visit, d = this.data(state), a = d.agencies[v.agency], notes = [], F = CT.rules.finance;
    L.visits++;
    L.next[v.agency] = state.month + this.between(state, a.every);
    if (how === 'bribe') { L.orders = L.orders.filter(o => o.agency !== v.agency); this.blame(state, 15, notes); return notes; }
    if (how === 'caught') this.blame(state, 40, notes);
    if (!v.found.length) {
      L.clean++; L.strikes[v.agency] = Math.max(0, L.strikes[v.agency] - 1); L.orders = L.orders.filter(o => o.agency !== v.agency);
      notes.push('Experience +' + CT.rules.skills.earn(state, 10)); return notes;
    }
    const grave = v.found.some(id => this.item(state, id)?.grave), fine = how === 'time' ? 0 : this.fineFor(state, v.agency, v) * (how === 'caught' ? 2 : 1);
    const due = state.month + (grave ? 1 : 2) + (how === 'time' ? 1 : 0);
    L.orders = L.orders.filter(o => o.agency !== v.agency).concat(v.found.map(id => ({ id, agency: v.agency, due })));
    L.next[v.agency] = Math.max(L.next[v.agency], due + 1);
    if (fine) { F.post(state, 'fine', 'Fine: ' + a.name.toLowerCase(), -fine); L.fines += fine; notes.push('Fine ' + CT.money(fine)); }
    notes.push('Correct it before the end of ' + CT.MONTHS[due % 12]);
    if (how !== 'time' && (grave || v.again)) L.strikes[v.agency]++;
    if (how !== 'time' && this.suspends(state, v)) {
      // The third sanction closes a clinic for good, but only after a final notice.
      if (L.strikes[v.agency] >= 3 && L.finalShut) { state.ended = { type: 'shutdown', month: state.month }; notes.push('Closed for good'); return notes; }
      L.closed = v.agency; L.since = state.month; notes.push('The clinic is suspended');
      if (state.consult && !state.consult.done) state.consult = null;
    }
    L.strikes[v.agency] = Math.min(L.strikes[v.agency], 3);
    return notes;
  },
  // Your standing as a doctor. It cannot end the run before a final notice.
  blame(state, n, notes) {
    const L = state.law, C = this.CONDUCT;
    if (n < 0) { if (L.conduct > 0) notes.push('Risk to your license −' + -n); L.conduct = Math.max(0, L.conduct + n); return; }
    L.conduct = Math.min(L.finalConduct ? C.end : C.end - 1, L.conduct + n);
    notes.push('Risk to your license +' + n);
    if (L.conduct >= C.end) state.ended = { type: 'license', month: state.month };
  },

  // --- Suspension ---
  // What still has to be corrected before the seals come off.
  blocking(state) { const L = state.law; return L.closed ? L.orders.filter(o => o.agency === L.closed).map(o => this.item(state, o.id)).filter(i => i && !this.good(state, i)) : []; },
  // Share of the month you can open: none while suspended, half in the month you correct everything.
  openShare(state) {
    if (!state.law.closed) return 1;
    return Math.max(state.choices.defy ? 0.5 : 0, this.blocking(state).length ? 0 : 0.5);
  },
  // End of a month. Returns news lines.
  close(state) {
    const L = state.law, news = [];
    if (!L.closed) return news;
    if (state.choices.defy) {
      const notes = [];
      if (CT.rules.random.next(state) < 0.55) { this.blame(state, 45, notes); const fine = Math.round(this.data(state).fine[L.closed] * this.data(state).uma * 2 * state.priceIndex / 10) * 10; CT.rules.finance.post(state, 'fine', 'Fine: working behind the seals', -fine); L.fines += fine; news.push(`Inspectors found you seeing patients behind the seals. You were fined ${CT.money(fine)}, and your license is at risk.`); }
      else { this.blame(state, 15, notes); news.push('You saw patients behind the seals and nobody came. People in the street noticed.'); }
      state.choices.defy = false;
    }
    // Ignoring the order for months counts as defying it. The final notice comes first.
    if (this.blocking(state).length) { if (L.finalShut && state.month - L.since >= 3 && !state.ended) state.ended = { type: 'shutdown', month: state.month }; }
    else {
      const a = L.closed; L.closed = null; L.orders = L.orders.filter(o => o.agency !== a); L.next[a] = state.month + 6;
      news.push('You corrected everything, and the seals came off. The clinic is open again.');
    }
    return news;
  },

  // The bill for the waste contract, and the time that complete records take.
  wasteCost(state, ch) { const o = this.data(state).waste.options[ch.waste]; return o.cost * CT.rules.growth.tier(state).papers * state.priceIndex * CT.rules.state.difficulty(state).costs; },
  paperTime(state, ch) { const t = this.data(state).records.options[ch.records].time; return 1 - (t && CT.rules.equipment.has(state, 'computer') ? 0.02 : t); },
  complete(state) { return this.data(state).records.options[state.choices.records].time > 0; }
};
