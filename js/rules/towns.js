// What the town itself does to the clinic: the traits in js/data/town-traits.js.
CT.rules.towns = {
  traits(town) { return town.traits.map(id => CT.data.townTraits[id]); },
  fx(state, key) { return this.traits(CT.rules.state.town(state)).reduce((f, t) => f * (t.fx[key] || 1), 1); },
  season(state) { return this.traits(CT.rules.state.town(state)).reduce((f, t) => f + (t.season ? t.season[state.month % 12] : 0), 1); }
};
