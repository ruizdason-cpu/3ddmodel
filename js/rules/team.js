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
    return Math.round((s.fixed * k + salary * (salary >= s.highFrom * k ? s.highShare : s.lowShare) + salary * CT.data.staff.payrollTax) * CT.rules.politics.factor(state, 'social'));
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
    const items = [{ cat: 'staff', label: 'Staff salaries', amount: sum(p => p.salary - this.sickCut(state, ch, p)) }, { cat: 'social', label: 'IMSS, Infonavit and payroll tax', amount: sum(p => this.social(state, p.salary)) },
      { cat: 'overtime', label: 'Staff overtime', amount: sum(p => p.gone ? 0 : this.overtimePay(state, ch, p)) }];
    if (state.month % 12 === 11) items.push({ cat: 'staff', label: 'Aguinaldo (December bonus)', amount: sum(p => this.aguinaldo(state, p)) });
    items.push({ cat: 'staff', label: 'Vacation premium', amount: sum(p => this.vacationPremium(state, ch, p)) });
    if (state.sharingDue && state.month % 12 === CT.data.staff.sharing.payMonth) items.push({ cat: 'sharing', label: 'Profit sharing (PTU)', amount: state.sharingDue.amount });
    return items;
  },

  // --- Vacations ---
  years(state, p) { return Math.floor((state.month - p.hired) / 12); },
  daysFor(years) { const v = CT.data.staff.vacationDays; return years < v.length ? v[Math.max(0, years)] : v[v.length - 1] + 2 * Math.ceil((years - 5) / 5); },
  // Days off this month. A day or two too many for the month are not carried over.
  vacationNow(ch, p) { const work = Math.floor(ch.days * 4.33); return !p.off ? 0 : p.leave - work <= 2 ? p.leave : work; },
  vacationPremium(state, ch, p) { return p.salary / CT.data.staff.daysPerMonth * this.vacationNow(ch, p) * CT.data.staff.vacationPremium; },
  mustRest(state, p) { return p.leave > 0 && state.month >= p.leaveBy; },
  rest(state, id) {
    const p = state.staff.find(x => x.id === id);
    if (!p || !p.leave || this.mustRest(state, p)) return false;
    p.off = !p.off;
    return true;
  },
  // Vacation still owed when someone leaves, with the premium.
  vacationOwed(state, p) {
    const d = CT.data.staff, part = this.daysFor(this.years(state, p) + 1) * ((state.month - p.hired) % 12) / 12;
    return p.salary / d.daysPerMonth * (p.leave + part) * (1 + d.vacationPremium);
  },

  // --- Sick leave ---
  // Salary you do not pay because the employee is off sick.
  sickCut(state, ch, p) {
    if (this.isAway(state, p)) return p.salary;   // the IMSS pays parental leave and leave after a work accident
    const s = CT.data.staff.sick, daily = p.salary / CT.data.staff.daysPerMonth, long = Math.max(0, p.sick - s.freeDays);
    return ch.sickPay === 'law' ? daily * p.sick : ch.sickPay === 'three' ? daily * long : daily * long * s.imss;
  },
  // Share of the month someone is at work. Leading a department takes a third of it.
  isAway(state, p) { return p.away > state.month; },
  presence(ch, p) { return p.gone ? 0 : (p.leads ? 0.65 : 1) * Math.max(0, 1 - p.sick / CT.data.staff.daysPerMonth - this.vacationNow(ch, p) / (ch.days * 4.33)); },

  // New anniversaries, vacations that can wait no longer, and illness. Runs as each month opens.
  open(state) {
    const s = CT.data.staff.sick, r = () => CT.rules.random.next(state);
    for (const p of state.staff) {
      if (p.away === state.month && p.away) { p.away = 0; state.notices.push(`${p.name} is back at work.`); }
      p.gone = this.isAway(state, p);
      if (state.month > p.hired && (state.month - p.hired) % 12 === 0) {
        p.leave += this.daysFor(this.years(state, p)); p.leaveBy = state.month + CT.data.staff.vacationWithin - 1;
        state.notices.push(`${p.name} completed ${this.years(state, p) === 1 ? 'a year' : this.years(state, p) + ' years'} with you and has ${p.leave} days of vacation to take by ${CT.monthName(p.leaveBy)}. Choose the month in Team.`);
      }
      if (p.gone) { p.leaveBy = Math.max(p.leaveBy, p.away + 1); continue; }
      if (this.mustRest(state, p)) { p.off = true; state.notices.push(`${p.name} is on vacation this month. The law gives you six months to grant it, and time is up.`); }
      if (r() < s.chance + p.burnout * s.perBurnout && !p.gone) {
        const kind = r(), n = r();
        p.sick = kind < 0.6 ? 1 + Math.floor(n * 3) : kind < 0.9 ? 4 + Math.floor(n * 7) : 11 + Math.floor(n * 12);
        state.notices.push(`${p.name} is off sick for ${p.sick} ${p.sick === 1 ? 'day' : 'days'} this month.`);
      }
    }
  },

  // --- Profit sharing (PTU) ---
  blankSharing() { return { base: 0, doctor: false, people: [] }; },
  // Adds this month to the year's record: profit, and what each person worked and earned.
  recordSharing(state, profit) {
    const y = state.sharing;
    y.base += profit;
    for (const p of state.staff) {
      if (p.role === 'doctor') y.doctor = true;
      if (p.role === 'administrator') continue;   // general managers do not take part
      let e = y.people.find(x => x.id === p.id);
      if (!e) y.people.push(e = { id: p.id, name: p.name, time: 0, wages: 0, salary: 0 });
      const worked = 1 - p.sick / CT.data.staff.daysPerMonth;
      e.time += worked; e.wages += p.salary * worked; e.salary = p.salary;
    }
  },
  // Half is split by days worked and half by salary earned, up to the legal limit for each person.
  shareOut(y) {
    const d = CT.data.staff.sharing, pool = Math.max(0, y.base) * d.rate, sum = k => y.people.reduce((t, e) => t + e[k], 0) || 1, time = sum('time'), wages = sum('wages');
    const people = y.people.map(e => ({ id: e.id, name: e.name, amount: Math.round(Math.min(e.salary * (y.doctor ? d.capMonthsWithDoctors : d.capMonths), pool / 2 * (e.time / time + e.wages / wages))) })).filter(e => e.amount > 0);
    return { amount: people.reduce((t, e) => t + e.amount, 0), people };
  },
  closeYear(state) {
    const due = this.shareOut(state.sharing), any = state.sharing.people.length;
    state.sharing = this.blankSharing(); state.sharingDue = null;
    if (!any) return;
    if (state.month === 12) state.notices.push('New businesses do not share profits for their first year. From this year on, a tenth of your profit goes to your team.');
    else if (due.amount) { state.sharingDue = due; state.notices.push(`Your team's share of last year's profit is ${CT.money(due.amount)}, and you pay it in June. Put it aside now.`); }
    else state.notices.push('The clinic made no profit last year, so there is nothing to share with your team.');
  },

  onTrial(state, p) { return state.month - p.hired <= CT.data.staff.roles[p.role].trialMonths; },
  severance(state, p) {
    const d = CT.data.staff, final = this.finalPay(state, p);
    if (this.onTrial(state, p)) return Math.round(final);
    return Math.round(p.salary * d.severanceMonths + p.salary / d.daysPerMonth * d.severanceDaysPerYear * (state.month - p.hired) / 12 + final);
  },

  finalPay(state, p) { return this.aguinaldo(state, p, 0) + this.vacationOwed(state, p); },

  // Usable strength of one person: about 0.5 to 1.2.
  strength(state, p) {
    return (this.trait(p).strength || 1) * (1 + CT.rules.skills.sum(state, 'team')) * (0.5 + p.skill * 0.07) * (0.6 + 0.4 * p.morale / 100) * (p.burnout > 70 ? 0.85 : 1) * (state.month === p.hired ? 0.75 : 1);
  },
  trait(p) { return CT.data.staff.traits[p.trait] || {}; },
  // You learn someone's character from references, a talk, or a month of working together.
  traitKnown(state, p) { return p.known || p.hired !== undefined && state.month > p.hired; },
  traits(state, key, not) { return state.staff.reduce((t, p) => t + (p === not || p.gone ? 0 : this.trait(p)[key] || 0), 0); },
  // What is on someone's mind: one id of CT.data.staff.moods.
  mind(state, p) {
    const last = state.history[state.history.length - 1], fair = p.salary / this.market(state, p.role, p.skill) - 1 - (this.trait(p).asks || 0), h = this.hours(state, state.choices);
    if (p.gone) return 'away';
    if (fair < -0.08) return 'pay';
    if (p.burnout > 60) return 'tired';
    if (h.overtime > 4) return 'overtime';
    if (p.leave && p.leaveBy - state.month <= 3) return 'vacation';
    if (last && p.hired < state.month && (last.result.use > 1.05 || CT.rules.crew.pressure(state) > 0.2)) return 'busy';
    if (state.energy < 30) return 'leader';
    if (p.morale < 45) return 'low';
    return p.hired === state.month ? 'new' : p.morale >= 68 ? 'good' : 'fine';
  },
  mood(state, p) { const list = CT.data.staff.moods[this.mind(state, p)]; return list[(p.id + state.month) % list.length]; },
  of(state, role) { return state.staff.filter(p => p.role === role); },
  // Support per doctor. A second receptionist adds little until there is a second doctor.
  // whole: for the clinic instead of each doctor. The person at the desk brings patients to all of them.
  support(state, ch, role, whole) {
    const list = this.of(state, role), doctors = whole || role === 'administrator' ? 1 : this.doctorsWorking(state, ch).length + 1;
    const total = list.reduce((t, p) => t + this.strength(state, p) * this.presence(ch, p), 0) * this.hours(state, ch).cover / doctors;
    return total <= 1 ? total : Math.min(1.35, 1 + (total - 1) * 0.35);
  },
  // Hired doctors who have a room and a working exam set. You use the first of each.
  doctorsWorking(state, ch) {
    const rooms = CT.rules.growth.place(state, ch.premises).rooms, sets = state.equipment.filter(e => e.type === 'exam' && !e.broken).length;
    return this.of(state, 'doctor').filter(p => !p.gone).slice(0, Math.max(0, Math.min(rooms, sets) - 1));
  },

  // --- Hiring ---
  refresh(state) {
    const r = () => CT.rules.random.next(state), d = CT.data.staff, pick = a => a[Math.floor(r() * a.length)], urban = CT.rules.state.town(state).type === 'urban';
    state.candidates = [];
    // Word gets around when a larger clinic is short of people: up to four more come to ask.
    const short = CT.rules.crew.now(state).roles, more = state.tier < 2 ? [] : CT.rules.crew.roles.flatMap(k => Array(CT.rules.crew.round(short[k].short)).fill(k)).slice(0, 4);
    for (const role of ['receptionist', 'receptionist', 'nurse', 'nurse', 'administrator', 'doctor', ...more]) {
      if (r() > d.roles[role].chance * (urban ? 1 : 0.85) * CT.rules.towns.fx(state, 'hire')) continue;
      const skill = 2 + Math.round((r() + r()) * 3.5), reliability = Math.min(10, 2 + Math.round((r() + r()) * 4) + CT.rules.skills.sum(state, 'reliability'));
      let name; do name = pick(d.first) + ' ' + pick(d.last); while (state.candidates.concat(state.staff).some(p => p.name === name));
      const ask = Math.max(this.minimum(state), Math.round(this.market(state, role, skill) * (0.94 + r() * 0.16) / 100) * 100);
      state.candidates.push({ id: ++state.personCount, name, role, skill, reliability, trait: pick(Object.keys(d.traits)), known: false, ask, impression: pick(d.impressions) });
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
    const place = CT.rules.growth.place(state, premises || state.choices.premises);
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
    state.staff.push({ id: c.id, name: c.name, role: c.role, skill: c.skill, reliability: c.reliability, trait: c.trait, away: 0, gone: false, known: c.known, salary, hired: state.month,
      morale: CT.clamp(68 + (salary / c.ask - 1) * 110 + (c.alum ? 12 : 0), 0, 100), burnout: 5, leads: null, talked: -1, trained: -9, unhappy: 0, leave: 0, leaveBy: 0, off: false, sick: 0 });
    return { ok: true, text: `${c.name} starts now at ${CT.money(salary)} a month.` };
  },

  // --- Managing ---
  talk(state, id) {
    const p = state.staff.find(x => x.id === id);
    if (!p || p.gone || p.talked === state.month) return false;
    p.talked = state.month; p.known = true;
    p.morale = Math.min(100, p.morale + 3 + state.skills.people * 0.6); p.burnout = Math.max(0, p.burnout - 3);
    state.energy = Math.max(6, state.energy - 2);
    return true;
  },
  // Everyone in one room, once a month. Cheaper than talking to each person, and less personal. Returns what you heard.
  canMeet(state) { return state.staff.length > 1 && state.met !== state.month; },
  meeting(state) {
    if (!this.canMeet(state)) return null;
    const people = state.staff.filter(p => !p.gone), minds = {};
    for (const p of people) { p.morale = Math.min(100, p.morale + 1.5 + state.skills.people * 0.35); p.burnout = Math.max(0, p.burnout - 1.5); const m = this.mind(state, p); minds[m] = (minds[m] || 0) + 1; }
    state.met = state.month; state.energy = Math.max(6, state.energy - 3);
    const top = Object.entries(minds).filter(([k]) => !['good', 'fine', 'new', 'away'].includes(k)).sort((a, b) => b[1] - a[1])[0];
    return { pay: 'What you hear most: other clinics pay better.', tired: 'What you hear most: people are exhausted.', busy: 'What you hear most: there are too many patients for this team.', vacation: 'What you hear most: people want to know when they can take their vacation.', overtime: 'What you hear most: the days are too long.', leader: 'What you hear most: they are worried about you.', low: 'What you hear most: nothing. People look at the floor.' }[top && top[0]] || 'The mood is good, and somebody brought cake.';
  },
  raise(state, id, salary) {
    const p = state.staff.find(x => x.id === id);
    salary = Math.round(salary);
    if (!p || !(salary > p.salary) || salary > p.salary * 2) return false;
    p.morale = Math.min(100, p.morale + Math.min(18, (salary / p.salary - 1) * 130));
    p.salary = salary;
    return true;
  },
  trainingCost(state) { return Math.round(CT.data.staff.trainingCost * state.priceIndex * (1 - CT.rules.skills.sum(state, 'training'))); },
  canTrain(state, p) { return p.skill < 10 && state.month - p.trained >= CT.data.staff.trainingEvery - (CT.rules.skills.sum(state, 'training') ? 1 : 0); },
  train(state, id) {
    const p = state.staff.find(x => x.id === id), cost = this.trainingCost(state);
    if (!p || p.gone || !this.canTrain(state, p) || state.cash < cost) return false;
    CT.rules.finance.post(state, 'training', 'Training for ' + p.name, -cost);
    p.trained = state.month; p.skill++; p.morale = Math.min(100, p.morale + 4);
    return true;
  },
  dismiss(state, id) {
    const p = state.staff.find(x => x.id === id);
    if (!p || p.gone) return false;   // nobody can be dismissed while on leave
    CT.rules.finance.post(state, 'severance', 'Severance for ' + p.name, -this.severance(state, p));
    const trial = this.onTrial(state, p);
    state.staff.splice(state.staff.indexOf(p), 1);
    if (!trial) state.staff.forEach(o => { o.morale = Math.max(0, o.morale - 6); });
    state.totals.dismissed++;
    return true;
  },
  leave(state, p, label) {
    CT.rules.finance.post(state, 'severance', label || 'Final pay for ' + p.name, -this.finalPay(state, p));
    state.staff = state.staff.filter(x => x !== p);
    state.totals.quit++;
  },

  // End of month: mistakes, morale, burnout and people leaving. Returns news lines.
  close(state, ch, use) {
    const news = [], r = () => CT.rules.random.next(state), h = this.hours(state, ch), crew = CT.rules.crew.effects(state, ch);
    for (const p of state.staff.slice()) {
      const kind = this.trait(p);
      if (p.gone) { p.morale = CT.clamp(p.morale + 1, 0, 100); p.burnout = Math.max(0, p.burnout - 20); p.sick = 0; p.off = false; continue; }
      const risk = (0.012 + p.burnout * 0.0012 + Math.max(0, 6 - p.reliability) * 0.01 + Math.max(0, 5 - p.skill) * 0.008) * (kind.mistakes || 1) * crew.mistakes;
      if (r() < risk) {
        const list = CT.data.staff.mistakes[p.role], m = list[Math.floor(r() * list.length)];
        const notes = CT.rules.events.apply(state, { title: 'Mistake by ' + p.name }, m.effects);
        news.push(m.text.replace('{name}', p.name) + ' ' + notes.join('. ') + '.');
      }
      const days = this.vacationNow(ch, p), share = state.month % 12 === CT.data.staff.sharing.payMonth && state.sharingDue && state.sharingDue.people.find(e => e.id === p.id);
      if (days) { p.leave -= days; p.burnout = Math.max(0, p.burnout - days * 1.6); p.morale = Math.min(100, p.morale + 6); news.push(`${p.name} took ${days} days of vacation and came back rested.`); }
      if (p.sick) { p.morale = CT.clamp(p.morale + CT.data.staff.sickPay[ch.sickPay].morale, 0, 100); news.push(`${p.name} missed ${p.sick} ${p.sick === 1 ? 'day' : 'days'} through illness${ch.sickPay === 'law' ? ', and lost pay for ' + (p.sick > 3 ? 'the first three' : 'the time off') : ''}.`); }
      if (share) p.morale = Math.min(100, p.morale + Math.min(8, share.amount / p.salary * 10));
      p.off = false; p.sick = 0;
      const strain = Math.max(-10, (Math.min(use, 1.4) - 0.82) * 38) + h.overtime * 1.1 - 2 + crew.strain;
      p.burnout = CT.clamp(p.burnout + strain * (strain > 0 ? (1 - CT.rules.skills.sum(state, 'workload')) * (kind.strain || 1) : 1), 0, 100);
      const fair = p.salary / this.market(state, p.role, p.skill) - 1 - (kind.asks || 0);
      const goal = 63 + crew.morale + CT.rules.works.sum(state, 'morale') + (kind.own || 0) + CT.clamp(this.traits(state, 'team', p), -6, 6) + CT.rules.units.week(state, ch).morale + (p.leads ? 2 : 0) + CT.rules.skills.sum(state, 'morale') + CT.clamp(fair, -0.4, 0.3) * 130 - Math.max(0, use - 0.9) * 40 - h.overtime * 1.2 - (p.burnout > 60 ? 12 : 0) - (state.energy < 30 ? 7 : 0) - (p.leave ? 4 : 0) + (state.reputation - 50) * 0.12;
      p.morale = CT.clamp(p.morale + (goal - p.morale) * 0.28 + (r() - 0.5) * 6, 0, 100);
      const was = p.unhappy;
      p.unhappy = p.morale < 40 || p.burnout > 85 ? was + 1 : 0;
      if (was && p.unhappy && r() < (0.22 + Math.max(0, 40 - p.morale) / 55 + (6 - p.reliability) * 0.02) * (kind.quit || 1) * crew.quit) {
        this.leave(state, p);
        news.push(`${p.name} resigned. ${fair < -0.07 ? 'Another employer pays better.' : crew.pressure > 0.2 ? 'There were too few people for the work.' : p.burnout > 60 ? 'The workload was too much.' : 'They no longer felt valued.'}`);
        continue;
      }
      if (kind.learns && p.skill < 10 && r() < 0.1) { p.skill++; news.push(`${p.name} studied in the evenings. Skill is now ${p.skill * 10}.`); }
      if (kind.teaches) { const pupil = state.staff.filter(x => x !== p && !x.gone && x.skill < p.skill).sort((a, b) => a.skill - b.skill)[0]; if (pupil && r() < 0.12) { pupil.skill++; news.push(`${p.name} taught ${pupil.name} something new. ${pupil.name}'s skill is now ${pupil.skill * 10}.`); } }
    }
    return news;
  }
};
