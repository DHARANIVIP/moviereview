# CineMood — Q10 Movie Review Mood (Logistic Regression)

Full-stack ML solution for **3rd Year – AUTO OPS (Q10. Movie Review Mood)**: classify movie reviews as **POSITIVE** or **NEGATIVE** using supervised **Logistic Regression** with calibrated probabilities and per-token explainability.

## Repository Structure

```text
moviereview/
├── backend/
│   ├── data/
│   │   ├── raw/                     # Raw dataset CSVs (gitignored)
│   │   └── processed/               # cleaned_reviews.csv (gitignored)
│   ├── model/                       # sentiment_pipeline.pkl, explain_pipeline.pkl, metrics.json
│   ├── notebooks/
│   │   └── sentiment_analysis.ipynb # Colab exploration & training notebook
│   ├── reports/                     # PDF project report
│   ├── tests/
│   │   └── test_api.py              # pytest + httpx contract & edge-case tests
│   ├── __init__.py
│   ├── main.py                      # FastAPI service (lifespan, /health, /metrics, /predict, /predict/batch)
│   ├── text_utils.py                # Shared normalization preserving negations (not, no, never, n't)
│   ├── process_data.py              # Multi-dataset ingestion, dedup, conflicting-label removal
│   ├── train_model.py               # Stratified 80/20 split, GridSearchCV, Platt calibration
│   ├── requirements.txt             # Pinned Python dependencies
│   ├── render.yaml                  # Render deployment config
│   └── QA_REPORT.md                 # Adversarial & latency test report
├── frontend/                        # Next.js 15 (App Router, TypeScript, Tailwind CSS, /api/* BFF proxy)
├── index.html                       # Static project preview
└── .gitignore
```

## Setup & Run Locally

### 1. Backend Environment
```powershell
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

### 2. Data & Model Training
```powershell
.\.venv\Scripts\python.exe backend\process_data.py
.\.venv\Scripts\python.exe backend\train_model.py
```

### 3. Start FastAPI Backend
```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --port 8000
```

### 4. Start Next.js Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000`.

### 5. Run Tests
```powershell
.\.venv\Scripts\python.exe -m pytest backend\tests\test_api.py -v
```
