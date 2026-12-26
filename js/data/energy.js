// Your own energy, each month. All values are game assumptions.
CT.data.energy = {
  rest: 3, resilience: 0.9,            // what an ordinary month gives back, and more for each point of resilience over 5
  week: 36, hour: 0.62, spare: 0.3,    // hours of real work a week that cost nothing, what each one over costs, and what each one under gives back
  idle: 0.5, busy: 0.8,                // an hour without patients tires you this much; opening hours count in full when this share is taken
  queue: 8, queueFull: 0.6,            // most that turning people away can cost, reached at this much over your capacity
  pay: 15, wellPaid: 2,                // living on nothing, and paying yourself well
  // When you collapse. Your share of the clinic closes: all of it if you are the only doctor. The second time in a year is worse.
  collapse: { at: 5, back: 35, within: 12, times: [{ closed: 0.5, regulars: 0.06, rep: 4, bill: 0.5 }, { closed: 0.85, regulars: 0.12, rep: 8, bill: 1 }] }
};
