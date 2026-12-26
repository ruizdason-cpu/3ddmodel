# Notes

Choices made while improving the game without asking, what was tested, and what still needs you.

## Choices

- **The public page was not updated.** It still shows Phase 4. The game in this repository is newer.
- **Phase 5 length:** a strong test player reaches the big city hospital after about 115 to 145 months, depending on the town. Very small towns are much harder to grow from, on purpose.
- **Forecasts stay in the game** because comparing a plan with reality is the learning goal. They are just quicker to fill in.
- **No new save version for small additions.** The save is now version 8. Older saves are upgraded, and anything missing gets its ordinary value (`fill` in `js/rules/state.js`).
- **Rivals, situations and headlines are fictional.** No real clinic or pharmacy chain is named.
- **New patients' questions reuse the consult cases,** so there are no medical claims that you have not already seen in the game.
- **A goal for the year is optional,** can be changed only in the month you choose it, and missing it costs nothing.
- **Movement follows the device setting** ("reduce motion") unless you choose On or Off in Save and settings.
- **Leave for a new baby is twelve weeks for everyone in the game.** The law gives 12 weeks to mothers and only days to fathers. The game keeps it simple.
