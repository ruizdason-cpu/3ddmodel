// More about the people on the team. Same format as events.js. staff: { away: n } sends someone on paid leave for n months, this one included.
CT.data.events.push(
  { id: 'baby', title: '{name} has news', weight: 2, staff: (p, s) => s.month - p.hired >= 7 && !p.leads,
    text: '{name} is expecting a baby and hands you a paper from the [[IMSS]]: twelve weeks of leave, starting on Monday. The IMSS pays the salary. The empty chair is yours to solve.',
    choices: [
      { label: 'Pay for a temporary replacement', effects: { cash: -9500, team: 2, staff: { away: 3, morale: 12 } }, result: 'The replacement learns fast, and nobody else has to stay late. Someone knits very small socks at the front desk.' },
      { label: 'Share the work among the rest', effects: { energy: -6, team: -4, staff: { away: 3, morale: 8 } }, result: 'It works, more or less. Everyone is happy for {name}, and everyone is counting the weeks.' },
      { label: 'Ask {name} to come back a month early', effects: { conduct: 6, rep: -2, staff: { away: 2, morale: -20 } }, result: '{name} comes back in time, and tired. The twelve weeks were a right, and the whole team saw you ask.' }
    ] },
  { id: 'needle', title: 'A needle where it should not be', weight: 3, staff: p => p.role === 'nurse' || p.role === 'doctor',
    text: '{name} is pricked by a used needle while emptying a tray. The patient has already left. {name} is pale and washes the finger for a long time.',
    choices: [
      { label: 'Stop work, test, treat, and report a work accident', effects: { energy: -4, cash: -1800, staff: { away: 1, morale: 12 }, team: 3 }, result: 'Preventive treatment starts within two hours. The IMSS accepts it as a work accident and pays the full salary from the first day. All the tests come back negative.' },
      { label: 'Pay for the tests yourself, and skip the report', effects: { cash: -2600, staff: { morale: 2 }, conduct: 4 }, result: 'The tests are negative. If they had not been, {name} would have had no proof that it happened at work.' },
      { label: 'Say that it happens to everyone', effects: { staff: { morale: -22, burnout: 10 }, team: -4, risk: 3 }, result: '{name} does not sleep for a week, looks up the numbers alone, and tells the others what you said.' }
    ] },
  { id: 'groupchat', title: 'Messages at eleven at night', weight: 3, when: s => s.staff.length >= 2,
    text: 'The clinic\'s group chat never sleeps. Patients\' questions, shift changes and one very long voice message from you. Somebody has muted it, and today a message about a cancelled clinic was missed.',
    choices: [
      { label: 'No messages after seven, except for emergencies', effects: { team: 5, energy: 3 }, result: 'The first quiet evening feels strange. By the second week, so does the old way.' },
      { label: 'One person on call each night, with extra pay', effects: { cash: -2400, team: 2, rep: 1 }, result: 'Patients get an answer and only one person loses an evening. The rota causes two arguments and then settles.' },
      { label: 'Ask everyone to keep notifications on', effects: { team: -6, rep: 1 }, result: 'Nobody misses a message again. Nobody answers with more than one word, either.' }
    ] },
  { id: 'credit', title: 'Whose idea was it?', weight: 3, staff: p => true, when: s => s.staff.length >= 2 && s.month >= 6,
    text: 'The local paper praises your new system for reminding patients about their treatment. It quotes you. The system was {name}\'s idea, and {name} has read the article.',
    choices: [
      { label: 'Ask the paper to print a correction', effects: { rep: 1, staff: { morale: 18 }, team: 3 }, result: 'It appears on page nine. {name} has it framed by the coffee machine.' },
      { label: 'Thank {name} in front of the team', effects: { staff: { morale: 8 }, team: 1 }, result: 'There is applause. {name} smiles, and mentions the article once more in March.' },
      { label: 'Let it go. It is good for the clinic', effects: { rep: 1, staff: { morale: -14 } }, result: 'It is good for the clinic. {name} has other ideas this year and does not share them.' }
    ] },
  { id: 'years', title: 'Three years with you', weight: 5, staff: (p, s) => s.month - p.hired >= 36 && s.month - p.hired < 48,
    text: '{name} started three years ago with a borrowed uniform. Half of your patients ask for {name} by name. There is cake, and people look at you.',
    choices: [
      { label: 'A raise and a proper title', effects: { staff: { pay: 0.08, morale: 16 } }, result: 'The title fits on the badge. {name} calls home from the supply room.' },
      { label: 'A paid week by the sea', effects: { cash: -7000, energy: -2, staff: { morale: 14, burnout: -30 } }, result: '{name} sends one photograph of two feet and an ocean.' },
      { label: 'A speech', effects: { staff: { morale: 4 } }, result: 'You mean every word. {name} is moved, and also still paid the same.' }
    ] },
  { id: 'english', title: 'A patient nobody understands', weight: 2, when: s => s.month >= 4,
    text: 'An older man speaks Kickapoo and very little Spanish. His granddaughter translates, and she is nine. The visit is about his bladder.',
    choices: [
      { label: 'Find an adult interpreter and book a longer visit', effects: { cash: -700, energy: -2, rep: 2, risk: -2 }, result: 'A cousin drives in from El Nacimiento. The story turns out to be quite different from the one the girl was telling.' },
      { label: 'Continue with the granddaughter, and keep it simple', effects: { risk: 4, rep: 0 }, result: 'You get through it. She leaves out the part that embarrassed her, and you never know.' },
      { label: 'Draw pictures', outcomes: [{ p: 0.6, effects: { rep: 1, energy: -2 }, result: 'Your drawings are terrible and all three of you laugh. The important part gets across.' }, { p: null, effects: { energy: -2, risk: 3 }, result: 'He nods at everything. Afterwards you are not sure what he agreed to.' }] }
    ] }
);
