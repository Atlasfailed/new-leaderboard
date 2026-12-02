# KOTH leaderboard badge preview

## Award dimensions

- Division: Kings and Peasants
- Scope: All Maps, Claymore, Throne, and Raptor Crater
- Placement: 1st, 2nd, and 3rd

## Implemented awards

- **2026 Leaderboard Position**: 1st, 2nd, and 3rd place on the 2026 leaderboard, for All Maps and each map.
- **2026 Score Change**: largest positive Score gain during 2026, for All Maps and each map.
- **2026 Peak Score**: highest post-game Score reached during 2026, for All Maps and each map.
- **2026 Most Games Played**: most accepted games played during 2026, for All Maps and each map.
- **All-Time Peak Score through 2026**: highest post-game Score from completed years through 2026.
- **All-Time Most Games Played through 2026**: accepted games summed only through 2026.

Badge titles use the plain format:

`1st Place - Raptor Crater - All Time`

The preview intentionally does not include Clean Sheet badges or custom lore names.

Incomplete 2027 data is not used for 2026 badges or the current all-time award set.

## Leaderboard test page

The private test page embeds the existing leaderboard unchanged and adds:

- a separate Awards column with the first two earned badges;
- a button to open the player's badge popup;
- a vertical badge list with each badge's placement, period, metric, value, and map on one line;
- a blank badge area for players who have no awards.

## Run the private preview

From the `koth` directory:

```sh
npm run preview-awards
```

Then open `http://localhost:4175/analysis/awards/`.

The local preview reads `site/data/rankings.json`. The separate online preview
redirects that path to the same live rankings data as the public leaderboard.
Its URL is unlisted, not access-protected. Results are provisional until 2026
is complete. The public leaderboard is unchanged.
