"use strict";

function awardOverlayView(snapshot, search) {
  const params = new URLSearchParams(search);
  const category = params.get("category") || "peak_score";
  const labels = { peak_score: "Peak Score", games_played: "Games" };
  if (!Object.hasOwn(labels, category)) throw new Error("Unknown award category.");
  const map = params.get("map") || "All Maps";
  const layout = params.get("layout") || "side-by-side";
  if (!["side-by-side", "stacked"].includes(layout)) throw new Error("Unknown layout.");
  const scale = Number(params.get("scale") ?? "1");
  if (!Number.isFinite(scale) || scale < 1 || scale > 4) throw new Error("Scale must be from 1 to 4.");
  if (!Array.isArray(snapshot?.awards) || !Number.isFinite(Date.parse(snapshot.cutoff))) {
    throw new Error("Invalid awards snapshot.");
  }
  const players = {};
  for (const role of ["kings", "peasants"]) {
    const rows = snapshot.awards.filter(award =>
      award.map === map && award.role === role && award.type === category && award.period === "all_time"
    ).sort((left, right) => left.position - right.position);
    if (rows.length !== 3 || rows.some((row, index) =>
      row.position !== index + 1 || typeof row.player?.name !== "string" || !Number.isFinite(row.value))) {
      throw new Error(`Missing or invalid ${role} awards for ${map}.`);
    }
    players[role] = rows;
  }
  return { category, label: labels[category], map, layout, scale, players, cutoff: snapshot.cutoff };
}

if (typeof module !== "undefined" && module.exports) module.exports = { awardOverlayView };

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", async () => {
    const status = document.getElementById("status");
    try {
      const response = await fetch("snapshot.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const view = awardOverlayView(await response.json(), window.location.search);
      const overlay = document.getElementById("overlay");
      overlay.classList.toggle("stacked", view.layout === "stacked");
      overlay.style.zoom = view.scale;
      document.getElementById("scope").textContent = `All Time / ${view.map} / ${view.label}`;
      document.querySelectorAll(".metric").forEach(element => { element.textContent = view.label; });
      for (const role of ["kings", "peasants"]) {
        const list = document.getElementById(role);
        for (const award of view.players[role]) {
          const item = document.createElement("li");
          item.className = "player";
          const rank = document.createElement("span");
          rank.className = "rank";
          rank.textContent = award.position;
          item.append(rank);
          const badge = document.createElement("span");
          badge.innerHTML = Awards.badgeSvg(award);
          item.append(badge);
          for (const [className, value] of [
            ["name", award.player.name],
            ["score", view.category === "peak_score" ? award.value.toFixed(1) : award.value],
          ]) {
            const span = document.createElement("span");
            span.className = className;
            span.textContent = value;
            if (className === "name") span.title = value;
            item.append(span);
          }
          list.append(item);
        }
      }
      status.textContent = `Frozen through ${new Date(view.cutoff).toISOString().slice(0, 16).replace("T", " ")} UTC`;
    } catch (error) {
      console.error("Could not load award overlay:", error);
      status.textContent = `Awards unavailable: ${error.message}`;
      status.classList.add("warning");
    }
  });
}
