// Equipment you own, what you could buy, and what is on the shelf.
CT.screens.equipment = {
  render(s) {
    const u = CT.ui, Q = CT.rules.equipment, K = CT.rules.stock, open = s.phase === 'plan', D = CT.data;
    const lock = open ? '' : `<p class="warn note">${s.phase === 'over' ? 'This run is over.' : `Finish this month's ${s.phase === 'event' ? 'situation' : s.phase === 'consult' ? 'visit' : 'debrief'} first. You can buy and repair when you plan.`}</p>`;
    const own = s.equipment.map(e => { const i = D.equipment[e.type], id = +e.id, c = Q.repairCost(s, e);
      return `<article class="person"><div class="p-who"><h3>${i.name}</h3><p>${i.blurb}</p>${e.broken ? '<p class="error">Out of order.</p>' : ''}</div><div class="p-meters">${CT.screens.team.meter('Condition', e.condition, e.condition < 35 || e.broken)}</div>
        ${open ? `<div class="p-act">${e.broken ? `<button type="button" class="go" data-act="repair" data-id="${id}">Repair for ${CT.money(c)}</button>` : ''}<button type="button" class="link" data-act="sell" data-id="${id}">Sell for ${CT.money(Q.saleValue(s, e))}</button></div>` : ''}</article>`; }).join('');
    const shop = Object.entries(D.equipment).filter(([t]) => Q.canBuy(s, t)).map(([t, i]) => { const cost = Q.price(s, t), v = i.service;
      return `<article class="cand"><h3>${i.name}</h3><p>${i.blurb}</p>${v ? `<p>You would charge about <b>${CT.money(Q.localPrice(s, v.price))}</b> each time.${v.supply ? ` Uses ${D.supplies[v.supply].name.toLowerCase()} at ${CT.money(D.supplies[v.supply].cost * s.priceIndex)} each.` : ''}${v.nurse ? ' Without a nurse, you only have time for half of them.' : ''}</p>` : ''}
        ${open ? `<button type="button" class="plain" data-act="buy" data-type="${t}" ${s.cash < cost ? 'disabled' : ''}>Buy for ${CT.money(cost)}</button>${s.cash < cost ? '<p class="hint">More than your cash today.</p>' : ''}` : `<p><b>${CT.money(cost)}</b></p>`}</article>`; }).join('');
    const stock = K.items(s).map(k => { const lots = s.stock.filter(l => l.item === k).sort((a, b) => a.last - b.last);
      return `<tr><th scope="row">${D.supplies[k].name}</th><td>${u.num(K.onHand(s, k))} ${D.supplies[k].unit}</td><td class="lots">${lots.map(l => `${u.num(l.qty)} until ${CT.shortMonth(+l.last)}`).join('<br>') || 'None'}</td></tr>`; }).join('');
    const last = s.history[s.history.length - 1];
    return `<div class="wrap"><h2>Equipment and supplies</h2>${lock}${last ? `<p>You saw ${u.num(last.result.seen)} patients last month. Use that to work out how fast each purchase would pay for itself.</p>` : ''}
      ${own || '<p class="error">You have no equipment.</p>'}
      <section class="gap" id="shelf"><h2>On the shelf</h2><div class="scroll"><table><thead><tr><th scope="col">Supply</th><th scope="col">In stock</th><th scope="col">Can be used</th></tr></thead><tbody>${stock}</tbody></table></div><p class="hint">You order supplies on the This month screen. The oldest are used first.</p></section>
      <section id="for-sale"><h2>For sale</h2><div class="people">${shop}</div></section></div>`;
  },
  act(s, a, el) {
    const Q = CT.rules.equipment, id = +el.dataset.id, e = s.equipment.find(x => x.id === id);
    if (s.phase !== 'plan') return;
    if (a === 'buy' && Q.buy(s, el.dataset.type)) CT.ui.say('Bought and installed. It works from this month.');
    if (a === 'repair' && Q.repair(s, id)) CT.ui.say('Repaired.' + (s.cash < 0 ? ' Your cash is now below zero.' : ''));
    if (a === 'sell' && e) return CT.app.ask(`Sell the ${CT.data.equipment[e.type].name.toLowerCase()}?`, `You get ${CT.money(Q.saleValue(s, e))}.${e.type === 'exam' ? ' Each doctor needs a working exam room set.' : ''}`, 'sell-yes', 'Sell', id);
    if (a === 'sell-yes') { Q.sell(s, id); CT.ui.closeDialog(); }
    CT.app.changed();
  }
};
