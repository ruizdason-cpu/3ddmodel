// Picks a monthly situation and applies the player's choice.
CT.rules.events = {
  byId(id) { return CT.data.events.find(e => e.id === id); },
  scale(state, n) { return Math.round(n * state.priceIndex * CT.rules.state.difficulty(state).eventCost / 50) * 50; },
  text(state, str) { return str.replace(/\{(\d+)\}/g, (_, n) => CT.money(this.scale(state, +n))); },

  pick(state) {
    if (state.month === 0) return null;
    const due = state.scheduled.find(x => x.event && x.month <= state.month);
    if (due) { state.scheduled.splice(state.scheduled.indexOf(due), 1); return due.event; }
    if (CT.rules.random.next(state) > CT.rules.state.difficulty(state).eventChance) return null;
    const pool = CT.data.events.filter(e => !e.scheduled && (!e.when || e.when(state)) &&
      (state.eventSeen[e.id] === undefined || state.month - state.eventSeen[e.id] > (e.id === 'burnout' ? 2 : 8)));
    const weight = e => typeof e.weight === 'function' ? e.weight(state) : e.weight;
    let roll = CT.rules.random.next(state) * pool.reduce((t, e) => t + weight(e), 0);
    for (const e of pool) { roll -= weight(e); if (roll <= 0) return e.id; }
    return null;
  },

  choose(state, index) {
    const ev = this.byId(state.event.id), choice = ev.choices[index];
    if (!choice || state.event.done) return;
    let hit = choice;
    if (choice.outcomes) {
      let roll = CT.rules.random.next(state);
      hit = choice.outcomes[choice.outcomes.length - 1];
      for (const o of choice.outcomes) {
        const p = typeof o.p === 'function' ? o.p(state) : o.p;
        if (p === null || roll < p) { hit = o; break; }
        roll -= p;
      }
    }
    const notes = this.apply(state, ev, hit.effects || {});
    state.event.done = true;
    state.event.choice = this.text(state, choice.label);
    state.event.result = hit.result;
    state.event.notes = notes;
    state.eventSeen[ev.id] = state.month;
    state.phase = 'plan';
  },

  apply(state, ev, fx) {
    const f = CT.rules.finance, notes = [];
    if (fx.cash) { const a = f.post(state, 'event', ev.title, this.scale(state, fx.cash)); notes.push(CT.signed(a) + ' cash'); }
    if (fx.claim) {
      const total = this.scale(state, fx.claim), cover = CT.data.countries.MX.insurance[state.insurance].cover;
      const own = Math.round(total * (1 - cover));
      f.post(state, 'claim', 'Patient claim', -own);
      state.totals.claims += own;
      notes.push(cover ? `Claim of ${CT.money(total)}: insurance paid ${CT.money(total - own)}, you paid ${CT.money(own)}` : `Claim of ${CT.money(total)}, all paid by you because you had no insurance`);
    }
    if (fx.repayFamily) {
      const loan = state.loans.find(l => l.lender === 'family');
      if (loan) {
        const a = Math.min(loan.balance, this.scale(state, fx.repayFamily));
        f.post(state, 'extraRepayment', 'Family loan: early repayment', -a);
        loan.balance -= a;
        state.loans = state.loans.filter(l => l.balance > 0);
        notes.push(CT.signed(-a) + ' cash, and that much less debt');
      }
    }
    if (fx.rep) { state.reputation = CT.clamp(state.reputation + fx.rep, 0, 100); notes.push(`Reputation ${fx.rep > 0 ? '+' : '−'}${Math.abs(fx.rep)}`); }
    if (fx.energy) { state.energy = CT.clamp(state.energy + fx.energy, 0, 100); notes.push(`Energy ${fx.energy > 0 ? '+' : '−'}${Math.abs(fx.energy)}`); }
    if (fx.panel) { state.panel = Math.max(0, state.panel * (1 + fx.panel)); notes.push(fx.panel > 0 ? 'More regular patients' : 'Fewer regular patients'); }
    if (fx.flag) state.flags[fx.flag] = state.month;
    for (const m of fx.mods || []) { state.mods.push({ label: m.label, target: m.target, factor: m.factor, months: m.months }); }
    for (const l of [fx.later, fx.later2]) if (l) {
      state.scheduled.push(l.event ? { month: state.month + l.in, event: l.event }
        : { month: state.month + l.in, cash: this.scale(state, l.cash), label: l.label });
    }
    return notes;
  }
};
