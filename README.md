# 3ddmodel: Mi Consultorio

A browser game about running a small medical clinic in Coahuila, Mexico. You plan each month, run it, then compare the plan with what happened.

**To play:** download the repository and open `index.html`. There is nothing to install.

The game saves itself in your browser. Use **Save and load** to export a run, or to load one a friend sent you.

The full design is in [GAME_DESIGN.md](GAME_DESIGN.md). Phases 1 and 2 of 5 are built: running the clinic's money, then staff, equipment and supplies. Staff also earn vacations, sick pay and profit sharing. Older saves still load.

## Files

| Where | What |
|---|---|
| `js/data/` | Facts and numbers: country, towns, backgrounds, difficulty, staff, equipment, supplies, events, glossary, sources |
| `js/rules/` | Game logic: demand, money, team, equipment, stock, events, warnings, debrief, the monthly cycle |
| `js/screens/` | What you see |
| `js/save.js`, `js/main.js` | Saving, and connecting screens to rules |
| `tests/` | `node tests/run-tests.js` checks the rules. `node tests/balance.js` plays thousands of runs to check difficulty. |

Real-world figures and the date each was checked are in `js/data/sources.js`. It also lists what the game simplifies.
