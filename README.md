# 3ddmodel: Mi Consultorio

A browser game about running a small medical clinic in Coahuila, Mexico. You plan each month, run it, then compare the plan with what happened.

**To play:** download the repository and open `index.html`. There is nothing to install.

The game saves itself in your browser. Use **Save and load** to export a run, or to load one a friend sent you.

The full design is in [GAME_DESIGN.md](GAME_DESIGN.md). All five phases are built: running the clinic's money; staff, equipment and supplies; patient consults; permits and inspections; and growth, students, leadership and politics. You start with one room and can reach a big city hospital in about ten game years. In a consult you interview, examine, order tests, diagnose and treat a fictional patient, or let the game simulate the visit. In the Permits tab you file the papers a clinic in Coahuila needs. Inspectors can fine or suspend you, and dishonest choices can cost you your license. The game is not legal advice. Months and visits earn experience for a skill tree with six branches, and the visits you do yourself earn the most. The consults are for learning, and no doctor has reviewed them. Do not use them to treat anyone. Older saves still load.

## Files

| Where | What |
|---|---|
| `js/data/` | Facts and numbers: country, permits and sanctions, towns, backgrounds, difficulty, skills, clinic sizes and departments, politics, staff, equipment, supplies, events, patient cases, glossary, sources |
| `js/rules/` | Game logic: demand, skills, money, team, equipment, stock, events, consults, permits and inspections, growth, departments, students, politics, warnings, debrief, the monthly cycle |
| `js/screens/` | What you see |
| `js/save.js`, `js/main.js` | Saving, and connecting screens to rules |
| `tests/` | `node tests/run-tests.js` checks the rules. Add `1/5` to run the first of five parts. `node tests/balance.js` plays thousands of runs to check difficulty. |

Real-world figures and the date each was checked are in `js/data/sources.js`, and the medical ones are in `js/data/sources-medical.js`. The first file also lists what the game simplifies.
