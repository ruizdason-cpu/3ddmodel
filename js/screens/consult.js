// The consult: interview, examine, test, diagnose and treat. Then the review.
CT.screens.consult = {
  // On the planning screen, before the visit.
  waiting(s) {
    const u = CT.ui, R = CT.rules.consult, p = s.consult, c = R.current(s), X = CT.data.xp, t = str => u.terms(R.text(p, str)), begun = p.asked.length || p.examined.length;
    return `<section class="patient"><h2>${t(c.title)}</h2><p><b>${u.esc(p.name)}</b>, ${u.num(p.age)} ${p.age === 1 ? 'year' : 'years'} old</p><blockquote><p>“${t(c.says)}”</p></blockquote>
      <p>This is the only patient who needs you this month. See them yourself to earn ${X.visit} to ${CT.rules.skills.best()} experience and build your name. A bad visit costs reputation, and usually a regular patient.</p>
      <p class="hint">Simulated, it earns no experience and leaves your reputation as it is. You give up ${CT.pct(CT.data.consult.handover)} of this month's consult fees${this.price(s)}. The same happens if you run the month without seeing the patient.</p>
      <div class="row"><button type="button" class="go" data-act="c-see">${begun ? 'Continue the visit' : 'See the patient yourself'}</button><button type="button" class="plain" data-act="c-sim">Simulate it now</button></div></section>`;
  },

  // What simulating costs at today's choices, once there is something to go by.
  price(s) {
    const D = CT.rules.demand, ch = s.choices, n = Math.min(D.wanted(s, ch).total, D.capacity(s, ch)), cost = Math.round(n * D.charged(s, ch) * (1 - ch.charity) * CT.data.consult.handover / 100) * 100;
    return cost && s.history.length ? `, about ${CT.money(cost)}` : '';
  },

  render(s) {
    const u = CT.ui, R = CT.rules.consult, p = s.consult, c = R.current(s), D = CT.data.consult, t = str => u.terms(R.text(p, str));
    if (p.done) return this.review(s);
    const talk = (list, act, all, set, say) => {
      const left = all.filter(k => !list.includes(k));
      return `${list.length ? `<dl class="found">${list.map(k => `<div tabindex="-1" id="f-${k}"><dt>${set[k].label}</dt><dd>${say(k)}</dd></div>`).join('')}</dl>` : ''}
        <div class="asks">${left.map(k => `<button type="button" data-act="${act}" data-k="${k}">${set[k].label}<small>${this.cost(s, act, k)}</small></button>`).join('')}</div>`;
    };
    const chips = (name, type, entries, chosen) => `<div class="seg">${entries.map(([k, x]) => `<label><input type="${type}" name="${name}" value="${k}" ${chosen.includes(k) ? 'checked' : ''}><span>${u.terms(x)}</span></label>`).join('')}</div>`;
    const dx = Object.entries(D.diagnoses[c.group]), groups = [...new Set(Object.values(D.drugs).map(d => d.group))], doc = R.colleague(s);
    return `<div class="wrap two consult"><div>
      <section class="patient"><h2>${t(c.title)}</h2><p><b>${u.esc(p.name)}</b>, ${u.num(p.age)} ${p.age === 1 ? 'year' : 'years'} old</p><blockquote><p>“${t(c.says)}”</p></blockquote>
        <p class="hint">You will not have time for everything. Choose what helps you decide.</p></section>
      <div class="clock" id="clock">${this.clock(s)}</div>
      <section id="v-interview"><h3>Interview</h3>${talk(p.asked, 'c-ask', R.questions(p), D.questions, k => `“${t(R.answer(p, k))}”`)}</section>
      <section id="v-examine"><h3>Examine</h3>${talk(p.examined, 'c-exam', Object.keys(D.exams), D.exams, k => t(R.finding(p, k)))}</section>
      ${p.examined.includes('vitals') && CT.rules.skills.sum(s, 'redflags') ? `<p class="warn ${c.need >= 2 ? 'warning' : 'note'}">${c.need >= 2 ? '<b>Red flags:</b> this patient needs a hospital today.' : '<b>Red flags:</b> nothing here needs a hospital today.'}</p>` : ''}
      <section id="v-tests"><h3>Order tests</h3><p>The patient pays for each one. Tests at an outside laboratory take hours or days.</p>${talk(p.tested, 'c-test', R.tests(p), D.tests, k => t(R.result(p, k)))}</section>
      <section id="v-diagnosis"><h3>Diagnosis</h3><fieldset class="field"><legend>Your working diagnosis</legend>${chips('c-dx', 'radio', dx, [p.dx])}</fieldset>
        <fieldset class="field"><legend>What else must you keep in mind? Up to two</legend>${chips('c-alts', 'checkbox', dx, p.alts)}</fieldset></section>
      <section id="v-treatment"><h3>Treatment</h3><p>Choose only what this patient needs. It can be nothing.</p>${groups.map(g => `<fieldset class="field drugs"><legend>${g}</legend>${chips('c-drugs', 'checkbox', Object.entries(D.drugs).filter(e => e[1].group === g).map(([k, d]) => [k, d.label]), p.drugs)}</fieldset>`).join('')}
        <fieldset class="field"><legend>Before they leave</legend>${Object.entries(D.advice).map(([k, a]) => `<label class="check"><input type="checkbox" name="c-advice" value="${k}" ${p.advice.includes(k) ? 'checked' : ''}><span>${u.terms(a.label)} <small>${a.minutes} min</small></span></label>`).join('')}</fieldset></section>
      <section id="v-finish">${u.cards('c-place', 'Where does the patient go next?', Object.entries(D.places).map(([k, x]) => ({ value: k, label: x.label, text: x.text })), p.place)}
        <p id="c-error" class="error" role="alert"></p><button type="button" class="go" data-act="c-finish">Finish the visit</button></section></div>
      <aside><section class="panel"><h2>Your visit</h2><div id="c-side">${this.side(s)}</div>
        ${doc ? p.hint ? `<blockquote><p>“${t(c.hint)}”</p><footer>${u.esc(doc.name)}</footer></blockquote>` : `<button type="button" class="plain" data-act="c-hint">Ask ${u.esc(doc.name)} for advice (3 min)</button>` : ''}
        <h3 class="gap">Short of time?</h3><button type="button" class="link" data-act="c-sim">Simulate the rest</button><br><button type="button" class="link" data-act="c-back">Back to the plan</button>
        <p class="hint">Simulating keeps what you have done. It earns no experience, leaves your reputation as it is, and costs ${CT.pct(CT.data.consult.handover)} of this month's consult fees.</p>
        <p class="hint">Fictional patients, for learning. Do not use this to treat anyone.</p></section></aside></div>`;
  },

  cost(s, act, k) {
    const D = CT.data.consult, R = CT.rules.consult;
    if (act !== 'c-test') return (act === 'c-ask' ? D.questions : D.exams)[k].minutes + ' min';
    const price = R.price(s, k), money = price ? CT.money(price) : 'free';
    return R.here(s, k) ? `here, ${money}` : D.tests[k].quick ? `from the pharmacy, ${money}` : `outside, ${money}`;
  },
  clock(s) {
    const R = CT.rules.consult, used = R.used(s, s.consult), max = R.budget(s), late = used > max;
    return `<span>${late ? `<b>${used - max} minutes late</b>` : `<b>${used}</b> of ${max} minutes`}</span><i class="meter ${late ? 'late' : ''}"><i style="width:${CT.clamp(used / max * 100, 0, 100)}%"></i></i>`;
  },
  side(s) {
    const u = CT.ui, p = s.consult, D = CT.data.consult, c = CT.rules.consult.current(s), risk = s.cases.risk, row = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    const names = (list, set) => list.map(k => set[k].label || set[k]).join(', ');
    return `<dl class="sums">${row('Can afford today', 'about ' + CT.money(p.purse))}${row('Tests so far', CT.money(p.spent))}${risk >= 1 ? row('Your legal risk', `${u.num(risk)} of ${D.risk.end}`) : ''}</dl>
      <dl class="draft"><dt>Diagnosis</dt><dd>${p.dx ? D.diagnoses[c.group][p.dx] : 'Not yet'}</dd><dt>Treatment</dt><dd>${names(p.drugs, D.drugs) || 'None'}</dd><dt>Next</dt><dd>${p.place ? D.places[p.place].label : 'Not yet'}</dd></dl>`;
  },

  act(s, a, el) {
    const R = CT.rules.consult, k = el.dataset.k;
    if (['c-ask', 'c-exam', 'c-test'].includes(a)) {
      if (!R.busy(s)) return;
      (a === 'c-ask' ? R.ask : a === 'c-exam' ? R.examine : R.test).call(R, s, k);
      CT.app.changed();
      document.getElementById('f-' + k)?.focus({ preventScroll: true });
      return;
    }
    if (a === 'c-hint') { R.consultColleague(s); return CT.app.changed(); }
    if (a === 'c-finish') {
      const why = R.missing(s.consult);
      if (why) { document.getElementById('c-error').textContent = why; return; }
      R.finish(s); return CT.app.changed(true);
    }
    if (a === 'c-see') { R.start(s); return CT.app.changed(true); }
    if (a === 'c-back') { R.pause(s); return CT.app.changed(true); }
    if (a === 'c-sim') { R.simulate(s); return CT.app.changed(true); }
    if (a === 'c-leave') { R.leave(s); return CT.app.changed(true); }
  },
  input(s, el) {
    const R = CT.rules.consult, p = s.consult, list = { 'c-alts': 'alts', 'c-drugs': 'drugs', 'c-advice': 'advice' }[el.name];
    if (!R.busy(s)) return;
    if (el.name === 'c-dx') p.dx = el.value;
    else if (el.name === 'c-place') p.place = el.value;
    else if (list) { R.toggle(s, list, el.value, list === 'alts' ? 2 : 0); el.checked = p[list].includes(el.value); }
    else return;
    document.getElementById('c-error').textContent = '';
    document.getElementById('clock').innerHTML = this.clock(s);
    document.getElementById('c-side').innerHTML = this.side(s);
  },

  review(s) {
    const p = s.consult, u = CT.ui, over = s.ended;
    return `<div class="wrap">${over ? '<div class="warn final"><b>A malpractice case has closed the clinic</b><p>Your legal risk reached 100. The families of several patients went to court together.</p></div>' : ''}
      <section class="headline"><h2>${u.esc(this.headline(p))}</h2>${this.tag(p)}</section>${this.body(p)}
      <button type="button" class="go" data-act="c-leave">${over ? 'See the final report' : 'Plan ' + CT.MONTHS[s.month % 12]}</button></div>`;
  },
  tag(p) {
    const h = p.review.harm, name = CT.data.consult.harm[h].name;
    return `<p><span class="tag ${h ? h > 1 ? 'bad' : '' : 'good'}">${name}</span>${p.how === 'simulated' ? ` <span class="tag">${p.by ? 'Simulated, seen by ' + CT.ui.esc(p.by) : 'Simulated'}</span>` : ''}${p.how === 'seen' ? ` <span class="tag">${CT.ui.num(p.review.score)} of 100 points</span>` : ''}</p>`;
  },
  headline(p) {
    const R = CT.rules.consult, c = R.byId(p.id), j = p.review, first = p.name.split(' ')[0];
    if (p.how === 'away') return `${first} goes to another clinic.`;
    if (p.how === 'colleague') return j.harm ? `${p.by} sees ${first}, and misses something.` : `${p.by} takes good care of ${first}.`;
    const dx = CT.data.consult.diagnoses[c.group][c.dx];
    if (p.how === 'simulated') return p.dx === c.dx ? `Diagnosis: ${this.low(dx)}.` : `Diagnosis: ${this.low(dx)}, missed at first.`;
    return p.dx === c.dx ? `You were right: ${this.low(dx)}.` : `It was ${this.low(dx)}.`;
  },
  // Lower case, except for names and abbreviations.
  low(t) { return /^(Subarachnoid|[A-Z][a-z])/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; },
  outcome(p) {
    const c = CT.rules.consult.byId(p.id), j = p.review;
    if (!j.harm) return p.dx === c.dx ? c.good : '{name} is safe, even with the wrong diagnosis on the note, because the rest of the plan was sound.';
    if (j.failed && j.harm >= c.stakes) return c.worse;
    if (j.reasons.length && c.adviceText && j.reasons[0].text === CT.rules.consult.text(p, c.adviceText)) return '';
    return ['', '{name} gets better, later and with more trouble than necessary.', '{name} recovers, after harm that you could have avoided.', '{name} survives, with damage that will not go away.'][j.harm];
  },

  // Also used by the logbook and the planning screen.
  body(p) {
    const u = CT.ui, R = CT.rules.consult, D = CT.data.consult, c = R.byId(p.id), j = p.review, t = str => u.terms(R.text(p, str));
    const ends = ['seen', 'simulated'].includes(p.how) ? this.outcome(p) : p.how === 'colleague' && !j.harm ? c.good : '';
    const what = `<section><h3>What happened</h3>${ends && !j.harm ? `<p>${t(ends)}</p>` : ''}${j.reasons.map(r => `<p>${u.esc(r.text)}</p>`).join('')}${ends && j.harm ? `<p>${t(ends)}</p>` : ''}${j.notes.map(n => `<p>${u.esc(n)}</p>`).join('')}
      ${j.effects.length ? `<p class="notes tinted">${j.effects.map(n => `<span>${u.esc(n)}</span>`).join('')}</p>` : ''}</section>`;
    if (p.how === 'away') return what;
    const sources = [...CT.data.medicalSources].filter(x => c.src.includes(x.id)), dx = D.diagnoses[c.group];
    const learn = `<section class="panel"><h3>${dx[c.dx]}: what pointed to it</h3><p>${t(c.why)}</p>
      <h4>What else it could have been</h4><ul class="news">${Object.entries(c.ddx).map(([k, why]) => `<li><b>${dx[k] || k}</b> ${t(why)}.</li>`).join('')}</ul>
      <h4 class="gap-s">Take this with you</h4><p>${t(c.pearl)}</p><p class="hint">${sources.map(x => `<a href="${u.esc(x.url)}" target="_blank" rel="noopener">${u.esc(x.title)}</a>`).join('. ')}.</p></section>`;
    return `<div class="two even">${what}${learn}${p.how === 'seen' ? `<section class="full"><h3>Your reasoning</h3><ul class="parts">${this.parts(p).map(([label, got, max, text]) => `<li><div class="d-head"><b>${label}</b><span>${u.num(got)} of ${max}</span></div><i class="meter"><i style="width:${CT.clamp(got / max * 100, 0, 100)}%"></i></i>${text.length ? `<ul class="news">${text.map(x => `<li>${x}</li>`).join('')}</ul>` : '<p class="hint">Nothing important was missing.</p>'}</li>`).join('')}</ul></section>` : ''}</div>`;
  },
  // Each part of the visit: points, and what to learn from it.
  parts(p) {
    const u = CT.ui, R = CT.rules.consult, D = CT.data.consult, c = R.byId(p.id), j = p.review, t = str => u.terms(R.text(p, str)), dx = D.diagnoses[c.group];
    const list = (keys, set) => keys.map(k => u.terms(set[k].label || set[k]).toLowerCase()).join(', ');
    const must = p.allergy && c.mustAllergic ? c.mustAllergic : c.must, level = R.LEVELS.indexOf(p.place), treat = [], tests = [], safety = [], think = [];
    for (const k of j.missingTests) tests.push(`Missing: <b>${D.tests[k].label}</b>. ${t(R.result(p, k))}`);
    for (const k of j.waste) tests.push(`Not needed: <b>${D.tests[k].label}</b>. It would not have changed what you did.`);
    if (c.need >= 2 && p.outside) tests.push('In an emergency, tests that need an outside laboratory cost time. Send the patient first.');
    if (p.dx !== c.dx) think.push(`You chose <b>${dx[p.dx].toLowerCase()}</b>. It was <b>${this.low(dx[c.dx])}</b>.`);
    if (!p.alts.some(k => c.alts.includes(k) || k === c.dx)) think.push(`Worth keeping in mind: ${list(c.alts.slice(0, 3), dx)}.`);
    if (!j.treated || !must.every(g => g.some(k => p.drugs.includes(k)))) for (const g of must) if (!g.some(k => p.drugs.includes(k)) && !(c.mustOrPlace !== undefined && level >= c.mustOrPlace)) treat.push(`Best choice: <b>${g.map(k => D.drugs[k].label).join('</b> or <b>')}</b>.`);
    if (!must.length && !p.drugs.length) treat.push('Right: no drug was essential here.');
    if ((c.nice || []).some(k => !p.drugs.includes(k)) && level < 2) treat.push(`Worth adding: ${list(c.nice.filter(k => !p.drugs.includes(k)), D.drugs)}.`);
    for (const k of p.drugs) {
      if (c.bad[k]) treat.push(`<b>${D.drugs[k].label}</b>: ${t(c.bad[k][1])}`);
      else if (c.note && c.note[k]) treat.push(`<b>${D.drugs[k].label}</b>: ${t(c.note[k])}`);
      else if (j.useless.includes(k)) treat.push(`<b>${D.drugs[k].label}</b>: not needed here.`);
    }
    const right = c.need === c.max ? D.places[R.LEVELS[c.need]].label : `${D.places[R.LEVELS[c.need]].label} or ${D.places[R.LEVELS[c.max]].label.toLowerCase()}`;
    if (level < c.need || level > c.max) safety.push(`Right place: <b>${right}</b>.`);
    for (const k of j.missedAdvice) safety.push(`Missing: ${u.terms(D.advice[k].label)}.`);
    if (!j.record) safety.push(`Your ${u.term('expediente clínico')} is thin. The norm asks for an interview, vital signs, an examination and a plan.`);
    return [['Interview', j.parts.interview, 20, j.missedAsk.map(k => `<b>${D.questions[k].label}</b> “${t(R.answer(p, k))}”`)],
      ['Examination', j.parts.exam, 15, j.missedLook.map(k => `<b>${D.exams[k].label}.</b> ${t(R.finding(p, k))}`)],
      ['Tests', j.parts.tests, 15, tests], ['Diagnosis', j.parts.diagnosis, 20, think], ['Treatment', j.parts.treatment, 15, treat], ['Safety and follow-up', j.parts.safety, 15, safety]];
  },
  card(p, open) {
    const u = CT.ui, c = CT.rules.consult.byId(p.id);
    if (!p.done) return '';
    return `<details class="log visit" ${open ? 'open' : ''}><summary><b>${u.esc(p.name)}</b>: ${u.esc(CT.rules.consult.text(p, c.title).toLowerCase())}. ${u.esc(this.headline(p))}</summary>${this.tag(p)}${this.body(p)}</details>`;
  }
};
