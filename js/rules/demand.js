// How many people come, how many you can see, and how they feel about it.
CT.rules.demand = {
  RETURN_RATE: 0.27,     // visits a month per regular patient
  VISITS_PER_HOUR: 1.2,  // alone, each visit includes the phone, the paperwork and the cleaning
  REFERRALS: 0.014,      // new patients a month sent by each regular patient

  marketFee(state) { return Math.round(CT.rules.state.town(state).fee * state.priceIndex / 5) * 5; },
  mod(state, target) { return state.mods.filter(m => m.target === target).reduce((f, m) => f * m.factor, 1) * CT.rules.politics.factor(state, target) * (target === 'supplies' ? CT.rules.towns.fx(state, 'supplies') * (1 - Math.min(0.08, CT.rules.team.traits(state, 'supplies'))) : 1); },
  charged(state, ch) { return ch.fee * this.mod(state, 'fee') * CT.rules.local.fee(state, ch); },

  priceFactor(state, fee) {
    const t = CT.rules.state.town(state);
    return 2 / (1 + Math.exp(t.priceSense * (1 - CT.rules.skills.sum(state, 'price')) * (fee / (t.fee * state.priceIndex) - 1)));
  },

  // Expected visits before luck. `neutral` switches single causes off so the debrief can measure them.
  wanted(state, ch, neutral) {
    neutral = neutral || {};
    const c = CT.rules.state.country(state), t = CT.rules.state.town(state), d = CT.rules.state.difficulty(state), K = CT.rules.skills;
    const I = CT.rules.identity, known = k => neutral.focus ? 1 : I.fx(state, k), booked = k => neutral.booking ? 1 : I.bookingFx(state, ch, k);
    const price = neutral.price ? 1 : this.priceFactor(state, this.charged(state, ch) / known('worth'));
    const adverts = neutral.marketing ? 0 : t.marketing * (1 - Math.exp(-ch.marketing / (2600 * state.priceIndex))) * (1 + K.sum(state, 'adverts'));
    const aware = 0.42 + 0.0085 * state.reputation + adverts;
    const week = ch.days * ch.hours;
    const access = neutral.hours ? 1 : Math.min(1.06, 0.5 + 0.5 * week / 40) * (ch.days >= 6 ? 1.06 : 1);
    const site = neutral.premises ? 1 : c.premises[ch.premises].demand;
    const season = neutral.season ? 1 : c.season[state.month % 12] * CT.rules.towns.season(state);
    const all = neutral.mods ? 1 : this.mod(state, 'all');
    const fresh = neutral.mods ? 1 : this.mod(state, 'new');
    const L = CT.rules.local, pull = neutral.rival ? { new: 0, back: 0 } : L.pull(state, ch), now = neutral.local ? { new: 1, all: 1 } : { new: L.fx(state, ch, 'new'), all: L.fx(state, ch, 'all') };
    const team = neutral.team ? { rec: 0, nurse: 0, admin: 0, docs: 0 } : { admin: CT.rules.team.support(state, ch, 'administrator'), rec: CT.rules.team.support(state, ch, 'receptionist', true), nurse: CT.rules.team.support(state, ch, 'nurse', true), docs: 1 - Math.exp(-0.35 * CT.rules.team.doctorsWorking(state, ch).length) };   // more doctors: someone always has time, and each brings patients
    const appeal = neutral.equipment ? 0 : CT.rules.equipment.appeal(state);
    const space = CT.clamp(1 - state.panel / (t.municipality * 0.25), 0.2, 1);   // small towns run out of new people
    const words = state.panel * this.REFERRALS * (1 + K.sum(state, 'referrals')) * state.reputation / 60;
    const newcomers = (t.flow * CT.rules.growth.tier(state).flow * aware + words) * d.demand * price * access * site * season * all * fresh * (1 + 0.1 * team.rec + 0.16 * team.admin + 0.6 * team.docs) * (1 + appeal) * space * (1 + K.sum(state, 'newcomers')) * (neutral.team ? 1 : 1 + CT.rules.team.traits(state, 'new')) * (neutral.town ? 1 : CT.rules.towns.fx(state, 'new')) * now.new * now.all * (1 - pull.new) * known('new') * booked('new') * (neutral.works ? 1 : 1 + CT.rules.works.sum(state, 'new')) * (neutral.units ? 1 : 1 + CT.rules.units.sum(state, 'newcomers'));
    const returning = state.panel * this.RETURN_RATE * Math.sqrt(price) * Math.min(1, 0.6 + 0.4 * access) * season * all * (1 + 0.1 * team.rec) * (1 + 0.17 * team.nurse) * (1 + 0.3 * team.docs) * (neutral.town ? 1 : CT.rules.towns.fx(state, 'back')) * now.all * (1 - pull.back) * known('back') * booked('back') * (neutral.team ? 1 : CT.rules.crew.effects(state, ch).returning);
    return { newcomers, returning, total: newcomers + returning };
  },

  capacity(state, ch) {
    const tired = state.energy < 20 ? 0.7 : state.energy < 40 && !CT.rules.skills.sum(state, 'steady') ? 0.9 : 1;
    const speed = this.speed(state, ch), h = CT.rules.team.hours(state, ch);
    const own = ch.days * ch.hours * CT.rules.units.week(state, ch).own * tired * (CT.rules.equipment.has(state, 'exam') ? 1 : 0.6);
    const hired = CT.rules.team.doctorsWorking(state, ch).reduce((t, p) => t + h.worked * Math.min(1, CT.rules.team.strength(state, p) + 0.1) * CT.rules.team.presence(ch, p), 0);
    return Math.floor((own + hired) * 4.33 * speed * this.mod(state, 'capacity') * CT.rules.local.fx(state, ch, 'capacity') * CT.rules.identity.bookingFx(state, ch, 'capacity') * CT.rules.law.paperTime(state, ch) * CT.rules.crew.effects(state, ch).capacity * (1 - CT.rules.students.time(state, ch)) * CT.rules.law.openShare(state));
  },
  // Regular patients after a month: some leave, and some of the new ones stay.
  nextPanel(state, satisfaction, use, newSeen) {
    const keep = 0.12 + 0.0042 * satisfaction, leave = (0.055 + Math.max(0, 65 - satisfaction) * 0.0025 + Math.max(0, use - 1) * 0.08) * (1 - CT.rules.skills.sum(state, 'loyal')) * CT.rules.towns.fx(state, 'leave');
    return Math.max(0, state.panel * (1 - Math.min(0.5, leave)) + newSeen * keep);
  },
  // Visits an hour for each doctor.
  speed(state, ch) {
    const T = CT.rules.team;
    return this.VISITS_PER_HOUR + 0.4 * T.support(state, ch, 'receptionist') + 0.45 * T.support(state, ch, 'nurse') + (CT.rules.equipment.has(state, 'computer') ? CT.data.equipment.computer.speed : 0) + CT.rules.skills.sum(state, 'speed');
  },

  satisfaction(state, ch, use) {
    const c = CT.rules.state.country(state), s = state.skills, t = CT.rules.state.town(state);
    const ratio = this.charged(state, ch) / (t.fee * state.priceIndex);
    const docs = CT.rules.team.doctorsWorking(state, ch), clinical = docs.reduce((t, p) => t + p.skill, s.clinical) / (docs.length + 1);
    const others = state.staff.filter(p => p.role === 'receptionist' || p.role === 'nurse');
    const service = others.length ? others.reduce((t, p) => t + (p.skill - 3.5) * 1.1 + (p.morale - 55) * 0.08, 0) / Math.sqrt(others.length) : 0;
    const q = CT.rules.units.quality(state), units = q === null ? 0 : (q - 60) * 0.2 * Math.min(1, state.units.length / 3);
    return CT.clamp(units + CT.rules.crew.effects(state, ch).satisfaction + CT.rules.works.sum(state, 'satisfaction') + CT.rules.identity.mood(ch) + 48 + Math.min(6, CT.rules.team.traits(state, 'service')) + clinical * 2 + s.people * 2.2 + CT.rules.skills.sum(state, 'satisfaction') + service - (CT.rules.equipment.has(state, 'exam') ? 0 : 10) + c.premises[ch.premises].quality
      - Math.max(0, use - 0.85) * 60
      - Math.max(0, 45 - state.energy) * 0.5
      - Math.max(0, ratio - 1) * 30 + Math.max(0, 1 - ratio) * 8
      + ch.charity * 30, 5, 98);
  },

  energyChange(state, ch, use) {
    const week = ch.days * ch.hours, t = CT.rules.state.town(state), K = CT.rules.skills;
    const need = t.living * state.priceIndex;
    const short = Math.max(0, 1 - ch.pay / need);
    return 5 + (state.skills.resilience - 5) * 0.9
      - Math.max(0, week - 36) * 0.62 + Math.max(0, 36 - week) * 0.3
      - Math.max(0, Math.min(use, 1.5) - 0.8) * 42 * (1 - K.sum(state, 'boundaries')) - short * 15
      + 2 * CT.rules.team.support(state, ch, 'receptionist') + 1.5 * CT.rules.team.support(state, ch, 'nurse') + 3.5 * CT.rules.team.support(state, ch, 'administrator') - Math.min(6, state.staff.length) * 0.8 - Math.max(0, state.staff.length - 6) * 0.4
      + CT.rules.crew.effects(state, ch).energy + CT.rules.local.energy(state, ch) + CT.rules.identity.energy(state, ch) + CT.rules.works.sum(state, 'energy') + CT.rules.units.week(state, ch).energy - CT.rules.units.yours(state).length * 0.9 - (state.units.length - CT.rules.units.yours(state).length) * 0.25 - (state.project ? 1.5 : 0) + state.students.length * CT.rules.students.style(state, ch).energy
      + (ch.pay > need * 1.5 ? 2 : 0) + K.sum(state, 'recovery') + (state.staff.length > 1 ? K.sum(state, 'selfrun') : 0);
  },

  // What caused this month's visits, in visits gained or lost against a neutral choice.
  drivers(state, ch, actualWanted, seen, share) {
    const base = this.wanted(state, ch).total, out = [];
    const add = (id, label, text, n) => { n = Math.round(n); if (Math.abs(n) >= 2) out.push({ id, label, text, visits: n }); };
    const fee = this.charged(state, ch), market = this.marketFee(state), gap = Math.round((fee / market - 1) * 100);
    add('price', 'Your fee', `${CT.money(fee)} is ${Math.abs(gap)}% ${gap > 0 ? 'above' : 'below'} the usual local fee of ${CT.money(market)}.`, base - this.wanted(state, ch, { price: 1 }).total);
    add('marketing', 'Marketing', `You spent ${CT.money(ch.marketing)}. New patients this month also come back later.`, base - this.wanted(state, ch, { marketing: 1 }).total);
    add('hours', 'Opening hours', `You opened ${ch.days * ch.hours} hours a week, compared with a normal 40.`, base - this.wanted(state, ch, { hours: 1 }).total);
    add('premises', 'Premises', `Compared with an ordinary local.`, base - this.wanted(state, ch, { premises: 1 }).total);
    add('team', 'Your team', 'Bookings, reminders, follow-up and company agreements.', base - this.wanted(state, ch, { team: 1 }).total);
    add('equipment', 'Your equipment', 'Patients who come because of what you can offer.', base - this.wanted(state, ch, { equipment: 1 }).total);
    add('units', 'Your departments', 'People who come for a department and stay as your patients.', base - this.wanted(state, ch, { units: 1 }).total);
    add('town', CT.rules.state.town(state).name, CT.rules.towns.traits(CT.rules.state.town(state)).filter(t => t.fx.new || t.fx.back).map(t => t.name).join(', ') + '.', base - this.wanted(state, ch, { town: 1 }).total);
    if (CT.rules.identity.kind(state)) add('focus', 'What you are known for', `Your name for ${CT.rules.identity.kind(state).short}.`, base - this.wanted(state, ch, { focus: 1 }).total);
    add('works', 'What you built for the town', 'People find you through it.', base - this.wanted(state, ch, { works: 1 }).total);
    add('booking', 'How patients book', CT.rules.identity.booking(ch).name + '.', base - this.wanted(state, ch, { booking: 1 }).total);
    if (CT.rules.local.now(state)) add('local', CT.rules.local.now(state).name, `Your answer: ${CT.rules.local.stance(state, ch).label.toLowerCase()}.`, base - this.wanted(state, ch, { local: 1 }).total);
    if (state.rival) add('rival', state.rival.name, 'Patients who went to your competitor.', base - this.wanted(state, ch, { rival: 1 }).total);
    add('season', 'Time of year', `Outside your control, but predictable.`, base - this.wanted(state, ch, { season: 1 }).total);
    const names = [...new Set([...state.mods.filter(m => m.target === 'new' || m.target === 'all').map(m => m.label), ...state.politics.policies.filter(p => { const f = CT.rules.politics.policy(p.id).f; return f.new || f.all; }).map(p => CT.rules.politics.policy(p.id).name)])];
    add('mods', 'Recent events', names.join(', ') + '.', base - this.wanted(state, ch, { mods: 1 }).total);
    if (share < 1) add('closed', 'Suspended by inspectors', share ? 'You could open for only half of the month.' : 'The clinic stayed closed.', -base * (1 - share));
    add('luck', 'Luck', 'Random variation. Do not take credit or blame for this part.', actualWanted - base * share);
    add('turned', 'Turned away', 'People wanted to come and you had no time left.', seen - actualWanted);
    return out.sort((a, b) => Math.abs(b.visits) - Math.abs(a.visits));
  }
};
