import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL = (process.env.API_BASE_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

interface BackendContributor {
  token: string;
  weight: number;
}

interface BackendPredictResponse {
  sentiment: "POSITIVE" | "NEGATIVE";
  confidence: number;
  positive_probability: number;
  latency_ms: number;
  top_contributors: BackendContributor[];
}

export async function POST(request: NextRequest) {
  let body: { review?: string; movie_title?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ detail: "Invalid JSON body." }, { status: 400 });
  }

  const review = typeof body.review === "string" ? body.review : "";

  try {
    const res = await fetch(`${API_BASE_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ review }),
      cache: "no-store",
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      let detail = errorText || `Backend returned status ${res.status}`;
      try {
        const parsed = JSON.parse(errorText) as { detail?: string };
        if (parsed?.detail) detail = parsed.detail;
      } catch {
        // Keep raw text when response is not JSON
      }
      return NextResponse.json({ detail }, { status: res.status });
    }

    const data = (await res.json()) as BackendPredictResponse;
    const positiveProbability = Number((data.positive_probability * 100).toFixed(2));
    const negativeProbability = Number((100 - positiveProbability).toFixed(2));

    const adapted = {
      sentiment: data.sentiment === "NEGATIVE" ? "negative" : "positive",
      confidence: Number(data.confidence),
      positiveProbability,
      negativeProbability,
      latencyMs: Number(data.latency_ms),
      modelVersion: "q10-tfidf-logreg-v1.0",
      influentialWords: (data.top_contributors ?? []).map((item) => ({
        word: item.token,
        weight: item.weight,
        polarity: item.weight >= 0 ? "positive" : "negative",
        occurrences: 1,
      })),
    };

    const inferenceHeader = res.headers.get("X-Inference-Ms");
    return NextResponse.json(adapted, {
      status: 200,
      headers: inferenceHeader ? { "X-Inference-Ms": inferenceHeader } : undefined,
    });
  } catch {
    return NextResponse.json(
      { detail: "FastAPI backend is unreachable. Start uvicorn on port 8000." },
      { status: 503 }
    );
  }
}

