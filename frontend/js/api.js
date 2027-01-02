/* Centralized CineMood Backend API Client — Real FastAPI Endpoints Only */
window.CineMoodAPI = (() => {
  const DEFAULT_BACKEND_URL = "http://127.0.0.1:8000";

  function getBaseUrl() {
    if (typeof window.CINEMOOD_API_BASE === "string" && window.CINEMOOD_API_BASE.trim()) {
      return window.CINEMOOD_API_BASE.trim().replace(/\/+$/, "");
    }
    try {
      const saved = localStorage.getItem("cinemood_api_base");
      if (saved && saved.trim()) return saved.trim().replace(/\/+$/, "");
    } catch {
      /* ignore storage access issues */
    }
    // If served directly from FastAPI on port 8000, use same origin; otherwise default to port 8000.
    if (window.location.port === "8000" && window.location.protocol.startsWith("http")) {
      return window.location.origin;
    }
    return DEFAULT_BACKEND_URL;
  }

  async function requestJson(path, options = {}) {
    const url = `${getBaseUrl()}${path}`;
    let resp;
    try {
      resp = await fetch(url, options);
    } catch {
      throw new Error(
        `Unable to reach backend API at ${getBaseUrl()}. Ensure the FastAPI server is running.`
      );
    }

    let payload = null;
    try {
      payload = await resp.json();
    } catch {
      payload = null;
    }

    if (!resp.ok) {
      const detail =
        payload && typeof payload.detail === "string"
          ? payload.detail
          : `Request failed with status ${resp.status}.`;
      throw new Error(detail);
    }
    return payload;
  }

  function health() {
    return requestJson("/health", { method: "GET" });
  }

  function getMetrics() {
    return requestJson("/metrics", { method: "GET" });
  }

  function predictReview(review) {
    return requestJson("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ review }),
    });
  }

  function predictBatch(reviews) {
    return requestJson("/predict/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviews }),
    });
  }

  function transcribeAudio(wavBlob, language = "en-IN") {
    const formData = new FormData();
    formData.append("audio", wavBlob, "voice.wav");
    formData.append("language", language);
    return requestJson("/transcribe", {
      method: "POST",
      body: formData,
    });
  }

  return {
    getBaseUrl,
    health,
    getMetrics,
    predictReview,
    predictBatch,
    transcribeAudio,
  };
})();
