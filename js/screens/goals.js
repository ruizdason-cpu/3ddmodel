// The goal of the year on the month screen, and the awards.
CT.screens.goals = {
  // On the month screen, while planning.
  render(s) {
    const G = CT.rules.goals, u = CT.ui, p = G.progress(s), year = CT.data.START_YEAR + G.year(s.month);
    if (G.open(s)) {
      const left = CT.data.goals.chooseUntil - s.month % 12, R = CT.data.goals.reward;
      return `<section class="aim"><h2>A goal for ${year}</h2><p>Choose what this year is about. If you reach it: ${R.xp} experience, reputation +${R.reputation}, energy +${R.energy} and a party for the team.</p>
        ${u.cards('aim', `Goal for ${year}`, [...G.offer(s).map(id => ({ value: id, label: G.kind(id).name, text: `${G.kind(id).text} <b>Goal: ${G.show(G.kind(id), G.target(s, id))}</b>` })), { value: 'none', label: 'No goal for now', text: left > 1 ? `You can still choose until ${CT.MONTHS[CT.data.goals.chooseUntil - 1]}.` : 'This is the last month to choose one.' }], s.aim ? s.aim.id : 'none')}</section>`;
    }
    if (!p) return '';
    return `<section class="aim"><h3>Goal for ${year}: ${p.kind.name}</h3><p>${p.kind.text}</p><div class="aim-now"><i class="meter big"><i style="width:${(p.share * 100).toFixed(0)}%"></i></i><span><b>${G.show(p.kind, p.now)}</b> of ${G.show(p.kind, p.target)}${p.kind.most ? ' or less' : ''}</span></div>
      <p class="hint">${p.kind.atEnd ? (p.ok ? 'You are there. Hold it until December.' : 'What counts is where you are in December.') : 'You can reach it at any time before the year ends.'}</p></section>`;
  },
  medal(on) { return `<svg class="medal" viewBox="0 0 40 48" aria-hidden="true"><path d="M10 26 5 46l9-4 6 6 6-6 9 4-5-20z" fill="${on ? '#c73d17' : '#cfd4e6'}"/><circle cx="20" cy="17" r="16" fill="${on ? '#f2b431' : '#dfe3f1'}"/><circle cx="20" cy="17" r="11" fill="none" stroke="${on ? '#14265f' : '#b3bad3'}" stroke-width="2"/><path d="m20 9 2.400 5 5.500.7-4 3.800 1 5.500-4.900-2.700-4.900 2.700 1-5.500-4-3.800 5.500-.7z" fill="${on ? '#14265f' : '#b3bad3'}"/></svg>`; },
  // New awards, at the top of the debrief.
  fresh(r) {
    const list = (r.awards || []).map(id => CT.data.awards.find(a => a.id === id)).filter(Boolean);
    return list.length ? `<section class="won" aria-label="New awards">${list.map(a => `<div>${this.medal(true)}<p><b>${a.name}</b><small>${a.text}</small></p></div>`).join('')}</section>` : '';
  },
  shelf(s) {
    const got = id => s.awards.find(a => a.id === id), all = CT.data.awards.slice().sort((a, b) => !!got(b.id) - !!got(a.id));
    return `<section class="gap" id="awards"><h2>Awards</h2><p>${s.awards.length} of ${all.length}. Each one gives 10 experience.</p><ul class="shelf">${all.map(a => { const x = got(a.id); return `<li class="${x ? 'on' : ''}">${this.medal(!!x)}<p><b>${a.name}</b><small>${a.text}${x ? ` <span>${CT.monthName(+x.month)}</span>` : ''}</small></p></li>`; }).join('')}</ul></section>`;
  }
};
