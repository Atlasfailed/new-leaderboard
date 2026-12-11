(function startAwardPreview() {
  "use strict";

  const frame = document.querySelector("#leaderboard");
  const escapeText = value => String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);

  function selectedRole(doc) {
    const hash = doc.defaultView.location.hash.toLowerCase();
    return hash === "#peasants" ? "peasants" : "kings";
  }

  async function initialize() {
    const doc = frame.contentDocument;
    const response = await fetch("snapshot.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const snapshot = await response.json();
    if (!Array.isArray(snapshot.awards) || !snapshot.awards.length
      || snapshot.awards.some(award => award.period !== "all_time")) {
      throw new Error("Invalid all-time awards snapshot.");
    }
    const byPlayer = Awards.awardsByPlayer(snapshot.awards);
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
          <div class="award-popup-art">${Awards.badgeSvg(award)}</div>
          <div class="award-popup-caption">
            <span class="award-popup-placement">${escapeText(award.positionLabel.replace(" Place", ""))}</span>
            <span> · ${escapeText(award.periodLabel)} · ${escapeText(award.typeLabel)} · </span>
            <span class="award-popup-value">${escapeText(award.type === "peak_score"
    ? `${Awards.formatAwardValue(award, doc.defaultView.formatScore)} Peak`
    : award.metricLabel)}</span>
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
            aria-label="${escapeText(`Show ${award.player.name}'s badges`)}">${Awards.badgeSvg(award)}</button>`).join("");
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
      const notice = doc.createElement("div");
      notice.setAttribute("role", "alert");
      notice.textContent = "Could not load the frozen award badges. Please reload the page.";
      notice.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:9999;background:#8b1e1e;color:white;padding:12px;text-align:center";
      doc.body.appendChild(notice);
    });
  }
  frame.addEventListener("load", initializeFrame);
  if (frame.contentDocument?.readyState === "complete") initializeFrame();
})();
