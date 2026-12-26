// Colorways. The choice is kept with the other settings of this browser. Classic is the first look of the game;
// every other one adds the class "skin" and is drawn by css/themes.css.
CT.screens.theme = {
  KEY: 'mi-consultorio-settings',
  choice: 'auto',
  options: {
    auto: { name: 'Like my device', text: 'Beige by day, dark at night' },
    beige: { name: 'Beige', text: 'Linen, walnut and cream' },
    dark: { name: 'Dark', text: 'Walnut and lamplight' },
    silver: { name: 'Silver', text: 'Brushed metal and graphite' },
    pink: { name: 'Pink', text: 'Blush, raspberry and wine' },
    classic: { name: 'Classic', text: 'Indigo and white' }
  },
  saved() { try { return JSON.parse(localStorage.getItem(this.KEY) || '{}') || {}; } catch (e) { return {}; } },
  // Keeps the other settings that share the key.
  keep(part) { try { localStorage.setItem(this.KEY, JSON.stringify({ ...this.saved(), ...part })); } catch (e) { /* works until the page closes */ } },
  init() {
    const v = this.saved().colors;
    if (Object.hasOwn(this.options, v)) this.choice = v;
    this.apply();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.apply());
    new MutationObserver(() => this.apply()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  },
  // The colorway on screen now.
  now() {
    if (this.choice !== 'auto') return this.choice;
    const t = document.documentElement.dataset.theme;
    return t === 'dark' || t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'beige';
  },
  apply() { const c = this.now(), h = document.documentElement; h.dataset.colors = c; h.classList.toggle('skin', c !== 'classic'); },
  set(v) { if (!Object.hasOwn(this.options, v)) return; this.choice = v; this.keep({ colors: v }); this.apply(); },

  // The round button that opens the picker.
  button() { return '<button type="button" class="colors-btn" data-act="colors-menu" aria-label="Change colors" title="Change colors"><i></i></button>'; },
  picker() {
    CT.ui.dialog(`<h2>Colors</h2><div class="ways">${Object.entries(this.options).map(([k, o]) => `<button type="button" data-act="colors" data-v="${k}" aria-pressed="${k === this.choice}"><i class="way way-${k}" aria-hidden="true"><b></b><em></em></i><span><b>${o.name}</b><small>${o.text}</small></span></button>`).join('')}</div><div class="row end"><button type="button" class="go" data-act="close-dialog">Done</button></div>`);
  },
  pick(v) { this.set(v); this.picker(); document.querySelector(`.ways [data-v="${v}"]`)?.focus({ preventScroll: true }); }
};
