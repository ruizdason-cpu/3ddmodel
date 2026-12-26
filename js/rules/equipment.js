// Equipment: buying, wear, breakdowns, repairs and the services it lets you offer.
CT.rules.equipment = {
  price(state, type) { return Math.round(CT.data.equipment[type].price * state.priceIndex / 100) * 100; },
  has(state, type) { return state.equipment.some(e => e.type === type && !e.broken); },
  canBuy(state, type) { return CT.data.equipment[type].many || !state.equipment.some(e => e.type === type); },
  add(state, type, condition) { state.equipment.push({ id: ++state.equipmentCount, type, condition, broken: false }); },
  buy(state, type) {
    const cost = this.price(state, type);
    if (!this.canBuy(state, type) || state.cash < cost) return false;
    CT.rules.finance.post(state, 'equipment', CT.data.equipment[type].name, -cost);
    this.add(state, type, 100);
    return true;
  },
  repairCost(state, e) { return Math.round(this.price(state, e.type) * (0.08 + 0.17 * (1 - e.condition / 100)) / 50) * 50; },
  repair(state, id) {
    const e = state.equipment.find(x => x.id === id);
    if (!e || !e.broken) return false;
    CT.rules.finance.post(state, 'repair', 'Repair: ' + CT.data.equipment[e.type].name, -this.repairCost(state, e));
    e.broken = false; e.condition = Math.max(e.condition, 70);
    return true;
  },
  saleValue(state, e) { return Math.round(this.price(state, e.type) * (e.broken ? 0.08 : 0.1 + 0.45 * e.condition / 100) / 50) * 50; },
  sell(state, id) {
    const e = state.equipment.find(x => x.id === id);
    if (!e) return false;
    CT.rules.finance.post(state, 'equipment', 'Sold: ' + CT.data.equipment[e.type].name, this.saleValue(state, e));
    state.equipment.splice(state.equipment.indexOf(e), 1);
    return true;
  },
  maintenanceCost(state, plan) { return Math.round(state.equipment.reduce((t, e) => t + this.price(state, e.type), 0) * CT.data.maintenance[plan].rate); },
  appeal(state) { return state.equipment.filter(e => !e.broken).reduce((t, e) => t + (CT.data.equipment[e.type].appeal || 0), 0); },

  localPrice(state, price) { return Math.round(price * CT.clamp(CT.rules.state.town(state).fee / 350, 0.75, 1.25) * state.priceIndex / 5) * 5; },
  winter(state) { return [10, 11, 0, 1].includes(state.month % 12); },
  // How many of each service patients would use this month, before supplies run short.
  services(state, ch, visits) {
    const nurse = Math.min(1, CT.rules.team.support(state, ch, 'nurse')), K = CT.rules.skills;
    const price = p => Math.round(this.localPrice(state, p) * (1 + K.sum(state, 'prices')) / 5) * 5;
    const list = state.equipment.filter(e => !e.broken && CT.data.equipment[e.type].service).map(e => {
      const s = CT.data.equipment[e.type].service;
      return { name: s.name, supply: s.supply, price: price(s.price), count: visits * s.share * (1 + K.sum(state, 'services')) * (this.winter(state) && s.winter ? s.winter : 1) * (s.nurse ? 0.5 + 0.5 * nurse : 1) };
    });
    const inj = CT.data.supplies.injectables;
    list.push({ name: 'Injections', supply: 'injectables', price: price(inj.price), count: visits * inj.perVisit });
    return list;
  },

  // End of month: wear and breakdowns. Returns news lines.
  close(state, plan, use) {
    const news = [], m = CT.data.maintenance[plan];
    for (const e of state.equipment) {
      if (e.broken) continue;
      const info = CT.data.equipment[e.type];
      e.condition = Math.max(0, e.condition - info.wear * m.wear * (1 - CT.rules.skills.sum(state, 'wear')) * (0.6 + 0.6 * Math.min(use, 1.2)));
      const worn = 1 - e.condition / 100;
      if (CT.rules.random.next(state) < (0.003 + 0.26 * worn * worn) * m.risk) {
        e.broken = true;
        let text = `The ${info.name.charAt(0).toLowerCase() + info.name.slice(1)} broke down. Repairing it costs ${CT.money(this.repairCost(state, e))}.`;
        if (e.type === 'fridge') { const lost = CT.rules.stock.discard(state, 'vaccines'); if (lost) text += ` ${CT.money(lost)} of vaccines were lost.`; }
        news.push(text);
      }
    }
    return news;
  }
};
