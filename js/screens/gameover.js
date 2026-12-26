// The report at the end of a run.
CT.screens.gameover = {
  render(s) {
    const u = CT.ui, r = CT.rules.debrief.report(s), broke = s.ended.type === 'bankruptcy';
    const max = Math.max(1, ...r.causes.map(c => c.amount)), f = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    const clinic = u.esc(s.config.clinic), when = CT.monthName(s.ended.month), sued = s.ended.type === 'malpractice';
    const legacy = s.ended.type === 'legacy', G = CT.rules.growth;
    const [title, text] = legacy ? [`You built a hospital, and handed it over in ${when}.`, `${clinic} began as a ${CT.data.towns.find(t => t.id === (s.home || s.config.town)).type === 'rural' ? 'rural' : 'city'} clinic with one doctor. Today it is a big city hospital in ${CT.rules.state.town(s).name}, with ${s.units.length} departments and people who know what to do without you.`]
      : broke ? [`${clinic} went bankrupt in ${when}.`, 'Your cash stayed below zero for too long. This report shows what led to it.']
      : sued ? [`A malpractice case closed ${clinic} in ${when}.`, 'Several patients were harmed, and their families went to court together. The judge closed the clinic. This report shows what led to it.']
      : s.ended.type === 'shutdown' ? [`Inspectors closed ${clinic} for good in ${when}.`, 'You had sanctions, orders and a final notice before this. This report shows what led to it.']
      : s.ended.type === 'license' ? [`You lost your license in ${when}.`, 'What you signed, paid or hid added up, and a judge suspended you from practice. This report shows what led to it.']
      : [`You closed ${clinic} in ${when}.`, `You left with ${CT.money(s.cash)} in cash and ${CT.money(CT.rules.finance.totalDebt(s))} in debt.`];
    return `<div class="wrap over"><section class="headline"><h2>${title}</h2><p>${text}</p></section>
      <dl class="facts">${f('You reached', G.name(s))}${f('Level', G.level(s) + ', ' + G.title(s).toLowerCase())}${f('Months open', u.num(r.months))}${f('Patients seen', u.num(r.served))}${r.taught ? f('Students taught', u.num(r.taught)) : ''}${f('Income', CT.money(r.income))}${f('Clinic result before your pay', CT.money(r.result))}${f('Paid to yourself', CT.money(r.pay))}${r.visits ? f('Your own consults', `${r.visits}, average ${u.num(r.score)} of 100`) : ''}</dl>
      ${r.months ? CT.screens.cashChart.html() + CT.screens.cashChart.trends(s) : ''}
      ${CT.screens.works.ending(s)}
      ${s.milestones.length > 1 ? `<section><h3>The road here</h3>${CT.screens.growth.story(s)}</section>` : ''}
      ${s.awards.length ? CT.screens.goals.shelf(s) : ''}
      <div class="two even"><section><h3>What cost you the most</h3>${r.causes.length ? `<ol class="causes">${r.causes.map(c => `<li><div class="d-head"><b>${c.title}</b><span>${CT.money(c.amount)}</span></div><div class="c-bar"><i style="width:${c.amount / max * 100}%"></i></div><small>${c.text}</small></li>`).join('')}</ol><p class="hint">Estimates. Some of these overlap.</p>` : '<p>No single choice stands out. The clinic needed more time or more starting cash.</p>'}</section>
      <section><h3>Warnings, and what you changed next</h3>${r.warned.length ? `<ol class="trail">${r.warned.map(w => `<li class="${w.level}"><b>${CT.monthName(w.month)}</b><p>${w.titles.map(u.esc).join('. ')}.</p><p>${w.reply === null ? 'There was no next month.' : w.reply.length ? 'You ' + u.esc(w.reply.join(', ')) + '.' : 'You kept your choices the same.'}</p></li>`).join('')}</ol>` : '<p>You had no serious warnings.</p>'}</section></div>
      ${r.law.visits || r.law.missing.length ? `<section><h3>Permits and inspections</h3><p>${r.law.visits ? `${r.law.visits} ${r.law.visits === 1 ? 'inspection' : 'inspections'}, ${r.law.clean} with nothing to correct. You paid ${CT.money(r.law.fines)} in fines${r.law.closed ? ` and spent ${r.law.closed} ${r.law.closed === 1 ? 'month' : 'months'} suspended` : ''}.` : 'No inspector had visited yet.'}</p>${r.law.missing.length ? `<p>Still missing at the end: ${r.law.missing.map(n => u.esc(n.toLowerCase())).join(', ')}.</p>` : ''}</section>` : ''}
      ${r.harmed.length ? `<section><h3>Patients who came to harm</h3><ol class="trail">${r.harmed.map(x => `<li class="${x.level > 2 ? 'final' : ''}"><b>${u.esc(x.name)}, ${CT.monthName(x.month)}</b><p>${u.esc(x.title)}. ${u.esc(x.text)}</p></li>`).join('')}</ol></section>` : ''}
      <section class="think"><p class="question">${legacy ? 'Which decision would you explain to a student of yours who is about to open a first clinic?' : s.ended.type === 'shutdown' ? 'Which paper or rule did you put off, and what were you busy with instead?' : s.ended.type === 'license' ? 'Which decision was the first step, and what did it seem to solve at the time?' : sued ? 'Which of these patients would you see again, and what would you ask first?' : broke ? 'At which month could you still have saved the clinic, and what would you have done?' : 'What would you do differently on your next first day?'}</p>
        <button type="button" class="go" data-act="new-run">Start a new run</button> <button type="button" class="plain" data-act="view" data-view="logbook">Read the logbook</button></section></div>`;
  }
};
