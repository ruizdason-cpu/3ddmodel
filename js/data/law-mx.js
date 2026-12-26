// Permits, inspectors and sanctions for Mexico. Sources are named in sources.js.
// Fees: Saltillo's 2026 fees (source: saltillo) stand in for every town. 'estimate' marks game assumptions.
// Each item: agency that checks it, grave (can lead to suspension), cost, months it takes, renew (months it lasts),
//   renewCost, needs (papers that come first), place (tied to the premises), energy (your own time), missing (what the inspector writes).
// kind: held (you start with it), paper (you file it), setup (you buy or prepare it), practice (a monthly choice).
CT.data.countries.MX.law = {
  uma: 117.31,                       // daily value for 2026. source: uma
  fine: { health: 90, city: 40, data: 100 },   // in UMA, for a first grave finding. Real maximums are far higher. source: lgs, lfpdppp
  agencies: {
    health: { name: 'State health inspectors', term: 'Regulación Sanitaria', first: [3, 7], every: [10, 18],
      arrives: 'Two inspectors from Regulación Sanitaria show their credentials and a written order. They want to see your papers, your waste and a few clinical records.' },
    city: { name: 'City inspectors', term: 'Protección Civil y Desarrollo Urbano', first: [6, 11], every: [12, 20],
      arrives: 'A city inspector is checking every business on your street. She asks for your land-use certificate, your operating license and your civil protection approval.' },
    data: { name: 'The data protection authority', term: 'Secretaría Anticorrupción y Buen Gobierno', first: [14, 26], every: [24, 40],
      arrives: 'A former patient has asked how you store personal data. The authority wants to see the privacy notice you give to patients.' }
  },
  license: { name: 'cédula profesional', lost: 'A judge suspended you from practice, and your [[cédula profesional]] no longer lets you work.' },
  seal: 'CLAUSURADO',
  items: [
    { id: 'cedula', name: 'Medical degree and license', term: 'título y cédula profesional', kind: 'held', agency: 'health', grave: true,
      text: 'You have your degree and your federal license number. Without them, practicing medicine is a crime.', source: 'cpf' },
    { id: 'rfc', name: 'Tax registration', term: 'RFC', kind: 'held', agency: 'city',
      text: 'You are registered with the [[SAT]] under [[RESICO]]. Your accountant files the declarations.', source: 'lisr' },
    { id: 'aviso', name: 'Notice of operation and responsible physician', term: 'aviso de funcionamiento', kind: 'paper', agency: 'health', grave: true, place: true, cost: 0, months: 0,
      text: 'Free and filed online with the COFEPRIS. It says where you work, what you do, and that you are the [[responsable sanitario]]. The law asks for it 30 days before you open.',
      missing: 'No [[aviso de funcionamiento]] on file.', source: 'aviso' },
    { id: 'uso', name: 'Land-use certificate', term: 'constancia de uso de suelo', kind: 'paper', agency: 'city', grave: true, place: true, cost: 1340, months: 1, energy: 1,
      text: 'The city confirms that a clinic is allowed at your address. A new address needs a new one.', missing: 'No land-use certificate for this address.', source: 'saltillo' },
    { id: 'pc', name: 'Civil protection approval', term: 'dictamen de Protección Civil', kind: 'paper', agency: 'city', grave: true, place: true, cost: 2350, months: 1, renew: 12, renewCost: 950, energy: 1,
      text: 'Fire extinguisher, exit signs, a clear way out and an inspection. The city fees are about $450, and the rest is equipment. Renew it every year.', missing: 'No valid civil protection approval.', source: 'saltillo' },
    { id: 'licencia', name: 'Operating license', term: 'licencia de funcionamiento', kind: 'paper', agency: 'city', place: true, cost: 950, months: 1, renew: 12, renewCost: 90, needs: ['uso', 'pc'], energy: 1,
      text: 'The city license for a business. It needs the land-use certificate and civil protection first. Renew it every year for a tenth of the price.', missing: 'No valid operating license.', source: 'saltillo' },
    { id: 'sanitaria', name: 'Sanitary license for surgery', term: 'licencia sanitaria', kind: 'paper', agency: 'health', grave: true, place: true, cost: 29900, months: 2, energy: 2, needs: ['aviso'], when: s => s.tier >= 3,
      optional: s => !s.units.some(u => CT.data.units[u.id].licence),
      text: 'Any place with surgery, births or dialysis needs this license from the COFEPRIS, with plans, equipment and a visit. Other departments do not.', missing: 'Surgery, births or dialysis without a [[licencia sanitaria]].', source: 'sanitaria' },
    { id: 'hospital', name: 'Hospital building standard', term: 'NOM-016-SSA3-2012', kind: 'setup', agency: 'health', grave: true, place: true, cost: 85000, months: 0, when: s => s.tier >= 4,
      text: 'Hospitals follow their own norm: emergency power, oxygen, stretcher routes, separate clean and dirty areas, and equipment for each service.', missing: 'The hospital does not meet the building standard.', source: 'nom016' },
    { id: 'rpbi', name: 'Biohazard waste registration', term: 'registro de RPBI', kind: 'paper', agency: 'health', cost: 0, months: 1, energy: 1,
      text: 'Every clinic that makes biohazard waste registers as a generator. A small clinic is a microgenerator.', missing: 'Not registered as a generator of biohazard waste.', source: 'lgpgir' },
    { id: 'area', name: 'Exam area, sink and first-aid kit', term: 'NOM-005-SSA3-2018', kind: 'setup', agency: 'health', place: true, cost: 2400, months: 0,
      text: 'The norm asks for separate areas for the interview and the exam, a sink close by, and an emergency kit.', missing: 'The exam area has no privacy screen, sink supplies or emergency kit.', source: 'nom005' },
    { id: 'letrero', name: 'Your degree and license on the wall', term: 'art. 83, Ley General de Salud', kind: 'setup', agency: 'health', cost: 650, months: 0,
      text: 'A sign where patients can see it, with your university and license number. The same goes on your prescriptions.', missing: 'Your university and license number are not on display.', source: 'lgs' },
    { id: 'privacidad', name: 'Privacy notice', term: 'aviso de privacidad', kind: 'setup', agency: 'data', grave: true, cost: 1200, months: 0,
      text: 'Health data is sensitive by law. Every patient must be able to read how you use and protect it.', missing: 'Patients never received a privacy notice.', source: 'lfpdppp' }
  ],
  // Monthly choices. `waste` is also a bill; `records` costs time.
  waste: { id: 'waste', agency: 'health', grave: true, name: 'Biohazard waste', term: 'NOM-087', options: {
      none: { name: 'No contract', cost: 0, blurb: 'Needles and gauze pile up in a corner. A clinic your size may store them for 30 days at most.' },
      pickup: { name: 'Monthly pickup', cost: 480, blurb: 'Red bags, a rigid needle container and an authorized collector every month.' } },   // price: estimate
    missing: 'Biohazard waste is stored too long, with no authorized collector.', source: 'nom087' },
  records: { id: 'records', agency: 'health', name: 'Clinical records', term: 'NOM-004', options: {
      quick: { name: 'Short notes', time: 0, blurb: 'Fast, and thin. They miss what the norm asks for, and they protect you less if a patient complains.' },
      complete: { name: 'Complete records', time: 0.05, blurb: 'History, exam, diagnosis, treatment and consent for every patient. It takes about 5% of your time, or 2% with a computer.' } },
    missing: 'The clinical records are incomplete.', source: 'nom004' }
};
