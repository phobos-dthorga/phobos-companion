# D'thorga VehicleRaid Lists changelog

## [1.0.1] - 2026-12-08

### Fixed

- **Upgrade node keys with spaces are taken**, such as GTek's MaxxPro's "CROWS M2HB". Before, checking or exporting a list with one
  stopped, saying it was not a Def name.

## [1.0.0] - 2026-12-08

### Added

- **VehicleRaid Framework's lists built from picks** (RimWorld): factions, the four lists (Raids, Settlements, Outposts, Ambush) with
  their budgets, and each vehicle's points, smallest and largest raid, fuel, flight and upgrade loadouts, ticked from the vehicle's
  own upgrade tree. **Prerequisites are added by themselves**, first; nodes that switch each other off are named as a problem.
- **Opens a `NaturalRaidPresets` file** from your repositories to edit it, keeping the elements it does not know.
- **Export**, shown whole before your yes: the one file, at the path you give, in a repository you allowed.
