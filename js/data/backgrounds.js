// Backgrounds set four skills from 1 to 10. All values are game assumptions.
CT.data.skills = {
  clinical:   { name: 'Clinical', blurb: 'Better care, so patients leave more satisfied.' },
  people:     { name: 'Communication', blurb: 'More satisfied patients and more word of mouth.' },
  business:   { name: 'Business', blurb: 'Cheaper bank loans and a clearer view of the market.' },
  resilience: { name: 'Resilience', blurb: 'Long hours tire you less.' }
};
CT.data.backgrounds = [
  { id: 'rural', name: 'Rural pasante', blurb: 'You did your servicio social alone in a village health post.',
    skills: { clinical: 5, people: 7, business: 3, resilience: 7 } },
  { id: 'hospital', name: 'Hospital intern', blurb: 'You survived the busiest emergency department in the state.',
    skills: { clinical: 7, people: 4, business: 3, resilience: 8 } },
  { id: 'pharmacy', name: 'Pharmacy consultorio doctor', blurb: 'You saw forty patients a day beside a discount pharmacy.',
    skills: { clinical: 5, people: 6, business: 6, resilience: 5 } },
  { id: 'family', name: 'Shopkeepers\' child', blurb: 'You learned to keep accounts before you learned anatomy.',
    skills: { clinical: 5, people: 5, business: 9, resilience: 3 } },
  { id: 'scholar', name: 'Top of the class', blurb: 'Your exam scores were famous. Your bedside manner was not.',
    skills: { clinical: 9, people: 3, business: 4, resilience: 6 } }
];
