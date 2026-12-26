// Politics: who governs, what their policies do to the clinic, and the next vote. All fictional.
CT.screens.politics = {
  LABELS: { new: 'new patients', all: 'visits', fee: 'what you charge', rent: 'rent', social: 'staff contributions', supplies: 'supply prices', papers: 'permit fees', inspect: 'time between inspections', units: 'department patients' },
  GOOD: { new: 1, all: 1, fee: 1, rent: -1, social: -1, supplies: -1, papers: -1, inspect: 1, units: 1 },

  effects(id) {
    return Object.entries(CT.data.politics.policies[id].f).map(([k, v]) => { const n = Math.round((v - 1) * 100); return `<span class="tag ${n * this.GOOD[k] > 0 ? 'good' : 'bad'}">${n > 0 ? '+' : '−'}${Math.abs(n)}% ${this.LABELS[k]}</span>`; }).join(' ');
  },
  party(id) { const p = CT.data.politics.parties[id]; return `<span class="party"><i style="background:${p.color}"></i>${p.name}</span>`; },

  render(s) {
    const P = s.politics, D = CT.data.politics, u = CT.ui, cap = t => t[0].toUpperCase() + t.slice(1);
    const policies = P.policies.map(p => { const d = D.policies[p.id]; return `<article class="person"><div class="p-who"><h3>${d.name}</h3><p>${cap(D.offices[d.office].name)}</p></div><div><p>${d.text}</p></div><div><p>${this.effects(p.id)}</p><p class="hint">Until ${CT.monthName(+p.until)}.</p></div></article>`; }).join('');
    return `<div class="wrap"><h2>Politics</h2><p>Every party, politician and policy here is invented. No party is better for clinics than another: each promise helps in one way and costs in another.</p>
      ${P.race ? this.race(P.race) : ''}
      <section class="gap"><h2>In force now</h2>${policies || '<p>No policy is changing your numbers this month.</p>'}</section>
      <section class="gap"><h2>Who governs</h2><div class="stand">${Object.entries(D.offices).map(([k, o]) => { const c = P.coming.find(x => x.office === k); return `<div><h4>${cap(o.name)}</h4><p>${u.esc(P.gov[k].name)}, ${o.title}</p><p>${this.party(P.gov[k].party)}</p>${c ? `<p>${u.esc(c.name)} takes office in ${CT.monthName(+c.month)}.</p>` : ''}<p class="hint">Next vote: ${CT.monthName(P.race && P.race.office === k ? +P.race.month : +P.next[k])}</p></div>`; }).join('')}</div></section></div>`;
  },
  race(R) {
    const D = CT.data.politics, u = CT.ui, side = k => { const c = R[k], p = D.policies[c.policy], n = k === 'a' ? R.polls : 100 - R.polls; return `<div><h3>${u.esc(c.name)}</h3><p>${this.party(c.party)}</p><p><b>${p ? p.promise + '.' : 'No promise about health yet.'}</b></p>${p ? `<p>${this.effects(c.policy)}</p>` : ''}<p>${u.num(n)}% in the polls${R.backed === k ? '. <b>You support this campaign.</b>' : '.'}</p></div>`; };
    return `<section class="next"><h2>The race for ${D.offices[R.office].title}</h2><p>The vote is in ${CT.monthName(+R.month)}. Polls can be wrong, and about one promise in five is never kept.</p>
      <div class="poll" role="img" aria-label="${u.esc(R.a.name)} ${u.num(R.polls)}%, ${u.esc(R.b.name)} ${u.num(100 - R.polls)}%"><i style="width:${CT.clamp(+R.polls, 0, 100)}%;background:${D.parties[R.a.party].color}"></i><i style="flex:1;background:${D.parties[R.b.party].color}"></i></div>
      <div class="two even">${side('a')}${side('b')}</div></section>`;
  }
};
