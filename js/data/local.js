// The town around the clinic: situations that last for months, a rival clinic, and the local newspaper.
// All of it is invented. fx multiplies: new (new patients), all (all visits), capacity (what you can see), units (departments).
// A stance can also change energy, rep (reputation) and team (morale) each month, and has a monthly cost before inflation and size.
CT.data.situations = {
  heat: { name: 'A heat wave', weight: 5, months: [2, 4], when: s => [3, 4, 5, 6].includes(s.month % 12), hint: 'Forecast: the hottest weeks in ten years are on the way',
    text: 'It is 42 degrees by noon. People stay at home until the evening, and older patients faint in the queue.', fx: { all: 0.92 },
    stances: [{ id: 'usual', label: 'Work as usual', text: 'Fewer people come while it lasts.' },
      { id: 'early', label: 'Open early and late', text: 'You split the day around the heat. Visits recover, and you are more tired.', fx: { all: 1.09 }, energy: -4 },
      { id: 'water', label: 'Offer water and shade', text: 'A tent, chairs and cold water outside. People remember it.', cost: 1300, rep: 0.8, fx: { all: 1.03 } }],
    end: 'The heat wave is over.' },
  flu: { name: 'A hard flu season', weight: 6, months: [2, 4], when: s => [10, 11, 0, 1].includes(s.month % 12), hint: 'Schools report many children absent with fever',
    text: 'Every waiting room in town is coughing. There is more work than usual, and your team can catch it too.', fx: { all: 1.18 },
    stances: [{ id: 'usual', label: 'Work as usual', text: 'More patients, and more tired people.', energy: -2, team: -1 },
      { id: 'vaccine', label: 'Run vaccination days', text: 'Vaccines from the health office, your fridge and your Saturday. Visits calm down and trust grows.', cost: 1800, rep: 1.1, energy: -3, fx: { all: 0.95 } },
      { id: 'fast', label: 'A fast lane for coughs', text: 'Short visits for simple cases. You see more people in less time.', cost: 600, fx: { capacity: 1.14 }, rep: -0.3 }],
    end: 'The flu season has calmed down.' },
  dengue: { name: 'Mosquito season', weight: 5, months: [2, 3], when: s => [6, 7, 8, 9].includes(s.month % 12), hint: 'Heavy rain leaves standing water all over town',
    text: 'After the rains come mosquitoes, fevers and worried parents.', fx: { all: 1.1 },
    stances: [{ id: 'usual', label: 'Work as usual', text: 'More fevers to see.' },
      { id: 'teach', label: 'Teach in schools', text: 'You explain warning signs and how to empty buckets. No income, and a lot of respect.', energy: -3, rep: 1.4, fx: { capacity: 0.95 } },
      { id: 'tests', label: 'Offer quick tests', text: 'People come to you for certainty.', cost: 1500, fx: { new: 1.18 } }],
    end: 'Cooler nights end the mosquito season.' },
  drought: { name: 'A long drought', weight: 4, months: [4, 6], when: s => CT.rules.state.town(s).type === 'rural', hint: 'Ranchers sell cattle early because the wells are low',
    text: 'The wells are low and cattle are sold cheap. Families put off anything that can wait, including you.', fx: { all: 0.86 },
    stances: [{ id: 'usual', label: 'Work as usual', text: 'You see fewer people until the rain returns.' },
      { id: 'credit', label: 'Let families pay later', text: 'Some of it never comes back. The visits do.', cost: 2200, rep: 0.9, fx: { all: 1.12 } },
      { id: 'ranches', label: 'Visit the ranches', text: 'You drive out on Thursdays. New families meet you.', energy: -4, cost: 700, fx: { new: 1.22 } }],
    end: 'It rained for three days. The town is itself again.' },
  layoffs: { name: 'Layoffs at the plant', weight: 4, months: [3, 6], when: s => CT.rules.state.town(s).type === 'urban', hint: 'Rumors of cuts at the biggest plant in town',
    text: 'Hundreds of people lost their jobs, and their IMSS cover with them. More of them need a private doctor, and fewer can pay for one.', fx: { new: 0.84, all: 0.94 },
    stances: [{ id: 'usual', label: 'Keep everything the same', text: 'You wait for better months.' },
      { id: 'discount', label: 'Half price for laid-off workers', text: 'The waiting room fills with people who will remember it.', cost: 2600, rep: 1.2, fx: { new: 1.3 } },
      { id: 'offices', label: 'Look for new patients downtown', text: 'Flyers and visits to shops and offices that are still hiring.', cost: 1800, energy: -2, fx: { new: 1.16 } }],
    end: 'The plant is hiring again.' },
  boom: { name: 'A new factory opens', weight: 4, months: [3, 5], when: s => CT.rules.state.town(s).people > 20000, hint: 'A foreign company signs for land by the highway',
    text: 'New families arrive every week and nobody has a doctor yet. The factory also pays well, and your team has noticed.', fx: { new: 1.15 },
    stances: [{ id: 'usual', label: 'Work as usual', text: 'Some newcomers find you. Your team compares salaries.', team: -2 },
      { id: 'families', label: 'Welcome the new families', text: 'A first visit with a family folder and a phone number that answers.', cost: 1500, fx: { new: 1.14 }, team: -2 },
      { id: 'team', label: 'A bonus for your team', text: 'A little more each month, so nobody needs to look elsewhere.', cost: 900, perPerson: true, team: 3 }],
    end: 'The factory is running, and the rush of newcomers is over.' },
  roadworks: { name: 'Roadworks at your door', weight: 5, months: [2, 5], hint: 'City hall announces a new water main for your street',
    text: 'The street is a trench with a plank over it. New patients cannot find the door, and older ones do not trust the plank.', fx: { new: 0.76, all: 0.94 },
    stances: [{ id: 'usual', label: 'Wait for them to finish', text: 'They said two months.' },
      { id: 'signs', label: 'Signs and a ramp', text: 'Bright signs on both corners and a safe ramp.', cost: 1400, fx: { new: 1.18, all: 1.03 } },
      { id: 'home', label: 'Visit patients at home', text: 'You go to those who cannot come.', energy: -4, rep: 0.8, fx: { all: 1.07 } }],
    end: 'The street is open again, with only one new pothole.' },
  nodoctor: { name: 'The public clinic has no doctor', weight: 4, months: [2, 4], hint: 'The doctor at the public clinic asks for a transfer',
    text: 'The public clinic lost its doctor and the replacement has not arrived. People without money come to you.', fx: { all: 1.08 },
    stances: [{ id: 'usual', label: 'See those who can pay', text: 'More patients. Some leave without being seen.', rep: -0.5 },
      { id: 'mornings', label: 'Two free mornings a month', text: 'It costs you time and supplies, and it is the right kind of fame.', cost: 900, fx: { capacity: 0.93 }, rep: 1.6 },
      { id: 'deal', label: 'A deal with city hall', text: 'The city pays a fixed amount for you to cover. It is not much, and it arrives.', cost: -5200, fx: { capacity: 0.87 }, rep: 0.6 }],
    end: 'The public clinic has a doctor again.' },
  rumor: { name: 'Fake doctors in the news', weight: 3, months: [2, 3], hint: 'Police look for a man who gave injections with no license',
    text: 'A man without a license treated people for years, and it is on every phone in town. Now people ask to see your papers.', fx: { new: 0.88 },
    stances: [{ id: 'usual', label: 'Let it pass', text: 'People will forget. Slowly.' },
      { id: 'papers', label: 'Show your license', text: 'Your cédula by the door, on your posters and online, with a note on how to check any doctor.', cost: 500, fx: { new: 1.17 }, rep: 0.5 },
      { id: 'talk', label: 'Hold a public meeting', text: 'An evening of questions, some of them rude.', energy: -3, rep: 1.5, fx: { new: 1.06 } }],
    end: 'People are talking about something else.' },
  housing: { name: 'A new neighborhood', weight: 4, months: [3, 5], when: s => CT.rules.state.town(s).type === 'urban', hint: 'Keys are handed out in a development of eight hundred houses',
    text: 'Eight hundred new houses, one shop and no clinic. It is ten minutes from you.', fx: { new: 1.08 },
    stances: [{ id: 'usual', label: 'Wait for them to come', text: 'A few will.' },
      { id: 'fair', label: 'Free checkups on Sundays', text: 'Blood pressure, weight and a card with your name.', cost: 1200, energy: -4, fx: { new: 1.24 }, rep: 0.4 },
      { id: 'posters', label: 'Posters at the bus stop', text: 'Cheap, and people do look.', cost: 1300, fx: { new: 1.12 } }],
    end: 'The new neighborhood has settled into its habits.' },
  film: { name: 'A series is filming in town', weight: 4, months: [2, 3], when: s => ['parras', 'cienegas', 'viesca', 'cepeda'].includes(s.config.town), hint: 'A film crew looks for a town with a good church',
    text: 'Forty actors, a hundred technicians and no hotel rooms left. They pay well and get sunburned a lot.', fx: { new: 1.12 },
    stances: [{ id: 'usual', label: 'Work as usual', text: 'A few of them find you.' },
      { id: 'set', label: 'Be the doctor on set', text: 'Long days in the sun, a daily rate and one signed photograph.', cost: -4200, energy: -4, fx: { capacity: 0.93 } },
      { id: 'late', label: 'Stay open after filming', text: 'Your last patient leaves at ten at night.', energy: -3, fx: { new: 1.22 } }],
    end: 'The film crew has gone. Everyone is sure that they will be in episode three.' }
};

// Rivals. aim says what they take from you: price (when your fee is high), trust (when your reputation is low), loyalty (your regulars).
CT.data.rivals = {
  types: {
    cheap: { name: 'a discount clinic', aim: 'price', weight: 4, text: 'Low fees, short visits and a pharmacy at the door. It takes most from doctors who charge more than the usual fee.', moves: ['{r} offers two visits for the price of one', '{r} opens on Sundays', 'Long queues outside {r}'], slips: ['Patients complain about three-minute visits at {r}', 'The doctor at {r} leaves after a month'] },
    modern: { name: 'a modern private clinic', aim: 'trust', weight: 3, text: 'Glass doors, an app and a coffee machine. It takes most from doctors whose reputation is still small.', moves: ['{r} shows off its new ultrasound', '{r} opens an app to book visits', '{r} sponsors the baseball team'], slips: ['{r} charges a patient for a coffee', 'The app at {r} loses a week of appointments'] },
    loved: { name: 'a much-loved young doctor', aim: 'loyalty', weight: 3, text: 'Remembers every name and every dog. It is hard to compete with, and might make a good colleague.', moves: ['{r} visits a patient at midnight, and the town hears about it', '{r} is godparent to another baby', '{r} starts a walking group for people with diabetes'], slips: ['{r} is exhausted, and closes for two weeks', '{r} never sends a bill, and it is starting to show'] },
    chain: { name: 'a national chain', aim: 'price', weight: 2, tier: 3, text: 'The same sign as in forty other cities, and money to lose for a year or two.', moves: ['{r} cuts prices in all its clinics', '{r} buys the lot across the street', '{r} is on every radio station'], slips: ['A strike at {r} in another state', '{r} closes a third of its clinics'] }
  },
  places: { cheap: ['Farmacia del Ahorrito', 'Consultorio Express', 'Salud a Tiempo', 'Farmacia La Económica'], modern: ['Clínica Vértice', 'Centro Médico Altea', 'Clínica Mirasol', 'Medika Norte'], loved: ['Dr. Valeria Oropeza', 'Dr. Emilio Carranza', 'Dr. Marisol Tejeda', 'Dr. Andrés Quiroga'], chain: ['Grupo Vitalis', 'Clínicas Horizonte', 'Red Salus'] },
  answers: {
    ignore: { name: 'Watch', text: 'You do nothing special. Their strength depends on how good your clinic is.' },
    service: { name: 'Better service', text: 'Follow-up calls, shorter waits and reminders. It works best when your reputation is good.', cost: 1600, push: s => -2 - (s.reputation - 45) / 9 },
    price: { name: 'Match the price', text: 'You give everyone 8% off. It works against rivals who compete on price.', fee: 0.92, push: (s, r) => ['cheap', 'chain'].includes(r.type) ? -7 : -2 },
    friends: { name: 'Work together', text: 'You send each other patients and cover each other\'s holidays. It needs a reputation of 50, and discount clinics are not interested.', when: (s, r) => s.reputation >= 50 && !['cheap', 'chain'].includes(r.type), push: () => 1, fx: { new: 1.05 }, energy: 1.5, soften: 0.3 }
  }
};

// Small news for a quiet page of the paper. when is optional.
CT.data.headlines = [
  'Lost: one goat, answers to Canelo', 'The bakery on the corner wins a state prize for its empanadas', 'The bus to the capital will leave eleven minutes later', 'Bingo night raises money for the fire station', 'City hall paints the benches, and nobody agrees on the color',
  'A choir looks for two tenors and a pianist', 'The baseball team wins, and the horn sounds until midnight', 'A teacher retires after forty years and three thousand students', 'The public library has a new roof and an old leak', 'Two weddings, one hall and a mix-up with the cakes',
  'A driver finds a wedding ring in a taxi and returns it', 'Chess players take over the plaza on Thursdays', 'The oldest mesquite in town turns two hundred', 'A power line falls and a family of owls moves out', 'The market will open at six instead of seven',
  { t: 'The dust storm closes the highway for an afternoon', m: [1, 2, 3] }, { t: 'Families fill the cemetery with marigolds', m: [10] }, { t: 'The posada runs out of ponche before nine', m: [11] }, { t: 'Rosca de Reyes: eleven people found the figure in the same cake', m: [0] }, { t: 'The river is high enough to swim in again', m: [5, 6, 7] },
  { t: 'Children count the days until school ends', m: [5] }, { t: 'School starts, and so do the colds', m: [8] }, { t: 'Independence night: the mayor forgets one name and remembers it', m: [8] }, { t: 'Frost warning: cover your plants and your pipes', m: [0, 11] }, { t: 'Easter visitors fill every room in town', m: [2, 3] },
  { t: 'The grape harvest starts with music in the streets', m: [7], town: 'parras' }, { t: 'Visitors ask where the white dunes are, again', town: 'cienegas' }, { t: 'The mill reports a good quarter', town: 'monclova' }, { t: 'Long lines at the bridge this weekend', town: 'piedras' }, { t: 'The bridge will close for repairs on Sunday morning', town: 'acuna' }, { t: 'Traffic on the main boulevard: an official apology', town: 'torreon' }, { t: 'A record price for a handmade sarape', town: 'saltillo' }, { t: 'Miners\' day brings the whole town to the plaza', town: 'muzquiz' }
];
CT.data.paper = { rural: 'La Voz de', urban: 'El Diario de' };
