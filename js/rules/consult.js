// Patients you see yourself: picks a case, runs the visit, and turns your choices into an outcome.
CT.rules.consult = {
  LEVELS: ['home', 'appointment', 'emergency', 'ambulance'],
  byId(id) { return CT.data.cases.find(c => c.id === id); },
  current(state) { return this.byId(state.consult.id); },
  blank() { return { risk: 0, finalWarning: false, good: 0, total: 0, harmed: 0, seen: {}, last: '', claims: [] }; },

  // Chooses this month's patient, or null, but never null twice in a row. Cases repeat only after you have met the others in season.
  open(state) {
    const D = CT.data.consult, r = () => CT.rules.random.next(state), pick = a => a[Math.floor(r() * a.length)];
    const last = state.history[state.history.length - 1];
    if (last && last.consult && r() > D.chance) return null;
    const log = state.cases;
    let pool = CT.data.cases.filter(c => (!c.when || c.when(state)) && c.group !== log.last);
    if (state.month === 0) pool = pool.filter(c => D.firstCases.includes(c.id));
    const least = Math.min(...pool.map(c => log.seen[c.id] || 0));
    pool = pool.filter(c => (log.seen[c.id] || 0) === least);
    const weight = c => typeof c.weight === 'function' ? c.weight(state) : c.weight;
    let roll = r() * pool.reduce((t, c) => t + weight(c), 0), c = pool[pool.length - 1];
    for (const x of pool) { roll -= weight(x); if (roll <= 0) { c = x; break; } }
    log.seen[c.id] = (log.seen[c.id] || 0) + 1; log.last = c.group;
    const sex = c.sex || (r() < 0.5 ? 'F' : 'M');
    return {
      id: c.id, name: `${pick(D.names[sex])} ${pick(D.names.last)}`, sex, age: c.ages[0] + Math.floor(r() * (c.ages[1] - c.ages[0] + 1)),
      allergy: !!c.allergy && r() < D.allergyChance, purse: Math.round(pick(D.purses) * state.priceIndex / 10) * 10,
      asked: [], examined: [], tested: [], drugs: [], advice: [], dx: '', alts: [], place: '', extra: 0, hint: false,
      spent: 0, earned: 0, outside: false, done: false, how: '', review: null
    };
  },

  // Fills in the patient's name and pronouns.
  text(p, str) {
    const f = p.sex === 'F', first = p.name.split(' ')[0];
    const map = { name: first, age: p.age, he: f ? 'she' : 'he', He: f ? 'She' : 'He', him: f ? 'her' : 'him', his: f ? 'her' : 'his', His: f ? 'Her' : 'His' };
    return String(str).replace(/\{(name|age|he|He|him|his|His)\}/g, (_, k) => map[k]);
  },

  questions(p) { return Object.keys(CT.data.consult.questions).filter(k => k !== 'cycle' || p.sex === 'F' && p.age >= 12 && p.age <= 50); },
  tests(p) { return Object.keys(CT.data.consult.tests).filter(k => !CT.data.consult.tests[k].sex || p.sex === CT.data.consult.tests[k].sex && p.age >= 12 && p.age <= 50); },
  answer(p, k) {
    const c = this.byId(p.id);
    if (k === 'meds' && p.allergy) return c.voice ? 'Careful with penicillin. The last time {he} had hives, and {his} lips swelled up.' : 'I take nothing. But penicillin gave me hives, and my lips swelled up.';
    return c.q[k] || CT.data.consult.questions[k].plain[c.voice];
  },
  finding(p, k) { return this.byId(p.id).e[k] || CT.data.consult.exams[k].plain; },
  result(p, k) { return this.byId(p.id).t[k] || CT.data.consult.tests[k].plain; },

  budget(state) { return CT.data.consult.minutes + state.skills.clinical + (this.nurse(state) ? 2 : 0); },
  nurse(state) { return state.staff.some(x => x.role === 'nurse' && !x.off); },
  colleague(state) { return state.staff.filter(x => x.role === 'doctor' && !x.off).sort((a, b) => b.skill - a.skill)[0]; },
  // Whether a test can be done here right now.
  here(state, k) {
    const t = CT.data.consult.tests[k];
    return !!t.own && CT.rules.equipment.has(state, t.own) && (!t.supply || state.consult.tested.includes(k) || CT.rules.stock.onHand(state, t.supply) > 0);
  },
  price(state, k) { return CT.rules.equipment.localPrice(state, CT.data.consult.tests[k].price); },
  used(state, p) {
    const D = CT.data.consult, sum = (list, set) => list.reduce((t, k) => t + set[k].minutes, 0);
    return sum(p.asked, D.questions) + sum(p.examined, D.exams) + sum(p.advice, D.advice) + p.tested.length + p.extra;
  },

  busy(state) { return state.phase === 'consult' && state.consult && !state.consult.done; },
  ask(state, k) { const p = state.consult; if (this.busy(state) && this.questions(p).includes(k) && !p.asked.includes(k)) p.asked.push(k); },
  examine(state, k) { const p = state.consult; if (this.busy(state) && Object.hasOwn(CT.data.consult.exams, k) && !p.examined.includes(k)) p.examined.push(k); },
  // The patient pays for each test. Yours bring income, and the others go to an outside laboratory.
  test(state, k) {
    const p = state.consult;
    if (!this.busy(state) || !this.tests(p).includes(k) || p.tested.includes(k)) return;
    const t = CT.data.consult.tests[k], here = this.here(state, k), cost = this.price(state, k);
    if (here) {
      if (t.supply) CT.rules.stock.take(state, t.supply, 1);
      p.earned += CT.rules.finance.post(state, 'income', `${t.label} for ${p.name}`, cost);
    } else if (!t.quick) p.outside = true;
    p.spent += cost;
    p.tested.push(k);
  },
  consultColleague(state) { const p = state.consult; if (this.busy(state) && !p.hint && this.colleague(state)) { p.hint = true; p.extra += 3; } },
  toggle(state, list, k, max) {
    const p = state.consult, sets = { drugs: CT.data.consult.drugs, advice: CT.data.consult.advice, alts: CT.data.consult.diagnoses[this.current(state).group] };
    if (!this.busy(state) || !sets[list] || !Object.hasOwn(sets[list], k)) return;
    if (p[list].includes(k)) p[list] = p[list].filter(x => x !== k);
    else if (!max || p[list].length < max) p[list].push(k);
  },

  // What is still missing before you can finish, or ''.
  missing(p) {
    if (!p.asked.length && !p.examined.length) return 'Talk to the patient or examine them first.';
    if (!p.dx) return 'Choose your working diagnosis.';
    if (!p.place) return 'Decide where the patient goes next.';
    return '';
  },

  // Judges the visit. Changes nothing, so it can be tested on its own.
  judge(state, p) {
    const c = this.byId(p.id), D = CT.data.consult, level = this.LEVELS.indexOf(p.place), urgent = c.need >= 2, stay = level < 2;
    const text = s => this.text(p, s), reasons = [], notes = [], has = k => p.drugs.includes(k);
    let harm = 0, failed = false;   // failed: the illness itself went untreated or was sent to the wrong place
    const hurt = (n, why, fail) => { harm = Math.max(harm, n); if (fail) failed = true; reasons.push({ harm: n, text: text(why) }); };
    const must = p.allergy && c.mustAllergic ? c.mustAllergic : c.must;
    const met = must.map(g => g.some(has)), covered = must.map((g, i) => met[i] || (c.covers || []).some(has));
    const treated = covered.every(Boolean) || c.mustOrPlace !== undefined && level >= c.mustOrPlace;
    const net = (p.advice.includes('warn') ? 1 : 0) + (p.advice.includes('follow') ? 1 : 0);

    // Level of care
    if (urgent && stay) hurt(c.stakes, '{name} needed a hospital that same day.', true);
    else if (c.need === 3 && level === 2) hurt(1, 'You sent {name} without an ambulance. Nobody could help on the way.');
    else if (level < c.need) hurt(p.advice.includes('follow') ? 1 : c.stakes, '{name} needed specialist care within days.', true);
    // Treatment
    if (!treated && !(urgent && stay)) {
      if (urgent) hurt(c.missReferred || 1, `One treatment could not wait for the hospital: ${must.map(g => g.map(k => D.drugs[k].label.toLowerCase()).join(' or ')).join(', and ')}.`);
      else if (stay) hurt(Math.max(1, (c.miss || c.stakes) - (net === 2 ? 1 : 0)), 'The illness went on without the treatment it needed.' + (net === 2 && c.stakes > 1 ? ' Your follow-up visit caught it early.' : ''), true);
    }
    for (const k of p.drugs) if (c.bad[k]) hurt(c.bad[k][0], c.bad[k][1]);
    if (p.allergy) {
      for (const k of ['penicillin', 'amoxclav']) if (has(k)) hurt(2, `{name} is allergic to penicillin, and has a severe reaction.${p.asked.includes('meds') ? '' : ' You did not ask about allergies.'}`);
      if (has('cephalexin')) hurt(1, 'After hives and swelling with penicillin, a first-generation cephalosporin was a gamble. The hives came back.');
    }
    // Time and money
    if (urgent && p.outside && !(c.startNow && treated)) hurt(Math.min(c.stakes, harm + 1), 'You sent {name} to an outside laboratory first. Those hours mattered.');
    if (!urgent && stay && p.spent > p.purse && must.length && treated) hurt(1, `The tests cost ${CT.money(p.spent)}, and {name} could afford about ${CT.money(p.purse)}. There was not enough left for the full treatment.`);
    // Advice that changes the outcome
    if (c.adviceHarm && !p.advice.includes(c.adviceHarm) && level <= c.max && harm < 2) hurt(c.stakes, c.adviceText);

    // Points, for learning
    const share = (list, chosen) => list.length ? list.filter(k => chosen.includes(k)).length / list.length : 1;
    const needed = c.test.filter(k => !D.tests[k].own || D.tests[k].quick || !urgent || CT.rules.equipment.has(state, D.tests[k].own) || p.tested.includes(k));
    const waste = p.tested.filter(k => !c.test.includes(k) && !c.fine.includes(k));
    const useless = p.drugs.filter(k => !must.flat().includes(k) && !c.ok.includes(k) && !(c.covers || []).includes(k) && !c.bad[k]);
    const nice = (c.nice || []).every(has), best = met.every(Boolean) || c.mustOrPlace !== undefined && level >= c.mustOrPlace;
    const bad = p.drugs.some(k => c.bad[k]) || p.allergy && ['penicillin', 'amoxclav', 'cephalexin'].some(has);
    const parts = {
      interview: Math.round(20 * share(c.ask, p.asked)), exam: Math.round(15 * share(c.look, p.examined)),
      tests: Math.max(0, Math.round(15 * share(needed, p.tested)) - 5 * waste.length - (urgent && p.outside ? 8 : 0)),
      diagnosis: (p.dx === c.dx ? 15 : c.alts.includes(p.dx) ? 4 : 0) + (p.alts.some(k => c.alts.includes(k) || k === c.dx) ? 5 : 0),
      treatment: Math.max(0, (treated ? best ? 14 : 9 : 0) + (nice ? 1 : 0) - 5 * useless.length - (bad ? 10 : 0)),
      safety: Math.max(0, Math.round(9 * (level >= c.need && level <= c.max ? 1 : level > c.max ? 0.4 : 0)) + Math.round(6 * share(c.advise, p.advice)))
    };
    if (level > c.max) notes.push(text(level >= 2 ? '{name} spends nine hours in the emergency department, and is sent home. It was safe, and it was not needed.' : '{name} waits weeks for an appointment that was not needed.'));
    if (useless.some(k => D.drugs[k].antibiotic) && !must.length) notes.push('The antibiotic was not needed. It did nothing for the illness, and it helps resistant bacteria in your town.');
    // The clinical record: what the norm asks for, in short.
    const record = p.examined.includes('vitals') && p.examined.length >= 2 && p.asked.length >= 3 && p.advice.length > 0 || urgent && level >= 2 && p.examined.includes('vitals') && p.asked.length >= 2;
    return {
      harm, failed, reasons: reasons.sort((a, b) => b.harm - a.harm), notes, parts, record, useless, waste, needed, nice, treated,
      missingTests: needed.filter(k => !p.tested.includes(k)), missedAsk: c.ask.filter(k => !p.asked.includes(k)), missedLook: c.look.filter(k => !p.examined.includes(k)),
      missedAdvice: c.advise.filter(k => !p.advice.includes(k)), score: Object.values(parts).reduce((a, b) => a + b, 0)
    };
  },

  finish(state) {
    const p = state.consult;
    if (!this.busy(state) || this.missing(p)) return;
    const j = this.judge(state, p), D = CT.data.consult, over = Math.max(0, this.used(state, p) - this.budget(state));
    const fx = { rep: D.harm[j.harm].rep || (j.score >= 80 ? 2 : j.score >= 60 ? 1 : 0), energy: 0 };
    p.how = 'seen';
    if (p.asked.includes('worry') && !j.harm) fx.rep++;
    if (over) { fx.energy -= Math.ceil(over / 5); j.notes.push(`The visit ran ${over} minutes late, and the waiting room noticed.`); if (over > 10) fx.rep--; }
    if (j.harm >= 2) fx.energy -= 4;
    state.cases.total++;
    if (j.score >= 80 && !j.harm) {
      state.cases.good++; state.cases.risk = Math.max(0, state.cases.risk - 2);
      if (state.cases.good % 6 === 0 && state.skills.clinical < 10) { state.skills.clinical++; j.notes.push(`Six more good consults. Your clinical skill is now ${state.skills.clinical}.`); }
    }
    this.close(state, j, fx);
  },

  // Someone else sees the patient: a colleague in your clinic, or another clinic.
  handOver(state) {
    const p = state.consult, c = this.current(state), d = this.colleague(state);
    if (!this.busy(state) || !d) return;
    const miss = CT.rules.random.next(state) < Math.max(0.03, 0.3 - 0.03 * d.skill) * (d.burnout > 60 ? 1.5 : 1), harm = miss ? Math.min(2, c.stakes) : 0;
    p.how = 'colleague'; p.by = d.name;
    this.close(state, { harm, reasons: harm ? [{ harm, text: `${d.name} missed the diagnosis. You are responsible for the clinic, so it is your problem too.` }] : [], notes: [], parts: null, record: true, score: null }, { rep: CT.data.consult.harm[harm].rep, energy: 0 });
  },
  sendAway(state) {
    const p = state.consult;
    if (!this.busy(state)) return;
    p.how = 'away';
    this.close(state, { harm: 0, reasons: [], notes: ['Another clinic sees the patient. You will not know how it ended.'], parts: null, record: true, score: null }, { rep: -1, energy: 0 });
  },

  close(state, j, fx) {
    const p = state.consult, D = CT.data.consult, log = state.cases, h = D.harm[j.harm];
    j.effects = CT.rules.events.apply(state, { title: p.name }, fx);
    if (j.harm >= 2) log.harmed++;
    log.risk += h.risk * (j.record ? 1 : 1.25);
    // The case cannot end the run before a final warning has been shown.
    if (log.risk >= D.risk.end && !log.finalWarning) log.risk = D.risk.end - 1;
    log.risk = CT.clamp(log.risk, 0, D.risk.end);
    if (h.risk) j.effects.push(`Legal risk +${Math.round(h.risk * (j.record ? 1 : 1.25))}`);
    if (h.claim) {
      const chance = h.complain + (j.record ? 0 : 0.15) - (p.advice.includes('explain') ? 0.1 : 0) - state.skills.people * 0.015;
      if (CT.rules.random.next(state) < chance) {
        log.claims.push({ month: state.month + 2 + Math.floor(CT.rules.random.next(state) * 8), name: p.name, title: this.text(p, this.byId(p.id).title), harm: j.harm, record: j.record, amount: h.claim });
      }
    }
    p.review = j; p.done = true;
    if (log.risk >= D.risk.end) state.ended = { type: 'malpractice', month: state.month };
  },
  leave(state) {
    if (state.phase !== 'consult' || !state.consult.done) return;
    state.phase = state.ended ? 'over' : 'plan';
    if (!state.ended && state.month) this.warn(state);
  },

  // Refreshes the warnings, and remembers that a final one about legal risk has been shown.
  warn(state) {
    state.warnings = CT.rules.warnings.check(state);
    state.cases.finalWarning = state.warnings.some(w => w.id === 'legal' && w.level === 'final');
  },

  // The next complaint about one of your own patients that is due.
  claimDue(state) { return state.cases.claims.find(x => x.month <= state.month); },
  settle(state) { const x = this.claimDue(state); if (x) state.cases.claims.splice(state.cases.claims.indexOf(x), 1); return x; }
};
