// The report at the end of a run.
CT.screens.gameover = {
  render(s) {
    const u = CT.ui, r = CT.rules.debrief.report(s), broke = s.ended.type === 'bankruptcy';
    const max = Math.max(1, ...r.causes.map(c => c.amount)), f = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    const clinic = u.esc(s.config.clinic), when = CT.monthName(s.ended.month), sued = s.ended.type === 'malpractice';
    const [title, text] = broke ? [`${clinic} went bankrupt in ${when}.`, 'Your cash stayed below zero for too long. This report shows what led to it.']
      : sued ? [`A malpractice case closed ${clinic} in ${when}.`, 'Several patients were harmed, and their families went to court together. The judge closed the clinic. This report shows what led to it.']
      : [`You closed ${clinic} in ${when}.`, `You left with ${CT.money(s.cash)} in cash and ${CT.money(CT.rules.finance.totalDebt(s))} in debt.`];
    return `<div class="wrap over"><section class="headline"><h2>${title}</h2><p>${text}</p></section>
      <dl class="facts">${f('Months open', u.num(r.months))}${f('Patients seen', u.num(r.seen))}${f('Income', CT.money(r.income))}${f('Clinic result before your pay', CT.money(r.result))}${f('Paid to yourself', CT.money(r.pay))}${r.visits ? f('Your own consults', `${r.visits}, average ${u.num(r.score)} of 100`) : ''}</dl>
      ${r.months ? CT.screens.cashChart.html() : ''}
      <div class="two even"><section><h3>What cost you the most</h3>${r.causes.length ? `<ol class="causes">${r.causes.map(c => `<li><div class="d-head"><b>${c.title}</b><span>${CT.money(c.amount)}</span></div><div class="c-bar"><i style="width:${c.amount / max * 100}%"></i></div><small>${c.text}</small></li>`).join('')}</ol><p class="hint">Estimates. Some of these overlap.</p>` : '<p>No single choice stands out. The clinic needed more time or more starting cash.</p>'}</section>
      <section><h3>Warnings, and what you changed next</h3>${r.warned.length ? `<ol class="trail">${r.warned.map(w => `<li class="${w.level}"><b>${CT.monthName(w.month)}</b><p>${w.titles.map(u.esc).join('. ')}.</p><p>${w.reply === null ? 'There was no next month.' : w.reply.length ? 'You ' + u.esc(w.reply.join(', ')) + '.' : 'You kept your choices the same.'}</p></li>`).join('')}</ol>` : '<p>You had no serious warnings.</p>'}</section></div>
      ${r.harmed.length ? `<section><h3>Patients who came to harm</h3><ol class="trail">${r.harmed.map(x => `<li class="${x.level > 2 ? 'final' : ''}"><b>${u.esc(x.name)}, ${CT.monthName(x.month)}</b><p>${u.esc(x.title)}. ${u.esc(x.text)}</p></li>`).join('')}</ol></section>` : ''}
      <section class="think"><p class="question">${sued ? 'Which of these patients would you see again, and what would you ask first?' : broke ? 'At which month could you still have saved the clinic, and what would you have done?' : 'What would you do differently on your next first day?'}</p>
        <button type="button" class="go" data-act="new-run">Start a new run</button> <button type="button" class="plain" data-act="view" data-view="logbook">Read the logbook</button></section></div>`;
  }
};
