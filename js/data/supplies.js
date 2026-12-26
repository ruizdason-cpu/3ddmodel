// Supplies. cost per unit and shelf life in months are game estimates.
CT.data.supplies = {
  basics:      { name: 'Basic supplies', unit: 'visits', cost: 26, life: 18, perVisit: 1, blurb: 'Gloves, gauze, paper, disinfectant. If you run out, you pay double at the corner pharmacy.' },
  injectables: { name: 'Injections', unit: 'doses', cost: 42, life: 8, perVisit: 0.22, price: 110, blurb: 'About 1 visit in 5 needs one, at $110 in an average town.' },
  tests:       { name: 'Rapid tests', unit: 'tests', cost: 48, life: 5, needs: 'lab', blurb: 'For the rapid test analyzer.' },
  vaccines:    { name: 'Vaccines', unit: 'doses', cost: 290, life: 4, needs: 'fridge', blurb: 'Expensive and short-lived. Demand peaks from November to February.' },
  kits:        { name: 'Procedure kits', unit: 'kits', cost: 130, life: 12, needs: 'procedures', blurb: 'One for each minor procedure.' }
};
CT.data.bulk = [{ from: 9000, off: 0.12 }, { from: 4000, off: 0.05 }];
CT.data.emergencyPrice = 2;
CT.data.startStock = { basics: 130, injectables: 25 };
