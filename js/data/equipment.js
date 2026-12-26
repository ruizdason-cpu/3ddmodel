// Equipment. Prices, use and wear are game estimates.
// service: share of visits that use it, price at a $350 town, supply used, and whether a nurse matters.
CT.data.equipment = {
  exam: { name: 'Exam room set', price: 45000, wear: 1.6, many: true, blurb: 'Table, scale, blood pressure monitor and otoscope. One for each doctor working at the same time.' },
  computer: { name: 'Computer and clinical records', price: 22000, wear: 2, speed: 0.1, blurb: 'Slightly faster visits, and your accountant charges a fifth less.' },
  nebulizer: { name: 'Nebulizer and oxygen', price: 9500, wear: 2.5, service: { name: 'Nebulizer treatments', share: 0.05, price: 180, winter: 2 }, blurb: 'Used in about 5% of visits, and twice as much from November to February.' },
  lab: { name: 'Rapid test analyzer', price: 14000, wear: 2.5, service: { name: 'Rapid tests', share: 0.16, price: 160, supply: 'tests' }, blurb: 'Glucose, cholesterol, urine and infection tests. Used in about 16% of visits.' },
  fridge: { name: 'Vaccine refrigerator', price: 18000, wear: 1.2, service: { name: 'Vaccines', share: 0.05, price: 480, supply: 'vaccines', winter: 3 }, blurb: 'Lets you stock vaccines. Used in about 5% of visits, and 15% from November to February. If it fails, the vaccines inside are lost.' },
  ecg: { name: 'Electrocardiograph', price: 32000, wear: 2, appeal: 0.02, service: { name: 'Electrocardiograms', share: 0.07, price: 380, nurse: true }, blurb: 'Used in about 7% of visits.' },
  procedures: { name: 'Autoclave and minor procedures', price: 38000, wear: 2, appeal: 0.02, service: { name: 'Minor procedures', share: 0.05, price: 750, supply: 'kits', nurse: true }, blurb: 'Stitches, drainage and nail surgery. Used in about 5% of visits.' },
  ultrasound: { name: 'Portable ultrasound', price: 165000, wear: 1.5, appeal: 0.06, service: { name: 'Ultrasounds', share: 0.09, price: 700, nurse: true }, blurb: 'Used in about 9% of visits, and it brings new patients. The biggest bet on this list.' }
};
CT.data.maintenance = {
  none:  { name: 'None', rate: 0, wear: 1.7, risk: 1.2, blurb: 'You save now. Equipment wears out nearly twice as fast.' },
  basic: { name: 'Basic', rate: 0.005, wear: 0.9, risk: 1, blurb: 'A yearly check and small parts: 0.5% of the equipment\'s price each month.' },
  full:  { name: 'Full', rate: 0.012, wear: 0.4, risk: 0.5, blurb: 'Regular visits from a technician: 1.2% of the equipment\'s price each month.' }
};
