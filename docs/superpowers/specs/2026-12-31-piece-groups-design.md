# Piece groups: each thing has one home

Approved by Ravinder Singh, 31 Dec 2026.

**Why:** people were offered in three places (Person, Objects, Emoji), "Object" sat beside "Objects",
and lines were split between Tools and Objects. Facilitators should find a piece without guessing.

**Groups** (one list, `lib/pieces.ts`, used by every layout)

| Button | Pieces |
|---|---|
| People | Anyone, Man, Woman, Boy, Girl, Elder |
| Role, Event | added in one tap |
| Things | Any object, House, Door, Empty chair, Mirror, Stone, Crystal, Water, Flame, Feather, Flower, Tree, Dog, Dove |
| Lines | Line, Arrow, Rope, Chain, Barrier, Circle |
| Feelings | Smiley, Sad, Angry, Afraid, Heart, Broken heart, Open hands, Prayer |
| Tools | Text, Picture, Draw, Group, background and board settings |

**Laptop:** a group opens beside the rail and stays open, so several pieces can be added.
**Phone:** Add opens one scrolling sheet with shortcuts to each group, and closes after a piece is added.
Text, Picture and Draw are under More in that sheet.

**Icons only:** pieces show no text in the pickers (asked for by Ravinder, 31 Dec). The name is the tooltip and the
screen-reader label. Group buttons keep their names.

**Constraints:** saved boards look the same, including emoji no longer offered (people, home, tree, dog, dove).
"Anyone" is first: age and gender stay optional. This softens the 29 Dec "no human figures" decision.

**Approaches considered**
- One home per thing (picked): one extra tap for the first neutral person on a laptop.
- Remove the five figures: simplest, but no quick way to show a child or an elder.
- Add Person, then change it to Boy or Elder: saves a tap but hides the choice.

**Not included:** new piece kinds, changes to saved data, deploying.
