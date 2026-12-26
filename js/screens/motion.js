// Movement: the setting, numbers that count, and screens that slide in. Everything also works with it off.
CT.screens.motion = {
  KEY: 'mi-consultorio-settings',
  setting: 'auto',   // auto follows the device, on and off are the player's choice
  options: { auto: 'Like my device', on: 'On', off: 'Off' },
  init() { try { const v = JSON.parse(localStorage.getItem(this.KEY) || '{}').motion; if (Object.hasOwn(this.options, v)) this.setting = v; } catch (e) { /* keep the ordinary value */ } this.apply(); matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => this.apply()); },
  set(v) { if (!Object.hasOwn(this.options, v)) return; this.setting = v; try { localStorage.setItem(this.KEY, JSON.stringify({ motion: v })); } catch (e) { /* works until the page closes */ } this.apply(); },
  on() { return this.setting === 'on' || this.setting === 'auto' && !matchMedia('(prefers-reduced-motion: reduce)').matches; },
  apply() { document.documentElement.classList.toggle('moves', this.on()); },
  field() { return CT.ui.segmented('motion', 'Movement in the picture and the numbers', Object.entries(this.options).map(([value, label]) => ({ value, label })), this.setting); },

  // A new screen arrives.
  enter(el) { if (!el || !this.on()) return; el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); },
  // The sun crosses the sky while a month goes by.
  pass() { const s = document.querySelector('.top .scene'); if (!s || !this.on()) return; s.classList.add('passing'); setTimeout(() => s.classList.remove('passing'), 1500); },

  // Numbers in the header count from the last value to the new one.
  shown: null,
  count(state) {
    const now = { cash: state.cash, reputation: state.reputation, energy: state.energy, panel: state.panel }, was = this.shown, id = state.rng + '';
    this.shown = now;
    if (!was || !this.on() || !document.hasFocus() && document.hidden) return;
    for (const k in now) {
      const el = document.querySelector(`[data-stat="${k}"]`), show = k === 'cash' ? CT.money : CT.ui.num, from = +was[k], to = +now[k];
      if (!el || !isFinite(from) || show(from) === show(to)) continue;
      const up = to > from, final = show(to), chip = document.createElement('i');
      chip.className = 'chip ' + (up ? 'up' : 'down'); chip.setAttribute('aria-hidden', 'true'); chip.textContent = (up ? '+' : '−') + show(Math.abs(to - from)); el.parentNode.append(chip); setTimeout(() => chip.remove(), 2200);
      const t0 = performance.now(), step = t => { if (!el.isConnected) return; const p = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - p, 3); el.textContent = p < 1 ? show(from + (to - from) * e) : final; if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
  }
};
