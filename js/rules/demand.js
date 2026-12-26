// How many people come, how many you can see, and how they feel about it.
CT.rules.demand = {
  RETURN_RATE: 0.27,     // visits a month per regular patient
  VISITS_PER_HOUR: 2,    // you have no staff yet, so each visit includes the paperwork

  marketFee(state) { return Math.round(CT.rules.state.town(state).fee * state.priceIndex / 5) * 5; },
  mod(state, target) { return state.mods.filter(m => m.target === target).reduce((f, m) => f * m.factor, 1); },
  charged(state, ch) { return ch.fee * this.mod(state, 'fee'); },

  priceFactor(state, fee) {
    const t = CT.rules.state.town(state);
    return 2 / (1 + Math.exp(t.priceSense * (fee / (t.fee * state.priceIndex) - 1)));
  },

  // Expected visits before luck. `neutral` switches single causes off so the debrief can measure them.
  wanted(state, ch, neutral) {
    neutral = neutral || {};
    const c = CT.data.countries.MX, t = CT.rules.state.town(state), d = CT.rules.state.difficulty(state);
    const price = neutral.price ? 1 : this.priceFactor(state, this.charged(state, ch));
    const adverts = neutral.marketing ? 0 : t.marketing * (1 - Math.exp(-ch.marketing / (2600 * state.priceIndex)));
    const aware = 0.42 + 0.0085 * state.reputation + adverts;
    const week = ch.days * ch.hours;
    const access = neutral.hours ? 1 : Math.min(1.06, 0.5 + 0.5 * week / 40) * (ch.days >= 6 ? 1.06 : 1);
    const site = neutral.premises ? 1 : c.premises[ch.premises].demand;
    const season = neutral.season ? 1 : c.season[state.month % 12];
    const all = neutral.mods ? 1 : this.mod(state, 'all');
    const fresh = neutral.mods ? 1 : this.mod(state, 'new');
    const newcomers = t.flow * d.demand * aware * price * access * site * season * all * fresh;
    const returning = state.panel * this.RETURN_RATE * Math.sqrt(price) * Math.min(1, 0.6 + 0.4 * access) * season * all;
    return { newcomers, returning, total: newcomers + returning };
  },

  capacity(state, ch) {
    const tired = state.energy < 20 ? 0.7 : state.energy < 40 ? 0.9 : 1;
    return Math.floor(ch.days * ch.hours * 4.33 * this.VISITS_PER_HOUR * tired * this.mod(state, 'capacity'));
  },

  satisfaction(state, ch, use) {
    const c = CT.data.countries.MX, s = state.skills, t = CT.rules.state.town(state);
    const ratio = this.charged(state, ch) / (t.fee * state.priceIndex);
    return CT.clamp(48 + s.clinical * 2 + s.people * 2.2 + c.premises[ch.premises].quality
      - Math.max(0, use - 0.85) * 60
      - Math.max(0, 45 - state.energy) * 0.5
      - Math.max(0, ratio - 1) * 30 + Math.max(0, 1 - ratio) * 8
      + ch.charity * 30, 5, 98);
  },

  energyChange(state, ch, use) {
    const week = ch.days * ch.hours, t = CT.rules.state.town(state);
    const need = t.living * state.priceIndex;
    const short = Math.max(0, 1 - ch.pay / need);
    return 5 + (state.skills.resilience - 5) * 0.9
      - Math.max(0, week - 36) * 0.62 + Math.max(0, 36 - week) * 0.3
      - Math.max(0, use - 0.8) * 25 - short * 15
      + (ch.pay > need * 1.5 ? 2 : 0);
  },

  // What caused this month's visits, in visits gained or lost against a neutral choice.
  drivers(state, ch, actualWanted, seen) {
    const base = this.wanted(state, ch).total, out = [];
    const add = (id, label, text, n) => { n = Math.round(n); if (Math.abs(n) >= 2) out.push({ id, label, text, visits: n }); };
    const fee = this.charged(state, ch), market = this.marketFee(state), gap = Math.round((fee / market - 1) * 100);
    add('price', 'Your fee', `${CT.money(fee)} is ${Math.abs(gap)}% ${gap > 0 ? 'above' : 'below'} the usual local fee of ${CT.money(market)}.`, base - this.wanted(state, ch, { price: 1 }).total);
    add('marketing', 'Marketing', `You spent ${CT.money(ch.marketing)}. New patients this month also come back later.`, base - this.wanted(state, ch, { marketing: 1 }).total);
    add('hours', 'Opening hours', `You opened ${ch.days * ch.hours} hours a week, compared with a normal 40.`, base - this.wanted(state, ch, { hours: 1 }).total);
    add('premises', 'Premises', `Compared with an ordinary local.`, base - this.wanted(state, ch, { premises: 1 }).total);
    add('season', 'Time of year', `Outside your control, but predictable.`, base - this.wanted(state, ch, { season: 1 }).total);
    const names = [...new Set(state.mods.filter(m => m.target === 'new' || m.target === 'all').map(m => m.label))];
    add('mods', 'Recent events', names.join(', ') + '.', base - this.wanted(state, ch, { mods: 1 }).total);
    add('luck', 'Luck', 'Random variation. Do not take credit or blame for this part.', actualWanted - base);
    add('turned', 'Turned away', 'People wanted to come and you had no time left.', seen - actualWanted);
    return out.sort((a, b) => Math.abs(b.visits) - Math.abs(a.visits));
  }
};
