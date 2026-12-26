// Your team, and the people looking for work this month.
CT.screens.team = {
  meter(label, value, bad) { return `<div class="tm ${bad ? 'bad' : ''}"><span>${label}</span><i class="meter"><i style="width:${CT.clamp(+value || 0, 0, 100)}%"></i></i><b>${CT.ui.num(value)}</b></div>`; },

  render(s) {
    const u = CT.ui, T = CT.rules.team, d = CT.data.staff, open = s.phase === 'plan', place = CT.rules.growth.place(s, s.choices.premises), week = T.legalWeek(s);
    const lock = open ? '' : `<p class="warn note">${s.phase === 'over' ? 'This run is over.' : `Finish this month's ${s.phase === 'event' ? 'situation' : s.phase === 'consult' ? 'visit' : 'debrief'} first. You can hire and manage people when you plan.`}</p>`;
    const total = s.staff.reduce((t, p) => t + p.salary + T.social(s, p.salary), 0);
    return `<div class="wrap"><h2>Team</h2>${lock}
      ${this.crew(s)}
      <p>${s.staff.length ? `You employ ${s.staff.length} of the ${place.people} people your premises can hold. They cost <b>${CT.money(total)}</b> a month with contributions.` : `You work alone. Your premises can hold ${place.people} employees.`}
        In ${T.year(s)} the legal working week is ${week.hours} hours, plus up to ${week.overtime} of overtime at double pay.</p>
      ${s.staff.length && s.sharingDue ? `<p>In June you pay your team <b>${CT.money(s.sharingDue.amount)}</b>, their share of last year's profit (${u.term('PTU')}).</p>` : ''}
      ${s.staff.length > 1 && open ? `<section class="papers"><p><b>Team meeting.</b> ${s.met === s.month ? 'You met this month.' : 'An hour with everyone. It costs you some energy, lifts morale and shows what is on their minds.'}</p><button type="button" class="plain" data-act="meet" ${T.canMeet(s) ? '' : 'disabled'}>Meet the team</button></section>` : ''}
      ${s.staff.map(p => this.person(s, p, open)).join('')}
      ${s.staff.length ? `<section class="gap"><h2>Sick pay</h2>${u.segmented('sickPay', 'When someone is ill, you pay', Object.entries(d.sickPay).map(([id, x]) => ({ value: id, label: x.name })), s.choices.sickPay, d.sickPay[s.choices.sickPay].blurb)}</section>` : ''}
      ${this.students(s, open)}
      <h2 class="gap" id="hiring">Looking for work in ${CT.MONTHS[s.month % 12]}</h2>
      <p>Salaries are before contributions. New people next month. Checking references takes a little of your energy, and shows how reliable someone is.</p>
      ${s.candidates.length ? `<div class="people">${this.sorted(s).map(c => this.candidate(s, c, open)).join('')}</div>` : '<p>Nobody suitable is looking this month.</p>'}
      <details class="about"><summary>What each role does</summary><dl class="roles">${Object.values(d.roles).map(r => `<div><dt>${r.name}</dt><dd>${r.blurb}</dd></div>`).join('')}</dl></details></div>`;
  },

  // Who the clinic needs, who it has, and what the difference does to everyone.
  crew(s) {
    const C = CT.rules.crew, u = CT.ui, R = CT.data.staff.roles, now = C.now(s), fx = C.effects(s, s.choices), total = C.count(C.needs(s)), level = C.level(now.pressure), G = CT.rules.growth;
    if (!total && !s.staff.length) return `<section class="crew"><h3>The team you need: nobody yet</h3><p>With ${u.num(s.panel)} regular patients, one doctor can do it all, and a salary would sink the clinic. The first person starts to pay off at about ${C.firstAt(s)} regular patients.</p></section>`;
    const rows = C.roles.filter(r => C.round(now.roles[r].need) || now.roles[r].people).map(r => {
      const x = now.roles[r], need = C.round(x.need), more = C.round(x.short), state = more ? 'short' : 'full';
      return `<li class="${state}"><span>${R[r].name}</span><b>${x.people} of ${need}</b><em>${more && x.people >= need ? 'Stretched' : more ? `${more} more` : x.people > need ? 'Extra' : 'Enough'}</em></li>`;
    }).join('');
    const bad = [`see ${CT.pct(1 - fx.capacity)} fewer patients`, `lose ${Math.round(Math.min(CT.data.staff.crew.effects.energyMost, now.gap * CT.data.staff.crew.effects.energy))} more energy each month`]; if (s.units.length) bad.push(`have ${CT.pct(now.pressure * CT.data.staff.crew.effects.flow)} fewer patients in your departments`);
    const most = C.roles.filter(r => C.round(now.roles[r].short)).length, alone = !s.staff.length;
    const text = alone ? { none: 'You can still manage alone. The first employee will soon pay off.', some: 'You still manage alone, with some work left undone.', high: 'This is getting too big for one person. You tire faster, and patients who cannot reach you stop coming.', severe: 'One person cannot run this. You are wearing out, and patients leave because nobody has time for them.' }[level]
      : { none: most ? 'The team copes. One more would make it easier.' : total ? 'You have the people this clinic needs.' : 'Nobody has more work than they can do.', some: 'The team is a little short, and everyone does some extra.', high: 'There are too few people for this much work. Everyone is under stress, burns out faster and is likelier to leave.', severe: 'This clinic is running on far too few people. Burnout is climbing fast, and anyone may leave.' }[level];
    const t = now.team, tick = (ok, label) => `<li class="${ok ? 'ok' : ''}"><i aria-hidden="true"></i><span><span class="sr">${ok ? 'Done: ' : 'Not yet: '}</span>${label}</span></li>`, led = s.units.length - CT.rules.units.yours(s).length;
    return `<section class="crew ${level}"><h3>The team you need: ${total || 'nobody yet'}${total ? ` ${total === 1 ? 'person' : 'people'}` : ''}</h3><p>${text}${level === 'none' ? '' : ` You ${bad.length > 2 ? bad.slice(0, -1).join(', ') : bad[0]} and ${bad[bad.length - 1]}.`}</p>
      <ul class="crew-rows">${rows}</ul>
      ${t.weight > 0 ? `<h4>Working together: ${Math.round(t.score * 100)} of 100</h4><p>${t.score > 0.8 ? 'A large team that works as one. Departments do better, and people like it here.' : 'A large team without order gets in its own way, and part of its work is lost.'}</p>
      <ul class="checks one">${tick(t.admin > 0.75, 'An administrator who organizes the work')}${s.units.length ? tick(t.led === 1, `Departments led by your team: ${led} of ${s.units.length}`) : ''}${tick(t.met, 'A team meeting this month or last month')}</ul>` : ''}</section>`;
  },
  // The people you need most come first.
  sorted(s) { const x = CT.rules.crew.now(s).roles; return s.candidates.slice().sort((a, b) => CT.rules.crew.round(x[b.role].short) - CT.rules.crew.round(x[a.role].short)); },
  // What hiring this person would do in an ordinary month.
  worth(s, c) {
    const f = CT.rules.crew.forecast(s, c), n = Math.round(f.visits / 5) * 5, energy = Math.round(f.energy), round = x => Math.round(x / 500) * 500;
    if (f.idle) return '<p class="worth late"><b>Could not see patients yet.</b> Your premises need a free consulting room with a working exam room set.</p>';
    const head = !f.early ? 'You need this person.' : CT.rules.crew.round(CT.rules.crew.needs(s)[c.role]) ? 'You have enough of these.' : 'Too early for this.';
    return `<p class="worth ${f.early ? 'late' : 'now'}"><b>${head}</b> Next month: ${n > 0 ? `about ${n} more visits` : 'no more visits'}${energy ? `, ${CT.ui.num(Math.abs(energy))} ${energy > 0 ? 'more' : 'less'} energy for you` : ''}, and <span class="lots">${CT.signed(round(f.net))}</span> after the salary. In half a year: about <b class="lots">${CT.signed(round(f.laterNet))}</b> a month.${!f.early && f.laterNet < -500 ? ' Not for the money: without them, everyone else wears out.' : ''}</p>`;
  },

  // A portrait drawn from the name, so it never changes. The mouth follows morale.
  face(p) {
    let h = 7; for (const c of String(p.name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const pick = (a, n) => a[(h >>> n) % a.length], skin = pick(['#d9a878', '#c58a5c', '#a86f45', '#8d5636', '#e2b78d'], 2), hair = pick(['#2b1c18', '#1c1a22', '#4a2d1e', '#6b4a35', '#8f8a86'], 7), coat = { receptionist: '#c2378b', nurse: '#dfe5ff', administrator: '#565c78', doctor: '#2a9d8f' }[p.role] || '#e4572e';
    const m = p.morale === undefined ? 62 : +p.morale || 0, L = CT.data.look;
    return CT.screens.look.portrait({ skin, hair, coat, cut: L.cuts[pick(['short', 'long', 'side', 'bun', 'full'], 12)].d, mood: m < 40 ? 'low' : m < 60 ? 'flat' : 'good', glasses: (h >>> 17) % 4 === 0 });
  },
  trait(s, p) { const t = CT.rules.team.trait(p); return CT.rules.team.traitKnown(s, p) ? `<p class="trait"><b>${t.name}.</b> ${t.text}</p>` : ''; },

  person(s, p, open) {
    const u = CT.ui, T = CT.rules.team, role = CT.data.staff.roles[p.role], market = T.market(s, p.role, p.skill), id = +p.id;
    const gap = p.salary / market - 1, idle = p.role === 'doctor' && !p.gone && !T.doctorsWorking(s, s.choices).includes(p);
    const trial = T.onTrial(s, p), cost = CT.money(T.trainingCost(s));
    return `<article class="person mate">${this.face(p)}<div class="p-who"><h3>${u.esc(p.name)}</h3><p>${role.name}, ${s.month === p.hired ? 'first month' : u.num(s.month - p.hired) + ' months with you'}. <b>${CT.money(p.salary)}</b> a month${gap < -0.05 ? `, and others here pay about ${CT.money(market)}` : gap > 0.05 ? ', above the local market' : ''}.</p>
        ${this.trait(s, p)}<p class="mood">${T.mood(s, p)}</p>
        ${p.gone ? `<p><b>On leave until ${CT.monthName(+p.away)}.</b> The IMSS pays the salary.</p>` : ''}${p.sick ? `<p>Off sick for ${u.num(p.sick)} ${p.sick === 1 ? 'day' : 'days'} this month.</p>` : ''}${p.leave ? `<p>${u.num(p.leave)} days of vacation to take by ${CT.monthName(+p.leaveBy)}.${p.off ? ' <b>On vacation this month.</b>' : ''}</p>` : ''}
        ${idle ? `<p class="error">Cannot see patients: there is no free consulting room with a working exam room set.</p>` : ''}${p.unhappy ? '<p class="error">Thinking of leaving.</p>' : ''}${p.leads ? `<p>Leads <b>${CT.data.units[p.leads].name.toLowerCase()}</b>, which takes about a third of the week.</p>` : ''}</div>
      <div class="p-meters">${this.meter('Skill', p.skill * 10)}${this.meter('Morale', p.morale, p.morale < 40)}${this.meter('Burnout', p.burnout, p.burnout > 60)}</div>
      ${open && !p.gone ? `<div class="p-act"><button type="button" class="plain" data-act="talk" data-id="${id}" ${p.talked === s.month ? 'disabled' : ''}>${p.talked === s.month ? 'You talked this month' : 'Talk one to one'}</button>
        <button type="button" class="plain" data-act="train" data-id="${id}" ${T.canTrain(s, p) && s.cash >= T.trainingCost(s) ? '' : 'disabled'}>Train for ${cost}</button>
        ${p.leave ? `<button type="button" class="plain" data-act="rest" data-id="${id}" ${T.mustRest(s, p) ? 'disabled' : ''}>${T.mustRest(s, p) ? 'Vacation cannot wait' : p.off ? 'Cancel the vacation' : 'Give vacation this month'}</button>` : ''}
        <details class="more"><summary>Salary and contract</summary><p>${CT.money(p.salary + T.social(s, p.salary))} a month with contributions. ${p.known ? T.reference(p).replace('References are', 'Track record:').replace(': excellent:', ': excellent,') : ''}</p>
          <form class="money-form" data-raise="${id}"><label for="raise-${id}">New salary</label><div><input type="number" id="raise-${id}" min="${p.salary}" step="100" value="${Math.round(Math.max(p.salary * 1.05, market) / 100) * 100}"><button type="submit">Raise</button></div></form>
          <button type="button" class="link" data-act="dismiss" data-id="${id}">Dismiss (${trial ? 'on trial, ' + CT.money(T.severance(s, p)) : CT.money(T.severance(s, p))})</button></details></div>` : '<div></div>'}</article>`;
  },

  // Medical students: the agreement with the school, how many, and how you teach.
  students(s, open) {
    const u = CT.ui, N = CT.rules.students, X = CT.data.teaching, max = N.max(s), why = N.blocked(s);
    if (s.school === null) return `<section class="gap" id="pupils"><h2>Medical students</h2><p>The state medical school looks for clinics where fourth-year students can learn. Teaching takes time. It also builds your reputation, and some of them come back as doctors.</p>${why ? `<p class="hint">${why}</p>` : open ? '<button type="button" class="plain" data-act="s-sign">Sign an agreement with the school</button>' : ''}</section>`;
    return `<section class="gap" id="pupils"><h2>Medical students</h2>${s.students.length ? `<div class="people">${s.students.map(x => `<article class="cand"><h3>${u.esc(x.name)}</h3><p>With you until the end of ${CT.MONTHS[x.until % 12]}.</p>${this.meter('Learned', x.learned)}</article>`).join('')}</div>` : `<p>${s.choices.students ? 'The next group arrives next month.' : 'You are not taking students at the moment.'}</p>`}
      ${open ? `<div class="pair gap-s">${u.segmented('teach', 'How you teach', Object.entries(X.styles).map(([id, x]) => ({ value: id, label: x.name })), s.choices.teach, X.styles[s.choices.teach].blurb)}
        ${u.segmented('students', 'Students in the next group', Array.from({ length: max + 1 }, (_, i) => ({ value: i, label: i || 'None' })), Math.min(max, s.choices.students), 'Each group stays four months.')}</div>${s.students.length ? '' : '<button type="button" class="link" data-act="s-end">End the agreement</button>'}` : ''}
      ${s.taught ? `<p class="hint">${u.num(s.taught)} ${s.taught === 1 ? 'student has' : 'students have'} finished a rotation with you${s.alumni.length ? `, and ${s.alumni.length} ${s.alumni.length === 1 ? 'is' : 'are'} still studying` : ''}.</p>` : ''}</section>`;
  },
  school(s, a) {
    const N = CT.rules.students;
    if (s.phase !== 'plan') return;
    if (a === 's-sign' && N.sign(s)) CT.ui.say('Signed. The first students arrive next month.');
    if (a === 's-end' && N.end(s)) CT.ui.say('The agreement has ended.');
    CT.app.changed();
  },

  candidate(s, c, open) {
    const u = CT.ui, T = CT.rules.team, id = +c.id, full = T.room(s, c.role), low = T.offerFor(s, c, -0.1), high = T.offerFor(s, c, 0.1);
    return `<article class="cand"><div class="c-head">${this.face(c)}<div><h3>${u.esc(c.name)}</h3><p>${CT.data.staff.roles[c.role].name}. ${u.esc(c.impression)}</p></div></div>${this.meter('Skill', c.skill * 10)}
      <p class="ref">${c.known ? T.reference(c) : 'References not checked.'}</p>${this.trait(s, c)}<p>Asks for <b>${CT.money(c.ask)}</b> a month (${CT.money(c.ask + T.social(s, c.ask))} with contributions).</p>${c.refused || !open || full ? '' : this.worth(s, c)}
      ${c.refused ? '<p>Took another job.</p>' : !open ? '' : full ? `<p class="hint">${full}</p>` : `<div class="p-act">${c.known ? '' : `<button type="button" class="link" data-act="check" data-id="${id}">Check references</button>`}
        <button type="button" class="go" data-act="hire" data-id="${id}" data-offer="0">Hire at ${CT.money(c.ask)}</button>
        <div class="row">${low < c.ask ? `<button type="button" class="plain" data-act="hire" data-id="${id}" data-offer="-0.1">Offer ${CT.money(low)}</button>` : ''}<button type="button" class="plain" data-act="hire" data-id="${id}" data-offer="0.1">Offer ${CT.money(high)}</button></div></div>`}</article>`;
  },

  act(s, a, el) {
    const T = CT.rules.team, id = +el.dataset.id, p = s.staff.find(x => x.id === id);
    if (s.phase !== 'plan') return;
    if (a === 'meet') CT.ui.say(T.meeting(s) || '');
    if (a === 'check') T.check(s, id);
    if (a === 'hire') CT.ui.say(T.hire(s, id, +el.dataset.offer).text);
    if (a === 'talk' && T.talk(s, id)) CT.ui.say(`You and ${p.name} talked it over. Morale is up.`);
    if (a === 'train' && T.train(s, id)) CT.ui.say(`${p.name} finished the course. Skill is now ${p.skill * 10}.`);
    if (a === 'rest' && T.rest(s, id)) CT.ui.say(p.off ? `${p.name} is on vacation this month. You pay a premium of ${CT.money(T.vacationPremium(s, s.choices, p))}.` : `${p.name} will take the vacation later.`);
    if (a === 'dismiss' && p) return CT.app.ask(`Dismiss ${CT.ui.esc(p.name)}?`, T.onTrial(s, p) ? `${CT.ui.esc(p.name)} is still on trial, so you owe no severance${T.severance(s, p) ? `, only ${CT.money(T.severance(s, p))} for the aguinaldo and vacation earned so far` : ''}.` : `You owe ${CT.money(T.severance(s, p))} in severance: three months of pay, days for each year worked, and the aguinaldo and vacation earned so far. The rest of the team will notice.`, 'dismiss-yes', 'Dismiss', id);
    if (a === 'dismiss-yes') { T.dismiss(s, id); CT.ui.closeDialog(); }
    CT.app.changed();
  },
  input(s, el) {
    if (el.name === 'teach' && Object.hasOwn(CT.data.teaching.styles, el.value)) { s.choices.teach = el.value; document.getElementById('teach-hint').textContent = CT.data.teaching.styles[el.value].blurb; return; }
    if (el.name === 'students') { s.choices.students = Math.floor(CT.clamp(+el.value || 0, 0, CT.rules.students.max(s))); return; }
    if (el.name !== 'sickPay' || !Object.hasOwn(CT.data.staff.sickPay, el.value)) return;
    s.choices.sickPay = el.value;
    document.getElementById('sickPay-hint').textContent = CT.data.staff.sickPay[el.value].blurb;
  },
  submit(s, form) {
    const id = +form.dataset.raise, ok = CT.rules.team.raise(s, id, +document.getElementById('raise-' + id).value);
    CT.ui.say(ok ? 'The new salary starts this month.' : 'A raise must be above the current salary, and no more than double it.');
    if (ok) CT.app.changed();
  }
};
