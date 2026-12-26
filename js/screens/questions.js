// A question from a student or a colleague, on the month screen.
CT.screens.questions = {
  label(q, o) {
    if (q.kind === 'spot') return CT.data.consult.diagnoses[CT.rules.questions.byId(q.id).group][o];
    const [id, k] = o.split(':');
    return 'It ' + CT.rules.questions.byId(id).ddx[k] + '.';
  },
  // The patient in the question has no name.
  text(q, t) { return CT.rules.consult.text({ sex: q.sex, age: q.age, name: 'the patient' }, t); },
  render(s) {
    const z = s.quiz, q = z.q, u = CT.ui;
    if (!q) return '';
    const c = CT.rules.questions.byId(q.id), names = CT.data.consult.diagnoses[c.group], Q = CT.data.questions, right = CT.rules.questions.right(q), first = u.esc(q.from.startsWith('Dr.') ? q.from : q.from.split(' ')[0]);
    const child = q.age < 13, who = child ? (q.sex === 'F' ? 'girl' : 'boy') : q.sex === 'F' ? 'woman' : 'man';
    const ask = q.kind === 'spot'
      ? `<p>A ${who} of ${u.num(q.age)}${c.voice ? '. The family says' : ' says'}: “${u.esc(this.text(q, c.says))}”</p><ul class="found">${c.look.slice(0, 2).map(k => `<li><b>${CT.data.consult.exams[k].label}.</b> ${u.esc(this.text(q, c.e[k] || CT.data.consult.exams[k].plain))}</li>`).join('')}${c.test && c.test[0] && c.t[c.test[0]] ? `<li><b>${CT.data.consult.tests[c.test[0]].label}.</b> ${u.esc(this.text(q, c.t[c.test[0]]))}</li>` : ''}</ul><p class="question">What is the most likely diagnosis?</p>`
      : `<p class="question">You suspect ${this.lower(names[c.dx])}. What would make you think of ${this.lower(names[q.alt])} instead?</p>`;
    const done = q.answer !== null, how = !done ? '' : q.answer === 'look' ? 'You looked it up together.' : q.answer === right ? 'That is right.' : 'Not this time.';
    return `<section class="ask" id="ask"><h2>A question from ${first}</h2><p>${u.esc(q.from)} ${Q.from[q.student ? 'student' : 'colleague'][+q.line] || ''}.</p>${ask}
      <div class="answers">${q.options.map((o, i) => `<button type="button" class="${done ? (o === right ? 'right' : o === q.answer ? 'wrong' : '') : ''}" data-act="q-answer" data-i="${i}" ${done ? 'disabled' : ''}>${done && o === right ? '<span class="sr">Right answer: </span>' : done && o === q.answer ? '<span class="sr">Your answer: </span>' : ''}${u.esc(this.text(q, this.label(q, o)))}</button>`).join('')}</div>
      ${done ? `<div class="reply" role="status"><p><b>${how}</b> ${q.kind === 'apart' ? this.apart(q, right) : u.terms(this.text(q, c.why))}</p><p>${u.terms(this.text(q, c.pearl))}</p><p class="notes"><span>Experience +${u.num(q.xp)}</span>${q.student ? `<span>${first} learned something</span>` : ''}<span>${u.num(z.right)} of ${u.num(z.total)} right so far</span></p></div>`
        : `<button type="button" class="link" data-act="q-answer" data-i="-1">I am not sure. ${q.student ? 'Let us look it up together' : 'I will look it up and write back'}</button>`}</section>`;
  },
  // Which illness each hint belongs to: the right one, and the one you picked.
  apart(q, right) {
    const line = o => { const [id, k] = o.split(':'), c = CT.rules.questions.byId(id); return `${CT.data.consult.diagnoses[c.group][k]}: ${c.ddx[k]}.`; };
    return [right, ...(q.answer !== 'look' && q.answer !== right ? [q.answer] : [])].map(o => CT.ui.terms(this.text(q, line(o)))).join(' ');
  },
  // Lower case for the middle of a sentence, except names and abbreviations.
  lower(t) { return /^[A-Z][a-z]/.test(t) && !/^(Meniere|COVID)/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; },
  act(s, el) {
    const q = s.quiz.q, i = +el.dataset.i;
    if (!q || !CT.rules.questions.answer(s, i < 0 ? 'look' : q.options[i])) return;
    const y = scrollY; CT.app.changed(); scrollTo(0, y); const box = document.querySelector('#ask .reply'); box.tabIndex = -1; box.focus({ preventScroll: true });
  }
};
