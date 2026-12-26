# 3ddmodel: Mi Consultorio

A browser game about running a small medical clinic in Coahuila, Mexico. You plan each month, run it, then compare the plan with what happened.

**To play:** download the repository and open `index.html`. There is nothing to install.

The game saves itself in your browser. Use **Save and load** to export a run, or to load one a friend sent you.

The full design is in [GAME_DESIGN.md](GAME_DESIGN.md). Phases 1 to 3 of 5 are built: running the clinic's money, then staff, equipment and supplies, then patient consults. In a consult you interview, examine, order tests, diagnose and treat a fictional patient, or let the game simulate the visit. Months and visits earn experience for a skill tree with five branches, and the visits you do yourself earn the most. The consults are for learning, and no doctor has reviewed them. Do not use them to treat anyone. Older saves still load.

## Files

| Where | What |
|---|---|
| `js/data/` | Facts and numbers: country, towns, backgrounds, difficulty, skills, staff, equipment, supplies, events, patient cases, glossary, sources |
| `js/rules/` | Game logic: demand, skills, money, team, equipment, stock, events, consults, warnings, debrief, the monthly cycle |
| `js/screens/` | What you see |
| `js/save.js`, `js/main.js` | Saving, and connecting screens to rules |
| `tests/` | `node tests/run-tests.js` checks the rules. Add `1/4` to run the first of four parts. `node tests/balance.js` plays thousands of runs to check difficulty. |

Real-world figures and the date each was checked are in `js/data/sources.js`, and the medical ones are in `js/data/sources-medical.js`. The first file also lists what the game simplifies.
