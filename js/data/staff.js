// Roles, candidates and labor rules. Pay and effects are game estimates unless a source is named.
CT.data.staff = {
  roles: {
    receptionist: { name: 'Receptionist', plural: 'receptionists', pay: 11200, trialMonths: 1, chance: 1,
      blurb: 'Answers the phone, books and reminds patients. You see more people an hour, and more of them come back.' },
    nurse: { name: 'Nurse', plural: 'nurses', pay: 13800, trialMonths: 1, chance: 1,
      blurb: 'Takes vital signs, gives injections and follows up chronic patients. Lets you use your equipment fully.' },
    administrator: { name: 'Administrator', plural: 'administrators', pay: 17500, trialMonths: 6, chance: 0.6,
      blurb: 'Orders supplies, cuts accounting costs, signs agreements with local companies and takes paperwork off your back. Best for a larger clinic.' },
    doctor: { name: 'Doctor', plural: 'doctors', pay: 21000, trialMonths: 6, chance: 0.6,
      blurb: 'Sees patients alongside you. Needs a free consulting room and an exam room set.' }
  },
  wage: { rural: 0.95, urban: 1.05, border: 1.15 },
  minimumDaily: { general: 348.12, border: 462.91 },          // 2027, source: wages
  daysPerMonth: 30.4,
  // Legal working week and weekly overtime limit by year. source: lft (reform of 1 May 2026)
  week: { 2027: [46, 9], 2028: [44, 10], 2029: [42, 11], 2030: [40, 12] },
  overtimeRate: 2,                                            // source: lft, art. 66
  // Employer contributions, simplified to a fixed part plus a share of salary. source: lss
  social: { fixed: 740, lowShare: 0.175, highShare: 0.2, highFrom: 14000 },
  payrollTax: 0.03,                                           // Coahuila, source: isn
  aguinaldoDays: 15, severanceMonths: 3, severanceDaysPerYear: 32, // source: lft, arts. 87, 50 and 162 (20 + 12 days)
  // Vacation days by completed years. From the sixth year on, 2 more for every 5 years. source: lft, arts. 76 to 81
  vacationDays: [0, 12, 14, 16, 18, 20], vacationWithin: 6, vacationPremium: 0.25,
  // Profit sharing (PTU). source: lft, arts. 117 to 127, and sat
  sharing: { rate: 0.1, payMonth: 5, capMonths: 1, capMonthsWithDoctors: 3 },
  // The IMSS pays 60% of salary from the fourth day of an ordinary illness. source: lss, arts. 96 to 98
  sick: { chance: 0.045, perBurnout: 0.0008, freeDays: 3, imss: 0.6 },
  sickPay: {
    law: { name: 'Legal minimum', morale: -5, blurb: 'You pay nothing for days off sick. The IMSS pays 60% from the fourth day, so your employee loses the first three.' },
    three: { name: 'First three days', morale: 2, blurb: 'You pay the three days the IMSS does not cover. It pays 60% after that.' },
    full: { name: 'Full pay', morale: 5, blurb: 'You pay the first three days, then top up the IMSS payment to a full salary.' }
  },
  trainingCost: 3800, trainingEvery: 4,

  places: { room: { rooms: 1, people: 2 }, standard: { rooms: 2, people: 4 }, plaza: { rooms: 3, people: 6 } },

  // The team a clinic needs. tiers: people that come with the building. patients: one more for every `each` regular patients above `from`.
  crew: {
    tiers: [
      { receptionist: 0, nurse: 0, administrator: 0, doctor: 0 },
      { receptionist: 0.4, nurse: 0.5, administrator: 0.2, doctor: 0.2 },
      { receptionist: 0.7, nurse: 1.2, administrator: 0.8, doctor: 0.6 },
      { receptionist: 1, nurse: 2, administrator: 1, doctor: 1.2 },
      { receptionist: 1.4, nurse: 3, administrator: 1.1, doctor: 2 } ],
    patients: { receptionist: { from: 240, each: 300 }, nurse: { from: 300, each: 340 }, administrator: { from: 600, each: 1500 }, doctor: { from: 420, each: 460 } },
    later: 6,         // months ahead that the estimate for a candidate looks
    fill: 0.88,       // the need never passes this share of the largest premises
    typical: 0.66,    // strength of an ordinary employee over a year, with its sick days and vacations. Counts as one person
    absorb: 0.4, absorbShare: 0.08,   // the part of the work that you, and the team, can take on without noticing
    // Working together: what an administrator, led departments and meetings are worth, and what a large team loses without them.
    // bonus: what a large team that works together adds, in department patients and quality, morale and your own energy.
    together: { admin: 0.45, led: 0.3, met: 0.25, from: 4, over: 6, loss: 0.3, bonus: { flow: 0.12, quality: 5, morale: 6, energy: 3 } },
    // capacity and energy: for each person missing. The others: at full pressure.
    effects: { capacity: 0.1, capacityMost: 0.5, energy: 5, energyMost: 24, satisfaction: 16, returning: 0.5, quality: 26, flow: 0.5, strain: 34, morale: 40, quit: 1.6, mistakes: 1.2 }
  },

  first: ['Ana', 'Luis', 'María José', 'Jorge', 'Fernanda', 'Raúl', 'Guadalupe', 'Iván', 'Rosario', 'Héctor', 'Paola', 'Sergio', 'Itzel', 'Tomás', 'Verónica', 'Ángel', 'Lucero', 'Ramiro', 'Citlali', 'Mauricio'],
  last: ['Treviño', 'De la Cruz', 'Cárdenas', 'Villarreal', 'Ríos', 'Montemayor', 'Saucedo', 'Flores', 'Valdés', 'Rangel', 'Ibarra', 'Aguirre', 'Lozano', 'Salas', 'Esquivel', 'Padilla'],
  impressions: ['Arrived ten minutes early.', 'Asked good questions about your patients.', 'Talked mostly about the last boss.', 'Has a very polished CV.', 'Seemed nervous, then warmed up.', 'Wants to know about the hours first.', 'Knows half the neighborhood.', 'Was quiet, with very neat paperwork.'],
  references: [[8, 'References are excellent: never missed a day.'], [5, 'References are good, with nothing alarming.'], [3, 'References are lukewarm. One former boss chose words carefully.'], [0, 'References are poor: late often, and left two jobs suddenly.']],

  mistakes: {
    receptionist: [{ text: '{name} double-booked two afternoons. The waiting room was not happy.', effects: { rep: -2 } }, { text: '{name} lost a week of appointment notes.', effects: { rep: -1, energy: -3 } }],
    nurse: [{ text: '{name} gave a patient the wrong dose. The patient needed observation, and the family made a claim.', effects: { claim: 14000, rep: -2 } }, { text: '{name} mislabeled samples, and patients had to come back.', effects: { cash: -1200, rep: -1 } }],
    administrator: [{ text: '{name} missed a filing date, and the fine arrived.', effects: { cash: -4200 } }, { text: '{name} paid a supplier twice. You recovered part of it.', effects: { cash: -2600 } }],
    doctor: [{ text: '{name} missed a fracture. The patient made a claim.', effects: { claim: 26000, rep: -3 } }, { text: '{name} argued with a patient in the corridor.', effects: { rep: -3 } }]
  }
};
