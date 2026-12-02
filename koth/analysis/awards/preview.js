(function startAwardPreview() {
  "use strict";

  const frame = document.querySelector("#leaderboard");
  const escapeText = value => String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);

  function badgeSvg(award) {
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

  function selectedRole(doc) {
    const hash = doc.defaultView.location.hash.toLowerCase();
    return hash === "#peasants" ? "peasants" : "kings";
  }

  async function initialize() {
    const doc = frame.contentDocument;
    const response = await fetch("../../site/data/rankings.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const awards = Awards.buildAwards(await response.json());
    const byPlayer = Awards.awardsByPlayer(awards);
    const css = doc.createElement("link");
    css.rel = "stylesheet";
    css.href = "/analysis/awards/preview.css";
    doc.head.appendChild(css);

    const popup = doc.createElement("dialog");
    popup.className = "award-popup";
    popup.innerHTML = `<div class="award-popup-header">
      <div>
        <div class="award-popup-role" id="awardPopupRole"></div>
        <h2 id="awardPopupTitle"></h2>
      </div>
      <button type="button" class="award-popup-close" aria-label="Close player badges">×</button>
    </div>
    <div class="award-popup-list"></div>`;
    doc.body.appendChild(popup);
    const close = () => popup.close();
    popup.querySelector(".award-popup-close").addEventListener("click", close);
    popup.addEventListener("click", event => {
      if (event.target === popup) close();
    });

    function visibleAwards(userId) {
      const role = selectedRole(doc);
      return byPlayer.get(`${role}:${userId}`) || [];
    }

    function openAwards(row) {
      const userId = Number(row.querySelector("[data-user]")?.dataset.user);
      const player = visibleAwards(userId);
      if (!player.length) return;
      popup.querySelector("#awardPopupTitle").textContent = row.querySelector("[data-name]")?.dataset.name
        || row.querySelector("[data-user]")?.textContent
        || "Player badges";
      popup.querySelector("#awardPopupRole").textContent = selectedRole(doc) === "kings" ? "Kings" : "Peasants";
      popup.querySelector(".award-popup-list").innerHTML = player.map(award =>
        `<div class="award-popup-badge" title="${escapeText(`${award.title} · ${award.typeLabel}`)}">
          <div class="award-popup-art">${badgeSvg(award)}</div>
          <div class="award-popup-caption">
            <span class="award-popup-placement">${escapeText(award.positionLabel.replace(" Place", ""))}</span>
            <span> · ${escapeText(award.periodLabel)} · ${escapeText(award.typeLabel)} · </span>
            <span class="award-popup-value">${escapeText(award.metricLabel)}</span>
            <span> · ${escapeText(award.map)}</span>
          </div>
        </div>`).join("");
      popup.showModal();
    }

    function decorate() {
      const headerRow = doc.querySelector("#playersWrap thead tr");
      if (headerRow && !headerRow.querySelector(".awards-heading")) {
        const heading = doc.createElement("th");
        heading.className = "awards-heading";
        heading.scope = "col";
        heading.textContent = "Awards";
        headerRow.children[1].after(heading);
      }
      for (const row of doc.querySelectorAll("#playerRows tr")) {
        const nameCell = row.querySelector(".name-cell");
        const link = nameCell?.querySelector("[data-user]");
        if (!link) {
          const emptyCell = row.querySelector("td[colspan]");
          if (emptyCell) emptyCell.colSpan += 1;
          continue;
        }
        if (row.querySelector(".awards-cell")) continue;
        const awardCell = doc.createElement("td");
        awardCell.className = "awards-cell";
        nameCell.after(awardCell);
        const player = visibleAwards(Number(link.dataset.user));
        if (!player.length) continue;
        const holder = doc.createElement("div");
        holder.className = "award-inline-list";
        holder.innerHTML = player.slice(0, 2).map(award =>
          `<button type="button" class="award-inline-button"
            title="${escapeText(`${award.title} · ${award.typeLabel}`)}"
            aria-label="${escapeText(`Show ${award.player.name}'s badges`)}">${badgeSvg(award)}</button>`).join("");
        if (player.length > 0) {
          const more = doc.createElement("button");
          more.type = "button";
          more.className = "award-more-button";
          more.textContent = player.length > 2 ? `+${player.length - 2}` : player.length;
          more.setAttribute("aria-label", `Show all ${player.length} badges for ${player[0].player.name}`);
          holder.appendChild(more);
        }
        holder.addEventListener("click", event => {
          event.preventDefault();
          event.stopPropagation();
          openAwards(row);
        });
        awardCell.appendChild(holder);
      }
    }

    const observer = new MutationObserver(decorate);
    observer.observe(doc.querySelector("#playerRows"), { childList: true });
    doc.defaultView.addEventListener("hashchange", () => doc.defaultView.setTimeout(decorate));
    decorate();
  }

  let initializedDocument;
  function initializeFrame() {
    const doc = frame.contentDocument;
    if (!doc || doc === initializedDocument) return;
    const actual = new URL(doc.URL);
    const expected = new URL(frame.src);
    if (actual.origin !== expected.origin
      || actual.pathname.replace(/\/index\.html$/, "/") !== expected.pathname.replace(/\/index\.html$/, "/")
      || actual.search !== expected.search) return;
    initializedDocument = doc;
    initialize().catch(error => {
      console.error("Could not initialize the award badge test:", error);
    });
  }
  frame.addEventListener("load", initializeFrame);
  if (frame.contentDocument?.readyState === "complete") initializeFrame();
})();
