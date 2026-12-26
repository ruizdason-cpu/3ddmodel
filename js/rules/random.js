// Seeded random numbers stored in the save, so a loaded run continues exactly as it would have.
CT.rules.random = {
  next(state) {
    state.rng = (state.rng + 0x6D2B79F5) | 0;
    let t = Math.imul(state.rng ^ (state.rng >>> 15), 1 | state.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  // Roughly bell-shaped, from -1 to 1.
  spread(state) { return (this.next(state) + this.next(state) + this.next(state)) / 1.5 - 1; }
};
