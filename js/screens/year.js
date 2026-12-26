// The report of the year, in the December debrief and in the logbook.
CT.screens.year = {
  render(s, month) {
    const o = CT.rules.year.report(s, month), u = CT.ui;
    if (!o) return '';
    const ago = o.first ? 'on opening day' : 'a year ago', n = v => Math.round(v).toLocaleString('en-US'), $ = v => CT.money(v);
    const tile = (label, x, fmt, what) => { const d = x.before === null ? null : x.now - x.before; return `<div><dt>${label}</dt><dd>${fmt(x.now)}</dd>${d === null ? '' : `<small>${Math.round(d) === 0 ? 'the same as' : `${fmt(Math.abs(d))} ${d > 0 ? 'more' : 'less'} than`} ${what}</small>`}</div>`; };
    const max = o.costs.length ? o.costs[0][1] : 1, all = o.costs.reduce((t, c) => t + c[1], 0), costs = o.costs.slice(0, 7), rest = o.costs.slice(7).reduce((t, c) => t + c[1], 0);
    return `<section class="year"><h2>Your year ${o.year}</h2><dl class="tiles">${tile('Patients seen', o.visits, n, 'last year')}${tile('What the clinic earned', o.result, $, 'last year')}${tile('What you paid yourself', o.pay, $, 'last year')}${tile('Regular patients', o.panel, n, ago)}${tile('Reputation', o.reputation, n, ago)}</dl>
      <div class="two even"><div><h3>Where the money went</h3><ul class="causes">${[...costs, ...(rest ? [['Everything else', rest]] : [])].map(c => `<li><div class="d-head"><b>${c[0]}</b><span>${$(c[1])}, ${CT.pct(c[1] / all)}</span></div><div class="c-bar"><i style="width:${(Math.min(1, c[1] / max) * 100).toFixed(1)}%"></i></div></li>`).join('')}</ul></div>
      <div><h3>The months to remember</h3><p>Best: <b>${CT.monthName(o.best.month)}</b>, when the clinic ${o.best.result.clinicResult < 0 ? 'lost only' : 'earned'} ${$(Math.abs(o.best.result.clinicResult))}.${o.worst ? ` Hardest: <b>${CT.monthName(o.worst.month)}</b>, when it ${o.worst.result.clinicResult < 0 ? 'lost' : 'earned only'} ${$(Math.abs(o.worst.result.clinicResult))}.` : ''} Your lowest energy was ${n(o.tired)}.</p>
        ${o.decisions.length ? `<h3>Decisions you made</h3><ul class="trail">${o.decisions.map(d => `<li><b>${u.esc(d.title)}</b><p>${CT.MONTHS[d.month % 12]}: ${u.esc(d.choice)}</p></li>`).join('')}</ul>` : ''}</div></div>
      <p class="question">${o.question}</p></section>`;
  }
};
