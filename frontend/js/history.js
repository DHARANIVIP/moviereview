/* CineMood Review History Controller — Segmented Filters, Sorting & Detail Modal */
(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const bodyEl = document.getElementById("historyBody");
    const countEl = document.getElementById("historyCount");
    const searchEl = document.getElementById("searchInput");
    const sortEl = document.getElementById("sortSelect");
    const filterButtons = Array.from(document.querySelectorAll(".cm-seg-btn"));
    const modal = document.getElementById("detailModal");
    let activeSentiment = "ALL";
    let currentModalText = "";

    function getFiltered() {
      const q = searchEl.value.trim().toLowerCase();
      const sort = sortEl.value;

      let items = window.CineMood.loadHistory();
      if (activeSentiment !== "ALL") {
        items = items.filter((i) => i.sentiment === activeSentiment);
      }
      if (q) {
        items = items.filter(
          (i) =>
            (i.movieTitle || "").toLowerCase().includes(q) ||
            (i.review || "").toLowerCase().includes(q)
        );
      }

      if (sort === "oldest") {
        items = [...items].reverse();
      } else if (sort === "highest") {
        items = [...items].sort((a, b) => Number(b.confidence || 0) - Number(a.confidence || 0));
      } else if (sort === "lowest") {
        items = [...items].sort((a, b) => Number(a.confidence || 0) - Number(b.confidence || 0));
      }
      return items;
    }

    function openModal(item) {
      const isPos = item.sentiment === "POSITIVE";
      currentModalText = item.review || "";
      document.getElementById("modalTitle").textContent = item.movieTitle || "Untitled Film";
      document.getElementById("modalMeta").textContent = `${item.dateLabel} · ${item.latencyMs} ms`;
      const pill = document.getElementById("modalSentiment");
      pill.className = `cm-pill ${isPos ? "cm-pill-pos" : "cm-pill-neg"}`;
      pill.innerHTML = `<span class="cm-pill-dot"></span> ${isPos ? "Positive" : "Negative"}`;
      document.getElementById("modalConf").textContent = `${item.confidence}% confidence`;
      document.getElementById("modalBody").textContent = currentModalText;
      modal.classList.add("open");
      window.CineMood.refreshIcons();
    }

    function closeModal() {
      modal.classList.remove("open");
    }

    document.getElementById("modalCloseBtn").addEventListener("click", closeModal);
    document.getElementById("modalDoneBtn").addEventListener("click", closeModal);
    document.getElementById("modalCopyBtn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(currentModalText);
        window.CineMood.showToast("Review copied to clipboard.", "success");
      } catch {
        window.CineMood.showToast("Could not copy review.", "error");
      }
    });
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
    });

    function render() {
      const all = window.CineMood.loadHistory();
      const total = all.length;
      const items = getFiltered();
      const pos = all.filter((i) => i.sentiment === "POSITIVE").length;
      const neg = all.filter((i) => i.sentiment === "NEGATIVE").length;
      const avgConf = total ? all.reduce((s, i) => s + Number(i.confidence || 0), 0) / total : 0;

      document.getElementById("histTotal").textContent = total.toLocaleString();
      document.getElementById("histPos").textContent = pos.toLocaleString();
      document.getElementById("histPosRate").textContent = `${(total ? (pos / total) * 100 : 0).toFixed(1)}% of total`;
      document.getElementById("histNeg").textContent = neg.toLocaleString();
      document.getElementById("histNegRate").textContent = `${(total ? (neg / total) * 100 : 0).toFixed(1)}% of total`;
      document.getElementById("histAvgConf").textContent = `${avgConf.toFixed(1)}%`;
      countEl.textContent = `Showing ${items.length} of ${total} saved review${total === 1 ? "" : "s"}`;

      if (items.length === 0) {
        bodyEl.innerHTML = `
          <tr>
            <td colspan="6">
              <div class="cm-empty-state">
                <i data-lucide="film"></i>
                <h3>No matching reviews</h3>
                <p style="margin:0 0 16px 0;">
                  ${total === 0 ? "Analyze your first movie review to start building history." : "Try clearing your search or switching the sentiment filter."}
                </p>
                ${total === 0 ? '<a href="analyze.html" class="cm-btn cm-btn-primary cm-btn-sm">Analyze Review</a>' : ""}
              </div>
            </td>
          </tr>
        `;
        window.CineMood.refreshIcons();
        return;
      }

      const esc = window.CineMood.escapeHtml;
      bodyEl.innerHTML = items
        .map((item) => {
          const isPos = item.sentiment === "POSITIVE";
          const conf = Math.max(0, Math.min(100, Number(item.confidence || 0)));
          const snippet = item.review.length > 130 ? `${item.review.slice(0, 130)}…` : item.review;
          return `
            <tr>
              <td class="cm-date-cell">${esc(item.dateLabel)}</td>
              <td><span class="cm-movie-cell view-trigger" data-id="${esc(item.id)}">${esc(item.movieTitle)}</span></td>
              <td class="cm-review-col">${esc(snippet)}</td>
              <td>
                <span class="cm-pill ${isPos ? "cm-pill-pos" : "cm-pill-neg"}">
                  <span class="cm-pill-dot"></span> ${isPos ? "Positive" : "Negative"}
                </span>
              </td>
              <td>
                <div class="cm-conf-cell">
                  <div class="cm-mini-bar"><span style="width:${conf}%;background:${isPos ? "var(--pos)" : "var(--neg)"};"></span></div>
                  <span class="cm-conf-num">${esc(item.confidence)}%</span>
                </div>
              </td>
              <td>
                <div class="cm-actions-cell">
                  <button type="button" class="cm-btn cm-btn-sm cm-btn-icon-sm cm-btn-view view-trigger" data-id="${esc(item.id)}">
                    <i data-lucide="eye"></i> View
                  </button>
                  <button type="button" class="cm-btn cm-btn-sm cm-btn-icon-sm cm-btn-danger del-btn" data-id="${esc(item.id)}">
                    <i data-lucide="trash-2"></i> Delete
                  </button>
                </div>
              </td>
            </tr>
          `;
        })
        .join("");

      const byId = new Map(items.map((i) => [i.id, i]));
      bodyEl.querySelectorAll(".view-trigger").forEach((el) => {
        el.addEventListener("click", () => {
          const found = byId.get(el.dataset.id);
          if (found) openModal(found);
        });
      });

      bodyEl.querySelectorAll(".del-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          window.CineMood.removeHistoryItem(btn.dataset.id);
          window.CineMood.showToast("Review removed.", "info");
          render();
        });
      });

      window.CineMood.refreshIcons();
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeSentiment = btn.dataset.filter || "ALL";
        render();
      });
    });

    searchEl.addEventListener("input", render);
    sortEl.addEventListener("change", render);

    document.getElementById("exportCsvBtn").addEventListener("click", () => {
      window.CineMood.exportCsv(getFiltered());
    });

    document.getElementById("clearAllBtn").addEventListener("click", () => {
      if (!window.CineMood.loadHistory().length) {
        window.CineMood.showToast("History is already empty.", "info");
        return;
      }
      window.CineMood.clearHistory();
      window.CineMood.showToast("Cleared review history.", "info");
      render();
    });

    render();
  });
})();
