// Clinical questions from students and colleagues. They are built from the consult cases, so there are no new medical claims here.
CT.data.questions = {
  chance: 0.65,                       // of a colleague writing, in a month without students or a patient
  xp: { right: 15, wrong: 5, look: 8 },
  learned: { right: 8, wrong: 1, look: 5 },   // added to what the student has learned
  // Hints in the cases that do not tell two illnesses apart. They are never the answer, or a wrong option.
  vague: /^(is |needs |must |can |rarely |shows |never )/,
  colleagues: ['Dr. Camila Rocha', 'Dr. Efraín Leal', 'Dr. Noemí Arizpe', 'Dr. Julián Cárdenas'],
  from: { colleague: ['works alone in a village clinic and writes to you between patients', 'is on night duty at a rural hospital and wants a second opinion', 'was in your year at medical school and still argues about cases'], student: ['has been thinking about this since lunch', 'asks while you wash your hands', 'stays behind after the last patient'] }
};
