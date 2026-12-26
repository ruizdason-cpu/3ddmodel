// Past plans and debriefs, newest first.
CT.screens.logbook = {
  render(s) {
    const u = CT.ui, h = s.history, rep = CT.rules.debrief.report(s);
    return `<div class="wrap"><h2>Logbook</h2>${h.length ? `<p>You met your priority in ${rep.met} of ${h.length} months. ${rep.forecast === null ? '' : `Your patient forecasts have been off by ${CT.pct(rep.forecast)} on average.`}${rep.visits ? ` You have seen ${rep.visits} ${rep.visits === 1 ? 'patient' : 'patients'} yourself, with the right diagnosis in ${rep.right} and an average of ${u.num(rep.score)} points of 100.` : ''}</p>
      ${h.slice().reverse().map(r => `<details class="log"><summary><b>${CT.monthName(r.month)}</b> <span>${CT.screens.debrief.headline(r)}${CT.rules.year.due(r) ? ', with the report of the year' : ''}</span></summary>
        ${CT.rules.year.due(r) ? CT.screens.year.render(s, r.month) : ''}${r.event && r.event.done ? `<p>${u.esc(r.event.title || CT.rules.events.byId(r.event.id)?.title)}: you chose “${u.esc(r.event.choice)}”. ${u.esc(r.event.result)}</p>` : ''}${CT.screens.skills.earned(r)}${r.consult ? CT.screens.consult.card(r.consult) : ''}${CT.screens.debrief.body(r)}${r.reflection ? `<blockquote><p>${u.esc(r.reflection)}</p><footer>Your reflection</footer></blockquote>` : ''}</details>`).join('')}` : '<p>Each month you finish is kept here, with your plan, the result and your reflection.</p>'}</div>`;
  }
};
