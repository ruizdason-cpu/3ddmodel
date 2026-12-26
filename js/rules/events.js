// Picks a monthly situation and applies the player's choice.
CT.rules.events = {
  // Events belong to Mexico unless they say otherwise.
  here(state, e) { return e.country === 'any' || (e.country || 'MX') === state.config.country; },
  byId(id) { return CT.data.events.find(e => e.id === id); },
  scale(state, n) { return Math.round(n * state.priceIndex * CT.rules.state.difficulty(state).eventCost / 50) * 50; },
  text(state, str) {
    const e = state.event || {};
    if (e.visit) str = str.replace(/\{arrives\}/g, () => CT.rules.law.data(state).agencies[e.visit.agency].arrives);
    if (e.claim) str = str.replace(/\{claim\}/g, CT.money(this.scale(state, e.claim.amount))).replace(/\{about\}/g, () => e.claim.title.toLowerCase());
    return str.replace(/\{(\d+)\}/g, (_, n) => CT.money(this.scale(state, +n))).replace(/\{name\}/g, () => e.name || '').replace(/\{other\}/g, () => e.otherName || '');
  },
  people(state, ev) { return ev.staff ? state.staff.filter(p => ev.staff(p, state)) : []; },
  // The saved record of an event, with the people it is about.
  open(state, id) {
    const ev = this.byId(id), out = { id, done: false }, r = n => Math.floor(CT.rules.random.next(state) * n);
    if (id === 'inspection') out.visit = CT.rules.law.visit(state, CT.rules.law.due(state));
    if (ev.patient) {
      CT.rules.law.complaint(state, 1);
      out.claim = CT.rules.consult.settle(state) || { name: 'A patient', title: 'A visit', harm: 2, record: false, amount: 30000 };
      out.name = out.claim.name;
    }
    if (ev.staff) {
      const list = this.people(state, ev), p = list[r(list.length)];
      out.who = p.id; out.name = p.name;
      if (ev.other) { const rest = state.staff.filter(x => x !== p), o = rest[r(rest.length)]; out.other = o.id; out.otherName = o.name; }
    }
    return out;
  },

  pick(state) {
    if (state.month === 0) return null;
    if (CT.rules.consult.claimDue(state)) return 'queja';
    if (CT.rules.law.due(state)) return 'inspection';
    const due = state.scheduled.find(x => x.event && x.month <= state.month);
    if (due) { state.scheduled.splice(state.scheduled.indexOf(due), 1); return due.event; }
    if (CT.rules.random.next(state) > CT.rules.state.difficulty(state).eventChance) return null;
    const pool = CT.data.events.filter(e => !e.scheduled && this.here(state, e) && (!e.when || e.when(state)) && (!e.staff || this.people(state, e).length) &&
      (state.eventSeen[e.id] === undefined || state.month - state.eventSeen[e.id] > (e.id === 'burnout' ? 2 : 8)));
    const weight = e => typeof e.weight === 'function' ? e.weight(state) : e.weight;
    let roll = CT.rules.random.next(state) * pool.reduce((t, e) => t + weight(e), 0);
    for (const e of pool) { roll -= weight(e); if (roll <= 0) return e.id; }
    return null;
  },

  choose(state, index) {
    const ev = this.byId(state.event.id), choice = this.choices(state)[index];
    if (!choice || state.event.done) return;
    let hit = choice;
    if (choice.outcomes) {
      let roll = CT.rules.random.next(state);
      hit = choice.outcomes[choice.outcomes.length - 1];
      for (const o of choice.outcomes) {
        const p = typeof o.p === 'function' ? o.p(state, state.staff.find(p => p.id === state.event.who)) : o.p;
        if (p === null || roll < p) { hit = o; break; }
        roll -= p;
      }
    }
    state.event.title = this.text(state, ev.title);
    const notes = this.apply(state, { title: state.event.title }, hit.effects || {});
    state.event.done = true;
    state.event.choice = this.text(state, choice.label);
    state.event.result = this.text(state, hit.result);
    state.event.notes = notes;
    state.eventSeen[ev.id] = state.month;
    state.phase = state.ended ? 'over' : 'plan';
  },
  // An inspection offers different answers when nothing is wrong.
  choices(state) { const ev = this.byId(state.event.id), v = state.event.visit; return v && !v.found.length ? ev.clean : ev.choices; },

  apply(state, ev, fx) {
    const f = CT.rules.finance, notes = [];
    if (fx.cash) { const a = f.post(state, 'event', ev.title, this.scale(state, fx.cash)); notes.push(CT.signed(a) + ' cash'); }
    const about = fx.claimCase && state.event && state.event.claim;
    if (fx.claim || about) {
      const total = this.scale(state, about ? about.amount * fx.claimCase : fx.claim), cover = CT.rules.state.country(state).insurance[state.insurance].cover;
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
    const energy = fx.energy < 0 ? Math.min(-1, Math.round(fx.energy * (1 - CT.rules.skills.sum(state, 'calm')))) : fx.energy;
    if (energy) { state.energy = CT.clamp(state.energy + energy, 0, 100); notes.push(`Energy ${energy > 0 ? '+' : '−'}${Math.abs(energy)}`); }
    if (fx.risk) { state.cases.risk = CT.clamp(state.cases.risk + fx.risk, 0, CT.data.consult.risk.end - 1); notes.push(`Legal risk ${fx.risk > 0 ? '+' : '−'}${Math.abs(fx.risk)}`); }
    if (fx.conduct) CT.rules.law.blame(state, fx.conduct, notes);
    if (fx.inspect) notes.push(...CT.rules.law.resolve(state, fx.inspect));
    if (fx.complaint) CT.rules.law.complaint(state, fx.complaint);
    if (fx.set) Object.assign(state.choices, fx.set);
    if (fx.panel) { state.panel = Math.max(0, state.panel * (1 + fx.panel)); notes.push(fx.panel > 0 ? 'More regular patients' : 'Fewer regular patients'); }
    for (const [key, id] of [['staff', state.event?.who], ['other', state.event?.other]]) {
      const x = fx[key], p = x && state.staff.find(y => y.id === id);
      if (!p) continue;
      if (x.pay) { p.salary = Math.round(p.salary * (1 + x.pay) / 50) * 50; notes.push(`${p.name} now earns ${CT.money(p.salary)}`); }
      if (x.skill && p.skill < 10) { p.skill += x.skill; notes.push(`${p.name}: skill +${x.skill}`); }
      if (x.morale) { p.morale = CT.clamp(p.morale + x.morale, 0, 100); notes.push(`${p.name}: morale ${x.morale > 0 ? 'up' : 'down'}`); }
      if (x.burnout) p.burnout = CT.clamp(p.burnout + x.burnout, 0, 100);
      if (x.leave) { CT.rules.team.leave(state, p); notes.push(`${p.name} left the team`); }
    }
    if (fx.addStock) { const a = fx.addStock; CT.rules.stock.add(state, a.item, a.qty, a.cost, a.life); notes.push(`${a.qty} ${CT.data.supplies[a.item].name.toLowerCase()} added to your stock`); }
    if (fx.loseStock) { const v = CT.rules.stock.discard(state, fx.loseStock); notes.push(`${CT.money(v)} of ${CT.data.supplies[fx.loseStock].name.toLowerCase()} lost`); }
    if (fx.addEquipment) { CT.rules.equipment.add(state, fx.addEquipment.type, fx.addEquipment.condition); notes.push(`${CT.data.equipment[fx.addEquipment.type].name} added`); }
    if (fx.flag) state.flags[fx.flag] = state.month;
    for (const m of fx.mods || []) { state.mods.push({ label: m.label, target: m.target, factor: m.factor, months: m.months }); }
    for (const l of [fx.later, fx.later2]) if (l) {
      state.scheduled.push(l.event ? { month: state.month + l.in, event: l.event }
        : { month: state.month + l.in, cash: this.scale(state, l.cash), label: l.label });
    }
    return notes;
  }
};
