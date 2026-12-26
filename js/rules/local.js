// The town around the clinic: long situations, a rival, and what the paper says.
// state.local { now { id, since, until } or null, soon id or null, next month, seen { id: month }, news [text] }
// state.rival { type, name, since, power 0 to 100 } or null. state.rivalNext is the month when one may arrive.
CT.rules.local = {
  blank(state) {
    const r = () => CT.rules.random.next(state), wait = CT.rules.towns.fx(state, 'rival');
    state.local = { now: null, soon: null, next: state.month + 3 + Math.floor(r() * 3), seen: {}, news: [] };
    state.rival = null; state.rivalNext = state.month + Math.round((7 + r() * 9) / Math.sqrt(wait));
    Object.assign(state.choices, { stance: 'usual', answer: 'ignore' });
  },
  info(id) { return CT.data.situations[id]; },
  now(state) { return state.local && state.local.now ? this.info(state.local.now.id) : null; },
  stance(state, ch) { const n = this.now(state); return n ? n.stances.find(x => x.id === (ch || state.choices).stance) || n.stances[0] : null; },
  type(state) { return CT.data.rivals.types[state.rival.type]; },
  answers(state) { return Object.entries(CT.data.rivals.answers).filter(([, a]) => !a.when || a.when(state, state.rival)).map(([id, a]) => ({ id, ...a })); },
  answer(state, ch) { return state.rival ? this.answers(state).find(a => a.id === (ch || state.choices).answer) || CT.data.rivals.answers.ignore : null; },

  // Share of new or returning patients that go to the rival instead.
  pull(state, ch) {
    if (!state.rival) return { new: 0, back: 0 };
    const aim = this.type(state).aim, fee = CT.rules.demand.charged(state, ch) / CT.rules.demand.marketFee(state), a = this.answer(state, ch);
    const weak = aim === 'price' ? CT.clamp(0.55 + (fee - 0.95) * 2.2, 0.2, 1.2) : aim === 'trust' ? CT.clamp(1.35 - state.reputation / 75, 0.2, 1.2) : 0.7;
    const p = state.rival.power / 100 * weak * (a.soften || 1);
    return { new: p * 0.34, back: aim === 'loyalty' ? p * 0.14 : p * 0.06 };
  },
  fx(state, ch, key) {
    const n = this.now(state), st = this.stance(state, ch), a = this.answer(state, ch);
    return (n ? (n.fx[key] || 1) * (st.fx && st.fx[key] || 1) : 1) * (a && a.fx && a.fx[key] || 1);
  },
  fee(state, ch) { const a = this.answer(state, ch); return a && a.fee || 1; },
  scale(state) { return state.priceIndex * CT.rules.state.difficulty(state).eventCost * CT.rules.growth.tier(state).size; },
  stanceCost(state, st) { return Math.round((st.cost || 0) * this.scale(state) * (st.perPerson ? Math.max(1, state.staff.length) / CT.rules.growth.tier(state).size : 1) / 50) * 50; },
  costs(state, ch) {
    const out = [], st = this.stance(state, ch), a = this.answer(state, ch);
    if (st && st.cost) out.push({ cat: 'local', label: `${this.now(state).name}: ${st.label.toLowerCase()}`, amount: this.stanceCost(state, st) });
    if (a && a.cost) out.push({ cat: 'local', label: `Answer to ${state.rival.name}`, amount: Math.round(a.cost * this.scale(state) / 50) * 50 });
    return out;
  },
  energy(state, ch) { const st = this.stance(state, ch), a = this.answer(state, ch); return (st && st.energy || 0) + (a && a.energy || 0); },

  // End of the month: reputation, morale, and how strong the rival became.
  close(state, ch, satisfaction) {
    const st = this.stance(state, ch), r = state.rival, out = [];
    if (st && st.rep) state.reputation = CT.clamp(state.reputation + st.rep, 0, 100);
    if (st && st.team) state.staff.forEach(p => { p.morale = CT.clamp(p.morale + st.team, 0, 100); });
    if (r) {
      const a = this.answer(state, ch), grow = 3.5 - (satisfaction - 55) / 11;
      r.power = CT.clamp(r.power + grow + (a.push ? a.push(state, r) : 0) + CT.rules.random.spread(state) * 3, 0, 100);
      if (r.power < 8 && state.month - r.since > 2) { out.push(`${r.name} has closed. Its patients are looking for a doctor.`); this.mark(state, r); state.rival = null; state.outlasted++; state.panel *= 1.05; state.rivalNext = state.month + 10 + Math.floor(CT.rules.random.next(state) * 14); }
    }
    return out;
  },
  mark(state, r) { CT.rules.growth.mark(state, `${r.name} closed. You stayed`); },

  pick(state, list, weight) { let roll = CT.rules.random.next(state) * list.reduce((t, x) => t + weight(x), 0); return list.find(x => (roll -= weight(x)) <= 0) || list[list.length - 1]; },
  open(state) {
    const L = state.local, r = () => CT.rules.random.next(state), S = CT.data.situations, news = [], m = state.month;
    if (L.now && m > L.now.until) { news.push(S[L.now.id].end); L.now = null; state.choices.stance = 'usual'; L.next = m + 2 + Math.floor(r() * 4); }
    if (L.soon && m >= L.next) {
      const [a, b] = S[L.soon].months;
      L.now = { id: L.soon, since: m, until: m + a + Math.floor(r() * (b - a + 1)) - 1 }; L.seen[L.soon] = m; L.soon = null; state.choices.stance = 'usual';
    } else if (!L.now && !L.soon && m >= L.next - 1) {
      const pool = Object.keys(S).filter(id => (L.seen[id] === undefined || m - L.seen[id] > 14) && (!S[id].when || S[id].when({ ...state, month: m + 1 })));
      if (pool.length) { L.soon = this.pick(state, pool, id => S[id].weight * (id === 'layoffs' && state.config.town === 'monclova' ? 2 : 1)); L.next = m + 1; news.push(S[L.soon].hint); }
    }
    if (!state.rival && m >= state.rivalNext) this.arrive(state, news);
    else if (state.rival && r() < 0.3) {
      const T = this.type(state), slip = r() < 0.4, line = this.pick(state, slip ? T.slips : T.moves, () => 1);
      state.rival.power = CT.clamp(state.rival.power + (slip ? -9 : 7), 0, 100); news.push(line.replace('{r}', state.rival.name));
    }
    if (state.rival && !this.answers(state).some(a => a.id === state.choices.answer)) state.choices.answer = 'ignore';
    const small = CT.data.headlines.filter(h => typeof h === 'string' || (!h.m || h.m.includes(m % 12)) && (!h.town || h.town === state.config.town)), recent = L.old || [];
    while (news.length < 3) { const left = small.map(h => h.t || h).filter(t => !news.includes(t) && !recent.includes(t)); news.push(this.pick(state, left.length ? left : small.map(h => h.t || h), () => 1)); }
    L.old = recent.concat(news).slice(-24); L.news = news;
  },
  arrive(state, news) {
    const D = CT.data.rivals, ids = Object.keys(D.types).filter(id => (D.types[id].tier || 1) <= state.tier && (id !== 'loved' || state.tier < 4)), type = this.pick(state, ids, id => D.types[id].weight);
    const names = D.places[type]; let name = names[Math.floor(CT.rules.random.next(state) * names.length)];
    state.rival = { type, name, since: state.month, power: 28 + Math.round(CT.rules.random.next(state) * 14 * Math.min(1.5, CT.rules.towns.fx(state, 'rival'))) }; state.choices.answer = 'ignore';
    news.push(`${name} opens its doors`); state.notices.push(`You have competition: ${name}, ${D.types[type].name}, has opened in ${CT.rules.state.town(state).name}. Choose how to answer below.`);
  },
  // A new town: the old rival and situation stay behind.
  moved(state) { this.blank(state); state.rivalNext += 4; }
};
