// Growth: your level, the way to the next kind of clinic, the building project, and your departments.
CT.screens.growth = {
  plan: { town: '', bank: true },   // what the player is looking at before starting a project

  render(s) {
    const G = CT.rules.growth, open = s.phase === 'plan';
    const lock = open ? '' : `<p class="warn note">${s.phase === 'over' ? 'This run is over.' : `Finish this month's ${s.phase === 'event' ? 'situation' : s.phase === 'consult' ? 'visit' : 'debrief'} first. You can build and change departments when you plan.`}</p>`;
    return `<div class="wrap"><h2>Growth</h2>${lock}${this.path(s)}${s.project ? this.project(s, open) : this.next(s, open)}
      ${s.tier >= 2 ? `<section class="gap" id="units"><h2>Departments</h2>${this.units(s, open)}</section>` : ''}
      ${CT.screens.works.section(s, open)}${CT.screens.look.focus(s, open)}${CT.screens.look.section(s, open)}
      <section class="gap" id="here"><h2>${CT.rules.state.town(s).name}</h2><p>${CT.rules.state.town(s).note}</p>${CT.ui.traits(CT.rules.state.town(s))}</section>
      ${CT.screens.goals.shelf(s)}
      <section class="gap" id="so-far"><h2>So far</h2>${this.story(s)}</section></div>`;
  },

  // The five steps, from the first room to the hospital.
  path(s) {
    const G = CT.rules.growth, u = CT.ui;
    return `<div class="xp"><p><b class="big">${G.level(s)}</b> ${G.title(s)}</p><p>Your level goes up with every skill point you earn. You run a <b>${G.name(s).toLowerCase()}</b> in ${CT.rules.state.town(s).name}.</p></div>
      <ol class="path">${CT.data.tiers.map(t => `<li class="${t.id < s.tier ? 'done' : t.id === s.tier ? 'now' : ''}" ${t.id === s.tier ? 'aria-current="step"' : ''}><i aria-hidden="true">${this.icon(t.id)}</i><b>${G.name(s, t.id)}</b><small>${t.id === s.tier ? 'You are here' : t.id < s.tier ? 'Done' : t.minPeople ? `Towns of ${u.num(t.minPeople)} or more` : 'Any town'}</small></li>`).join('')}</ol>`;
  },
  icon(n) {
    const w = [22, 30, 34, 40, 34][n - 1], h = [18, 26, 38, 44, 62][n - 1], x = 35 - w / 2, y = 72 - h, floors = [1, 2, 3, 3, 5][n - 1], cols = [2, 3, 3, 4, 3][n - 1];
    const win = Array.from({ length: floors * cols }, (_, i) => `<rect x="${x + 4 + (i % cols) * (w - 6) / cols}" y="${y + 5 + Math.floor(i / cols) * (h - 6) / floors}" width="${(w - 8) / cols - 2}" height="5"/>`).join('');
    return `<svg viewBox="0 0 70 76"><path class="g" d="M4 72h62"/><rect class="b" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.500"/><g class="w">${win}</g></svg>`;
  },

  next(s, open) {
    const G = CT.rules.growth, u = CT.ui;
    if (s.tier >= 5) return `<section class="think"><h3>You run a big city hospital</h3><p>${G.canRetire(s) ? 'A year has passed, and the hospital works. You can go on, or hand it over to your team and read the story of how you got here.' : `This is where you were going. Run it for a year, until ${CT.monthName(s.since + 12)}, and you can hand it over with your work done.`}</p>${G.canRetire(s) ? '<button type="button" class="go" data-act="g-retire">Hand over the hospital</button>' : ''}</section>`;
    const t = G.data(s.tier + 1), list = G.requirements(s), left = list.filter(r => !r.ok).length, ready = !left, towns = G.towns(t.id), here = CT.rules.state.town(s);
    if (!towns.some(x => x.id === this.plan.town)) this.plan.town = (towns.find(x => x.id === here.id) || towns[0]).id;
    return `<section class="next"><h2>Next: ${t.name.toLowerCase()}</h2><p>${t.blurb}</p>
      <dl class="facts"><div><dt>Consulting rooms</dt><dd>+${t.rooms - G.tier(s).rooms}</dd></div><div><dt>Your own team</dt><dd>up to ${G.data(t.id).people + CT.data.staff.places.plaza.people}</dd></div><div><dt>People it will need</dt><dd>about ${CT.rules.crew.count(CT.rules.crew.needs(s, t.id, Math.max(s.panel, t.need.panel)))}</dd></div><div><dt>Departments</dt><dd>${t.slots}</dd></div><div><dt>Rent</dt><dd>${(t.rent / G.tier(s).rent).toFixed(1)} times as high</dd></div></dl>
      <h3>${ready ? 'You are ready' : `${left} of ${list.length} still to reach`}</h3>
      <ul class="checks">${list.map(r => `<li class="${r.ok ? 'ok' : ''}"><i aria-hidden="true"></i><span><b>${r.label}</b> <small>${r.ok ? 'Done' : 'Not yet'}, ${r.now}</small></span></li>`).join('')}</ul>
      ${ready && open ? this.offer(s, t, towns, here) : ready ? '' : `<p class="hint">Building in ${(towns.find(x => x.id === here.id) || towns[0]).name} would cost about ${CT.money(G.cost(s, t.id, (towns.find(x => x.id === here.id) || towns[0]).id))}. The bank can lend ${CT.pct(CT.data.expansion.share)} of it.</p>`}</section>`;
  },
  offer(s, t, towns, here) {
    const G = CT.rules.growth, P = this.plan, q = G.quote(s, P.town, P.bank), town = CT.data.towns.find(x => x.id === P.town), move = town.id !== here.id, row = (a, b, k) => `<div class="${k || ''}"><dt>${a}</dt><dd>${b}</dd></div>`;
    return `<div class="two even"><div><div class="field"><label for="g-town">Where to build</label><select id="g-town" name="g-town">${towns.map(x => `<option value="${x.id}" ${x.id === P.town ? 'selected' : ''}>${x.name}${x.id === here.id ? ' (stay here)' : ''}, ${CT.money(G.cost(s, t.id, x.id))}</option>`).join('')}</select></div>
        <p>${move ? `${town.note}</p>${CT.ui.traits(town)}<p>The usual consult fee there is ${CT.money(town.fee * s.priceIndex)}, and an ordinary local rents for ${CT.money(town.rent * s.priceIndex)}. About a third of your regular patients would follow you, and you would have to earn your name again.` : 'Your patients and your name stay with you.'}</p>
        ${CT.ui.segmented('g-bank', 'How to pay', [{ value: true, label: `Bank pays ${CT.pct(CT.data.expansion.share)}` }, { value: false, label: 'Pay it all yourself' }], P.bank)}</div>
      <div><dl class="sums">${row('Total cost', CT.money(q.cost))}${q.loan ? row('Paid by the bank', CT.money(q.loan)) : ''}${row('First payment, today', CT.money(q.first), 'total')}${row(`Then each month, for ${q.months} months`, CT.money(q.monthly))}${q.loan ? row(`Loan payment after opening, for ${CT.data.expansion.months / 12} years`, CT.money(q.payment)) : ''}</dl>
        <button type="button" class="go" data-act="g-start" ${s.cash < q.first ? 'disabled' : ''}>Start building</button>${s.cash < q.first ? `<p class="hint">You have ${CT.money(s.cash)} today.</p>` : `<p class="hint">You would keep ${CT.money(s.cash - q.first)}. Your clinic stays open while they build.</p>`}</div></div>`;
  },
  project(s, open) {
    const G = CT.rules.growth, p = s.project, t = G.data(p.tier), town = CT.data.towns.find(x => x.id === p.town);
    return `<section class="next"><h2>Under construction: ${t.name.toLowerCase()} in ${town.name}</h2><i class="meter big"><i style="width:${CT.clamp((p.months - p.left) / p.months * 100, 3, 100)}%"></i></i>
      <p>It opens in ${CT.monthName(s.month + Math.max(1, +p.left))}. ${p.rest ? `You still owe the builder ${CT.money(p.rest)}, at ${CT.money(G.installment(s))} a month.` : 'Everything is paid.'}${p.loan ? ` The bank's ${CT.money(p.loan)} becomes your loan on opening day.` : ''}</p>
      <p>Opening at a new address means new permits. ${t.id >= 3 ? 'Surgery, births and dialysis also need a sanitary license, which takes two months.' : 'Save a little for them.'}</p>
      ${open ? '<button type="button" class="link" data-act="g-cancel">Stop the project</button>' : ''}</section>`;
  },

  units(s, open) {
    const U = CT.rules.units, G = CT.rules.growth, slots = G.tier(s).slots, D = CT.data.units, q = U.quality(s), yours = U.yours(s).length;
    const shop = Object.keys(D).filter(id => !U.get(s, id) && D[id].tier <= s.tier + 1), shut = shop.filter(id => U.blocked(s, id)).length, B = CT.screens.parts;
    return `<p>${s.units.length ? `${s.units.length} of ${slots} spaces in use, with ${CT.ui.num(U.staffCount(s))} people working in them. Average quality is <b>${Math.round(q)}</b> of 100. ${yours ? `You lead ${yours === s.units.length ? yours === 1 ? 'it' : 'all of them' : yours} yourself${yours > 2 ? ', and that is more than one person can do well' : ''}.` : 'Your team leads all of them.'}` : `You have space for ${slots}. Each department has its own team, costs money every month and brings its own patients.`}</p>
      ${s.units.map(x => this.unit(s, x, open)).join('')}
      <div id="new-units"><h3 class="gap-s">Departments you could open</h3><p class="phone-line hint">Tap a price to open that department, or its name to read more.</p><div class="${B.brief('u-shut')}"><div class="people shop">${shop.map(id => this.shop(s, id, open)).join('')}</div>${shut ? B.more('u-shut', `${shut} you cannot open yet`, 'departments') : ''}</div></div>`;
  },
  unit(s, x, open) {
    const U = CT.rules.units, u = CT.ui, d = D(x.id), h = U.head(s, x.id), l = x.last, goal = U.target(s, x, s.choices), net = l ? l.income - l.cost : 0;
    function D(id) { return CT.data.units[id]; }
    return `<article class="person unit ${CT.screens.parts.brief('u-' + x.id)}" id="u-${x.id}"><div class="p-who"><h3>${d.name}</h3><p class="extra" lang="es">${d.term}</p>${l ? `<p class="phone-line result">${CT.signed(net)}</p>` : ''}<p class="phone-line">${l ? `${u.num(l.patients)} patients. ` : 'Opens this month. '}Quality ${u.num(x.q)}${Math.abs(goal - x.q) < 4 ? '' : `, ${goal > x.q ? 'rising' : '<b class="neg">falling</b>'} toward ${Math.round(goal)}`}.</p>${l ? `<p class="extra">${u.num(l.patients)} patients last month. It ${net >= 0 ? 'earned' : 'lost'} <b class="${net < 0 ? 'neg' : ''}">${CT.money(Math.abs(net))}</b>, from ${CT.money(l.income)} of income.</p>` : `<p class="extra">${d.blurb}</p><p class="wide-line">It opens this month.</p>`}${s.month - x.since < 5 && l ? '<p class="hint extra">Still new, so patients are finding it.</p>' : ''}</div>
      <div class="p-meters extra">${CT.screens.team.meter('Quality', x.q, x.q < 40)}<p class="hint">${Math.abs(goal - x.q) < 4 ? 'Steady with this leader and budget.' : goal > x.q ? `Improving toward ${Math.round(goal)}.` : `Falling toward ${Math.round(goal)}.`}</p></div>
      ${CT.screens.parts.more('u-' + x.id, `Led by ${h ? u.esc(h.name) : 'you'}, ${CT.data.budgets[x.budget].name.toLowerCase()} budget`, d.name)}${open ? `<div class="p-act extra"><div class="field"><label for="head-${x.id}">Led by</label><select id="head-${x.id}" name="head-${x.id}"><option value="">You</option>${U.leaders(s).map(p => `<option value="${+p.id}" ${h === p ? 'selected' : ''}>${u.esc(p.name)}, ${CT.data.staff.roles[p.role].name.toLowerCase()}, skill ${p.skill * 10}${p.leads && p.leads !== x.id ? ` (leads ${D(p.leads).name.toLowerCase()})` : ''}</option>`).join('')}</select></div>
        ${u.segmented('budget-' + x.id, 'Budget', Object.entries(CT.data.budgets).map(([k, b]) => ({ value: k, label: b.name })), x.budget, `${CT.data.budgets[x.budget].blurb} Fixed costs of ${CT.money(U.fixed(s, x))} a month.`)}
        <button type="button" class="link" data-act="u-shut" data-k="${x.id}">Close it</button></div>` : `<div class="extra"><p>Led by ${h ? u.esc(h.name) : 'you'}. ${CT.data.budgets[x.budget].name} budget.</p></div>`}</article>`;
  },
  shop(s, id, open) {
    const U = CT.rules.units, d = CT.data.units[id], cost = U.openCost(s, id), why = U.blocked(s, id), f = U.forecast(s, id);
    const n = Math.round(f.patients / 5) * 5, net = Math.round(f.net / 1000) * 1000, B = CT.screens.parts;
    return `<article class="cand ${why ? 'dim' : ''} ${B.brief('s-' + id)}"><h3>${d.name}</h3><p class="phone-line">${d.price ? `${CT.signed(net)} a month` : `Costs about ${CT.money(-net)} a month`}</p><p class="extra">${d.blurb}</p><p class="wide-line">${d.price ? `At full speed here: about ${CT.ui.num(Math.round(f.patients / 5) * 5)} patients a month, and ${CT.money(Math.round(f.net / 1000) * 1000)} after its own costs.` : `It costs about ${CT.money(-Math.round(f.net / 1000) * 1000)} a month.`}</p>
      ${why ? `<p class="hint">${why}</p>` : ''}${open && !why ? `<button type="button" class="plain" data-act="u-open" data-k="${id}" aria-label="Open ${d.name.toLowerCase()} for ${CT.money(cost)}" ${s.cash < cost ? 'disabled' : ''}><span class="wide">Open for </span>${CT.money(cost)}</button>${s.cash < cost ? '<p class="hint extra">More than your cash today.</p>' : ''}` : `<p class="cost"><b>${CT.money(cost)}</b><span class="wide"> to open</span></p>`}${B.more('s-' + id, 'Details', d.name)}</article>`;
  },

  story(s) {
    return `<ol class="story">${s.milestones.map(m => `<li><b>${CT.monthName(+m.month)}</b> ${CT.ui.esc(m.text)}</li>`).join('')}</ol>${s.taught ? `<p>${CT.ui.num(s.taught)} ${s.taught === 1 ? 'student has' : 'students have'} learned from you.</p>` : ''}`;
  },

  // On the planning screen: the step that matters now.
  card(s) {
    const G = CT.rules.growth, link = (l, to = 'Next step') => `<button type="button" class="plain" data-act="view" data-view="growth" data-to="${to}">${l}</button>`;
    if (s.project) return `<section class="papers"><p><b>Your ${G.data(s.project.tier).name.toLowerCase()} opens in ${CT.MONTHS[(s.month + Math.max(1, +s.project.left)) % 12]}.</b> This month you pay the builder ${CT.money(G.installment(s))}.</p>${link('See the project')}</section>`;
    if (s.tier < 5 && G.ready(s)) return `<section class="papers"><p><b>You are ready for a ${G.data(s.tier + 1).name.toLowerCase()}.</b> Compare towns, costs and a bank loan.</p>${link('Plan the move')}</section>`;
    const free = G.tier(s).slots - s.units.length;
    if (s.tier >= 2 && free > 0 && Object.keys(CT.data.units).some(id => CT.rules.units.canOpen(s, id))) return `<section class="papers"><p><b>You have space for ${free === 1 ? 'one more department' : free + ' more departments'}.</b></p>${link('Choose a department', 'Open more')}</section>`;
    if (G.canRetire(s)) return `<section class="papers"><p><b>Your hospital has completed its first year.</b> You can hand it over, or keep going.</p>${link('See Growth')}</section>`;
    return '';
  },

  act(s, a, el) {
    const G = CT.rules.growth, U = CT.rules.units, k = el.dataset.k, P = this.plan;
    if (s.phase !== 'plan') return;
    if (a === 'g-start') { if (G.start(s, P.town, P.bank)) CT.ui.say('The builders start this week.'); CT.app.changed(true); return; }
    if (a === 'g-cancel') return CT.app.ask('Stop the project?', 'You lose everything you have paid to the builder, and nothing opens.', 'g-cancel-yes', 'Stop the project');
    if (a === 'g-cancel-yes') { G.cancel(s); CT.ui.closeDialog(); }
    if (a === 'g-retire') return CT.app.ask('Hand over the hospital?', 'The run ends here, with the story of how you built it.', 'g-retire-yes', 'Hand it over');
    if (a === 'g-retire-yes') { CT.ui.closeDialog(); if (G.retire(s)) CT.app.view = 'month'; return CT.app.changed(true); }
    if (a === 'u-open' && U.open(s, k)) { CT.screens.parts.opened.add('u-' + k); CT.ui.say(`${CT.data.units[k].name} is open. Choose who leads it.`); }
    if (a === 'u-shut') return s.units.some(x => CT.data.units[x.id].needs === k) ? CT.ui.say(`Another department needs ${CT.data.units[k].name.toLowerCase()}. Close that one first.`) : CT.app.ask(`Close ${CT.data.units[k].name.toLowerCase()}?`, `Severance and leases cost ${CT.money(U.closeCost(s, k))}, and your team will notice.`, 'u-shut-yes', 'Close it', 0, k);
    if (a === 'u-shut-yes') { U.shut(s, k); CT.ui.closeDialog(); }
    CT.app.changed();
    if (a === 'u-open') { const x = document.getElementById('u-' + k); CT.screens.parts.reveal(x); x?.scrollIntoView({ block: 'center' }); }
  },
  input(s, el) {
    if (CT.screens.look.input(s, el)) return;
    if (el.name === 'focus') { if (s.phase === 'plan' && CT.rules.identity.setFocus(s, el.value)) { const y = scrollY; CT.app.changed(); scrollTo(0, y); document.querySelector(`[name=focus][value=${el.value}]`).focus({ preventScroll: true }); } return; }
    if (s.phase !== 'plan') return;
    const k = el.name;
    if (k === 'g-town') this.plan.town = el.value;
    else if (k === 'g-bank') this.plan.bank = el.value === 'true';
    else if (k.startsWith('head-')) CT.rules.units.setHead(s, k.slice(5), +el.value);
    else if (k.startsWith('budget-')) CT.rules.units.setBudget(s, k.slice(7), el.value); else return;
    const y = scrollY; CT.app.render(); scrollTo(0, y); (document.querySelector(`input[name="${k}"]:checked`) || document.getElementById(k))?.focus({ preventScroll: true });
  }
};
