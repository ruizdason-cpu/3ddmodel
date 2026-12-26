// Custom start.
CT.screens.start = {
  form: { player: '', clinic: '', country: 'MX', state: 'COA', type: 'rural', town: 'parras', background: 'rural', difficulty: 'normal', paint: 'indigo', emblem: 'cross', motto: '', ...CT.data.look.me, savings: 100000, bank: 60000, family: 0 },

  render() {
    const u = CT.ui, f = this.form, d = CT.data, towns = d.towns.filter(t => t.type === f.type);
    return `<div class="start">
      <header class="hero" id="start-scene">${this.scene()}<div class="hero-text">${CT.screens.theme.button()}<h1>Mi Consultorio</h1><p>You have a new medical license, a little money and an empty room in Coahuila.</p></div></header>
      <div class="sarape"></div>
      <form id="start-form" class="wrap two" novalidate>
        <div>
          <section><h2>You and your clinic</h2>
            <div class="pair"><div class="field"><label for="player">Your name</label><input id="player" name="player" maxlength="30" autocomplete="off" value="${u.esc(f.player)}" placeholder="Alex Garza"></div>
            <div class="field"><label for="clinic">Clinic name</label><input id="clinic" name="clinic" maxlength="26" autocomplete="off" value="${u.esc(f.clinic)}" placeholder="Consultorio Garza"></div></div>
            ${u.cards('background', 'Background', d.backgrounds.map(b => ({ value: b.id, label: b.name, text: b.blurb + `<span class="skills">${this.skills(b)}</span>` })), f.background)}
          </section>
          <section><h2>You</h2>${CT.screens.look.meFields(f)}</section>
          <section><h2>How it looks</h2>${CT.screens.look.fields(f)}</section>
          <section><h2>Where you open</h2>
            <p>Coahuila, Mexico</p>
            ${u.segmented('type', 'Kind of place', [{ value: 'rural', label: 'Rural town' }, { value: 'urban', label: 'City' }], f.type)}
            <div class="field"><label for="town">${f.type === 'rural' ? 'Town' : 'City'}</label><select id="town" name="town">${towns.map(t => `<option value="${t.id}" ${t.id === f.town ? 'selected' : ''}>${t.name}</option>`).join('')}</select></div>
            <div id="town-info">${this.town()}</div>
            ${this.compare()}
          </section>
          <section><h2>Difficulty</h2>
            ${u.cards('difficulty', 'How forgiving the run is', Object.entries(d.difficulty).map(([k, v]) => ({ value: k, label: v.name, text: v.blurb })), f.difficulty)}
          </section>
        </div>
        <aside><section class="panel"><h2>Opening money</h2>
          ${u.segmented('savings', 'Your savings', d.startOptions.savings.map(v => ({ value: v, label: CT.money(v) })), f.savings)}
          ${u.range('bank', 'Bank loan', f.bank, 0, 200000, 10000, CT.money(f.bank))}
          ${u.range('family', 'Family loan', f.family, 0, 60000, 5000, CT.money(f.family), 'No interest, and no contract. Repaid over 24 months.')}
          <div id="start-sum">${this.sum()}</div>
          <button class="go" type="submit">Open the clinic</button>
          <button type="button" class="link" data-act="menu">Load a saved run</button> <button type="button" class="link" data-act="h-help">How the game works</button>
        </section></aside>
      </form>
      ${this.about()}
    </div>`;
  },
  scene() { const f = this.form; return CT.screens.scene({ name: f.clinic || 'Consultorio', type: f.type, town: this.current().name, look: f, premises: 'standard', month: 0, patients: 0 }); },
  current() { return CT.data.towns.find(t => t.id === this.form.town); },
  skills(b) { return Object.entries(b.skills).map(([k, v]) => `<span>${CT.data.skills[k].name} <b>${v}</b></span>`).join(''); },
  town() {
    const t = this.current(), fee = CT.money(t.fee);
    return `<p><span class="tag">${CT.data.townStart[t.start]}</span> ${t.note}</p>${CT.ui.traits(t)}<dl class="facts"><div><dt>People in town</dt><dd>${CT.ui.num(t.people)}</dd></div><div><dt>Without health cover</dt><dd>${CT.pct(t.uninsured)}</dd></div><div><dt>Aged 60 or over</dt><dd>${CT.pct(t.over60)}</dd></div>
      <div><dt>Usual consult fee</dt><dd>${fee}</dd></div><div><dt>Rent, ordinary local</dt><dd>${CT.money(t.rent)}</dd></div><div><dt>Modest living cost</dt><dd>${CT.money(t.living)}</dd></div></dl>
      <p class="hint">Population figures: INEGI 2020 census (shares are for the whole municipality). Prices are game estimates.${t.border ? ' In the ' + CT.ui.term('Zona Libre de la Frontera Norte') + '.' : ''}</p>`;
  },
  // Every town side by side.
  compare() {
    const row = t => `<tr><th scope="row">${t.name}</th><td>${CT.data.townStart[t.start].replace(/^A | start$/g, '')}</td><td>${CT.ui.num(t.people)}</td><td>${CT.money(t.fee)}</td><td>${CT.money(t.rent)}</td><td>${CT.money(t.living)}</td><td>${CT.pct(t.uninsured)}</td></tr>`;
    return `<details class="fold" id="compare"><summary><b>Compare all ${CT.data.towns.length} towns</b></summary><div class="scroll"><table><thead><tr>${['Town', 'Start', 'People', 'Fee', 'Rent', 'Living', 'No cover'].map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${CT.data.towns.map(row).join('')}</tbody></table></div></details>`;
  },
  sum() {
    const p = CT.rules.state.preview(this.form);
    const row = (a, b, c) => `<div class="${c || ''}"><dt>${a}</dt><dd>${b}</dd></div>`;
    return `<dl class="sums">${row('Savings and loans', CT.money(p.cash + p.setup))}${p.items.map(i => row(i.label, CT.money(-i.cost))).join('')}${row('Cash on opening day', CT.money(p.cash), 'total ' + (p.cash < 0 ? 'bad' : ''))}${row('Loan payments each month', CT.money(p.payment))}</dl>
      <p class="hint">Bank rate for your background: ${CT.pct(p.rate, 1)} a year over 36 months.</p>
      ${p.cash < 0 ? `<div class="warn warning"><b>You need ${CT.money(-p.cash)} more to open.</b><p>Borrow more or start with larger savings.</p></div>` : p.cash < 35000 ? `<div class="warn note"><b>This is a thin start.</b><p>New clinics usually lose money for several months.</p></div>` : ''}`;
  },
  about() {
    const u = CT.ui;
    return `<details class="wrap about"><summary>Sources, and what the game simplifies</summary><p>All amounts are Mexican pesos. This is a game, not legal, tax or medical advice.</p><h3>Simplified or not confirmed</h3><ul>${CT.data.simplified.map(s => `<li>${s}</li>`).join('')}</ul>
      <h3>Sources</h3><ul>${[...CT.data.sources, ...CT.data.medicalSources].map(s => `<li><a href="${u.esc(s.url)}" target="_blank" rel="noopener">${u.esc(s.title)}</a> (${s.kind}, checked ${s.checked}). ${u.esc(s.use)}</li>`).join('')}</ul></details>`;
  },

  input(el) {
    const f = this.form, k = el.name;
    if (!(k in f)) return;
    f[k] = ['savings', 'bank', 'family'].includes(k) ? +el.value : el.value;
    if (k === 'type') { f.town = f.type === 'rural' ? 'parras' : 'torreon'; CT.app.render(); document.querySelector(`[name=type][value=${f.type}]`).focus(); return; }
    if (k in CT.data.look.me) document.getElementById('me-face').innerHTML = CT.screens.look.me(f, 80);
    if (k === 'bank' || k === 'family') document.getElementById(k + '-out').textContent = CT.money(f[k]);
    if (k === 'town') document.getElementById('town-info').innerHTML = this.town();
    if (['clinic', 'town', 'paint', 'emblem', 'skin', 'hair', 'cut'].includes(k)) document.querySelector('#start-scene .scene').outerHTML = this.scene();
    document.getElementById('start-sum').innerHTML = this.sum();
  },
  submit() {
    const f = this.form;
    if (CT.rules.state.preview(f).cash < 0) { CT.ui.say('You need more money to open.'); return; }
    const { type, ...rest } = f;
    const player = f.player.trim() || 'Alex Garza';
    CT.app.begin(CT.rules.state.create({ ...rest, player, motto: f.motto.trim(), clinic: f.clinic.trim() || 'Consultorio ' + player.split(/\s+/).pop() }, (Math.random() * 2 ** 31) | 0));
  }
};
