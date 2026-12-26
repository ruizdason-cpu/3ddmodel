// The clinic's look: emblems, the badge, and the fields on the start and Growth screens.
CT.screens.look = {
  emblem(id, color) {
    const e = CT.data.look.emblems[id] || CT.data.look.emblems.cross;
    return `${e.fill ? `<path d="${e.fill}" fill="${color}"/>` : ''}${e.line ? `<path d="${e.line}" fill="none" stroke="${color}" stroke-width="${e.width}" stroke-linecap="round" stroke-linejoin="round"/>` : ''}`;
  },
  badge(config) { const l = CT.rules.identity.look(config); return `<svg class="badge" viewBox="-20 -20 40 40" aria-hidden="true"><circle r="19" fill="${l.wall}"/><g transform="scale(1.150)">${this.emblem(l.emblem, l.base)}</g></svg>`; },
  fields(f) {
    const L = CT.data.look, u = CT.ui;
    return `${`<fieldset class="field"><legend>Paint</legend><div class="swatches">${Object.entries(L.paints).map(([k, p]) => `<label><input type="radio" name="paint" value="${k}" ${k === f.paint ? 'checked' : ''}><span><i style="background:linear-gradient(${p.wall} 0 46%, ${p.trim} 46% 56%, ${p.base} 56%)"></i>${p.name}</span></label>`).join('')}</div></fieldset>`}
      <fieldset class="field"><legend>Emblem</legend><div class="swatches">${Object.entries(L.emblems).map(([k, e]) => `<label><input type="radio" name="emblem" value="${k}" ${k === f.emblem ? 'checked' : ''}><span><svg viewBox="-14 -14 28 28" aria-hidden="true">${this.emblem(k, 'currentColor')}</svg>${e.name}</span></label>`).join('')}</div></fieldset>
      <div class="field"><label for="motto">Motto (optional)</label><input id="motto" name="motto" maxlength="40" autocomplete="off" list="mottos" value="${u.esc(f.motto)}" placeholder="${L.mottos[0]}"><datalist id="mottos">${L.mottos.map(m => `<option value="${m}">`).join('')}</datalist></div>`;
  },
  // On the Growth screen. `draft` holds changes until they are saved.
  draft: null,
  section(s, open) {
    const I = CT.rules.identity, d = this.draft = this.draft || { paint: s.config.paint, emblem: s.config.emblem, motto: s.config.motto };
    return `<details class="fold gap" id="look"><summary><b>How your clinic looks</b> <small>Paint, emblem and motto</small></summary>${open ? `<form id="look-form">${this.fields(d)}<button type="submit" class="plain" id="look-save">${this.label(s)}</button></form>` : '<p>You can change it when you plan the month.</p>'}</details>`;
  },
  label(s) { return this.draft.paint !== s.config.paint ? `Repaint for ${CT.money(CT.rules.identity.repaintCost(s))}` : 'Save the look'; },
  input(s, el) { if (!this.draft || !(el.name in this.draft)) return false; this.draft[el.name] = el.value; document.getElementById('look-save').textContent = this.label(s); return true; },
  submit(s) {
    const ok = s.phase === 'plan' && CT.rules.identity.restyle(s, this.draft);
    if (ok) this.draft = null;
    CT.ui.say(ok ? 'Your clinic has its new look.' : 'You do not have enough cash for the paint.');
    if (ok) { CT.app.changed(); document.getElementById('look').open = true; }
  },

  // What the clinic is known for.
  focus(s, open) {
    const I = CT.rules.identity, D = CT.data.focus, f = s.focus, u = CT.ui, k = I.kind(s);
    const list = [{ value: 'none', label: 'A bit of everything', text: 'No name for anything special, and nothing to protect.' }, ...Object.entries(D.kinds).map(([id, x]) => ({ value: id, label: x.name, text: `${x.text}<span class="skills">${this.effects(x)}</span>` }))];
    return `<section class="gap" id="focus"><h2>What you are known for</h2>${!I.canFocus(s) ? `<p>From ${CT.monthName(D.from)} you can choose the kind of patient you want to be known for.</p>` : `
      <p>${f ? `People come to you for <b>${k.short}</b>. Your name grows with satisfied patients, and faster when you see that kind of patient yourself.` : 'Choose the kind of patient you want to be known for. It takes about two years to make a name, and changing your mind starts it again.'}</p>
      ${f ? CT.screens.team.meter('Known', f.depth) : ''}${open ? u.cards('focus', 'Your field', list, f ? f.id : 'none') : ''}`}</section>`;
  },
  effects(x) {
    const names = { new: 'New patients', back: 'Regular patients', worth: 'Fee people accept' };
    return Object.entries(x.fx).map(([k, v]) => `<span>${names[k]} <b>+${Math.round((v - 1) * 100)}%</b></span>`).join('') + (x.energy ? `<span>Your energy <b>−${-x.energy}</b></span>` : '');
  }
};
