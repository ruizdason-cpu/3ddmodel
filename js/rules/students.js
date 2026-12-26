// Medical students: the agreement, each group, teaching, and the doctors they become.
// state.students [{ id, name, learned, until }], state.alumni [{ name, learned, ready }], state.school (month of the agreement) or null.
CT.rules.students = {
  max(state) { return CT.rules.growth.tier(state).students; },
  style(state, ch) { return CT.data.teaching.styles[(ch || state.choices).teach] || CT.data.teaching.styles.watch; },
  // Why the medical school would not sign today, or ''.
  blocked(state) {
    const X = CT.data.teaching;
    if (state.month < X.month) return `The school wants a clinic that has been open for ${X.month} months.`;
    if (state.reputation < X.reputation) return `The school wants a reputation of ${X.reputation}. Yours is ${Math.round(state.reputation)}.`;
    if (state.law.closed) return 'The school does not send students to a suspended clinic.';
    return '';
  },
  sign(state) {
    if (state.school !== null || state.phase !== 'plan' || this.blocked(state)) return false;
    state.school = state.month; state.energy = Math.max(6, state.energy - 2);
    CT.rules.growth.mark(state, 'Signed an agreement with the medical school');
    return true;
  },
  end(state) { if (state.school === null || state.students.length) return false; state.school = null; return true; },
  nextGroup(state) { return state.students.length ? Math.max(...state.students.map(x => x.until)) + 1 : state.month + 1; },
  // Share of the clinic's doctor time that teaching takes.
  time(state, ch) {
    if (!state.students.length) return 0;
    const doctors = 1 + CT.rules.team.doctorsWorking(state, ch).length;
    return Math.min(0.35, state.students.length * this.style(state, ch).time / doctors);
  },
  open(state) {
    const X = CT.data.teaching, r = () => CT.rules.random.next(state), d = CT.data.staff, pick = a => a[Math.floor(r() * a.length)], K = CT.rules.skills;
    const done = state.students.filter(x => x.until < state.month);
    if (done.length) {
      state.students = state.students.filter(x => x.until >= state.month);
      for (const x of done) state.alumni.push({ name: x.name, learned: Math.round(x.learned), ready: state.month + 8 + Math.floor(r() * 14) });
      const best = done.reduce((a, b) => a.learned > b.learned ? a : b), xp = K.earn(state, X.xp * done.length * Math.min(1.5, best.learned / 60));
      state.taught += done.length;
      state.notices.push(`${done.map(x => x.name).join(' and ')} finished ${done.length === 1 ? 'the rotation' : 'their rotation'}. ${best.learned >= 70 ? 'They learned a great deal, and said so at the school.' : best.learned >= 40 ? 'They leave better than they came.' : 'They saw a lot, and practiced little.'} Experience +${xp}.`);
    }
    if (state.school !== null && !state.students.length && state.month > state.school && state.choices.students > 0 && !state.law.closed) {
      const n = Math.min(this.max(state), state.choices.students);
      for (let i = 0; i < n; i++) {
        let name; do name = pick(d.first) + ' ' + pick(d.last); while ([...state.students, ...state.staff, ...state.alumni].some(p => p.name === name));
        state.students.push({ id: ++state.personCount, name, learned: 0, until: state.month + X.length - 1 });
      }
      state.notices.push(`${state.students.map(x => x.name).join(' and ')} ${n === 1 ? 'starts a' : 'start their'} four-month rotation with you. Choose how to teach in Team.`);
    }
    // Old students come looking for work, once they have their own license.
    const back = state.alumni.find(a => a.ready <= state.month);
    if (back && r() < 0.6) {
      state.alumni.splice(state.alumni.indexOf(back), 1);
      const skill = CT.clamp(Math.round(3 + back.learned / 18 + r()), 3, 9), ask = Math.max(CT.rules.team.minimum(state), Math.round(CT.rules.team.market(state, 'doctor', skill) * 0.92 / 100) * 100);
      state.candidates.push({ id: ++state.personCount, name: back.name, role: 'doctor', skill, reliability: CT.clamp(5 + Math.round(back.learned / 25), 5, 10), known: true, ask, trait: ['teacher', 'warm', 'careful', 'devoted'][Math.floor(r() * 4)], alum: true, impression: 'Once your student, now a doctor. Would like to come back.' });
      state.notices.push(`${back.name}, once your student, has a medical license now and is looking for a first job. You can find them in Team.`);
    }
  },
  // End of month. Returns the reputation gained.
  close(state, ch) {
    if (!state.students.length) return 0;
    const st = this.style(state, ch), more = 1 + CT.rules.skills.sum(state, 'teaching') + CT.rules.units.sum(state, 'teaching');
    for (const x of state.students) x.learned = Math.min(100, x.learned + st.learn * more * (1 + CT.rules.works.sum(state, 'learn')) * (0.7 + state.skills.clinical * 0.03 + state.skills.people * 0.03));
    return Math.min(1.6, state.students.length * st.rep * more * CT.rules.towns.fx(state, 'students'));
  }
};
