// What the mentor says this month. state.guide { on, told: { adviceId: month }, tip }.
CT.rules.guide = {
  blank() { return { on: true, told: {}, tip: null }; },
  // Start of a month: the first advice that applies and was not given lately.
  open(state) {
    const G = CT.data.guide, g = state.guide, last = state.history[state.history.length - 1];
    g.tip = null;
    if (!g.on || state.month < G.months.length || !last || !last.result) return;
    const a = G.advice.find(x => (g.told[x.id] === undefined || state.month - g.told[x.id] >= G.every) && x.when(state, last));
    if (a) { g.tip = a.id; g.told[a.id] = state.month; }
  },
  // { say, steps } in the first months, { say, view, at } later, or null.
  now(state) {
    const G = CT.data.guide, g = state.guide;
    if (!g.on || state.phase !== 'plan') return null;
    return G.months[state.month] || G.advice.find(a => a.id === g.tip) || null;
  }
};
