(function exposeAwards(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Awards = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function awardsFactory() {
  "use strict";

  const ROLES = [
    { id: "kings", label: "Kings" },
    { id: "peasants", label: "Peasants" },
  ];
  const POSITIONS = ["1st", "2nd", "3rd"];
  const AWARD_YEAR = "2026";
  const AWARD_TYPES = [
    {
      id: "leaderboard_rank",
      label: "Leaderboard Position",
      period: "year",
      description: "Top-three placement on the final leaderboard.",
      value: row => row.rank,
      format: value => `Rank #${value}`,
    },
    {
      id: "year_change",
      label: "Yearly Score Change",
      period: "year",
      description: "Largest positive Score gain during the awarded year.",
      value: row => row.score - row.starting_score,
      format: value => `${value >= 0 ? "+" : ""}${value.toFixed(1)} Score`,
    },
    {
      id: "peak_score",
      label: "Peak Score",
      period: "year",
      description: "Highest post-game Score reached on this map during the awarded year.",
      value: row => row.peak,
      format: value => `${value.toFixed(1)} Peak`,
    },
    {
      id: "games_played",
      label: "Most Games Played",
      period: "year",
      description: "Highest number of accepted games played on this map during the awarded year.",
      value: row => row.games,
      format: value => `${value} Games`,
    },
  ];

  function compareRows(type) {
    return (left, right) =>
      (type.id === "leaderboard_rank"
        ? type.value(left) - type.value(right)
        : type.value(right) - type.value(left))
      || right.games - left.games
      || left.name.localeCompare(right.name, "en", { sensitivity: "base" });
  }

  function buildAwards(data) {
    if (!data || !data.mapRankings || !Array.isArray(data.periods)) {
      throw new Error("Invalid rankings payload.");
    }
    const year = AWARD_YEAR;
    if (!data.periods.some(period => period.id === year)) {
      throw new Error(`The ${year} award period is unavailable.`);
    }
    const completedYears = data.periods
      .map(period => period.id)
      .filter(id => /^\d{4}$/.test(id) && id <= year)
      .sort();
    const awards = [];
    const awardKinds = [
      ...AWARD_TYPES.map(type => ({ ...type, periodLabel: year, periodId: year })),
      {
        id: "peak_score",
        label: "All-Time Peak Score",
        period: "completed",
        periodLabel: "All Time",
        periodId: "all_time",
        description: `Highest post-game Score reached through ${year}.`,
        value: row => row.peak,
        format: value => `${value.toFixed(1)} Peak`,
      },
      {
        id: "games_played",
        label: "All-Time Most Games Played",
        period: "completed",
        periodLabel: "All Time",
        periodId: "all_time",
        description: `Highest number of accepted games played through ${year}.`,
        value: row => row.games,
        format: value => `${value} Games`,
      },
    ];
    const scopes = [
      ["All Maps", data],
      ...Object.entries(data.mapRankings).sort(([left], [right]) => left.localeCompare(right)),
    ];
    for (const [map, scope] of scopes) {
      for (const role of ROLES) {
        for (const type of awardKinds) {
          const rows = type.period === "year"
            ? scope.rankings?.[role.id]?.[year]
            : cumulativeRows(scope.rankings?.[role.id], completedYears);
          if (!Array.isArray(rows)) {
            throw new Error(`Missing ${role.id} ${type.periodLabel} rankings for ${map}.`);
          }
          rows
            .filter(row => type.id !== "year_change" || Number.isFinite(row.starting_score))
            .filter(row => type.id !== "year_change" || type.value(row) > 0)
            .slice()
            .sort(compareRows(type))
            .slice(0, 3)
            .forEach((player, index) => {
              const position = index + 1;
              awards.push({
                id: `${role.id}_${map}_${type.id}_${type.periodId}_${position}`,
                role: role.id,
                roleLabel: role.label,
                map,
                type: type.id,
                typeLabel: type.label,
                description: type.description,
                period: type.periodId,
                periodLabel: type.periodLabel,
                position,
                positionLabel: `${POSITIONS[index]} Place`,
                title: `${POSITIONS[index]} Place - ${map} - ${type.periodLabel}`,
                player: { ...player },
                value: type.value(player),
                metricLabel: type.format(type.value(player)),
              });
            });
        }
      }
    }
    return awards;
  }

  function cumulativeRows(rankingsByPeriod, years) {
    if (!rankingsByPeriod) return null;
    const players = new Map();
    for (const year of years) {
      const rows = rankingsByPeriod[year];
      if (!Array.isArray(rows)) continue;
      for (const row of rows) {
        const current = players.get(row.user_id) || { ...row, games: 0, wins: 0, losses: 0, peak: -Infinity };
        current.games += row.games;
        current.wins += row.wins;
        current.losses += row.losses;
        current.peak = Math.max(current.peak, row.peak);
        current.name = row.name;
        current.country = row.country;
        players.set(row.user_id, current);
      }
    }
    return [...players.values()];
  }

  function awardsByPlayer(awards) {
    const players = new Map();
    for (const award of awards) {
      const key = `${award.role}:${award.player.user_id}`;
      if (!players.has(key)) {
        players.set(key, []);
      }
      players.get(key).push(award);
    }
    for (const playerAwards of players.values()) {
      playerAwards.sort((left, right) =>
        Number(right.map === "All Maps") - Number(left.map === "All Maps")
        || (left.period === AWARD_YEAR ? -1 : 1) - (right.period === AWARD_YEAR ? -1 : 1)
        || left.position - right.position
        || left.type.localeCompare(right.type)
        || left.map.localeCompare(right.map));
    }
    return players;
  }

  return { AWARD_TYPES, AWARD_YEAR, ROLES, awardsByPlayer, buildAwards, cumulativeRows };
});
