// Small helpers shared by every screen. Anything from a save goes through esc() or num().
CT.ui = {
  esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  num(n) { const r = Math.round(+n); return isFinite(r) ? r.toLocaleString('en-US') : '0'; },
  // Escapes text and turns [[term]] into a button that explains it.
  terms(s) {
    return this.esc(s).replace(/\[\[(.+?)\]\]/g, (_, t) => CT.data.glossary[t] ? `<button type="button" class="term" lang="es" data-act="term" data-term="${t}">${t}</button>` : t);
  },
  // The advantages and drawbacks of a town.
  traits(town) {
    return `<ul class="traits">${CT.rules.towns.traits(town).map(t => `<li class="${t.good === null ? 'both' : t.good ? '' : 'con'}"><b><span class="sr">${t.good === null ? 'Both ways: ' : t.good ? 'Advantage: ' : 'Drawback: '}</span>${t.name}</b><small>${t.text}</small></li>`).join('')}</ul>`;
  },
  term(t) { return this.terms('[[' + t + ']]'); },

  segmented(name, legend, options, value, hint) {
    return `<fieldset class="field"><legend>${legend}</legend><div class="seg">${options.map(o =>
      `<label><input type="radio" name="${name}" value="${this.esc(o.value)}" ${String(o.value) === String(value) ? 'checked' : ''}><span>${o.label}</span></label>`).join('')}</div>${hint ? `<p class="hint" id="${name}-hint">${hint}</p>` : ''}</fieldset>`;
  },
  cards(name, legend, options, value) {
    return `<fieldset class="field"><legend>${legend}</legend><div class="cards">${options.map(o =>
      `<label class="card"><input type="radio" name="${name}" value="${this.esc(o.value)}" ${o.value === value ? 'checked' : ''}><span><b>${o.label}</b>${o.text ? `<small>${o.text}</small>` : ''}</span></label>`).join('')}</div></fieldset>`;
  },
  range(name, label, value, min, max, step, shown, hint) {
    return `<div class="field"><div class="range-head"><label for="${name}">${label}</label><output id="${name}-out" for="${name}">${shown}</output></div>
      <input type="range" id="${name}" name="${name}" min="${min}" max="${max}" step="${step}" value="${+value}"><p class="hint" id="${name}-hint">${hint || ''}</p></div>`;
  },

  warnings(list) {
    const kind = { note: 'Note', warning: 'Warning', final: 'Final notice' };
    return list.map(w => `<div class="warn ${Object.hasOwn(kind, w.level) ? w.level : 'note'}"><b>${kind[w.level] || 'Note'}: ${this.esc(w.title)}</b><p>${this.esc(w.text)}</p></div>`).join('');
  },

  dialog(html) {
    const d = document.getElementById('dialog');
    d.innerHTML = html;
    if (!d.open) d.showModal();
  },
  closeDialog() { document.getElementById('dialog').close(); },
  say(text) { const l = document.getElementById('live'); l.textContent = ''; requestAnimationFrame(() => { l.textContent = text; }); clearTimeout(this.sayTimer); this.sayTimer = setTimeout(() => { l.textContent = ''; }, 4000); },

  showTerm(el) {
    this.hideTerm();
    const tip = document.createElement('div'), r = el.getBoundingClientRect();
    tip.id = 'tip'; tip.setAttribute('role', 'tooltip');
    tip.textContent = CT.data.glossary[el.dataset.term];
    document.body.append(tip);
    const w = tip.offsetWidth;
    tip.style.left = CT.clamp(r.left + r.width / 2 - w / 2, 12, innerWidth - w - 12) + 'px';
    tip.style.top = (r.bottom + tip.offsetHeight + 12 > innerHeight ? r.top - tip.offsetHeight - 8 : r.bottom + 8) + 'px';
    el.setAttribute('aria-describedby', 'tip');
  },
  hideTerm() { document.getElementById('tip')?.remove(); }
};
