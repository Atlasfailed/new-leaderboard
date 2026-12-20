# AllReasonNoLogic Leaderboard

A Cloudflare Pages site for the AllReasonNoLogic community, with channel links and embeds for the latest YouTube uploads and Twitch channel, as well as Sunday King of the Hill leaderboards for Beyond All Reason. The KOTH views are Kings, Peasants, Maps (win rate per map, setup scatter and win rate by team-size ratio) and Games (every game with a Kings win chance and replay link).

In Games, click Kings vs Peasants to sort by total player count, or Bonus to
sort by the Kings' handicap percentage. Click again to reverse the order.
Date restores chronological sorting (newest first by default). Sorting retains
the selected year and search; ties show newer games first.

Game days shows the published leaderboard games as daily timelines in
Australia/Sydney time (AEST/AEDT), newest first, with Kings/Peasants win colours.
Sessions run noon-to-noon so after-midnight games remain with the preceding
evening (`+1d`). The year selector uses the session date; date, map and player
searches retain the complete matching day. Only breaks of at least 45 minutes
are shaded, neutrally as breaks rather than evidence of missing games; shorter
intervals are left blank. Ends are estimated from start plus recorded duration,
not verified wall-clock finish times. Short/rejected games outside the published
leaderboard are not added. Expand each day's details for start times, maps,
teams, results and available replay links. This view uses the existing live
rankings data, not a manually embedded analysis snapshot.

Kings and Peasants also have a Map dropdown with just Claymore, Raptor Crater
and Throne, combining all numbered versions of each map into one leaderboard.
Counts include all versions for the selected year. All maps retains the
original ratings and includes every map, including the less-played maps.
Selecting a map starts independent role Elo at 1500 and recomputes Score,
experience, peaks, streaks, yearly carry-over and player histories using only
eligible games across all versions of that map. Original version names remain
visible in game histories. The global setup baseline and win-chance model
remain shared calibrations; they are not refitted to sparse map samples.
Different maps do not transfer player ratings or experience.
Map-specific experience deductions and yearly carry-over cap at 10 games for
Kings and 20 for Peasants, versus 30/50 for All maps. The scale denominators
remain 3 for Kings and 5 for Peasants; only the caps change, so the per-map
minimum deduction is larger. Elo and match-rating changes are unaffected.
The pipeline exports each map's score policy for matching browser decay.
The player search
filters names only; Maps, Games and Game days are not affected by this dropdown.
These tables and histories are rebuilt by the existing update action.
Native keyboard/mobile-accessible selects use the site's dark surfaces, muted
chevrons and cyan hover/focus borders; the open picker follows the browser/OS.

The YouTube embed uses the channel's uploads playlist, which lists the newest upload first. The Twitch player loads the channel and uses the current site hostname as its required `parent` parameter; streams appear in the player when the channel is live.

## How games are found

- Every Sunday since 2024-09-01 is scanned through `https://api.bar-rts.com/replays?date=YYYY-MM-DD`.
- A replay counts when it has two teams, no bots, an API game duration strictly longer than 10 minutes (`durationMs > 600000`), one winner, exactly one team with a handicap bonus (the Kings, not the larger team), and an organizer as player or spectator. Exactly 10:00 is excluded. The duration rule applies to new scans and cache-only rebuilds, before fitting models or calculating ratings and statistics; shorter cached records are preserved but not rated.
- Two manually approved one-off exceptions (`626d1e6b3a74dbfbcdcd630fdc1447bc` and `91be026be730f462ba29f038bc09e289`) have a 40% handicap on the smaller Kings team and a 5% or 20% handicap on one Peasant. These exceptions do not change the general classifier rule.
- Only compact per-game data is kept in `pipeline/reference/custom_games.json` (map, length, winner, bonus, players with country and OpenSkill). Rejected replay ids are kept too, so nothing is downloaded twice. Each run re-scans the last 14 days.
- Kings who stop playing at or before five minutes of simulation time are excluded
  from team calculations and receive no personal game or rating change.
  Becoming a spectator counts as stopping; a King who returns to play is
  counted again. Peasants are counted even if they leave early. This rule uses
  recording events, not the API roster or wall time, and also applies to
  historical games. If a team has no eligible players, the build fails rather
  than inventing a probability.
- Downloaded recordings are analyzed for new games. If the compact cache lacks
  participation analysis, run `python3 -m pipeline.replay_analysis` before
  building. The command resumes from saved progress and checks game IDs and
  rosters; locally imported games require their original recordings in
  `local replays/` with the recorded SHA-256 hash.

### Compact recording extracts

The analysis command also writes local-only JSON files to
`analysis/replay-dataset/data/extracts/`. Each is strictly under 500,000 bytes;
recordings are downloaded temporarily and discarded. The files retain
participation events, original player/team IDs and the latest available team
statistics plus periodic cumulative snapshots for metal, energy, damage and
units. Snapshot intervals start at one minute and double as needed to fit.
The `excluded_user_ids` field in the cache and extracts records qualifying
early leavers from either team; only those on the Kings team are actually
excluded from leaderboard calculations.
Missing team statistics remain `null`; the latest recorded sample need not be
the exact game-end value. Statistics are for engine teams, not necessarily
individual players. Chat and input-activity statistics are not included.
The `player_fields`, `event_fields` and `statistic_fields` arrays define the
compact rows; each team row contains its team ID, latest values and snapshots
(`frame` followed by statistic values). Time is in simulation frames at 30 fps.
Event packet IDs are `6` (player connected), `39` (player disconnected), and
`51` (team action). Disconnect parameters are `0` for connection loss, `1`
for a deliberate quit and `2` for a kick. Team actions are `1` giveaway, `2`
resign, `3` join team and `4` team death; for a giveaway `from_team`
identifies the team whose units were given away.
This local analysis output is not published with the leaderboard.
Use `python3 -m pipeline.replay_analysis --extract-missing` to generate extracts
missing locally for games whose participation has already been analyzed.

## Ratings

- Yearly Kings and Peasants tables include only players active in that year.
  Games, W-L, win rate, streak and Peak Score describe the selected year.
  Elo carries forward unchanged. Yearly Scores use recent effective role
  experience: games in the selected year keep full weight throughout that year.
  Only experience inherited on 1 January halves every 90 days:
  `E = min(role_cap, games_this_year + inherited * 2^(-days_since_Jan_1 / 90))`,
  with a cap of 30 for Kings and 50 for Peasants.
  The capped effective count at year-end becomes next year's inherited
  experience; skipped years continue to discount the inherited count.
  Completed years freeze the deduction at 31 December 23:59:59 UTC; the
  current year's Scores and ranks keep decaying in the browser (refreshed
  every minute), even without a data rebuild. All time uses cumulative
  role games with no decay.
  Yearly tables also show Starting Score (rating and inherited experience on
  1 January; 16.67 for a new player) and This Year's Change (current Score minus
  Starting Score). The change includes participation gains and inherited-experience
  decay as well as match results, so it is not the sum of game changes.
  These display-only columns are hidden in All time; ratings are unchanged.
  Yearly Peak Score and player history use decayed experience at each game;
  the table can be lower than the last game Score as inherited experience
  continues to decay. Current-year games never lose weight within that year.
  The latest available year (currently 2026) is selected by default.
  Every player-table column can be sorted in either direction using its header.
  The Player column shows a country flag (the AllReasonNoLogic logo when the
  country is unknown), and Games shows the record as `games (wins-losses)`.
- Elo, start 1500, one rating per role. K is 48 for a player's first 8 games in a role, then 24. Everyone on a team gets the same change.
- Rank is by Score = Elo - 2 x sigma, where sigma = 350 / sqrt(1 + min(experience, role_cap) / role_scale).
  Kings use cap 30 and scale 3; Peasants retain cap 50 and scale 5.
  Experience means cumulative role games for All time and the decaying effective
  count for year views. This is a participation heuristic, not calibrated statistical uncertainty.
  The Kings curve is compressed from the former 50-game cap and scale of 5:
  the initial deduction (16.67 displayed points) and minimum deduction
  (about 5.03) are unchanged, but the minimum is reached at 30 effective
  King games or 50 effective Peasant games. It does not taper to zero. Historical Scores, peaks and ranks
  are rebuilt under this policy; Elo and match-rating changes are unchanged.
- Player history separates **Match Rating Change** (the underlying Elo change),
  **Participation Gain** (deduction recovery from playing this game), and
  **Game Score Change** (their sum, relative to the already-decayed Score
  immediately before this game). Time-based decay is applied before the game,
  not charged to it. Yearly table Scores continue to decay between games.
  Wins gain match rating and losses lose it, even when the net Score moves
  the other way for losses during early participation recovery. Participation
  gains reconcile the two displayed changes
  after rounding to two decimals. The chart continues to show post-game Score.
  Game roster arrays store `[id, name, all_time_score, all_time_net_change,
  yearly_score, yearly_game_change, match_rating_change]` on the internal scale.
  `scoreDecay.maxGames` and `scoreDecay.gamesScale` are keyed by role so the
  browser uses the same policy as the pipeline.
  Historical chart points remain post-game Scores, so the gap between two
  points can include time-based decay and need not equal Game Score Change.
- The website displays Score and Peak Score on a BAR-like scale:
  `displayed_score = 50/3 + (Score - 800) / 42`, shown to two decimal places.
  The starting Score of 800 displays as 16.67; game changes are divided by 42
  without adding the starting offset. Tables, histories and charts all use
  this display scale. The display conversion itself does not change stored
  scores, ranking order, sorting, Elo updates or experience decay, including
  tie-breaks before display rounding.
  This is a cosmetic rescaling, not official BAR OpenSkill or a calibration
  of per-game changes against BAR.
- The expected result starts from a logistic fit on bonus and team-size ratio, shifted by the difference of the team average ratings.
- The Kings win chance on the Games view is a separate logistic fit on bonus, team-size ratio and the mean OpenSkill gap. Its walk-forward backtest accuracy is written to `model.backtest` and shown on the Games view. Both models use the eligible roster determined after the game, so these are retrospective calculations, not predictions available before the game started.

## Direct tab links

Each main tab is a real, copyable link:

- [Home](https://allreasonnologic-koth.pages.dev/#home)
- [Kings](https://allreasonnologic-koth.pages.dev/#kings)
- [Peasants](https://allreasonnologic-koth.pages.dev/#peasants)
- [Maps](https://allreasonnologic-koth.pages.dev/#maps)
- [Games](https://allreasonnologic-koth.pages.dev/#games)
- [Game days](https://allreasonnologic-koth.pages.dev/#game-days)

Selecting a tab updates the URL without reloading. Reloading, bookmarking,
sharing a link, opening a tab in a new browser tab, and Back/Forward navigation
retain the tab indicated by the URL. The bare website URL and unrecognized
fragments open Home. Year, map, search and table sorting remain in-page controls;
these links preserve only the selected main tab.

## Stream overlay (OBS)

Frozen all-time award badges appear beside players on the Kings and Peasants
leaderboards. They use the snapshot in `site/awards/snapshot.json`, not the live
rankings; peak awards use the all-time leaderboard's peak scores, and yearly
awards are not displayed. The
[all-time award overlay links](https://allreasonnologic-koth.pages.dev/awards/overlays.html)
show the same winners.

### Sharp rendering in OBS

OBS Browser Sources are rasterized at their configured Width/Height. Enlarging
a small source with scene transforms stretches those pixels and blurs the text.
Changing only the Browser Source dimensions adds empty space: these overlays
have fixed layout widths.

All overlays support `?scale=2` (or `&scale=2` when other options are present).
This uses browser layout zoom, not a CSS transform, so text, SVG icons, borders
and spacing render at twice their original size. The default is `scale=1`,
preserving existing layouts; numbers from 1 to 4 are accepted.
Multiply **both** Browser Source dimensions by the chosen scale:

| Overlay | Default source size | Source size with `scale=2` |
| --- | --- | --- |
| Top three | 720 x 220 | 1440 x 440 |
| Top three, stacked | 360 x 380 | 720 x 760 |
| Raptors / Throne / Claymore | 520 x 230 | 1040 x 460 |
| Compact map, stacked | 280 x 390 | 560 x 780 |
| Map champions | 840 x 170 | 1680 x 340 |
| Map champions, stacked | 300 x 420 | 600 x 840 |
| Sunday recap | 640 x 340 | 1280 x 680 |

For example, use
`https://allreasonnologic-koth.pages.dev/overlay-champions.html?scale=2`
at **1680 x 340**. In OBS:

1. Refresh the Browser Source cache after deployment.
2. Use **Transform > Reset Transform** to remove old enlargement. Keep the
   source at its rendered size for larger text, or reduce it to the desired
   scene size; never enlarge it beyond its source resolution.
3. If reducing it, select **Scale Filtering > Lanczos** on the source.
   Use whole-pixel positions and avoid an additional scaled parent group.
4. Check sharpness in a full-resolution recording/screenshot, not just a
   resized OBS preview. Output downscaling and stream compression can still
   soften very small text; increase the overlay's final displayed size if needed.

This does not make a raster logo higher resolution or override OBS transforms.

The transparent [top-three overlay](https://allreasonnologic-koth.pages.dev/overlay.html)
shows Kings and Peasants side by side, with gold/cyan accents and the same
Scores, yearly experience decay and tie-breaks as the website.
It defaults to the latest published year and All maps.

After deploying the site:

1. In OBS, add a **Browser Source** with URL
   `https://allreasonnologic-koth.pages.dev/overlay.html`.
2. Set **Width 720**, **Height 220**, and leave the background transparent.
3. Position the source over your gameplay. No StreamElements account, Twitch
   token, chroma key or extra backend is needed.

Options can be combined in the URL:

- `?layout=stacked`: vertically stacked cards; use **360 x 380** in OBS.
- `?period=all`: All time; `?period=2026`: a specific published year.
- `?map=Claymore`: map-specific rankings; also accepts `Raptor%20Crater` or `Throne`.
- Example: `overlay.html?layout=stacked&period=all&map=Throne`.

The overlay checks published rankings every 60 seconds (10-second timeout),
recalculates yearly decay, and gently highlights changed rows without reloading.
Names are safely rendered as text and long names are truncated, not wrapped.
Reduced-motion preferences disable animations.
Connection or invalid-data errors are logged and shown discreetly in the footer;
previously loaded rankings remain visible and automatic retries continue.
The footer shows the data publication time in UTC, not the last polling time.
It does not promise live match results: new games appear only after the data
update workflow publishes them. GitHub's Sunday schedule remains best-effort;
an external scheduler can dispatch that workflow more frequently.
Invalid year/map options show an error rather than silently displaying another table.

For a local preview, run `npm run dev` from this folder and open
`http://localhost:4174/overlay.html`. Test browser calculations and overlay behavior
with `node --test tests/app.test.cjs tests/overlay.test.cjs`.

### Compact map overlays

Three alternative overlays show the top three Kings and Peasants in one compact
panel, with a map-coloured header and transparent surroundings:

- [Raptors](https://allreasonnologic-koth.pages.dev/overlay-raptors.html): green;
  uses Raptor Crater rankings across all numbered versions.
- [Throne](https://allreasonnologic-koth.pages.dev/overlay-throne.html): violet.
- [Claymore](https://allreasonnologic-koth.pages.dev/overlay-claymore.html): amber.

After deploying, add any of these URLs as an OBS Browser Source at **520 x 230**.
For a narrow vertical panel, append `?layout=stacked` and use **280 x 390**.
They default to the latest published year; `?period=all` or `?period=2026`
can be combined with the layout option. Each page is tied to its named map;
a conflicting `map` query displays a configuration error.
Scores, polling, publication timestamps, error handling and reduced-motion
support are shared with the original overlay, which retains its existing design.
Preview locally using the same filenames at `http://localhost:4174/`.

### Map champions and Sunday recap

- [Map champions](https://allreasonnologic-koth.pages.dev/overlay-champions.html):
  three small map-coloured tiles, each showing its leading King and Peasant
  and their Scores. Use **840 x 170** in OBS, or append `?layout=stacked` for
  **300 x 420**. Defaults to the latest published year; supports `period=all`
  or a published year, including in combination with the stacked layout.
- [Sunday recap](https://allreasonnologic-koth.pages.dev/overlay-weekly-recap.html):
  use **640 x 340**. Shows the most recent completed Sunday session present
  in the published games, its actual date, game count and role win totals.
  Every game is included chronologically, with map, winning side, team sizes
  (Kings vs Peasants), and recorded duration in minutes:seconds.
  Five games appear per page; pages rotate every 12 seconds without animation.
  Uses the website's Sydney noon-to-noon session grouping, so games before
  Monday noon stay with Sunday. A session is considered completed after
  Monday noon Sydney time. The recap has a fixed layout and session date;
  `period`, `map` and non-default `layout` options display an error.

Both overlays use transparent backgrounds and the existing 60-second polling,
timeout, last-good-data preservation and publication timestamp. They show
published leaderboard games, not live results or unranked/rejected games.
If the latest Sunday is not yet published, the recap retains the latest
available completed session and labels its actual date; it does not claim
that old games are from last week. Empty sessions/rankings are shown explicitly.

## Independent website and rankings updates

The website and live data have separate publication paths:

```text
Mac -> GitHub main -> Deploy KOTH Website -> Cloudflare Pages (HTML/CSS/JS)
Scheduler -> Update KOTH Rankings Data -> Separate Pages data project (JSON)
Browser/OBS -> /data/rankings.json -> redirect -> data project /rankings/v1.json
```

The existing site and OBS URLs do not change. A static `_redirects` rule sends
rankings requests to `https://allreasonnologic-koth-data.pages.dev/rankings/v1.json`.
Both projects use Cloudflare Pages direct uploads: no R2, payment information,
Workers, Pages Functions or runtime credentials are required.
Rankings remain public, as on the original website.

- **Deploy KOTH Website** (`.github/workflows/koth-update-and-deploy.yml` in
  the repo root) runs on site/dependency changes and manually.
  It deploys the latest `main`, verifies that valid v1 data is available first,
  and never scans replays or publishes rankings.
- **Update KOTH Rankings Data** (`.github/workflows/koth-update-data.yml`)
  scans games, rebuilds and validates rankings, commits replay cache changes
  as before, and deploys changed data to the data project without deploying the website.
  It runs on pipeline/dependency/contract changes, manually, and Sundays at
  11:07, 11:27, 11:47 through 15:47, plus 16:07 in `Europe/Brussels`.
  This offsets the top of the hour but does not guarantee GitHub scheduling.
  A Pi/Home Assistant scheduler can dispatch this same workflow; it does not
  need website files or a Cloudflare token.
- Each path has its own concurrency group. Keep **one data publisher**: do
  not run direct Pi uploads alongside the workflow. Website and data updates
  can overlap safely because they cannot overwrite each other's output.

Both website and overlay poll every minute. Once data is loaded, a small HEAD
request checks its ETag; unchanged data is reused without a body download.
Changed data is fetched with browser-native HTTP revalidation.
This avoids re-downloading the roughly 10 MB JSON when unchanged even in OBS
browsers with limited caches. Simple GET/HEAD requests avoid custom cross-origin
request headers and preflight requests.
The data project's `_headers` allows public cross-origin GETs, exposes ETags,
and requires revalidation instead of serving an indefinitely cached snapshot.
Requests time out after
10 seconds; failures are logged and shown while last-good data remains visible.
Initial load failures retry too. Website updates preserve the selected tab,
year, map, search and sorting, and refresh an open player history.

Pages deployments switch a complete data snapshot, so readers do not see partial
uploads. The publisher validates before deploying, rejects older publications,
ignores generation-time and browser-recomputed yearly decay/rank changes, and includes the previous live snapshot at
`rankings/v1.previous.json` alongside `rankings/v1.json`.
Experience values tolerate only machine-precision solver noise between runners
(eight scaled floating-point epsilons); other published fields compare exactly.
It verifies the public JSON and CORS/cache headers after deployment.
Replay history remains backed up in Git. That previous snapshot is for recovery;
publish corrections with a fresh generation time rather than making browsers
accept an older publication. A failed deployment or verification fails the workflow.

Cloudflare's Free plan has limits, including a 25 MiB maximum per asset and
500 builds per month; review the [current Pages limits](https://developers.cloudflare.com/pages/platform/limits/)
for account-specific usage. The publisher rejects oversized JSON before deploying
and skips unchanged content. Data updates still use Pages deployments, but never
overwrite website files. This is isolation, not an unlimited streaming database.

### One-time setup and safe rollout (no billing activation)

1. Keep the existing GitHub Actions secrets **`CLOUDFLARE_API_TOKEN`**
   (Account / Cloudflare Pages / Edit) and **`CLOUDFLARE_ACCOUNT_ID`**.
   They must cover the account containing both projects.
   No R2 permissions, R2 keys or new secrets are needed.
   Never paste tokens into source code, issues or chat.
2. Ensure GitHub Actions can write repository contents (the data workflow
   commits the replay cache); branch protection must permit that bot update.
3. Push these changes to `main`, but **leave the repository variable
   `KOTH_DATA_READY` unset**. Both normal jobs are gated until enabled, so the
   existing live deployment stays intact during setup.
4. Run **Update KOTH Rankings Data** manually with **bootstrap = true** and
   wait for success. This creates the **`allreasonnologic-koth-data`**
   Pages Direct Upload project if it does not exist (no billing or R2 activation),
   then publishes a fresh scan while the existing site
   still serves its bundled rankings:

   ```bash
   gh workflow run koth-update-data.yml --repo Atlasfailed/new-leaderboard -f bootstrap=true
   ```

5. Once the bootstrap run succeeds, set the Actions repository variable
   **`KOTH_DATA_READY`** to **`true`** and run the website deployment:

   ```bash
   gh variable set KOTH_DATA_READY --repo Atlasfailed/new-leaderboard --body true
   gh workflow run koth-update-and-deploy.yml --repo Atlasfailed/new-leaderboard
   ```

6. Verify `https://allreasonnologic-koth.pages.dev/data/rankings.json` redirects
   to the data project, whose response has `Access-Control-Allow-Origin: *`,
   `Access-Control-Expose-Headers: ETag, X-KOTH-Schema-Version`, an ETag,
   `X-KOTH-Schema-Version: 1`, and a revalidating `Cache-Control`.
   Verify website/overlay loading and conditional **304** responses.

Data failures do not silently fall back to a bundled, outdated file. The website
deployment preflight prevents switching before the data project is ready.
Do not delete the data project while troubleshooting. If it becomes unavailable,
existing browser sessions retain last-good data; new sessions show the error
and retry automatically. Previous Pages deployments also remain available for
inspection and recovery.

Schema v1 is additive to the existing JSON format (`schemaVersion: 1`).
Local generated files without that field remain supported. Unsupported future
versions are rejected. Breaking changes require a new versioned object and a
coordinated consumer/function rollout; do not overwrite v1 with a new schema.

After rollout, externally trigger data updates without redeploying the site:

```bash
gh workflow run koth-update-data.yml --repo Atlasfailed/new-leaderboard
```

This separation removes deployment conflicts, not GitHub runner delays. Direct
Pi processing would be a separate later change.

### Home Assistant scheduler on the Pi 5

[home_assistant/koth_updates.yaml](home_assistant/koth_updates.yaml) is a
standalone Home Assistant package. It does not touch the separate Pi 4 music
system. It checks every five minutes on Sunday, 11:00 up to (not including)
17:00, plus startup/automation reload within that window. Configure Home
Assistant's time zone as **Europe/Brussels** before enabling it.
GitHub's existing best-effort schedule remains a fallback.

1. As **Atlasfailed**, create a fine-grained GitHub personal access token,
   resource owner **Atlasfailed**, restricted to **new-leaderboard**, with
   **Actions: Read and write**. Set an appropriate expiry and renew it before
   expiry. It needs no Contents write or Cloudflare permissions.
2. Privately add `koth_github_authorization` to Home Assistant's
   `/config/secrets.yaml`, with a quoted value containing the word `Bearer`,
   one space, and the token. Include both opening and closing quotes.
   Never paste the token into chat, repository files or automation YAML.
   Protect Home Assistant backups, which may contain secrets.
3. Copy the package to `/config/packages/koth_updates.yaml`. If not already
   enabled, merge `packages: !include_dir_named packages` into the existing
   `homeassistant:` section of `/config/configuration.yaml`; do not replace
   existing packages or create duplicate keys.
4. Check configuration before loading. A first installation may need a Home
   Assistant restart to register `rest_command`/`script`; do not restart other
   Pi services. Later changes can use the appropriate integration reloads.
5. Run **KOTH - request rankings update** manually once, even outside the
   Sunday window. Verify a new **Update KOTH Rankings Data** run on GitHub.
   Check its conclusion separately: HTTP 204 confirms dispatch, not successful
   processing or publication. An active run is deliberately skipped.
6. Enable **KOTH - Sunday rankings scheduler** and verify its next trace.
   Disable that automation to pause polling; manual requests still work.

Only small GitHub API requests run on the Pi 5; computation stays on GitHub.
Lookup/dispatch errors create a persistent Home Assistant notification and an
error trace; no unchecked dispatch is attempted after a failed lookup.
Notifications clear after a confirmed dispatch. A timed-out POST may have
reached GitHub, so the next check looks for active runs before retrying.
The active-run check is best effort, not an atomic lock with GitHub's scheduler;
the workflow's concurrency group remains the final overlap protection.
No catch-up burst is sent for checks missed while Home Assistant is offline.

## Local use

```bash
python -m pip install -r requirements.txt
npm run scan   # scan for new games and rebuild site/data/rankings.json
npm run data   # rebuild from the cache only
npm run dev    # http://localhost:4174
npm test       # JS tests; generate local data first
```

The Python static server reads locally generated `site/data/rankings.json`;
it ignores `_redirects` and requires no Cloudflare credentials.
Remote data publication is explicit: `npm run publish-data` requires Cloudflare
Pages credentials and the single-writer rule. No website deployment is performed.

### Checking player-submitted local replays

Local `.sdfz` recordings can supply the same compact game data as the replay API.
Use the read-only inspector from this directory:

```bash
npm ci
npm run inspect-replay -- "local replays/game.sdfz"
npm run inspect-replay -- "local replays/game.sdfz" --compare-api
```

The inspector uses [BAR's demo-parser](https://github.com/beyond-all-reason/demo-parser),
then the existing KOTH classifier. It prints the game ID, compact game record,
local cache status, and (with `--compare-api`) differing compact field names.
An empty `api_differences` list means an exact match, including player order,
account IDs, names, countries and OpenSkill. API comparison requires the game
to exist on the API; omit that flag for missing games. Differences cause a
nonzero exit status. Neither command changes the cache or rankings.

The supplied `2026-11-01_13-45-40-027_Raptor_Crater_V2_2026.07.04.sdfz`
was verified against API game `8442e76abab6d5932806d2405379b7ae`: all seven
compact fields matched exactly (9 Kings, 83 Peasants, 55% Kings bonus,
Peasants win, 1,965,600 ms). The checked-in cache at verification only reached
2026-10-25, so it did not yet contain this game.

Ask players for an unmodified recording kept through the end of the game.
The inspector requires game-start and game-over packets and unique BAR account
IDs for all players; incomplete recordings are not assigned an inferred result.
It reads both `STARTPLAYING` and `GAMEOVER`: filtering to only `GAMEOVER`
produces zero duration in parser 5.15.1, while header-only parsing uses a
different wall-clock duration (2,282,000 ms in the sample).

### Importing validated local replays

Inspection remains read-only by default. To explicitly import one or more files:

```bash
npm run inspect-replay -- --import "local replays/game-one.sdfz" "local replays/game-two.sdfz"
npm run data
```

Imports require complete start/game-over packets, one winner, valid unique
account IDs, and the same KOTH eligibility rules (including duration strictly
over 10 minutes). Each ID is checked against the live replay API. A 404 allows
a local-only import; other HTTP failures stop the import. Existing API records
must match the local compact record exactly. Existing cache IDs are not duplicated
or overwritten if they disagree. Previously rejected IDs require an explicit
`--allow-rejected` after review.

The entire file batch is validated before saving. Imports preserve scan metadata
and store the source filename, SHA-256 hash and API availability inside the game
record. API-missing games leave the Replay cell empty in both Games and player
histories rather than showing a broken Watch link. Reimporting a matching local game after it
appears on the API enables its Watch link. Rebuilds and automatic cache refreshes
retain imported records; the recordings themselves are not published.

This validates recording structure, not authenticity or the fairness of a result.
Player-controlled or disputed submissions still need independent review.
