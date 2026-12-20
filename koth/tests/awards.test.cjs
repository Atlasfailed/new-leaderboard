const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const { awardsByPlayer, buildAwards } = require("../site/awards/awards.js");
const { awardOverlayView } = require("../site/awards/overlay.js");

const snapshot = JSON.parse(readFileSync(`${__dirname}/../site/awards/snapshot.json`, "utf8"));

test("the published badges contain only the frozen all-time winners", () => {
  assert.equal(snapshot.cutoff, "2026-12-06T23:59:59Z");
  assert.ok(Date.parse(snapshot.sourceGeneratedAt) <= Date.parse(snapshot.cutoff));
  assert.equal(snapshot.awards.length, 48);
  assert.ok(snapshot.awards.every(award => award.period === "all_time"));
  assert.deepEqual([...new Set(snapshot.awards.map(award => award.type))].sort(),
    ["games_played", "peak_score"]);
  const byPlayer = awardsByPlayer(snapshot.awards);
  for (const award of snapshot.awards) {
    assert.ok(byPlayer.get(`${award.role}:${award.player.user_id}`).includes(award));
  }
});

test("each award overlay shows the frozen top three for both roles", () => {
  for (const map of ["All Maps", "Claymore", "Raptor Crater", "Throne"]) {
    for (const category of ["peak_score", "games_played"]) {
      const query = new URLSearchParams({ map, category });
      const view = awardOverlayView(snapshot, `?${query}`);
      for (const role of ["kings", "peasants"]) {
        assert.deepEqual(view.players[role].map(award => award.position), [1, 2, 3]);
        assert.ok(view.players[role].every(award =>
          award.map === map && award.type === category && award.role === role
          && award.period === "all_time"));
      }
    }
  }
});

test("all-time peak awards use all-time scores, not the highest yearly score", () => {
  const yearly = [
    { user_id: 1, name: "First", rank: 1, score: 100, peak: 100, games: 5, wins: 3, losses: 2, starting_score: 90 },
    { user_id: 2, name: "Second", rank: 2, score: 90, peak: 90, games: 4, wins: 2, losses: 2, starting_score: 80 },
  ];
  const all = [
    { ...yearly[0], peak: 110 },
    { ...yearly[1], peak: 120 },
  ];
  const rankings = Object.fromEntries(["kings", "peasants"].map(role => [role, { "2026": yearly, all }]));
  const data = { periods: [{ id: "2026" }], rankings, mapRankings: {} };
  const awards = buildAwards(data);
  const peak = awards.filter(award =>
    award.role === "peasants" && award.type === "peak_score" && award.period === "all_time");
  assert.deepEqual(peak.map(award => [award.player.name, award.value]), [["Second", 120], ["First", 110]]);
  delete data.rankings.peasants.all;
  assert.throws(() => buildAwards(data), /Missing peasants All Time rankings/);
});

test("HotPotato holds the frozen Raptor Crater Peasants bronze peak award", () => {
  const bronze = snapshot.awards.find(award =>
    award.map === "Raptor Crater" && award.role === "peasants"
    && award.type === "peak_score" && award.position === 3);
  assert.equal(bronze.player.user_id, 105750);
  assert.equal(bronze.value, 1342.7);
});
