/* CineMood shared client-side helpers (localStorage history + CSV export + formatting) */
window.CineMood = (() => {
  const STORAGE_KEY = "cinemood_review_history_v1";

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
    return String(str)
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
    const headers = ["Date", "Movie Name", "Movie Review", "Sentiment", "Confidence (%)", "Latency (ms)"];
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
  }

  return {
    loadHistory,
    addHistoryItem,
    removeHistoryItem,
    clearHistory,
    escapeHtml,
    exportCsv,
  };
})();

