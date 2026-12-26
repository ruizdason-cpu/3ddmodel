// Everything the player can ask, examine, order, prescribe and decide in a consult.
// Minutes, prices and money amounts are game estimates.
CT.data.consult = {
  minutes: 21,            // plus your clinical skill, plus 2 with a nurse who has taken the vital signs
  chance: 0.75,           // chance that a month brings a patient who needs your full attention
  firstCases: ['bronchitis', 'strep', 'cystitis'],
  allergyChance: 0.3,
  purses: [250, 450, 700, 1100, 1800],

  // default answers when a case has nothing special to say: patient, parent, someone else
  questions: {
    onset:    { label: 'When did it start, and how has it changed?', minutes: 2 },
    detail:   { label: 'Tell me more about the main problem', minutes: 2 },
    other:    { label: 'What else have you noticed?', minutes: 2, plain: ['No, only that.', 'No, only that.', 'I could not tell you, doctor.'] },
    alarm:    { label: 'Fainting, bleeding, weakness, numbness or trouble breathing?', minutes: 1, plain: ['No, nothing like that.', 'No, nothing like that.', 'I could not tell you, doctor.'] },
    past:     { label: 'Past illnesses and operations', minutes: 2, plain: ['Nothing important.', 'Healthy until now, and all the vaccines.', 'I do not know, doctor.'] },
    meds:     { label: 'Medicines and allergies', minutes: 1, plain: ['I take nothing, and I have no allergies that I know of.', 'Nothing, and no allergies that we know of.', 'I do not know, doctor.'] },
    family:   { label: 'Illnesses in the family', minutes: 1, plain: ['Some diabetes. Who has not?', 'The grandparents have diabetes. Nothing else.', 'I do not know the family.'] },
    contacts: { label: 'Sick contacts, travel, animals or insect bites', minutes: 1, plain: ['No, nothing.', 'No, nobody at home is ill.', 'No, not that I know of.'] },
    cycle:    { label: 'Last period, pregnancies and contraception', minutes: 1, plain: ['Regular. The last one was ten days ago.', 'Regular, as far as I know.', 'I would not know that, doctor.'] },
    life:     { label: 'Work, home, food, tobacco and alcohol', minutes: 2, plain: ['I work, I eat what there is, and I do not smoke.', 'School, home and too much television. Nobody smokes.', 'A good worker. I do not know more.'] },
    mood:     { label: 'Mood, sleep, and feeling safe', minutes: 2, plain: ['Fine. Tired of this, and nothing more.', 'Grumpy with the illness, and fine before it.', 'I could not tell you, doctor.'] },
    worry:    { label: 'What worries you most about this?', minutes: 1, plain: ['I only want to know that it is not serious.', 'We only want to know that it is not serious.', 'Will it be all right?'] }
  },

  exams: {
    vitals:  { label: 'Vital signs', minutes: 2 },
    general: { label: 'General look and hydration', minutes: 1, plain: 'Looks well. Moist mouth, good color.' },
    throat:  { label: 'Throat, ears and neck', minutes: 2, plain: 'Pink throat, normal ears, no swollen nodes.' },
    chest:   { label: 'Lungs', minutes: 2, plain: 'Air enters well on both sides. No added sounds.' },
    heart:   { label: 'Heart, pulses and legs', minutes: 2, plain: 'Regular heart sounds, no murmur. Equal pulses. No swelling in the legs.' },
    abdomen: { label: 'Abdomen', minutes: 3, plain: 'Soft, no tenderness, no masses.' },
    skin:    { label: 'Skin, hands and feet', minutes: 1, plain: 'No rash, no bruises.' },
    neuro:   { label: 'Nerves, eyes and neck stiffness', minutes: 3, plain: 'Alert. Normal pupils, strength, sensation, reflexes and gait. The neck bends freely.' },
    back:    { label: 'Back, spine and flanks', minutes: 2, plain: 'No tenderness over the spine or the flanks.' },
    mental:  { label: 'Mental state, with a PHQ-9 questionnaire', minutes: 3, plain: 'Oriented, with a mood that matches the situation. PHQ-9: 3 of 27.' }
  },

  // own: equipment that lets you do it here. supply: used when done here. quick: any pharmacy sells it.
  tests: {
    glucose:   { label: 'Fingerstick glucose', price: 50, own: 'lab', supply: 'tests', quick: true, plain: '96 mg/dL.' },
    dipstick:  { label: 'Urine dipstick', price: 70, own: 'lab', supply: 'tests', quick: true, plain: 'Negative.' },
    pregnancy: { label: 'Urine pregnancy test', price: 70, own: 'lab', supply: 'tests', quick: true, sex: 'F', plain: 'Negative.' },
    strep:     { label: 'Rapid strep test', price: 180, own: 'lab', supply: 'tests', plain: 'Negative.' },
    mono:      { label: 'Heterophile antibody test (mononucleosis)', price: 260, own: 'lab', supply: 'tests', plain: 'Negative.' },
    ecg:       { label: 'Electrocardiogram', price: 300, own: 'ecg', plain: 'Normal sinus rhythm. No ST or T-wave changes.' },
    us:        { label: 'Ultrasound', price: 550, own: 'ultrasound', plain: 'Nothing abnormal in the area you asked about.' },
    cbc:       { label: 'Complete blood count', price: 160, plain: 'Normal hemoglobin, white cells and platelets.' },
    chem:      { label: 'Blood chemistry: kidney, liver, salts, lipids', price: 380, plain: 'All within normal limits.' },
    a1c:       { label: 'Glycated hemoglobin (A1c)', price: 220, plain: '5.4%.' },
    tsh:       { label: 'Thyroid tests (TSH and free T4)', price: 320, plain: 'Normal TSH and free T4.' },
    ferritin:  { label: 'Ferritin', price: 300, plain: '88 ng/mL, normal.' },
    nucleic:   { label: 'Urine test for gonorrhea and chlamydia', price: 420, plain: 'Negative.' },
    culture:   { label: 'Urine culture', price: 260, plain: 'No growth after 48 hours.' },
    infect:    { label: 'Dengue and rickettsia blood tests', price: 950, plain: 'Negative so far. An early negative does not rule out rickettsia.' },
    tb:        { label: 'Sputum test for tuberculosis', price: 0, plain: 'Negative.' },
    xray:      { label: 'Chest X-ray', price: 280, plain: 'Clear lungs, normal heart size.' },
    scan:      { label: 'CT or MRI scan', price: 3400, plain: 'Nothing that explains the symptoms.' }
  },

  drugs: {
    penicillin:  { group: 'Antibiotics', label: 'Penicillin or amoxicillin', antibiotic: true },
    amoxclav:    { group: 'Antibiotics', label: 'Amoxicillin with clavulanate', antibiotic: true },
    cephalexin:  { group: 'Antibiotics', label: 'First-generation cephalosporin', antibiotic: true },
    ceftriaxone: { group: 'Antibiotics', label: 'Third-generation cephalosporin, injected', antibiotic: true },
    macrolide:   { group: 'Antibiotics', label: 'Macrolide (azithromycin)', antibiotic: true },
    doxy:        { group: 'Antibiotics', label: 'Doxycycline', antibiotic: true },
    tmpsmx:      { group: 'Antibiotics', label: 'Trimethoprim with sulfamethoxazole', antibiotic: true },
    quinolone:   { group: 'Antibiotics', label: 'Fluoroquinolone (ciprofloxacin, levofloxacin)', antibiotic: true },
    nitro:       { group: 'Antibiotics', label: 'Nitrofurantoin or fosfomycin', antibiotic: true },
    paracetamol: { group: 'Pain and fever', label: 'Paracetamol' },
    nsaid:       { group: 'Pain and fever', label: 'NSAID (ibuprofen, naproxen)' },
    aspirin:     { group: 'Pain and fever', label: 'Aspirin' },
    triptan:     { group: 'Pain and fever', label: 'Triptan' },
    opioid:      { group: 'Pain and fever', label: 'Opioid (tramadol)' },
    saba:        { group: 'Breathing', label: 'Short-acting bronchodilator (salbutamol)' },
    ics:         { group: 'Breathing', label: 'Inhaled corticosteroid' },
    steroid:     { group: 'Breathing', label: 'Oral corticosteroid' },
    oxygen:      { group: 'Breathing', label: 'Oxygen' },
    antitussive: { group: 'Breathing', label: 'Cough suppressant' },
    ors:         { group: 'Stomach and fluids', label: 'Oral rehydration solution' },
    zinc:        { group: 'Stomach and fluids', label: 'Zinc' },
    ivfluids:    { group: 'Stomach and fluids', label: 'Intravenous fluids' },
    antiemetic:  { group: 'Stomach and fluids', label: 'Antiemetic' },
    antidiarrheal: { group: 'Stomach and fluids', label: 'Antidiarrheal (loperamide)' },
    ppi:         { group: 'Stomach and fluids', label: 'Acid reducer (omeprazole)' },
    metformin:   { group: 'Long-term', label: 'Metformin' },
    insulin:     { group: 'Long-term', label: 'Insulin' },
    thiazide:    { group: 'Long-term', label: 'Thiazide diuretic' },
    acei:        { group: 'Long-term', label: 'ACE inhibitor or ARB' },
    ccb:         { group: 'Long-term', label: 'Calcium channel blocker' },
    beta:        { group: 'Long-term', label: 'Beta blocker (propranolol)' },
    loop:        { group: 'Long-term', label: 'Loop diuretic (furosemide)' },
    levo:        { group: 'Long-term', label: 'Levothyroxine' },
    iron:        { group: 'Long-term', label: 'Oral iron' },
    ssri:        { group: 'Mind and emergencies', label: 'Antidepressant (SSRI)' },
    benzo:       { group: 'Mind and emergencies', label: 'Benzodiazepine' },
    cooling:     { group: 'Mind and emergencies', label: 'Rapid cooling with cold or ice water' },
    magnesium:   { group: 'Mind and emergencies', label: 'Magnesium sulfate, injected' }
  },

  advice: {
    explain: { label: 'Explain the diagnosis, what to expect and what to do at home', minutes: 2 },
    warn:    { label: 'Give the warning signs to come back for, in writing', minutes: 1 },
    follow:  { label: 'Book a follow-up visit', minutes: 1 },
    report:  { label: 'Notify the health authorities ([[jurisdicción sanitaria]])', minutes: 3 }
  },

  // In order of urgency. The position is the level used in the cases.
  places: {
    home:      { label: 'Home', text: 'With the treatment and advice you choose.' },
    appointment: { label: 'Specialist or public hospital', text: 'An appointment within days.' },
    emergency: { label: 'Emergency department today', text: 'With a referral letter, by their own means.' },
    ambulance: { label: 'Call 911 for an ambulance', text: 'And stay with the patient until it arrives.' }
  },

  diagnoses: {
    throat: { strep: 'Strep throat', viralthroat: 'Viral sore throat or cold', mono: 'Infectious mononucleosis', abscess: 'Peritonsillar abscess', flu: 'Influenza or COVID-19' },
    cough: { bronchitis: 'Acute bronchitis', cap: 'Pneumonia', tb: 'Tuberculosis', asthma: 'Asthma attack', flu: 'Influenza or COVID-19', hf: 'Heart failure', pe: 'Pulmonary embolism' },
    fever: { rmsf: 'Spotted fever (rickettsia)', dengue: 'Dengue', virus: 'Ordinary viral illness', measles: 'Measles', sepsis: 'Meningitis or sepsis', heat: 'Heat stroke', typhoid: 'Typhoid fever' },
    belly: { appendicitis: 'Appendicitis', gastro: 'Gastroenteritis', ectopic: 'Ectopic pregnancy', pid: 'Pelvic inflammatory disease', torsion: 'Ovarian or testicular torsion', biliary: 'Gallstones', colic: 'Kidney stone' },
    urinary: { cystitis: 'Bladder infection (cystitis)', pyelo: 'Kidney infection (pyelonephritis)', vaginitis: 'Vaginitis', sti: 'Sexually transmitted urethritis', colic: 'Kidney stone' },
    chest: { acs: 'Acute coronary syndrome (heart attack)', wall: 'Chest wall pain', reflux: 'Acid reflux', panic: 'Panic attack', pe: 'Pulmonary embolism', dissection: 'Aortic dissection' },
    head: { migraine: 'Migraine', tension: 'Tension headache', sah: 'Subarachnoid hemorrhage', preeclampsia: 'Pre-eclampsia', sepsis: 'Meningitis', sinus: 'Sinusitis', stroke: 'Stroke' },
    tired: { hypothyroid: 'Hypothyroidism', iron: 'Iron deficiency anemia', depression: 'Depression', diabetes: 'Type 2 diabetes', hyperthyroid: 'Hyperthyroidism', cancer: 'Hidden cancer' },
    back: { simple: 'Nonspecific low back pain', sciatica: 'Sciatica from a herniated disk', cauda: 'Cauda equina syndrome', fracture: 'Vertebral fracture', spine: 'Spinal infection or cancer', colic: 'Kidney stone' },
    pressure: { htn: 'High blood pressure (primary hypertension)', whitecoat: 'White-coat reading only', crisis: 'Hypertensive emergency', secondary: 'Hypertension from another disease', anxiety: 'Anxiety' }
  },

  names: {
    F: ['Lucía', 'Ximena', 'Rosario', 'Marisol', 'Elena', 'Teresa', 'Araceli', 'Norma', 'Paola', 'Leticia', 'Brenda', 'Citlali', 'Graciela', 'Yolanda', 'Dulce', 'Imelda'],
    M: ['Mateo', 'Emiliano', 'Rogelio', 'Hilario', 'Tomás', 'Efraín', 'Julián', 'Beto', 'Gerardo', 'Ramiro', 'Iván', 'Santiago', 'Noé', 'Arturo', 'Leonel', 'Fidel'],
    last: ['Reyna', 'Cepeda', 'Villarreal', 'Dávila', 'Ovalle', 'Aguirre', 'Salas', 'Montemayor', 'Recio', 'Valdés', 'Siller', 'Charles', 'Lozano', 'Padilla', 'Cárdenas', 'Zertuche']
  },

  // What each level of harm does. 0 none, 1 slower recovery, 2 avoidable harm, 3 serious harm.
  harm: [
    { name: 'No harm', risk: 0, rep: 0 },
    { name: 'Slower recovery', risk: 3, rep: -1 },
    { name: 'Avoidable harm', risk: 14, rep: -4, claim: 30000, complain: 0.35 },
    { name: 'Serious harm', risk: 30, rep: -8, claim: 95000, complain: 0.65 }
  ],
  // A visit you do yourself goes badly below this score, or when the patient is harmed. rep: at least this much reputation lost. leaves: chance that a regular patient goes elsewhere.
  bad: { score: 50, rep: -2, leaves: 0.75 },
  handover: 0.05,         // share of the month's consult fees that you give up when the visit is simulated
  risk: { decay: 1.5, note: 25, warning: 50, final: 75, end: 100 }
};
