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
