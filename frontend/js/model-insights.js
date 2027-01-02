/* CineMood Model Insights Controller — Live GET /metrics */
(() => {
  function setKpi(id, barId, valueText, pctValue) {
    const valEl = document.getElementById(id);
    const barEl = document.getElementById(barId);
    if (valEl) valEl.textContent = valueText;
    if (barEl) barEl.style.width = `${Math.max(0, Math.min(100, pctValue))}%`;
  }

  function renderMetrics(metrics) {
    const content = document.getElementById("insightsContent");
    const errBox = document.getElementById("insightsError");
    if (errBox) errBox.style.display = "none";
    if (content) content.style.display = "flex";

    const versionPill = document.getElementById("modelVersionPill");
    if (versionPill) versionPill.textContent = metrics.model_version || "v1.0";

    const tm = metrics.test_metrics || {};
    const acc = (tm.accuracy || 0) * 100;
    const prec = (tm.precision || 0) * 100;
    const rec = (tm.recall || 0) * 100;
    const f1 = (tm.f1_score || 0) * 100;
    const auc = tm.roc_auc || 0;

    setKpi("mAcc", "bAcc", `${acc.toFixed(2)}%`, acc);
    setKpi("mPrec", "bPrec", `${prec.toFixed(2)}%`, prec);
    setKpi("mRec", "bRec", `${rec.toFixed(2)}%`, rec);
    setKpi("mF1", "bF1", `${f1.toFixed(2)}%`, f1);
    setKpi("mAuc", "bAuc", auc.toFixed(4), auc * 100);

    document.getElementById("metaAlgo").textContent = metrics.algorithm || "LogisticRegression";
    document.getElementById("metaDataset").textContent = Array.isArray(metrics.datasets_used)
      ? metrics.datasets_used.join(", ").toUpperCase()
      : "IMDB";
    document.getElementById("metaTrain").textContent =
      typeof metrics.train_size === "number" ? `${metrics.train_size.toLocaleString()} reviews` : "—";
    document.getElementById("metaTest").textContent =
      typeof metrics.test_size === "number" ? `${metrics.test_size.toLocaleString()} reviews` : "—";
    const cVal = metrics.best_params && metrics.best_params.C !== undefined ? metrics.best_params.C : "—";
    document.getElementById("metaCv").textContent = `${Number(metrics.cv_roc_auc || 0).toFixed(4)} · C=${cVal}`;
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const content = document.getElementById("insightsContent");
    const errBox = document.getElementById("insightsError");
    try {
      const metrics = await window.CineMoodAPI.getMetrics();
      renderMetrics(metrics);
    } catch (err) {
      if (content) content.style.display = "none";
      if (errBox) {
        errBox.style.display = "block";
        errBox.textContent = err.message;
      }
    }
  });
})();
