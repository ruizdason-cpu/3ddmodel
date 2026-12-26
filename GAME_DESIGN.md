Help me build a browser tycoon game about running a medical clinic. It's for me and maybe one friend, to practice management, leadership and decision-making. 
FIRST STEPS
Before writing code, save this whole description as GAME_DESIGN.md, propose a plan and file structure, and ask me your most important questions. Then build one phase at a time, and stop after each so I can play it.

TECH
- Plain HTML, CSS and JavaScript. No frameworks or build step. It must run by opening index.html.
- Keep game rules, game data (countries, laws, equipment, events, patients) and screen code in separate files.
- Autosave in the browser, with export and import of save files.

CONCEPT
I'm a young, newly qualified doctor with just enough money to open a small clinic. I grow it from a rural clinic into a large hospital in a big city.

CUSTOM START
Let me choose: name, country (USA or Mexico), U.S. state or Mexican state, rural or urban location, background (affects skills), starting money and loans, and difficulty.

SYSTEMS
- Money: income, rent, salaries, taxes, insurance, loans, interest and debt.
- Equipment and supplies: buying, maintenance, breakdowns, restocking, shortages, expiry dates.
- Staff: hire nurses, receptionists, administrators and other doctors, each with skills, salary, morale and burnout. They can quit or make mistakes.
- Medical students: they can shadow. Teaching takes time but raises reputation and can lead to future hires.
- Patient consults: I interview, examine, order tests, diagnose and treat fictional patients. Results affect health, reputation, money and legal risk.
- Progression: experience, levels, skill points, upgrades, and facility tiers (rural clinic, community clinic, specialty center, small hospital, big city hospital) with requirements to advance.
- Leadership: staff conflicts, delegation and ethical dilemmas with no perfect answer.
- Debrief: I write a plan before each month, and the game compares it with what happened.

LEGAL AND POLITICAL
Each country needs its own permits, inspections, costs, timelines and events. Research current requirements from official sources, record each source and date checked in a data file, and tell me what you simplified or couldn't confirm.
- USA starting points: state medical license, business entity and corporate practice of medicine rules, NPI, DEA and state controlled-substance registration, HIPAA, OSHA, CLIA, insurer and Medicare/Medicaid enrollment, malpractice insurance.
- Mexico starting points: título and cédula profesional, RFC, aviso de funcionamiento and responsable sanitario (COFEPRIS), licencia sanitaria where needed, uso de suelo, municipal and civil protection permits, NOM-004-SSA3, NOM-005-SSA3, NOM-087 for biohazard waste.
- Political events: policy, budget, reimbursement and election changes that affect the clinic. Use fictional politicians and parties, and stay neutral.

FAILING
A run can end through bankruptcy, a shutdown for legal violations, losing my license, or a major malpractice case. Show warnings first, so failure comes from my choices, and end with a report of what led to it.

PHASES
1. Custom start, one rural clinic, monthly cycle, money, debt, bankruptcy (one country).
2. Staff, equipment, supplies.
3. Patient consults.
4. Permits, inspections, shutdowns, then the second country.
5. Levels, facility tiers, students, leadership and political events..

---

# Decisions made after the first questions

*The text above is the original description, unchanged. These answers take priority where they differ.*

1. **Country:** Mexico only. The USA was planned for Phase 4 and was left out at the player's request (see 11).
2. **Language:** mainly English, with official Mexican terms in Spanish and explained in the game.
3. **Location:** choosing Mexico means Coahuila only. The player picks a city or town there. Towns get fuller pros and cons (rural against urban, and other factors) once the rest of the game is complete.
4. **Length and difficulty:** 5 to 10 minutes per month and about 10 game years to reach the big city hospital. On normal difficulty, careless play goes bankrupt within the first year, after at least two months of warnings.
5. **Consults (Phase 3):** the player is a medical student. Use realistic cases with real differentials, test choices and drug classes.
6. **Friend:** each person plays their own run. Runs can be shared as save files.
7. **Staff rights (added after Phase 2):** include vacations, sick pay and profit sharing (PTU) where they apply in real life. The rules follow the Ley Federal del Trabajo and the Ley del Seguro Social.
8. **How consults work (built in Phase 3):** about four months in five bring one patient who needs your full attention, before you plan the month, and never two months in a row without one. Outcomes follow from the choices, not from luck. Harm raises a legal risk from 0 to 100, and a malpractice case ends the run at 100, but only after a final warning.
9. **Simulated visits and the skill tree (added after Phase 3):** every consult can be simulated, and that is the default. The month moves on as normal. Doing the visit yourself earns more experience. Experience gives points for a detailed skill tree: Clinical, Communication, Business, Leadership and Resilience. Later phases can add branches and skills.
10. **Permits and inspections (Phase 4):** papers are filed in the Permits tab during the first months. State health, city and data protection inspectors visit about once a year, and sooner after a complaint or serious harm. Serious faults lead to fines and suspension. A permanent closure needs repeated sanctions or an ignored suspension, and always follows a final notice. False documents, bribes and working while suspended raise a separate risk to the medical license, from 0 to 100. At 100 the run ends, also only after a final warning.
11. **No second country:** the game stays in Mexico. Do not add the USA.
12. **Growth (Phase 5):** five sizes of clinic, each with requirements (time, level, reputation, regular patients, team, departments, quality, profit, permits). Building costs money up front and takes months. The bigger ones need a bigger town, so a rural player has to move at some point. From the community clinic on, the player opens departments, sets their budget and chooses who leads them. The level is the number of skill points earned.
13. **Students, leadership and politics (Phase 5):** students come in four-month groups, take time, raise reputation and can return as doctors. Leadership shows up in events without a perfect answer, in delegation and in how the player splits the week. Parties, politicians and policies are invented, and every policy helps in one way and costs in another.
14. **A good ending:** after a year with the big city hospital, the player can hand it over and read the story of the run. Playing on is always allowed.
15. **Improvements after the five phases:** two rounds, planned in [PLAN.md](PLAN.md) and with the choices explained in [NOTES.md](NOTES.md). Round 1: quicker months, towns with character, a living town with competitors, a team of people, a clinic of your own, goals and awards, movement, and patients' questions. Round 2: a mentor for the first months, works for the town, stories in several parts, charts and a report of the year, a portrait of your doctor, and more patients.
