import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL = (process.env.API_BASE_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

export async function POST(request: NextRequest) {
  let body: { reviews?: string[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ detail: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const res = await fetch(`${API_BASE_URL}/predict/batch`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviews: body.reviews ?? [] }),
      cache: "no-store",
    });

    const data = await res.json();
    const inferenceHeader = res.headers.get("X-Inference-Ms");
    return NextResponse.json(data, {
      status: res.status,
      headers: inferenceHeader ? { "X-Inference-Ms": inferenceHeader } : undefined,
    });
  } catch {
    return NextResponse.json(
      { detail: "FastAPI backend batch endpoint is unreachable." },
      { status: 503 }
    );
  }
}

