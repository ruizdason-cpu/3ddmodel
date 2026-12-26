// Works for the town. state.works [{ id, town, name, since, left }]. left 0 means open.
CT.rules.works = {
  info(w) { return CT.data.works[w.id]; },
  here(state) { return state.works.filter(w => w.town === state.config.town); },
  active(state) { return this.here(state).filter(w => w.left <= 0); },
  building(state) { return state.works.find(w => w.left > 0) || null; },
  sum(state, key) { return this.active(state).reduce((t, w) => t + (this.info(w).fx[key] || 0), 0); },
  cost(state, id) { return Math.round(CT.data.works[id].cost * state.priceIndex * (1 - CT.rules.skills.sum(state, 'project')) / 1000) * 1000; },
  keep(state) { return this.active(state).reduce((t, w) => t + this.info(w).keep, 0) * state.priceIndex; },
  blocked(state, id) {
    const d = CT.data.works[id];
    if (this.here(state).some(w => w.id === id)) return 'Done.';
    if (state.tier < d.tier) return `From the ${CT.rules.growth.data(d.tier).name.toLowerCase()} on.`;
    if (this.building(state)) return 'One work at a time.';
    if (state.cash < this.cost(state, id)) return `You have ${CT.money(state.cash)}.`;
    return '';
  },
  start(state, id, name) {
    if (state.phase !== 'plan' || !Object.hasOwn(CT.data.works, id) || this.blocked(state, id)) return false;
    CT.rules.finance.post(state, 'expansion', 'For the town: ' + CT.data.works[id].name.toLowerCase(), -this.cost(state, id));
    state.works.push({ id, town: state.config.town, name: String(name || '').trim().slice(0, 40), since: state.month, left: CT.data.works[id].months });
    return true;
  },
  title(w) { return this.info(w).name + (w.name ? `, named after ${w.name}` : ''); },
  // Start of a month.
  open(state) {
    const w = this.building(state);
    if (!w || --w.left > 0) return;
    const d = this.info(w);
    state.reputation = Math.min(100, state.reputation + 2);
    const xp = CT.rules.skills.earn(state, 20 + d.tier * 15);
    CT.rules.growth.mark(state, 'For the town: ' + this.title(w).toLowerCase().replace(w.name.toLowerCase(), w.name));
    state.notices.push(`${this.title(w)}: finished. ${d.opened} Reputation +2, experience +${xp}.`);
  }
};
