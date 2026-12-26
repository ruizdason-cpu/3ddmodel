// Connects the screens to the rules: rendering, clicks, typing and saving.
CT.app = {
  state: null, view: 'month',

  start() {
    this.state = CT.save.load();
    const root = document.getElementById('app'), dlg = document.getElementById('dialog');
    document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el?.classList.contains('term')) CT.ui.hideTerm(); if (el) this.act(el); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') CT.ui.hideTerm(); });
    addEventListener('scroll', () => CT.ui.hideTerm(), { passive: true });
    addEventListener('pagehide', () => CT.save.flush());
    document.addEventListener('visibilitychange', () => { if (document.hidden) CT.save.flush(); });
    root.addEventListener('click', e => { const f = e.target.closest('#standing > summary'); if (f) CT.screens.play.more = !f.parentNode.open; });
    root.addEventListener('input', e => this.input(e.target));
    document.addEventListener('submit', e => { e.preventDefault(); this.submit(e.target); });
    CT.screens.theme.init();
    CT.screens.motion.init();
    dlg.addEventListener('change', e => { if (e.target.name === 'motion') CT.screens.motion.set(e.target.value); if (e.target.type === 'file' && e.target.files[0]) e.target.files[0].text().then(t => this.load(t), () => this.menu('That file could not be read.')); });
    dlg.addEventListener('click', e => { if (e.target === dlg) CT.ui.closeDialog(); });
    this.render();
  },

  render() {
    const s = this.state, root = document.getElementById('app');
    CT.ui.hideTerm();
    if (!s) { root.innerHTML = CT.screens.start.render(); document.title = 'Mi Consultorio'; return; }
    const S = CT.screens, body = this.view === 'finances' ? S.finances.render(s) : this.view === 'logbook' ? S.logbook.render(s) : this.view === 'team' ? S.team.render(s) : this.view === 'equipment' ? S.equipment.render(s) : this.view === 'skills' ? S.skills.render(s) : this.view === 'permits' ? S.permits.render(s) : this.view === 'growth' ? S.growth.render(s) : this.view === 'politics' ? S.politics.render(s)
      : s.phase === 'over' ? S.gameover.render(s) : s.phase === 'debrief' ? S.debrief.render(s) : S.play.render(s);
    // The header is updated piece by piece, so that the picture keeps moving when nothing in it changed.
    const h = this.header(s), scene = this.scene(s), same = root.querySelector('.top');
    if (!same) { root.innerHTML = '<header class="top"><div class="bar"></div><div class="picture"></div><div class="sarape"></div><dl class="stats"></dl><div class="nosave-box"></div></header><main></main>'; this.drawn = null; CT.screens.motion.shown = null; }
    const put = (sel, html) => { root.querySelector(sel).innerHTML = html; };
    root.querySelector('.top').style.setProperty('--brand', h.brand);
    put('.top > .bar', h.bar); put('.stats', h.stats); put('.nosave-box', h.note);
    if (this.drawn !== scene) { put('.picture', scene); this.drawn = scene; }
    root.querySelector('main').classList.remove('enter');   // only a new screen fades in, not every small change
    put('main', body);
    S.parts.mount(s, this.view);
    CT.screens.motion.count(s);
    document.title = `${s.config.clinic}, ${CT.monthName(s.month)}`;
    S.cashChart.mount(s);
    const tab = root.querySelector('nav [aria-current]'); if (tab) tab.parentNode.scrollLeft = tab.offsetLeft - 60;
  },

  header(s) {
    const u = CT.ui, points = CT.rules.skills.points(s), papers = s.phase === 'over' ? 0 : CT.rules.law.missing(s).length, town = CT.rules.state.town(s);
    const stat = (label, value, bar, bad, key) => `<div class="${bad ? 'bad' : ''}"><dt>${label}</dt><dd><span ${key ? `data-stat="${key}"` : ''}>${value}</span></dd>${bar === undefined ? '' : `<i class="meter"><i style="width:${CT.clamp(+bar || 0, 0, 100)}%"></i></i>`}</div>`;
    const two = (wide, phone) => `<span class="wide">${wide}</span><span class="phone">${phone}</span>`;
    const tab = (id, label) => `<button type="button" data-act="view" data-view="${id}" ${this.view === id ? 'aria-current="page"' : ''}>${label}</button>`;
    return { brand: CT.rules.identity.look(s.config).base, bar: `<div class="who">${CT.screens.look.badge(s.config)}<div><h1>${u.esc(s.config.clinic)}</h1>${s.config.motto ? `<p class="motto">${u.esc(s.config.motto)}</p>` : ''}<p>Dr. ${u.esc(s.config.player)}, level ${CT.rules.growth.level(s)}. ${CT.rules.growth.name(s)} in ${town.name}</p></div>${CT.screens.theme.button()}</div>
      <nav>${tab('month', s.phase === 'over' ? 'Report' : 'This month')}${tab('growth', 'Growth')}${tab('team', 'Team')}${tab('equipment', 'Equipment')}${tab('permits', `Permits${papers ? ` <span class="count">${papers}<span class="sr"> missing</span></span>` : ''}`)}${tab('skills', `Skills${points ? ` <span class="count">${points}<span class="sr"> points to spend</span></span>` : ''}`)}${tab('finances', 'Finances')}${tab('politics', 'Politics')}${tab('logbook', 'Logbook')}<button type="button" data-act="menu">Save and settings</button></nav>`,
      stats: `${stat('Month', two(CT.monthName(s.month), CT.shortMonth(s.month)))}${stat('Cash', CT.money(s.cash), undefined, s.cash < 0, 'cash')}${stat('Reputation', u.num(s.reputation), s.reputation, false, 'reputation')}${stat(two('Your energy', 'Energy'), u.num(s.energy), s.energy, s.energy < 40, 'energy').replace('<div class="', `<div class="you `).replace('<dt>', CT.screens.look.me(s.config, s.energy) + '<dt>')}${stat(two('Regular patients', 'Regulars'), u.num(s.panel), undefined, false, 'panel')}`,
      note: CT.save.ok ? '' : '<p class="nosave">Autosave is not working in this browser. Use Save and settings to keep a copy of your run.</p>' };
  },
  scene(s) {
    const town = CT.rules.state.town(s), last = s.history[s.history.length - 1], now = CT.rules.local.now(s);
    return CT.screens.scene({ look: s.config, name: s.config.clinic, type: town.type, town: town.name, premises: s.premises, tier: s.tier, building: !!s.project, month: s.month, patients: last ? +last.result.seen || 0 : 0, unpaid: s.negativeMonths > 0, shut: s.law.closed || s.ended && s.ended.type === 'shutdown' ? CT.rules.law.data(s).seal : '', staff: s.staff.filter(p => !p.gone).map(p => p.role), situation: now ? s.local.now.id : '', works: CT.rules.works.active(s).map(w => w.id) });
  },

  // Call after any change to the run. `top` scrolls to the start of the new screen.
  changed(top) {
    CT.save.store(this.state);
    this.render();
    if (top) { this.toTop(); CT.screens.motion.enter(document.querySelector('main')); }
  },
// To the top of the new screen. On a tall window the picture stays in view. On a phone the tabs are always in view, so leave room for them.
  toTop() { const el = document.querySelector(innerHeight >= 800 && innerWidth > 860 ? '.picture' : '.stats'), nav = innerWidth > 860 ? 0 : document.querySelector('nav')?.offsetHeight || 0; scrollTo(0, el ? el.getBoundingClientRect().top + scrollY - nav : 0); },
  begin(state) { this.state = state; this.view = 'month'; CT.screens.motion.shown = null; CT.screens.play.more = false; CT.screens.parts.chosen = {}; CT.screens.look.draft = null; this.changed(); scrollTo(0, 0); },

  input(el) {
    if (!this.state) return CT.screens.start.input(el);
    if (el.name === 'reflection') this.state.history[this.state.history.length - 1].reflection = el.value;
    else if (this.view === 'finances') return CT.screens.finances.input(this.state, el);
    else if (this.view === 'team') CT.screens.team.input(this.state, el);
    else if (this.view === 'permits') CT.screens.permits.input(this.state, el);
    else if (this.view === 'growth') CT.screens.growth.input(this.state, el);
    else if (this.view !== 'month') return;
    else if (this.state.phase === 'consult') CT.screens.consult.input(this.state, el);
    else if (this.state.phase === 'plan') CT.screens.play.input(this.state, el);
    CT.save.soon(this.state);
  },
  submit(form) {
    if (form.id === 'start-form') CT.screens.start.submit();
    else if (form.id === 'plan-form') CT.screens.play.submit(this.state);
    else if (form.id === 'look-form') CT.screens.look.submit(this.state);
    else if (form.id === 'paste-form') this.load(document.getElementById('paste').value);
    else if (form.dataset.work) CT.screens.works.submit(this.state, form);
    else if (form.dataset.raise) CT.screens.team.submit(this.state, form);
    else if (form.classList.contains('money-form')) CT.screens.finances.submit(this.state, form);
  },

  act(el) {
    const s = this.state, a = el.dataset.act;
    if (a === 'term') return CT.ui.showTerm(el);
    if (a === 'colors-menu') return CT.screens.theme.picker();
    if (a === 'colors') return CT.screens.theme.pick(el.dataset.v);
    if (a === 'more') return CT.screens.parts.toggle(el);
    if (a === 'part') return CT.screens.parts.go(el.dataset.to);
    if (a === 'view') { this.view = el.dataset.view; if (el.dataset.to) CT.screens.parts.chosen[this.view] = el.dataset.to; this.render(); this.toTop(); return CT.screens.motion.enter(document.querySelector('main')); }
    if (a === 'event' && s.phase === 'event') { CT.rules.events.choose(s, +el.dataset.i); return this.changed(true); }
    if (a.startsWith('c-')) return CT.screens.consult.act(s, a, el);
    if (a.startsWith('h-')) return CT.screens.guide.act(s, a, el);
    if (a.startsWith('g-') || a.startsWith('u-')) return CT.screens.growth.act(s, a, el);
    if (a.startsWith('m-')) return CT.screens.play.act(s, a);
    if (a === 'q-answer') return CT.screens.questions.act(s, el);
    if (a.startsWith('s-')) return CT.screens.team.school(s, a);
    if (a.startsWith('p-')) return CT.screens.permits.act(s, a, el);
    if (a === 'learn') return CT.screens.skills.act(s, el);
    if (a === 'next') { CT.rules.month.next(s); return this.changed(true); }
    if (a === 'restructure') { if (CT.rules.finance.restructure(s)) CT.ui.say('Your lenders agreed to four months of interest-only payments.'); return this.changed(); }
    if (['meet', 'check', 'hire', 'talk', 'train', 'rest', 'dismiss', 'dismiss-yes'].includes(a)) return CT.screens.team.act(s, a, el);
    if (['buy', 'repair', 'sell', 'sell-yes'].includes(a)) return CT.screens.equipment.act(s, a, el);
    if (a === 'menu') return this.menu();
    if (a === 'close-dialog') return CT.ui.closeDialog();
    if (a === 'export') { CT.save.download(s); return CT.ui.say('Check your downloads for the save file. If there is none, use Copy save as text.'); }
    if (a === 'copy') return this.copy();
    if (a === 'new-run') return this.ask('Start a new run?', 'This replaces the run saved in this browser. Export it first if you want to keep it.', 'new-yes', 'Start a new run');
    if (a === 'new-yes') { this.state = null; this.view = 'month'; CT.save.clear(); CT.ui.closeDialog(); this.render(); return scrollTo(0, 0); }
    if (a === 'close-clinic') return this.ask('Close the clinic for good?', 'The run ends here and you get the final report.', 'close-yes', 'Close the clinic');
    if (a === 'close-yes') { CT.rules.month.close(s); this.view = 'month'; CT.ui.closeDialog(); return this.changed(true); }
  },
  ask(title, text, act, label, id, key) {
    CT.ui.dialog(`<h2>${title}</h2><p>${text}</p><div class="row"><button type="button" class="go" data-act="${act}" data-id="${+id || 0}" data-k="${CT.ui.esc(key || '')}">${label}</button><button type="button" class="plain" data-act="close-dialog">Cancel</button></div>`);
  },

  menu(error) {
    const s = this.state;
    CT.ui.dialog(`<h2>Save and settings</h2>${error ? `<p class="error" role="alert">${CT.ui.esc(error)}</p>` : ''}
      ${s ? `<p>${CT.save.ok ? 'Your run saves itself in this browser after every change.' : 'Autosave is not working in this browser.'} Export a copy to back it up or send it to a friend.</p>
        <div class="row"><button type="button" class="go" data-act="export">Export save file</button><button type="button" class="plain" data-act="copy">Copy save as text</button></div>` : ''}
      <h3>Load a run</h3>${s ? '<p>Loading replaces your current run.</p>' : ''}<div class="field"><label for="file">Save file</label><input type="file" id="file" accept=".json,application/json"></div>
      <form id="paste-form" class="field"><label for="paste">Or paste save text</label><textarea id="paste" rows="2"></textarea><button type="submit" class="plain">Load pasted text</button></form>
      ${s ? `<h3>End this run</h3><div class="row"><button type="button" class="plain" data-act="new-run">Start a new run</button>${s.phase !== 'over' ? '<button type="button" class="plain" data-act="close-clinic">Close the clinic</button>' : ''}</div>` : ''}
      <h3>Settings</h3>${CT.screens.motion.field()}<div class="row"><button type="button" class="plain" data-act="colors-menu">Colors</button><button type="button" class="plain" data-act="h-help">How the game works</button>${s && !s.guide.on ? '<button type="button" class="plain" data-act="h-on">Bring back the advice</button>' : ''}</div>
      <div class="row end"><button type="button" class="link" data-act="close-dialog">Back to the game</button></div>`);
  },
  async copy() {
    try { await navigator.clipboard.writeText(JSON.stringify(this.state)); CT.ui.say('Save copied. Paste it somewhere safe.'); }
    catch (e) { const t = document.getElementById('paste'); t.value = JSON.stringify(this.state); t.select(); CT.ui.say('Copying was blocked, so the save text is in the box below. Copy it from there.'); }
  },
  load(text) {
    const r = CT.save.parse(text);
    if (r.error) return this.menu(r.error);
    const before = this.state, view = this.view;
    this.state = r.state; this.view = 'month'; CT.screens.motion.shown = null; CT.screens.parts.chosen = {};
    // Draw every screen once: a save that breaks one of them is rejected.
    try { for (const v of ['finances', 'logbook', 'team', 'equipment', 'skills', 'permits', 'growth', 'politics', 'month']) { this.view = v; this.render(); } } catch (e) {
      this.state = before; this.view = view; this.render();
      return this.menu('This save is damaged and could not be opened.');
    }
    CT.save.store(this.state); CT.ui.closeDialog(); scrollTo(0, 0); CT.ui.say('Run loaded.');
  }
};
CT.app.start();
