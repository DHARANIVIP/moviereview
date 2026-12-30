# CineMood — Frontend

A cinematic, editorial movie review sentiment analysis frontend built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Recharts**, **Framer Motion**, and **Lucide React**.

## Design Direction

Inspired by modern film magazines (*Sight & Sound*, Criterion Collection) and editorial data visualization, CineMood pairs **Playfair Display** editorial typography with **Inter** interface clarity across a restrained palette:

| Token | Hex | Role |
| --- | --- | --- |
| Dark Charcoal | `#151719` | Primary ink (light) / canvas (dark) |
| Warm Ivory | `#F5F3EE` | Primary canvas (light) / ink (dark) |
| Cinema Amber | `#EAB54A` | Editorial highlights & active indicators |
| Positive Green | `#32886F` | Positive sentiment & acclaim |
| Negative Red | `#CB5050` | Negative sentiment & pans |
| Secondary Text | `#858585` | Captions, metadata, axis labels |
| Borders | `#DAD7D0` | Hairline rules and editorial dividers |

## Pages

- **Overview (`/`)** — Editorial hero, horizontal stat strip, sentiment distribution ring, trends area chart, movie-wise comparison, polarity bars, and film-strip recent reviews.
- **Analyze (`/analyzer`)** — Split-screen live review studio with dynamic green/red verdict panel, animated probability ring, word-level contributions, and preset film critiques.
- **Bulk Analysis (`/bulk-analysis`)** — Drag-and-drop CSV workspace with parsing preview, progress indicator, searchable/sortable/filterable results table, and CSV export.
- **Review History (`/history`)** — Cinema film-strip timeline grouped by date plus switchable table view, search, filtering, pagination, inspection drawer, deletion, and Local Storage persistence.
- **Model Insights (`/model-insights`)** — Research-report view covering accuracy, precision, recall, F1-score, confusion matrix heatmap, ROC curve, dataset split comparison, and interactive ML pipeline.
- **Settings (`/settings`)** — Local preferences, API connection status preview, theme toggle, JSON/CSV export, and demo data reset.

## Getting Started

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Future Python ML Backend Integration

All prediction requests flow through `src/services/api.ts` and `src/services/sentimentService.ts`. Configure your environment in `.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
NEXT_PUBLIC_USE_MOCK_API=false
NEXT_PUBLIC_API_TIMEOUT_MS=10000
```

Expected backend endpoints:
- `POST /predict` — accepts `{ movie_title, review }` and returns sentiment probabilities and influential words.
- `GET /metrics` — returns evaluation metrics matching `ModelEvaluationMetrics`.

> **Note:** Until a backend is connected, all predictions and model evaluation metrics are clearly labeled **mock / demonstration data** running locally in the browser.
