// The local paper, the situation in town, and your competitor.
CT.screens.local = {
  paper(s) {
    const t = CT.rules.state.town(s), u = CT.ui;
    if (!s.local.news.length || s.phase === 'over') return '';
    return `<section class="paper" aria-label="Local paper"><header><b>${CT.data.paper[t.type]} ${t.name}</b><span>${CT.monthName(s.month)}</span></header><ul>${s.local.news.map(n => `<li>${u.esc(n)}</li>`).join('')}</ul></section>`;
  },
  render(s) {
    const L = CT.rules.local, n = L.now(s), u = CT.ui, r = s.rival;
    if (!n && !r) return '';
    const left = n ? s.local.now.until - s.month + 1 : 0;
    return `<section class="around"><h2>Around you</h2>${n ? `<article><h3>${n.name}</h3><p>${n.text}</p>
        ${u.cards('stance', 'Your answer this month', n.stances.map(x => { const c = L.stanceCost(s, x); return { value: x.id, label: x.label, text: `${x.text}${c ? ` <b>${c > 0 ? 'Costs ' + CT.money(c) : 'Pays ' + CT.money(-c)} a month.</b>` : ''}` }; }), L.stance(s).id)}
        <p class="hint">${left > 2 ? 'People expect it to last a few months. You can change your answer every month.' : 'It should be over soon.'}</p></article>` : ''}
      ${r ? `<article><h3>Your competitor: ${u.esc(r.name)}</h3><p>${CT.data.rivals.types[r.type].text}</p>${CT.screens.team.meter('Strength', r.power, r.power > 55)}
        ${u.segmented('answer', 'How you compete', L.answers(s).map(a => ({ value: a.id, label: a.name })), L.answer(s).id || s.choices.answer, this.hint(s))}</article>` : ''}</section>`;
  },
  hint(s) { const a = CT.data.rivals.answers[s.choices.answer] || CT.data.rivals.answers.ignore, c = a.cost ? Math.round(a.cost * CT.rules.local.scale(s) / 50) * 50 : 0, p = CT.rules.local.pull(s, s.choices).new; return `${a.text}${c ? ` ${CT.money(c)} a month.` : ''} At the moment about ${CT.pct(p)} of new patients go there instead.`; },
  input(s, k) { if (k === 'answer') document.getElementById('answer-hint').textContent = this.hint(s); }
};
