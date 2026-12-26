// A clinic of your own: the look, how patients book, and what the clinic is known for.
// state.focus is { id, depth, since } or null. The look is in state.config: paint, emblem, motto.
CT.rules.identity = {
  look(config) { const L = CT.data.look; return { ...L.paints[config.paint] || L.paints.indigo, emblem: L.emblems[config.emblem] ? config.emblem : 'cross' }; },
  // Your portrait, with defaults for anything unknown.
  me(config) { const L = CT.data.look, ok = (set, k) => Object.hasOwn(set, config[k]) ? config[k] : L.me[k]; return { skin: ok(L.skins, 'skin'), hair: ok(L.hairs, 'hair'), cut: ok(L.cuts, 'cut'), extra: ok(L.extras, 'extra') }; },
  repaintCost(state) { return Math.round(CT.data.look.repaint * state.priceIndex * CT.rules.growth.tier(state).bills / 100) * 100; },
  // Changes the look. Only new paint costs money. Returns false when there is not enough cash.
  restyle(state, look) {
    const L = CT.data.look, c = state.config, cost = look.paint !== c.paint ? this.repaintCost(state) : 0;
    if (!Object.hasOwn(L.paints, look.paint) || !Object.hasOwn(L.emblems, look.emblem) || cost > state.cash) return false;
    if (cost) CT.rules.finance.post(state, 'marketing', 'New paint', -cost);
    Object.assign(c, this.me(look));
    c.paint = look.paint; c.emblem = look.emblem; c.motto = String(look.motto || '').trim().slice(0, 40);
    return true;
  },

  booking(ch) { return CT.data.booking[ch.booking] || CT.data.booking.mixed; },
  bookingFx(state, ch, key) {
    const b = this.booking(ch), desk = b.desk && b.desk[key];
    return (b[key] || 1) + (desk ? desk * Math.min(1, CT.rules.team.support(state, ch, 'receptionist')) : 0);
  },
  costs(state, ch) { const b = this.booking(ch); return b.cost ? [{ cat: 'utilities', label: 'Messages from patients', amount: b.cost * state.priceIndex * CT.rules.growth.tier(state).bills }] : []; },

  canFocus(state) { return state.month >= CT.data.focus.from; },
  kind(state) { return state.focus ? CT.data.focus.kinds[state.focus.id] : null; },
  setFocus(state, id) {
    if (id === 'none') { state.focus = null; return true; }
    if (!this.canFocus(state) || !Object.hasOwn(CT.data.focus.kinds, id) || state.focus && state.focus.id === id) return false;
    state.focus = { id, depth: 0, since: state.month };
    return true;
  },
  fx(state, key) { const k = this.kind(state); return k && k.fx[key] ? 1 + (k.fx[key] - 1) * state.focus.depth / 100 : 1; },
  mood(ch) { return this.booking(ch).mood || 0; },
  energy(state, ch) {
    const b = this.booking(ch), k = this.kind(state);
    return (b.energy || 0) + (b.desk && b.desk.energy ? b.desk.energy * Math.min(1, CT.rules.team.support(state, ch, 'receptionist')) : 0) + (k && k.energy ? k.energy * state.focus.depth / 100 : 0);
  },
  // How much more often a case of this group shows up.
  caseWeight(state, group) { const k = this.kind(state); return k && k.groups.includes(group) ? CT.data.focus.cases : 1; },

  // End of month: your name grows, faster when patients are happy. Returns news.
  close(state, ch, satisfaction, share) {
    const f = state.focus, D = CT.data.focus, k = this.kind(state), p = state.consult;
    if (!f) return [];
    const was = f.depth, mine = p && p.how === 'seen' && p.review && p.review.score >= D.visitScore && k.groups.includes(CT.rules.consult.byId(p.id).group);
    f.depth = CT.clamp(was + share * (D.grow + (satisfaction - 58) * 0.12) + (mine ? D.visit : 0), 0, 100);
    const news = [];
    if (mine) news.push(`People heard how you treated ${p.name}. Your name for ${k.short} grew.`);
    if (was < 50 && f.depth >= 50) news.push(`You are becoming known for ${k.short}. Half of the effect is there.`);
    if (was < 100 && f.depth >= 100) { news.push(`Ask anyone in town about ${k.short}, and they send you here.`); CT.rules.growth.mark(state, `Known all over town for ${k.short}`); }
    return news;
  }
};
