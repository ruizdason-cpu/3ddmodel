// Experience, skill points and what the learned skills add up to.
CT.rules.skills = {
  blank() { return { xp: 0, learned: {} }; },
  all() { return CT.data.tree.flatMap(b => b.skills); },
  byId(id) { return this.all().find(k => k.id === id); },
  rank(state, id) { return state.tree && state.tree.learned[id] || 0; },
  // The total of one effect over everything learned.
  sum(state, key) { return this.all().reduce((t, k) => t + (k.effect && k.effect[key] || 0) * this.rank(state, k.id), 0); },

  // Skill points earned so far, and progress towards the next one.
  level(state) {
    const X = CT.data.xp;
    let left = state.tree.xp, n = 0;
    while (left >= X.first + X.step * n) { left -= X.first + X.step * n; n++; }
    return { points: n, have: left, need: X.first + X.step * n };
  },
  spent(state) { return this.all().reduce((t, k) => t + k.cost * this.rank(state, k.id), 0); },
  points(state) { return Math.max(0, this.level(state).points - this.spent(state)); },
  earn(state, n) { n = Math.round(n); state.tree.xp += n; return n; },

  // The skills that must come first.
  needs(id) {
    const s = CT.data.tree.find(b => b.skills.some(k => k.id === id)).skills, i = s.findIndex(k => k.id === id);
    return [[], [0], [0], [1], [2], [3, 4]][i].map(n => s[n].id);
  },
  open(state, id) { return this.needs(id).every(n => this.rank(state, n) > 0); },
  canLearn(state, id) {
    const k = this.byId(id);
    return !!k && state.phase !== 'over' && this.open(state, id) && this.rank(state, id) < k.ranks && this.points(state) >= k.cost;
  },
  learn(state, id) {
    if (!this.canLearn(state, id)) return false;
    const k = this.byId(id);
    state.tree.learned[id] = this.rank(state, id) + 1;
    if (k.attribute) state.skills[k.attribute]++;
    return true;
  },

  // Experience for running a month, with the reason for each part.
  forMonth(record) {
    const X = CT.data.xp, v = record.review || {}, out = [{ label: 'Month completed', n: X.month }], close = [v.visits, v.cash].filter(x => x && x.grade === 'close').length;
    if (v.priority && v.priority.met) out.push({ label: 'Priority met', n: X.priority });
    if (close) out.push({ label: close > 1 ? 'Two close forecasts' : 'A close forecast', n: X.forecast * close });
    return out;
  },
  forVisit(p) { return p.how === 'seen' ? Math.round(CT.data.xp.visit + CT.data.xp.visitScore * p.review.score) : CT.data.xp.simulated; },
  best() { return CT.data.xp.visit + CT.data.xp.visitScore * 100; }
};
