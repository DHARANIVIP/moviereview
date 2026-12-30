# QA Report — CineMood Sentiment API Backend

## Scope
Verification of the FastAPI sentiment analysis backend (`backend/`), text preprocessing utilities, Hugging Face `InferenceClient` adapter, authentication guard, and batch limits. (`frontend/` was intentionally left untouched pending backend sign-off.)

## Automated Test Results
Command: `.\.venv\Scripts\python.exe -m pytest tests/test_api.py -v`

| Test Case | Category | Expected | Result |
| --- | --- | --- | --- |
| `test_health_never_leaks_secret_tokens` | Security | `200`, no `HF_TOKEN` or `BACKEND_API_KEY` in response | PASS |
| `test_predict_positive_frozen_contract` | Contract | `200`, `POSITIVE`, `X-Inference-Ms`, valid probs/confidence | PASS |
| `test_predict_negative_sentiment` | Contract | `200`, `NEGATIVE`, accurate confidence % | PASS |
| `test_predict_cleans_html_tags` | Preprocessing | `<br />` and `&amp;` cleaned before inference | PASS |
| `test_predict_rejects_empty_or_whitespace` (3 cases) | Validation | `422` for `""`, `"   "`, `"\n\t"` | PASS |
| `test_predict_rejects_html_only_review` | Validation | `422` when review is empty after HTML stripping | PASS |
| `test_predict_requires_backend_api_key_when_configured` | Auth | `401` missing/wrong key; `200` for valid Bearer or `X-API-Key` | PASS |
| `test_predict_maps_hf_401_error` | Error Handling | Upstream HF `401` mapped to clear `401` message | PASS |
| `test_batch_predict_and_limit` | Batch & Limits | `200` within limit; `422` above `MAX_BATCH_SIZE` | PASS |
| `test_degraded_health_when_no_engine_configured` | Resilience | `/health` reports `degraded`; `/predict` returns `503` | PASS |

## Edge Cases Handled
- HTML tags (`<br />`) and entities (`&amp;`) stripped safely before inference.
- Negation words (`not`, `never`, `no`, contractions) preserved in preprocessing & Track A word `(1,3)` n-grams.
- Upstream HF API status codes mapped cleanly: `401/403` (bad token), `404` (missing model), `429` (rate limit), `503` (cold start / warming up).
- Secret hygiene: `backend/.env` is gitignored; `/health` only reports boolean `hf_token_configured`.

## Next Step (Pending User Approval)
- Add `HF_TOKEN` to `backend/.env` and test live `POST /predict` against Hugging Face Inference API.
- Integrate with `frontend/` via Next.js App Router BFF Route Handlers (`/api/*`).

