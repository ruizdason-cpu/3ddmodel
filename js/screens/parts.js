// On a phone, a long screen is split into short parts with a row of buttons, one part at a time.
// Wide screens show everything together: the hiding is in css/style.css, under "On a phone".
CT.screens.parts = {
  // Which blocks belong to which part, in the order of the buttons. The first rule that matches a block wins.
  // A block that no rule names stays visible in every part. '' takes the name from the block's own heading.
  rules: {
    plan: [['Patient', '.patient, .visit, .quiet, .ask'], ['News', 'main > div.wrap > *, .around'], ['Money', '#plan-form aside'], ['Choices', '.aim, #your-choices'], ['Supplies', '#supplies'], ['Plan', '#your-plan']],
    consult: [['Interview', '.consult .patient, #v-interview'], ['Examine', '#v-examine, .consult > div > .warn'], ['Tests', '#v-tests'], ['Diagnosis', '#v-diagnosis'], ['Treatment', '#v-treatment'], ['Finish', '#v-finish, .consult > aside']],
    review: [['What happened', '.two > section:not(.panel, .full)'], ['Why', '.two > .panel'], ['Your score', '.two > .full']],
    debrief: [['Year', '.year'], ['Results', '.debrief > .two > section:not(:last-child)'], ['Money', '.debrief > .two > section:last-child'], ['Next', '.think'], ['Summary', '.debrief > :not(.headline, .two)']],
    growth: [['Next step', '.xp, .path, .next, .think'], ['Departments', '#units'], ['Town', '#works, #here'], ['Identity', '#focus, #look'], ['Awards', '#awards'], ['So far', '#so-far']],
    team: [['Hire', '#hiring, #hiring ~ *'], ['Students', '#pupils'], ['People', 'main > .wrap > :not(h2, .warn)']],
    equipment: [['For sale', '#for-sale'], ['On the shelf', '#shelf'], ['Yours', 'main > .wrap > :not(h2, .warn)']],
    permits: [['To do', '#to-file, main > .wrap > .row'], ['Every month', '#monthly'], ['Where you stand', '#standings'], ['Folder', '#folder']],
    skills: [['', '.branch'], ['Experience', 'main > .wrap > p']],
    finances: [['Cash', '.finances > .chart'], ['Trends', '.trends'], ['Loans', '.finances > .two'], ['Months', '#accounts']]
  },
  // The order of the buttons, where it differs from the order of the rules.
  order: { plan: ['News', 'Patient'], debrief: ['Summary'], team: ['People', 'Students'], equipment: ['Yours'] },
  chosen: {},   // the open part of each screen, until the page closes
  key: '', list: [],

  // The month screen starts again at its first part when the month or the phase changes.
  mount(s, view) {
    const kind = view !== 'month' ? view : s.phase === 'consult' && s.consult.done ? 'review' : s.phase, rules = this.rules[kind], main = document.querySelector('main');
    this.key = view === 'month' ? kind + s.month : view; this.list = [];
    if (!rules) return;
    const found = [];
    for (const [name, where] of rules) for (const el of main.querySelectorAll(where)) {
      if (el.dataset.part) continue;
      const n = name || el.querySelector('h3').firstChild.textContent.trim();
      el.dataset.part = n; if (!found.includes(n)) found.push(n);
    }
    const first = (this.order[kind] || []).filter(n => found.includes(n));
    this.list = [...first, ...found.filter(n => !first.includes(n))];
    if (this.list.length < 2) return;
    main.insertAdjacentHTML('afterbegin', `<div class="parts-bar" role="group" aria-label="Parts of this screen">${this.list.map(n => `<button type="button" data-act="part" data-to="${CT.ui.esc(n)}">${CT.ui.esc(n)}</button>`).join('')}</div>`);
    main.insertAdjacentHTML('beforeend', '<div class="wrap parts-next"><button type="button" class="plain" data-act="part"></button></div>');
    this.paint();
  },
  paint() {
    const now = this.list.includes(this.chosen[this.key]) ? this.chosen[this.key] : this.list[0], next = this.list[this.list.indexOf(now) + 1];
    document.querySelectorAll('main [data-part]').forEach(el => el.classList.toggle('off', el.dataset.part !== now));
    // The month screen is two blocks with their own space around them. One with nothing open goes away.
    document.querySelectorAll('main > .wrap:not(.parts-next)').forEach(w => w.classList.toggle('off', w.id === 'plan-form' ? !w.querySelector('[data-part]:not(.off)') : [...w.children].every(x => x.classList.contains('off'))));
    const bar = document.querySelector('.parts-bar');
    for (const b of bar.children) { const on = b.dataset.to === now; on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); if (on) bar.scrollLeft = b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2; }
    const go = document.querySelector('.parts-next'); go.hidden = !next;
    if (next) { go.firstChild.dataset.to = next; go.firstChild.textContent = 'Next: ' + next; }
  },
  open(name) { this.chosen[this.key] = name; if (this.list.length > 1) this.paint(); },
  // A button of the row, or "Next" at the bottom: open the part and go to its start.
  go(name) {
    this.open(name);
    CT.app.toTop();
    [...document.querySelector('.parts-bar').children].find(b => b.dataset.to === name)?.focus({ preventScroll: true });
  },
  // Before the game scrolls or moves the cursor to something, open the part it is in.
  reveal(el) { const p = el && el.closest('[data-part]'); if (p && p.classList.contains('off')) this.open(p.dataset.part); }
};
