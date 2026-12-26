// Goals for a year. target(s): the number to reach, fixed when you choose. now(s, h): where you stand; h holds the months since then.
// atEnd: only December counts. most: stay at or below instead of reaching. show formats the number. when: offered only then.
CT.data.goals = {
  reward: { xp: 60, reputation: 3, energy: 10, morale: 8 },
  chooseUntil: 6,   // months of the year in which you can still choose, January to June
  offered: 4,
  kinds: {
    regulars: { name: 'A full waiting room', text: 'End the year with this many regular patients.', atEnd: true, target: s => Math.ceil(Math.max(s.panel * 1.35, s.panel + 90) / 10) * 10, now: s => s.panel, show: 'num' },
    praise:   { name: 'Patients who leave smiling', text: 'Average patient satisfaction for the rest of the year.', atEnd: true, target: s => Math.round(CT.clamp((s.history.slice(-3).reduce((t, r) => t + r.result.satisfaction, 0) / Math.max(1, s.history.slice(-3).length) || 62) + 5, 66, 86)), now: (s, h) => h.length ? h.reduce((t, r) => t + r.result.satisfaction, 0) / h.length : 0, show: 'num' },
    earn:     { name: 'A good year', text: 'What the clinic earns before your own pay.', target: s => Math.ceil(Math.max(90000 * Math.pow(s.tier, 2.2) * s.priceIndex, CT.rules.growth.profit(s) * 12 * 1.2) * (12 - s.month % 12) / 12 / 1000) * 1000, now: (s, h) => h.reduce((t, r) => t + r.result.clinicResult, 0), show: 'money' },
    debt:     { name: 'Owe less', text: 'Bring your total debt down to this by December.', atEnd: true, most: true, when: s => CT.rules.finance.totalDebt(s) > 20000, target: s => Math.round(CT.rules.finance.totalDebt(s) * 0.45 / 1000) * 1000, now: s => CT.rules.finance.totalDebt(s), show: 'money' },
    hands:    { name: 'Your own hands', text: 'Patients you see yourself with a score of 80 or more.', target: s => Math.max(3, Math.round((12 - s.month % 12) * 0.6)), now: (s, h) => h.filter(r => r.consult && r.consult.how === 'seen' && r.consult.review.score >= 80).length, show: 'num' },
    stay:     { name: 'Nobody leaves', text: 'Average morale in December, with nobody resigning before then.', atEnd: true, when: s => s.staff.length >= 2, target: () => 65, now: (s, h, a) => s.totals.quit > a.quit || !s.staff.length ? 0 : s.staff.reduce((t, p) => t + p.morale, 0) / s.staff.length, show: 'num' },
    free:     { name: 'Open door', text: 'Consults given for free.', target: s => Math.max(60, Math.round((s.history.length ? s.history[s.history.length - 1].result.seen : 80) * 0.09 * (12 - s.month % 12) / 10) * 10), now: (s, h) => h.reduce((t, r) => t + r.result.free, 0), show: 'num' },
    rested:   { name: 'A doctor who sleeps', text: 'Months ending with 50 energy or more.', target: s => Math.max(4, 12 - s.month % 12 - 2), now: (s, h) => h.filter(r => r.closing.energy >= 50).length, show: 'num' }
  }
};

// Awards for special moments. test(s, r, h): r is the month that has just ended, h all months so far.
CT.data.awards = [
  { id: 'black', name: 'In the black', text: 'Finish a month with a profit.', test: (s, r) => r.result.clinicResult > 0 },
  { id: 'hundred', name: 'One hundred', text: 'See 100 patients in a month.', test: (s, r) => r.result.seen >= 100 },
  { id: 'crystal', name: 'Crystal ball', text: 'Both forecasts close in the same month.', test: (s, r) => r.review.visits.grade === 'close' && r.review.cash.grade === 'close' },
  { id: 'sharp', name: 'Sharp eyes', text: 'Score 95 or more in a visit you do yourself.', test: (s, r) => !!r.consult && r.consult.how === 'seen' && r.consult.review.score >= 95 },
  { id: 'tenvisits', name: 'Hands on', text: 'See ten patients yourself.', test: (s, r, h) => h.filter(r => r.consult && r.consult.how === 'seen').length >= 10 },
  { id: 'firsthire', name: 'Not alone any more', text: 'Keep someone on your team for a year.', test: s => s.staff.some(p => s.month - p.hired >= 12) },
  { id: 'papers', name: 'Everything in order', text: 'Have every permit your clinic needs.', test: s => s.month >= 1 && CT.rules.law.missing(s).length === 0 },
  { id: 'clean', name: 'Nothing to correct', text: 'Pass an inspection with nothing to correct.', test: s => s.law.clean >= 1 },
  { id: 'free', name: 'Debt free', text: 'Owe nothing to anyone after having owed.', test: s => s.loanCount > 0 && CT.rules.finance.totalDebt(s) < 1 },
  { id: 'cushion', name: 'Sleep at night', text: 'Hold cash for three months of bills.', test: (s, r) => s.month >= 3 && s.cash > 3 * -r.ledger.filter(l => l.amount < 0).reduce((t, l) => t + l.amount, 0) },
  { id: 'loved', name: 'Loved', text: 'Reach a reputation of 80.', test: s => s.reputation >= 80 },
  { id: 'happy', name: 'A good place to work', text: 'Average morale of 80 with three people or more.', test: s => s.staff.length >= 3 && s.staff.reduce((t, p) => t + p.morale, 0) / s.staff.length >= 80 },
  { id: 'known', name: 'Known for it', text: 'Make your name fully in one field.', test: s => !!s.focus && s.focus.depth >= 100 },
  { id: 'teacher', name: 'Maestro', text: 'Teach five medical students.', test: s => s.taught >= 5 },
  { id: 'questions', name: 'Good question', text: 'Answer ten clinical questions correctly.', test: s => s.quiz.right >= 10 },
  { id: 'outlast', name: 'Last one standing', text: 'Outlast a competitor.', test: s => s.outlasted > 0 },
  { id: 'comeback', name: 'Back from the edge', text: 'Climb out of the red after a month below zero.', test: (s, r, h) => h.some(x => x !== r && x.closing.cash < 0) && s.cash > 50000 * s.priceIndex },
  { id: 'open', name: 'Nobody turned away', text: 'Give 300 free consults in all.', test: (s, r, h) => h.reduce((t, r) => t + r.result.free, 0) >= 300 },
  { id: 'work1', name: 'For everyone', text: 'Finish a work for the town.', test: s => s.works.some(w => w.left <= 0) },
  { id: 'work5', name: 'More than a clinic', text: 'Finish five works for the town.', test: s => s.works.filter(w => w.left <= 0).length >= 5 },
  { id: 'tier2', name: 'A second floor', text: 'Open a community clinic.', test: s => s.tier >= 2 },
  { id: 'tier3', name: 'Specialists upstairs', text: 'Open a specialty center.', test: s => s.tier >= 3 },
  { id: 'tier4', name: 'Beds and night shifts', text: 'Open a hospital.', test: s => s.tier >= 4 },
  { id: 'tier5', name: 'The biggest sign in town', text: 'Open a big city hospital.', test: s => s.tier >= 5 },
  { id: 'five', name: 'Five years', text: 'Keep the clinic open for five years.', test: s => s.month >= 59 },
  { id: 'goal', name: 'As promised', text: 'Reach a goal you set for the year.', test: s => s.aims.some(a => a.ok) },
  { id: 'million', name: 'First million', text: 'Hold one million pesos in cash.', test: s => s.cash >= 1e6 }
];
