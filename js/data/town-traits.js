// What makes each town different. All effects are game estimates.
// good: true = advantage, false = drawback, null = cuts both ways. fx multiplies, 1 = no change:
//   new (new patients), back (return visits), leave (regulars who drift away), word (speed of reputation),
//   supplies (prices), hire (people looking for work), inspect (months between inspections), rival (competition),
//   units (department patients), students (reputation from teaching). season adds to the usual calendar, by month.
CT.data.townTraits = {
  cheap:     { good: true, name: 'Cheap to run', text: 'Rent and bills are the lowest in the state, so a slow month hurts less.', fx: {} },
  loyal:     { good: true, name: 'Loyal patients', text: 'Families stay with a doctor they trust. Fewer regular patients drift away.', fx: { leave: 0.8 } },
  quietlaw:  { good: true, name: 'Inspectors are far away', text: 'Inspections come less often. The rules are the same.', fx: { inspect: 1.3 } },
  norival:   { good: true, name: 'Few other doctors', text: 'A competitor is unlikely, and slow to arrive.', fx: { rival: 0.35 } },
  older:     { good: true, name: 'Many older patients', text: 'People with diabetes and high blood pressure come back every month.', fx: { back: 1.07 } },
  richer:    { good: true, name: 'Higher fees', text: 'People here pay more for a private consult than in most of Coahuila.', fx: {} },
  talent:    { good: true, name: 'Plenty of people to hire', text: 'More candidates look for work each month.', fx: { hire: 1.25 } },
  school:    { good: true, name: 'A medical school in the city', text: 'Teaching students earns more reputation here.', fx: { students: 1.4 } },
  border:    { good: true, name: 'Patients from across the river', text: 'Some people cross from Texas for affordable care.', fx: { new: 1.06, units: 1.05 } },
  bigmarket: { good: true, name: 'Room to grow', text: 'The city is large enough for a hospital, so you never have to move.', fx: { units: 1.04 } },
  neighbor:  { good: true, name: 'Close to Saltillo', text: 'People will drive out to work for you, and suppliers deliver weekly.', fx: { hire: 1.35, supplies: 0.97 } },

  word:      { good: null, name: 'Word travels fast', text: 'Good and bad reputation both spread more quickly than in a city.', fx: { word: 1.4 } },
  tourism:   { good: null, name: 'Tourist seasons', text: 'Easter, summer and December bring visitors. The months between are quieter.', fx: {}, season: [-0.05, -0.04, 0.1, 0.12, -0.05, 0.04, 0.12, 0.08, -0.05, -0.04, -0.03, 0.12] },
  vintage:   { good: null, name: 'The grape harvest', text: 'August fills the town with visitors and workers. January is very quiet.', fx: {}, season: [-0.06, -0.02, 0, 0.04, 0, 0, 0.05, 0.15, 0.05, 0, -0.03, 0] },
  anonymous: { good: null, name: 'Nobody knows you', text: 'Your reputation changes slowly, for better and for worse.', fx: { word: 0.85 } },

  poor:      { good: false, name: 'Little money', text: 'Fees are low, and patients notice every peso.', fx: {} },
  tiny:      { good: false, name: 'A small pool of patients', text: 'You will run out of new people to meet, and a specialty center needs a bigger town.', fx: {} },
  far:       { good: false, name: 'Far from suppliers', text: 'Everything travels over long roads. Supplies cost 10% more.', fx: { supplies: 1.1 } },
  fewhands:  { good: false, name: 'Hard to find staff', text: 'Few nurses and doctors live here, and fewer look for work.', fx: { hire: 0.6 } },
  leaves:    { good: false, name: 'Half the town goes to Saltillo', text: 'Many people see a doctor where they shop or work.', fx: { new: 0.94 } },
  covered:   { good: false, name: 'Most families have IMSS', text: 'Employers give coverage, so fewer people need to pay for a visit.', fx: { new: 0.97 } },
  wages:     { good: false, name: 'Border wages', text: 'The minimum wage is a third higher here, and other salaries follow it.', fx: {} },
  crowded:   { good: false, name: 'A clinic on every corner', text: 'Competitors come early and fight harder.', fx: { rival: 1.6 } },
  onemill:   { good: false, name: 'One big employer', text: 'When the steel mill has a bad year, everybody has one.', fx: {} },
  watched:   { good: false, name: 'The health office is here', text: 'It is the state capital, and inspectors come more often.', fx: { inspect: 0.8 } },
  dear:      { good: false, name: 'Expensive', text: 'Rent, salaries and your own living costs are the highest in the state.', fx: {} }
};
Object.entries({
  viesca:   ['tough', 'cheap', 'norival', 'quietlaw', 'word', 'poor', 'tiny', 'fewhands'],
  cepeda:   ['tough', 'neighbor', 'loyal', 'older', 'word', 'leaves', 'tiny'],
  cienegas: ['tough', 'norival', 'quietlaw', 'tourism', 'far', 'fewhands', 'tiny'],
  zaragoza: ['tough', 'loyal', 'border', 'word', 'wages', 'far', 'tiny'],
  parras:   ['fair', 'loyal', 'quietlaw', 'vintage', 'word', 'fewhands', 'tiny'],
  muzquiz:  ['fair', 'loyal', 'norival', 'cheap', 'word', 'covered', 'far'],
  acuna:    ['fair', 'border', 'richer', 'anonymous', 'wages', 'covered'],
  piedras:  ['fair', 'border', 'richer', 'anonymous', 'wages', 'crowded'],
  monclova: ['gentle', 'talent', 'older', 'onemill', 'covered'],
  torreon:  ['gentle', 'bigmarket', 'school', 'talent', 'anonymous', 'crowded'],
  saltillo: ['gentle', 'bigmarket', 'richer', 'school', 'anonymous', 'watched', 'dear']
}).forEach(([id, [start, ...traits]]) => Object.assign(CT.data.towns.find(t => t.id === id), { start, traits }));
CT.data.townStart = { gentle: 'A gentle start', fair: 'A fair start', tough: 'A tough start' };
