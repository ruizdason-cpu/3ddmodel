// Leadership, ethics, students, bigger clinics and politics. Same format as events.js, plus:
// vars(state): words saved with the event and used as {v:key}. still(state): a scheduled event is dropped when this is false.
// Effects added here: team (everyone's morale), quality (every department), learn (students), xp, delay (building), back (campaign you support).
CT.data.events.push(
  // --- Leadership and ethics, at any size ---
  { id: 'cousin', title: 'Your cousin needs a job', weight: 2, when: s => s.month >= 5 && s.staff.length >= 1,
    text: 'Your aunt calls on Sunday. Your cousin has been out of work since spring, and "surely a clinic always needs somebody". Your team already knows about the call.',
    choices: [
      { label: 'Pay your cousin {2500} for a month of painting and repairs', effects: { cash: -2500, energy: -1 }, result: 'A clear job with a start and an end. Your aunt is half satisfied, and the walls look good.' },
      { label: 'Explain that you hire by interview only', effects: { energy: -4, team: 4 }, result: 'Sunday lunch is cold for a while. Your team hears about it too, and trusts the next job offer a little more.' },
      { label: 'Find your cousin a permanent spot at {2000} a month', effects: { cash: -2000, team: -8, mods: [{ label: 'Your cousin at the front desk', target: 'new', factor: 0.96, months: 4 }] }, result: 'Your cousin is kind and often late. Nobody complains to you. They complain to each other.' }
    ] },
  { id: 'pressure', title: 'The family asks you to stay quiet', weight: 3, when: s => s.month >= 3,
    text: 'Don Eusebio, 78, has a scan that almost certainly shows pancreatic cancer. His children stop you in the corridor: "Please do not tell him. It would kill him." He is waiting inside and has asked twice what the scan showed.',
    choices: [
      { label: 'Ask him, alone, how much he wants to know', effects: { rep: 2, energy: -5, xp: 4 }, result: 'He wants to know. He has suspected for weeks and was protecting his children. The next hour is hard, and nobody is pretending any more.' },
      { label: 'Tell him everything now', effects: { energy: -6, rep: -1 }, result: 'It is his body and his right. It is also a great deal to hear at once, and his children do not speak to you on the way out.' },
      { label: 'Do as the family asks', effects: { energy: -3, risk: 4 }, result: 'You say "we need more tests". He nods, looks at you a little too long and thanks you for your time.' }
    ] },
  { id: 'partner', title: 'A secret that affects someone else', weight: 2, when: s => s.month >= 4,
    text: 'A patient has syphilis and is married. His wife is your patient too, and she is trying to get pregnant. "You cannot tell her," he says. "You are my doctor."',
    choices: [
      { label: 'Give him a week to tell her, and offer to be in the room', effects: { energy: -5, rep: 1, xp: 4 }, result: 'He comes back with her on Thursday. It is an awful conversation, and both of them are treated.' },
      { label: 'Report it to the health department, and let them trace his contacts', effects: { energy: -2, panel: -0.01 }, result: 'It is the usual route for this disease. A stranger calls his wife. He never comes back, and she does.' },
      { label: 'Keep his secret and treat only him', effects: { energy: -4, risk: 6 }, result: 'You kept your promise to one patient. The other one comes in next month for her folic acid, and smiles at you.' }
    ] },
  { id: 'leak', title: 'The salary list is on the group chat', weight: 3, when: s => s.staff.length >= 3,
    text: 'Someone photographed the payroll. By lunch everybody knows what everybody earns, and two people are not speaking.',
    choices: [
      { label: 'Hold a meeting and explain how you set each salary', effects: { energy: -5, team: 4, xp: 3 }, result: 'Some questions are uncomfortable, and two of them are fair. People leave less angry than they arrived.' },
      { label: 'Raise the lowest salaries with a one-time bonus of {4500}', effects: { cash: -4500, team: 6 }, result: 'It helps for now. You still have to decide what a job here is worth.' },
      { label: 'Find out who took the photo', effects: { energy: -3, team: -10 }, result: 'You never find out. For a month, conversations stop when you walk in.' }
    ] },
  { id: 'christmas', title: 'Who works on Christmas Eve?', weight: 6, when: s => s.month % 12 === 11 && s.staff.length >= 2,
    text: 'Patients will come on the 24th, because they always do. Nobody on the team has volunteered, and everyone is looking at the calendar on the wall.',
    choices: [
      { label: 'Work it yourself and send them home', effects: { energy: -7, team: 9, rep: 1 }, result: 'You see eleven patients and eat three kinds of tamales. In January, someone offers to cover your Sunday.' },
      { label: 'Draw names, and pay double', effects: { cash: -2400, team: 1 }, result: 'Luck is a fair boss, and double pay is a better one.' },
      { label: 'Close from the 23rd to the 26th', effects: { energy: 4, team: 5, rep: -1, mods: [{ label: 'Closed over Christmas', target: 'capacity', factor: 0.9, months: 1 }] }, result: 'You leave a note with the number of the nearest emergency room. A few people are annoyed. You sleep.' }
    ] },
  { id: 'approvals', title: 'A line outside your office', weight: 4, when: s => s.staff.length >= 3 && s.month >= 8,
    text: 'Toner, a day off, a refund of $80: today eleven small decisions waited for you, and three patients waited for them.',
    choices: [
      { label: 'Let each person decide up to {500}, and review it on Fridays', effects: { energy: 5, team: 6, cash: -900, xp: 5 }, result: 'Two decisions are not the ones you would have made. The other nineteen are, and nobody waited.' },
      { label: 'Write a rule for each case', effects: { energy: -3, team: 1 }, result: 'Fourteen pages. People follow them, mostly, and still knock to ask about case fifteen.' },
      { label: 'Keep deciding everything yourself', effects: { energy: -7, team: -3 }, result: 'Nothing goes wrong without your approval. Nothing goes right without it either.' }
    ] },
  { id: 'rudedoctor', title: 'Your doctor humiliated someone', weight: 4, staff: (p, s) => p.role === 'doctor' && s.staff.length >= 2,
    text: '{name} shouted at the receptionist in front of a full waiting room. Patients adore {name}, and this is the second time.',
    choices: [
      { label: 'Speak to {name} the same day and ask for an apology in public', effects: { energy: -4, team: 5, staff: { morale: -8 } }, result: '{name} is stiff about it, and does it. The receptionist cries in the bathroom, and then does not resign.' },
      { label: 'Give {name} a written warning', effects: { energy: -2, team: 2, staff: { morale: -16 } }, result: 'It is on paper now. {name} becomes polite and distant, and updates a CV.' },
      { label: 'Let it go, because patients love {name}', effects: { team: -11 }, result: 'Everyone learned what the rule is, and who it does not apply to.' }
    ] },
  { id: 'relapse', title: 'Something is wrong with {name}', weight: 2, staff: (p, s) => p.role !== 'receptionist' && s.month - p.hired >= 6,
    text: 'A box of tramadol does not match the records. {name} has been tired, short-tempered and late. When you ask, there is a long silence, and then: "I need help."',
    choices: [
      { label: 'Arrange treatment and leave, and take the keys to the cabinet', effects: { cash: -4000, energy: -5, staff: { morale: 22, burnout: -30 }, mods: [{ label: 'One colleague in treatment', target: 'capacity', factor: 0.93, months: 2 }], xp: 5 }, result: '{name} is back in eight weeks, thinner and clear-eyed. The new double signature for the cabinet stays.' },
      { label: 'Let {name} resign quietly', effects: { staff: { leave: true }, team: -4 }, result: 'There is no scandal. Three months later another clinic calls you for a reference, and you have to decide what to say.' },
      { label: 'Say nothing and change the lock', effects: { risk: 7, staff: { burnout: 12 } }, result: 'The records match again. {name} thanks you for not making a fuss. Nothing has been solved.' }
    ] },
  { id: 'wave', title: 'Dengue in the neighborhood', weight: 4, when: s => [7, 8, 9].includes(s.month % 12),
    text: 'The rains left water in every tire and bucket. Six families on one street have fever, and the health department has two trucks for the whole city.',
    choices: [
      { label: 'Pay {5000} for tests and go door to door on Saturday', effects: { cash: -5000, energy: -6, rep: 5, team: 3 }, result: 'You find two patients who needed a hospital that day. The street remembers your name, and so does the health department.' },
      { label: 'Extend your hours for people with fever', effects: { energy: -7, rep: 2, mods: [{ label: 'Dengue season', target: 'all', factor: 1.12, months: 1 }] }, result: 'It is a long month with a full waiting room.' },
      { label: 'Report the cases and carry on', effects: { rep: -1 }, result: 'The report is correct and complete. The trucks arrive eleven days later.' }
    ] },
  { id: 'journalist', title: 'A reporter wants a quote', weight: 2, when: s => s.month >= 6 && s.reputation >= 50,
    text: 'A reporter is writing about long waits at the public hospital. "You must see the patients they send away," she says. Your classmates work there.',
    choices: [
      { label: 'Describe what you see, without blaming anyone', effects: { rep: 3, energy: -2 }, result: 'She prints two careful sentences. A classmate sends you a thumbs-up, after a day of thinking about it.' },
      { label: 'Tell her how bad it is', outcomes: [
        { p: 0.5, effects: { rep: 5, mods: [{ label: 'In the newspaper', target: 'new', factor: 1.1, months: 2 }] }, result: 'It is on the front page. Patients bring you the cutting.' },
        { p: 0.5, effects: { rep: -4 }, result: 'The headline is not what you said. The hospital answers, and its nurses are your patients\' daughters.' }] },
      { label: 'Decline to comment', effects: {}, result: 'The article comes out with somebody else\'s name in it.' }
    ] },

  // --- Students ---
  { id: 'nostudent', title: '"I came to see the doctor"', weight: 5, when: s => s.students.length > 0, vars: s => ({ student: s.students[0].name }),
    text: '{v:student} is in the room when a patient says it: "I did not come here to be practiced on." {v:student} is already reaching for the door.',
    choices: [
      { label: 'Thank the patient, and see them alone', effects: { rep: 1, learn: 2 }, result: 'Consent is also something a student can learn by leaving the room. You explain that to {v:student} afterward.' },
      { label: 'Explain what students do here, and ask again', outcomes: [
        { p: 0.65, effects: { learn: 6, energy: -1 }, result: 'The patient thinks about it. "All right. But you do the injection." Everyone laughs, and it helps.' },
        { p: 0.35, effects: { rep: -2 }, result: 'The patient says yes in a voice that means no, and does not come back.' }] },
      { label: 'Insist: this is a teaching clinic', effects: { rep: -4, learn: -2 }, result: 'You won the argument in front of the person who was learning from you.' }
    ] },
  { id: 'studenterror', title: 'A student reports a mistake', weight: 5, when: s => s.students.length > 0, vars: s => ({ student: s.students[s.students.length - 1].name }),
    text: '{v:student} is pale. "I wrote the wrong allergy in the record this morning. The patient has the prescription." It is penicillin, and it is 6 p.m.',
    choices: [
      { label: 'Call the patient together, now', effects: { energy: -3, learn: 9, xp: 4 }, result: 'The patient has not taken it yet. {v:student} makes the second call alone. Nobody forgets a lesson like that.' },
      { label: 'Fix it yourself and send {v:student} home', effects: { energy: -2, learn: 1 }, result: 'The patient is safe. {v:student} does not sleep, and is careful to ask you less from now on.' },
      { label: 'Report {v:student} to the school', effects: { learn: -10, rep: -1 }, result: 'The school thanks you for the form. The next time a student makes a mistake here, you will not hear about it from the student.' }
    ] },
  { id: 'tiredstudent', title: 'A student asleep in the supply room', weight: 3, when: s => s.students.length > 0, vars: s => ({ student: s.students[0].name }),
    text: '{v:student} worked a night at the hospital, came straight here and sat down for one minute. That was forty minutes ago. When you were a student, nobody would have let you sleep.',
    choices: [
      { label: 'Let {v:student} sleep, then call the school about the shifts', effects: { energy: -2, rep: 1, learn: 5 }, result: 'The coordinator is defensive, then thoughtful. Your students get their mornings after a night shift off.' },
      { label: 'Wake {v:student} with a coffee and an easy patient', effects: { learn: 2 }, result: 'It is a kind solution for today. Tomorrow has the same schedule.' },
      { label: 'Say what they used to say to you', effects: { learn: -4, energy: -1 }, result: 'It comes out in your old professor\'s voice. You both notice.' }
    ] },
  { id: 'gifted', title: 'A student saw what you missed', weight: 3, when: s => s.students.some(x => x.learned >= 25), vars: s => ({ student: s.students.reduce((a, b) => a.learned > b.learned ? a : b).name }),
    text: 'You were closing the visit when {v:student} asked whether the patient\'s hands had always been that big. They had not. It is acromegaly, and four doctors missed it. The patient is thanking you.',
    choices: [
      { label: 'Say who noticed', effects: { rep: 2, learn: 8, xp: 4 }, result: 'The patient shakes {v:student}\'s hand with both of theirs. You were never a bigger doctor than in that minute.' },
      { label: 'Accept the thanks, and praise {v:student} later', effects: { rep: 2, learn: 2 }, result: '{v:student} says it is fine. It is mostly fine.' }
    ] },

  // --- Bigger clinics ---
  { id: 'opened', title: 'Opening day', scheduled: true, vars: s => ({ name: CT.rules.growth.name(s).toLowerCase(), town: CT.rules.state.town(s).name }),
    text: 'The paint smells new, the sign is straight, and the first patient is already asking where the bathroom is. Your {v:name} in {v:town} opens today. Who cuts the ribbon?',
    choices: [
      { label: 'Your very first patients', effects: { rep: 4, team: 5 }, result: 'They hold the scissors together. One of them tells everybody how thin you were on your first day.' },
      { label: 'The mayor, with cameras', effects: { rep: 2, mods: [{ label: 'Opening in the news', target: 'new', factor: 1.18, months: 3 }] }, result: 'It is on every local channel. Half the audience likes the mayor, so about half of it likes you.' },
      { label: 'Nobody. There are patients waiting', effects: { energy: 4, rep: 1 }, result: 'By ten o\'clock it feels like any other day, only with more doors.' }
    ] },
  { id: 'builder', title: 'The builder has bad news', weight: 9, when: s => !!s.project,
    text: 'There is an old water main under the foundation that appears on no map. "It happens," says the builder. "We can work around it, or do it properly."',
    choices: [
      { label: 'Do it properly for {22000}', effects: { cash: -22000 }, result: 'You pay for something nobody will ever see. It will also never flood your basement.' },
      { label: 'Take an extra month instead', effects: { delay: 1, energy: -2 }, result: 'They find a cheaper route around the pipe, slowly. The opening date moves.' },
      { label: 'Let them work around it', outcomes: [
        { p: 0.6, effects: {}, result: 'It works out. You will think about that pipe every time it rains.' },
        { p: 0.4, effects: { cash: -36000, delay: 1 }, result: 'The pipe bursts in the third week. You pay for the pipe, the street and the neighbor\'s floor.' }] }
    ] },
  { id: 'insurer', title: 'An insurer wants a contract', weight: 4, when: s => s.tier >= 2 && s.units.length >= 1,
    text: 'An insurance company offers to put you on its list. You would get its patients, at its prices, and it pays when it pays.',
    choices: [
      { label: 'Sign for a year', effects: { mods: [{ label: 'Insurance patients', target: 'units', factor: 1.14, months: 12 }, { label: 'Insurance patients', target: 'all', factor: 1.06, months: 12 }, { label: 'Insurer prices', target: 'fee', factor: 0.95, months: 12 }], energy: -2 }, result: 'New patients arrive with plastic cards, and one of your people now spends the mornings on hold.' },
      { label: 'Negotiate for better prices', outcomes: [
        { p: s => 0.25 + s.skills.business * 0.05, effects: { mods: [{ label: 'Insurance patients', target: 'units', factor: 1.12, months: 12 }], xp: 4, energy: -3 }, result: 'You bring your own numbers to the meeting. They were not expecting that.' },
        { p: null, effects: { energy: -3 }, result: 'They thank you for your time and sign with the clinic across the avenue.' }] },
      { label: 'Stay independent', effects: { rep: 1 }, result: 'You keep your prices and your mornings.' }
    ] },
  { id: 'sponsor', title: 'A name on the wall', weight: 3, when: s => s.tier >= 3,
    text: 'A device company offers {60000} toward your newest department. In return it wants its name over the door, and "a preference" when you buy implants.',
    choices: [
      { label: 'Accept the money, the name and the preference', effects: { cash: 60000, conduct: 12, quality: -4 }, result: 'The plaque is tasteful. Six months later a surgeon asks why there is only one brand on the shelf.' },
      { label: 'Accept the name, and put the purchasing rules in writing', outcomes: [
        { p: 0.5, effects: { cash: 25000, rep: 1 }, result: 'They pay less than half for the name alone. It is still a door with a logo, and your shelves are your own.' },
        { p: 0.5, effects: {}, result: 'They were not interested in the door.' }] },
      { label: 'Decline', effects: { team: 3, rep: 1 }, result: 'Your purchasing committee, which is three tired people, hears about it and stands a little straighter.' }
    ] },
  { id: 'numbers', title: 'One surgeon\'s numbers', weight: 4, when: s => s.units.some(u => ['surgery', 'theatres'].includes(u.id)),
    text: 'Infections after surgery are twice the average, and almost all belong to one visiting surgeon. That surgeon also brings in a third of your operations, and says that the sickest patients come to the best hands.',
    choices: [
      { label: 'Review every case together, and publish the results to the team', effects: { energy: -4, quality: 5, xp: 5 }, result: 'Part of it is the patients. Part of it is a step the surgeon skips. Both answers are in the same file now.' },
      { label: 'Suspend the surgeon until the review ends', effects: { quality: 3, mods: [{ label: 'Surgeon suspended', target: 'units', factor: 0.9, months: 3 }], team: 3 }, result: 'It is the safe choice, and the expensive one. The surgeon calls a lawyer, and then a colleague, and then you.' },
      { label: 'Mention it, and keep the operations', effects: { quality: -7, risk: 8 }, result: 'The surgeon says "of course". The next month\'s numbers are the same.' }
    ] },
  { id: 'cannotleave', title: 'A bill and a locked door', weight: 4, when: s => s.units.some(u => ['ward', 'emergency', 'theatres', 'surgery'].includes(u.id)),
    text: 'A family owes {38000} after an operation and can pay {6000}. Someone in administration told them that the patient cannot go home until the rest is paid. You find out at 7 p.m.',
    choices: [
      { label: 'Send the patient home now, and agree on a payment plan', effects: { cash: 6000, rep: 3, energy: -2, team: 2 }, result: 'Holding a patient for money is illegal, and it is worse than that. The family pays for two years, a little late and in full.' },
      { label: 'Forgive the debt', effects: { rep: 4, cash: -9000 }, result: 'You pay the anesthetist from your own account. In the corridor, administration asks what the new rule is. You need one.' },
      { label: 'Let administration handle it', effects: { rep: -9, conduct: 14 }, result: 'They film the door. The video has your logo in it.' }
    ] },
  { id: 'lastbed', title: 'One bed left', weight: 5, when: s => s.units.some(u => ['ward', 'intensive'].includes(u.id)),
    text: 'It is 2 a.m. and there is one bed. In emergency there is a 24-year-old after a crash, unstable. On the phone is a local business owner, a donor, with chest pain and good vital signs, who "expects a room".',
    choices: [
      { label: 'Give the bed to the sicker patient, and tell the donor why', effects: { rep: 2, team: 5, cash: -8000 }, result: 'The donor is seen, treated and kept in a chair until morning. The next donation does not come. The night team tells this story for years.' },
      { label: 'Find a second bed by moving someone who could go home tomorrow', effects: { energy: -5, quality: -2, xp: 3 }, result: 'It takes ninety minutes, four calls and one annoyed grandmother. Everybody has a bed. It worked this time.' },
      { label: 'Give the donor the bed, and stabilize the other patient downstairs', effects: { cash: 12000, team: -12, risk: 7 }, result: 'Both survive. Your night nurse asks for a transfer and does not say why.' }
    ] },
  { id: 'nursesstrike', title: 'The night shift stops', weight: 4, when: s => s.tier >= 4 && s.units.length >= 4,
    text: 'The night nurses have one patient too many each, again. Tonight they covered the urgent cases, and then sat down in the lobby together. They would like to talk to you, not to administration.',
    choices: [
      { label: 'Sit down with them and agree on a maximum per nurse', effects: { cash: -45000, energy: -5, quality: 6, team: 7, xp: 5 }, result: 'The number you agree on costs money every night. Mistakes on the ward fall by Friday.' },
      { label: 'Offer a one-time bonus of {30000}', effects: { cash: -30000, quality: -1 }, result: 'They take it and go back to work. They still have one patient too many each.' },
      { label: 'Call it an illegal stoppage', effects: { quality: -9, team: -12, rep: -4 }, result: 'Four of them resign within the month. They were the four who trained the others.' }
    ] },
  { id: 'chain', title: 'An offer for the whole thing', weight: 3, when: s => s.tier >= 3 && s.month - s.since >= 6,
    text: 'A hospital chain from Monterrey wants a part of you. It offers {250000} for a small share, "a partnership", and one of its people in your meetings.',
    choices: [
      { label: 'Accept', effects: { cash: 250000, team: -6, mods: [{ label: 'The chain takes its part', target: 'units', factor: 0.93, months: 24 }] }, result: 'The money arrives on Tuesday, and the spreadsheets on Wednesday.' },
      { label: 'Decline, and ask what they saw in your numbers', effects: { xp: 6 }, result: 'They are surprised, and they answer. It is the best free consulting you have ever had.' },
      { label: 'Tell your team that you said no', effects: { team: 7 }, result: 'Someone claps in the corridor. You had not realized they were worried.' }
    ] },
  { id: 'families', title: 'The waiting room at 3 a.m.', weight: 3, when: s => s.units.some(u => ['emergency', 'ward', 'intensive'].includes(u.id)),
    text: 'You walk through at night for once. Families sleep on cardboard on your floor. Some have traveled four hours and have nowhere to go.',
    choices: [
      { label: 'Rent the house next door for {28000}, with bunks and a kitchen', effects: { cash: -28000, rep: 6, team: 4 }, result: 'Volunteers run it within a month. It is the cheapest reputation you will ever buy, and that is not why you did it.' },
      { label: 'Put in reclining chairs and showers', effects: { cash: -11000, rep: 2 }, result: 'It is better than cardboard.' },
      { label: 'Post visiting hours', effects: { rep: -3 }, result: 'The lobby is empty by ten. The parking lot is not.' }
    ] },

  // --- Politics ---
  { id: 'candidate', title: 'Both campaigns call you', scheduled: true, still: s => !!s.politics.race && s.politics.race.month > s.month,
    vars: s => { const R = s.politics.race, D = CT.data.politics, p = x => D.policies[x.policy] ? D.policies[x.policy].promise.toLowerCase() : 'to listen'; return { a: R.a.name, b: R.b.name, pa: D.parties[R.a.party].name, pb: D.parties[R.b.party].name, ta: p(R.a), tb: p(R.b), title: D.offices[R.office].title }; },
    text: 'Two people want to be {v:title}, and both would like a photo with you. {v:a} of {v:pa} promises this: {v:ta}. {v:b} of {v:pb} promises this: {v:tb}. Your patients vote for both.',
    choices: [
      { label: 'Invite both to a public talk about health', effects: { rep: 3, energy: -4 }, result: 'They are polite to each other for ninety minutes. Your patients ask better questions than the reporters do.' },
      { label: 'Support {v:a} in public', effects: { back: 'a', rep: -2 }, result: 'Your name is on a poster now. Some patients shake your hand, and others stop saying hello.' },
      { label: 'Support {v:b} in public', effects: { back: 'b', rep: -2 }, result: 'Your name is on a poster now. Some patients shake your hand, and others stop saying hello.' },
      { label: 'Keep the clinic out of it', effects: {}, result: 'You send both campaigns the same polite message. You vote, like everybody else.' }
    ] },
  { id: 'election', title: 'Election day', scheduled: true,
    vars: s => { const v = CT.rules.politics.vote(s), D = CT.data.politics, p = v.winner.policy && D.policies[v.winner.policy]; return { name: v.winner.name, party: D.parties[v.winner.party].name, title: D.offices[v.office].title, promise: p ? p.promise.toLowerCase() : 'to listen', when: CT.MONTHS[(s.month + D.offices[v.office].wait) % 12], side: v.backed ? (v.right ? 'You supported the winner.' : 'You supported the other candidate.') : 'You did not take a side.' }; },
    text: '{v:name} of {v:party} will be the next {v:title}, and takes office in {v:when}. The promise that matters to you: {v:promise}. {v:side} The new team is asking local doctors for ideas.',
    choices: [
      { label: 'Send one page about what patients in your town need', effects: { rep: 1, energy: -2, xp: 4 }, result: 'Somebody reads it. A sentence of yours turns up, unsigned, in a speech.' },
      { label: 'Prepare the clinic for what was promised', effects: { cash: -1500, quality: 2, xp: 3 }, result: 'You go through your prices, papers and suppliers with your accountant. Whatever happens, you have a plan.' },
      { label: 'Go back to work', effects: { energy: 2 }, result: 'The posters come down slowly. The patients are the same.' }
    ] },
  { id: 'budgetcut', title: 'The state budget is late', weight: 3, when: s => s.month >= 6 && [0, 1, 2].includes(s.month % 12),
    text: 'The state government has frozen spending while the budget is argued over. The public health center has run out of insulin, and its patients are on your doorstep.',
    choices: [
      { label: 'Buy {4000} of insulin and sell it at cost', effects: { cash: -1200, rep: 4, energy: -3 }, result: 'You lose a little money and a lot of time. Nobody on your list ends up in a coma.' },
      { label: 'See the extra patients at your usual fee', effects: { mods: [{ label: 'Public clinic without medicines', target: 'all', factor: 1.1, months: 2 }], energy: -2 }, result: 'Two busy months. Some of them stay with you afterward.' },
      { label: 'Write to the governor with other doctors', outcomes: [
        { p: 0.45, effects: { rep: 3, energy: -2, xp: 3 }, result: 'Twenty signatures and a photo. The insulin arrives in nine days, and the letter may have had something to do with it.' },
        { p: 0.55, effects: { energy: -2 }, result: 'You receive a very courteous reply.' }] }
    ] },
  { id: 'photo', title: 'A vaccination day with cameras', weight: 2, when: s => s.month >= 4 && !s.politics.race, vars: s => ({ mayor: s.politics.gov.city.name }),
    text: 'Mayor {v:mayor} would like to vaccinate children in your clinic on Saturday. The vaccines are free, the banner is enormous, and the banner has a party color.',
    choices: [
      { label: 'Agree, without the banner', outcomes: [
        { p: 0.6, effects: { rep: 3, energy: -4, panel: 0.02 }, result: 'The mayor\'s people sigh and roll it up. Eighty children are vaccinated.' },
        { p: 0.4, effects: { energy: -1 }, result: 'The event moves to a school. The children are vaccinated there, so perhaps it does not matter.' }] },
      { label: 'Agree to everything', effects: { rep: 1, panel: 0.03, energy: -4 }, result: 'Ninety children are vaccinated. For a year people assume that you belong to that party.' },
      { label: 'Say no', effects: { rep: -1 }, result: 'You keep your neutrality. A mother asks why there were no vaccines on Saturday.' }
    ] },
  { id: 'budgetmeeting', title: 'City hall wants to raise business fees', weight: 2, when: s => s.month >= 10 && s.month % 12 >= 8 && !s.politics.policies.some(p => p.id === 'transport'),
    text: 'The council votes on next year\'s fees on Thursday. There will be buses until ten at night, paid for by local businesses. You are a local business, and your patients take the bus.',
    choices: [
      { label: 'Speak in favor, as a doctor', effects: { rep: 3, energy: -2, policy: 'transport' }, result: 'It passes by two votes. Your colleagues at the chamber of commerce are not pleased with you.' },
      { label: 'Speak against, as an employer', effects: { rep: -2, energy: -2 }, result: 'It fails by two votes. Patients keep leaving at five to catch the last bus.' },
      { label: 'Stay home', outcomes: [
        { p: 0.5, effects: { policy: 'transport' }, result: 'It passes without you.' }, { p: 0.5, effects: {}, result: 'It fails without you.' }] }
    ] }
);
