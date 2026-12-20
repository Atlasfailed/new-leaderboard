const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const { AWARD_TYPES, AWARD_YEAR, awardsByPlayer, buildAwards, cumulativeRows, formatAwardValue } = require("../analysis/awards/awards.js");
const { awardOverlayView } = require("../analysis/awards/overlay.js");
const vm = require("node:vm");

const rankings = JSON.parse(readFileSync(`${__dirname}/../site/data/rankings.json`, "utf8"));

test("award types exclude Clean Sheet and custom lore names", () => {
  assert.deepEqual(AWARD_TYPES.map(type => type.id), [
    "leaderboard_rank", "year_change", "peak_score", "games_played",
  ]);
  assert.ok(AWARD_TYPES.every(type => !/clean|aegis|ascendant|zenith/i.test(`${type.label} ${type.description}`)));
});

test("awards use three placements for every role, map and supported type", () => {
  const awards = buildAwards(rankings);
  const maps = ["All Maps", ...Object.keys(rankings.mapRankings)];
  assert.equal(awards.length, maps.length * 2 * 3 * 6);
  for (const map of maps) {
    for (const role of ["kings", "peasants"]) {
      for (const type of AWARD_TYPES) {
        const group = awards.filter(award =>
          award.map === map && award.role === role && award.type === type.id && award.period === AWARD_YEAR);
        assert.deepEqual(group.map(award => award.position), [1, 2, 3]);
        assert.deepEqual(
          group.map(award => award.value),
          group.map(award => award.value).sort((a, b) =>
            type.id === "leaderboard_rank" ? a - b : b - a),
        );
      }
      for (const type of ["peak_score", "games_played"]) {
        const group = awards.filter(award =>
          award.map === map && award.role === role && award.type === type
          && award.period === "all_time");
        assert.deepEqual(group.map(award => award.position), [1, 2, 3]);
      }
    }
  }
});

test("award names use placement, map and period without custom titles", () => {
  const awards = buildAwards(rankings);
  const peak = awards.find(award =>
    award.map === "Raptor Crater" && award.type === "peak_score"
    && award.period === "all_time" && award.position === 1);
  assert.equal(peak.title, "1st Place - Raptor Crater - All Time");
  assert.equal(peak.period, "all_time");
  const yearly = awards.find(award => award.map === "Claymore" && award.type === "year_change");
  assert.equal(yearly.period, "2026");
  assert.equal(yearly.title, "1st Place - Claymore - 2026");
  assert.ok(yearly.value > 0);
  assert.ok(awards.some(award =>
    award.map === "All Maps" && award.type === "year_change" && award.period === "2026"));
});

test("year change awards sort by score gain, not leaderboard rank", () => {
  const awards = buildAwards(rankings);
  const raptorKings = awards.filter(award =>
    award.map === "Raptor Crater" && award.role === "kings" && award.type === "year_change");
  const expected = rankings.mapRankings["Raptor Crater"].rankings.kings["2026"]
    .map(row => ({ name: row.name, change: row.score - row.starting_score }))
    .filter(row => row.change > 0)
    .sort((left, right) => right.change - left.change || right.games - left.games);
  assert.deepEqual(raptorKings.map(award => award.player.name), expected.slice(0, 3).map(row => row.name));
});

test("players ranked first in a division receive the corresponding placement badge", () => {
  const awards = buildAwards(rankings);
  const firstPlayer = rankings.rankings.peasants["2026"].find(row => row.rank === 1);
  assert.ok(firstPlayer);
  const placement = awards.find(award =>
    award.player.user_id === firstPlayer.user_id
    && award.role === "peasants"
    && award.map === "All Maps"
    && award.type === "leaderboard_rank"
    && award.period === "2026");
  assert.ok(placement);
  assert.equal(placement.position, 1);
  assert.equal(placement.positionLabel, "1st Place");
  assert.equal(placement.metricLabel, "Rank #1");
});

test("completed-year awards ignore additional yearly periods", () => {
  const scope = rankings.mapRankings["Claymore"].rankings.kings;
  const completed = cumulativeRows(scope, ["2024", "2025", "2026"]);
  const twig = completed.find(row => row.name === "Twig");
  assert.equal(twig.games,
    scope["2024"].find(row => row.name === "Twig").games
    + scope["2025"].find(row => row.name === "Twig").games
    + scope["2026"].find(row => row.name === "Twig").games);
  const future = structuredClone(rankings);
  future.periods.unshift({ id: "2027", label: "2027" });
  for (const role of ["kings", "peasants"]) {
    future.rankings[role]["2027"] = future.rankings[role]["2026"].map((row, index) => ({
      ...row,
      rank: index + 1,
      games: 10_000 + index,
      wins: 10_000 + index,
      losses: 0,
      peak: 100_000 + index,
      score: 100_000 + index,
      starting_score: 0,
    }));
  }
  for (const mapScope of Object.values(future.mapRankings)) {
    for (const role of ["kings", "peasants"]) {
      mapScope.rankings[role]["2027"] = mapScope.rankings[role]["2026"].map((row, index) => ({
        ...row,
        rank: index + 1,
        games: 10_000 + index,
        wins: 10_000 + index,
        losses: 0,
        peak: 100_000 + index,
        score: 100_000 + index,
        starting_score: 0,
      }));
    }
  }
  const completedAwards = buildAwards(rankings).filter(award => award.period !== "2027");
  const futureAwards = buildAwards(future).filter(award => award.period !== "2027");
  assert.deepEqual(futureAwards, completedAwards);
});

test("all-time peak awards use all-time scores, not the highest yearly score", () => {
  const yearly = [
    { user_id: 1, name: "First", rank: 1, score: 100, peak: 100, games: 5, wins: 3, losses: 2, starting_score: 90 },
    { user_id: 2, name: "Second", rank: 2, score: 90, peak: 90, games: 4, wins: 2, losses: 2, starting_score: 80 },
  ];
  const all = [{ ...yearly[0], peak: 110 }, { ...yearly[1], peak: 120 }];
  const scopes = Object.fromEntries(["kings", "peasants"].map(role => [role, { "2026": yearly, all }]));
  const data = { periods: [{ id: "2026" }], rankings: scopes, mapRankings: {} };
  const peak = buildAwards(data).filter(award =>
    award.role === "peasants" && award.type === "peak_score" && award.period === "all_time");
  assert.deepEqual(peak.map(award => [award.player.name, award.value]), [["Second", 120], ["First", 110]]);
});

test("HotPotato holds the frozen Raptor Crater Peasants bronze peak award", () => {
  const snapshot = JSON.parse(readFileSync(`${__dirname}/../analysis/awards/snapshot.json`, "utf8"));
  const bronze = snapshot.awards.find(award =>
    award.map === "Raptor Crater" && award.role === "peasants"
    && award.type === "peak_score" && award.position === 3);
  assert.equal(bronze.player.user_id, 105750);
  assert.equal(bronze.value, 1342.7);
});

test("badges are indexed per role and player for compact leaderboard previews", () => {
  const awards = buildAwards(rankings);
  const byPlayer = awardsByPlayer(awards);
  const award = awards[0];
  const playerAwards = byPlayer.get(`${award.role}:${award.player.user_id}`);
  assert.ok(playerAwards.length >= 1);
  assert.ok(playerAwards.every(item =>
    item.role === award.role && item.player.user_id === award.player.user_id));
  const firstSpecificMap = playerAwards.findIndex(item => item.map !== "All Maps");
  if (firstSpecificMap >= 0) {
    assert.ok(playerAwards.slice(0, firstSpecificMap).every(item => item.map === "All Maps"));
  }
});

test("frozen launch snapshot contains all-time awards only", () => {
  const snapshot = JSON.parse(readFileSync(`${__dirname}/../analysis/awards/snapshot.json`, "utf8"));
  assert.equal(snapshot.cutoff, "2026-12-06T23:59:59Z");
  assert.ok(Date.parse(snapshot.sourceGeneratedAt) <= Date.parse(snapshot.cutoff));
  assert.equal(snapshot.awards.length, 48);
  assert.deepEqual([...new Set(snapshot.awards.map(award => award.type))].sort(), ["games_played", "peak_score"]);
  assert.ok(snapshot.awards.every(award =>
    award.period === "all_time" && award.player.user_id && Number.isFinite(award.value)));
  const groups = new Map();
  for (const award of snapshot.awards) {
    const key = `${award.map}:${award.role}:${award.type}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(award.position);
  }
  assert.equal(groups.size, 16);
  assert.ok([...groups.values()].every(positions => positions.join(",") === "1,2,3"));
});

test("peak awards use leaderboard score formatting while game counts stay unchanged", () => {
  const ratings = vm.createContext({});
  vm.runInContext(readFileSync(`${__dirname}/../site/assets/ratings.js`, "utf8"), ratings);
  const formatScore = vm.runInContext("formatScore", ratings);
  assert.equal(formatAwardValue({ type: "peak_score", value: 1696.7 }, formatScore), "38.02");
  assert.equal(formatAwardValue({ type: "games_played", value: 105 }, formatScore), "105");
});

test("award overlays show the frozen top three for both roles in each category and map", () => {
  const snapshot = JSON.parse(readFileSync(`${__dirname}/../analysis/awards/snapshot.json`, "utf8"));
  for (const map of ["All Maps", "Claymore", "Raptor Crater", "Throne"]) {
    for (const category of ["peak_score", "games_played"]) {
      const query = new URLSearchParams({ map, category, layout: "stacked", scale: "2" });
      const view = awardOverlayView(snapshot, `?${query}`);
      assert.equal(view.layout, "stacked");
      assert.equal(view.scale, 2);
      for (const role of ["kings", "peasants"]) {
        assert.deepEqual(view.players[role], snapshot.awards.filter(award =>
          award.map === map && award.type === category && award.role === role && award.period === "all_time"));
        assert.deepEqual(view.players[role].map(award => award.position), [1, 2, 3]);
      }
    }
  }
  assert.throws(() => awardOverlayView(snapshot, "?category=unknown"), /category/);
  assert.throws(() => awardOverlayView(snapshot, "?map=unknown"), /awards/);
  assert.throws(() => awardOverlayView(snapshot, "?scale=5"), /Scale/);
  assert.throws(() => awardOverlayView({ ...snapshot, awards: [] }, ""), /awards/);
});
