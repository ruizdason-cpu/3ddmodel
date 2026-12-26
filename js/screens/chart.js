// Cash over time: one line, a zero line, and a tooltip on hover or keyboard focus.
CT.screens.cashChart = {
  html() { return `<figure class="chart"><figcaption>Cash at the end of each month</figcaption><div class="plot" id="cash-plot"></div></figure>`; },
  mount(state) {
    const box = document.getElementById('cash-plot');
    if (!box) return;
    const pts = [{ label: 'Opening day', cash: +state.startCash || 0 }, ...state.history.map(h => ({ label: CT.monthName(h.month), short: CT.shortMonth(h.month), cash: +h.closing.cash || 0 }))];
    const draw = () => {
      const W = box.clientWidth, H = 230, L = 62, R = 16, T = 14, B = 28;
      if (!W) return;
      let lo = Math.min(0, ...pts.map(p => p.cash)), hi = Math.max(10000, ...pts.map(p => p.cash));
      const raw = (hi - lo) / 4, mag = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw);
      lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
      const x = i => pts.length === 1 ? L : L + i * (W - L - R) / (pts.length - 1), y = v => T + (hi - v) * (H - T - B) / (hi - lo);
      const kilo = v => (v < 0 ? '−$' : '$') + (Math.abs(v) >= 1e6 ? +(Math.abs(v) / 1e6).toFixed(1) + 'M' : Math.abs(v) >= 1000 ? +(Math.abs(v) / 1000).toFixed(1) + 'k' : Math.abs(v));
      let grid = '';
      for (let v = lo; v <= hi + step / 2; v += step) grid += `<path d="M${L} ${y(v)}H${W - R}" class="${Math.abs(v) < step / 100 ? 'zero' : 'grid'}"/><text x="${L - 8}" y="${y(v)}" text-anchor="end" dominant-baseline="central">${kilo(Math.abs(v) < step / 100 ? 0 : v)}</text>`;
      const every = Math.max(1, Math.ceil((pts.length - 1) / Math.max(1, Math.floor((W - L - R) / 74))));
      const ticks = pts.map((p, i) => i && (pts.length - 1 - i) % every === 0 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="${i === pts.length - 1 ? 'end' : 'middle'}">${p.short}</text>` : '').join('');
      const line = pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.cash).toFixed(1)).join('');
      const last = pts.length - 1;
      box.innerHTML = `<svg width="${W}" height="${H}" tabindex="0" role="img" aria-label="Cash went from ${CT.money(pts[0].cash)} to ${CT.money(pts[last].cash)} over ${last} months. The table below has every month.">
        ${lo < 0 ? `<rect x="${L}" y="${y(0)}" width="${W - L - R}" height="${y(lo) - y(0)}" class="below"/>` : ''}${grid}${ticks}
        <path d="${line}" class="line"/><circle cx="${x(last)}" cy="${y(pts[last].cash)}" r="5" class="dot"/>
        <g class="hover" hidden><path class="cross"/><circle r="5" class="dot"/></g></svg><div class="tooltip" hidden></div>`;
      const svg = box.querySelector('svg'), hov = box.querySelector('.hover'), tip = box.querySelector('.tooltip');
      let at = last;
      const show = i => {
        at = CT.clamp(i, 0, last);
        hov.removeAttribute('hidden'); tip.hidden = false;
        hov.querySelector('path').setAttribute('d', `M${x(at)} ${T}V${H - B}`);
        const c = hov.querySelector('circle'); c.setAttribute('cx', x(at)); c.setAttribute('cy', y(pts[at].cash));
        tip.innerHTML = `<b>${CT.money(pts[at].cash)}</b><span>${pts[at].label}</span>`;
        tip.style.left = CT.clamp(x(at) - tip.offsetWidth / 2, 0, W - tip.offsetWidth) + 'px';
        tip.style.top = Math.max(0, y(pts[at].cash) - tip.offsetHeight - 12) + 'px';
      };
      const hide = () => { hov.setAttribute('hidden', ''); tip.hidden = true; };
      svg.onpointermove = svg.onpointerdown = e => show(Math.round((e.clientX - svg.getBoundingClientRect().left - L) / ((W - L - R) / Math.max(1, last))));
      svg.onpointerleave = svg.onblur = hide;
      svg.onfocus = () => show(at);
      svg.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); show(at + d); } };
    };
    this.observer?.disconnect();
    this.observer = new ResizeObserver(draw);
    this.observer.observe(box);
  }
};
