// Creates and checks the saved state of a run.
CT.rules.state = {
  VERSION: 8,
  country(state) { return CT.data.countries[state.config.country]; },
  town(state) { return CT.data.towns.find(t => t.id === state.config.town); },
  difficulty(state) { return CT.data.difficulty[state.config.difficulty]; },
  background(state) { return CT.data.backgrounds.find(b => b.id === state.config.background); },

  setupItems(config) {
    const town = CT.data.towns.find(t => t.id === config.town), c = CT.data.countries[config.country], k = CT.data.difficulty[config.difficulty].costs;
    return [...c.setup.map(i => ({ label: i.label, cost: Math.round(i.cost * k) })),
      { label: 'Deposit on the premises', cost: Math.round(town.rent * k) }];
  },

  // Numbers for the start screen, before a run exists.
  preview(config) {
    const f = CT.rules.finance, bg = CT.data.backgrounds.find(b => b.id === config.background);
    const items = this.setupItems(config), setup = items.reduce((t, i) => t + i.cost, 0);
    const rate = f.bankRate(config.country, bg.skills.business);
    return { items, setup, rate, cash: config.savings + config.bank + config.family - setup,
      payment: Math.round(f.payment(config.bank, rate, 36) + f.payment(config.family, 0, 24)) };
  },

  create(config, seed) {
    const bg = CT.data.backgrounds.find(b => b.id === config.background), p = this.preview(config);
    if (p.cash < 0) throw new Error('Not enough money to open');
    const town = CT.data.towns.find(t => t.id === config.town), o = CT.data.startOptions;
    const state = {
      version: this.VERSION, config: { paint: 'indigo', emblem: 'cross', motto: '', ...CT.data.look.me, ...config }, rng: seed | 0, month: 0, phase: 'plan',
      cash: p.cash, reputation: o.startingReputation + (config.background === 'rural' && town.type === 'rural' ? 4 : 0),
      energy: o.startingEnergy, panel: 0, skills: { ...bg.skills }, tree: CT.rules.skills.blank(), priceIndex: 1,
      premises: 'standard', insurance: 'none', loans: [], loanCount: 0, mods: [], scheduled: [], flags: {}, eventSeen: {},
      staff: [], candidates: [], personCount: 0, equipment: [], equipmentCount: 0, stock: [], sharing: CT.rules.team.blankSharing(), sharingDue: null,
      taxDue: 0, yearIncome: 0, regime: 'resico', negativeMonths: 0, graceMonths: CT.data.difficulty[config.difficulty].graceMonths,
      cases: CT.rules.consult.blank(), consult: null, event: null, notices: [], ledger: [], history: [], warnings: [], totals: { claims: 0, waste: 0, dismissed: 0, quit: 0 }, ended: null,
      choices: { fee: town.fee, days: 5, hours: 8, premises: 'standard', marketing: 0, pay: town.living, charity: 0, insurance: 'none', maintenance: 'none', delegate: false, order: {}, sickPay: 'law', waste: 'none', records: 'quick', defy: false, week: 'doctor', booking: 'mixed', teach: 'teach', students: 1 },
      tier: 1, since: 0, project: null, units: [], students: [], alumni: [], school: null, taught: 0, milestones: [], goal: null, met: -1, focus: null, aim: null, aims: [], awards: [], outlasted: 0, quiz: CT.rules.questions.blank(), guide: CT.rules.guide.blank(), works: [], home: config.town, politics: null
    };
    state.politics = CT.rules.politics.blank(state);
    state.milestones.push({ month: 0, text: 'Opened ' + config.clinic + ' in ' + town.name });
    state.law = CT.rules.law.blank(state);
    CT.rules.local.blank(state);
    state.local.news = [`${config.clinic} opens its doors`, 'City hall says that the potholes are temporary', 'Bakery sells out of rosca before noon'];
    this.equip(state, 100);
    if (config.bank) CT.rules.finance.makeLoan(state, 'bank', config.bank, 36, p.rate);
    if (config.family) CT.rules.finance.makeLoan(state, 'family', config.family, 24, 0);
    state.startCash = p.cash;
    this.open(state);
    state.consult = CT.rules.consult.open(state);
    return state;
  },

  // The exam room set and first supplies that the setup cost pays for.
  equip(state, condition) {
    CT.rules.equipment.add(state, 'exam', condition);
    for (const [item, qty] of Object.entries(CT.data.startStock)) CT.rules.stock.add(state, item, qty, CT.data.supplies[item].cost);
    CT.rules.team.refresh(state);
  },
  // Brings older saves up to date, one version at a time.
  upgrade(s) { return this.fill(this.fromSeven(this.fromSix(this.fromFive(this.fromFour(this.fromThree(this.fromTwo(this.fromOne(s)))))))); },
  // Small additions that need no new version: anything missing gets its ordinary value.
  fill(s) {
    if (!s || s.version !== this.VERSION || !s.config || !s.choices) return s;
    const add = (o, d) => { for (const k in d) if (!(k in o)) o[k] = d[k]; };
    add(s.config, { paint: 'indigo', emblem: 'cross', motto: '', ...CT.data.look.me });
    add(s.choices, { booking: 'mixed' });
    add(s, { focus: null, aim: null, aims: [], awards: [], outlasted: 0, quiz: CT.rules.questions.blank(), guide: CT.rules.guide.blank(), works: [] });
    return s;
  },
  fromOne(s) {
    if (!s || s.version !== 1 || !s.config || !Array.isArray(s.notices) || !s.choices || !s.totals || !this.town(s)) return s;
    Object.assign(s, { version: 2, staff: [], candidates: [], personCount: 0, equipment: [], equipmentCount: 0, stock: [] });
    Object.assign(s.totals, { waste: 0, dismissed: 0, quit: 0 });
    Object.assign(s.choices, { maintenance: 'none', delegate: false, order: {} });
    this.equip(s, 85);
    s.notices.push('Phase 2 has arrived: you can now hire staff, buy equipment and order supplies. Your clinic starts with a used exam room set and some stock.');
    return s;
  },

  // Adds vacations, sick pay and profit sharing.
  fromTwo(s) {
    if (!s || s.version !== 2 || !Array.isArray(s.staff) || !Array.isArray(s.history) || !Array.isArray(s.notices) || !s.choices) return s;
    const T = CT.rules.team, from = s.month - s.month % 12;
    s.version = 3; s.choices.sickPay = 'law'; s.sharingDue = null; s.sharing = T.blankSharing();
    for (const p of s.staff) {
      const since = (s.month - p.hired) % 12, years = T.years(s, p), owed = years > 0 && since < CT.data.staff.vacationWithin;
      Object.assign(p, { leave: owed ? T.daysFor(years) : 0, leaveBy: owed ? s.month - since + CT.data.staff.vacationWithin - 1 : 0, off: false, sick: 0 });
      const time = s.month - Math.max(from, p.hired);
      if (p.role === 'doctor' && time) s.sharing.doctor = true;
      if (p.role !== 'administrator' && time) s.sharing.people.push({ id: p.id, name: p.name, time, wages: p.salary * time, salary: p.salary });
    }
    s.sharing.base = s.history.filter(h => h.month >= from && h.month < s.month).reduce((t, h) => t + h.result.income - h.result.operating, 0);
    if (s.staff.length) s.notices.push('Your team now earns vacations and a share of the profit, and can fall ill. Choose your sick pay in Team.');
    return s;
  },

  // Adds the patients you see yourself. The first one is already waiting.
  fromThree(s) {
    if (!s || s.version !== 3 || !Array.isArray(s.notices) || !Array.isArray(s.history)) return s;
    Object.assign(s, { version: 4, cases: CT.rules.consult.blank(), consult: null });
    s.notices.push('Phase 3 has arrived: in most months a patient needs your full attention. You interview, examine, test, diagnose and treat them yourself, or simulate the visit.');
    if (s.phase === 'plan' || s.phase === 'event') s.consult = CT.rules.consult.open(s);
    return s;
  },

  // Adds experience and the skill tree. Months already played count.
  fromFour(s) {
    if (!s || s.version !== 4 || !Array.isArray(s.notices) || !Array.isArray(s.history) || !s.skills) return s;
    const K = CT.rules.skills;
    s.version = 5; s.tree = K.blank();
    for (const h of s.history) { K.forMonth(h).forEach(x => K.earn(s, x.n)); if (h.consult && h.consult.done) K.earn(s, K.forVisit(h.consult)); }
    if (s.phase === 'consult' && s.consult && !s.consult.done) s.phase = 'plan';
    const n = K.points(s);
    s.notices.push(`New: a skill tree. Every month and every patient now earns experience.${n ? ` The months you have already played give you ${n} skill ${n === 1 ? 'point' : 'points'} to spend in Skills.` : ''} Visits are now simulated unless you see the patient yourself.`);
    return s;
  },

  // Adds permits and inspections. The basic papers count as filed at the opening, and inspectors wait a few months.
  fromFive(s) {
    if (!s || s.version !== 5 || !s.config || !Array.isArray(s.notices) || !s.choices || !this.town(s) || typeof s.month !== 'number') return s;
    s.version = 6; s.config.country = 'MX';
    Object.assign(s.choices, { waste: 'none', records: 'quick', defy: false });
    s.law = CT.rules.law.blank(s);
    for (const id of ['aviso', 'uso', 'pc', 'licencia']) { const i = CT.rules.law.item(s, id); s.law.papers[id] = { status: 'ok', ready: s.month, until: i.renew ? s.month + i.renew - 1 : 0 }; }
    s.notices.push('New in the game: permits and inspections. Your basic papers count as filed, and the rest is waiting in the new Permits tab. No inspector comes for at least three months.');
    return s;
  },

  // Adds levels, facility tiers, departments, students and politics.
  fromSix(s) {
    if (!s || s.version !== 6 || !s.config || !Array.isArray(s.notices) || !s.choices || !Array.isArray(s.staff) || !this.town(s) || typeof s.month !== 'number') return s;
    Object.assign(s, { version: 7, tier: 1, since: 0, project: null, units: [], students: [], alumni: [], school: null, taught: 0, goal: null, home: s.config.town, milestones: [{ month: 0, text: 'Opened ' + s.config.clinic + ' in ' + this.town(s).name }] });
    Object.assign(s.choices, { week: 'doctor', teach: 'teach', students: 1 });
    s.staff.forEach(p => { p.leads = null; });
    s.politics = CT.rules.politics.blank(s);
    if (s.phase !== 'over') s.notices.push('Phase 5 has arrived: you can grow into a bigger clinic and, in time, a hospital. See Growth for what the next step needs. You can also teach medical students in Team, and follow elections in Politics.');
    return s;
  },

  // Adds the town around the clinic.
  fromSeven(s) {
    if (!s || s.version !== 7 || !s.config || !Array.isArray(s.notices) || !s.choices || !this.town(s) || typeof s.month !== 'number') return s;
    s.version = 8;
    CT.rules.local.blank(s);
    s.met = -1;
    const kinds = Object.keys(CT.data.staff.traits);
    for (const p of [...s.staff, ...s.candidates]) p.trait = kinds[p.id % kinds.length];
    for (const p of s.staff) { p.away = 0; p.gone = false; }
    if (s.phase !== 'over') s.notices.push('New in the game: your team members have a character, and every town now has its own advantages and drawbacks, situations that last for months, a newspaper, a look and a field of your own in Growth, and, sooner or later, a competitor.');
    return s;
  },

  // Snapshot at the start of a month, and a blank plan.
  open(state) {
    state.ledger = [];
    state.opening = { cash: state.cash, reputation: state.reputation, energy: state.energy, panel: state.panel, debt: CT.rules.finance.totalDebt(state) };
    state.plan = { priority: '', visits: '', cash: '', intention: '', risk: '' };
  },

  // Returns a problem as text, or '' if the save can be loaded.
  problem(s) {
    const num = v => typeof v === 'number' && isFinite(v), obj = v => v && typeof v === 'object' && !Array.isArray(v);
    if (!obj(s) || !obj(s.config)) return 'This is not a save from this game.';
    if (s.version !== this.VERSION) return 'This save comes from a different version of the game.';
    if (!Object.hasOwn(CT.data.countries, s.config.country) || !this.town(s) || !this.background(s) || !Object.hasOwn(CT.data.difficulty, s.config.difficulty)) return 'This save uses a town, background or difficulty the game does not know.';
    if (![s.cash, s.month, s.reputation, s.energy, s.panel, s.rng, s.priceIndex, s.taxDue, s.negativeMonths, s.graceMonths].every(num)) return 'This save has damaged numbers.';
    if (![s.loans, s.mods, s.scheduled, s.ledger, s.history, s.warnings, s.notices].every(Array.isArray)) return 'This save is incomplete.';
    if (![s.choices, s.plan, s.opening, s.skills, s.flags, s.eventSeen, s.totals].every(obj)) return 'This save is incomplete.';
    if (!['event', 'consult', 'plan', 'debrief', 'over'].includes(s.phase)) return 'This save is incomplete.';
    if (!Object.keys(CT.data.skills).every(k => num(s.skills[k])) || !obj(s.tree) || !num(s.tree.xp) || s.tree.xp < 0 || s.tree.xp > 1e6 || !obj(s.tree.learned) ||
      !Object.entries(s.tree.learned).every(([k, v]) => { const x = CT.rules.skills.byId(k); return x && Number.isInteger(v) && v > 0 && v <= x.ranks; })) return 'This save has damaged skills.';
    const c = this.country(s), ch = s.choices;
    if (![ch.fee, ch.days, ch.hours, ch.marketing, ch.pay, ch.charity].every(num) || !Object.hasOwn(c.premises, ch.premises) || !Object.hasOwn(c.insurance, ch.insurance) ||
      !Object.hasOwn(c.premises, s.premises) || !Object.hasOwn(c.insurance, s.insurance)) return 'This save has damaged choices.';
    const D = CT.data, arrays = [s.staff, s.candidates, s.equipment, s.stock];
    if (!arrays.every(a => Array.isArray(a) && a.every(obj)) || !num(s.personCount) || !num(s.equipmentCount) || !obj(ch.order) || !Object.hasOwn(D.maintenance, ch.maintenance)) return 'This save is incomplete.';
    if (![...s.staff, ...s.candidates].every(p => Object.hasOwn(D.staff.roles, p.role) && typeof p.name === 'string' && num(p.id) && num(p.skill) && num(p.reliability)) ||
      !s.staff.every(p => [p.salary, p.morale, p.burnout, p.hired, p.unhappy, p.talked, p.trained, p.leave, p.leaveBy, p.sick].every(num)) || !s.candidates.every(p => num(p.ask)) || ![...s.staff, ...s.candidates].every(p => Object.hasOwn(D.staff.traits, p.trait)) || !s.staff.every(p => num(p.away)) || !num(s.met)) return 'This save has damaged staff records.';
    if (!s.equipment.every(e => Object.hasOwn(D.equipment, e.type) && num(e.id) && num(e.condition)) || !s.stock.every(l => Object.hasOwn(D.supplies, l.item) && num(l.qty) && num(l.cost) && num(l.last)) ||
      !Object.entries(ch.order).every(([k, v]) => Object.hasOwn(D.supplies, k) && num(v) && v >= 0)) return 'This save has damaged equipment or supplies.';
    const people = (o, keys) => obj(o) && Array.isArray(o.people) && o.people.every(e => obj(e) && keys.every(k => num(e[k])));
    if (!Object.hasOwn(D.staff.sickPay, ch.sickPay) || !people(s.sharing, ['id', 'time', 'wages', 'salary']) || !num(s.sharing.base) || s.sharingDue !== null && !(people(s.sharingDue, ['id', 'amount']) && num(s.sharingDue.amount))) return 'This save has damaged staff records.';
    const ev = s.event && CT.rules.events.byId(s.event.id);
    if (s.event && !ev) return 'This save has an event the game does not know.';
    if (s.phase === 'event' && ev && ev.staff && !s.staff.some(p => p.id === s.event.who)) return 'This save has an event about someone who is not on the team.';
    if (s.phase === 'event' && !s.event || s.phase === 'debrief' && !s.history.length || s.phase === 'over' && !s.ended) return 'This save is incomplete.';
    if (!obj(s.cases) || !num(s.cases.risk) || !num(s.cases.good) || !num(s.cases.total) || !num(s.cases.harmed) || !obj(s.cases.seen) || !Object.values(s.cases.seen).every(num) ||
      !Array.isArray(s.cases.claims) || !s.cases.claims.every(x => this.claimOk(x))) return 'This save has damaged patient records.';
    if (s.consult !== null && !this.consultOk(s.consult) || s.phase === 'consult' && !s.consult || !s.history.every(h => !h.consult || this.consultOk(h.consult))) return 'This save has a damaged consult.';
    if (ev && ev.patient && !this.claimOk(s.event.claim)) return 'This save has an event about a patient it does not know.';
    if (s.ended && !['bankruptcy', 'malpractice', 'shutdown', 'license', 'closed', 'legacy'].includes(s.ended.type)) return 'This save is incomplete.';
    const L = s.law, W = CT.rules.law, A = this.country(s) && this.country(s).law && this.country(s).law.agencies;
    if (!A || !obj(L) || !obj(L.papers) || !Object.values(L.papers).every(p => obj(p) && ['filed', 'ok'].includes(p.status) && num(p.ready) && num(p.until)) || !Array.isArray(L.orders) || !L.orders.every(o => obj(o) && Object.hasOwn(A, o.agency) && num(o.due) && typeof o.id === 'string') ||
      !obj(L.next) || !obj(L.strikes) || !Object.keys(A).every(k => num(L.next[k]) && num(L.strikes[k])) || L.closed !== null && !Object.hasOwn(A, L.closed) || ![L.since, L.conduct, L.fines, L.visits, L.clean].every(num) ||
      !W.practices(s).every(i => Object.hasOwn(i.options, ch[i.id]))) return 'This save has damaged permits.';
    if (s.event && s.event.id === 'inspection' && !(obj(s.event.visit) && Object.hasOwn(A, s.event.visit.agency) && Array.isArray(s.event.visit.found) && num(s.event.visit.strikes))) return 'This save has a damaged inspection.';
    const U = CT.data.units, X = CT.data.politics, person = p => obj(p) && Object.hasOwn(X.parties, p.party) && typeof p.name === 'string', policy = id => id === null || Object.hasOwn(X.policies, id);
    if (!CT.data.towns.some(t => t.id === s.home) || ![1, 2, 3, 4, 5].includes(s.tier) || !num(s.since) || !num(s.taught) || s.goal !== null && !num(s.goal) || s.school !== null && !num(s.school) || !Array.isArray(s.milestones) || !s.milestones.every(m => obj(m) && num(m.month) && typeof m.text === 'string') ||
      s.project !== null && !(obj(s.project) && [2, 3, 4, 5].includes(s.project.tier) && CT.data.towns.some(t => t.id === s.project.town) && [s.project.months, s.project.left, s.project.cost, s.project.loan, s.project.rest].every(num))) return 'This save has a damaged building project.';
    if (!Array.isArray(s.units) || !s.units.every(u => obj(u) && Object.hasOwn(U, u.id) && Object.hasOwn(CT.data.budgets, u.budget) && num(u.since) && num(u.q)) || new Set(s.units.map(u => u.id)).size !== s.units.length || !s.staff.every(p => p.leads === null || Object.hasOwn(U, p.leads)) ||
      !Object.hasOwn(CT.data.week, ch.week) || !Object.hasOwn(CT.data.teaching.styles, ch.teach) || !num(ch.students)) return 'This save has damaged departments.';
    if (!Array.isArray(s.students) || !s.students.every(x => obj(x) && typeof x.name === 'string' && num(x.id) && num(x.learned) && num(x.until)) || !Array.isArray(s.alumni) || !s.alumni.every(x => obj(x) && typeof x.name === 'string' && num(x.learned) && num(x.ready))) return 'This save has damaged student records.';
    const P = s.politics, offices = Object.keys(X.offices);
    if (!obj(P) || !obj(P.gov) || !obj(P.next) || !offices.every(k => person(P.gov[k]) && num(P.next[k])) || !Array.isArray(P.policies) || !P.policies.every(p => obj(p) && Object.hasOwn(X.policies, p.id) && num(p.since) && num(p.until)) ||
      !Array.isArray(P.coming) || !P.coming.every(c => person(c) && offices.includes(c.office) && num(c.month) && policy(c.policy)) || P.race !== null && !(obj(P.race) && offices.includes(P.race.office) && num(P.race.month) && num(P.race.polls) && person(P.race.a) && person(P.race.b) && policy(P.race.a.policy) && policy(P.race.b.policy) && [null, 'a', 'b'].includes(P.race.backed))) return 'This save has damaged politics.';
    if (s.event && s.event.vars !== undefined && !(obj(s.event.vars) && Object.values(s.event.vars).every(v => typeof v === 'string'))) return 'This save has a damaged event.';
    if (Object.entries(CT.rules.identity.me(s.config)).some(([k, v]) => s.config[k] !== v) || !Object.hasOwn(D.look.paints, s.config.paint) || !Object.hasOwn(D.look.emblems, s.config.emblem) || typeof s.config.motto !== 'string' || !Object.hasOwn(D.booking, ch.booking) || s.focus !== null && !(obj(s.focus) && Object.hasOwn(D.focus.kinds, s.focus.id) && num(s.focus.depth))) return 'This save has damaged clinic details.';
    if (!Array.isArray(s.works) || !s.works.every(w => obj(w) && Object.hasOwn(D.works, w.id) && CT.data.towns.some(t => t.id === w.town) && typeof w.name === 'string' && num(w.since) && num(w.left))) return 'This save has damaged works for the town.';
    if (!obj(s.guide) || !obj(s.guide.told)) return 'This save has damaged advice.';
    const z = s.quiz, q = obj(z) && z.q, cs = q && CT.rules.questions.byId(q.id);
    if (!obj(z) || !num(z.right) || !num(z.total) || !obj(z.seen) || q !== null && !(obj(q) && cs && ['spot', 'apart'].includes(q.kind) && typeof q.from === 'string' && num(q.age) && Array.isArray(q.options) && q.options.every(o => typeof o === 'string' && (q.kind === 'spot' ? D.consult.diagnoses[cs.group][o] : CT.data.cases.some(c => Object.keys(c.ddx).some(k => c.id + ':' + k === o)))) && (q.kind === 'spot' || D.consult.diagnoses[cs.group][q.alt]))) return 'This save has a damaged question.';
    const goal = x => obj(x) && Object.hasOwn(D.goals.kinds, x.id) && num(x.target);
    if (s.aim !== null && !(goal(s.aim) && num(s.aim.since) && num(s.aim.quit)) || !Array.isArray(s.aims) || !s.aims.every(a => goal(a) && num(a.year)) || !Array.isArray(s.awards) || !s.awards.every(a => obj(a) && num(a.month) && D.awards.some(x => x.id === a.id))) return 'This save has damaged goals or awards.';
    const N = s.local, R = CT.data.rivals, sit = id => id === null || Object.hasOwn(CT.data.situations, id);
    if (!obj(N) || !num(N.next) || !sit(N.soon) || !(N.now === null || obj(N.now) && N.now.id !== null && sit(N.now.id) && num(N.now.since) && num(N.now.until)) || !obj(N.seen) || !Array.isArray(N.news) || !num(s.rivalNext) || !Object.hasOwn(R.answers, ch.answer) || typeof ch.stance !== 'string' ||
      s.rival !== null && !(obj(s.rival) && Object.hasOwn(R.types, s.rival.type) && R.places[s.rival.type].includes(s.rival.name) && num(s.rival.since) && num(s.rival.power))) return 'This save has damaged town news.';
    if (!s.loans.every(l => obj(l) && num(l.balance) && num(l.rate) && num(l.monthsLeft))) return 'This save has damaged loans.';
    if (!s.history.every(h => obj(h) && obj(h.result) && obj(h.plan) && obj(h.choices) && Array.isArray(h.ledger) && Array.isArray(h.drivers) && Array.isArray(h.warnings))) return 'This save has a damaged logbook.';
    return '';
  },

  claimOk(x) { return !!x && [x.amount, x.harm].every(v => typeof v === 'number' && isFinite(v)) && typeof x.name === 'string' && typeof x.title === 'string'; },
  // A consult only holds ids that the game knows, so the screens can look them up safely.
  consultOk(p) {
    const D = CT.data.consult, c = p && CT.rules.consult.byId(p.id), ids = (list, set) => Array.isArray(list) && list.every(k => typeof k === 'string' && Object.hasOwn(set, k));
    if (!c || typeof p.name !== 'string' || !['F', 'M'].includes(p.sex) || ![p.age, p.purse, p.spent, p.earned, p.extra].every(v => typeof v === 'number' && isFinite(v))) return false;
    const dx = D.diagnoses[c.group];
    if (!ids(p.asked, D.questions) || !ids(p.examined, D.exams) || !ids(p.tested, D.tests) || !ids(p.drugs, D.drugs) || !ids(p.advice, D.advice) || !ids(p.alts, dx)) return false;
    if (p.dx && !Object.hasOwn(dx, p.dx) || p.place && !Object.hasOwn(D.places, p.place)) return false;
    if (!p.done) return true;
    const j = p.review, texts = a => Array.isArray(a) && a.every(t => typeof t === 'string');
    return !!j && Object.hasOwn(D.harm, j.harm) && Array.isArray(j.reasons) && j.reasons.every(r => r && typeof r.text === 'string') && texts(j.notes) && texts(j.effects) && ['seen', 'simulated', 'colleague', 'away'].includes(p.how) &&
      (!['seen', 'simulated'].includes(p.how) || !!j.parts && Object.values(j.parts).every(v => typeof v === 'number') && typeof j.score === 'number' && ids(j.missedAsk, D.questions) && ids(j.missedLook, D.exams) && ids(j.missingTests, D.tests) && ids(j.waste, D.tests) && ids(j.useless, D.drugs) && ids(j.missedAdvice, D.advice));
  }
};
