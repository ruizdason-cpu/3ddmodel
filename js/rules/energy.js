// Your energy: what a month takes and gives, and what happens when nothing is left.
CT.rules.energy = {
  // How much slower tiredness makes you.
  slow(state) { return state.energy < 20 ? 0.7 : state.energy < 40 && !CT.rules.skills.sum(state, 'steady') ? 0.9 : 1; },
  // use: patients who want to come, against your capacity. It is measured against a rested doctor, so being tired does not tire you more.
  parts(state, ch, use) {
    const D = CT.data.energy, K = CT.rules.skills, T = CT.rules.team, I = CT.rules.identity, U = CT.rules.units, full = use * this.slow(state), week = ch.days * ch.hours;
    const work = week * (D.idle + (1 - D.idle) * Math.min(1, full)) / (D.idle + (1 - D.idle) * D.busy), need = CT.rules.state.town(state).living * state.priceIndex, n = state.staff.length, yours = U.yours(state).length, crew = CT.rules.crew.effects(state, ch).energy;
    return [
      ['Rest and resilience', D.rest + (state.skills.resilience - 5) * D.resilience + K.sum(state, 'recovery')],
      [`${week} hours a week${full >= 0.95 ? ', all of them full' : ''}`, Math.max(0, D.week - work) * D.spare - Math.max(0, work - D.week) * D.hour],
      ['More patients than you can see', -Math.min(1, Math.max(0, full - 1) / D.queueFull) * D.queue * (1 - K.sum(state, 'boundaries'))],
      [ch.pay < need ? 'Too little pay to live on' : 'Paying yourself well', ch.pay > need * 1.5 ? D.wellPaid : -Math.max(0, 1 - ch.pay / need) * D.pay],
      ['Running your team', 2 * T.support(state, ch, 'receptionist') + 1.5 * T.support(state, ch, 'nurse') + 3.5 * T.support(state, ch, 'administrator') - Math.min(6, n) * 0.8 - Math.max(0, n - 6) * 0.4 + (n > 1 ? K.sum(state, 'selfrun') : 0)],
      [crew < 0 ? 'Too few people for the work' : 'A team that works together', crew],
      ['Departments and building work', U.week(state, ch).energy - yours * 0.9 - (state.units.length - yours) * 0.25 - (state.project ? 1.5 : 0)],
      ['Teaching students', state.students.length * CT.rules.students.style(state, ch).energy],
      ['Bookings and what you are known for', I.energy(state, ch)],
      ['Your answers to what happens in town', CT.rules.local.energy(state, ch)],
      ['What you built for the town', CT.rules.works.sum(state, 'energy')]
    ].map(([label, x]) => ({ label, n: x || 0 }));
  },
  change(state, ch, use) { return this.parts(state, ch, use).reduce((t, p) => t + p.n, 0); },
  // The parts worth showing, largest first.
  main(parts, most) { return parts.filter(p => Math.abs(p.n) >= 0.5).sort((a, b) => Math.abs(b.n) - Math.abs(a.n)).slice(0, most); },
  // The end of this month, if it goes as expected.
  forecast(state) {
    const D = CT.rules.demand, ch = state.choices, cap = D.capacity(state, ch), parts = this.parts(state, ch, cap ? D.wanted(state, ch).total * CT.rules.law.openShare(state) / cap : 0);
    return { parts, end: CT.clamp(state.energy + parts.reduce((t, p) => t + p.n, 0), 0, 100) };
  },

  // At the end of a month with nothing left. Returns the news, or null.
  collapse(state, ch, parts) {
    const C = CT.data.energy.collapse;
    if (state.energy > C.at) return null;
    const again = state.history.slice(-C.within).some(r => r.result.ill), t = C.times[again ? 1 : 0], mine = 1 / (1 + CT.rules.team.doctorsWorking(state, ch).length), closed = t.closed * mine;
    const why = this.main(parts.filter(p => p.n < 0), 2).map(p => p.label.toLowerCase());
    state.energy = C.back;
    state.panel *= 1 - t.regulars * mine;
    state.reputation = Math.max(0, state.reputation - t.rep * mine);
    const bill = -CT.rules.finance.post(state, 'event', 'Your own medical care', -CT.rules.state.town(state).living * state.priceIndex * t.bill);
    state.mods.push({ label: 'You were ill', target: 'capacity', factor: 1 - closed, months: 1 }, { label: 'You were ill', target: 'all', factor: 1 - closed * 0.8, months: 1 });
    return `You collapsed from exhaustion${again ? ' for the second time in a year' : ''}. ${why.length ? `What wore you down most: ${why.join(', and ')}. ` : ''}Your care cost ${CT.money(bill)}, and some regular patients have gone elsewhere. ${mine < 1 ? 'Your colleagues keep the clinic open next month, but your own patients must wait' : again ? 'The clinic will be closed for most of next month' : 'The clinic will be closed for half of next month'}.`;
  }
};
