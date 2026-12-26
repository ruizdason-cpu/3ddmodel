// Staff: hiring, pay, what they add, morale, burnout, mistakes and leaving.
CT.rules.team = {
  year(state) { return CT.data.START_YEAR + Math.floor(state.month / 12); },
  legalWeek(state) { const w = CT.data.staff.week, [hours, overtime] = w[Math.min(2030, this.year(state))]; return { hours, overtime }; },
  minimum(state) {
    const d = CT.data.staff, t = CT.rules.state.town(state);
    return Math.ceil(d.minimumDaily[t.border ? 'border' : 'general'] * d.daysPerMonth * state.priceIndex);
  },
  // What the local market pays someone with this role and skill.
  market(state, role, skill) {
    const d = CT.data.staff, t = CT.rules.state.town(state);
    const pay = d.roles[role].pay * (t.border ? d.wage.border : d.wage[t.type]) * (0.82 + skill * 0.036) * state.priceIndex;
    return Math.round(Math.max(pay, this.minimum(state)) / 100) * 100;
  },
  social(state, salary) {
    const s = CT.data.staff.social, k = state.priceIndex;
    return Math.round(s.fixed * k + salary * (salary >= s.highFrom * k ? s.highShare : s.lowShare) + salary * CT.data.staff.payrollTax);
  },
  // Hours a week that staff cover, and the overtime inside them.
  hours(state, ch) {
    const open = ch.days * ch.hours, w = this.legalWeek(state), worked = Math.min(open, w.hours + w.overtime);
    return { open, worked, overtime: Math.max(0, worked - w.hours), cover: open ? worked / open : 1 };
  },
  overtimePay(state, ch, person) {
    const h = this.hours(state, ch), w = this.legalWeek(state);
    return person.salary / (w.hours * 4.33) * h.overtime * 4.33 * CT.data.staff.overtimeRate;
  },
  aguinaldo(state, person, days) {
    const from = Math.max(person.hired, state.month - state.month % 12);
    return person.salary / CT.data.staff.daysPerMonth * CT.data.staff.aguinaldoDays * Math.min(1, (state.month - from + (days === undefined ? 1 : days)) / 12);
  },
  costs(state, ch) {
    const sum = fn => Math.round(state.staff.reduce((t, p) => t + fn(p), 0));
    const items = [{ cat: 'staff', label: 'Staff salaries', amount: sum(p => p.salary) }, { cat: 'social', label: 'IMSS, Infonavit and payroll tax', amount: sum(p => this.social(state, p.salary)) },
      { cat: 'overtime', label: 'Staff overtime', amount: sum(p => this.overtimePay(state, ch, p)) }];
    if (state.month % 12 === 11) items.push({ cat: 'staff', label: 'Aguinaldo (December bonus)', amount: sum(p => this.aguinaldo(state, p)) });
    return items;
  },
  onTrial(state, p) { return state.month - p.hired <= CT.data.staff.roles[p.role].trialMonths; },
  severance(state, p) {
    const d = CT.data.staff, final = this.aguinaldo(state, p, 0);
    if (this.onTrial(state, p)) return Math.round(final);
    return Math.round(p.salary * d.severanceMonths + p.salary / d.daysPerMonth * d.severanceDaysPerYear * (state.month - p.hired) / 12 + final);
  },

  // Usable strength of one person: about 0.5 to 1.2.
  strength(state, p) {
    return (0.5 + p.skill * 0.07) * (0.6 + 0.4 * p.morale / 100) * (p.burnout > 70 ? 0.85 : 1) * (state.month === p.hired ? 0.75 : 1);
  },
  of(state, role) { return state.staff.filter(p => p.role === role); },
  // Support per doctor. A second receptionist adds little until there is a second doctor.
  support(state, ch, role) {
    const list = this.of(state, role), doctors = role === 'administrator' ? 1 : this.doctorsWorking(state, ch).length + 1;
    const total = list.reduce((t, p) => t + this.strength(state, p), 0) * this.hours(state, ch).cover / doctors;
    return total <= 1 ? total : Math.min(1.35, 1 + (total - 1) * 0.35);
  },
  // Hired doctors who have a room and a working exam set. You use the first of each.
  doctorsWorking(state, ch) {
    const rooms = CT.data.staff.places[ch.premises].rooms, sets = state.equipment.filter(e => e.type === 'exam' && !e.broken).length;
    return this.of(state, 'doctor').slice(0, Math.max(0, Math.min(rooms, sets) - 1));
  },

  // --- Hiring ---
  refresh(state) {
    const r = () => CT.rules.random.next(state), d = CT.data.staff, pick = a => a[Math.floor(r() * a.length)], urban = CT.rules.state.town(state).type === 'urban';
    state.candidates = [];
    for (const role of ['receptionist', 'receptionist', 'nurse', 'nurse', 'administrator', 'doctor']) {
      if (r() > d.roles[role].chance * (urban ? 1 : 0.85)) continue;
      const skill = 2 + Math.round((r() + r()) * 3.5), reliability = 2 + Math.round((r() + r()) * 4);
      let name; do name = pick(d.first) + ' ' + pick(d.last); while (state.candidates.concat(state.staff).some(p => p.name === name));
      const ask = Math.max(this.minimum(state), Math.round(this.market(state, role, skill) * (0.94 + r() * 0.16) / 100) * 100);
      state.candidates.push({ id: ++state.personCount, name, role, skill, reliability, known: false, ask, impression: pick(d.impressions) });
    }
  },
  reference(p) { return CT.data.staff.references.find(x => p.reliability >= x[0])[1]; },
  check(state, id) {
    const p = state.candidates.find(c => c.id === id);
    if (!p || p.known) return false;
    p.known = true; state.energy = Math.max(6, state.energy - 1);
    return true;
  },
  room(state, role, premises) {
    const place = CT.data.staff.places[premises || state.choices.premises];
    if (state.staff.length >= place.people) return `Your premises have space for ${place.people} employees.`;
    if (role === 'doctor' && this.of(state, 'doctor').length + 1 >= place.rooms) return `Your premises have ${place.rooms === 1 ? 'only one consulting room, and you use it' : `${place.rooms} consulting rooms, and all are taken`}.`;
    return '';
  },
  offerFor(state, c, offer) { return Math.max(this.minimum(state), Math.round(c.ask * (1 + offer) / 100) * 100); },
  // offer: -0.1, 0 or 0.1 against what they ask. Returns { ok, text }.
  hire(state, id, offer) {
    const c = state.candidates.find(x => x.id === id);
    if (!c || c.refused) return { ok: false, text: 'That candidate is no longer available.' };
    const full = this.room(state, c.role);
    if (full) return { ok: false, text: full };
    const salary = this.offerFor(state, c, offer);
    if (salary < c.ask && CT.rules.random.next(state) > 0.55) { c.refused = true; return { ok: false, text: `${c.name} turned down your offer and took another job.` }; }
    state.candidates.splice(state.candidates.indexOf(c), 1);
    state.staff.push({ id: c.id, name: c.name, role: c.role, skill: c.skill, reliability: c.reliability, known: c.known, salary, hired: state.month,
      morale: CT.clamp(68 + (salary / c.ask - 1) * 110, 0, 100), burnout: 5, talked: -1, trained: -9, unhappy: 0 });
    return { ok: true, text: `${c.name} starts now at ${CT.money(salary)} a month.` };
  },

  // --- Managing ---
  talk(state, id) {
    const p = state.staff.find(x => x.id === id);
    if (!p || p.talked === state.month) return false;
    p.talked = state.month; p.known = true;
    p.morale = Math.min(100, p.morale + 3 + state.skills.people * 0.6); p.burnout = Math.max(0, p.burnout - 3);
    state.energy = Math.max(6, state.energy - 2);
    return true;
  },
  raise(state, id, salary) {
    const p = state.staff.find(x => x.id === id);
    salary = Math.round(salary);
    if (!p || !(salary > p.salary) || salary > p.salary * 2) return false;
    p.morale = Math.min(100, p.morale + Math.min(18, (salary / p.salary - 1) * 130));
    p.salary = salary;
    return true;
  },
  canTrain(state, p) { return p.skill < 10 && state.month - p.trained >= CT.data.staff.trainingEvery; },
  train(state, id) {
    const p = state.staff.find(x => x.id === id), cost = CT.data.staff.trainingCost * state.priceIndex;
    if (!p || !this.canTrain(state, p) || state.cash < cost) return false;
    CT.rules.finance.post(state, 'training', 'Training for ' + p.name, -cost);
    p.trained = state.month; p.skill++; p.morale = Math.min(100, p.morale + 4);
    return true;
  },
  dismiss(state, id) {
    const p = state.staff.find(x => x.id === id);
    if (!p) return false;
    CT.rules.finance.post(state, 'severance', 'Severance for ' + p.name, -this.severance(state, p));
    const trial = this.onTrial(state, p);
    state.staff.splice(state.staff.indexOf(p), 1);
    if (!trial) state.staff.forEach(o => { o.morale = Math.max(0, o.morale - 6); });
    state.totals.dismissed++;
    return true;
  },
  leave(state, p, label) {
    CT.rules.finance.post(state, 'severance', label || 'Final pay for ' + p.name, -this.aguinaldo(state, p, 0));
    state.staff = state.staff.filter(x => x !== p);
    state.totals.quit++;
  },

  // End of month: mistakes, morale, burnout and people leaving. Returns news lines.
  close(state, ch, use) {
    const news = [], r = () => CT.rules.random.next(state), h = this.hours(state, ch);
    for (const p of state.staff.slice()) {
      const risk = 0.012 + p.burnout * 0.0012 + Math.max(0, 6 - p.reliability) * 0.01 + Math.max(0, 5 - p.skill) * 0.008;
      if (r() < risk) {
        const list = CT.data.staff.mistakes[p.role], m = list[Math.floor(r() * list.length)];
        const notes = CT.rules.events.apply(state, { title: 'Mistake by ' + p.name }, m.effects);
        news.push(m.text.replace('{name}', p.name) + ' ' + notes.join('. ') + '.');
      }
      p.burnout = CT.clamp(p.burnout + Math.max(-10, (Math.min(use, 1.4) - 0.82) * 38) + h.overtime * 1.1 - 2, 0, 100);
      const fair = p.salary / this.market(state, p.role, p.skill) - 1;
      const goal = 63 + CT.clamp(fair, -0.4, 0.3) * 130 - Math.max(0, use - 0.9) * 40 - h.overtime * 1.2 - (p.burnout > 60 ? 12 : 0) - (state.energy < 30 ? 7 : 0) + (state.reputation - 50) * 0.12;
      p.morale = CT.clamp(p.morale + (goal - p.morale) * 0.28 + (r() - 0.5) * 6, 0, 100);
      const was = p.unhappy;
      p.unhappy = p.morale < 40 ? was + 1 : 0;
      if (was && p.unhappy && r() < 0.22 + (40 - p.morale) / 55 + (6 - p.reliability) * 0.02) {
        this.leave(state, p);
        news.push(`${p.name} resigned. ${fair < -0.07 ? 'Another employer pays better.' : p.burnout > 60 ? 'The workload was too much.' : 'They no longer felt valued.'}`);
      }
    }
    return news;
  }
};
