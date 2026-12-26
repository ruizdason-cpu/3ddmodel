# Notes

Choices made while improving the game without asking, what was tested, and what still needs you.

## What changed

**Phase 5:** five sizes of clinic, 18 departments, students, leadership, politics and a good ending.

**Round 1**
1. Months are quicker to plan: "same as last month", a forecast worked out for you, and settings you rarely change folded away.
2. The eleven towns have their own advantages and problems.
3. Situations that last for months, competitors and a local newspaper.
4. People on the team have a face, a character and a mood, and you can call a team meeting.
5. Paint, emblem and motto, how patients book, and what the clinic is known for.
6. A goal for each year, and awards.
7. A picture that moves with the weather, the season and the size of the clinic.
8. Questions about the patients, from your students or for yourself.

**Round 2**
1. A mentor who says what matters in the first five months, and gives advice later when something goes wrong. A page on how the game works.
2. Eleven works for the town, such as a garden, an ambulance or a nursing school. They cost real money, help the clinic and appear in the ending.
3. Six stories in several parts. What you choose comes back months or years later, and the game reminds you what you chose.
4. Charts for patients, regular patients, reputation, energy and profit, and a report every December.
5. A portrait of your doctor. It looks tired when you are.
6. Eight more patients (35 in total): stroke, pulmonary embolism, panic attack, heart failure, hyperthyroidism, measles, kidney stone and urethritis.
7. Typing and sliders no longer write the whole save each time.

**Phone layout**
1. The tabs stay at the top of the screen while you scroll, and the numbers take one line.
2. Long screens are split into short parts, such as News, Patient, Money, Choices, Supplies and Plan, with a row of buttons and a "Next" button. Only one part is open at a time. The list of parts is in `js/screens/parts.js`.
3. Permits and departments are one short row each. The explanation, the leader and the budget open when you tap. The ones you could open show their price and what they would leave each month, and the ones you cannot open yet are behind one button.
4. This applies up to 860 pixels wide. Computers still show everything together.

**Colorways**
1. The round button in the header, on the first screen too, opens Colors: Beige, Dark, Silver, Pink, Classic, or Like my device (beige by day, dark at night). Like my device is what you get until you choose. The choice stays in this browser.
2. Each one has its own background material, header, panels and repaint of the street picture. Dark turns it to night, with stars and lit windows. Your clinic's paint color stays the one you picked.
3. Classic is the earlier indigo and white look. The colors are in `css/themes.css` and the picker is in `js/screens/theme.js`.
4. Checked in Chromium, not on a real phone: a text contrast check on the screens and notices of each colorway, the playthrough at four widths, and the 83 rule tests. One faint hint line in Classic's intro box is as it was before.

**The team a clinic needs**
1. A new clinic needs nobody, and hiring in the first months sinks it. Regular patients and bigger buildings create work, and from about 450 regular patients you need a first employee. A big city hospital needs about 13 or 14.
2. With too few people you see fewer patients, tire faster and lose regulars. The team burns out faster, makes more mistakes, is unhappier and is likelier to resign. Departments do worse too.
3. From five employees on, working together counts: an administrator, a leader from the team in each department, and a meeting every two months or less. Without them part of the work is lost.
4. Team shows who you need and who you have. Each candidate comes with an estimate for next month and for half a year ahead. There is also a warning, advice from the mentor and a line in the final report.
5. A second doctor used to lower the number of patients who came. That was a mistake in the rules, and now each doctor brings some.
6. The building requirements follow the same need: 1 employee and 320 regular patients for a community clinic, 4 employees for a specialty center, 7 for a small hospital, 10 for a big one.
7. The rules are in `js/rules/crew.js`, and all their numbers are in `crew` in `js/data/staff.js`.

**One case a month**
1. A month brings one patient or one question from a student or colleague, never both. About three months in four bring a patient.
2. A visit goes badly when the patient is harmed or you score under 50. It always lowers reputation, by 2 to 8 points, and three times in four a regular patient leaves.
3. A simulated visit earns no experience, does not touch your reputation, and costs 5% of that month's consult fees. It can still add legal risk, but it brings no complaint. The card shows the cost before you choose. Running the month without seeing the patient counts as simulating.
4. Students learn a little when they watch you do a visit well, because there are fewer questions now.
5. The numbers are `bad` and `handover` in `js/data/consult.js`.

**Energy and supplies**
1. Energy follows the work you really do: busy hours cost more than empty ones. Turning patients away costs at most 8 a month. It is measured against a rested doctor, so being tired does not tire you more.
2. Under your pay, the plan shows where your energy is heading and what takes and gives the most. The debrief shows what moved it.
3. A collapse closes your share of the clinic for half a month, and costs 6% of regular patients, 4 reputation and half a month's living costs. A second one within a year costs about twice that. With other doctors, each cost is smaller.
4. A standing order fills the shelves every month: a fifth more than the busier of the last two months. An administrator orders from what is coming instead. An order by hand lasts one month.
5. The numbers are in `js/data/energy.js` and at the top of `js/rules/stock.js`.

## Choices

- **The public page was left alone during both rounds.** It was updated afterwards, when you asked for it.
- **Phase 5 length:** a strong test player reaches the big city hospital after about 95 to 145 months, depending on the town. Very small towns are much harder to grow from, on purpose.
- **Forecasts stay in the game** because comparing a plan with reality is the learning goal. They are just quicker to fill in.
- **No new save version for small additions.** The save is now version 8. Older saves are upgraded, and anything missing gets its ordinary value (`fill` in `js/rules/state.js`).
- **Rivals, situations and headlines are fictional.** No real clinic or pharmacy chain is named.
- **New patients' questions reuse the consult cases,** so there are no medical claims that you have not already seen in the game.
- **A goal for the year is optional,** can be changed only in the month you choose it, and missing it costs nothing.
- **Movement follows the device setting** ("reduce motion") unless you choose On or Off in Save and settings.
- **Leave for a new baby is twelve weeks for everyone in the game.** The law gives 12 weeks to mothers and only days to fathers. The game keeps it simple.
- **Works for the town stay in the town where you built them.** If you move, you lose their effects, and they still count in the ending.
- **The mentor speaks at most once a month** and does not repeat the same advice for seven months. You can turn her off, and back on in Save and settings.
- **Stories happen once in a run.** Two of them rest on real problems of the region: measles in 2025 and 2026, and arsenic in the wells of La Laguna. The people and numbers are invented.
- **New patients use diagnoses that were already in the game as wrong answers,** so the right one does not stand out.

## What was tested

- **Rules:** 93 automatic tests, all passing. They cover money, staff law, permits, consults, saves, elections, goals, stories and works.
- **Every screen:** 1,141 screens at computer and phone width, including every choice of every event. No errors, nothing cut off or wider than the page.
- **Old saves:** a Phase 4 save is upgraded at each point of the month, then played on for 14 months.
- **Difficulty:** thousands of runs. A careful doctor working alone almost never goes bankrupt on Normal (up to 10% on Hard). Growing in the two smallest towns is risky, with about a third bankrupt. Careless play goes bankrupt in about five months on Normal.
- **Teams:** 24 runs of ten years for each way of playing. Hiring from the fifth month: all bankrupt. Always alone: 2 bankrupt, and never past the first clinic. The fewest people the next building allows: 18 bankrupt, none at the big hospital. Hiring who the game says you need: 12 bankrupt, 7 at the big hospital. Growing is still a real risk.
- **Visits:** 110 runs of four years with the same careful solo doctor. Seeing every patient well: 10% bankrupt, about 729,000 pesos and level 18. Simulating every visit: 27% bankrupt, about 490,000 and level 9. A cut of 10% was tried first, and it bankrupted 42%.
- **Energy:** 55 runs of three years. With low fees and a long queue at normal hours, 18% closed (65% before). Paying yourself nothing ends with 113,000 pesos, against 461,000 for a proper wage (339,000 against 494,000 before).
- **Supplies:** 110 runs of three years by a player who files permits and presses the button. Never touching supplies: 42% closed (90% before). Ordering by hand every month: 41%.
- **Length:** test players reached the big city hospital in Saltillo and Torreón after about ten years. A 150-month save takes about 1 MB, which browsers accept.
- **Not tested:** real phones, Safari and Firefox. Everything ran in Chromium with a phone-sized window.

## What still needs you

1. **A doctor or teacher to read the consults.** I wrote them from review articles and official pages, mostly from their abstracts or search results. No clinician has checked them. The eight new cases are in `js/data/cases-new.js`.
2. **Someone who knows the rules in Coahuila,** if you want the permits to be exact. The doubts are listed under "Sources, and what the game simplifies" on the start screen.
3. **Your own judgment on play.** Test players do not get bored. Tell me which months feel long, and which events you skip.
