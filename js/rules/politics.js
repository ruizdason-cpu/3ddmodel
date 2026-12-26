// Elections, governments and the policies they bring. Everyone here is fictional.
// state.politics { gov { office: { party, name } }, next { office: month }, seat { office: month, party, name, policy } or null, race, policies [{ id, since, until, party }], heard }.
CT.rules.politics = {
  D() { return CT.data.politics; },
  policy(id) { return CT.data.politics.policies[id]; },
  blank(state) {
    const D = this.D(), gov = {}, next = {};
    for (const [k, o] of Object.entries(D.offices)) { gov[k] = this.person(state, Object.values(gov).map(g => ({ name: g.name }))); let m = o.first; while (m < state.month) m += o.every; next[k] = m; }
    return { gov, next, race: null, coming: [], policies: [] };
  },
  pick(state, list) { return list[Math.floor(CT.rules.random.next(state) * list.length)]; },
  person(state, not) { const D = this.D(), P = state.politics, used = not || [], busy = P ? [...Object.values(P.gov), ...P.coming].map(x => x.name) : []; return { party: this.pick(state, Object.keys(D.parties).filter(p => !used.some(u => u.party === p))), name: this.pick(state, D.names.filter(n => !busy.includes(n) && !used.some(u => u.name === n))) }; },
  // Policies an office could bring that are not in force or on the way.
  free(state, office, not) {
    const P = state.politics, busy = [...P.policies.map(p => p.id), ...P.coming.map(c => c.policy), ...(not || [])];
    return Object.keys(this.D().policies).filter(id => this.policy(id).office === office && !busy.includes(id));
  },

  // The combined effect of every policy in force on one thing.
  factor(state, key) { return state.politics ? state.politics.policies.reduce((f, p) => f * (this.policy(p.id).f[key] || 1), 1) : 1; },
  add(state, id, months, party) {
    if (state.politics.policies.some(p => p.id === id)) return;
    state.politics.policies.push({ id, since: state.month, until: state.month + (months || this.policy(id).months) - 1, party: party || null });
  },

  // Four months before each vote there are two candidates, each with a promise about health or business.
  open(state) {
    const P = state.politics, D = this.D(), say = t => state.notices.push(t);
    for (const p of P.policies.filter(x => x.until < state.month)) say(`${this.policy(p.id).name} has ended. Its effects on your clinic are over.`);
    P.policies = P.policies.filter(p => p.until >= state.month);
    for (const c of P.coming.filter(x => x.month <= state.month)) {
      P.gov[c.office] = { party: c.party, name: c.name };
      if (c.policy) { this.add(state, c.policy, 0, c.party); const p = this.policy(c.policy); say(`${c.name} takes office as ${D.offices[c.office].title} and keeps a promise: ${p.name.toLowerCase()}. ${p.text}`); }
      else say(`${c.name} takes office as ${D.offices[c.office].title}. The promise about health is still waiting.`);
    }
    P.coming = P.coming.filter(x => x.month > state.month);
    for (const k of Object.keys(D.offices)) while (P.next[k] < state.month) P.next[k] += D.offices[k].every;
    if (P.race && state.month > P.race.month) P.race = null;
    if (!P.race) {
      const office = Object.keys(D.offices).find(k => P.next[k] - state.month <= 4 && P.next[k] >= state.month);
      if (office) {
        const a = this.person(state), b = this.person(state, [a]), one = this.pick(state, this.free(state, office)), two = this.pick(state, this.free(state, office, [one]));
        P.race = { office, month: P.next[office], a: { ...a, policy: one }, b: { ...b, policy: two }, polls: 40 + Math.round(CT.rules.random.next(state) * 20), backed: null };
        P.next[office] += D.offices[office].every;
        say(`The campaign for ${D.offices[office].title} has begun. ${a.name} and ${b.name} both have plans that would reach your clinic. See Politics.`);
        state.scheduled.push({ month: state.month + 1, event: 'candidate' });
      }
      // Two votes on the same day: you follow one campaign, and read about the other in the paper.
      if (office) for (const k of Object.keys(D.offices)) if (k !== office && P.next[k] === P.race.month) { P.coming.push({ month: P.next[k] + D.offices[k].wait, office: k, ...this.person(state), policy: this.pick(state, this.free(state, k)) || null }); P.next[k] += D.offices[k].every; }
    } else P.race.polls = CT.clamp(P.race.polls + Math.round(CT.rules.random.spread(state) * 5), 25, 75);
  },
  // Election month: the vote decides, and the polls are only a guide.
  vote(state) {
    const P = state.politics, R = P.race, D = this.D(), won = CT.rules.random.next(state) * 100 < CT.clamp(50 + (R.polls - 50) * 2.2, 5, 95) ? 'a' : 'b', w = R[won];
    const keeps = CT.rules.random.next(state) < 0.8;
    P.coming.push({ month: state.month + D.offices[R.office].wait, office: R.office, party: w.party, name: w.name, policy: keeps ? w.policy : null });
    return { won, right: R.backed === won, backed: R.backed, winner: w, loser: R[won === 'a' ? 'b' : 'a'], office: R.office };
  }
};
