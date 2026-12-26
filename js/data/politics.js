// Fictional parties, offices and policies. No party stands for a real one, and each promise can come from any of them.
CT.data.politics = {
  parties: {
    nogal: { name: 'Movimiento Nogal', color: '#17694a' },
    desierto: { name: 'Alianza del Desierto', color: '#b8860b' },
    norte: { name: 'Frente del Norte', color: '#6a4fb3' }
  },
  // first: month of the first election (0 is January 2027). every: months between elections. wait: months until the winner takes office.
  // Dates follow the real calendar: city halls in June 2027, the governor in June 2029, the federal government in June 2030. source: elections
  offices: {
    city: { name: 'city hall', title: 'mayor', first: 5, every: 36, wait: 7 },
    state: { name: 'state government', title: 'governor', first: 29, every: 72, wait: 6 },
    federal: { name: 'federal government', title: 'president', first: 41, every: 72, wait: 4 }
  },
  names: ['Elvira Sotomayor', 'Ramón Urdiales', 'Teresa Cantú Leal', 'Octavio Berrueto', 'Nora Elizalde', 'Gilberto Zertuche', 'Marisol Garibay', 'Abelardo Quiroga', 'Consuelo Arizpe', 'Fermín Dávila Roel', 'Rebeca Santoscoy', 'Leandro Múgica', 'Ofelia Barrientos', 'Darío Echeverría'],
  // f: factors on new (new patients), all (every visit), fee, rent, social (contributions and payroll tax), supplies, power, papers (permit fees), inspect (time between inspections), units (department patients), tax.
  policies: {
    window:    { office: 'city', months: 30, name: 'One-window permits', promise: 'One window for every permit, at half the price', f: { papers: 0.5, inspect: 0.8 }, text: 'Permits cost half as much. The time saved goes into inspections, which come more often.' },
    plaza:     { office: 'city', months: 24, name: 'Downtown renewal', promise: 'Rebuild downtown and bring people back to it', f: { new: 1.08, rent: 1.1 }, text: 'More people walk past your door. Landlords noticed too, and rents rise.' },
    freeze:    { office: 'city', months: 24, name: 'Rent agreement', promise: 'An agreement with landlords to hold commercial rents', f: { rent: 0.9, new: 0.97 }, text: 'Rents fall by a tenth. Fewer new businesses open, and downtown gets quieter.' },
    dispensary:{ office: 'city', months: 24, name: 'Municipal health posts', promise: 'A free health post in every neighborhood', f: { new: 0.9, inspect: 1.15 }, text: 'Some of your patients now get free basic care, which is good news for them. You see fewer new people.' },
    transport: { office: 'city', months: 30, name: 'Buses until ten', promise: 'Buses that run until ten at night', f: { all: 1.05, papers: 1.35 }, text: 'Patients reach you more easily. Business fees pay for part of the buses.' },
    voucher:   { office: 'state', months: 36, name: 'Health vouchers', promise: 'Vouchers so uninsured families can choose their doctor', f: { new: 1.14, fee: 0.95 }, text: 'More families can afford a private doctor. The voucher pays a little less than your fee.' },
    clinics:   { office: 'state', months: 36, name: 'New state health centers', promise: 'Reopen every closed health center', f: { new: 0.9, units: 0.96, supplies: 0.95 }, text: 'Public care improves, and fewer people look for a private doctor. The state buys in bulk, which lowers prices for everyone.' },
    payroll:   { office: 'state', months: 36, name: 'Payroll tax for roads', promise: 'Paved roads to every town, paid with the payroll tax', f: { social: 1.05, all: 1.03 }, text: 'You pay more for each employee. Patients from the ranches arrive in half the time.' },
    relief:    { office: 'state', months: 30, name: 'Tax relief for small employers', promise: 'Lower payroll costs for small employers', f: { social: 0.94, new: 0.97 }, text: 'Each employee costs you less. Public programs have less money, and some families spend less on their health.' },
    training:  { office: 'state', months: 36, name: 'Doctors for the north', promise: 'Scholarships for young doctors who stay in Coahuila', f: { units: 1.05, social: 1.02 }, text: 'Departments find staff more easily and see more patients. Employers pay a small contribution.' },
    contracts: { office: 'federal', months: 36, name: 'Contracts with private clinics', promise: 'Shorter public waiting lists, with private clinics helping', f: { units: 1.12, fee: 0.97 }, text: 'The public system sends patients to private departments, at the prices it sets.' },
    cap:       { office: 'federal', months: 24, name: 'Reference prices', promise: 'Published reference prices for medical care', f: { fee: 0.93, all: 1.05 }, text: 'You charge a little less than your list price. More people decide to come.' },
    digital:   { office: 'federal', months: 24, name: 'Digital records for all', promise: 'One digital health record for every patient', f: { papers: 1.25, inspect: 0.85, units: 1.04 }, text: 'New paperwork and more checks. Departments share results and work faster.' },
    medicines: { office: 'federal', months: 30, name: 'Generic medicines plan', promise: 'Cheaper generic medicines in every pharmacy', f: { supplies: 0.88, units: 0.98 }, text: 'Supplies cost less. Your pharmacy earns a little less too.' },
    insured:   { office: 'federal', months: 36, name: 'More people in social security', promise: 'Social security for informal workers', f: { new: 0.91, all: 1.02 }, text: 'Many families gain public cover, so fewer new ones pay for a private doctor. Healthier regulars keep their checkups.' }
  }
};
