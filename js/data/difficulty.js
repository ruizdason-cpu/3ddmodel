// graceMonths: month-ends in a row with negative cash before bankruptcy. Never below 3, so
// there are always at least two months of warnings.
CT.data.difficulty = {
  relaxed: { name: 'Relaxed', blurb: 'More patients, cheaper surprises, three months of warnings.', demand: 1.12, costs: 0.95, eventCost: 0.75, eventChance: 0.6, noise: 0.05, graceMonths: 4 },
  normal:  { name: 'Normal', blurb: 'Fair, but careless play goes bankrupt within a year.', demand: 1, costs: 1, eventCost: 1, eventChance: 0.75, noise: 0.08, graceMonths: 3 },
  hard:    { name: 'Hard', blurb: 'Fewer patients, higher costs, rougher luck.', demand: 0.9, costs: 1.07, eventCost: 1.25, eventChance: 0.85, noise: 0.11, graceMonths: 3 }
};
CT.data.startOptions = { savings: [60000, 100000, 160000], startingReputation: 30, startingEnergy: 80 };
