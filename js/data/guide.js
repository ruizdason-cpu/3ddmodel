// The mentor. steps: what matters in each of the first months. advice: later, when something can be better.
// done(s) ticks a step off. view opens a screen, at moves to a part of this one.
CT.data.guide = {
  name: 'Dr. Socorro Villaseñor', job: 'ran a clinic for forty years and now grows roses',
  months: [
    { say: 'Every clinic loses money at first. People do not know you yet. Do not panic, and do not fall asleep.', steps: [
      { text: 'Meet your first patient. You can simulate the visit, for less money and no experience.', at: 'patient', done: s => !!s.consult && s.consult.done },
      { text: 'File your papers while inspectors still leave you alone.', view: 'permits', done: s => CT.rules.law.items(s).filter(i => i.kind !== 'held').some(i => CT.rules.law.good(s, i)) },
      { text: 'Look at how many visits pay your bills. It is under "What you know".', at: 'known' },
      { text: 'Write down what you expect, then run the month. A wrong guess costs nothing.', at: 'plan', done: s => !!s.plan.priority && s.plan.visits !== '' } ] },
    { say: 'Now you know how a month feels. This one is about protecting yourself.', steps: [
      { text: 'Think about liability insurance, in Standing arrangements. One claim can cost several months.', at: 'standing', done: s => s.choices.insurance !== 'none' },
      { text: 'Finish the serious papers.', view: 'permits', done: s => !CT.rules.law.missing(s).some(i => i.grave) },
      { text: 'Choose a goal for the year, if you like having one.', at: 'aim', done: s => !!s.aim } ] },
    { say: 'Your cupboard fills itself. Your head is another matter.', steps: [
      { text: 'Look at your supplies. The standing order fills the shelves, so you only step in when you want to.', at: 'supplies' },
      { text: 'Spend your first skill point.', view: 'skills', done: s => CT.rules.skills.spent(s) > 0 },
      { text: 'Try some marketing. The first pesos do the most.', at: 'marketing', done: s => s.choices.marketing > 0 } ] },
    { say: 'People are starting to say your name. Decide what they say after it.', steps: [
      { text: 'Choose what you want to be known for.', view: 'growth', done: s => !!s.focus },
      { text: 'Do not hire anyone yet. A salary now would sink you. Team shows when the clinic needs its first person.', view: 'team' },
      { text: 'Read how last month\'s visits were won and lost, in the logbook.', view: 'logbook' } ] },
    { say: 'You are still open. Half of the new ones are not. Now look further than next month.', steps: [
      { text: 'See what your clinic needs to grow.', view: 'growth' },
      { text: 'Equipment brings income and new patients. Buy it when cash allows, not before.', view: 'equipment', done: s => s.equipment.length > 1 },
      { text: 'Keep two months of bills in the bank. It is the cheapest sleeping pill.', done: s => { const r = s.history[s.history.length - 1]; return !!r && !!r.ledger && s.cash > -2 * r.ledger.filter(l => l.amount < 0).reduce((t, l) => t + l.amount, 0); } } ] }
  ],
  every: 7,   // months before the same advice comes back
  // The first that applies is given. last is the record of last month.
  advice: [
    { id: 'tired', when: s => s.energy < 35, say: 'You look terrible. A tired doctor is slow, makes mistakes and scares the staff. Work less, or pay yourself better.', at: 'hours' },
    { id: 'full', when: (s, r) => r.result.use > 1.05 && r.result.use < 90, say: 'You turned people away last month. A longer day, a higher fee or another person: Team shows whether the clinic can feed one yet.', view: 'team' },
    { id: 'empty', when: (s, r) => s.month > 5 && r.result.use < 0.55 && s.tier < 3, say: 'You sat waiting half of the month. Think about the fee, some marketing, or shorter hours that cost less.', at: 'marketing' },
    { id: 'dear', when: (s, r) => r.result.fee > r.result.marketFee * 1.25 && r.result.use < 0.85, say: 'Your fee is well above the others, and there is room in your day. Those two facts know each other.', at: 'fee' },
    { id: 'cheap', when: (s, r) => r.result.fee < r.result.marketFee * 0.88 && r.result.use > 0.9, say: 'You are full, and cheaper than everyone. You can raise the fee a little and lose almost nobody.', at: 'fee' },
    { id: 'mood', when: s => s.staff.length > 1 && s.staff.reduce((t, p) => t + p.morale, 0) / s.staff.length < 52, say: 'Your people have stopped talking when you walk in. Call a meeting, and listen more than you speak.', view: 'team' },
    { id: 'alone', when: s => !s.staff.length && CT.rules.crew.count(CT.rules.crew.needs(s)) > 0 && s.cash > 60000, say: 'It was right to start alone. Now the telephone rings while you examine, and nobody answers it. It is time for your first employee.', view: 'team' },
    { id: 'crew', when: s => s.staff.length > 0 && CT.rules.crew.pressure(s) > 0.2, say: 'You have more clinic than people. They will not complain. They will simply leave, one by one, and then it gets worse.', view: 'team' },
    { id: 'order', when: s => { const t = CT.rules.crew.together(s, s.choices); return t.weight > 0.3 && t.score < 0.6; }, say: 'So many people, and nobody knows who does what. Meet with them, let someone lead each department, and find a good administrator.', view: 'team' },
    { id: 'cash', when: s => s.month > 14 && s.cash > 700000 * s.tier * s.priceIndex && !s.project && s.tier < 5, say: 'That is a lot of money doing nothing. Is it waiting for a bigger clinic, or are you afraid of one?', view: 'growth' },
    { id: 'gives', when: s => s.tier >= 2 && s.cash > 900000 * s.tier * s.priceIndex && !s.works.some(w => w.left > 0) && s.works.length < 11, say: 'You have more than this clinic needs. What would you like this town to remember you for?', view: 'growth' },
    { id: 'debt', when: s => s.cash > 200000 && s.loans.some(l => l.rate > 0.3), say: 'You are paying a moneylender while your own money sleeps in the bank. Pay that one off first.', view: 'finances' },
    { id: 'blind', when: s => s.history.length > 8 && s.history.slice(-6).every(r => r.review && r.review.visits && r.review.visits.grade === 'far'), say: 'Your forecasts have been far off for half a year. Look at the last three months and expect something like them. Hope is not a number.', view: 'logbook' },
    { id: 'consult', when: s => s.month > 7 && !s.history.slice(-6).some(r => r.consult && r.consult.how === 'seen'), say: 'When did you last sit down with a patient yourself? The office will still be there afterwards.', at: 'patient' }
  ]
};
// How the game works, in the order a new player needs it.
CT.data.help = [
  ['What you are trying to do', 'Open a small clinic, keep it alive, and turn it into a big city hospital over about ten years. You can also stay small and do it well. The clinic ends if cash stays below zero for too long, if patients keep being harmed, or if inspectors or a judge close it. You always get warnings first.'],
  ['A month', 'Something happens and you decide what to do. A patient comes who needs your full attention. You set your choices, write down what you expect, and run the month. The debrief shows what happened and why.'],
  ['Patients you see yourself', 'At most one patient a month needs you. You ask, examine, order tests, prescribe and decide. A good visit earns experience and reputation. A bad one costs reputation, and usually a regular patient. You can simulate the visit instead: no experience, no change to your reputation, and 5% less in consult fees that month.'],
  ['Cash and profit', 'Profit is what the clinic earns. Cash is what is in the bank today. Loans, equipment and last month\'s tax move cash without changing profit. Clinics close because they run out of cash.'],
  ['Reputation and regular patients', 'Satisfied patients come back and send others. Reputation moves slowly in both directions. Long waits, high fees and a tired doctor lower satisfaction.'],
  ['Your energy', 'The hours you really work and low pay wear you down most. Under your pay, in your choices, you see where your energy is heading and what takes it. Below 40 you work more slowly. At 5 you collapse: the clinic closes for half a month, you pay for your care, and patients leave. A second time in a year is much worse.'],
  ['Your team', 'At the start you work alone, and a salary would sink you. More regular patients and bigger buildings need more people. Team shows who is missing. With too few, everyone burns out faster and is likelier to leave. A large team also needs an administrator, a leader in each department and regular meetings.'],
  ['Growing', 'Finished months, met priorities, close forecasts and visits give experience. Experience gives skill points and raises your level. Growth shows what the next kind of clinic asks for.'],
  ['Saving', 'The run saves itself in this browser. Export a file in Save and settings to keep a copy or to move to another computer.']
];
