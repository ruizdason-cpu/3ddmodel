// The skill tree: five branches, each read from left to right.
CT.screens.skills = {
  render(s) {
    const u = CT.ui, K = CT.rules.skills, X = CT.data.xp, L = K.level(s), n = K.points(s);
    return `<div class="wrap"><h2>Skills</h2>
      <div class="xp"><p><b class="big">${n}</b> ${n === 1 ? 'skill point' : 'skill points'} to spend</p>
        <div><p>${u.num(L.have)} of ${u.num(L.need)} experience to the next point</p><i class="meter"><i style="width:${CT.clamp(L.have / L.need * 100, 0, 100)}%"></i></i></div></div>
      <p>A finished month earns ${X.month}, plus ${X.priority} for meeting your priority and ${X.forecast} for each close forecast. A simulated visit earns ${X.simulated}. A visit you do yourself earns ${X.visit} to ${K.best()}, depending on how well you do it. You cannot take a skill back, so choose with your clinic in mind.</p>
      ${CT.data.tree.map(b => this.branch(s, b)).join('')}</div>`;
  },
  branch(s, b) {
    const K = CT.rules.skills, at = Object.hasOwn(CT.data.skills, b.id), on = i => K.rank(s, b.skills[i].id) > 0 ? 'on' : '';
    // Lines between the skills. The grid has four equal columns and two equal rows, so these percentages fit any size.
    const lines = [[0, 'M12 50H25V25H37'], [0, 'M12 50H25V75H37'], [1, 'M37 25H62'], [2, 'M37 75H62'], [3, 'M62 25H75V50H87'], [4, 'M62 75H75V50H87']];
    const order = [0, 1, 3, 2, 4, 5];
    return `<section class="branch"><h3>${b.name}${at ? ` <span class="tag">now ${CT.ui.num(s.skills[b.id])}</span>` : ''}</h3><p>${b.text}</p>
      <div class="tree"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines.sort((x, y) => on(x[0]).length - on(y[0]).length).map(([i, d]) => `<path class="${on(i)}" d="${d}"/>`).join('')}</svg>
      <ol>${order.map(i => this.skill(s, b.skills[i], i)).join('')}</ol></div></section>`;
  },
  skill(s, k, i) {
    const K = CT.rules.skills, r = K.rank(s, k.id), full = r >= k.ranks, open = K.open(s, k.id), can = K.canLearn(s, k.id), pts = k.cost === 1 ? '1 point' : k.cost + ' points';
    const missing = K.needs(k.id).filter(n => !K.rank(s, n)).map(n => K.byId(n).name);
    const foot = full ? '<b class="done">Learned</b>' : !open ? `<small>First: ${missing.join(' and ')}</small>`
      : can ? `<button type="button" class="plain" data-act="learn" data-k="${k.id}" aria-label="Learn ${k.name} for ${pts}">Learn, ${pts}</button>` : `<small>Costs ${pts}</small>`;
    return `<li class="skill k${i} ${full ? 'full' : open ? 'open' : 'locked'}" id="k-${k.id}" tabindex="-1"><h4>${k.name}</h4><p>${k.text}</p>
      <div class="foot">${foot}${k.ranks > 1 ? `<span class="pips" role="img" aria-label="${r} of ${k.ranks} levels">${Array.from({ length: k.ranks }, (_, n) => `<i class="${n < r ? 'on' : ''}"></i>`).join('')}</span>` : ''}</div></li>`;
  },
  act(s, el) {
    const id = el.dataset.k;
    if (!CT.rules.skills.learn(s, id)) return;
    CT.app.changed();
    CT.ui.say(CT.rules.skills.byId(id).name + ' learned.');
    document.getElementById('k-' + id)?.focus({ preventScroll: true });
  },
  // Experience from one month, for the debrief and the logbook.
  earned(r) {
    if (!Array.isArray(r.xp) || !r.xp.length) return '';
    const u = CT.ui, total = r.xp.reduce((t, x) => t + (+x.n || 0), 0);
    return `<p class="notes tinted"><span><b>Experience +${u.num(total)}</b></span>${r.xp.map(x => `<span>${u.esc(x.label)} +${u.num(x.n)}</span>`).join('')}</p>`;
  }
};
