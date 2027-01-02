/* CineMood Overview / Dashboard Controller — Real API Metrics + Session History */
(() => {
  function renderSessionKpisAndRecent() {
    const items = window.CineMood.loadHistory();
    const total = items.length;
    const pos = items.filter((i) => i.sentiment === "POSITIVE").length;
    const neg = items.filter((i) => i.sentiment === "NEGATIVE").length;
    const avgConf = total ? items.reduce((s, i) => s + Number(i.confidence || 0), 0) / total : 0;

    document.getElementById("kpiTotal").textContent = total.toLocaleString();
    document.getElementById("kpiAvgConf").textContent = `${avgConf.toFixed(1)}% avg. confidence`;
    document.getElementById("kpiPos").textContent = pos.toLocaleString();
    document.getElementById("kpiPosRate").textContent = `${(total ? (pos / total) * 100 : 0).toFixed(1)}% of total`;
    document.getElementById("kpiNeg").textContent = neg.toLocaleString();
    document.getElementById("kpiNegRate").textContent = `${(total ? (neg / total) * 100 : 0).toFixed(1)}% of total`;

    const recentSection = document.getElementById("recentSection");
    const recentGrid = document.getElementById("recentGrid");
    if (recentSection && recentGrid) {
      if (total === 0) {
        recentSection.style.display = "none";
      } else {
        const esc = window.CineMood.escapeHtml;
        recentSection.style.display = "block";
        recentGrid.innerHTML = items
          .slice(0, 3)
          .map((item) => {
            const isPos = item.sentiment === "POSITIVE";
            return `
              <div class="cm-recent-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <span class="cm-pill ${isPos ? "cm-pill-pos" : "cm-pill-neg"}">${isPos ? "Positive" : "Negative"}</span>
                  <span class="cm-mono" style="font-size:0.78rem;font-weight:600;">${esc(item.confidence)}%</span>
                </div>
                <h4 class="cm-recent-title">${esc(item.movieTitle)}</h4>
                <p class="cm-recent-snippet">${esc(item.review)}</p>
                <div class="cm-recent-foot">
                  <span>${esc(item.dateLabel)}</span>
                  <span>${esc(item.latencyMs)} ms</span>
                </div>
              </div>
            `;
          })
          .join("");
      }
    }
  }

  async function loadModelMetrics() {
    const accEl = document.getElementById("kpiAcc");
    const subEl = document.getElementById("kpiAccSub");
    const banner = document.getElementById("apiNotice");

    try {
      const metrics = await window.CineMoodAPI.getMetrics();
      const tm = metrics.test_metrics || {};
      const acc = typeof tm.accuracy === "number" ? tm.accuracy * 100 : null;
      accEl.textContent = acc !== null ? `${acc.toFixed(2)}%` : "—";
      subEl.textContent =
        typeof metrics.test_size === "number"
          ? `Holdout test set (${metrics.test_size.toLocaleString()} reviews)`
          : "Holdout test set";
      if (banner) banner.style.display = "none";
    } catch (err) {
      accEl.textContent = "—";
      subEl.textContent = "Backend unavailable";
      if (banner) {
        banner.style.display = "flex";
        banner.textContent = err.message;
      }
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderSessionKpisAndRecent();
    loadModelMetrics();
  });
})();
