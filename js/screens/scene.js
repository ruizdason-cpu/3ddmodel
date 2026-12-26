// The street picture. It changes with the town, the size of the clinic, premises, season, patients and unpaid bills.
CT.screens.scene = function (o) {
  const esc = CT.ui.esc, m = o.month % 12, L = CT.rules.identity.look(o.look || {}), mark = CT.screens.look.emblem(L.emblem, L.base);
  const sky = m >= 4 && m <= 8 ? ['#ffb36b', '#ffe3b0'] : m >= 10 || m <= 1 ? ['#8fb7e8', '#f3d9d6'] : ['#5fb0e6', '#dff0ef'];
  const urban = o.type === 'urban';
  const far = urban
    ? [[40, 90, 60], [110, 130, 46], [165, 75, 70], [860, 120, 54], [925, 84, 66], [1000, 150, 48], [1060, 96, 80], [1150, 70, 60]]
      .map(([x, h, w]) => `<rect x="${x}" y="${262 - h}" width="${w}" height="${h}" fill="#7f86b8"/>` +
        Array.from({ length: Math.floor(h / 22) }, (_, r) => `<path d="M${x + 9} ${262 - h + 13 + r * 22}h${w - 18}" stroke="#c9cdf0" stroke-width="5" stroke-dasharray="7 7"/>`).join('')).join('')
    : `<path d="M60 262v-62h84v62zM150 262v-44h70v44zM1010 262v-48h76v48zM1092 262v-66h90v66z" fill="#c98b6d"/>
       <path d="M880 262V150h16v-26l14-18 14 18v26h40v112z" fill="#e3b48b"/><path d="M910 106V90m-7 6h14" stroke="#7c4a3a" stroke-width="4"/>
       <path d="M902 262v-34a9 9 0 0 1 18 0v34zM903 140h14v18h-14z" fill="#7c4a3a"/>`;
  const tier = o.tier || 1;
  const p = tier > 1 ? { 2: { x: 400, w: 380, h: 148 }, 3: { x: 385, w: 410, h: 178 }, 4: { x: 350, w: 500, h: 188 }, 5: { x: 320, w: 560, h: 206 } }[tier] : { room: { x: 500, w: 190, h: 118 }, standard: { x: 440, w: 300, h: 138 }, plaza: { x: 380, w: 400, h: 160 } }[o.premises];
  const top = 270 - p.h, door = p.x + p.w * (tier === 1 && o.premises === 'room' ? 0.62 : 0.44);
  const win = (x, w) => `<rect x="${x}" y="${top + 58}" width="${w}" height="38" fill="#24407c"/><path d="M${x} ${top + 58}h${w}v14H${x}z" fill="#8fc7e8" opacity=".55"/><path d="M${x + w / 2} ${top + 58}v38" stroke="#fff" stroke-width="3"/><path d="M${x - 5} ${top + 98}h${w + 10}" stroke="#d9d3c2" stroke-width="5"/>`;
  const name = o.name.length > 26 ? o.name.slice(0, 25) + '…' : o.name;
  const size = Math.min(26, (p.w - 36) / Math.max(8, name.length) * 1.75);
  const shirts = ['#e4572e', '#f2b431', '#2a9d8f', '#c2378b', '#fff', '#6a4fb3', '#e4572e'];
  const people = Array.from({ length: Math.min(7, Math.ceil(o.patients / 35)) }, (_, i) => {
    const x = p.x + p.w + 26 + i * 34, s = i % 3 === 2 ? 0.72 : 1, y = 292;
    return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="6" cy="1" rx="17" ry="4" fill="#000" opacity=".16"/><path d="M-6 0v-24h5V0zM2 0v-24h5V0z" fill="#2c3357"/><path d="M-9-22c0-16 2-23 9.500-23S10-38 10-22z" fill="${shirts[i]}"/><circle cx=".5" cy="-54" r="8.500" fill="${['#b9774f', '#8d5636', '#d19a70'][i % 3]}"/>${i % 2 ? '<path d="M-14-57h29l-7-3c0-8-14-8-15 0z" fill="#f3e2b3"/>' : '<path d="M-8-55c0-12 17-12 17 0-5-5-11-5-17 0z" fill="#2b1c18"/>'}</g>`;
  }).join('');
  const uniform = { receptionist: '#c2378b', nurse: '#fff', administrator: '#565c78', doctor: '#2a9d8f' };
  const crew = (o.staff || []).slice(0, 6).map((role, i) => `<g transform="translate(${p.x - 26 - i * 32} 292)"><ellipse cx="0" cy="1" rx="16" ry="4" fill="#000" opacity=".16"/><path d="M-6 0v-24h5V0zM2 0v-24h5V0z" fill="${role === 'nurse' ? '#dfe5ff' : '#2c3357'}"/><path d="M-9-20c0-18 2-25 9.500-25S10-38 10-20z" fill="${uniform[role]}"/>${role === 'nurse' || role === 'doctor' ? '<path d="M3-38v7m-3.500-3.500h7" stroke="#e4572e" stroke-width="2.500"/>' : ''}<circle cx=".5" cy="-54" r="8.500" fill="${['#8d5636', '#d19a70', '#b9774f'][i % 3]}"/><path d="${i % 2 ? 'M-8-55c0-12 17-12 17 0-5-5-11-5-17 0z' : 'M-9-48c-2-20 21-20 19 0l-4-7c-4-3-8-3-11 0z'}" fill="#2b1c18"/></g>`).join('');
  // Two storeys and up: rows of windows over the painted base, and a hospital tower at the end.
  const glass = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => { const cw = w / n, gx = x + i * cw + 5; return `<rect x="${gx}" y="${y}" width="${cw - 10}" height="${h}" fill="#24407c"/><path d="M${gx} ${y}h${cw - 10}v${h * 0.4}H${gx}z" fill="#8fc7e8" opacity=".55"/>`; }).join('');
  const seals = () => (o.shut ? `<g transform="rotate(-6 ${door + 25} 258)"><rect x="${door - 22}" y="246" width="96" height="22" fill="#fff" stroke="#a62f0e" stroke-width="3"/><text x="${door + 26}" y="262" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="13" fill="#a62f0e">${o.shut}</text></g>` : '') + (o.unpaid ? `<g transform="rotate(-6 ${door + 25} 278)"><rect x="${door + 8}" y="268" width="34" height="20" fill="#ff7fb0"/><path d="M${door + 13} 275h24m-24 7h17" stroke="#5a1230" stroke-width="3"/></g>` : '');
  function big() {
    const rows = { 2: 1, 3: 2, 4: 3, 5: 4 }[tier], wing = tier === 5 ? 210 : tier === 4 ? 160 : 0, tx = p.x + wing, tw = p.w - wing, signY = tier > 3 ? top + 10 : top + 12, rowH = (p.h - 100) / rows;
    const block = (x, y, w, base) => `<path d="M${x + w} ${y + 12}l22 13V292h-22z" fill="#c9c3b4"/><rect x="${x}" y="${y}" width="${w}" height="${292 - y}" fill="${base}"/><rect x="${x - 6}" y="${y - 8}" width="${w + 12}" height="11" fill="${L.trim}"/>`;
    const low = wing ? block(p.x, 292 - 104, wing + 6, '#f4efe2') + glass(p.x + 12, 292 - 88, wing - 18, 26, 4) + `<rect x="${p.x}" y="248" width="${wing + 6}" height="44" fill="${L.base}"/><path d="M${p.x} 245h${wing + 6}" stroke="${L.trim}" stroke-width="5"/><rect x="${p.x + 18}" y="236" width="${wing - 34}" height="20" fill="#c73d17"/><text x="${p.x + 18 + (wing - 34) / 2}" y="246.500" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="700" fill="#fff" font-family="Gill Sans,Trebuchet MS,sans-serif">URGENCIAS</text><path d="M${p.x + 26} 256h${wing - 50}v36h-${wing - 50}z" fill="#14265f"/>` : '';
    const windows = Array.from({ length: rows }, (_, i) => glass(tx + 14, top + 56 + i * rowH, tw - 28, Math.min(30, rowH - 12), Math.round(tw / 58))).join('');
    return `<g>${tier === 5 ? `<path d="M${tx + tw * 0.62} ${top - 8}v-7h84v7z" fill="#565c78"/><text x="${tx + tw * 0.62 + 42}" y="${top - 18}" text-anchor="middle" font-size="13" font-weight="800" fill="#14265f" font-family="Arial, sans-serif">H</text>` : ''}
      ${block(tx, top, tw, L.wall)}${low}${windows}
      <rect x="${tx}" y="248" width="${tw}" height="44" fill="${L.base}"/><path d="M${tx} 245h${tw}" stroke="${L.trim}" stroke-width="5"/>
      <rect x="${tx + 14}" y="${signY}" width="${tw - 28}" height="34" fill="${L.base}"/>
      <text x="${tx + tw / 2}" y="${signY + 17.500}" text-anchor="middle" dominant-baseline="central" font-size="${Math.min(26, (tw - 40) / Math.max(8, name.length) * 1.75)}" font-weight="700" fill="#fff" font-family="Gill Sans,Gill Sans MT,Trebuchet MS,sans-serif">${esc(name)}</text>
      <path d="M${door - 14} 226h82l8 12h-98z" fill="${L.trim}"/><rect x="${door}" y="238" width="54" height="54" fill="#8fc7e8"/><path d="M${door + 27} 238v54M${door} 238h54v54" stroke="#fff" stroke-width="4" fill="none"/><g transform="translate(${door + 27} 222)"><circle r="17" fill="#fff" stroke="${L.base}" stroke-width="3"/><g transform="scale(.95)">${mark}</g></g>${seals()}</g>`;
  }
  const crane = o.building ? `<g stroke="#e0a100" stroke-width="5" fill="none"><path d="M905 292V92M905 104H820M905 104h110M905 92l-60 12M905 92l80 12M893 292h24"/><path d="M1000 104v52" stroke-width="2"/><path d="M986 156h28v14h-28z" fill="#c98b6d" stroke="none"/><path d="M845 262h130v30H845z" fill="#c98b6d" stroke="none"/><path d="M845 272h130m-130 10h130" stroke="#a96e50" stroke-width="2"/></g>` : '';
  return `<svg class="scene" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${esc(o.name)}, a ${['', 'small clinic', 'community clinic', 'specialty center', 'hospital', 'large hospital'][tier]} on a street in ${esc(o.town)}">
    <defs><linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
    <rect width="1200" height="320" fill="url(#sky)"/>
    <circle cx="1010" cy="70" r="30" fill="#fff6d8"/>
    <path d="M0 190 90 120l70 42 110-92 95 70 60-34 120 84 130-104 100 66 85-52 120 88 90-60 130 70v80H0z" fill="#9c93c9"/>
    <path d="m270 70 95 70 60-34 20 14-80 40-60-20zM675 86l100 66 40-25-60 60-60-30z" fill="#b9b0dd"/>
    <path d="M0 226c120-46 240-30 360-12s250-40 420-14 280-26 420 6v70H0z" fill="#6f6aa8"/>
    ${far}
    <rect y="262" width="1200" height="58" fill="#e9c08f"/><path d="M0 298h1200v22H0z" fill="#59577a"/><path d="M0 309h1200" stroke="#f2b431" stroke-width="3" stroke-dasharray="34 26"/>
    <path d="M0 290h1200v9H0z" fill="#d6d0c4"/>
    <g><path d="M300 292c4-44 2-70-4-96" stroke="#5b3a2c" stroke-width="11" fill="none"/><path d="M296 232c-14-8-22-18-26-32M299 218c12-6 20-14 24-26" stroke="#5b3a2c" stroke-width="6" fill="none"/>
      <path d="M226 190c-8-26 16-44 36-38 8-26 50-30 62-6 26-4 42 20 30 40 8 20-18 34-36 24-16 14-42 12-52-4-20 4-38-2-40-16z" fill="#2f7d57"/><path d="M262 152c8-26 50-30 62-6 26-4 42 20 30 40-20-20-50-34-92-34z" fill="#4a9f6c"/></g>
    <g fill="#3c8a62"><path d="M1040 292c-16-4-20-30-8-40 10 4 14 20 12 28 0-22 8-36 20-38 10 10 4 32-8 40 12-14 26-14 32-8-2 12-18 20-34 18z"/><circle cx="1064" cy="242" r="5" fill="#e4572e"/><circle cx="1032" cy="251" r="4" fill="#e4572e"/></g>
    ${crane}
    ${tier > 1 ? big() : `<g>
      <path d="M${p.x + p.w} ${top + 12}l26 14V292h-26z" fill="#c9c3b4"/>
      <rect x="${p.x}" y="${top}" width="${p.w}" height="${p.h + 22}" fill="${L.wall}"/>
      <rect x="${p.x}" y="${top + p.h - 26}" width="${p.w}" height="48" fill="${L.base}"/><path d="M${p.x} ${top + p.h - 29}h${p.w}" stroke="${L.trim}" stroke-width="5"/>
      <rect x="${p.x - 7}" y="${top - 9}" width="${p.w + 14}" height="12" fill="${L.trim}"/>
      <rect x="${p.x + 12}" y="${top + 12}" width="${p.w - 24}" height="34" fill="${L.base}"/>
      <text x="${p.x + p.w / 2}" y="${top + 29.500}" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="700" fill="#fff" font-family="Gill Sans,Gill Sans MT,Trebuchet MS,sans-serif">${esc(name)}</text>
      ${o.premises === 'room' ? win(p.x + 26, 56) : win(p.x + 24, p.w * 0.3) + win(p.x + p.w * 0.66, p.w * 0.27)}
      <rect x="${door}" y="${top + 56}" width="36" height="${p.h - 34}" fill="#7a3f2a"/><rect x="${door + 5}" y="${top + 62}" width="26" height="30" fill="#f6dfa7"/><circle cx="${door + 30}" cy="${top + 104}" r="2.500" fill="#f2b431"/>
      <g transform="translate(${door + 18} ${top + 77}) scale(.92)">${mark}</g>
      ${o.shut ? `<g transform="rotate(-9 ${door + 18} ${top + 100})"><rect x="${door - 22}" y="${top + 90}" width="80" height="19" fill="#fff" stroke="#a62f0e" stroke-width="3"/><text x="${door + 18}" y="${top + 104}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="11" fill="#a62f0e">${o.shut}</text></g>` : ''}
      ${o.unpaid ? `<g transform="rotate(-6 ${door + 18} ${top + 108})"><rect x="${door + 1}" y="${top + 98}" width="34" height="22" fill="#ff7fb0"/><path d="M${door + 6} ${top + 105}h24m-24 7h17" stroke="#5a1230" stroke-width="3"/></g>` : ''}
    </g>`}
    ${crew}${people}
  </svg>`;
};
