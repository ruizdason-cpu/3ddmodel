// The mentor's card on the month screen, and the "How the game works" page.
CT.screens.guide = {
  render(s) {
    const G = CT.data.guide, g = CT.rules.guide.now(s), first = s.month < G.months.length;
    if (!g) return '';
    const go = (x, label) => x.view ? `<button type="button" class="link" data-act="view" data-view="${x.view}">${label}</button>` : x.at ? `<button type="button" class="link" data-act="h-go" data-at="${x.at}">${label}</button>` : '';
    return `<section class="guide" aria-label="Advice"><div class="g-face">${CT.screens.team.face({ name: G.name, role: 'doctor', morale: 80 })}</div><div><p class="g-who"><b>${G.name}</b> ${s.month === 0 ? G.job + '.' : ''}</p><p class="g-say">${g.say}</p>
      ${first ? `<ul class="checks one">${g.steps.map(x => `<li class="${x.done && x.done(s) ? 'ok' : ''}"><i aria-hidden="true"></i><span>${x.done && x.done(s) ? '<span class="sr">Done: </span>' : ''}${x.text} ${go(x, x.view ? 'Open' : 'Show me')}</span></li>`).join('')}</ul>` : `<p>${go(g, 'Take me there')}</p>`}
      <p class="g-foot"><button type="button" class="link small" data-act="h-help">How the game works</button><button type="button" class="link small" data-act="h-off">No more advice</button></p></div></section>`;
  },
  at: { patient: '.patient', known: '#known', plan: '#your-plan', standing: '#standing', aim: '.aim', supplies: '#supplies', marketing: '#marketing', fee: '#fee', hours: '#hours' },
  help() { CT.ui.dialog(`<h2>How the game works</h2><dl class="help">${CT.data.help.map(h => `<dt>${h[0]}</dt><dd>${h[1]}</dd>`).join('')}</dl><div class="row end"><button type="button" class="go" data-act="close-dialog">Back to the game</button></div>`); document.getElementById('dialog').scrollTop = 0; },
  act(s, a, el) {
    if (a === 'h-help') return this.help();
    if (!s) return;
    if (a === 'h-off') { s.guide.on = false; CT.app.changed(); return CT.ui.say('You can call her back in Save and settings.'); }
    if (a === 'h-on') { s.guide.on = true; CT.app.changed(); CT.ui.closeDialog(); return; }
    if (a === 'h-go') {
      const t = document.querySelector(this.at[el.dataset.at]);
      if (!t) return;
      CT.screens.parts.reveal(t);
      if (t.id === 'standing' && !t.open) { t.open = true; CT.screens.play.more = true; }
      t.scrollIntoView({ block: 'center', behavior: CT.screens.motion.on() ? 'smooth' : 'auto' });
      const f = t.matches('input, button') ? t : t.querySelector('input, button, summary'); if (f) f.focus({ preventScroll: true });
      t.classList.remove('look-here'); void t.offsetWidth; t.classList.add('look-here');
    }
  }
};
