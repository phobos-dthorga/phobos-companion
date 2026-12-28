# D'thorga Art and Sound changelog

## [1.1.1] - 2026-12-28

### Fixed

- **Speech control finds each button by the words on it.** Buttons on a request, such as **Plan it…** and **Put it in…**, were named
  aloud in another order ("Plan The kettle"), so saying what you see could miss them.

## [1.1.0] - 2026-12-17

**Queue several requests to be made one after the other, and set how many tries each makes when you plan it** (the owner, 17 Dec
2026: "You should be able to queue up multiple requests, which run one after the other", and "set the amount of repetitions you want
then").

### Added

- **The queue.** **Add to the queue** sits beside **Plan it…**, on your own request and on each one that waits. **The queue** lists
  them in order, with **Sooner**, **Later** and **Take it out**, and **Plan all…** plans them as one job: one plan, every word and
  file of each, the most all of them can cost, and one yes. They are asked one after the other. One that fails is said, and the rest
  are still made. The queue is kept until each is made, 12 at most, and waits while a job of this plugin is at work, so jobs never
  run side by side.
- **How many to choose from is set when it is planned**, from 1 to 8, on every request: on one a session left waiting too, on its
  card and under **Change it first**, and on each one in the queue. Fewer makes only that many; more adds new numbers after every one
  used, so no original is written over. The request's file is changed to say so.

## [1.0.0] - 2026-12-04

### Added

- **Ask for a picture or a sound**: one a session left waiting, or your own in plain words, in a style your repository keeps. You see all of it, and
  the most it can cost, before anything is sent.
- **The tries come to Picks**, cut out or levelled as they would be in the game. A sound has a copy with its high notes moved down beside it, and
  its picture.
- **Put it in**: a press puts the one you picked in its mod, with its record. Home says when one is ready.
