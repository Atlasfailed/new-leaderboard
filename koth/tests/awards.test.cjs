const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const { awardsByPlayer } = require("../site/awards/awards.js");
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
