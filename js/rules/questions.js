// A clinical question from a student or a colleague, in a month when no patient needs you. One case a month is enough.
// state.quiz { q, right, total, seen }. q: { kind 'spot' or 'apart', id, alt, options, from, line, student, sex, age, answer }
CT.rules.questions = {
  blank() { return { q: null, right: 0, total: 0, seen: {} }; },
  byId(id) { return CT.rules.consult.byId(id); },
  // The hints of a case that tell its illness from another.
  hints(c) { return Object.entries(c.ddx).filter(([k, t]) => k !== c.dx && !CT.data.questions.vague.test(t) && CT.data.consult.diagnoses[c.group][k]); },
  kinds(c) { return this.hints(c).length ? ['spot', 'apart'] : ['spot']; },

  // Options are ids: diagnoses for 'spot'; 'caseId:diagnosis' for a hint in 'apart'.
  build(state, c, kind) {
    const r = () => CT.rules.random.next(state), mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    if (kind === 'spot') return { alt: null, options: mix([c.dx, ...mix(c.alts.filter(a => a !== c.dx)).slice(0, 3)]) };
    const hints = this.hints(c), alt = hints[Math.floor(r() * hints.length)][0], same = hints.filter(h => h[0] !== alt).map(h => c.id + ':' + h[0]);
    const more = CT.data.cases.filter(x => x.id !== c.id && x.group !== c.group).flatMap(x => this.hints(x).filter(h => h[0] !== alt).map(h => x.id + ':' + h[0]));
    return { alt, options: mix([c.id + ':' + alt, ...mix(same).slice(0, 2), ...mix(more).slice(0, Math.max(0, 2 - same.length))]) };
  },
  open(state) {
    const Q = CT.data.questions, z = state.quiz, r = () => CT.rules.random.next(state), pick = a => a[Math.floor(r() * a.length)];
    z.q = null;
    if (state.consult) return;
    const student = state.students.length ? pick(state.students) : null;
    if (!student && r() > Q.chance) return;
    // Half of the time it is about the last patient, so that it comes back once more.
    const last = state.history.length && state.history[state.history.length - 1].consult, least = Math.min(...CT.data.cases.map(c => z.seen[c.id] || 0));
    const c = last && r() < 0.5 ? this.byId(last.id) : pick(CT.data.cases.filter(x => (z.seen[x.id] || 0) === least));
    const kinds = this.kinds(c), kind = last && last.id === c.id && kinds.includes('apart') ? 'apart' : pick(kinds);
    z.seen[c.id] = (z.seen[c.id] || 0) + 1;
    z.q = { kind, id: c.id, ...this.build(state, c, kind), from: student ? student.name : pick(Q.colleagues), line: Math.floor(r() * 3), student: student ? student.id : null, sex: c.sex || (r() < 0.5 ? 'F' : 'M'), age: c.ages[0] + Math.floor(r() * (c.ages[1] - c.ages[0] + 1)), answer: null };
  },
  right(q) { return q.kind === 'spot' ? this.byId(q.id).dx : q.id + ':' + q.alt; },
  // option: one of q.options, or 'look' to look it up together.
  answer(state, option) {
    const Q = CT.data.questions, z = state.quiz, q = z.q;
    if (!q || q.answer !== null || state.phase !== 'plan' || option !== 'look' && !q.options.includes(option)) return false;
    const how = option === 'look' ? 'look' : option === this.right(q) ? 'right' : 'wrong', x = state.students.find(p => p.id === q.student);
    q.answer = option; q.xp = CT.rules.skills.earn(state, Q.xp[how]);
    if (x) x.learned = Math.min(100, x.learned + Q.learned[how]);
    if (how !== 'look') { z.total++; if (how === 'right') z.right++; }
    return true;
  }
};
