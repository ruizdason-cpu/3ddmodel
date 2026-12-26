// A goal for each year, and awards.
// state.aim { id, since, target, quit } or null, state.aims [{ id, year, ok, now, target }], state.awards [{ id, month }].
CT.rules.goals = {
  kind(id) { return CT.data.goals.kinds[id]; },
  year(month) { return Math.floor(month / 12); },
  // Can a goal be chosen, or changed in the month it was chosen?
  open(state) {
    return state.month > 0 && state.phase !== 'over' && state.month % 12 < CT.data.goals.chooseUntil && (state.aim ? state.aim.since === state.month : !state.aims.some(a => a.year === this.year(state.month)));
  },
  // The goals on offer this year. They rotate, so each year asks for something else.
  offer(state) {
    const all = Object.entries(CT.data.goals.kinds).filter(([, k]) => !k.when || k.when(state)).map(([id]) => id), last = state.aims.length ? state.aims[state.aims.length - 1].id : null;
    const list = all.filter(id => id !== last), from = this.year(state.month) * 3 % list.length;
    return Array.from({ length: Math.min(CT.data.goals.offered, list.length) }, (_, i) => list[(from + i) % list.length]);
  },
  target(state, id) { return this.kind(id).target(state); },
  choose(state, id) {
    if (!this.open(state)) return false;
    if (id === 'none') { state.aim = null; return true; }
    if (!this.offer(state).includes(id)) return false;
    state.aim = { id, since: state.month, target: this.target(state, id), quit: state.totals.quit };
    return true;
  },
  // Where the goal stands.
  progress(state) {
    const a = state.aim;
    if (!a) return null;
    const k = this.kind(a.id), now = k.now(state, state.history.filter(r => r.month >= a.since && r.result && r.closing), a), ok = k.most ? now <= a.target : now >= a.target;
    const share = k.most ? (now <= 0 ? 1 : CT.clamp(a.target / now, 0, 1)) : CT.clamp(now / Math.max(1, a.target), 0, 1);
    return { kind: k, now, target: a.target, ok, share };
  },
  show(kind, n) { return kind.show === 'money' ? CT.money(n) : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); },

  // After the month is in the history. Adds news and experience to the record.
  close(state, record) {
    const D = CT.data.goals, p = this.progress(state), last = state.month % 12 === 11, gain = (label, n) => record.xp.push({ label, n: CT.rules.skills.earn(state, n) });
    if (p && (last || p.ok && !p.kind.atEnd)) {
      state.aims.push({ id: state.aim.id, year: this.year(state.month), ok: p.ok, now: p.now, target: p.target });
      state.aim = null;
      if (p.ok) {
        const R = D.reward;
        gain('Goal of the year', R.xp);
        state.reputation = Math.min(100, state.reputation + R.reputation); state.energy = Math.min(100, state.energy + R.energy);
        for (const x of state.staff) x.morale = Math.min(100, x.morale + R.morale);
        record.news.push(`You reached your goal for the year, "${p.kind.name}". There is a small party: reputation +${R.reputation}, energy +${R.energy}${state.staff.length ? `, morale +${R.morale}` : ''}.`);
        CT.rules.growth.mark(state, `Goal reached: ${p.kind.name.toLowerCase()}`);
      } else record.news.push(`The year ends without your goal, "${p.kind.name}". You got to ${this.show(p.kind, p.now)}, and the goal was ${this.show(p.kind, p.target)}. You can set another in January.`);
    }
    const full = state.history.filter(r => r.result && r.closing);
    record.awards = CT.data.awards.filter(a => !state.awards.some(x => x.id === a.id) && a.test(state, record, full)).map(a => a.id);
    record.awards.forEach(id => state.awards.push({ id, month: state.month }));
    if (record.awards.length) gain(record.awards.length > 1 ? `${record.awards.length} awards` : 'An award', record.awards.length * 10);
  }
};
