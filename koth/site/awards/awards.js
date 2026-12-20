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
  function formatAwardValue(award, formatScore) {
    return award.type === "peak_score" ? formatScore(award.value) : String(award.value);
  }

  function badgeSvg(award) {
    const escapeText = value => String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[character]);
    const mapShapes = {
      "All Maps": '<circle cx="-20" r="13" class="map-ring"/><circle cx="20" r="13" class="map-ring"/><circle cy="-20" r="13" class="map-ring"/><circle r="5" class="map-core"/>',
      Claymore: '<circle r="29" class="map-ring"/><circle r="19" class="map-core"/><path d="M-11-11 11 11M-11 11 11-11"/>',
      "Raptor Crater": '<circle r="31" class="map-ring dashed"/><circle r="21" class="map-ring"/><circle r="11" class="map-core"/>',
      Throne: '<path d="M0-29 23 19-23 19Z" class="map-core"/><path d="M-18 8H18M-10-5H10"/>',
    };
    const typeShapes = {
      leaderboard_rank: '<path class="type-mark" d="M-15 17V5h30v12M-11 5-17-14h34L11 5"/><circle r="7" class="type-core"/>',
      year_change: '<path class="type-mark filled" d="M-15 15 0-18 15 15H5v13h-10V15Z"/>',
      peak_score: '<path class="type-mark filled" d="M-14-18H14v11C14 7 7 14 0 14S-14 7-14-7Z"/><path class="type-mark" d="M-14-13c-9 0-10 13 0 17m28-17c9 0 10 13 0 17M0 14v11m-9 0H9"/>',
      games_played: '<path class="type-mark" d="M-19-19 19 19M19-19-19 19"/><circle r="8" class="type-core"/>',
    };
    const medal = { 1: "gold", 2: "silver", 3: "bronze" }[award.position];
    const division = award.role === "kings" ? "crown" : "jester";
    return `<svg viewBox="0 0 240 276" class="badge-svg badge-${medal}" role="img" aria-label="${escapeText(award.title)}">
      <path class="badge-glow" d="M120 16 198 48v86c0 50-78 94-78 94s-78-44-78-94V48Z"/>
      <path class="badge-frame" fill="none" d="M120 23 190 51v81c0 45-70 84-70 84s-70-39-70-84V51Z"/>
      <path class="badge-face" d="M120 32 181 58v71c0 37-61 74-61 74s-61-37-61-74V58Z"/>
      <g class="map-emblem" transform="translate(120 119)">
        <circle r="44" class="map-lens"/>
        ${mapShapes[award.map] || mapShapes.Claymore}
        ${typeShapes[award.type]}
      </g>
      <g class="topper topper-${division}" transform="translate(120 32)">
        ${division === "crown"
          ? '<path d="M-29 8-35-14-16-4 0-25 16-4 35-14 29 8Z"/><rect x="-27" y="5" width="54" height="6" rx="2"/>'
          : '<path d="M-26 8Q-33-9-41-6Q-29-2-20 0Q-10-25 0-25Q10-25 20 0Q29-2 41-6Q33-9 26 8Z"/><rect x="-26" y="5" width="52" height="6" rx="2"/>'}
      </g>
      <g class="banner" transform="translate(120 224)">
        <path d="M-67-4-57-12H57l10 8-7 18H-60Z"/>
        <text text-anchor="middle" y="5">${escapeText(award.periodLabel)}</text>
      </g>
    </svg>`;
  }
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
            : type.id === "peak_score"
              ? scope.rankings?.[role.id]?.all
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

  return { AWARD_TYPES, AWARD_YEAR, ROLES, awardsByPlayer, badgeSvg, buildAwards, cumulativeRows, formatAwardValue };
});
