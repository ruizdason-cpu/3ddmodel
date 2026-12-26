// Permits: your papers, what is missing, and where you stand with each authority.
CT.screens.permits = {
  STATUS: { ok: ['In order', 'good'], filed: ['In process', ''], expired: ['Expired', 'bad'], missing: ['Missing', 'bad'] },

  render(s) {
    const u = CT.ui, W = CT.rules.law, L = s.law, d = W.data(s), open = s.phase === 'plan', items = W.items(s);
    const lock = open ? '' : `<p class="warn note">${s.phase === 'over' ? 'This run is over.' : `Finish this month's ${s.phase === 'event' ? 'situation' : s.phase === 'consult' ? 'visit' : 'debrief'} first. You can file papers when you plan.`}</p>`;
    const list = W.fileable(s), total = list.reduce((t, i) => t + W.cost(s, i), 0), todo = items.filter(i => !W.good(s, i) || W.renewable(s, i)), done = items.filter(i => !todo.includes(i));
    return `<div class="wrap"><h2>Permits</h2>${lock}${this.closure(s, open)}
      ${todo.length ? `<p>${W.missing(s).length ? `${W.missing(s).length} ${W.missing(s).length === 1 ? 'thing is' : 'things are'} missing. ` : ''}Inspectors come about once a year, and sooner after a complaint. What they find depends on this list.</p>` : '<p>Your folder is complete. Inspectors come about once a year, and sooner after a complaint.</p>'}
      ${open && list.length > 1 ? `<div class="row"><button type="button" class="go" data-act="p-all">File all ${list.length} for ${total ? CT.money(total) : 'free'}</button></div>` : ''}
      ${todo.length ? `<section id="to-file"><h3>To do</h3>${todo.map(i => this.item(s, i, open)).join('')}</section>` : ''}
      <section class="gap" id="monthly"><h3>Every month</h3>${W.practices(s).map(p => this.practice(s, p, open)).join('')}</section>
      <section class="gap" id="standings"><h3>Where you stand</h3><div class="stand">${Object.entries(d.agencies).map(([k, a]) => this.agency(s, k, a)).join('')}
        <div><h4>Your license</h4><p lang="${d.lang || 'es'}">${d.license.name}</p>${CT.screens.team.meter('Risk', L.conduct, L.conduct >= W.CONDUCT.warning)}<p class="hint">False documents, bribes and working while suspended raise it. At 100 you can no longer practice.</p></div></div></section>
      ${done.length ? `<section class="gap" id="folder"><h3>In your folder</h3>${done.map(i => this.item(s, i, open)).join('')}</section>` : ''}</div>`;
  },

  closure(s, open) {
    const W = CT.rules.law, L = s.law;
    if (!L.closed) return '';
    const b = W.blocking(s);
    return `<div class="warn final"><b>${CT.ui.esc(W.data(s).agencies[L.closed].name)} suspended your clinic</b><p>${b.length ? `Correct this to open again: ${b.map(i => i.name.toLowerCase()).join(', ')}.` : 'Everything is corrected. You can open for the second half of this month.'}</p></div>
      ${open ? CT.ui.segmented('defy', 'While the clinic is suspended', [{ value: false, label: 'Stay closed' }, { value: true, label: 'See patients behind the seals' }], !!s.choices.defy, 'Breaking the seals is a crime. If inspectors find out, your license is at risk.') : ''}`;
  },

  item(s, i, open) {
    const u = CT.ui, W = CT.rules.law, st = W.status(s, i), p = s.law.papers[i.id], [label, tone] = st === 'missing' && W.optional(s, i) ? ['Not needed yet', ''] : this.STATUS[st], cost = W.cost(s, i), renew = W.renewable(s, i), block = W.blockedBy(s, i);
    const when = i.kind === 'held' ? '' : st === 'filed' ? `Arrives in ${CT.MONTHS[p.ready % 12]}.` : p && p.until ? `${st === 'expired' ? 'Expired at the end of' : 'Valid until the end of'} ${CT.monthName(+p.until)}.` : '';
    const facts = [block.length ? cost ? CT.money(cost) : 'free' : '', i.months ? (i.months === 1 ? 'ready next month' : `takes ${i.months} months`) : 'ready at once', i.renew ? `renew every ${i.renew === 12 ? 'year' : i.renew === 24 ? 'two years' : i.renew === 36 ? 'three years' : i.renew + ' months'}` : '', i.place ? 'tied to this address' : ''].filter(Boolean).join(', ');
    const needsAct = i.kind !== 'held' && (!W.good(s, i) || renew);
    const B = CT.screens.parts;
    return `<article class="person permit ${B.brief('p-' + i.id)}" id="p-${i.id}" tabindex="-1"><div class="p-who"><h3>${u.esc(i.name)}</h3><p class="extra" lang="${W.data(s).lang || 'es'}">${u.esc(i.term)}</p></div>
      <div class="extra"><p>${u.terms(i.text)}</p></div>
      <div class="p-act"><p class="p-tags"><span class="tag ${tone}">${label}</span>${!W.good(s, i) && i.grave ? W.optional(s, i) ? ' <span class="tag">Only for surgery, births or dialysis</span>' : ' <span class="tag bad">Serious if found</span>' : ''}</p>${when ? `<p class="p-line">${when}</p>` : ''}
        ${needsAct ? (open ? block.length ? `<p class="p-line">First: ${block.map(b => b.name.toLowerCase()).join(' and ')}.</p>` : `<button type="button" class="plain" data-act="p-file" data-k="${i.id}">${renew || st === 'expired' ? 'Renew' : i.kind === 'paper' ? 'File' : 'Set up'}${cost ? ' for ' + CT.money(cost) : ', free'}</button>` : '') + `<p class="hint extra">${facts[0].toUpperCase() + facts.slice(1)}.</p>` : ''}${B.more('p-' + i.id, 'Details', u.esc(i.name))}</div></article>`;
  },

  practice(s, p, open) {
    const W = CT.rules.law, on = s.choices[p.id], o = p.options[on], cost = k => p.options[k].cost ? ' ' + CT.money(p.options[k].cost * s.priceIndex * CT.rules.state.difficulty(s).costs) : '';
    return open ? CT.ui.segmented(p.id, `${p.name} (<span lang="${W.data(s).lang || 'es'}">${p.term}</span>)`, Object.entries(p.options).map(([k, x]) => ({ value: k, label: x.name + cost(k) })), on, o.blurb) : `<p><b>${p.name}:</b> ${o.name}. ${o.blurb}</p>`;
  },

  agency(s, k, a) {
    const L = s.law, W = CT.rules.law, orders = L.orders.filter(o => o.agency === k), n = L.strikes[k], miss = W.missing(s, k).length;
    const text = L.closed === k ? 'They have suspended your clinic.' : orders.length ? `They come back after ${CT.MONTHS[orders[0].due % 12]} to check your corrections.` : n >= 2 ? 'One more serious finding closes the clinic for good.' : n ? 'You have been sanctioned once.' : 'No sanctions.';
    return `<div><h4>${a.name}</h4><p lang="${W.data(s).lang || 'es'}">${a.term}</p><p>${text} ${miss ? `Today they would find ${miss} ${miss === 1 ? 'problem' : 'problems'}.` : 'Today they would find nothing wrong.'}</p></div>`;
  },

  // On the planning screen.
  card(s) {
    const W = CT.rules.law, m = W.missing(s), link = label => `<button type="button" class="plain" data-act="view" data-view="permits">${label}</button>`;
    if (s.law.closed) return `<section class="intro shut"><h2>The clinic is suspended</h2><p>${W.blocking(s).length ? 'No patients until you correct what the inspectors found. Your bills keep arriving.' : 'Everything is corrected, so you can open for the second half of this month.'}</p>${link('Go to Permits')}</section>`;
    if (!m.length || s.month > 2) return '';
    return `<section class="papers"><p><b>${m.length} permits and rules still to deal with.</b> ${s.month < 1 ? 'Inspectors do not come this month, so this is the time.' : 'An inspector can come any month.'}</p>${link('Go to Permits')}</section>`;
  },

  // The inspector's report, inside the event.
  report(s) {
    const v = s.event && s.event.visit, W = CT.rules.law;
    if (!v) return '';
    const found = v.found.map(id => W.item(s, id)).filter(Boolean);
    return `<div class="report"><h3>${found.length ? 'What they found' : 'They found nothing wrong'}</h3>${found.length ? `<ul>${found.map(i => `<li>${CT.ui.terms(i.missing)}${i.grave ? ' <span class="tag bad">Serious</span>' : ''}</li>`).join('')}</ul>${s.event.done ? '' : `<p>${W.suspends(s, v) ? s.law.strikes[v.agency] >= 2 && s.law.finalShut ? 'You had your final notice. If you sign this report, they close the clinic for good.' : 'If you sign this report, they fine you and suspend the clinic until you correct it.' : W.fineFor(s, v.agency, v) ? 'If you sign this report, they fine you and give you a date to correct it.' : 'If you sign this report, they give you a date to correct it, without a fine.'}</p>`}` : ''}</div>`;
  },

  act(s, a, el) {
    const W = CT.rules.law;
    if (s.phase !== 'plan') return;
    if (a === 'p-all') { const n = W.fileAll(s); CT.ui.say(`${n} filed.`); return CT.app.changed(); }
    const id = el.dataset.k;
    if (W.file(s, id)) CT.ui.say(W.item(s, id).name + (s.law.papers[id].status === 'filed' ? ': filed.' : ': done.'));
    CT.app.changed();
    document.getElementById('p-' + id)?.focus({ preventScroll: true });
  },
  input(s, el) {
    if (s.phase !== 'plan') return;
    const k = el.name;
    if (k === 'defy') s.choices.defy = el.value === 'true';
    else if (['waste', 'records'].includes(k)) s.choices[k] = el.value; else return;
    CT.app.render(); document.querySelector(`[name=${k}]:checked`)?.focus({ preventScroll: true });
  }
};
