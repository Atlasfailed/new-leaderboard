# KOTH leaderboard badge preview

## Award dimensions

- Division: Kings and Peasants
- Scope: All Maps, Claymore, Throne, and Raptor Crater
- Placement: 1st, 2nd, and 3rd

## Frozen test awards

- **All-Time Peak Score**: highest post-game Score on the all-time leaderboard.
- **All-Time Most Games Played**: accepted games summed through 2026.

The test page shows only these all-time awards, using games started through
6 December 2026, 23:59 UTC. `snapshot.json` freezes the winners and values;
subsequent updates to the leaderboard do not change the badges. The snapshot
was generated from the live rankings published on 6 December at 14:15:44 UTC.
The replay API was checked for additional qualifying games on 6 December.
This is not a year-end 2026 snapshot.

Badge titles use the plain format:

`1st Place - Raptor Crater - All Time`

The preview intentionally does not include Clean Sheet badges or custom lore names.

No later games or 2027 data are used in the frozen award set.

## Stream overlays

Open `analysis/awards/overlays.html` on the test site for separate Peak Score
and Most Games Played links for All Maps and each map. Each overlay shows the
top three Kings and Peasants from the same frozen snapshot as the badges.
Each winner row includes its matching placement, role, map and metric badge.
Peak values use the same display scale and two-decimal formatting as the
leaderboard. The underlying frozen award rankings and values are unchanged.
Use a transparent OBS Browser Source at 720 x 220. Append `&layout=stacked`
for 360 x 380, or `&scale=2` and double both dimensions.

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

The local leaderboard reads `site/data/rankings.json`. The separate online
preview redirects that path to the same live rankings data as the public
leaderboard. Both read badges from the frozen `snapshot.json`. The online URL
is unlisted, not access-protected. The public leaderboard is unchanged.
