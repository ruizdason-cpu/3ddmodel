// Character. Everyone on the team has one trait. You see it once you check references, talk, or work together for a month.
// strength, mistakes, strain (burnout) and quit multiply. team changes everyone else's morale, service the satisfaction of patients,
// new the number of new patients, supplies the prices, asks how much above the market they expect, own their own morale.
CT.data.staff.traits = {
  warm:       { name: 'Warm', text: 'Patients leave in a better mood.', service: 3 },
  quick:      { name: 'Quick', text: 'Gets more done, and slips more often.', strength: 1.09, mistakes: 1.3 },
  careful:    { name: 'Careful', text: 'Checks everything twice. Few mistakes, a little slower.', strength: 0.97, mistakes: 0.45 },
  teacher:    { name: 'Patient teacher', text: 'Less experienced colleagues learn from them.', teaches: true },
  ambitious:  { name: 'Ambitious', text: 'Learns fast, and expects a salary to match.', learns: true, asks: 0.06 },
  peacemaker: { name: 'Peacemaker', text: 'The team gets along better with them around.', team: 3 },
  grumbler:   { name: 'Grumbler', text: 'Works hard and complains about it. The others listen.', strength: 1.07, team: -3 },
  devoted:    { name: 'Devoted', text: 'Hardly ever thinks about leaving.', quit: 0.35, own: 4 },
  known:      { name: 'Knows everyone', text: 'Cousins, neighbors and old classmates become patients.', new: 0.04 },
  steady:     { name: 'Steady', text: 'Long days and full waiting rooms wear them down slowly.', strain: 0.55 },
  thrifty:    { name: 'Thrifty', text: 'Finds a cheaper supplier for everything.', supplies: 0.04 },
  worrier:    { name: 'Worrier', text: 'Spots problems early. Tires sooner.', mistakes: 0.6, strain: 1.3 }
};
// What someone would tell you about work, by what is on their mind.
CT.data.staff.moods = {
  away: ['Is away, and sends greetings.'], new: ['Is still learning where things are.', 'Wants to make a good impression.'],
  pay: ['Has heard what other clinics pay.', 'Counts the days to the next payday.'], tired: ['Has not slept properly in weeks.', 'Keeps losing track of small things.'],
  busy: ['Eats lunch standing up.', 'Says the waiting room never empties.'], vacation: ['Asks about those vacation days again.'], overtime: ['Misses dinner at home most nights.'],
  low: ['Answers in one word.', 'Has been quiet for days.'],
  leader: ['Worries that you look worn out.'], good: ['Is glad to work here.', 'Told a friend to apply for a job here.', 'Brings sweet bread on Fridays.'], fine: ['Has no complaints today.', 'Is getting on with the work.']
};
