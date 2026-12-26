// The clinic's look: emblems, the badge, and the fields on the start and Growth screens.
CT.screens.look = {
  emblem(id, color) {
    const e = CT.data.look.emblems[id] || CT.data.look.emblems.cross;
    return `${e.fill ? `<path d="${e.fill}" fill="${color}"/>` : ''}${e.line ? `<path d="${e.line}" fill="none" stroke="${color}" stroke-width="${e.width}" stroke-linecap="round" stroke-linejoin="round"/>` : ''}`;
  },
  badge(config) { const l = CT.rules.identity.look(config); return `<svg class="badge" viewBox="-20 -20 40 40" aria-hidden="true"><circle r="19" fill="${l.wall}"/><g transform="scale(1.150)">${this.emblem(l.emblem, l.base)}</g></svg>`; },
  // Any face in the game. mood: good, flat, low. tired: heavy eyes.
  portrait(o) {
    const ink = '#1b2036', mouth = { low: 'M27 41q5-4 10 0', flat: 'M27 40h10', good: 'M26 38q6 6 12 0' }[o.mood], coat = o.coat;
    return `<svg class="face" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="8" fill="#fdf0cf"/><path d="M8 64c0-16 11-19 24-19s24 3 24 19z" fill="${coat}"/>${o.you ? '<path d="M24 46l8 9 8-9-3-1H27z" fill="#8fc7e8"/><path d="M22 47c-2 8 2 11 6 11M42 47c2 6 0 9-2 12" stroke="#2c3357" stroke-width="2" fill="none"/>' : ''}<path d="M27 42h10v7q-5 5-10 0z" fill="${o.skin}"/><ellipse cx="32" cy="31" rx="14" ry="16" fill="${o.skin}"/>${o.beard ? `<path d="M18 33c0 22 28 22 28 0-2 4-5 3-14 3s-12 1-14-3z" fill="${o.hair}"/>` : ''}<path d="${o.cut}" fill="${o.hair}"/>
      ${o.scarf ? '<path d="M16 27c-3-24 35-24 32 0-9-4-23-4-32 0z" fill="#2a9d8f"/><path d="M16 27c9-4 23-4 32 0" stroke="#1d7a6f" stroke-width="2" fill="none"/>' : ''}${o.tired ? `<path d="M24 32h5M35 32h5" stroke="${ink}" stroke-width="2" stroke-linecap="round"/><path d="M24 36q2.500 1.500 5 0M35 36q2.500 1.500 5 0" stroke="#000" opacity=".3" fill="none"/>` : `<path d="M26 31v2M38 31v2" stroke="${ink}" stroke-width="2.600" stroke-linecap="round"/>`}<path d="${mouth}" stroke="${o.beard ? '#fdf0cf' : ink}" stroke-width="2" fill="none" stroke-linecap="round"/>${o.glasses ? `<path d="M21 31h9v5h-9zM34 31h9v5h-9zM30 33h4" stroke="${ink}" stroke-width="1.400" fill="none"/>` : ''}${o.earrings ? '<circle cx="18" cy="39" r="2" fill="#f2b431"/><circle cx="46" cy="39" r="2" fill="#f2b431"/>' : ''}</svg>`;
  },
  // The player's own portrait. Low energy shows in it.
  me(config, energy) {
    const L = CT.data.look, m = CT.rules.identity.me(config), x = m.extra;
    return this.portrait({ you: true, coat: '#fff', skin: L.skins[m.skin].color, hair: L.hairs[m.hair].color, cut: x === 'scarf' ? '' : L.cuts[m.cut].d, glasses: x === 'glasses' || x === 'both', beard: x === 'beard' || x === 'both', earrings: x === 'earrings', scarf: x === 'scarf', tired: energy < 40, mood: energy < 40 ? 'low' : energy < 60 ? 'flat' : 'good' });
  },
  meFields(f) {
    const L = CT.data.look, set = (name, legend, list, show) => `<fieldset class="field"><legend>${legend}</legend><div class="swatches">${Object.entries(list).map(([k, v]) => `<label><input type="radio" name="${name}" value="${k}" ${k === f[name] ? 'checked' : ''}><span>${show(v, k)}</span></label>`).join('')}</div></fieldset>`, dot = v => `<i style="background:${v.color}"></i>${v.name}`;
    return `<div class="me"><div id="me-face">${this.me(f, 80)}</div><div>${set('skin', 'Skin', L.skins, dot)}${set('cut', 'Hair', L.cuts, v => v.name)}${set('hair', 'Hair color', L.hairs, dot)}${set('extra', 'Something else', L.extras, v => v)}</div></div>`;
  },
  fields(f) {
    const L = CT.data.look, u = CT.ui;
    return `${`<fieldset class="field"><legend>Paint</legend><div class="swatches">${Object.entries(L.paints).map(([k, p]) => `<label><input type="radio" name="paint" value="${k}" ${k === f.paint ? 'checked' : ''}><span><i style="background:linear-gradient(${p.wall} 0 46%, ${p.trim} 46% 56%, ${p.base} 56%)"></i>${p.name}</span></label>`).join('')}</div></fieldset>`}
      <fieldset class="field"><legend>Emblem</legend><div class="swatches">${Object.entries(L.emblems).map(([k, e]) => `<label><input type="radio" name="emblem" value="${k}" ${k === f.emblem ? 'checked' : ''}><span><svg viewBox="-14 -14 28 28" aria-hidden="true">${this.emblem(k, 'currentColor')}</svg>${e.name}</span></label>`).join('')}</div></fieldset>
      <div class="field"><label for="motto">Motto (optional)</label><input id="motto" name="motto" maxlength="40" autocomplete="off" list="mottos" value="${u.esc(f.motto)}" placeholder="${L.mottos[0]}"><datalist id="mottos">${L.mottos.map(m => `<option value="${m}">`).join('')}</datalist></div>`;
  },
  // On the Growth screen. `draft` holds changes until they are saved.
  draft: null,
  section(s, open) {
    const I = CT.rules.identity, d = this.draft = this.draft || { paint: s.config.paint, emblem: s.config.emblem, motto: s.config.motto, ...CT.rules.identity.me(s.config) };
    return `<details class="fold gap" id="look"><summary><b>How you and your clinic look</b> <small>Your portrait, paint, emblem and motto</small></summary>${open ? `<form id="look-form">${this.meFields(d)}${this.fields(d)}<button type="submit" class="plain" id="look-save">${this.label(s)}</button></form>` : '<p>You can change it when you plan the month.</p>'}</details>`;
  },
  label(s) { return this.draft.paint !== s.config.paint ? `Repaint for ${CT.money(CT.rules.identity.repaintCost(s))}` : 'Save the look'; },
  input(s, el) { if (!this.draft || !(el.name in this.draft)) return false; this.draft[el.name] = el.value; document.getElementById('me-face').innerHTML = this.me(this.draft, 80); document.getElementById('look-save').textContent = this.label(s); return true; },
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
