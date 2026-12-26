// Growing: facility tiers, departments, levels, how you spend your week, and teaching. All values are game estimates.
// size: how fees, insurance and surprises grow. rent and bills multiply the rent and utilities of an ordinary local.
// rooms and people are added to what the premises hold. slots: departments you can open. flow: reach for new patients.
// need: what you must show before you can start building. people (min): the smallest town that can support it.
CT.data.tiers = [
  { id: 1, name: 'Rural clinic', city: 'City clinic', rooms: 0, people: 0, slots: 0, students: 1, flow: 1, rent: 1, bills: 1, size: 1, papers: 1, bank: 1,
    blurb: 'One doctor, one door and a town that is getting to know you.' },
  { id: 2, name: 'Community clinic', rooms: 1, people: 4, slots: 2, students: 2, flow: 1.25, rent: 1.8, bills: 1.8, size: 1.2, papers: 1.5, bank: 2, cost: 260000, months: 2, xp: 60,
    need: { months: 10, level: 5, reputation: 55, panel: 320, staff: 1, profit: 0 }, minPeople: 0,
    blurb: 'More consulting rooms, and space for two departments such as a pharmacy or a laboratory.' },
  { id: 3, name: 'Specialty center', rooms: 2, people: 6, slots: 4, students: 3, flow: 1.45, rent: 4, bills: 3.5, size: 1.6, papers: 2.5, bank: 5, cost: 1400000, months: 4, xp: 120,
    need: { months: 12, level: 9, reputation: 65, panel: 450, staff: 4, units: 2, quality: 50, profit: 30000 }, minPeople: 30000,
    blurb: 'Specialists, imaging and day surgery. It needs a town of 30,000 people or more.' },
  { id: 4, name: 'Small hospital', rooms: 3, people: 8, slots: 7, students: 5, flow: 1.7, rent: 8, bills: 7, size: 2.2, papers: 4, bank: 12, cost: 8500000, months: 6, xp: 200,
    need: { months: 15, level: 13, reputation: 70, panel: 650, staff: 7, units: 4, quality: 58, profit: 110000 }, minPeople: 150000,
    blurb: 'Beds, an emergency room and operating theaters, open day and night. It needs a city of 150,000 or more.' },
  { id: 5, name: 'Big city hospital', rooms: 4, people: 10, slots: 10, students: 8, flow: 2, rent: 14, bills: 12, size: 3, papers: 6, bank: 25, cost: 22000000, months: 9, xp: 400,
    need: { months: 18, level: 17, reputation: 75, panel: 850, staff: 10, units: 7, quality: 65, profit: 380000 }, minPeople: 600000,
    blurb: 'Intensive care, oncology and a residency program, in Torreón or Saltillo. This is where you have been going since the first day.' }
];
// Bank financing for a new building.
CT.data.expansion = { share: 0.6, months: 96, rateCut: 0.02, first: 0.4 };

// Departments. base: patients a month in a city of 160,000 with a good name. price and each: income and direct cost per patient.
// fixed: team, equipment lease and running costs each month. open: what it costs to start. risk: how dangerous its mistakes are.
// needs: another department first. licence: only with a sanitary license. good: extra pull or reputation.
CT.data.units = {
  pharmacy:   { tier: 2, name: 'Pharmacy', term: 'farmacia', base: 420, price: 165, each: 100, fixed: 21000, open: 80000, risk: 0.2, team: 3, blurb: 'Patients leave with their medicines. Small margins on many sales.' },
  lab:        { tier: 2, name: 'Clinical laboratory', term: 'laboratorio clínico', base: 210, price: 270, each: 90, fixed: 27000, open: 150000, risk: 0.5, team: 4, blurb: 'Blood and urine tests for your patients and for other doctors in town.' },
  dental:     { tier: 2, name: 'Dental office', term: 'consultorio dental', base: 115, price: 520, each: 160, fixed: 26000, open: 130000, risk: 0.4, team: 3, blurb: 'Few private services are in such steady demand.' },
  rehab:      { tier: 2, name: 'Physiotherapy', term: 'rehabilitación', base: 160, price: 290, each: 40, fixed: 23000, open: 95000, risk: 0.2, team: 3, newcomers: 0.02, blurb: 'Injured workers, older people with sore knees, and a town that tells its friends.' },
  pediatrics: { tier: 3, name: 'Pediatrics', term: 'pediatría', base: 210, price: 520, each: 90, fixed: 58000, open: 260000, risk: 0.9, team: 5, newcomers: 0.05, blurb: 'Bring the child, and in time you care for the whole family.' },
  women:      { tier: 3, name: 'Women\'s health', term: 'ginecología', base: 185, price: 640, each: 110, fixed: 62000, open: 320000, risk: 1, team: 5, newcomers: 0.03, blurb: 'Prenatal care, screening and follow-up.' },
  internal:   { tier: 3, name: 'Internal medicine and cardiology', term: 'medicina interna', base: 190, price: 680, each: 120, fixed: 67000, open: 380000, risk: 1, team: 5, quality: 2, blurb: 'Diabetes, high blood pressure and hearts, in a state that has plenty of all three.' },
  imaging:    { tier: 3, name: 'X-ray and ultrasound', term: 'imagenología', base: 260, price: 640, each: 130, fixed: 84000, open: 950000, risk: 0.4, team: 5, blurb: 'Expensive machines that every other department needs.' },
  surgery:    { tier: 3, name: 'Day surgery', term: 'cirugía ambulatoria', base: 42, price: 6200, each: 2400, fixed: 105000, open: 720000, risk: 2, team: 8, licence: true, blurb: 'Hernias, gallbladders and patients home by the evening. The best margins at this size, and the most to go wrong.' },
  emergency:  { tier: 4, name: 'Emergency room', term: 'urgencias', base: 430, price: 1050, each: 420, fixed: 207000, open: 1950000, risk: 2.2, team: 16, newcomers: 0.08, blurb: 'Open all night. It brings the whole city through your door, including the sickest.' },
  ward:       { tier: 4, name: 'Hospital ward', term: 'hospitalización', base: 105, price: 5400, each: 2300, fixed: 252000, open: 2400000, risk: 1.4, team: 22, blurb: 'Twenty beds, three shifts and a kitchen.' },
  delivery:   { tier: 4, name: 'Labor and delivery', term: 'tococirugía', base: 34, price: 13500, each: 5200, fixed: 224000, open: 1950000, risk: 2, team: 12, licence: true, needs: 'women', newcomers: 0.04, blurb: 'Births, day and night. Joy most of the time.' },
  theatres:   { tier: 4, name: 'Operating theaters', term: 'quirófanos', base: 40, price: 17500, each: 7200, fixed: 325000, open: 3450000, risk: 2.5, team: 18, licence: true, needs: 'ward', blurb: 'Major surgery with overnight recovery. It needs the ward.' },
  dialysis:   { tier: 4, name: 'Dialysis', term: 'hemodiálisis', base: 330, price: 1750, each: 1050, fixed: 190000, open: 1800000, risk: 1.3, team: 9, licence: true, blurb: 'Patients who need you three times a week, for years.' },
  intensive:  { tier: 5, name: 'Intensive care', term: 'terapia intensiva', base: 26, price: 42000, each: 19500, fixed: 470000, open: 5880000, risk: 2.6, team: 24, needs: 'ward', quality: 3, blurb: 'Eight beds for the sickest patients in the city.' },
  oncology:   { tier: 5, name: 'Oncology', term: 'oncología', base: 90, price: 14500, each: 7600, fixed: 482000, open: 5320000, risk: 1.6, team: 16, needs: 'internal', quality: 2, blurb: 'Long treatments and long relationships.' },
  scanner:    { tier: 5, name: 'CT and MRI', term: 'tomografía y resonancia', base: 210, price: 4300, each: 1150, fixed: 515000, open: 8400000, risk: 0.5, team: 9, needs: 'imaging', blurb: 'Patients no longer have to travel to Monterrey for a scan.' },
  residency:  { tier: 5, name: 'Residency program', term: 'residencias médicas', base: 0, price: 0, each: 0, fixed: 123000, open: 980000, risk: 0.2, team: 20, quality: 6, newcomers: 0.06, teaching: 0.5, blurb: 'It earns nothing. It trains the next specialists in the north, and every department gets better.' }
};
CT.data.budgets = {
  lean:     { name: 'Lean', cost: 0.86, quality: -12, patients: 0.96, blurb: 'Fewer hands and older equipment.' },
  standard: { name: 'Standard', cost: 1, quality: 0, patients: 1, blurb: 'Enough people for an ordinary day.' },
  generous: { name: 'Generous', cost: 1.14, quality: 11, patients: 1.05, blurb: 'Enough people for a bad day too.' }
};
// How you split your own time, from the community clinic on.
CT.data.week = {
  doctor:   { name: 'Mostly patients', own: 1, quality: 0, morale: 0, energy: 0, blurb: 'You see patients all week, and run the place in the gaps.' },
  both:     { name: 'Half and half', own: 0.5, quality: 6, morale: 2, energy: 2.5, blurb: 'Half as many patients of your own. Your departments and your team get the other half.' },
  director: { name: 'Mostly directing', own: 0.15, quality: 11, morale: 4, energy: 4, blurb: 'A few patients, so you do not forget why you started. The rest of the week goes to people, numbers and corridors.' }
};
// Medical students. time: share of one doctor's month for each student. rep: reputation a month for each.
CT.data.teaching = {
  length: 4, month: 3, reputation: 35, xp: 12,
  styles: {
    watch: { name: 'Shadow', time: 0.02, learn: 9, rep: 0.12, energy: 0, blurb: 'They stand behind you and watch. It takes little time, and they learn a little.' },
    teach: { name: 'Teach', time: 0.07, learn: 21, rep: 0.35, energy: -0.6, blurb: 'You stop, ask questions and let them examine. Each student takes about 7% of a doctor\'s month.' }
  }
};
// Titles for your level.
CT.data.titles = [[1, 'Newly qualified'], [4, 'Town doctor'], [7, 'Clinic owner'], [10, 'Respected physician'], [13, 'Medical director'], [17, 'Hospital director'], [22, 'Reference in the state'], [28, 'Legend of the north']];
