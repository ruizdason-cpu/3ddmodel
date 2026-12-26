// Works for the town, on the Growth screen and in the ending.
CT.screens.works = {
  effects(fx, keep) {
    const one = { new: v => `New patients +${Math.round(v * 100)}%`, units: v => `Department patients +${Math.round(v * 100)}%`, satisfaction: v => `Satisfaction +${v}`, energy: v => `Your energy +${v} a month`, morale: v => `Team morale +${v}`, rep: v => `Reputation +${v} a month`, quality: v => `Department quality +${v}`, learn: v => `Students learn ${Math.round(v * 100)}% more`, bills: v => `Power and water −${Math.round(v * 100)}%` };
    return Object.entries(fx).map(([k, v]) => `<span>${one[k](v)}</span>`).join('') + (keep ? `<span>Upkeep ${CT.money(keep)} a month</span>` : '');
  },
  section(s, open) {
    const W = CT.rules.works, u = CT.ui, here = W.here(s), b = W.building(s), can = Object.entries(CT.data.works).filter(([id, d]) => d.tier <= s.tier && !here.some(w => w.id === id)), later = Object.values(CT.data.works).filter(d => d.tier > s.tier).length;
    if (s.tier < 2) return '';
    return `<section class="gap" id="works"><h2>For the town</h2><p>Money can do more than grow a clinic. Each work costs a lot once and a little every month, and stays after you have gone. You can name it after someone.</p>
      ${here.length ? `<ul class="works">${here.map(w => `<li><b>${u.esc(W.title(w))}</b> <small>${w.left > 0 ? `Opens in ${CT.monthName(s.month + +w.left)}` : `Since ${CT.monthName(w.since + W.info(w).months)}`}</small><p class="notes">${this.effects(W.info(w).fx, W.info(w).keep * s.priceIndex)}</p></li>`).join('')}</ul>` : ''}
      ${can.length ? `<div class="work-list">${can.map(([id, d]) => { const no = W.blocked(s, id); return `<article class="cand"><h3>${d.name}</h3><p>${d.text}</p><p class="notes">${this.effects(d.fx, d.keep * s.priceIndex)}</p><p><b>${CT.money(W.cost(s, id))}</b>, ready in ${d.months} ${d.months === 1 ? 'month' : 'months'}.</p>
        ${!open ? '' : no ? `<p class="hint">${no}</p>` : `<details class="more"><summary>Build it</summary><form data-work="${id}"><div class="field"><label for="w-${id}">Name it after someone (optional)</label><input id="w-${id}" maxlength="40" autocomplete="off"></div><button type="submit" class="go">Pay ${CT.money(W.cost(s, id))}</button></form></details>`}</article>`; }).join('')}</div>` : ''}
      ${later ? `<p class="hint">${later} more ${later === 1 ? 'work opens' : 'works open'} up as your clinic grows.</p>` : ''}</section>`;
  },
  submit(s, form) {
    const id = form.dataset.work, ok = CT.rules.works.start(s, id, document.getElementById('w-' + id).value);
    CT.ui.say(ok ? 'Work begins this week.' : 'That is not possible today.');
    if (ok) { CT.app.changed(); document.getElementById('works').scrollIntoView({ block: 'start' }); }
  },
  // In the final report.
  ending(s) {
    const list = s.works.filter(w => w.left <= 0);
    return list.length ? `<section class="left"><h3>What stays behind</h3><ul>${list.map(w => `<li>${CT.data.towns.find(t => t.id === w.town).name} has ${CT.data.works[w.id].left}${w.name ? `. It carries the name of ${CT.ui.esc(w.name)}` : ''}.</li>`).join('')}</ul></section>` : '';
  }
};
