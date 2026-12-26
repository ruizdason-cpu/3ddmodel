// Lines over time, each on its own chart: grid, zero line, and a tooltip on hover or keyboard focus.
CT.screens.cashChart = {
  // name, value from a month's record, value on opening day, how it is written, and a fixed top for scores.
  kinds: {
    cash: { name: 'Cash at the end of each month', get: h => h.closing.cash, first: s => s.startCash, money: true, min: 10000, tall: true },
    result: { name: 'What the clinic earned', get: h => h.result.clinicResult, money: true, min: 5000 },
    visits: { name: 'Patients seen', get: h => h.result.seen, min: 40 },
    panel: { name: 'Regular patients', get: h => h.closing.panel, min: 40 },
    reputation: { name: 'Reputation', get: h => h.closing.reputation, top: 100 },
    energy: { name: 'Your energy', get: h => h.closing.energy, top: 100 }
  },
  html() { return this.figure('cash'); },
  figure(id) { const k = this.kinds[id]; return `<figure class="chart"><figcaption>${k.name}</figcaption><div class="plot${k.tall ? '' : ' small'}" data-plot="${id}"></div></figure>`; },
  // The other numbers, once there are a few months to compare.
  trends(s) { return s.history.length < 3 ? '' : `<section class="trends"><h3>How the rest develops</h3><div>${Object.keys(this.kinds).filter(k => k !== 'cash').map(k => this.figure(k)).join('')}</div></section>`; },
  mount(state) {
    this.observer?.disconnect();
    this.observer = null;
    const boxes = document.querySelectorAll('[data-plot]');
    if (!boxes.length) return;
    const draws = new Map();
    for (const box of boxes) draws.set(box, this.plot(box, state, this.kinds[box.dataset.plot]));
    this.observer = new ResizeObserver(list => list.forEach(e => draws.get(e.target)()));
    boxes.forEach(b => this.observer.observe(b));
  },
  // Returns the function that draws one chart at the size of its box.
  plot(box, state, K) {
    const say = v => K.money ? CT.money(v) : Math.round(v).toLocaleString('en-US');
    const pts = [...(K.first ? [{ label: 'Opening day', v: +K.first(state) || 0 }] : []), ...state.history.map(h => ({ label: CT.monthName(h.month), short: CT.shortMonth(h.month), v: +K.get(h) || 0 }))];
    return () => {
      const W = box.clientWidth, H = K.tall ? 230 : 160, L = K.money ? 62 : 48, R = 16, T = 14, B = 28;
      if (!W) return;
      let lo = Math.min(0, ...pts.map(p => p.v)), hi = K.top || Math.max(K.min, ...pts.map(p => p.v));
      const raw = (hi - lo) / (K.tall ? 4 : 2), mag = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw * 0.999);
      lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
      const x = i => pts.length === 1 ? L : L + i * (W - L - R) / (pts.length - 1), y = v => T + (hi - v) * (H - T - B) / (hi - lo);
      const kilo = v => (v < 0 ? '−' : '') + (K.money ? '$' : '') + (Math.abs(v) >= 1e6 ? +(Math.abs(v) / 1e6).toFixed(1) + 'M' : Math.abs(v) >= 1000 ? +(Math.abs(v) / 1000).toFixed(1) + 'k' : Math.abs(v));
      let grid = '';
      for (let v = lo; v <= hi + step / 2; v += step) grid += `<path d="M${L} ${y(v)}H${W - R}" class="${Math.abs(v) < step / 100 ? 'zero' : 'grid'}"/><text x="${L - 8}" y="${y(v)}" text-anchor="end" dominant-baseline="central">${kilo(Math.abs(v) < step / 100 ? 0 : v)}</text>`;
      const every = Math.max(1, Math.ceil((pts.length - 1) / Math.max(1, Math.floor((W - L - R) / 74))));
      const ticks = pts.map((p, i) => p.short && (pts.length - 1 - i) % every === 0 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="${i === pts.length - 1 ? 'end' : 'middle'}">${p.short}</text>` : '').join('');
      const line = pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join('');
      const last = pts.length - 1;
      box.innerHTML = `<svg width="${W}" height="${H}" tabindex="0" role="img" aria-label="${K.name}: from ${say(pts[0].v)} to ${say(pts[last].v)} over ${state.history.length} months.">
        ${lo < 0 ? `<rect x="${L}" y="${y(0)}" width="${W - L - R}" height="${y(lo) - y(0)}" class="below"/>` : ''}${grid}${ticks}
        <path d="${line}" class="line"/><circle cx="${x(last)}" cy="${y(pts[last].v)}" r="5" class="dot"/>
        <g class="hover" hidden><path class="cross"/><circle r="5" class="dot"/></g></svg><div class="tooltip" hidden></div>`;
      const svg = box.querySelector('svg'), hov = box.querySelector('.hover'), tip = box.querySelector('.tooltip');
      let at = last;
      const show = i => {
        at = CT.clamp(i, 0, last);
        hov.removeAttribute('hidden'); tip.hidden = false;
        hov.querySelector('path').setAttribute('d', `M${x(at)} ${T}V${H - B}`);
        const c = hov.querySelector('circle'); c.setAttribute('cx', x(at)); c.setAttribute('cy', y(pts[at].v));
        tip.innerHTML = `<b>${say(pts[at].v)}</b><span>${pts[at].label}</span>`;
        tip.style.left = CT.clamp(x(at) - tip.offsetWidth / 2, 0, W - tip.offsetWidth) + 'px';
        tip.style.top = Math.max(0, y(pts[at].v) - tip.offsetHeight - 12) + 'px';
      };
      const hide = () => { hov.setAttribute('hidden', ''); tip.hidden = true; };
      svg.onpointermove = svg.onpointerdown = e => show(Math.round((e.clientX - svg.getBoundingClientRect().left - L) / ((W - L - R) / Math.max(1, last))));
      svg.onpointerleave = svg.onblur = hide;
      svg.onfocus = () => show(at);
      svg.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); show(at + d); } };
    };
  }
};
