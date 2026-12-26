// Country-wide facts and prices. `source` names an entry in sources.js; 'estimate' means a
// game assumption with no official figure behind it.
CT.data.START_YEAR = 2027;

CT.data.countries = {
  MX: {
    name: 'Mexico', available: true, currency: 'MXN',
    states: { COA: { name: 'Coahuila' } },

    tax: {
      // RESICO for individuals: monthly rate on all invoiced income, no deductions. source: lisr
      resicoMonthly: [
        { upTo: 25000, rate: 0.010 },
        { upTo: 50000, rate: 0.011 },
        { upTo: 83333.33, rate: 0.015 },
        { upTo: 208333.33, rate: 0.020 },
        { upTo: 5000000, rate: 0.025 }
      ],
      resicoYearLimit: 5000000,   // source: lisr
      generalRegimeRate: 0.25,    // estimate: flat stand-in for the progressive general regime, on profit
      vatOnConsults: 0            // source: liva (physicians' services are exempt)
    },

    inflation: 0.039,             // source: banxico (3.88% in November 2026, rounded)

    loans: {
      bank: { name: 'Bank loan', baseRate: 0.19, perBusinessPoint: 0.003, months: 36, max: 300000 },  // estimate, see 'smeRates'
      family: { name: 'Family loan', rate: 0, months: 24, max: 60000 },                               // estimate
      financiera: { name: 'Quick loan (financiera)', rate: 0.52, months: 12, max: 60000 },            // estimate
      expansion: { name: 'Expansion loan' }                                                           // estimate: set up when a building opens
    },
    lateRate: 0.04,               // estimate: monthly charge on unpaid bills

    setup: [                      // estimates. Permits are filed and paid during the game
      { label: 'Basic exam equipment', cost: 45000 },
      { label: 'Paint, furniture and sign', cost: 20000 },
      { label: 'Accountant and tax registration', cost: 3000 },
      { label: 'First supplies', cost: 4500 }
    ],

    monthly: { utilities: 1500, summerPower: 900, accountant: 1600, phone: 600 }, // estimates

    insurance: {                  // premiums: estimate inside the range in 'rcPremiums'; cover shares: estimate
      none:  { name: 'None', monthly: 0, cover: 0, blurb: 'You pay every claim yourself.' },
      basic: { name: 'Basic', monthly: 550, cover: 0.65, blurb: 'Covers about two thirds of a claim.' },
      broad: { name: 'Broad', monthly: 1250, cover: 0.95, blurb: 'Covers nearly all of a claim.' }
    },

    premises: {                   // estimates
      room:     { name: 'Back-street room', rent: 0.65, demand: 0.86, quality: -4, blurb: 'Cheap and hard to find. One consulting room, 2 employees at most.' },
      standard: { name: 'Ordinary local', rent: 1, demand: 1, quality: 0, blurb: 'A normal shopfront. Two consulting rooms, 4 employees at most.' },
      plaza:    { name: 'Facing the plaza', rent: 1.75, demand: 1.17, quality: 5, blurb: 'Everyone walks past it. Three consulting rooms, 6 employees at most.' }
    },

    // Share of an average month's visits. Estimate: busier in the respiratory season.
    season: [1.14, 1.10, 1.00, 0.92, 0.96, 1.00, 1.03, 1.00, 0.93, 1.00, 1.05, 1.10],
    seasonNote: [
      'Peak of the respiratory season. Usually busy.', 'Respiratory season continues. Usually busy.',
      'An average month.', 'Semana Santa thins out the waiting room.',
      'A slightly slow month. Air conditioning starts to push up the power bill.',
      'An average month, with higher power bills.', 'Heat and stomach infections bring a few more visits.',
      'An average month. Families are paying for school supplies.', 'Usually the slowest month of autumn.',
      'An average month.', 'The first cold fronts arrive. Visits start to climb.', 'Respiratory season begins. Usually busy.'
    ]
  }
};
