// Monthly situations. {1234} in text becomes a peso amount scaled for inflation and difficulty.
// effects: cash, claim (insurance pays part), claimCase (share of the claim in a queja), risk (legal risk), rep, energy, panel (share gained or lost),
//   mods [{ label, target: 'new'|'all'|'capacity'|'fee'|'supplies', factor, months }], later { in, event } or { in, cash, label }, flag,
//   staff and other { pay, morale, burnout, skill, leave }, addStock, loseStock, addEquipment
// once: one time in a game. from: the earlier part of its story. candidate: someone who wants to work with you.
// An event with `staff` is about one employee who passes that test: {name}. With `other`, a second one: {other}.
// A choice has `effects`, or `outcomes` with a probability p for each.
CT.data.events = [
  { id: 'minisplit', title: 'The minisplit dies', when: s => s.month % 12 >= 4 && s.month % 12 <= 8, weight: 3,
    text: 'It is 41 °C outside and the [[minisplit]] in your consulting room has stopped. The technician says the compressor is failing.',
    choices: [
      { label: 'Replace it for {11500}', effects: { cash: -11500, rep: 1 }, result: 'Expensive, but the room is cool by the afternoon and nobody thinks about it again.' },
      { label: 'Patch it for {3200}', outcomes: [
        { p: 0.5, effects: { cash: -3200 }, result: 'The repair holds. You saved a good deal of money.' },
        { p: 0.5, effects: { cash: -3200, rep: -1, later: { in: 2, event: 'minisplit2' } }, result: 'It runs, noisily. The technician does not promise how long.' }] },
      { label: 'Use fans until autumn', effects: { rep: -3, energy: -8, mods: [{ label: 'Hot waiting room', target: 'all', factor: 0.9, months: 2 }] }, result: 'You save the money. Older patients start asking for early appointments, or go elsewhere.' }
    ] },
  { id: 'minisplit2', title: 'The patched minisplit gives out', scheduled: true,
    text: 'The cheap repair lasted eight weeks. Now the compressor is finished.',
    choices: [
      { label: 'Replace it for {12500}', effects: { cash: -12500 }, result: 'In the end you paid twice. A cheap repair is a bet, and this one lost.' },
      { label: 'Go without', effects: { rep: -3, energy: -6, mods: [{ label: 'Hot waiting room', target: 'all', factor: 0.92, months: 2 }] }, result: 'You keep the cash and lose some comfort, yours included.' }
    ] },
  { id: 'cannotpay', title: 'Doña Lupita cannot pay', weight: 3,
    text: 'Doña Lupita, 71, has diabetes and has missed two checkups. She admits she cannot afford them. Her whole street comes to you.',
    choices: [
      { label: 'See her free this year', effects: { rep: 3, cash: -900, panel: 0.02 }, result: 'She cries, then sends her daughter with tamales. The street hears about it, and so do two others who cannot pay.' },
      { label: 'Agree small weekly payments', effects: { rep: 1, energy: -2 }, result: 'She pays about half of it, slowly. She keeps her dignity, and you keep track of one more account.' },
      { label: 'Refer her to the public health center', effects: { rep: -2 }, result: 'It is a reasonable referral, though the bus takes an hour. You do not hear whether she went.' }
    ] },
  { id: 'pharmacy', title: 'A discount pharmacy opens nearby', weight: 3, when: s => s.month >= 2,
    text: 'It has a [[consultorio]] beside the counter with very cheap consults. By Friday there is a queue at its door.',
    choices: [
      { label: 'Spend {4500} telling people what you offer', effects: { cash: -4500, mods: [{ label: 'New pharmacy competitor', target: 'new', factor: 0.92, months: 3 }] }, result: 'You talk about follow-up and unhurried visits. You lose some of the quick colds and keep the patients who need continuity.' },
      { label: 'Match them with a half-price month', effects: { mods: [{ label: 'New pharmacy competitor', target: 'new', factor: 1.05, months: 1 }, { label: 'Half-price promotion', target: 'fee', factor: 0.6, months: 1 }] }, result: 'The waiting room fills. Your fee income this month will not. They can keep their price low longer than you can.' },
      { label: 'Carry on as before', effects: { mods: [{ label: 'New pharmacy competitor', target: 'new', factor: 0.8, months: 3 }] }, result: 'Fewer new faces for a while. The novelty should wear off.' }
    ] },
  { id: 'falsenote', title: 'A favor for an important patient', weight: 2, when: s => s.month >= 2 && !s.flags.falseNote,
    text: 'The owner of a packing plant wants a [[justificante]] for a nephew who was not ill. He mentions, casually, that he recommends doctors to 60 employees.',
    choices: [
      { label: 'Refuse politely', effects: { rep: 1, mods: [{ label: 'Lost referrals from the plant', target: 'new', factor: 0.93, months: 2 }] }, result: 'He smiles and leaves. Fewer of his people come. Your secret is that there is no secret.' },
      { label: 'Offer to examine the nephew first', effects: { energy: -2 }, result: 'The nephew never shows up. The owner understands the message, and nobody loses face.' },
      { label: 'Write the note', effects: { flag: 'falseNote', conduct: 15, mods: [{ label: 'Referrals from the plant', target: 'new', factor: 1.15, months: 3 }], later: { in: 4, event: 'falsenote2' } }, result: 'Sixty employees are a lot of patients. The note has your name and signature on it.' }
    ] },
  { id: 'falsenote2', title: 'The note comes back', scheduled: true,
    text: 'The plant is in a labour dispute, and a lawyer has your false [[justificante]]. She asks you to confirm that you examined the nephew that day.',
    choices: [
      { label: 'Admit it and pay for a lawyer', effects: { cash: -14000, rep: -5, energy: -5, conduct: 5 }, result: 'It costs you money and pride. The matter is closed, and you have a rule you will not break again.' },
      { label: 'Insist the note is true', outcomes: [
        { p: 0.4, effects: { energy: -10 }, result: 'They let it go. You sleep badly for a month.' },
        { p: 0.6, effects: { cash: -32000, rep: -12, energy: -10, conduct: 35 }, result: 'The nephew was on camera at a football match. You settle, and the story spreads.' }] }
    ] },
  { id: 'feria', title: 'Invitation to a feria de salud', weight: 3,
    text: 'The municipality wants a doctor at its [[feria de salud]] on Saturday and Sunday. It is unpaid, and hundreds of people will come.',
    choices: [
      { label: 'Go both days', effects: { rep: 3, energy: -9, panel: 0.05, mods: [{ label: 'People met at the health fair', target: 'new', factor: 1.12, months: 2 }] }, result: 'You take 190 blood pressures and lose your voice. People now greet you in the street.' },
      { label: 'Send {1800} in printed materials', effects: { cash: -1800, rep: 1 }, result: 'Your name is on the leaflets. A few people keep them.' },
      { label: 'Decline and rest', effects: { energy: 5 }, result: 'You sleep until ten. Another doctor\'s banner is in the photographs.' }
    ] },
  { id: 'rep', title: 'A sales rep with an envelope', weight: 2, when: s => s.month >= 1,
    text: 'A drug company rep offers {6500} a month in "consulting fees". In return, you would favor one brand that costs patients three times more than the generic.',
    choices: [
      { label: 'Take the money', effects: { cash: 6500, conduct: 10, rep: -2, panel: -0.03, mods: [{ label: 'Patients facing costlier prescriptions', target: 'all', factor: 0.95, months: 4 }] }, result: 'Easy money. Patients notice what the prescriptions cost, and some do not fill them.' },
      { label: 'Decline', effects: { rep: 1 }, result: 'The rep shrugs and leaves pens. You prescribe what you would have prescribed.' },
      { label: 'Accept only free samples for poor patients', effects: { rep: 1, energy: -1 }, result: 'It helps some people. You notice that you now remember that brand first, which is what samples are for.' }
    ] },
  { id: 'surge', title: 'Half the town has a cough', weight: 4, when: s => [10, 11, 0, 1].includes(s.month % 12),
    text: 'A bad respiratory virus is going around. People are waiting on the pavement.',
    choices: [
      { label: 'Stay late every night', effects: { energy: -14, rep: 2, mods: [{ label: 'Respiratory surge', target: 'all', factor: 1.25, months: 1 }, { label: 'Late nights', target: 'capacity', factor: 1.25, months: 1 }] }, result: 'You will see everyone. You will also feel it by the end of the month.' },
      { label: 'Take the sickest first and book the rest', effects: { rep: 1, energy: -4, mods: [{ label: 'Respiratory surge', target: 'all', factor: 1.12, months: 1 }] }, result: 'Some people grumble about being triaged. The ones who needed you first got you first.' },
      { label: 'Keep normal hours', effects: { rep: -1, mods: [{ label: 'Respiratory surge', target: 'all', factor: 1.05, months: 1 }] }, result: 'You protect your energy. Some people find another door open.' }
    ] },
  { id: 'uncle', title: 'Your uncle needs his money', weight: 3, when: s => s.month >= 3 && s.loans.some(l => l.lender === 'family' && l.balance > 5000),
    text: 'His truck broke down, and the truck is his job. He lent you money without asking for a signature. He asks if you could return {9000} early.',
    choices: [
      { label: 'Pay him {9000} now', effects: { repayFamily: 9000, energy: 3 }, result: 'Your debt to him shrinks by the same amount. He tells the whole family you can be trusted.' },
      { label: 'Explain and offer half', effects: { repayFamily: 4500 }, result: 'He nods for a little too long. He will manage.' },
      { label: 'Say you cannot', effects: { energy: -9 }, result: 'Sunday lunch is quiet. You keep the cash and carry the weight.' }
    ] },
  { id: 'company', title: 'Forty checkups, paid later', weight: 3, when: s => s.month >= 2,
    text: 'A company wants 40 employee checkups this month for {9200} in total. They pay 60 days after your [[CFDI]].',
    choices: [
      { label: 'Accept their terms', effects: { cash: -1100, energy: -4, mods: [{ label: 'Company checkups', target: 'capacity', factor: 0.86, months: 1 }], later: { in: 2, cash: 9200, label: 'Company checkups paid' } }, result: 'You have earned the money, and you do not have it. Your supplies are paid today and their transfer comes in two months.' },
      { label: 'Ask for half in advance', outcomes: [
        { p: 0.6, effects: { cash: 3500, energy: -4, mods: [{ label: 'Company checkups', target: 'capacity', factor: 0.86, months: 1 }], later: { in: 2, cash: 4600, label: 'Company checkups, second half' } }, result: 'They agree without fuss. Payment terms can be negotiated, and usually nobody tells you.' },
        { p: 0.4, effects: {}, result: 'Their purchasing department says no and calls the next doctor on the list.' }] },
      { label: 'Decline', effects: {}, result: 'You keep your hours free for your own patients.' }
    ] },
  { id: 'complaint', title: 'A formal complaint', weight: s => s.energy < 40 ? 7 : 2, when: s => s.month >= 3,
    text: 'A family says that early signs of appendicitis were missed in a short routine visit. The patient recovered after surgery elsewhere. They want {38000} and an explanation.',
    choices: [
      { label: 'Meet them, explain and apologize', outcomes: [
        { p: 0.65, effects: { energy: -5, rep: 1 }, result: 'It is the hardest hour of the year. They mostly wanted someone to listen. They drop the claim.' },
        { p: 0.35, effects: { claim: 38000, energy: -6 }, result: 'They thank you for your honesty and still claim.' }] },
      { label: 'Settle straight away', effects: { claim: 38000 }, result: 'It is over quickly.' },
      { label: 'Fight it with a lawyer', outcomes: [
        { p: 0.5, effects: { cash: -12000, energy: -9 }, result: 'You win. The lawyer is the only one who enjoyed it.' },
        { p: 0.5, effects: { cash: -12000, claim: 38000, energy: -11, rep: -5 }, result: 'You lose, and now you pay the lawyer too.' }] }
    ] },
  { id: 'queja', title: 'A complaint from {name}', scheduled: true, patient: true,
    text: '{name} has filed a [[queja]] with the medical arbitration commission ([[CONAMED]]) about your consult, “{about}”. The family asks for {claim}. The commission wants to see your [[expediente clínico]].',
    choices: [
      { label: 'Go to conciliation and offer a fair settlement', effects: { claimCase: 0.6, energy: -4, risk: -8 }, result: 'Two mornings around a table. You settle for less than they asked, and it does not go to court.' },
      { label: 'Apologize, explain and offer to pay for the follow-up care', outcomes: [
        { p: s => 0.3 + s.skills.people * 0.03, effects: { cash: -6000, energy: -5, risk: -6, rep: 1 }, result: 'It is a hard conversation, and an honest one. They accept, and withdraw the complaint.' },
        { p: null, effects: { claimCase: 0.8, energy: -6, risk: -3 }, result: 'They thank you for saying it aloud. They still need the money.' }] },
      { label: 'Defend the care you gave, with a lawyer and your record', outcomes: [
        { p: s => s.event.claim && s.event.claim.record ? (s.event.claim.harm > 2 ? 0.4 : 0.6) : 0.15, effects: { cash: -12000, energy: -8 }, result: 'The record shows what you asked, what you found and what you advised. The complaint is dismissed.' },
        { p: null, effects: { cash: -12000, claimCase: 1, energy: -10, rep: -4, risk: 6 }, result: 'The experts read your notes and side with the family. What is not written down did not happen.' }] }
    ] },
  { id: 'landlord', title: 'The landlord knocks', weight: 2, when: s => s.month >= 5,
    text: 'He has "received another offer". He wants a one-off {8500} to respect your current rent until the end of the lease.',
    choices: [
      { label: 'Pay it', effects: { cash: -8500 }, result: 'You keep the premises and the feeling that he will be back.' },
      { label: 'Show him the lease and negotiate', outcomes: [
        { p: 0.65, effects: { energy: -2 }, result: 'There was no other offer. He asks about his knee on the way out.' },
        { p: 0.35, effects: { cash: -11000, energy: -4 }, result: 'He gets a lawyer, and you end up paying more than he first asked.' }] },
      { label: 'Offer to repaint the front for {4000}', effects: { cash: -4000, rep: 1 }, result: 'His building looks better, and so does your clinic. Both of you can tell the story as a win.' }
    ] },
  { id: 'radio', title: 'An hour on local radio', weight: 2,
    text: 'The station offers you a weekly health hour for a month. They would like {2800}, or they will let you do it free if you also take calls on air.',
    choices: [
      { label: 'Pay and prepare a script', effects: { cash: -2800, energy: -2, mods: [{ label: 'Radio program', target: 'new', factor: 1.14, months: 2 }] }, result: 'Clear and professional. New patients say they recognize your voice.' },
      { label: 'Do it free and take calls', outcomes: [
        { p: 0.7, effects: { energy: -5, rep: 2, mods: [{ label: 'Radio program', target: 'new', factor: 1.16, months: 2 }] }, result: 'You are warm, funny and quick. The phones light up.' },
        { p: 0.3, effects: { energy: -6, rep: -2 }, result: 'A caller asks about a miracle cure, and your annoyance is clearly audible.' }] },
      { label: 'Decline', effects: {}, result: 'You keep the hour for patients who are in the room.' }
    ] },
  { id: 'sat', title: 'A letter from the SAT', weight: 2, when: s => s.month >= 4,
    text: 'The [[SAT]] says some of your [[CFDI]] do not match your declaration. You have ten working days.',
    choices: [
      { label: 'Pay your accountant {3600} to fix it', effects: { cash: -3600 }, result: 'It was a duplicated invoice. It is solved in an afternoon.' },
      { label: 'Fix it yourself', outcomes: [
        { p: s => 0.25 + s.skills.business * 0.07, effects: { energy: -5 }, result: 'Two evenings and a lot of coffee. You now understand your own invoices.' },
        { p: null, effects: { cash: -8200, energy: -7 }, result: 'You correct the wrong month. The accountant fixes both, plus the fine.' }] },
      { label: 'Leave it for later', effects: { cash: -9800 }, result: 'Later arrives with a fine and surcharges.' }
    ] },
  { id: 'burnout', title: 'You read the same line four times', weight: 12, when: s => s.energy < 35,
    text: 'You are standing in front of a patient and cannot remember why they came. You are exhausted.',
    choices: [
      { label: 'Close for a week', effects: { energy: 24, mods: [{ label: 'Clinic closed for a week', target: 'capacity', factor: 0.75, months: 1 }, { label: 'Clinic closed for a week', target: 'all', factor: 0.8, months: 1 }] }, result: 'The world does not end. You remember what being rested feels like.' },
      { label: 'Take the afternoons off for a month', effects: { energy: 13, mods: [{ label: 'No afternoons', target: 'capacity', factor: 0.7, months: 1 }, { label: 'No afternoons', target: 'all', factor: 0.9, months: 1 }] }, result: 'You lose some patients and some of the headache.' },
      { label: 'Push through', effects: { energy: -5, rep: -2 }, result: 'You finish the day. You double-check a dose and find it was wrong.' }
    ] },
  { id: 'colleague', title: 'An offer to share your clinic', weight: 2, when: s => s.month >= 6,
    text: 'A nutritionist wants to use your room two afternoons a week and pay you {2600} a month for three months.',
    choices: [
      { label: 'Accept', effects: { cash: 2600, mods: [{ label: 'Room shared two afternoons', target: 'capacity', factor: 0.88, months: 3 }], later: { in: 1, cash: 2600, label: 'Nutritionist\'s rent' }, later2: { in: 2, cash: 2600, label: 'Nutritionist\'s rent' } }, result: 'Steady money for hours you were not filling. If you were filling them, it is a different story.' },
      { label: 'Refer patients to each other instead', effects: { rep: 1, mods: [{ label: 'Referrals from the nutritionist', target: 'new', factor: 1.06, months: 3 }] }, result: 'No rent, but her patients start to appear in your waiting room.' },
      { label: 'Decline', effects: {}, result: 'Your room stays yours.' }
    ] },

  // --- Staff, equipment and supplies (Phase 2) ---
  { id: 'raise', title: 'Someone asks for a raise', weight: 4, staff: (p, s) => s.month - p.hired >= 4,
    text: '{name} closes the door and sits down. Prices have gone up, and {name} would like 10% more.',
    choices: [
      { label: 'Agree to 10%', effects: { staff: { pay: 0.1, morale: 16 } }, result: '{name} thanks you and goes back to work. Next month\'s payroll will be higher, and so will every month after it.' },
      { label: 'Offer 5% and training', effects: { cash: -1900, staff: { pay: 0.05, morale: 9, skill: 1 } }, result: 'It is not what {name} asked for. It is a plan, though, and {name} accepts it.' },
      { label: 'Say no for now, and explain the numbers', effects: { energy: -2, staff: { morale: -9 } }, result: '{name} listens. You showed the accounts, which few bosses do. The answer was still no.' }
    ] },
  { id: 'poach', title: 'IMSS is hiring', weight: 3, staff: p => p.role === 'nurse' || p.role === 'doctor',
    text: '{name} has been offered a permanent post at the [[IMSS]] clinic: better benefits, a pension, fixed hours. {name} wanted to tell you first.',
    choices: [
      { label: 'Match it with a 12% raise', outcomes: [
        { p: 0.8, effects: { staff: { pay: 0.12, morale: 12 } }, result: '{name} stays. You both know what it cost.' },
        { p: 0.2, effects: { staff: { leave: true } }, result: '{name} is grateful, and takes the pension.' }] },
      { label: 'Ask what would make staying worth it', outcomes: [
        { p: (s, p) => 0.1 + p.morale / 125, effects: { energy: -2, staff: { morale: 8 } }, result: '{name} wants Fridays to end at five and to be listened to. You can do both. {name} stays.' },
        { p: null, effects: { energy: -2, staff: { leave: true } }, result: 'It was a good conversation, and it came six months too late. {name} leaves.' }] },
      { label: 'Congratulate them and let them go', effects: { rep: 1, staff: { leave: true } }, result: 'You organize a cake. {name} will send you patients from the other side of the counter.' }
    ] },
  { id: 'childcare', title: 'A sick child at home', weight: 3, staff: p => true,
    text: '{name}\'s daughter has pneumonia and there is nobody else to stay with her. {name} asks for a week off.',
    choices: [
      { label: 'Give a paid week', effects: { energy: -4, staff: { morale: 18 }, mods: [{ label: 'Short-staffed for a week', target: 'capacity', factor: 0.94, months: 1 }] }, result: 'You answer the phone yourself for five days. {name} does not forget it, and neither do the others.' },
      { label: 'Give an unpaid week', effects: { energy: -3, staff: { morale: -3 }, mods: [{ label: 'Short-staffed for a week', target: 'capacity', factor: 0.94, months: 1 }] }, result: 'It is a normal answer. {name} counts the lost pay at the end of the month.' },
      { label: 'Say you cannot spare anyone', effects: { rep: -1, staff: { morale: -24, burnout: 10 } }, result: '{name} comes to work and spends the week looking at the phone.' }
    ] },
  { id: 'friction', title: 'Two people, one waiting room', weight: 4, staff: p => true, when: s => s.staff.length >= 2, other: true,
    text: '{name} says {other} leaves work for everyone else. {other} says {name} gives orders without being anyone\'s boss. Patients have started to notice.',
    choices: [
      { label: 'Sit down with both and divide the tasks in writing', effects: { energy: -5, staff: { morale: 7 }, other: { morale: 7 } }, result: 'Neither gets everything. For the first time, it is clear who does what.' },
      { label: 'Side with {name}', effects: { staff: { morale: 10 }, other: { morale: -20 } }, result: '{name} may well have been right. {other} stops offering opinions.' },
      { label: 'Tell them to sort it out', outcomes: [
        { p: 0.35, effects: { staff: { morale: 3 }, other: { morale: 3 } }, result: 'They do, over coffee. You were lucky.' },
        { p: 0.65, effects: { rep: -2, staff: { morale: -12 }, other: { morale: -12 } }, result: 'They sort it out by not speaking. The appointment book suffers.' }] }
    ] },
  { id: 'confession', title: '{name} made a mistake', weight: 3, staff: p => p.role === 'nurse' || p.role === 'doctor',
    text: '{name} tells you a patient got another patient\'s injection yesterday. The patient feels fine and does not know. Nobody else saw it.',
    choices: [
      { label: 'Call the patient and tell the truth', outcomes: [
        { p: 0.75, effects: { rep: 1, energy: -4, staff: { morale: 4 } }, result: 'The patient is angry, then relieved that you called. You check them for free. {name} was in the room when you made the call.' },
        { p: 0.25, effects: { claim: 9000, energy: -5, staff: { morale: 2 } }, result: 'The patient thanks you for calling and asks for compensation.' }] },
      { label: 'Write it down, retrain, and keep it internal', effects: { cash: -1500, staff: { skill: 1, morale: 3 } }, result: 'It will not happen that way again. The patient still does not know, and you do.' },
      { label: 'Agree to say nothing', outcomes: [
        { p: 0.6, effects: { energy: -4, staff: { morale: 2 } }, result: 'Nothing happens. Your team has learned what the rule is.' },
        { p: 0.4, effects: { claim: 24000, rep: -8, energy: -5, conduct: 15 }, result: 'The other patient asked where their injection was. By Friday, everyone knew.' }] }
    ] },
  { id: 'power', title: 'The power is out', weight: 5, when: s => CT.rules.stock.onHand(s, 'vaccines') > 0,
    text: 'The whole block has been dark for two hours, and the company says "by tonight". Your vaccine refrigerator is getting warmer.',
    choices: [
      { label: 'Rent a generator for {2600}', effects: { cash: -2600 }, result: 'It is loud, ugly and worth it. The temperature never leaves the safe range.' },
      { label: 'Drive the vaccines to the hospital', effects: { energy: -5, rep: 1 }, result: 'A colleague makes space on a shelf. You owe a favor, which is how small towns work.' },
      { label: 'Keep the door closed and wait', outcomes: [
        { p: 0.5, effects: {}, result: 'The power returns at six. The thermometer reads seven degrees, inside the limit.' },
        { p: 0.5, effects: { loseStock: 'vaccines' }, result: 'It comes back the next morning. The vaccines have been warm all night and must be thrown away.' }] }
    ] },
  { id: 'bargain', title: 'A very good price', weight: 3, when: s => s.month >= 2,
    text: 'A supplier has 120 injection doses at {1800}, about a third of the usual price. They expire in three months, counting this one.',
    choices: [
      { label: 'Buy them for {1800}', effects: { cash: -1800, addStock: { item: 'injectables', qty: 120, cost: 15, life: 3 } }, result: 'The box fills half a shelf. It was only a bargain if you can use them in time.' },
      { label: 'Buy a third for {700}', effects: { cash: -700, addStock: { item: 'injectables', qty: 40, cost: 17, life: 3 } }, result: 'He sighs and opens the box.' },
      { label: 'Pass', effects: {}, result: 'You buy what you need, when you need it.' }
    ] },
  { id: 'used', title: 'A retiring colleague', weight: 2, when: s => s.month >= 4 && !s.equipment.some(e => e.type === 'ecg'),
    text: 'An old cardiologist is closing after 40 years. The electrocardiograph is yours for {13000}. It works, and it has seen a great deal.',
    choices: [
      { label: 'Buy it for {13000}', effects: { cash: -13000, addEquipment: { type: 'ecg', condition: 52 } }, result: 'The cardiologist shows you a trick with the cable. A used machine costs less now and more later.' },
      { label: 'Ask for a full service first, and pay {17000}', effects: { cash: -17000, addEquipment: { type: 'ecg', condition: 78 } }, result: 'A technician replaces the leads and the battery. You know what you are buying.' },
      { label: 'Decline', effects: {}, result: 'You wish your colleague a good retirement.' }
    ] },
  { id: 'shortage', title: 'Suppliers are running short', weight: 3, when: s => s.month >= 3,
    text: 'A factory strike has cut supplies across the north. Prices will be about 35% higher for the next two months.',
    choices: [
      { label: 'Pay the higher prices', effects: { mods: [{ label: 'Supply shortage', target: 'supplies', factor: 1.35, months: 2 }] }, result: 'You keep the brands you trust. What you already have on the shelf is suddenly worth more.' },
      { label: 'Switch to a cheaper brand', effects: { rep: -2, mods: [{ label: 'Cheaper supplies', target: 'supplies', factor: 1.08, months: 2 }] }, result: 'The gloves tear and the gauze is thin. Patients notice more than you expected.' },
      { label: 'Order together with two other clinics', effects: { energy: -4, mods: [{ label: 'Shared supply order', target: 'supplies', factor: 1.12, months: 2 }] }, result: 'It takes nine phone calls. Together, you are a customer worth keeping.' }
    ] }
];
