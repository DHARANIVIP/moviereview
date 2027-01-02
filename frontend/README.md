# CineMood Frontend (HTML5 · CSS3 · Vanilla JS)

Full-width, responsive frontend for the **CineMood Movie Review Sentiment Analysis** application, built without React, Next.js, or Tailwind CSS. Uses Chart.js for charts and Lucide for icons.

## Structure

```text
frontend/
├── index.html            # Overview / Dashboard
├── analyze.html          # Review Analyzer (text + voice input)
├── history.html          # Review History (search, filter, modal, CSV export)
├── model-insights.html   # Model Insights (KPIs, confusion matrix, Chart.js)
├── css/
│   ├── global.css
│   ├── navbar.css
│   ├── dashboard.css
│   ├── analyzer.css
│   ├── history.css
│   ├── model-insights.css
│   └── responsive.css
├── js/
│   ├── api.js            # Centralized Fetch API client
│   ├── main.js           # Shared state, storage, CSV export, toast, status
│   ├── dashboard.js
│   ├── analyzer.js
│   ├── history.js
│   └── model-insights.js
└── assets/
    ├── images/
    ├── icons/
    └── logo.svg
```

## Run the Frontend Locally

Serve on **port 3000** so CORS matches the existing FastAPI backend (`http://localhost:3000` / `http://127.0.0.1:3000`) with zero backend changes:

```powershell
python -m http.server 3000 --directory frontend
```

Open **http://127.0.0.1:3000** in your browser.

## Run the Existing Backend

From `d:\moviereview\backend`:

```powershell
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

## Backend Endpoints Used (`js/api.js`)

- `GET /health` — navbar API status indicator
- `GET /metrics` — Overview accuracy/chart & Model Insights page
- `POST /predict` — Review Analyzer sentiment verdict, confidence, probability, and contributing tokens
- `POST /predict/batch` — helper method exposed in `CineMoodAPI`
- `POST /transcribe` — 16-bit PCM WAV voice dictation (`en-IN`, `ta-IN`, `en-US`)

To point at a different backend URL without editing files, set in DevTools Console:

```js
localStorage.setItem("cinemood_api_base", "http://127.0.0.1:8000");
```
