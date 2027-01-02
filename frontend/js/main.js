/* CineMood Shared UI, Theme Toggle, History Storage, CSV Export & Navbar Status */
window.CineMood = (() => {
  const STORAGE_KEY = "cinemood_review_history_v1";
  const THEME_KEY = "cinemood_theme_v1";

  function applyTheme(theme) {
    const next = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* ignore */
    }
    const btn = document.getElementById("themeToggleBtn");
    if (btn) {
      btn.innerHTML = next === "light" ? '<i data-lucide="moon"></i>' : '<i data-lucide="sun"></i>';
      btn.setAttribute("aria-label", next === "light" ? "Switch to dark theme" : "Switch to light theme");
      btn.setAttribute("title", next === "light" ? "Dark mode" : "Light mode");
      refreshIcons();
    }
  }

  function initTheme() {
    let saved = "dark";
    try {
      const val = localStorage.getItem(THEME_KEY);
      if (val === "light" || val === "dark") saved = val;
    } catch {
      /* ignore */
    }
    applyTheme(saved);
    const btn = document.getElementById("themeToggleBtn");
    if (btn) {
      btn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
        applyTheme(current === "light" ? "dark" : "light");
      });
    }
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveHistory(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 200)));
    } catch {
      /* ignore quota errors */
    }
  }

  function addHistoryItem(entry) {
    const items = loadHistory();
    items.unshift(entry);
    saveHistory(items);
    return items;
  }

  function removeHistoryItem(id) {
    const items = loadHistory().filter((item) => item.id !== id);
    saveHistory(items);
    return items;
  }

  function clearHistory() {
    saveHistory([]);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function csvCell(val) {
    const s = String(val ?? "").replace(/"/g, '""');
    return `"${s}"`;
  }

  function exportCsv(items) {
    if (!items || !items.length) {
      showToast("No reviews available to export.", "info");
      return;
    }
    const headers = [
      "Date",
      "Movie Name",
      "Movie Review",
      "Sentiment",
      "Confidence (%)",
      "Latency (ms)",
    ];
    const rows = [headers.map(csvCell).join(",")];
    for (const item of items) {
      rows.push(
        [
          item.dateLabel,
          item.movieTitle,
          item.review,
          item.sentiment,
          item.confidence,
          item.latencyMs,
        ]
          .map(csvCell)
          .join(",")
      );
    }
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cinemood_history.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${items.length} review${items.length === 1 ? "" : "s"} to CSV.`, "success");
  }

  function showToast(message, type = "info") {
    const container = document.getElementById("cmToastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `cm-toast cm-toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("show"));
    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 220);
    }, 2800);
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  async function updateBackendStatus() {
    const dot = document.getElementById("backendStatusDot");
    if (!dot || !window.CineMoodAPI) return;
    try {
      const data = await window.CineMoodAPI.health();
      if (data && data.status === "ok") {
        dot.className = "cm-status-dot online";
        dot.title = "Backend API Online";
      } else {
        dot.className = "cm-status-dot";
        dot.title = "Model Pending";
      }
    } catch {
      dot.className = "cm-status-dot offline";
      dot.title = "Backend API Offline";
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    refreshIcons();
    updateBackendStatus();
  });

  return {
    loadHistory,
    addHistoryItem,
    removeHistoryItem,
    clearHistory,
    escapeHtml,
    exportCsv,
    showToast,
    refreshIcons,
  };
})();
