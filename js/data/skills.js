// The skill tree. All values are game assumptions.
// Each branch has six skills: root > (left > left2) and (right > right2) > top.
// effect: what one rank adds. The rules read it with CT.rules.skills.sum(state, key).
CT.data.xp = {
  month: 10, priority: 5, forecast: 5,          // running a month, meeting your priority, each close forecast
  visit: 15, visitScore: 0.35,                  // a visit you do yourself, plus this much per point. A simulated one earns nothing
  first: 60, step: 10                           // experience for the first skill point, and how much more each one costs
};
CT.data.tree = [
  { id: 'clinical', name: 'Clinical', text: 'Better medicine: safer visits and patients who trust your diagnosis.', skills: [
    { id: 'practice', name: 'Clinical practice', ranks: 3, cost: 1, attribute: 'clinical', text: 'Clinical +1. Patients leave more satisfied, and simulated visits go better.' },
    { id: 'efficient', name: 'Efficient visits', ranks: 2, cost: 1, effect: { minutes: 3 }, text: '3 more minutes in every visit you do yourself.' },
    { id: 'office', name: 'Office diagnostics', ranks: 1, cost: 2, effect: { services: 0.15 }, text: 'Your own equipment is used 15% more often.' },
    { id: 'redflags', name: 'Red flags', ranks: 1, cost: 2, effect: { redflags: 1, insight: 0.04 }, text: 'After the vital signs, you know whether the patient needs a hospital today. Simulated visits have fewer mistakes.' },
    { id: 'records', name: 'Careful records', ranks: 1, cost: 2, effect: { records: 0.25 }, text: 'Harm to a patient raises your legal risk 25% less.' },
    { id: 'diagnostician', name: 'Trusted diagnostician', ranks: 1, cost: 3, effect: { satisfaction: 4 }, text: 'Patient satisfaction +4, every month.' }
  ] },
  { id: 'people', name: 'Communication', text: 'Patients come back, bring their families and complain less.', skills: [
    { id: 'listening', name: 'Listening', ranks: 3, cost: 1, attribute: 'people', text: 'Communication +1. More satisfied patients and better talks with your staff.' },
    { id: 'word', name: 'Word of mouth', ranks: 2, cost: 1, effect: { referrals: 0.2 }, text: 'Your regular patients send you 20% more new ones.' },
    { id: 'difficult', name: 'Difficult conversations', ranks: 1, cost: 2, effect: { complaints: 0.15 }, text: 'After a mistake, a complaint is 15 points less likely.' },
    { id: 'price', name: 'Explaining the price', ranks: 1, cost: 2, effect: { price: 0.15 }, text: 'Patients react 15% less to a high fee.' },
    { id: 'followup', name: 'Follow-up calls', ranks: 1, cost: 2, effect: { loyal: 0.15 }, text: '15% fewer regular patients drift away.' },
    { id: 'voice', name: 'Voice of the town', ranks: 1, cost: 3, effect: { newcomers: 0.1 }, text: '10% more new patients, every month.' }
  ] },
  { id: 'business', name: 'Business', text: 'The same clinic costs less and earns more.', skills: [
    { id: 'numbers', name: 'Good with numbers', ranks: 3, cost: 1, attribute: 'business', text: 'Business +1. Cheaper bank loans and closer estimates of the market.' },
    { id: 'purchasing', name: 'Smart purchasing', ranks: 2, cost: 1, effect: { supplies: 0.05 }, text: 'Supplies cost 5% less.' },
    { id: 'lease', name: 'Lease negotiation', ranks: 1, cost: 2, effect: { rent: 0.08 }, text: 'Rent is 8% lower.' },
    { id: 'adverts', name: 'Marketing that works', ranks: 1, cost: 2, effect: { adverts: 0.25 }, text: 'Marketing brings 25% more.' },
    { id: 'upkeep', name: 'Preventive upkeep', ranks: 1, cost: 2, effect: { wear: 0.25 }, text: 'Equipment wears out 25% more slowly.' },
    { id: 'portfolio', name: 'Full range of services', ranks: 1, cost: 3, effect: { prices: 0.1 }, text: 'Tests, injections and procedures earn 10% more.' }
  ] },
  { id: 'leadership', name: 'Leadership', text: 'People want to work for you, and they do it well.', skills: [
    { id: 'leader', name: 'Team leader', ranks: 3, cost: 1, effect: { morale: 3 }, text: 'Your staff\'s morale settles 3 points higher.' },
    { id: 'talent', name: 'Eye for talent', ranks: 2, cost: 1, effect: { reliability: 1 }, text: 'More reliable people apply for your jobs.' },
    { id: 'coaching', name: 'Coaching', ranks: 1, cost: 2, effect: { training: 0.3 }, text: 'Training costs 30% less, and you can repeat it a month sooner.' },
    { id: 'roles', name: 'Clear roles', ranks: 1, cost: 2, effect: { team: 0.08 }, text: 'Everyone on your team is 8% more effective.' },
    { id: 'workload', name: 'Fair workload', ranks: 1, cost: 2, effect: { workload: 0.25 }, text: 'Burnout grows 25% more slowly in your staff.' },
    { id: 'selfrun', name: 'A team that runs itself', ranks: 1, cost: 3, effect: { selfrun: 4 }, text: 'With at least two employees, you recover 4 more energy a month.' }
  ] },
  { id: 'resilience', name: 'Resilience', text: 'You last ten years, not ten months.', skills: [
    { id: 'stamina', name: 'Stamina', ranks: 3, cost: 1, attribute: 'resilience', text: 'Resilience +1. Long hours tire you less.' },
    { id: 'time', name: 'Time management', ranks: 2, cost: 1, effect: { speed: 0.06 }, text: 'You fit in about 5% more visits an hour.' },
    { id: 'boundaries', name: 'Firm boundaries', ranks: 1, cost: 2, effect: { boundaries: 0.5 }, text: 'Having more patients than you can see drains half as much energy.' },
    { id: 'calm', name: 'Calm under pressure', ranks: 1, cost: 2, effect: { calm: 0.4 }, text: 'Bad news and hard decisions cost 40% less energy.' },
    { id: 'recovery', name: 'Real rest', ranks: 1, cost: 2, effect: { recovery: 3 }, text: 'You recover 3 more energy a month.' },
    { id: 'steady', name: 'Steady hands', ranks: 1, cost: 3, effect: { steady: 1 }, text: 'Tiredness slows you down only below 20 energy, not below 40.' }
  ] },
  { id: 'direction', name: 'Direction', text: 'For bigger clinics: departments, buildings and the world outside.', skills: [
    { id: 'delegate', name: 'Delegation', ranks: 3, cost: 1, effect: { heads: 3 }, text: 'Departments led by your team reach 3 more quality.' },
    { id: 'planning', name: 'Project planning', ranks: 2, cost: 1, effect: { project: 0.05 }, text: 'New buildings and departments cost 5% less.' },
    { id: 'teacher', name: 'Born teacher', ranks: 1, cost: 2, effect: { teaching: 0.35 }, text: 'Your students learn 35% faster, and the town hears about it.' },
    { id: 'contracts', name: 'Firm contracts', ranks: 1, cost: 2, effect: { unitcost: 0.05 }, text: 'Departments have 5% lower fixed costs.' },
    { id: 'publicface', name: 'Public affairs', ranks: 1, cost: 2, effect: { shield: 0.3 }, text: 'Events that hurt your reputation hurt it 30% less.' },
    { id: 'vision', name: 'A name people know', ranks: 1, cost: 3, effect: { units: 0.06 }, text: 'Departments earn 6% more.' }
  ] }
];
