// Inspections, and situations about permits and your license. See events.js for the format.
// Extra effects: inspect (how the visit ends), conduct (risk to your license), complaint (inspectors come within n months), set (changes a choice).
// `clean` holds the answers when the inspector finds nothing wrong.
CT.data.events.push(
  { id: 'inspection', country: 'any', title: 'Inspectors at the door', scheduled: true, text: '{arrives}',
    choices: [
      { label: 'Show them everything and sign the report', effects: { inspect: 'sign' }, result: 'The report is written and signed. You keep a copy, and you know what to correct.' },
      { label: 'Ask for more time to correct it', outcomes: [
        { p: s => s.event.visit.again || s.event.visit.strikes ? 0.1 : 0.3 + s.skills.people * 0.05, effects: { inspect: 'time', energy: -2 }, result: 'You explain your plan and your dates, and they believe you. They write an order without a sanction.' },
        { p: null, effects: { inspect: 'sign', energy: -2 }, result: 'They listen, and then they write the full report anyway.' }] },
      { label: 'Offer {3000} to forget it', outcomes: [
        { p: 0.5, effects: { cash: -3000, inspect: 'bribe', later: { in: 4, event: 'mordida2' } }, result: 'The money changes hands and the report stays blank. Someone now knows something about you.' },
        { p: null, effects: { inspect: 'caught', rep: -6, energy: -6 }, result: 'The inspector calls a colleague in and asks you to repeat that. Offering money is a crime, and it goes into the report.' }] }
    ],
    clean: [
      { label: 'Sign the report and go back to your patients', effects: { inspect: 'sign', rep: 2 }, result: 'Nothing to correct. The patients in the waiting room watched the whole visit.' },
      { label: 'Ask what they see go wrong in other clinics', effects: { inspect: 'sign', rep: 1, energy: 2 }, result: 'Expired papers, they say, and people who did not know. You write both down.' }
    ] },

  { id: 'mordida2', country: 'any', title: 'He remembers you', scheduled: true,
    text: 'The inspector you paid is back, alone and without a written order. He says the price has gone up to {6000}.',
    choices: [
      { label: 'Pay again', effects: { cash: -6000, conduct: 15, energy: -5 }, result: 'You pay. You are now a regular expense in someone else\'s budget.' },
      { label: 'Refuse, and tell the anticorruption office everything', outcomes: [
        { p: 0.7, effects: { conduct: -10, cash: -4000, energy: -8, complaint: 1 }, result: 'You pay a lawyer and tell the truth, your part included. It is the worst morning of the year, and it ends there.' },
        { p: null, effects: { conduct: 10, cash: -4000, energy: -8, complaint: 1 }, result: 'They open a file on him and another on you. A full inspection follows.' }] },
      { label: 'Refuse and say nothing', effects: { complaint: 1, energy: -4 }, result: 'He smiles and writes down your address. Expect a visit with a proper order.' }
    ] },
  { id: 'mordida', title: 'The inspector waits by the door', weight: 2, when: s => s.month >= 4,
    text: 'A city inspector says your sign is two centimeters too wide. Your papers are fine. He stays by the door and says that "these things can be arranged" for {2000}. People call this a [[mordida]].',
    choices: [
      { label: 'Pay him', effects: { cash: -2000, conduct: 15, later: { in: 5, event: 'mordida2' } }, result: 'He leaves at once. It was fast, it was cheap, and it was a crime.' },
      { label: 'Ask for the fine in writing', outcomes: [
        { p: 0.7, effects: { energy: -2, rep: 1 }, result: 'He looks at his watch, remembers another appointment and goes.' },
        { p: null, effects: { energy: -3, complaint: 2 }, result: 'He writes nothing. He does photograph your door.' }] },
      { label: 'Report him to the city\'s Contraloría', effects: { energy: -6, rep: 2, conduct: -5 }, result: 'Two hours of forms. Three other shopkeepers join your complaint.' }
    ] },
  { id: 'cedula', title: 'They only need your signature', weight: 2, when: s => s.month >= 3 && s.flags.lentLicense === undefined,
    text: 'A pharmacy chain wants your name as [[responsable sanitario]] for a consultorio in another town. You would never have to go there. They offer {9000} in advance.',
    choices: [
      { label: 'Accept', effects: { cash: 9000, conduct: 15, flag: 'lentLicense', later: { in: 5, event: 'cedula2' } }, result: 'The transfer arrives the same day. Your cédula profesional now hangs on a wall you have never seen.' },
      { label: 'Decline', effects: { rep: 1 }, result: 'They thank you and call the next name on the list.' },
      { label: 'Offer to do the job properly, two days a month', outcomes: [
        { p: 0.4, effects: { cash: 5000, energy: -4, mods: [{ label: 'Visits to the other town', target: 'capacity', factor: 0.93, months: 2 }] }, result: 'They agree, for less money. You find expired antibiotics on the first visit, and they fix it.' },
        { p: null, effects: { energy: -1 }, result: 'They were not looking for someone who would show up.' }] }
    ] },
  { id: 'cedula2', title: 'Your name on another wall', scheduled: true,
    text: 'A child had a serious reaction in the consultorio that uses your license. The health authority wants to know what the responsible physician did to prevent it.',
    choices: [
      { label: 'Tell the truth and resign from the post', effects: { conduct: 20, cash: -12000, energy: -8, rep: -4 }, result: 'Your lawyer calls it the least bad option. The file stays open, and your name is in it.' },
      { label: 'Sign visit reports with old dates', outcomes: [
        { p: 0.35, effects: { conduct: 15, energy: -10 }, result: 'Nobody checks the dates. You check your phone every hour for a month.' },
        { p: null, effects: { conduct: 50, cash: -25000, rep: -10, energy: -10 }, result: 'On two of those dates you were in your own clinic, with patients. False reports are worse than no reports.' }] }
    ] },
  { id: 'sueros', title: 'Vitamin drips', weight: 2, when: s => s.month >= 3 && s.month % 12 < 10,
    text: 'A wellness business wants to give "energizing" vitamin drips in your spare room on Saturdays. You get {8000}. The bottles have no sanitary registration, and people trust the room because it is yours.',
    choices: [
      { label: 'Rent them the room', effects: { cash: 8000, conduct: 10, rep: 1, later: { in: 2, event: 'sueros2' } }, result: 'The waiting room fills on Saturdays. Nobody asks what is in the bottles.' },
      { label: 'Say no', effects: { }, result: 'They find another room two streets away.' },
      { label: 'Say no, and explain why on your social media', effects: { rep: 2, energy: -2 }, result: 'Some people argue. A few write to thank you, and one asks for an appointment.' }
    ] },
  { id: 'sueros2', title: 'Saturday goes wrong', scheduled: true,
    text: 'A woman fainted during a vitamin drip in your clinic and is in the hospital with an infection. The wellness business has stopped answering the phone.',
    choices: [
      { label: 'Go to the hospital, give them the bottles and report it', effects: { claim: 18000, conduct: 5, rep: -3, energy: -7, complaint: 1 }, result: 'The laboratory finds bacteria in the bottle. She recovers, because they knew what to look for.' },
      { label: 'Say it was not your business', outcomes: [
        { p: 0.3, effects: { rep: -4, energy: -6 }, result: 'She recovers and does not complain. Everyone knows which door it was.' },
        { p: null, effects: { claim: 34000, conduct: 25, rep: -9, energy: -8, complaint: 1 }, result: 'It was your address and your sign. The family and the inspectors agree on that.' }] }
    ] },
  { id: 'redbag', title: 'A needle in the trash', weight: 6, when: s => s.month >= 1 && s.choices.waste === 'none',
    text: 'A garbage collector pricked his finger on a needle from your bin. He is at your door with the needle in a plastic bottle, and he is frightened.',
    choices: [
      { label: 'Treat him, pay his tests and sign a waste contract', effects: { cash: -2600, rep: 1, energy: -3, set: { waste: 'pickup' } }, result: 'You follow him for six months, and every test is negative. The red bags arrive on Monday.' },
      { label: 'Pay his tests and say nothing else', outcomes: [
        { p: 0.5, effects: { cash: -2600, energy: -3 }, result: 'He thanks you. The needles still go in the same bin.' },
        { p: null, effects: { cash: -2600, rep: -3, complaint: 1 }, result: 'His supervisor reports it. The health inspectors have your address.' }] },
      { label: 'Tell him it could be anyone\'s needle', effects: { rep: -5, conduct: 10, complaint: 1 }, result: 'Yours is the only clinic on the street. He knows it, and soon everyone does.' }
    ] },
  { id: 'recordcopy', title: 'She wants her file', weight: 3, when: s => s.month >= 3,
    text: 'A patient is moving to Monterrey and asks for a summary of her [[expediente clínico]]. She has a right to it.',
    choices: [
      { label: 'Write it today', outcomes: [
        { p: s => s.choices.records === 'complete' ? 1 : 0.35, effects: { rep: 2, energy: -1 }, result: 'Everything is in the file, so it takes ten minutes. Her new doctor calls to say thank you.' },
        { p: null, effects: { rep: -2, energy: -4 }, result: 'Your notes say "flu, better" three times. You spend the evening trying to remember her, and she can tell.' }] },
      { label: 'Tell her to come back in two weeks', effects: { rep: -2 }, result: 'She leaves for Monterrey without it.' }
    ] },
  { id: 'pad', title: 'The prescription pad is gone', weight: 2, when: s => s.month >= 2,
    text: 'One of your prescription pads is missing, with your name and license number on every sheet.',
    choices: [
      { label: 'Report it to the police and warn the pharmacies', effects: { energy: -4, cash: -600 }, result: 'A pharmacy calls two weeks later with a fake prescription. They had your warning on the wall, and you had the report.' },
      { label: 'Print new ones and hope', outcomes: [
        { p: 0.55, effects: { cash: -600 }, result: 'It never turns up. You keep the new pads in a drawer with a key.' },
        { p: null, effects: { cash: -9000, conduct: 20, energy: -6 }, result: 'Someone used it to buy sedatives in four towns. Without a police report, you have to prove that it was not you.' }] }
    ] }
);
