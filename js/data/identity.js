// What makes a clinic yours: how it looks, how patients book, and what people come to you for.
CT.data.look = {
  // base must carry white text. trim is the line above it, wall the front of the building.
  paints: {
    indigo:     { name: 'Indigo', base: '#2140a0', trim: '#e4572e', wall: '#fffdf6' },
    pink:       { name: 'Mexican pink', base: '#a81d68', trim: '#f2b431', wall: '#fff4ea' },
    pecan:      { name: 'Pecan green', base: '#1f6b4a', trim: '#f2b431', wall: '#fbf6e6' },
    clay:       { name: 'Red clay', base: '#a03c1a', trim: '#2a9d8f', wall: '#fdf0dc' },
    pool:       { name: 'Poza turquoise', base: '#0b666e', trim: '#ff8a5c', wall: '#f7fbf6' },
    grape:      { name: 'Vineyard purple', base: '#5b2a6e', trim: '#f2b431', wall: '#fbf5f0' },
    coal:       { name: 'Coal', base: '#2e3448', trim: '#e4572e', wall: '#f3f1ec' }
  },
  // Drawn around 0,0 in a box from -12 to 12. fill or line.
  emblems: {
    cross:    { name: 'Cross', fill: 'M-3-9h6v6h6v6h-6v6h-6v-6h-6v-6h6z' },
    heart:    { name: 'Heart', fill: 'M0 10C-15 0-10-10-5-9-2-9 0-6 0-5 0-6 2-9 5-9 10-10 15 0 0 10z' },
    sun:      { name: 'Sun', fill: 'M-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0z', line: 'M0-11v3M0 8v3M-11 0h3M8 0h3M-8-8l2 2M6 6l2 2M8-8l-2 2M-6 6l-2 2', width: 2.4 },
    saguaro:  { name: 'Saguaro', line: 'M0 10V-8M0 4h-6v-6M0 1h6v-6', width: 4 },
    sierra:   { name: 'Sierra', fill: 'M-12 8l8-15 4 7 3-4 9 12z' },
    pulse:    { name: 'Pulse', line: 'M-11 1h5l3-8 4 15 3-7h7', width: 2.8 },
    star:     { name: 'Star', fill: 'M0-11l3 7 8 .6-6 5 2 7.400-7-4-7 4 2-7.400-6-5 8-.6z' }
  },
  // Your own portrait. cuts are drawn over a head at 32,31.
  me: { skin: 'tan', hair: 'black', cut: 'short', extra: 'none' },
  skins: { light: { name: 'Light', color: '#f0cdb0' }, fair: { name: 'Fair', color: '#e2b78d' }, tan: { name: 'Tan', color: '#c58a5c' }, brown: { name: 'Brown', color: '#a86f45' }, dark: { name: 'Dark', color: '#7a4628' }, deep: { name: 'Deep', color: '#54301d' } },
  hairs: { black: { name: 'Black', color: '#1c1a22' }, brown: { name: 'Brown', color: '#4a2d1e' }, chestnut: { name: 'Chestnut', color: '#8a4b26' }, blond: { name: 'Blond', color: '#c99a4b' }, gray: { name: 'Gray', color: '#8f8a86' }, red: { name: 'Red', color: '#b0441f' } },
  cuts: {
    short: { name: 'Short', d: 'M16 30c-2-22 34-22 32 0-2-9-8-12-16-12s-14 3-16 12z' },
    side:  { name: 'Side part', d: 'M16 29c0-20 32-20 32 0-7-1-10-6-12-9-4 5-12 8-20 9z' },
    long:  { name: 'Long', d: 'M13 44c-5-40 43-40 38 0l-6 2c3-18 0-24-13-24S16 28 19 46z' },
    bun:   { name: 'Bun', d: 'M16 29c0-20 32-20 32 0-5-7-10-9-16-9s-11 2-16 9zM25 9a7 7 0 1 0 14 0a7 7 0 1 0-14 0z' },
    full:  { name: 'Full', d: 'M15 32c-3-26 37-26 34 0 2-3-1-10-5-12-8 3-18 3-24 0-4 2-7 9-5 12z' },
    curly: { name: 'Curly', d: 'M15 33c-6-3-5-10-1-11-2-6 4-10 8-8 2-6 9-7 12-3 5-4 11 0 11 5 6 0 7 7 4 10 3 3 1 7-1 8 0-8-4-13-8-13-6 3-13 2-17 0-4 1-8 5-8 12z' },
    none:  { name: 'None', d: '' }
  },
  extras: { none: 'Nothing', glasses: 'Glasses', beard: 'Beard', both: 'Glasses and beard', earrings: 'Earrings', scarf: 'Surgical cap' },
  mottos: ['We have time for you', 'Tell me everything', 'Close to home', 'First, listen', 'Open when it matters'],
  repaint: 3800   // pesos for a small clinic, more for bigger buildings
};

// How patients get a place. new, back and capacity multiply. mood is added to satisfaction, energy to yours each month.
// desk is what a receptionist adds: to capacity, and back to your energy.
CT.data.booking = {
  mixed:        { name: 'Some of each', blurb: 'Half the day is booked and half is open. Nothing gained, nothing lost.' },
  walkin:       { name: 'Walk in', new: 1.06, mood: -3, blurb: 'Anyone can come at any time. More new faces, and longer waits in the morning.' },
  appointments: { name: 'By appointment', new: 0.95, back: 1.03, mood: 3, capacity: 0.97, desk: { capacity: 0.08 }, blurb: 'Short waits and calmer visits. Fewer new patients, and without a receptionist some places stay empty.' },
  messages:     { name: 'By phone message', new: 1.05, back: 1.03, cost: 700, energy: -3, desk: { energy: 3 }, blurb: 'Patients like it, and your phone never stops. A receptionist can take it off your hands.' }
};

// What people come to you for. It starts at nothing and grows with good months, and with visits of that kind you do yourself.
// The effects apply in full when your name is fully made. groups are kinds of consult cases, and show up more often.
CT.data.focus = {
  from: 3, grow: 4, visit: 6, visitScore: 70, cases: 1.8,
  kinds: {
    family:  { name: 'Children and families', short: 'children and families', fx: { new: 1.10, back: 1.04 }, groups: ['throat', 'cough', 'fever'], text: 'Fevers, coughs and vaccines. New families arrive with every school year.' },
    chronic: { name: 'Long illnesses', short: 'long illnesses', fx: { back: 1.14 }, groups: ['pressure', 'tired'], text: 'Diabetes, blood pressure, thyroid. The same people come back month after month.' },
    urgent:  { name: 'Same-day problems', short: 'same-day problems', fx: { new: 1.16 }, energy: -2, groups: ['chest', 'belly', 'urinary'], text: 'The door people run to. Many new patients, and days you cannot plan.' },
    pain:    { name: 'Pain', short: 'pain', fx: { new: 1.04, back: 1.04, worth: 1.07 }, groups: ['head', 'back'], text: 'Backs, heads and joints that nobody else had time for. Patients accept a higher fee.' }
  }
};
