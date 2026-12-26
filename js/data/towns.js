// Coahuila towns.
// From INEGI's 2020 census (source: census): people (main town), municipality, uninsured and over60
//   (shares of the municipality without health-service affiliation, and aged 60+).
// From CONASAMI (source: wages): border = municipality in the Zona Libre de la Frontera Norte.
// Everything else is a game estimate: fee (usual private consult price), rent (ordinary local),
//   living (what a doctor needs to live modestly), flow (possible new patients a month),
//   priceSense (how strongly patients react to price), marketing (how well advertising works).
// Fuller pros and cons per town are planned for after Phase 5.
CT.data.towns = [
  { id: 'viesca', name: 'Viesca', type: 'rural', people: 3522, municipality: 20305, uninsured: 0.278, over60: 0.127, border: false,
    fee: 230, rent: 3000, living: 9500, flow: 62, priceSense: 3.6, marketing: 0.25,
    note: 'Very low rent and a high share of people without coverage. Money is tight for everyone.' },
  { id: 'cepeda', name: 'General Cepeda', type: 'rural', people: 5535, municipality: 11898, uninsured: 0.199, over60: 0.150, border: false,
    fee: 250, rent: 3300, living: 9800, flow: 60, priceSense: 3.3, marketing: 0.28,
    note: 'A small, older town close to Saltillo. Patients return if they trust you.' },
  { id: 'cienegas', name: 'Cuatro Ciénegas', type: 'rural', people: 10395, municipality: 12715, uninsured: 0.200, over60: 0.131, border: false,
    fee: 280, rent: 4600, living: 10800, flow: 59, priceSense: 2.9, marketing: 0.38,
    note: 'A desert Pueblo Mágico. Visitors help, and they also push rents up.' },
  { id: 'zaragoza', name: 'Zaragoza', type: 'rural', people: 11150, municipality: 13135, uninsured: 0.196, over60: 0.138, border: true,
    fee: 300, rent: 4800, living: 11500, flow: 57, priceSense: 2.9, marketing: 0.33,
    note: 'Border-zone wages are higher here, and so will your staff costs be.' },
  { id: 'parras', name: 'Parras de la Fuente', type: 'rural', people: 34798, municipality: 44472, uninsured: 0.221, over60: 0.134, border: false,
    fee: 300, rent: 5500, living: 11500, flow: 59, priceSense: 2.8, marketing: 0.40,
    note: 'Vineyards, denim and tourism. The most balanced place to start.' },
  { id: 'muzquiz', name: 'Múzquiz', type: 'rural', people: 38992, municipality: 71627, uninsured: 0.168, over60: 0.131, border: false,
    fee: 290, rent: 4900, living: 11000, flow: 58, priceSense: 3.0, marketing: 0.36,
    note: 'Coal and cattle country. Most families already have IMSS cover.' },
  { id: 'acuna', name: 'Ciudad Acuña', type: 'urban', people: 160225, municipality: 163058, uninsured: 0.195, over60: 0.072, border: true,
    fee: 390, rent: 8800, living: 15500, flow: 55, priceSense: 2.5, marketing: 0.55,
    note: 'A young border city of assembly plants. Seven in ten people have IMSS.' },
  { id: 'piedras', name: 'Piedras Negras', type: 'urban', people: 173959, municipality: 176327, uninsured: 0.198, over60: 0.097, border: true,
    fee: 400, rent: 9000, living: 15800, flow: 55, priceSense: 2.4, marketing: 0.55,
    note: 'A border city with higher incomes and higher costs.' },
  { id: 'monclova', name: 'Monclova', type: 'urban', people: 237169, municipality: 237951, uninsured: 0.156, over60: 0.130, border: false,
    fee: 370, rent: 8000, living: 14500, flow: 56, priceSense: 2.7, marketing: 0.52,
    note: 'A steel city. When the mill struggles, so does everyone who sells to its workers.' },
  { id: 'torreon', name: 'Torreón', type: 'urban', people: 690193, municipality: 720848, uninsured: 0.219, over60: 0.121, border: false,
    fee: 430, rent: 10800, living: 16500, flow: 54, priceSense: 2.3, marketing: 0.62,
    note: 'A big market with many people uninsured, and a clinic on every other corner.' },
  { id: 'saltillo', name: 'Saltillo', type: 'urban', people: 864431, municipality: 879958, uninsured: 0.162, over60: 0.102, border: false,
    fee: 440, rent: 11500, living: 17000, flow: 54, priceSense: 2.3, marketing: 0.62,
    note: 'The state capital. The best fees in Coahuila, with rent and living costs to match.' }
];
