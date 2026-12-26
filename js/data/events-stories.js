// Stories in several parts. Same format as events.js. once: only one time in a game.
// from: the earlier event this one grows out of. The screen reminds the player what they chose then.
CT.data.events.push(
  // A girl who wants to be a nurse.
  { id: 'girl', title: 'A visitor with a notebook', once: true, weight: 3, when: s => s.month >= 4 && s.month < 70,
    text: 'Itzel is thirteen and has no appointment. She has a notebook with forty questions about the human body, and wants to watch you work. Her mother cleans offices until seven, and there is nobody at home.',
    choices: [
      { label: 'She can sit at the desk after school and read', effects: { energy: -3, rep: 1, flag: 'girl', later: { in: 13, event: 'girl2' } }, result: 'She reads your old anatomy book from the first page, like a novel. By Friday she corrects your spelling of "sphenoid".' },
      { label: 'Answer five questions, then send her home', effects: { energy: -1, flag: 'girl', later: { in: 13, event: 'girl2' } }, result: 'You answer eleven. She writes everything down, thanks you like an adult and says that she will be back with the rest.' },
      { label: 'A clinic is no place for a child', effects: { }, result: 'She closes the notebook and says that she understands. You do not see her again, although you look for her once or twice at the school gate.' }
    ] },
  { id: 'girl2', title: 'Itzel has an exam', scheduled: true, from: 'girl',
    text: 'Itzel wants to enter the best public high school of the region. The preparation course costs {4200}, and her mother has counted the money three times. Itzel did not ask you. Her mother did, looking at the floor.',
    choices: [
      { label: 'Pay for the course', effects: { cash: -4200, rep: 1, later: { in: 40, event: 'girl3' } }, result: 'She gets in with the second best score of her year. Her mother brings you gorditas every Thursday and will not discuss it.' },
      { label: 'Teach her yourself, two evenings a week', effects: { energy: -9, later: { in: 40, event: 'girl3' } }, result: 'You had forgotten how to divide fractions. She had not. She gets in, and you both know why.' },
      { label: 'Explain that you cannot', effects: { energy: -1, later: { in: 40, event: 'girl3b' } }, result: 'Her mother nods quickly and changes the subject. Itzel studies from a borrowed book.' }
    ] },
  { id: 'girl3', title: 'Someone you know is at the door', scheduled: true, from: 'girl2',
    text: 'A young woman in a white uniform is standing at the desk. It takes you a moment. Itzel has finished her technical degree in nursing, first in her class, and a hospital in Monterrey has offered her a job. She came here before answering.',
    choices: [
      { label: 'Tell her there is a place for her here', effects: { rep: 2, team: 3, candidate: { name: 'Itzel Robledo', role: 'nurse', skill: 9, reliability: 10, trait: 'careful' } }, result: '"I hoped you would say that." She is waiting among the candidates in Team this month, and she still carries a notebook.' },
      { label: 'Tell her to go to Monterrey and learn everything', effects: { rep: 3, energy: 6, xp: 25 }, result: 'She cries, and so do you, which surprises everybody. The town talks for weeks about the girl from your waiting room.' }
    ] },
  { id: 'girl3b', title: 'The new girl at the pharmacy', scheduled: true, from: 'girl2',
    text: 'The young woman at the counter knows the name of every medicine, and what each one is for. It is Itzel. She did not get in that year, she says, and then life went on. She is polite to you.',
    choices: [
      { label: 'Offer to pay for nursing school now', effects: { cash: -26000, rep: 3, xp: 15 }, result: 'She does not answer for a long time. Then she asks when the course starts.' },
      { label: 'Wish her well', effects: { energy: -4 }, result: 'She puts your order in a bag and says "Have a good day, doctor". She means it, and that makes it worse.' }
    ] },

  // Measles. Coahuila had real cases in 2025 and 2026.
  { id: 'rumor', title: 'A rumor about a vaccine', once: true, weight: 3, when: s => s.month >= 6,
    text: 'A voice message says that a vaccine made a child ill in the next town. It is false, and it has reached every mother in the primary school. The health center reports that half of the children have missed their measles vaccine.',
    choices: [
      { label: 'Hold an evening at the school and answer every question', effects: { energy: -7, rep: 2, later: { in: 5, event: 'measlesgood' } }, result: 'Forty chairs, sixty people. You do not tell anyone that they are foolish. A grandmother who lost a sister to measles speaks after you, and she is better than you.' },
      { label: 'Post the facts on your page', outcomes: [
        { p: 0.45, effects: { energy: -2, rep: 1, later: { in: 5, event: 'measlesgood' } }, result: 'The school shares it, and the priest reads it aloud on Sunday. You did not plan for the priest.' },
        { p: 0.55, effects: { energy: -2, later: { in: 5, event: 'measlesbad' } }, result: 'It gets nine hearts, all from people who had already vaccinated their children.' }] },
      { label: 'Leave it to the health center', effects: { later: { in: 5, event: 'measlesbad' } }, result: 'They have two nurses for eleven thousand people. The voice message has a new version, with music.' }
    ] },
  { id: 'measlesgood', title: 'Two cases, and then nothing', scheduled: true, from: 'rumor',
    text: 'Measles arrives with a family that has been traveling. Two children fall ill. In the primary school, where almost everyone is vaccinated now, it finds nobody else.',
    choices: [
      { label: 'Thank the mothers in public', effects: { rep: 4, energy: 3, panel: 0.03 }, result: 'You read their names aloud, one by one. The grandmother gets the longest applause.' },
      { label: 'Go back to work', effects: { rep: 2, energy: 2 }, result: 'Nothing happened, and nobody notices when nothing happens. You do.' }
    ] },
  { id: 'measlesbad', title: 'Measles in the primary school', scheduled: true, from: 'rumor',
    text: 'Fourteen children in one week. Your waiting room is full of fever, and there are two babies in it who are too young for the vaccine.',
    choices: [
      { label: 'See children with fever in the yard, away from everyone', effects: { energy: -9, cash: -3500, rep: 3 }, result: 'A tarp, a table and a fan. It looks like a taco stand and it works: nobody catches it in your clinic.' },
      { label: 'Close for three days, and send everyone to the hospital', effects: { rep: -4, mods: [{ label: 'Closed for measles', target: 'capacity', factor: 0.85, months: 1 }] }, result: 'It is a safe decision. The parents remember a closed door in the worst week of the year.' },
      { label: 'Carry on as usual, with masks', effects: { rep: -5, risk: 7, energy: -5 }, result: 'One of the babies falls ill nine days later. The virus stays in the air of a room for up to two hours, and that baby was in yours.' }
    ] },

  // Arsenic in the wells of La Laguna, a real and old problem there.
  { id: 'well', title: 'The same hands, three times', once: true, weight: 4, when: s => s.month >= 8 && ['torreon', 'viesca'].includes(s.config.town),
    text: 'Three patients this month have thick, spotted skin on their palms. They are not related. They drink from the same well. You remember a lecture about arsenic in the water of La Laguna.',
    choices: [
      { label: 'Pay a laboratory to test the well', effects: { cash: -2800, energy: -3, xp: 10, later: { in: 2, event: 'well2' } }, result: 'You fill the bottles yourself on Sunday morning. An old man asks if you are looking for oil.' },
      { label: 'Report your suspicion to the health authorities', effects: { energy: -2, later: { in: 6, event: 'well2' } }, result: 'They thank you and give you a number. The number has nine digits, which tells you something about the line.' },
      { label: 'Treat the skin', effects: { }, result: 'The cream softens it a little. All three go home and make coffee with the same water.' }
    ] },
  { id: 'well2', title: 'The result', scheduled: true, from: 'well',
    text: 'The water has four times the arsenic that the national standard allows. Eight hundred people drink it. The head of the water office asks you, very kindly, to let him handle this quietly.',
    choices: [
      { label: 'Tell the people who drink it, today', effects: { rep: 5, energy: -6, complaint: 2, later: { in: 8, event: 'well3' } }, result: 'You say it in the yard of the church, with the paper in your hand. The water office stops greeting you, and an inspector finds time to visit you soon.' },
      { label: 'Give him two weeks, in writing', outcomes: [
        { p: 0.5, effects: { rep: 2, later: { in: 8, event: 'well3' } }, result: 'On the thirteenth day a tank truck with clean water arrives. He is not a bad man. He needed a date.' },
        { p: 0.5, effects: { energy: -5, rep: 3, later: { in: 8, event: 'well3' } }, result: 'On the fifteenth day you go to the newspaper with his signature and yours. The tank truck arrives on the sixteenth.' }] },
      { label: 'Keep quiet', effects: { rep: -2, energy: -8, conduct: 5 }, result: 'He sends a basket of fruit. You give it away, and it does not help. The three patients become seven.' }
    ] },
  { id: 'well3', title: 'Clean water', scheduled: true, from: 'well2',
    text: 'The well has a new filter, and somebody has painted it blue. The neighbors want to put up a plaque. The water office wants to be on it too.',
    choices: [
      { label: 'Put the neighbors\' names on it', effects: { rep: 4, energy: 6, panel: 0.05 }, result: 'Eight hundred names do not fit, so they write "for everyone who drinks". You see your three patients there, drinking.' },
      { label: 'Share it with the water office', effects: { rep: 2, energy: 3, complaint: 14 }, result: 'He shakes your hand in the photo, and holds it a little long. You will need him again, and now he will answer.' }
    ] },

  // Money for tests.
  { id: 'scans', title: 'Ten percent of every test', once: true, weight: 3, when: s => s.month >= 5 && s.tier < 4,
    text: 'A laboratory offers you ten percent for each test you send to them. "Everyone does it," the man says. He knows your name, your fee and where you have lunch.',
    choices: [
      { label: 'Accept it', effects: { cash: 14000, conduct: 9, mods: [{ label: 'Commission from the laboratory', target: 'fee', factor: 1.05, months: 9 }], later: { in: 9, event: 'scans2' } }, result: 'The first envelope is thicker than you expected. You notice that you order one test more than before. Then two.' },
      { label: 'Refuse, and ask for a discount for your patients instead', effects: { rep: 2, energy: 1, later: { in: 10, event: 'scans3' } }, result: 'He has to call someone. He comes back with twelve percent off for your patients, and looks at you as if you were ill.' },
      { label: 'Refuse', effects: { later: { in: 10, event: 'scans3' } }, result: 'He leaves a pen behind. It does not write.' }
    ] },
  { id: 'scans2', title: 'A list with your name on it', scheduled: true, from: 'scans',
    text: 'The laboratory has a tax audit, and its accounts are on a journalist\'s desk. There is a column for doctors. You are in the ninth row, with dates.',
    choices: [
      { label: 'Return the money to your patients, and say so', effects: { cash: -24000, rep: -2, conduct: -6, energy: -5 }, result: 'Some people come only to look at you. An old man counts his {240} twice, and makes his next appointment.' },
      { label: 'Say that it was for "medical advice"', effects: { rep: -8, conduct: 9, panel: -0.05 }, result: 'The journalist prints your sentence in full. It is a short sentence, and people repeat it at the market.' }
    ] },
  { id: 'scans3', title: 'Other people\'s names', scheduled: true, from: 'scans',
    text: 'The laboratory that offered you money is in the newspaper. Eleven doctors took it, and one of them works two streets from you. You are not on the list. A journalist asks whether they ever offered it to you.',
    choices: [
      { label: 'Tell the story, without anyone\'s name', effects: { rep: 4, mods: [{ label: 'People trust you', target: 'new', factor: 1.12, months: 4 }] }, result: 'You also say that it was a good offer, and that you thought about it. People like that part best.' },
      { label: 'No comment', effects: { rep: 1, mods: [{ label: 'People compare', target: 'new', factor: 1.06, months: 3 }] }, result: 'Your patients read the list and draw their own conclusions.' }
    ] },

  // Your mother.
  { id: 'mother', title: 'Your sister calls at midnight', once: true, weight: 3, when: s => s.month >= 12,
    text: 'Your mother has broken her hip. The operation went well, and she will need someone beside her for months. Your sister has two jobs and three children. She does not ask you for anything, and that is how you know.',
    choices: [
      { label: 'Bring your mother to live with you', effects: { energy: -10, mods: [{ label: 'Caring for your mother', target: 'capacity', factor: 0.92, months: 5 }], later: { in: 6, event: 'mother2' } }, result: 'She moves into the small room and has opinions about your curtains, your dinner and your receptionist.' },
      { label: 'Pay for a caregiver at her home', effects: { cash: -30000, energy: -3, later: { in: 6, event: 'mother2' } }, result: 'Her name is Chayo, she is very strong, and they argue about soap operas. You call every evening at eight.' },
      { label: 'Send money when you can, and stay at work', effects: { cash: -6000, energy: -2, later: { in: 6, event: 'mother3' } }, result: 'Your sister says "of course, the clinic". She does not say it angrily.' }
    ] },
  { id: 'mother2', title: 'She walks to the corner', scheduled: true, from: 'mother',
    text: 'Your mother walks to the corner and back with a cane she calls a decoration. Tonight she says that she has watched you work, and that your father would have pretended not to cry.',
    choices: [
      { label: 'Take Sunday off and cook with her', effects: { energy: 16, rep: 1 }, result: 'You burn the rice. She eats all of it. For one day nobody asks you for anything.' },
      { label: 'Ask her to talk to the patients who are afraid of walking', effects: { energy: 8, rep: 3, panel: 0.02 }, result: 'She is merciless and they adore her. Four people throw away their excuses, and one throws away a walker too early.' }
    ] },
  { id: 'mother3', title: 'Your sister does not call', scheduled: true, from: 'mother',
    text: 'A cousin tells you that your sister fainted at work. Six months of nights beside your mother. Everyone thought that you knew.',
    choices: [
      { label: 'Go there this week, and take over', effects: { energy: -7, cash: -12000, mods: [{ label: 'You were with your family', target: 'capacity', factor: 0.85, months: 1 }] }, result: 'Your sister sleeps for fourteen hours. Then she tells you everything that she had not said, and then you both wash the dishes.' },
      { label: 'Pay for a caregiver, starting tomorrow', effects: { cash: -34000, energy: -5 }, result: 'It helps, and it is late. Your mother asks who this strong woman is, and why you did not come yourself.' }
    ] },

  // An old friend with an idea.
  { id: 'friend', title: 'An old classmate with a plan', once: true, weight: 2, when: s => s.month >= 9 && s.cash > 90000 * s.priceIndex,
    text: 'You shared a cadaver and four years of bad coffee. Now Beto wants to sell a machine that measures blood sugar without a needle, and he needs {40000}. The bank said no. He has already bought the domain name.',
    choices: [
      { label: 'Lend him {40000}, with a signed paper', effects: { cash: -40000, later: { in: 14, event: 'friend2' } }, result: 'He is a little hurt by the paper. He signs it, and hugs you for longer than the paper takes.' },
      { label: 'Give him {8000} and expect nothing', effects: { cash: -8000, energy: 1 }, result: 'He understands exactly what that means, and he thanks you anyway. You still talk every December.' },
      { label: 'Tell him that the machine does not work', effects: { energy: -3 }, result: 'You explain it with a drawing. He says that you were always the serious one. He finds the money somewhere else.' }
    ] },
  { id: 'friend2', title: 'News from Beto', scheduled: true, from: 'friend',
    text: 'Beto is on the phone. You can hear from his breathing that it is about the money.',
    choices: [
      { label: 'Listen to him', outcomes: [
        { p: 0.35, effects: { cash: 74000, energy: 4 }, result: 'The needle machine never worked. The app that he wrote for it, which reminds people of their medicine, does. He pays you nearly double and calls it "interest on the coffee".' },
        { p: 0.35, effects: { cash: 22000 }, result: 'The company is closed. He pays back a little over half, and the rest in installments that both of you slowly forget.' },
        { p: 0.3, effects: { energy: -6 }, result: 'Everything is gone. He offers you the machines: eleven boxes, in a garage in Monclova. You do not pick them up.' }] },
      { label: 'Tell him to keep it, and to come for dinner', effects: { energy: 7, rep: 1 }, result: 'He cannot speak for a moment. He comes on Saturday and brings a terrible bottle of wine.' }
    ] }
);
