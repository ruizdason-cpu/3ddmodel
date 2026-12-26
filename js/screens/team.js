// Your team, and the people looking for work this month.
CT.screens.team = {
  meter(label, value, bad) { return `<div class="tm ${bad ? 'bad' : ''}"><span>${label}</span><i class="meter"><i style="width:${CT.clamp(+value || 0, 0, 100)}%"></i></i><b>${CT.ui.num(value)}</b></div>`; },

  render(s) {
    const u = CT.ui, T = CT.rules.team, d = CT.data.staff, open = s.phase === 'plan', place = CT.rules.growth.place(s, s.choices.premises), week = T.legalWeek(s);
    const lock = open ? '' : `<p class="warn note">${s.phase === 'over' ? 'This run is over.' : `Finish this month's ${s.phase === 'event' ? 'situation' : s.phase === 'consult' ? 'visit' : 'debrief'} first. You can hire and manage people when you plan.`}</p>`;
    const total = s.staff.reduce((t, p) => t + p.salary + T.social(s, p.salary), 0);
    return `<div class="wrap"><h2>Team</h2>${lock}
      <p>${s.staff.length ? `You employ ${s.staff.length} of the ${place.people} people your premises can hold. They cost <b>${CT.money(total)}</b> a month with contributions.` : `You work alone. Your premises can hold ${place.people} employees.`}
        In ${T.year(s)} the legal working week is ${week.hours} hours, plus up to ${week.overtime} of overtime at double pay.</p>
      ${s.staff.length && s.sharingDue ? `<p>In June you pay your team <b>${CT.money(s.sharingDue.amount)}</b>, their share of last year's profit (${u.term('PTU')}).</p>` : ''}
      ${s.staff.map(p => this.person(s, p, open)).join('')}
      ${s.staff.length ? `<section class="gap"><h2>Sick pay</h2>${u.segmented('sickPay', 'When someone is ill, you pay', Object.entries(d.sickPay).map(([id, x]) => ({ value: id, label: x.name })), s.choices.sickPay, d.sickPay[s.choices.sickPay].blurb)}</section>` : ''}
      ${this.students(s, open)}
      <h2 class="gap">Looking for work in ${CT.MONTHS[s.month % 12]}</h2>
      <p>Salaries are before contributions. New people next month. Checking references takes a little of your energy, and shows how reliable someone is.</p>
      ${s.candidates.length ? `<div class="people">${s.candidates.map(c => this.candidate(s, c, open)).join('')}</div>` : '<p>Nobody suitable is looking this month.</p>'}
      <details class="about"><summary>What each role does</summary><dl class="roles">${Object.values(d.roles).map(r => `<div><dt>${r.name}</dt><dd>${r.blurb}</dd></div>`).join('')}</dl></details></div>`;
  },

  person(s, p, open) {
    const u = CT.ui, T = CT.rules.team, role = CT.data.staff.roles[p.role], market = T.market(s, p.role, p.skill), id = +p.id;
    const gap = p.salary / market - 1, idle = p.role === 'doctor' && !T.doctorsWorking(s, s.choices).includes(p);
    const trial = T.onTrial(s, p), cost = CT.money(T.trainingCost(s));
    return `<article class="person"><div class="p-who"><h3>${u.esc(p.name)}</h3><p>${role.name}, ${s.month === p.hired ? 'first month' : u.num(s.month - p.hired) + ' months with you'}</p>
        <p><b>${CT.money(p.salary)}</b> a month, ${CT.money(p.salary + T.social(s, p.salary))} with contributions. ${gap < -0.05 ? `Others here pay about ${CT.money(market)} for this skill.` : gap > 0.05 ? 'That is above the local market.' : 'That is the going rate.'}</p>
        ${p.known ? `<p>${T.reference(p).replace('References are', 'Track record:').replace(': excellent:', ': excellent,')}</p>` : ''}
        ${p.sick ? `<p>Off sick for ${u.num(p.sick)} ${p.sick === 1 ? 'day' : 'days'} this month.</p>` : ''}${p.leave ? `<p>${u.num(p.leave)} days of vacation to take by ${CT.monthName(+p.leaveBy)}.${p.off ? ' <b>On vacation this month.</b>' : ''}</p>` : ''}
        ${idle ? `<p class="error">Cannot see patients: there is no free consulting room with a working exam room set.</p>` : ''}${p.unhappy ? '<p class="error">Thinking of leaving.</p>' : ''}${p.leads ? `<p>Leads <b>${CT.data.units[p.leads].name.toLowerCase()}</b>, which takes about a third of the week.</p>` : ''}</div>
      <div class="p-meters">${this.meter('Skill', p.skill * 10)}${this.meter('Morale', p.morale, p.morale < 40)}${this.meter('Burnout', p.burnout, p.burnout > 60)}</div>
      ${open ? `<div class="p-act"><button type="button" class="plain" data-act="talk" data-id="${id}" ${p.talked === s.month ? 'disabled' : ''}>${p.talked === s.month ? 'You talked this month' : 'Talk one to one'}</button>
        <button type="button" class="plain" data-act="train" data-id="${id}" ${T.canTrain(s, p) && s.cash >= T.trainingCost(s) ? '' : 'disabled'}>Train for ${cost}</button>
        ${p.leave ? `<button type="button" class="plain" data-act="rest" data-id="${id}" ${T.mustRest(s, p) ? 'disabled' : ''}>${T.mustRest(s, p) ? 'Vacation cannot wait' : p.off ? 'Cancel this month\'s vacation' : 'Give vacation this month'}</button>` : ''}
        <form class="money-form" data-raise="${id}"><label for="raise-${id}">New salary</label><div><input type="number" id="raise-${id}" min="${p.salary}" step="100" value="${Math.round(Math.max(p.salary * 1.05, market) / 100) * 100}"><button type="submit">Raise</button></div></form>
        <button type="button" class="link" data-act="dismiss" data-id="${id}">Dismiss (${trial ? 'on trial, ' + CT.money(T.severance(s, p)) : CT.money(T.severance(s, p))})</button></div>` : ''}</article>`;
  },

  // Medical students: the agreement with the school, how many, and how you teach.
  students(s, open) {
    const u = CT.ui, N = CT.rules.students, X = CT.data.teaching, max = N.max(s), why = N.blocked(s);
    if (s.school === null) return `<section class="gap"><h2>Medical students</h2><p>The state medical school looks for clinics where fourth-year students can learn. Teaching takes time. It also builds your reputation, and some of them come back as doctors.</p>${why ? `<p class="hint">${why}</p>` : open ? '<button type="button" class="plain" data-act="s-sign">Sign an agreement with the school</button>' : ''}</section>`;
    return `<section class="gap"><h2>Medical students</h2>${s.students.length ? `<div class="people">${s.students.map(x => `<article class="cand"><h3>${u.esc(x.name)}</h3><p>With you until the end of ${CT.MONTHS[x.until % 12]}.</p>${this.meter('Learned', x.learned)}</article>`).join('')}</div>` : `<p>${s.choices.students ? 'The next group arrives next month.' : 'You are not taking students at the moment.'}</p>`}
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
    return `<article class="cand"><h3>${u.esc(c.name)}</h3><p>${CT.data.staff.roles[c.role].name}. ${u.esc(c.impression)}</p>${this.meter('Skill', c.skill * 10)}
      <p class="ref">${c.known ? T.reference(c) : 'References not checked.'}</p><p>Asks for <b>${CT.money(c.ask)}</b> a month (${CT.money(c.ask + T.social(s, c.ask))} with contributions).</p>
      ${c.refused ? '<p>Took another job.</p>' : !open ? '' : full ? `<p class="hint">${full}</p>` : `<div class="p-act">${c.known ? '' : `<button type="button" class="link" data-act="check" data-id="${id}">Check references</button>`}
        <button type="button" class="go" data-act="hire" data-id="${id}" data-offer="0">Hire at ${CT.money(c.ask)}</button>
        <div class="row">${low < c.ask ? `<button type="button" class="plain" data-act="hire" data-id="${id}" data-offer="-0.1">Offer ${CT.money(low)}</button>` : ''}<button type="button" class="plain" data-act="hire" data-id="${id}" data-offer="0.1">Offer ${CT.money(high)}</button></div></div>`}</article>`;
  },

  act(s, a, el) {
    const T = CT.rules.team, id = +el.dataset.id, p = s.staff.find(x => x.id === id);
    if (s.phase !== 'plan') return;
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
