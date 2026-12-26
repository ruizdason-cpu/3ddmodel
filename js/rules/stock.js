// Supplies: lots with expiry dates, orders, use and waste.
// A lot is { item, qty, cost (per unit paid), last (last month it can be used) }.
CT.rules.stock = {
  items(state) { return Object.keys(CT.data.supplies).filter(k => { const n = CT.data.supplies[k].needs; return !n || state.equipment.some(e => e.type === n); }); },
  onHand(state, item) { return state.stock.filter(l => l.item === item).reduce((t, l) => t + l.qty, 0); },
  expiring(state, item, within) { return state.stock.filter(l => l.item === item && l.last <= state.month + within).reduce((t, l) => t + l.qty, 0); },
  unitCost(state, item, qty) {
    const base = CT.data.supplies[item].cost * state.priceIndex * CT.rules.demand.mod(state, 'supplies') * (1 - CT.rules.skills.sum(state, 'supplies')) * (1 - 0.06 * Math.min(1, CT.rules.team.support(state, state.choices, 'administrator')));
    const bulk = CT.data.bulk.find(b => base * qty >= b.from);
    return base * (1 - (bulk ? bulk.off : 0));
  },
  orderCost(state, item, qty) { return Math.round(this.unitCost(state, item, qty) * qty); },
  add(state, item, qty, cost, life) { if (qty > 0) state.stock.push({ item, qty: Math.round(qty), cost, last: state.month + (life || CT.data.supplies[item].life) - 1 }); },
  // Units this many visits would use.
  need(state, ch, visits) {
    const out = { basics: visits };
    for (const s of CT.rules.equipment.services(state, ch, visits)) if (s.supply) out[s.supply] = Math.round(s.count);
    return out;
  },
  // The standing order fills the shelves for the month. Writing any amount replaces it for one month.
  byHand(ch) { return Object.keys(ch.order).length > 0; },
  delegated(state) { return CT.rules.team.of(state, 'administrator').length > 0; },
  MARGIN: 1.2, FIRST: 60,   // extra over the busier of the last two months, and the visits planned for before there is one
  orders(state, ch) {
    if (this.byHand(ch)) return this.items(state).map(item => ({ item, qty: ch.order[item] || 0 })).filter(o => o.qty > 0);
    const recent = state.history.slice(-2).map(r => r.result.seen), open = CT.rules.law.openShare(state);
    let visits = recent.length ? Math.max(...recent) : this.FIRST, margin = this.MARGIN;
    if (this.delegated(state)) {   // an administrator looks at what is coming, and not only at last month
      visits = Math.min(CT.rules.demand.wanted(state, ch).total, CT.rules.demand.capacity(state, ch));
      margin = 1.35 - Math.max(...CT.rules.team.of(state, 'administrator').map(p => p.skill)) * 0.02;
    }
    const need = this.need(state, ch, visits * open);
    return this.items(state).map(item => ({ item, qty: Math.max(0, Math.ceil((need[item] || 0) * margin - this.onHand(state, item))) })).filter(o => o.qty > 0);
  },
  receive(state, orders) {
    for (const o of orders) {
      const cost = this.unitCost(state, o.item, o.qty);
      CT.rules.finance.post(state, 'supplies', 'Order: ' + CT.data.supplies[o.item].name.toLowerCase(), -cost * o.qty);
      this.add(state, o.item, o.qty, cost);
    }
  },
  // Uses the oldest units first. Returns how many were available.
  take(state, item, qty) {
    let left = Math.round(qty);
    for (const l of state.stock.filter(x => x.item === item).sort((a, b) => a.last - b.last)) { const n = Math.min(left, l.qty); l.qty -= n; left -= n; }
    state.stock = state.stock.filter(l => l.qty > 0);
    return Math.round(qty) - left;
  },
  discard(state, item) {
    const lost = state.stock.filter(l => l.item === item).reduce((t, l) => t + l.qty * l.cost, 0);
    state.stock = state.stock.filter(l => l.item !== item);
    state.totals.waste += lost;
    return Math.round(lost);
  },
  // Throws away what expired this month. Returns { value, news }.
  expire(state) {
    const old = state.stock.filter(l => l.last <= state.month), value = old.reduce((t, l) => t + l.qty * l.cost, 0), by = {};
    old.forEach(l => { by[l.item] = (by[l.item] || 0) + l.qty; });
    state.stock = state.stock.filter(l => l.last > state.month);
    state.totals.waste += value;
    return { value: Math.round(value), news: Object.entries(by).map(([k, n]) => `${n} ${CT.data.supplies[k].name.toLowerCase()} units passed their expiry date and were thrown away.`) };
  }
};
